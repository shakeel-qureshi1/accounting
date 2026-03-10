'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { downloadReport } from '@/lib/download-report';

interface Account {
  id: string;
  code: string;
  name: string;
}

interface GeneralLedgerRow {
  date: string;
  entryNumber: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

interface GeneralLedgerResponse {
  rows?: GeneralLedgerRow[];
  data?: GeneralLedgerRow[];
  closingBalance?: string;
}

export default function GeneralLedgerPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [accountId, setAccountId] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const { data: accounts = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const res = await api.get<Account[] | { data: Account[] }>('/accounts');
      return Array.isArray(res) ? res : (res as { data: Account[] }).data ?? [];
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ['general-ledger', accountId, startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (accountId) params.set('accountId', accountId);
      params.set('startDate', startDate);
      params.set('endDate', endDate);
      const res = await api.get<GeneralLedgerResponse | GeneralLedgerRow[]>(
        `/reports/general-ledger?${params.toString()}`
      );
      if (Array.isArray(res)) return { data: res };
      return res as GeneralLedgerResponse;
    },
    enabled: !!accountId,
  });

  const rows = data?.rows ?? data?.data ?? [];

  const handleExportExcel = () => {
    if (!accountId) return;
    downloadReport(
      `/reports/general-ledger?accountId=${accountId}&startDate=${startDate}&endDate=${endDate}&format=xlsx`,
      `general-ledger-${startDate}-${endDate}.xlsx`
    );
  };

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">
        General Ledger
      </h1>

      <div className="mb-6 flex flex-wrap gap-4 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Account</label>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="block w-64 rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">Select account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} - {a.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        {accountId && (
          <button
            type="button"
            onClick={handleExportExcel}
            className="self-end rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Export Excel
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow">
        {!accountId ? (
          <div className="p-8 text-center text-slate-500">
            Select an account to view the general ledger.
          </div>
        ) : isLoading ? (
          <div className="p-8 text-center text-slate-500">Loading...</div>
        ) : (
          <>
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    Entry #
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    Description
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-600">
                    Debit
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-600">
                    Credit
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-600">
                    Balance
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {rows.map((row, idx) => (
                  <tr
                    key={`${row.date}-${row.entryNumber}-${idx}`}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                      {formatDate(row.date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-slate-900">
                      {row.entryNumber}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {row.description}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-slate-600">
                      {row.debit > 0 ? formatCurrency(row.debit) : '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-slate-600">
                      {row.credit > 0 ? formatCurrency(row.credit) : '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-medium text-slate-900">
                      {formatCurrency(row.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && (
              <div className="p-8 text-center text-slate-500">
                No transactions for the selected period.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
