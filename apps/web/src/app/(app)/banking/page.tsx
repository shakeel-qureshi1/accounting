'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { createBankAccountSchema, createBankReconciliationSchema, createFundTransferSchema, type CreateBankAccountInput, type CreateBankReconciliationInput, type CreateFundTransferInput } from '@accounting/shared';
import { z } from 'zod';

type FormData = z.infer<typeof createBankAccountSchema>;

interface BankAccount {
  id: string;
  name: string;
  accountNumber: string | null;
  bankName: string | null;
  currency: string;
  glAccountId: string;
  isActive: boolean;
  glAccountCode: string | null;
  glAccountName: string | null;
}

interface AccountOption {
  id: string;
  code: string;
  name: string;
  isGroup?: boolean;
  accountType?: string;
}

function flattenAccounts(nodes: { id: string; code: string; name: string; isGroup: boolean; children?: unknown[] }[]): AccountOption[] {
  const result: AccountOption[] = [];
  function walk(n: typeof nodes) {
    for (const node of n) {
      result.push({ id: node.id, code: node.code, name: node.name, isGroup: node.isGroup });
      if (node.children?.length) walk(node.children as typeof nodes);
    }
  }
  walk(nodes);
  return result;
}

const reconcileFormSchema = createBankReconciliationSchema;

export default function BankingPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BankAccount | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [reconcileBank, setReconcileBank] = useState<BankAccount | null>(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: list = [], isLoading } = useQuery({
    queryKey: ['bank-accounts'],
    queryFn: () => api.get<BankAccount[]>('/bank-accounts'),
  });

  const { data: tree } = useQuery({
    queryKey: ['accounts', 'tree'],
    queryFn: () => api.get<{ id: string; code: string; name: string; isGroup: boolean; children?: unknown[] }[]>('/accounts/tree'),
  });

  const leafAccounts = tree ? flattenAccounts(tree).filter((a) => !a.isGroup) : [];

  const createMutation = useMutation({
    mutationFn: (data: CreateBankAccountInput) => api.post('/bank-accounts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      setModalOpen(false);
      setEditing(null);
      reset(defaultValues);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: z.infer<typeof createBankAccountSchema> }) =>
      api.put(`/bank-accounts/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      setModalOpen(false);
      setEditing(null);
      reset(defaultValues);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/bank-accounts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      setDeleteId(null);
    },
  });

  const defaultValues: FormData = {
    name: '',
    accountNumber: '',
    bankName: '',
    currency: 'PKR',
    glAccountId: '',
  };

  const reconcileDefaults = {
    statementDate: new Date().toISOString().slice(0, 10),
    statementBalance: '',
    notes: '',
  };
  const {
    register: regRec,
    handleSubmit: handleReconcileSubmit,
    reset: resetReconcile,
    watch: watchReconcile,
    setValue: setReconcileValue,
    formState: { errors: errRec },
  } = useForm<z.infer<typeof reconcileFormSchema>>({
    resolver: zodResolver(reconcileFormSchema),
    defaultValues: reconcileDefaults,
  });
  const reconcileStatementDate = watchReconcile('statementDate');
  const reconcileStatementBalance = watchReconcile('statementBalance');

  const { data: ledgerPreview } = useQuery({
    queryKey: ['bank-accounts', reconcileBank?.id, 'ledger-balance', reconcileStatementDate],
    queryFn: () => api.get<{ ledgerBalance: string; currency: string }>(`/bank-accounts/${reconcileBank!.id}/reconciliations/ledger-balance?asOfDate=${encodeURIComponent(reconcileStatementDate)}`),
    enabled: !!reconcileBank?.id && !!reconcileStatementDate,
  });

  const createReconcileMutation = useMutation({
    mutationFn: (data: CreateBankReconciliationInput) =>
      api.post(`/bank-accounts/${reconcileBank!.id}/reconciliations`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      setReconcileBank(null);
      resetReconcile(reconcileDefaults);
    },
  });

  const openReconcile = (b: BankAccount) => {
    setReconcileBank(b);
    setReconcileValue('statementDate', new Date().toISOString().slice(0, 10));
    setReconcileValue('statementBalance', '');
    setReconcileValue('notes', '');
  };

  const onReconcileSubmit = (data: z.infer<typeof reconcileFormSchema>) => {
    if (!reconcileBank) return;
    createReconcileMutation.mutate(data);
  };

  const transferDefaults = {
    fromBankAccountId: '',
    toBankAccountId: '',
    amount: '',
    transferDate: new Date().toISOString().slice(0, 10),
    reference: '',
  };
  const { register: regTransfer, handleSubmit: handleTransferSubmit, reset: resetTransfer, formState: { errors: errTransfer } } = useForm<CreateFundTransferInput>({
    resolver: zodResolver(createFundTransferSchema),
    defaultValues: transferDefaults,
  });
  const transferMutation = useMutation({
    mutationFn: (data: CreateFundTransferInput) => api.post('/bank-accounts/transfers', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      setTransferModalOpen(false);
      resetTransfer(transferDefaults);
    },
  });
  const onTransferSubmit = (data: CreateFundTransferInput) => transferMutation.mutate(data);

  const diff = ledgerPreview && reconcileStatementBalance
    ? parseFloat(reconcileStatementBalance) - parseFloat(ledgerPreview.ledgerBalance)
    : null;

  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm<FormData>({
    resolver: zodResolver(createBankAccountSchema),
    defaultValues,
  });

  const openCreate = () => {
    setEditing(null);
    reset(defaultValues);
    setModalOpen(true);
  };

  const openEdit = (b: BankAccount) => {
    setEditing(b);
    setValue('name', b.name);
    setValue('accountNumber', b.accountNumber ?? '');
    setValue('bankName', b.bankName ?? '');
    setValue('currency', b.currency);
    setValue('glAccountId', b.glAccountId);
    setModalOpen(true);
  };

  const onSubmit = (data: FormData) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Bank Accounts</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { resetTransfer(transferDefaults); setTransferModalOpen(true); }}
            disabled={list.length < 2}
            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Transfer
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm"
          >
            Add Bank Account
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          </div>
        ) : list.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No bank accounts yet. Link a GL account (e.g. Cash at Bank) to track transactions.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Name</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Bank / Account #</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">GL Account</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Currency</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-800">{b.name}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {[b.bankName, b.accountNumber].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {b.glAccountCode} {b.glAccountName ? `— ${b.glAccountName}` : ''}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{b.currency}</td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/banking/register/${b.id}`}
                        className="text-blue-600 hover:underline mr-3"
                      >
                        Register
                      </Link>
                      <button type="button" onClick={() => openReconcile(b)} className="text-blue-600 hover:underline mr-3">
                        Reconcile
                      </button>
                      <button type="button" onClick={() => openEdit(b)} className="text-blue-600 hover:underline mr-3">
                        Edit
                      </button>
                      <button type="button" onClick={() => setDeleteId(b.id)} className="text-red-600 hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => { setModalOpen(false); setEditing(null); }}
            onKeyDown={(e) => e.key === 'Escape' && (setModalOpen(false), setEditing(null))}
            role="button"
            tabIndex={0}
            aria-label="Close modal"
          />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              {editing ? 'Edit Bank Account' : 'Add Bank Account'}
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                <input {...register('name')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Bank name</label>
                <input {...register('bankName')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Account number</label>
                <input {...register('accountNumber')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Currency</label>
                <input {...register('currency')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">GL Account *</label>
                <select {...register('glAccountId')} required className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                  <option value="">Select account</option>
                  {leafAccounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
                  ))}
                </select>
                {errors.glAccountId && <p className="mt-1 text-sm text-red-600">{errors.glAccountId.message}</p>}
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setModalOpen(false); setEditing(null); }}
                  className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
                >
                  {editing ? (updateMutation.isPending ? 'Saving...' : 'Save') : (createMutation.isPending ? 'Adding...' : 'Add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setTransferModalOpen(false)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Transfer between accounts</h2>
            <form onSubmit={handleTransferSubmit(onTransferSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">From (source) *</label>
                <select {...regTransfer('fromBankAccountId')} required className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                  <option value="">Select account</option>
                  {list.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}{b.bankName ? ` — ${b.bankName}` : ''}</option>
                  ))}
                </select>
                {errTransfer.fromBankAccountId && <p className="mt-1 text-sm text-red-600">{errTransfer.fromBankAccountId.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">To (destination) *</label>
                <select {...regTransfer('toBankAccountId')} required className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                  <option value="">Select account</option>
                  {list.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}{b.bankName ? ` — ${b.bankName}` : ''}</option>
                  ))}
                </select>
                {errTransfer.toBankAccountId && <p className="mt-1 text-sm text-red-600">{errTransfer.toBankAccountId.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount *</label>
                <input {...regTransfer('amount')} type="number" step="any" placeholder="0.00" className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                {errTransfer.amount && <p className="mt-1 text-sm text-red-600">{errTransfer.amount.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Transfer date *</label>
                <input type="date" {...regTransfer('transferDate')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reference</label>
                <input {...regTransfer('reference')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setTransferModalOpen(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
                  Cancel
                </button>
                <button type="submit" disabled={transferMutation.isPending} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50">
                  {transferMutation.isPending ? 'Posting...' : 'Post transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reconcileBank && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => { setReconcileBank(null); }} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-1">Reconcile — {reconcileBank.name}</h2>
            <p className="text-sm text-slate-600 mb-4">Enter your bank statement balance as of the statement date. Ledger balance is from your books.</p>
            <form onSubmit={handleReconcileSubmit(onReconcileSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Statement date *</label>
                <input type="date" {...regRec('statementDate')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Statement balance *</label>
                <input {...regRec('statementBalance')} placeholder="0.00" className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                {errRec.statementBalance && <p className="mt-1 text-sm text-red-600">{errRec.statementBalance.message}</p>}
              </div>
              {ledgerPreview && (
                <div className="rounded bg-slate-50 border border-slate-200 p-3 text-sm">
                  <p className="text-slate-700">Ledger balance (books): <strong>{formatCurrency(ledgerPreview.ledgerBalance, ledgerPreview.currency)}</strong></p>
                  {reconcileStatementBalance && diff !== null && (
                    <p className="text-slate-700 mt-1">Difference: <strong className={Math.abs(diff) < 0.01 ? 'text-green-700' : 'text-amber-700'}>{formatCurrency(String(diff.toFixed(4)), ledgerPreview.currency)}</strong></p>
                  )}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <input {...regRec('notes')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setReconcileBank(null)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
                  Cancel
                </button>
                <button type="submit" disabled={createReconcileMutation.isPending} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50">
                  {createReconcileMutation.isPending ? 'Saving...' : 'Save reconciliation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setDeleteId(null)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 p-6 max-w-sm">
            <p className="text-slate-700 mb-4">Delete this bank account? The GL account will not be affected.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(deleteId)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
