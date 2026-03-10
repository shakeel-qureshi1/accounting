'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { downloadReport } from '@/lib/download-report';

interface DayBookLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description: string;
}

interface DayBookEntry {
  id: string;
  entryNumber: string;
  date: string;
  description: string;
  status: string;
  lines: DayBookLine[];
}

interface DayBookResponse {
  data: DayBookEntry[];
}

export default function DayBookPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['day-book', date],
    queryFn: async () => {
      const res = await api.get<DayBookResponse | DayBookEntry[]>(
        `/reports/day-book?date=${date}`
      );
      if (Array.isArray(res)) return { data: res };
      return res as DayBookResponse;
    },
  });

  const entries = data?.data ?? [];

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Day Book</h1>
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-slate-700">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={() => downloadReport(`/reports/day-book?date=${date}&format=xlsx`, `day-book-${date}.xlsx`)}
            className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Export Excel
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">
            Loading...
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">
            No journal entries for the selected date.
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.id}
              className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow"
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedId((id) => (id === entry.id ? null : entry.id))
                }
                className="flex w-full items-center justify-between p-4 text-left hover:bg-slate-50"
              >
                <div className="flex gap-6">
                  <span className="font-medium text-slate-900">
                    {entry.entryNumber}
                  </span>
                  <span className="text-sm text-slate-600">
                    {formatDate(entry.date)}
                  </span>
                  <span className="text-slate-600">{entry.description}</span>
                  <span className="rounded-full border border-slate-200 px-2 py-0.5 text-xs capitalize text-slate-600">
                    {entry.status}
                  </span>
                </div>
                <span className="text-slate-400">
                  {expandedId === entry.id ? '▼' : '▶'}
                </span>
              </button>

              {expandedId === entry.id && entry.lines && entry.lines.length > 0 && (
                <div className="border-t border-slate-200 bg-slate-50/50">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                          Account
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                          Description
                        </th>
                        <th className="px-4 py-2 text-right text-xs font-medium uppercase tracking-wider text-slate-600">
                          Debit
                        </th>
                        <th className="px-4 py-2 text-right text-xs font-medium uppercase tracking-wider text-slate-600">
                          Credit
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {entry.lines.map((line, idx) => (
                        <tr
                          key={idx}
                          className={
                            idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                          }
                        >
                          <td className="whitespace-nowrap px-4 py-2 text-sm text-slate-900">
                            {line.accountCode} - {line.accountName}
                          </td>
                          <td className="px-4 py-2 text-sm text-slate-600">
                            {line.description}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-right text-sm text-slate-600">
                            {line.debit > 0 ? formatCurrency(line.debit) : '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-right text-sm text-slate-600">
                            {line.credit > 0 ? formatCurrency(line.credit) : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
