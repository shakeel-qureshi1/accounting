'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { downloadReport } from '@/lib/download-report';

interface TrialBalanceRow {
  accountCode: string;
  accountName: string;
  accountType?: string;
  debit: string;
  credit: string;
}

interface TrialBalanceResponse {
  rows: TrialBalanceRow[];
  totals: { debit: string; credit: string; balanced: boolean };
}

export default function TrialBalancePage() {
  const today = new Date().toISOString().slice(0, 10);
  const [asOfDate, setAsOfDate] = useState(today);

  const { data, isLoading } = useQuery({
    queryKey: ['trial-balance', asOfDate],
    queryFn: () => api.get<TrialBalanceResponse>(`/reports/trial-balance?asOfDate=${asOfDate}`),
  });

  const rows = data?.rows ?? [];
  const totalDebit = parseFloat(data?.totals?.debit ?? '0');
  const totalCredit = parseFloat(data?.totals?.credit ?? '0');
  const isBalanced = data?.totals?.balanced ?? false;

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    await downloadReport(
      `/reports/trial-balance?asOfDate=${asOfDate}&format=${format}`,
      `trial-balance-${asOfDate}.${format}`
    );
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Trial Balance</h1>
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-slate-700">As of Date</label>
          <input
            type="date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
            className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleExport('xlsx')}
              className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Export PDF
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow">
        {isLoading ? (
          <div className="p-8 text-center text-slate-500">Loading...</div>
        ) : (
          <>
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    Account Code
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    Account Name
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-600">
                    Debit
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-600">
                    Credit
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {rows.map((row, idx) => (
                  <tr
                    key={`${row.accountCode}-${idx}`}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-slate-900">
                      {row.accountCode}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {row.accountName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-slate-600">
                      {parseFloat(row.debit) > 0 ? formatCurrency(row.debit) : '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-slate-600">
                      {parseFloat(row.credit) > 0 ? formatCurrency(row.credit) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100">
                <tr>
                  <td
                    colSpan={2}
                    className="px-4 py-3 text-right font-bold text-slate-900"
                  >
                    Total
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">
                    {formatCurrency(totalDebit)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">
                    {formatCurrency(totalCredit)}
                  </td>
                </tr>
              </tfoot>
            </table>
            {rows.length === 0 && (
              <div className="p-8 text-center text-slate-500">
                No data for the selected date.
              </div>
            )}
          </>
        )}
      </div>

      <div className="mt-4">
        <span
          className={`text-sm font-medium ${
            isBalanced ? 'text-green-600' : 'text-red-600'
          }`}
        >
          {isBalanced ? 'Balanced' : 'Unbalanced'}
        </span>
      </div>
    </div>
  );
}
