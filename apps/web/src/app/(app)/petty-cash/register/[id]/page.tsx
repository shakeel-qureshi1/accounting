'use client';

import { useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { replenishPettyCashSchema, type ReplenishPettyCashInput } from '@accounting/shared';
import { JournalEntryType } from '@accounting/shared';
import { z } from 'zod';

type ReplenishFormData = z.infer<typeof replenishPettyCashSchema>;

interface BankAccount {
  id: string;
  name: string;
  accountNumber?: string;
  currency: string;
  isActive: boolean;
}

interface CoAAccount {
  id: string;
  code: string;
  name: string;
  isGroup?: boolean;
}

interface RegisterResponse {
  pettyCashAccount: { id: string; name: string; currency: string; imprestAmount: string; glAccountId: string };
  transactions: {
    id: string;
    entryDate: string;
    entryNumber: string;
    description: string;
    reference: string | null;
    lineDescription: string | null;
    debit: string;
    credit: string;
  }[];
}

type VoucherLineSide = 'debit' | 'credit';
interface VoucherLine {
  accountId: string;
  amount: string;
  side: VoucherLineSide;
}

function getDefaultVoucherLines(glAccountId: string): VoucherLine[] {
  return [
    { accountId: glAccountId, amount: '', side: 'debit' },
    { accountId: '', amount: '', side: 'credit' },
  ];
}

export default function PettyCashRegisterPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const id = params?.id as string;
  const [replenishOpen, setReplenishOpen] = useState(false);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [voucherDate, setVoucherDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [voucherDescription, setVoucherDescription] = useState('');
  const [voucherLines, setVoucherLines] = useState<VoucherLine[]>([]);

  const { data, isLoading } = useQuery({
    queryKey: ['petty-cash-accounts', id, 'register'],
    queryFn: () => api.get<RegisterResponse>(`/petty-cash-accounts/${id}/register`),
    enabled: !!id,
  });

  const { data: bankAccounts = [] } = useQuery({
    queryKey: ['bank-accounts'],
    queryFn: () => api.get<BankAccount[]>('/bank-accounts'),
    enabled: replenishOpen && !!id,
  });

  const { data: coaAccounts = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const res = await api.get<CoAAccount[] | { data: CoAAccount[] }>('/accounts');
      return Array.isArray(res) ? res : (res as { data: CoAAccount[] }).data ?? [];
    },
    enabled: voucherOpen && !!id,
  });

  const replenishDefaultValues: ReplenishFormData = { amount: '', fromBankAccountId: '', reference: '' };
  const replenishForm = useForm<ReplenishFormData>({
    resolver: zodResolver(replenishPettyCashSchema),
    defaultValues: replenishDefaultValues,
  });

  const replenishMutation = useMutation({
    mutationFn: (data: ReplenishPettyCashInput) => api.post(`/petty-cash-accounts/${id}/replenish`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['petty-cash-accounts', id, 'register'] });
      queryClient.invalidateQueries({ queryKey: ['petty-cash-accounts'] });
      setReplenishOpen(false);
      replenishForm.reset(replenishDefaultValues);
    },
  });

  const account = data?.pettyCashAccount;
  const glAccountId = account?.glAccountId;

  const openVoucherModal = () => {
    if (glAccountId) {
      setVoucherDate(new Date().toISOString().slice(0, 10));
      setVoucherDescription('');
      setVoucherLines(getDefaultVoucherLines(glAccountId));
    }
    setVoucherOpen(true);
  };

  const voucherTotals = useMemo(() => {
    let totalDebit = 0;
    let totalCredit = 0;
    for (const line of voucherLines) {
      const amt = parseFloat(line.amount || '0') || 0;
      if (line.side === 'debit') totalDebit += amt;
      else totalCredit += amt;
    }
    return { totalDebit, totalCredit };
  }, [voucherLines]);

  const voucherBalanced = Math.abs(voucherTotals.totalDebit - voucherTotals.totalCredit) < 0.01;
  const hasPettyCashLine = glAccountId && voucherLines.some((l) => l.accountId === glAccountId);
  const voucherLinesWithAmount = voucherLines.filter((l) => (parseFloat(l.amount || '0') || 0) > 0);
  const canSubmitVoucher =
    voucherBalanced &&
    voucherTotals.totalDebit > 0 &&
    hasPettyCashLine &&
    voucherLinesWithAmount.length >= 2 &&
    voucherDescription.trim().length > 0;

  const addVoucherLine = () => {
    setVoucherLines((prev) => [...prev, { accountId: '', amount: '', side: 'credit' }]);
  };

  const removeVoucherLine = (idx: number) => {
    if (idx === 0) return;
    setVoucherLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateVoucherLine = (idx: number, field: keyof VoucherLine, value: string | VoucherLineSide) => {
    setVoucherLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, [field]: value } : l))
    );
  };

  const postVoucherMutation = useMutation({
    mutationFn: async (payload: {
      entryDate: string;
      description: string;
      lines: { accountId: string; debit: string; credit: string }[];
    }) => {
      const created = await api.post<{ id: string }>('/journal-entries', {
        entryDate: payload.entryDate,
        entryType: JournalEntryType.MANUAL,
        description: payload.description,
        lines: payload.lines,
      });
      await api.post(`/journal-entries/${created.id}/post`);
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['petty-cash-accounts', id, 'register'] });
      queryClient.invalidateQueries({ queryKey: ['journal-entries'] });
      setVoucherOpen(false);
    },
  });

  const submitVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitVoucher || !glAccountId) return;
    const lines = voucherLines
      .filter((l) => (parseFloat(l.amount || '0') || 0) > 0)
      .map((l) => ({
        accountId: l.accountId,
        debit: l.side === 'debit' ? String(parseFloat(l.amount || '0').toFixed(4)) : '0',
        credit: l.side === 'credit' ? String(parseFloat(l.amount || '0').toFixed(4)) : '0',
      }));
    postVoucherMutation.mutate({
      entryDate: voucherDate,
      description: `Petty cash voucher - ${voucherDescription.trim()}`,
      lines,
    });
  };

  if (!id) return null;

  const transactions = data?.transactions ?? [];
  let runningBalance = 0;
  const rows = transactions.map((t) => {
    const debit = parseFloat(t.debit || '0');
    const credit = parseFloat(t.credit || '0');
    runningBalance += debit - credit;
    return { ...t, runningBalance };
  });

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center gap-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-slate-600 hover:text-slate-800 font-medium"
        >
          ← Back
        </button>
        <h1 className="text-2xl font-bold text-slate-800">
          Petty Cash Register {account ? `— ${account.name}` : ''}
        </h1>
        {account && (
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={openVoucherModal}
              className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-800 font-medium shadow-sm"
            >
              New voucher
            </button>
            <button
              type="button"
              onClick={() => setReplenishOpen(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm"
            >
              Replenish
            </button>
          </div>
        )}
      </div>

      {account && (
        <div className="mb-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <p className="text-sm text-slate-600">
            <span>Imprest: {formatCurrency(account.imprestAmount, account.currency)}</span>
            <span className="ml-2">· {account.currency}</span>
          </p>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No posted transactions for this petty cash account yet. Post journal entries that use this GL account.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Number</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Description</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Reference</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Debit</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Credit</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">{formatDate(t.entryDate)}</td>
                    <td className="py-3 px-4 font-mono">{t.entryNumber}</td>
                    <td className="py-3 px-4">{t.lineDescription || t.description}</td>
                    <td className="py-3 px-4 text-slate-600">{t.reference ?? '—'}</td>
                    <td className="py-3 px-4 text-right">{parseFloat(t.debit) > 0 ? formatCurrency(t.debit, account?.currency) : '—'}</td>
                    <td className="py-3 px-4 text-right">{parseFloat(t.credit) > 0 ? formatCurrency(t.credit, account?.currency) : '—'}</td>
                    <td className="py-3 px-4 text-right font-medium">{formatCurrency(t.runningBalance, account?.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {replenishOpen && account && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setReplenishOpen(false)}
            onKeyDown={(e) => e.key === 'Escape' && setReplenishOpen(false)}
            role="button"
            tabIndex={0}
            aria-label="Close modal"
          />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              Replenish: {account.name}
            </h2>
            <form
              onSubmit={replenishForm.handleSubmit((data) => replenishMutation.mutate(data))}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">From bank account *</label>
                <select
                  {...replenishForm.register('fromBankAccountId')}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Select bank account</option>
                  {bankAccounts.filter((b) => b.isActive).map((b) => (
                    <option key={b.id} value={b.id}>{b.name}{b.accountNumber ? ` (${b.accountNumber})` : ''}</option>
                  ))}
                </select>
                {replenishForm.formState.errors.fromBankAccountId && (
                  <p className="mt-1 text-sm text-red-600">{replenishForm.formState.errors.fromBankAccountId.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount *</label>
                <input
                  {...replenishForm.register('amount')}
                  type="text"
                  inputMode="decimal"
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
                {replenishForm.formState.errors.amount && (
                  <p className="mt-1 text-sm text-red-600">{replenishForm.formState.errors.amount.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reference (optional)</label>
                <input {...replenishForm.register('reference')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReplenishOpen(false)}
                  className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={replenishMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
                >
                  {replenishMutation.isPending ? 'Posting...' : 'Replenish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {voucherOpen && account && glAccountId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setVoucherOpen(false)}
            onKeyDown={(e) => e.key === 'Escape' && setVoucherOpen(false)}
            role="button"
            tabIndex={0}
            aria-label="Close modal"
          />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            <h2 className="text-lg font-semibold text-slate-800 p-6 pb-0">
              New petty cash voucher — {account.name}
            </h2>
            <form onSubmit={submitVoucher} className="flex flex-col flex-1 min-h-0 p-6">
              <div className="grid gap-4 sm:grid-cols-2 mb-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Voucher date *</label>
                  <input
                    type="date"
                    value={voucherDate}
                    onChange={(e) => setVoucherDate(e.target.value)}
                    required
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description *</label>
                  <input
                    type="text"
                    value={voucherDescription}
                    onChange={(e) => setVoucherDescription(e.target.value)}
                    placeholder="e.g. Office supplies"
                    required
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">Lines</span>
                <button
                  type="button"
                  onClick={addVoucherLine}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Add line
                </button>
              </div>

              <div className="overflow-auto flex-1 min-h-0 border border-slate-200 rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="text-left py-2 px-3 font-medium text-slate-700">Account</th>
                      <th className="text-right py-2 px-3 font-medium text-slate-700">Amount</th>
                      <th className="text-left py-2 px-3 font-medium text-slate-700">Side</th>
                      <th className="w-20 py-2 px-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {voucherLines.map((line, idx) => (
                      <tr key={idx} className="bg-white">
                        <td className="py-2 px-3">
                          {idx === 0 ? (
                            <span className="text-slate-800 font-medium">Petty cash — {account.name}</span>
                          ) : (
                            <select
                              value={line.accountId}
                              onChange={(e) => updateVoucherLine(idx, 'accountId', e.target.value)}
                              className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
                            >
                              <option value="">Select account</option>
                              {coaAccounts
                                .filter((a) => !a.isGroup && a.id !== glAccountId)
                                .map((a) => (
                                  <option key={a.id} value={a.id}>
                                    {a.code} — {a.name}
                                  </option>
                                ))}
                            </select>
                          )}
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={line.amount}
                            onChange={(e) => updateVoucherLine(idx, 'amount', e.target.value)}
                            className="w-full rounded border border-slate-300 px-2 py-1.5 text-right text-sm"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <select
                            value={line.side}
                            onChange={(e) => updateVoucherLine(idx, 'side', e.target.value as VoucherLineSide)}
                            className="rounded border border-slate-300 px-2 py-1.5 text-sm"
                          >
                            <option value="debit">Debit</option>
                            <option value="credit">Credit</option>
                          </select>
                        </td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            onClick={() => removeVoucherLine(idx)}
                            disabled={idx === 0}
                            className="text-red-600 hover:bg-red-50 rounded px-2 py-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex gap-6 text-sm">
                  <span className="text-slate-600">
                    Total debits: <strong className="text-slate-900">{formatCurrency(voucherTotals.totalDebit, account.currency)}</strong>
                  </span>
                  <span className="text-slate-600">
                    Total credits: <strong className="text-slate-900">{formatCurrency(voucherTotals.totalCredit, account.currency)}</strong>
                  </span>
                  <span className={voucherBalanced ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                    {voucherBalanced ? 'Balanced' : 'Unbalanced'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setVoucherOpen(false)}
                    className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!canSubmitVoucher || postVoucherMutation.isPending}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
                  >
                    {postVoucherMutation.isPending ? 'Posting...' : 'Submit voucher'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
