'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';

interface CashBookTransaction {
  id: string;
  entryDate: string;
  entryNumber: string;
  description: string;
  reference: string | null;
  lineDescription: string | null;
  debit: string;
  credit: string;
}

interface CashBookResponse {
  account: { id: string; code: string; name: string; currency: string };
  transactions: CashBookTransaction[];
}

export default function CashBookPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState(today);

  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);

  const { data, isLoading, error } = useQuery({
    queryKey: ['cash-book', startDate, endDate],
    queryFn: () => api.get<CashBookResponse>(`/reports/cash-book?${params.toString()}`),
  });

  const account = data?.account;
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
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Cash Book</h1>

      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">From</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">To</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
          {(error as Error).message}
        </div>
      )}

      {account && (
        <div className="mb-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <p className="text-sm text-slate-600">
            <span className="font-medium text-slate-800">{account.code}</span> — {account.name}
            <span className="ml-2">· {account.currency}</span>
          </p>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          </div>
        ) : !account ? null : rows.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No cash transactions in the selected date range.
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
                    <td className="py-3 px-4 text-right">{parseFloat(t.debit) > 0 ? formatCurrency(t.debit, account.currency) : '—'}</td>
                    <td className="py-3 px-4 text-right">{parseFloat(t.credit) > 0 ? formatCurrency(t.credit, account.currency) : '—'}</td>
                    <td className="py-3 px-4 text-right font-medium">{formatCurrency(String(t.runningBalance), account.currency)}</td>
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
