'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { downloadReport } from '@/lib/download-report';

interface BalanceSheetAccount {
  accountCode: string;
  accountName: string;
  amount: number;
}

interface BalanceSheetSection {
  title: string;
  accounts: BalanceSheetAccount[];
  total: number;
}

interface BalanceSheetResponse {
  assets: BalanceSheetSection;
  liabilities: BalanceSheetSection;
  equity: BalanceSheetSection;
  totalAssets: number;
  totalLiabilitiesAndEquity: number;
}

export default function BalanceSheetPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [asOfDate, setAsOfDate] = useState(today);

  const { data, isLoading } = useQuery({
    queryKey: ['balance-sheet', asOfDate],
    queryFn: async () => {
      const res = await api.get<BalanceSheetResponse>(
        `/reports/balance-sheet?asOfDate=${asOfDate}`
      );
      return res as BalanceSheetResponse;
    },
  });

  const handleExportExcel = () => {
    downloadReport(
      `/reports/balance-sheet?asOfDate=${asOfDate}&format=xlsx`,
      `balance-sheet-${asOfDate}.xlsx`
    );
  };

  const totalAssets = data?.totalAssets ?? 0;
  const totalLiabEquity = data?.totalLiabilitiesAndEquity ?? 0;
  const isBalanced = Math.abs(totalAssets - totalLiabEquity) < 0.01;

  function SectionBlock({
    section,
  }: {
    section: BalanceSheetSection | undefined;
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
              {(section.accounts ?? []).map((acc, idx) => (
                <tr
                  key={`${acc.accountCode}-${idx}`}
                  className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}
                >
                  <td className="px-4 py-2 pl-6 text-sm text-slate-600">
                    {acc.accountCode} - {acc.accountName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-right text-sm text-slate-900">
                    {formatCurrency(acc.amount)}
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
        <h1 className="text-2xl font-semibold text-slate-900">Balance Sheet</h1>
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-slate-700">As of Date</label>
          <input
            type="date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
            className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={handleExportExcel}
            className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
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
        <div className="grid gap-8 lg:grid-cols-2">
          <SectionBlock section={data?.assets} />

          <div>
            <SectionBlock section={data?.liabilities} />
            <SectionBlock section={data?.equity} />
          </div>
        </div>
      )}

      {data && (
        <div className="mt-8 flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex justify-between text-sm">
            <span className="font-medium text-slate-700">Total Assets</span>
            <span className="font-bold text-slate-900">
              {formatCurrency(totalAssets)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium text-slate-700">
              Total Liabilities + Equity
            </span>
            <span className="font-bold text-slate-900">
              {formatCurrency(totalLiabEquity)}
            </span>
          </div>
          <div className="mt-2 border-t border-slate-200 pt-2">
            <span
              className={`text-sm font-medium ${
                isBalanced ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {isBalanced ? 'Balanced' : 'Unbalanced'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
