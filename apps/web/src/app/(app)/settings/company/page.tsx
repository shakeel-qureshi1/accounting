'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

interface DefaultAccountCodes {
  receivable?: string;
  revenue?: string;
  cash?: string;
  payable?: string;
  expense?: string;
}

interface CompanyData {
  id?: string;
  name: string;
  legalName?: string;
  ntn?: string;
  industry?: string;
  baseCurrency?: string;
  address?: string;
  phone?: string;
  email?: string;
  settings?: {
    defaultAccountCodes?: DefaultAccountCodes;
    apRequiresApproval?: boolean;
    apPaymentsRequireApproval?: boolean;
    realizedGainLossAccountId?: string | null;
  };
}

interface FlatAccount {
  id: string;
  code: string;
  name: string;
}

export default function CompanySettingsPage() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<CompanyData>({
    name: '',
    legalName: '',
    ntn: '',
    industry: '',
    baseCurrency: 'PKR',
    address: '',
    phone: '',
    email: '',
  });
  const [defaultAccounts, setDefaultAccounts] = useState<DefaultAccountCodes>({
    receivable: '',
    revenue: '',
    cash: '',
    payable: '',
    expense: '',
  });
  const [apRequiresApproval, setApRequiresApproval] = useState(false);
  const [apPaymentsRequireApproval, setApPaymentsRequireApproval] = useState(false);
  const [realizedGainLossAccountId, setRealizedGainLossAccountId] = useState<string>('');

  const { data: accountsTree } = useQuery({
    queryKey: ['accounts', 'tree'],
    queryFn: () => api.get<{ id: string; code: string; name: string; isGroup: boolean; children?: unknown[] }[]>('/accounts/tree'),
  });
  const flatAccounts: FlatAccount[] = accountsTree
    ? (function flatten(acc: FlatAccount[], nodes: { id: string; code: string; name: string; isGroup: boolean; children?: unknown[] }[]): FlatAccount[] {
        for (const n of nodes) {
          if (!n.isGroup) acc.push({ id: n.id, code: n.code, name: n.name });
          if (n.children?.length) flatten(acc, n.children as { id: string; code: string; name: string; isGroup: boolean; children?: unknown[] }[]);
        }
        return acc;
      })([], accountsTree)
    : [];

  const { data, isLoading } = useQuery({
    queryKey: ['company'],
    queryFn: async () => {
      const res = await api.get<CompanyData>('/company');
      return res as CompanyData;
    },
  });

  useEffect(() => {
    if (data) {
      setFormData((prev) => ({ ...prev, ...data }));
      const codes = (data as CompanyData).settings?.defaultAccountCodes;
      if (codes) {
        setDefaultAccounts((prev) => ({
          receivable: codes.receivable ?? prev.receivable,
          revenue: codes.revenue ?? prev.revenue,
          cash: codes.cash ?? prev.cash,
          payable: codes.payable ?? prev.payable,
          expense: codes.expense ?? prev.expense,
        }));
      }
      setApRequiresApproval((data as CompanyData).settings?.apRequiresApproval ?? false);
      setApPaymentsRequireApproval((data as CompanyData).settings?.apPaymentsRequireApproval ?? false);
      setRealizedGainLossAccountId((data as CompanyData).settings?.realizedGainLossAccountId ?? '');
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (payload: CompanyData) => api.put('/company', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate({
      ...formData,
      settings: {
        ...(formData.settings ?? {}),
        defaultAccountCodes: defaultAccounts,
        apRequiresApproval,
        apPaymentsRequireApproval,
        realizedGainLossAccountId: realizedGainLossAccountId || null,
      },
    });
  };

  const update = (field: keyof CompanyData, value: string) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">
        Company Settings
      </h1>

      {isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">
          Loading...
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="max-w-2xl space-y-6 rounded-lg border border-slate-200 bg-white p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="text-sm font-medium text-slate-700">
                Company Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => update('name', e.target.value)}
                required
                className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="text-sm font-medium text-slate-700">
                Legal Name
              </label>
              <input
                type="text"
                value={formData.legalName ?? ''}
                onChange={(e) => update('legalName', e.target.value)}
                className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">NTN</label>
              <input
                type="text"
                value={formData.ntn ?? ''}
                onChange={(e) => update('ntn', e.target.value)}
                placeholder="National Tax Number"
                className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">
                Industry
              </label>
              <input
                type="text"
                value={formData.industry ?? ''}
                onChange={(e) => update('industry', e.target.value)}
                className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">
                Base Currency
              </label>
              <select
                value={formData.baseCurrency ?? 'PKR'}
                onChange={(e) => update('baseCurrency', e.target.value)}
                className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="PKR">PKR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="text-sm font-medium text-slate-700">
                Address
              </label>
              <textarea
                value={formData.address ?? ''}
                onChange={(e) => update('address', e.target.value)}
                rows={3}
                className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Phone</label>
              <input
                type="text"
                value={formData.phone ?? ''}
                onChange={(e) => update('phone', e.target.value)}
                className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={formData.email ?? ''}
                onChange={(e) => update('email', e.target.value)}
                className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-800">Default accounts (AR/AP)</h2>
            <p className="mb-4 text-xs text-slate-500">
              Chart of account codes used when posting sales invoices, receipts, purchase invoices, and payments to the ledger. Leave blank to use system defaults (e.g. 1121, 4101, 1111, 2111, 5101 for Pakistan CoA).
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">Receivable (AR)</label>
                <input
                  type="text"
                  value={defaultAccounts.receivable ?? ''}
                  onChange={(e) => setDefaultAccounts((p) => ({ ...p, receivable: e.target.value }))}
                  placeholder="e.g. 1121"
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">Revenue (sales)</label>
                <input
                  type="text"
                  value={defaultAccounts.revenue ?? ''}
                  onChange={(e) => setDefaultAccounts((p) => ({ ...p, revenue: e.target.value }))}
                  placeholder="e.g. 4101"
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">Cash</label>
                <input
                  type="text"
                  value={defaultAccounts.cash ?? ''}
                  onChange={(e) => setDefaultAccounts((p) => ({ ...p, cash: e.target.value }))}
                  placeholder="e.g. 1111"
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">Payable (AP)</label>
                <input
                  type="text"
                  value={defaultAccounts.payable ?? ''}
                  onChange={(e) => setDefaultAccounts((p) => ({ ...p, payable: e.target.value }))}
                  placeholder="e.g. 2111"
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">Expense (purchases)</label>
                <input
                  type="text"
                  value={defaultAccounts.expense ?? ''}
                  onChange={(e) => setDefaultAccounts((p) => ({ ...p, expense: e.target.value }))}
                  placeholder="e.g. 5101"
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-800">Accounts Payable (AP)</h2>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={apRequiresApproval}
                onChange={(e) => setApRequiresApproval(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">Require approval for purchase invoices (maker-checker)</span>
            </label>
            <p className="mt-1 text-xs text-slate-500">
              When enabled, purchase invoices must be approved before they can be posted. Use the Approve action on the AP page.
            </p>
            <label className="mt-3 flex items-center gap-2">
              <input
                type="checkbox"
                checked={apPaymentsRequireApproval}
                onChange={(e) => setApPaymentsRequireApproval(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">Require approval for AP payments (maker-checker)</span>
            </label>
            <p className="mt-1 text-xs text-slate-500">
              When enabled, payments are recorded only after approval. Use the Approve action on the AP Payments tab.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-800">Multi-currency (FX)</h2>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Realized gain/loss account</label>
              <select
                value={realizedGainLossAccountId}
                onChange={(e) => setRealizedGainLossAccountId(e.target.value)}
                className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">— None —</option>
                {flatAccounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
                ))}
              </select>
              <p className="text-xs text-slate-500">
                GL account for realized FX gain/loss when settling foreign-currency invoices with a different rate. Leave empty to skip G/L posting.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="rounded-md bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
