'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

interface JournalEntriesResponse {
  data?: unknown[];
  total?: number;
}

interface PnlResponse {
  revenue?: { total?: string };
  operatingExpenses?: { total?: string };
}

export default function DashboardPage() {
  const { data: accounts, isLoading: accountsLoading } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api.get<unknown[]>('/accounts'),
  });

  const { data: journalEntries, isLoading: entriesLoading } = useQuery({
    queryKey: ['journal-entries'],
    queryFn: () => api.get<JournalEntriesResponse>('/journal-entries'),
  });

  const { data: pnl, isLoading: pnlLoading } = useQuery({
    queryKey: ['reports', 'pnl'],
    queryFn: async () => {
      try {
        const years = await api.get<{ startDate: string; endDate: string }[]>('/fiscal-years');
        const currentYear = years?.[0];
        if (!currentYear) return { revenue: { total: '0' }, operatingExpenses: { total: '0' } };
        return api.get<PnlResponse>(
          `/reports/pnl?startDate=${currentYear.startDate}&endDate=${currentYear.endDate}`
        );
      } catch {
        return { revenue: { total: '0' }, operatingExpenses: { total: '0' } };
      }
    },
    retry: false,
  });

  const { data: salesInvoices = [] } = useQuery({
    queryKey: ['ar', 'sales-invoices'],
    queryFn: () => api.get<{ id: string; total?: string }[]>('/ar/sales-invoices'),
  });
  const { data: receipts = [] } = useQuery({
    queryKey: ['ar', 'receipts'],
    queryFn: () => api.get<{ id: string; amount?: string }[]>('/ar/receipts'),
  });
  const { data: postDatedReceipts = [] } = useQuery({
    queryKey: ['ar', 'receipts', { postDated: true }],
    queryFn: () => api.get<{ id: string; amount?: string }[]>('/ar/receipts?postDated=true'),
  });
  const { data: purchaseInvoices = [] } = useQuery({
    queryKey: ['ap', 'purchase-invoices'],
    queryFn: () => api.get<{ id: string; total?: string }[]>('/ap/purchase-invoices'),
  });
  const { data: payments = [] } = useQuery({
    queryKey: ['ap', 'payments'],
    queryFn: () => api.get<{ id: string; amount?: string }[]>('/ap/payments'),
  });
  const { data: postDatedPayments = [] } = useQuery({
    queryKey: ['ap', 'payments', { postDated: true }],
    queryFn: () => api.get<{ id: string; amount?: string }[]>('/ap/payments?postDated=true'),
  });

  const accountCount = Array.isArray(accounts) ? accounts.length : 0;
  const entryCount =
    journalEntries && typeof journalEntries === 'object' && 'total' in journalEntries
      ? (journalEntries as JournalEntriesResponse).total ?? 0
      : Array.isArray(journalEntries) ? journalEntries.length : 0;
  const revenue =
    pnl?.revenue?.total != null ? parseFloat(pnl.revenue.total) : 0;
  const expenses =
    pnl?.operatingExpenses?.total != null ? parseFloat(pnl.operatingExpenses.total) : 0;

  const arInvoicesCount = Array.isArray(salesInvoices) ? salesInvoices.length : 0;
  const receiptsCount = Array.isArray(receipts) ? receipts.length : 0;
  const postDatedReceiptsCount = Array.isArray(postDatedReceipts) ? postDatedReceipts.length : 0;
  const apInvoicesCount = Array.isArray(purchaseInvoices) ? purchaseInvoices.length : 0;
  const paymentsCount = Array.isArray(payments) ? payments.length : 0;
  const postDatedPaymentsCount = Array.isArray(postDatedPayments) ? postDatedPayments.length : 0;

  const isLoading = accountsLoading || entriesLoading;
  const hasNoData = !accountsLoading && !entriesLoading && accountCount === 0 && entryCount === 0;

  if (hasNoData) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">Dashboard</h1>
        <div className="rounded-lg border border-slate-200 bg-white p-8 shadow-sm text-center text-slate-600">
          Welcome! Complete your company setup to get started.
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 mb-1">Total Accounts</h3>
          {accountsLoading ? (
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          ) : (
            <p className="text-2xl font-semibold text-slate-800">{accountCount}</p>
          )}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 mb-1">Journal Entries</h3>
          {entriesLoading ? (
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          ) : (
            <p className="text-2xl font-semibold text-slate-800">{entryCount}</p>
          )}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 mb-1">Revenue</h3>
          {pnlLoading ? (
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          ) : (
            <p className="text-2xl font-semibold text-green-600">{formatCurrency(revenue)}</p>
          )}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 mb-1">Expenses</h3>
          {pnlLoading ? (
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          ) : (
            <p className="text-2xl font-semibold text-orange-600">{formatCurrency(expenses)}</p>
          )}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 mb-1">Sales invoices</h3>
          <p className="text-2xl font-semibold text-slate-800">{arInvoicesCount}</p>
          <p className="mt-1 text-xs text-slate-500">Receipts: {receiptsCount}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 mb-1">Purchase invoices</h3>
          <p className="text-2xl font-semibold text-slate-800">{apInvoicesCount}</p>
          <p className="mt-1 text-xs text-slate-500">Payments: {paymentsCount}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 mb-1">Post-dated cheques</h3>
          <p className="text-2xl font-semibold text-slate-800">
            {postDatedReceiptsCount} receipts, {postDatedPaymentsCount} payments
          </p>
          <p className="mt-2 flex flex-wrap gap-2 text-sm">
            <Link
              href="/ar?tab=receipts&postDated=true"
              className="text-blue-600 hover:underline"
            >
              AR receipts →
            </Link>
            <Link
              href="/ap?tab=payments&postDated=true"
              className="text-blue-600 hover:underline"
            >
              AP payments →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
