'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';

interface RegisterResponse {
  bankAccount: { id: string; name: string; accountNumber: string | null; bankName: string | null; currency: string };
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

interface ReconciliationRow {
  id: string;
  statementDate: string;
  statementBalance: string;
  ledgerBalance: string;
  difference: string;
  status: string;
  notes: string | null;
}

interface StatementLineRow {
  id: string;
  lineDate: string;
  description: string | null;
  amount: string;
  reference: string | null;
  matchedJournalLineId: string | null;
}

interface LedgerLineRow {
  id: string;
  entryDate: string;
  entryNumber: string;
  description: string | null;
  lineDescription: string | null;
  debit: string;
  credit: string;
}

interface ReconciliationDetail {
  id: string;
  statementDate: string;
  status: string;
  statementLines: StatementLineRow[];
  ledgerLinesForRecon: LedgerLineRow[];
}

function parseStatementCsv(csv: string): { lineDate: string; description: string; amount: string; reference?: string }[] {
  const lines = csv.trim().split(/\r?\n/).filter((l) => l.trim());
  const rows: { lineDate: string; description: string; amount: string; reference?: string }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line == null) continue;
    const parts = line.split(',').map((p) => p.trim());
    if (parts.length < 3) continue;
    const lineDate = parts[0] ?? '';
    const description = parts[1] ?? '';
    const amount = parts[2] ?? '0';
    const reference = parts[3];
    if (i === 0 && /^date|description|amount/i.test(lineDate)) continue;
    const d = lineDate.includes('/') ? lineDate.split('/').reverse().join('-') : lineDate;
    rows.push({ lineDate: d, description, amount, reference });
  }
  return rows;
}

export default function BankRegisterPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const queryClient = useQueryClient();
  const [importRecId, setImportRecId] = useState<string | null>(null);
  const [importCsv, setImportCsv] = useState('');
  const [matchingRecId, setMatchingRecId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['bank-accounts', id, 'register'],
    queryFn: () => api.get<RegisterResponse>(`/bank-accounts/${id}/register`),
    enabled: !!id,
  });

  const { data: reconciliations = [] } = useQuery({
    queryKey: ['bank-accounts', id, 'reconciliations'],
    queryFn: () => api.get<ReconciliationRow[]>(`/bank-accounts/${id}/reconciliations`),
    enabled: !!id,
  });

  const completeReconcileMutation = useMutation({
    mutationFn: (recId: string) => api.put(`/bank-accounts/${id}/reconciliations/${recId}/status`, { status: 'completed' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bank-accounts', id] }),
  });

  const { data: reconciliationDetail } = useQuery({
    queryKey: ['bank-accounts', id, 'reconciliations', matchingRecId],
    queryFn: () => api.get<ReconciliationDetail>(`/bank-accounts/${id}/reconciliations/${matchingRecId}`),
    enabled: !!id && !!matchingRecId,
  });

  const importLinesMutation = useMutation({
    mutationFn: ({ recId, lines }: { recId: string; lines: { lineDate: string; description: string; amount: string; reference?: string }[] }) =>
      api.post(`/bank-accounts/${id}/reconciliations/${recId}/statement-lines`, { lines }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts', id] });
      setImportRecId(null);
      setImportCsv('');
    },
  });

  const patchMatchMutation = useMutation({
    mutationFn: ({ lineId, matchedJournalLineId }: { lineId: string; matchedJournalLineId: string | null }) =>
      api.patch(`/bank-accounts/${id}/reconciliations/${matchingRecId}/statement-lines/${lineId}`, { matchedJournalLineId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts', id, 'reconciliations', matchingRecId] });
    },
  });

  const handleImportSubmit = () => {
    if (!importRecId) return;
    const lines = parseStatementCsv(importCsv);
    if (lines.length === 0) return;
    importLinesMutation.mutate({ recId: importRecId, lines });
  };

  if (!id) return null;

  const bank = data?.bankAccount;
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
          Bank Register {bank ? `— ${bank.name}` : ''}
        </h1>
      </div>

      {bank && (
        <div className="mb-4 flex flex-wrap items-center gap-4">
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex-1 min-w-0">
            <p className="text-sm text-slate-600">
              {bank.bankName && <span>{bank.bankName}</span>}
              {bank.accountNumber && <span> · Account {bank.accountNumber}</span>}
              <span> · {bank.currency}</span>
            </p>
          </div>
          <Link
            href="/banking"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
          >
            Reconcile
          </Link>
        </div>
      )}

      {reconciliations.length > 0 && (
        <div className="mb-6 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <h2 className="text-lg font-semibold text-slate-800 px-4 py-3 border-b border-slate-200 bg-slate-50">Reconciliations</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Statement date</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Statement balance</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Ledger balance</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Difference</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Status</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reconciliations.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">{formatDate(r.statementDate)}</td>
                    <td className="py-3 px-4 text-right">{formatCurrency(r.statementBalance, bank?.currency)}</td>
                    <td className="py-3 px-4 text-right">{formatCurrency(r.ledgerBalance, bank?.currency)}</td>
                    <td className="py-3 px-4 text-right">{formatCurrency(r.difference, bank?.currency)}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {r.status === 'draft' && (
                        <>
                          <button
                            type="button"
                            onClick={() => { setImportRecId(r.id); setImportCsv(''); }}
                            className="text-blue-600 hover:underline"
                          >
                            Import lines
                          </button>
                          <button
                            type="button"
                            onClick={() => setMatchingRecId(r.id)}
                            className="text-blue-600 hover:underline"
                          >
                            Match lines
                          </button>
                          <button
                            type="button"
                            onClick={() => completeReconcileMutation.mutate(r.id)}
                            disabled={completeReconcileMutation.isPending}
                            className="text-blue-600 hover:underline"
                          >
                            Mark complete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {matchingRecId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMatchingRecId(null)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">Match statement lines to ledger</h2>
              <button type="button" onClick={() => setMatchingRecId(null)} className="text-slate-500 hover:text-slate-700 font-medium">Close</button>
            </div>
            <div className="flex-1 overflow-auto p-4">
              {!reconciliationDetail ? (
                <div className="flex justify-center py-8">
                  <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
                </div>
              ) : reconciliationDetail.statementLines.length === 0 ? (
                <p className="text-slate-600">No statement lines. Import lines first.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left py-2 px-3 font-medium text-slate-700">Date</th>
                        <th className="text-left py-2 px-3 font-medium text-slate-700">Description</th>
                        <th className="text-right py-2 px-3 font-medium text-slate-700">Amount</th>
                        <th className="text-left py-2 px-3 font-medium text-slate-700">Reference</th>
                        <th className="text-left py-2 px-3 font-medium text-slate-700">Match to ledger</th>
                        <th className="text-left py-2 px-3 font-medium text-slate-700 w-16">Matched</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reconciliationDetail.statementLines.map((sl) => {
                        const matchedLedger = reconciliationDetail.ledgerLinesForRecon.find((ll) => ll.id === sl.matchedJournalLineId);
                        return (
                          <tr key={sl.id} className="hover:bg-slate-50">
                            <td className="py-2 px-3">{formatDate(sl.lineDate)}</td>
                            <td className="py-2 px-3">{sl.description ?? '—'}</td>
                            <td className="py-2 px-3 text-right">{formatCurrency(sl.amount, bank?.currency)}</td>
                            <td className="py-2 px-3 text-slate-600">{sl.reference ?? '—'}</td>
                            <td className="py-2 px-3">
                              <select
                                value={sl.matchedJournalLineId ?? ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  patchMatchMutation.mutate({ lineId: sl.id, matchedJournalLineId: val ? val : null });
                                }}
                                disabled={patchMatchMutation.isPending}
                                className="w-full min-w-[200px] rounded border border-slate-300 px-2 py-1.5 text-sm"
                              >
                                <option value="">— Select ledger line —</option>
                                {reconciliationDetail.ledgerLinesForRecon.map((ll) => (
                                  <option key={ll.id} value={ll.id}>
                                    {formatDate(ll.entryDate)} {ll.entryNumber} · {ll.lineDescription || ll.description || '—'} · Dr {formatCurrency(ll.debit)} / Cr {formatCurrency(ll.credit)}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2 px-3">
                              {matchedLedger ? (
                                <span className="text-green-600 text-xs font-medium" title={`${matchedLedger.entryNumber}`}>✓</span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {importRecId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => { setImportRecId(null); setImportCsv(''); }} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-2">Import statement lines</h2>
            <p className="text-sm text-slate-600 mb-3">Paste CSV with columns: date, description, amount, reference (optional). First row can be a header. Date as YYYY-MM-DD or DD/MM/YYYY. Amount: positive = deposit, negative = withdrawal.</p>
            <textarea
              value={importCsv}
              onChange={(e) => setImportCsv(e.target.value)}
              placeholder="2025-01-15,Deposit,10000,CHQ-001"
              rows={8}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm font-mono"
            />
            <div className="flex gap-3 mt-4">
              <button type="button" onClick={() => { setImportRecId(null); setImportCsv(''); }} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Cancel</button>
              <button type="button" onClick={handleImportSubmit} disabled={importLinesMutation.isPending || parseStatementCsv(importCsv).length === 0} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50">
                {importLinesMutation.isPending ? 'Importing...' : `Import ${parseStatementCsv(importCsv).length} lines`}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No posted transactions for this bank account yet.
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
                    <td className="py-3 px-4 text-right">{parseFloat(t.debit) > 0 ? formatCurrency(t.debit) : '—'}</td>
                    <td className="py-3 px-4 text-right">{parseFloat(t.credit) > 0 ? formatCurrency(t.credit) : '—'}</td>
                    <td className="py-3 px-4 text-right font-medium">{formatCurrency(t.runningBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
