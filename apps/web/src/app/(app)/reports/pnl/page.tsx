'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { downloadReport } from '@/lib/download-report';

interface PnLLineItem {
  accountCode: string;
  accountName: string;
  amount: number;
}

interface PnLSection {
  title: string;
  items: PnLLineItem[];
  total: number;
}

interface PnLResponse {
  revenue: PnLSection;
  costOfGoodsSold: PnLSection;
  grossProfit: number;
  operatingExpenses: PnLSection;
  netIncome: number;
}

export default function PnLPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const { data, isLoading } = useQuery({
    queryKey: ['pnl', startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('startDate', startDate);
      params.set('endDate', endDate);
      const res = await api.get<PnLResponse>(
        `/reports/pnl?${params.toString()}`
      );
      return res as PnLResponse;
    },
  });

  function SectionBlock({
    section,
  }: {
    section: PnLSection | undefined;
  }) {
    if (!section) return null;
    return (
      <div className="mb-6">
        <h3 className="mb-2 text-lg font-semibold text-slate-900">
          {section.title}
        </h3>
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200">
            <tbody className="divide-y divide-slate-200 bg-white">
              {(section.items ?? []).map((item, idx) => (
                <tr
                  key={`${item.accountCode}-${idx}`}
                  className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}
                >
                  <td className="px-4 py-2 pl-6 text-sm text-slate-600">
                    {item.accountCode} - {item.accountName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-right text-sm text-slate-900">
                    {formatCurrency(item.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100">
              <tr>
                <td className="px-4 py-3 pl-6 font-bold text-slate-900">
                  Total {section.title}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">
                  {formatCurrency(section.total ?? 0)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">
          Profit & Loss
        </h1>
        <div className="flex flex-wrap gap-4">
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
            <label className="text-sm font-medium text-slate-700">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              downloadReport(
                `/reports/pnl?startDate=${startDate}&endDate=${endDate}&format=xlsx`,
                `pnl-${startDate}-${endDate}.xlsx`
              )
            }
            className="self-end rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Export Excel
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">
          Loading...
        </div>
      ) : (
        <div className="space-y-6">
          <SectionBlock section={data?.revenue} />
          <SectionBlock section={data?.costOfGoodsSold} />

          {data && (
            <div className="rounded-lg border border-slate-200 bg-blue-50/50 p-4">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-900">Gross Profit</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(data.grossProfit ?? 0)}
                </span>
              </div>
            </div>
          )}

          <SectionBlock section={data?.operatingExpenses} />

          {data && (
            <div className="rounded-lg border-2 border-slate-300 bg-slate-100 p-4">
              <div className="flex justify-between">
                <span className="text-lg font-bold text-slate-900">
                  Net Income
                </span>
                <span
                  className={`text-lg font-bold ${
                    (data.netIncome ?? 0) >= 0 ? 'text-green-700' : 'text-red-700'
                  }`}
                >
                  {formatCurrency(data.netIncome ?? 0)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
