'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  createPurchaseInvoiceSchema,
  createPaymentSchema,
  type CreatePurchaseInvoiceInput,
  type CreatePaymentInput,
} from '@accounting/shared';
import { z } from 'zod';

type Tab = 'invoices' | 'payments' | 'aging' | 'statement';

interface PurchaseInvoiceRow {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  total: string;
  currency: string;
  status: string;
  reference: string | null;
  vendorId: string;
  vendorName: string | null;
  approvedAt?: string | null;
}

interface PaymentRow {
  id: string;
  paymentDate: string;
  amount: string;
  paymentMethod: string | null;
  reference: string | null;
  chequeNumber?: string | null;
  chequeDate?: string | null;
  chequeStatus?: string | null;
  chequeClearedAt?: string | null;
  vendorId: string;
  vendorName: string | null;
  approvedAt?: string | null;
  postedAt?: string | null;
}

interface Vendor {
  id: string;
  name: string;
  code: string | null;
}

interface AgingRow {
  vendorId: string;
  vendorName: string | null;
  totalOutstanding: number;
  current: number;
  days1_30: number;
  days31_60: number;
  days61_90: number;
  days90Plus: number;
}

interface AgingReport {
  asOfDate: string;
  rows: AgingRow[];
}

interface StatementTx {
  date: string;
  type: 'invoice' | 'payment';
  reference: string;
  debit: number;
  credit: number;
  balance: number;
}

interface StatementData {
  vendor: { id: string; name: string; code: string | null };
  startDate: string | null;
  endDate: string | null;
  transactions: StatementTx[];
}

const invoiceFormSchema = createPurchaseInvoiceSchema.extend({
  subtotal: createPurchaseInvoiceSchema.shape.subtotal.optional(),
  taxTotal: createPurchaseInvoiceSchema.shape.taxTotal.optional(),
  total: createPurchaseInvoiceSchema.shape.total.optional(),
});

const TAB_VALUES: Tab[] = ['invoices', 'payments', 'aging', 'statement'];

function ApPageContent() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<Tab>('invoices');
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().slice(0, 10));
  const [statementVendorId, setStatementVendorId] = useState('');
  const [statementStart, setStatementStart] = useState('');
  const [statementEnd, setStatementEnd] = useState('');
  const [statementViewed, setStatementViewed] = useState(false);
  const [postDatedOnly, setPostDatedOnly] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const postDatedParam = searchParams.get('postDated');
    if (tabParam && TAB_VALUES.includes(tabParam as Tab)) setTab(tabParam as Tab);
    if (postDatedParam === 'true' || postDatedParam === '1') setPostDatedOnly(true);
  }, [searchParams]);

  const { data: invoices = [] } = useQuery({
    queryKey: ['ap', 'purchase-invoices'],
    queryFn: () => api.get<PurchaseInvoiceRow[]>('/ap/purchase-invoices'),
  });
  const { data: paymentsList = [] } = useQuery({
    queryKey: ['ap', 'payments', postDatedOnly],
    queryFn: () => api.get<PaymentRow[]>(`/ap/payments${postDatedOnly ? '?postDated=true' : ''}`),
  });
  const { data: vendors = [] } = useQuery({
    queryKey: ['vendors'],
    queryFn: () => api.get<Vendor[]>('/vendors'),
  });
  const { data: company } = useQuery({
    queryKey: ['company'],
    queryFn: () => api.get<{ settings?: { apPaymentsRequireApproval?: boolean } }>('/company'),
  });
  const apPaymentsRequireApproval = company?.settings?.apPaymentsRequireApproval ?? false;
  const { data: agingReport, isLoading: agingLoading } = useQuery({
    queryKey: ['ap', 'aging', asOfDate],
    queryFn: () => api.get<AgingReport>(`/ap/aging?asOfDate=${encodeURIComponent(asOfDate)}`),
    enabled: tab === 'aging',
  });
  const { data: statementData, isLoading: statementLoading } = useQuery({
    queryKey: ['ap', 'statement', statementVendorId, statementStart, statementEnd],
    queryFn: () => {
      const params = new URLSearchParams();
      if (statementStart) params.set('startDate', statementStart);
      if (statementEnd) params.set('endDate', statementEnd);
      return api.get<StatementData>(`/ap/vendors/${statementVendorId}/statement?${params.toString()}`);
    },
    enabled: tab === 'statement' && statementViewed && !!statementVendorId,
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (data: CreatePurchaseInvoiceInput) => api.post('/ap/purchase-invoices', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ap'] });
      setInvoiceModalOpen(false);
      resetInvoice();
    },
  });
  const postInvoiceMutation = useMutation({
    mutationFn: (id: string) => api.post(`/ap/purchase-invoices/${id}/post`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ap'] }),
  });
  const voidInvoiceMutation = useMutation({
    mutationFn: (id: string) => api.post(`/ap/purchase-invoices/${id}/void`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ap'] }),
  });
  const approveInvoiceMutation = useMutation({
    mutationFn: (id: string) => api.post(`/ap/purchase-invoices/${id}/approve`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ap'] }),
  });
  const createPaymentMutation = useMutation({
    mutationFn: (data: CreatePaymentInput) => api.post('/ap/payments', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ap'] });
      setPaymentModalOpen(false);
      resetPayment();
    },
  });
  const approvePaymentMutation = useMutation({
    mutationFn: (id: string) => api.post(`/ap/payments/${id}/approve`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ap'] }),
  });
  const postPaymentMutation = useMutation({
    mutationFn: (id: string) => api.post(`/ap/payments/${id}/post`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ap'] }),
  });
  const updateChequeStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'issued' | 'presented' | 'cleared' | 'bounced' }) =>
      api.patch(`/ap/payments/${id}/cheque-status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ap', 'payments'] }),
  });

  const invoiceDefaults = {
    vendorId: '',
    invoiceNumber: '',
    invoiceDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date().toISOString().slice(0, 10),
    subtotal: '0',
    taxTotal: '0',
    total: '0',
    currency: 'PKR',
    exchangeRate: '1',
    reference: '',
    notes: '',
  };
  const {
    register: regInv,
    watch: watchInv,
    handleSubmit: handleInvoiceSubmit,
    reset: resetInvoice,
    formState: { errors: errInv },
  } = useForm<z.infer<typeof invoiceFormSchema>>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: invoiceDefaults,
  });
  const watchInvCurrency = watchInv('currency');
  const paymentDefaults = {
    vendorId: '',
    paymentDate: new Date().toISOString().slice(0, 10),
    amount: '',
    paymentMethod: 'cash',
    reference: '',
    notes: '',
    chequeNumber: '',
    chequeDate: '',
    settlementExchangeRate: '',
  };
  const {
    register: regPay,
    handleSubmit: handlePaymentSubmit,
    reset: resetPayment,
    formState: { errors: errPay },
  } = useForm<CreatePaymentInput>({
    resolver: zodResolver(createPaymentSchema),
    defaultValues: paymentDefaults,
  });

  const onInvoiceSubmit = (data: z.infer<typeof invoiceFormSchema>) => {
    if (!data.vendorId) return;
    createInvoiceMutation.mutate({
      vendorId: data.vendorId,
      invoiceNumber: data.invoiceNumber,
      invoiceDate: data.invoiceDate,
      dueDate: data.dueDate,
      subtotal: data.subtotal ?? '0',
      taxTotal: data.taxTotal ?? '0',
      total: data.total ?? '0',
      currency: data.currency ?? 'PKR',
      exchangeRate: data.exchangeRate ?? '1',
      reference: data.reference || undefined,
      notes: data.notes || undefined,
    });
  };
  const onPaymentSubmit = (data: CreatePaymentInput) => {
    createPaymentMutation.mutate({
      ...data,
      chequeNumber: data.chequeNumber || undefined,
      chequeDate: data.chequeDate || undefined,
      settlementExchangeRate: data.settlementExchangeRate || undefined,
    });
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Accounts Payable</h1>

      <div className="flex gap-2 border-b border-slate-200 mb-4">
        <button
          type="button"
          onClick={() => setTab('invoices')}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg ${
            tab === 'invoices' ? 'bg-slate-100 text-slate-800 border border-b-0 border-slate-200' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Purchase Invoices
        </button>
        <button
          type="button"
          onClick={() => setTab('payments')}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg ${
            tab === 'payments' ? 'bg-slate-100 text-slate-800 border border-b-0 border-slate-200' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Payments
        </button>
        <button
          type="button"
          onClick={() => setTab('aging')}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg ${
            tab === 'aging' ? 'bg-slate-100 text-slate-800 border border-b-0 border-slate-200' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Aging
        </button>
        <button
          type="button"
          onClick={() => setTab('statement')}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg ${
            tab === 'statement' ? 'bg-slate-100 text-slate-800 border border-b-0 border-slate-200' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Statement
        </button>
      </div>

      {tab === 'invoices' && (
        <>
          <div className="flex justify-end mb-4">
            <button
              type="button"
              onClick={() => {
                resetInvoice(invoiceDefaults);
                setInvoiceModalOpen(true);
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              Add Purchase Invoice
            </button>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            {invoices.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No purchase invoices yet.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Number</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Vendor</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Date</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Due</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-700">Total</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Status</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono">{inv.invoiceNumber}</td>
                      <td className="py-3 px-4">{inv.vendorName ?? '—'}</td>
                      <td className="py-3 px-4">{formatDate(inv.invoiceDate)}</td>
                      <td className="py-3 px-4">{formatDate(inv.dueDate)}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(inv.total, inv.currency)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
                            inv.status === 'posted' ? 'bg-green-100 text-green-800' : inv.status === 'void' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {inv.status}
                        </span>
                        {inv.status === 'draft' && inv.approvedAt && (
                          <span className="ml-1 px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">Approved</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {inv.status === 'draft' && (
                          <>
                            {!inv.approvedAt && (
                              <button
                                type="button"
                                onClick={() => approveInvoiceMutation.mutate(inv.id)}
                                disabled={approveInvoiceMutation.isPending}
                                className="text-blue-600 hover:underline mr-2"
                              >
                                Approve
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => postInvoiceMutation.mutate(inv.id)}
                              disabled={postInvoiceMutation.isPending}
                              className="text-green-600 hover:underline mr-2"
                            >
                              Post
                            </button>
                            <button
                              type="button"
                              onClick={() => voidInvoiceMutation.mutate(inv.id)}
                              disabled={voidInvoiceMutation.isPending}
                              className="text-red-600 hover:underline"
                            >
                              Void
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {tab === 'aging' && (
        <>
          <div className="flex items-center gap-4 mb-4">
            <label className="text-sm font-medium text-slate-700">As of date</label>
            <input
              type="date"
              value={asOfDate}
              onChange={(e) => setAsOfDate(e.target.value)}
              className="rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            {agingLoading ? (
              <div className="p-12 text-center text-slate-500">Loading...</div>
            ) : !agingReport?.rows?.length ? (
              <div className="p-12 text-center text-slate-500">No outstanding payables.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Vendor</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-700">Total</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-700">Current</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-700">1–30</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-700">31–60</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-700">61–90</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-700">90+</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {agingReport.rows.map((r) => (
                    <tr key={r.vendorId} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-medium">{r.vendorName ?? '—'}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(String(r.totalOutstanding))}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(String(r.current))}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(String(r.days1_30))}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(String(r.days31_60))}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(String(r.days61_90))}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(String(r.days90Plus))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {tab === 'statement' && (
        <>
          <div className="flex flex-wrap items-end gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Vendor</label>
              <select
                value={statementVendorId}
                onChange={(e) => { setStatementVendorId(e.target.value); setStatementViewed(false); }}
                className="rounded border border-slate-300 px-3 py-2 text-sm min-w-[200px]"
              >
                <option value="">Select vendor</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">From</label>
              <input
                type="date"
                value={statementStart}
                onChange={(e) => { setStatementStart(e.target.value); setStatementViewed(false); }}
                className="rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">To</label>
              <input
                type="date"
                value={statementEnd}
                onChange={(e) => { setStatementEnd(e.target.value); setStatementViewed(false); }}
                className="rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setStatementViewed(true)}
              disabled={!statementVendorId}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              View statement
            </button>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            {!statementViewed ? (
              <div className="p-12 text-center text-slate-500">Select a vendor and click View statement.</div>
            ) : statementLoading ? (
              <div className="p-12 text-center text-slate-500">Loading...</div>
            ) : !statementData ? (
              <div className="p-12 text-center text-slate-500">No data.</div>
            ) : (
              <>
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                  <p className="font-medium text-slate-800">Statement of account — {statementData.vendor.name}</p>
                  <p className="text-sm text-slate-600">
                    {statementData.startDate || '—'} to {statementData.endDate || '—'}
                  </p>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="text-left py-3 px-4 font-medium text-slate-700">Date</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-700">Type</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-700">Reference</th>
                      <th className="text-right py-3 px-4 font-medium text-slate-700">Debit</th>
                      <th className="text-right py-3 px-4 font-medium text-slate-700">Credit</th>
                      <th className="text-right py-3 px-4 font-medium text-slate-700">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {statementData.transactions.length === 0 ? (
                      <tr><td colSpan={6} className="py-8 text-center text-slate-500">No transactions in range.</td></tr>
                    ) : (
                      statementData.transactions.map((t, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-3 px-4">{formatDate(t.date)}</td>
                          <td className="py-3 px-4 capitalize">{t.type}</td>
                          <td className="py-3 px-4">{t.reference}</td>
                          <td className="py-3 px-4 text-right">{t.debit ? formatCurrency(String(t.debit)) : '—'}</td>
                          <td className="py-3 px-4 text-right">{t.credit ? formatCurrency(String(t.credit)) : '—'}</td>
                          <td className="py-3 px-4 text-right font-medium">{formatCurrency(String(t.balance))}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </>
            )}
          </div>
        </>
      )}

      {tab === 'payments' && (
        <>
          <div className="flex items-center justify-end gap-4 mb-4">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={postDatedOnly}
                onChange={(e) => setPostDatedOnly(e.target.checked)}
                className="rounded border-slate-300"
              />
              Post-dated only
            </label>
            <button
              type="button"
              onClick={() => {
                resetPayment(paymentDefaults);
                setPaymentModalOpen(true);
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              Add Payment
            </button>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            {paymentsList.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No payments yet.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Date</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Vendor</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-700">Amount</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Method</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Reference</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-700">Cheque</th>
                    {apPaymentsRequireApproval && (
                      <th className="text-left py-3 px-4 font-medium text-slate-700">Status</th>
                    )}
                    <th className="text-right py-3 px-4 font-medium text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paymentsList.map((p) => {
                    const isCheque = (p.paymentMethod ?? '').toLowerCase() === 'cheque';
                    const chequeStatus = p.chequeStatus ?? (isCheque ? 'issued' : null);
                    return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">{formatDate(p.paymentDate)}</td>
                      <td className="py-3 px-4">{p.vendorName ?? '—'}</td>
                      <td className="py-3 px-4 text-right font-medium">{formatCurrency(p.amount)}</td>
                      <td className="py-3 px-4">
                        {p.paymentMethod ?? '—'}
                        {isCheque && chequeStatus && (
                          <span className={`ml-1.5 px-2 py-0.5 rounded text-xs font-medium ${
                            chequeStatus === 'cleared' ? 'bg-green-100 text-green-800' :
                            chequeStatus === 'bounced' ? 'bg-red-100 text-red-800' :
                            chequeStatus === 'presented' ? 'bg-blue-100 text-blue-800' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {chequeStatus}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">{p.reference ?? '—'}</td>
                      <td className="py-3 px-4">
                        {p.chequeNumber && <span className="font-mono text-slate-600">{p.chequeNumber}</span>}
                        {p.chequeDate && p.chequeDate > new Date().toISOString().slice(0, 10) && (
                          <span className="ml-1 px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">PDC</span>
                        )}
                        {!p.chequeNumber && !p.chequeDate && '—'}
                      </td>
                      {apPaymentsRequireApproval && (
                        <td className="py-3 px-4">
                          {p.approvedAt && (
                            <span className="ml-1 px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">Approved</span>
                          )}
                          {p.postedAt && (
                            <span className="ml-1 px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">Posted</span>
                          )}
                        </td>
                      )}
                      <td className="py-3 px-4 text-right">
                        {apPaymentsRequireApproval && (
                          <>
                            {!p.approvedAt && (
                              <button
                                type="button"
                                onClick={() => approvePaymentMutation.mutate(p.id)}
                                disabled={approvePaymentMutation.isPending}
                                className="text-blue-600 hover:underline mr-2"
                              >
                                Approve
                              </button>
                            )}
                            {p.approvedAt && !p.postedAt && (
                              <button
                                type="button"
                                onClick={() => postPaymentMutation.mutate(p.id)}
                                disabled={postPaymentMutation.isPending}
                                className="text-green-600 hover:underline mr-2"
                              >
                                Post
                              </button>
                            )}
                          </>
                        )}
                        {isCheque && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateChequeStatusMutation.mutate({ id: p.id, status: 'presented' })}
                              disabled={updateChequeStatusMutation.isPending}
                              className="text-slate-600 hover:underline mr-2 text-xs"
                            >
                              Mark presented
                            </button>
                            <button
                              type="button"
                              onClick={() => updateChequeStatusMutation.mutate({ id: p.id, status: 'cleared' })}
                              disabled={updateChequeStatusMutation.isPending}
                              className="text-green-600 hover:underline mr-2 text-xs"
                            >
                              Mark cleared
                            </button>
                            <button
                              type="button"
                              onClick={() => updateChequeStatusMutation.mutate({ id: p.id, status: 'bounced' })}
                              disabled={updateChequeStatusMutation.isPending}
                              className="text-red-600 hover:underline text-xs"
                            >
                              Mark bounced
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {invoiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setInvoiceModalOpen(false)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">New Purchase Invoice</h2>
            <form onSubmit={handleInvoiceSubmit(onInvoiceSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Vendor *</label>
                <select {...regInv('vendorId')} required className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                  <option value="">Select vendor</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Invoice number *</label>
                <input {...regInv('invoiceNumber')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                {errInv.invoiceNumber && <p className="mt-1 text-sm text-red-600">{errInv.invoiceNumber.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Invoice date *</label>
                  <input type="date" {...regInv('invoiceDate')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Due date *</label>
                  <input type="date" {...regInv('dueDate')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Currency</label>
                  <select {...regInv('currency')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                    <option value="PKR">PKR</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
                {watchInvCurrency !== 'PKR' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Exchange rate</label>
                    <input type="number" step="any" {...regInv('exchangeRate')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" placeholder="1" />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subtotal</label>
                  <input {...regInv('subtotal')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tax</label>
                  <input {...regInv('taxTotal')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Total</label>
                  <input {...regInv('total')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reference</label>
                <input {...regInv('reference')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setInvoiceModalOpen(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
                  Cancel
                </button>
                <button type="submit" disabled={createInvoiceMutation.isPending} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50">
                  {createInvoiceMutation.isPending ? 'Saving...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setPaymentModalOpen(false)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">New Payment</h2>
            <form onSubmit={handlePaymentSubmit(onPaymentSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Vendor *</label>
                <select {...regPay('vendorId')} required className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                  <option value="">Select vendor</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date *</label>
                <input type="date" {...regPay('paymentDate')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount *</label>
                <input {...regPay('amount')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                {errPay.amount && <p className="mt-1 text-sm text-red-600">{errPay.amount.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Payment method</label>
                <select {...regPay('paymentMethod')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                  <option value="cash">Cash</option>
                  <option value="bank">Bank</option>
                  <option value="cheque">Cheque</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Cheque number</label>
                <input {...regPay('chequeNumber')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" placeholder="Optional" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Cheque date</label>
                <input type="date" {...regPay('chequeDate')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Settlement exchange rate</label>
                <input type="number" step="any" {...regPay('settlementExchangeRate')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" placeholder="Optional (e.g. FC to base)" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reference</label>
                <input {...regPay('reference')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setPaymentModalOpen(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
                  Cancel
                </button>
                <button type="submit" disabled={createPaymentMutation.isPending} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50">
                  {createPaymentMutation.isPending ? 'Saving...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ApPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading...</div>}>
      <ApPageContent />
    </Suspense>
  );
}
