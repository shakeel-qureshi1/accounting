'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { createAccountSchema, AccountType } from '@accounting/shared';
import { z } from 'zod';

const accountFormSchema = createAccountSchema.extend({
  parentId: z
    .union([z.string().uuid(), z.literal('')])
    .optional()
    .transform((v) => (v === '' ? undefined : v)),
});

type CreateAccountFormData = z.infer<typeof accountFormSchema>;

interface AccountNode {
  id: string;
  code: string;
  name: string;
  accountType: string;
  openingBalance: string;
  openingBalanceType?: string | null;
  isGroup: boolean;
  children: AccountNode[];
}

const ACCOUNT_TYPE_BADGES: Record<string, string> = {
  asset: 'bg-blue-100 text-blue-800',
  liability: 'bg-red-100 text-red-800',
  equity: 'bg-purple-100 text-purple-800',
  revenue: 'bg-green-100 text-green-800',
  expense: 'bg-orange-100 text-orange-800',
  cogs: 'bg-yellow-100 text-yellow-800',
};

function flattenAccounts(nodes: AccountNode[]): { id: string; code: string; name: string; level: number }[] {
  const result: { id: string; code: string; name: string; level: number }[] = [];
  function walk(n: AccountNode[], level: number) {
    for (const node of n) {
      result.push({ id: node.id, code: node.code, name: node.name, level });
      if (node.children?.length) walk(node.children, level + 1);
    }
  }
  walk(nodes, 0);
  return result;
}

function TreeNode({
  node,
  level,
  expanded,
  onToggle,
}: {
  node: AccountNode;
  level: number;
  expanded: Set<string>;
  onToggle: (id: string) => void;
}) {
  const hasChildren = node.children?.length > 0;
  const isExpanded = expanded.has(node.id);
  const badgeClass = ACCOUNT_TYPE_BADGES[node.accountType] ?? 'bg-slate-100 text-slate-800';

  const displayBalance = node.isGroup
    ? ''
    : formatCurrency(
        (node.openingBalanceType === 'credit' ? -1 : 1) * parseFloat(node.openingBalance || '0')
      );

  return (
    <div>
      <div
        className="flex items-center gap-3 py-2 hover:bg-slate-50 rounded"
        style={{ paddingLeft: `${16 + level * 16}px` }}
      >
        <button
          type="button"
          onClick={() => hasChildren && onToggle(node.id)}
          className="w-5 h-5 flex items-center justify-center text-slate-500 shrink-0"
        >
          {hasChildren ? (isExpanded ? '−' : '+') : ' '}
        </button>
        <span className={`font-mono text-sm text-slate-600 w-20 shrink-0`}>{node.code}</span>
        <span className={`flex-1 ${node.isGroup ? 'font-bold' : ''}`}>{node.name}</span>
        <span className={`px-2 py-0.5 rounded text-xs font-medium shrink-0 ${badgeClass}`}>
          {node.accountType}
        </span>
        {!node.isGroup && (
          <span className="text-sm text-slate-600 w-28 text-right shrink-0">{displayBalance}</span>
        )}
      </div>
      {hasChildren && isExpanded &&
        node.children.map((child) => (
          <TreeNode
            key={child.id}
            node={child}
            level={level + 1}
            expanded={expanded}
            onToggle={onToggle}
          />
        ))}
    </div>
  );
}

function parseOpeningBalancesCsv(csv: string): { code: string; openingBalance: string; openingBalanceType: 'debit' | 'credit' }[] {
  const lines = csv.trim().split(/\r?\n/).filter(Boolean);
  const rows: { code: string; openingBalance: string; openingBalanceType: 'debit' | 'credit' }[] = [];
  const header = lines[0]?.toLowerCase() ?? '';
  const hasHeader = header.includes('code') && (header.includes('debit') || header.includes('opening'));
  const start = hasHeader ? 1 : 0;
  for (let i = start; i < lines.length; i++) {
    const parts = lines[i]!.split(',').map((p) => p.trim().replace(/^["']|["']$/g, ''));
    const code = parts[0] ?? '';
    const openingBalance = parts[1] ?? '0';
    const typeRaw = (parts[2] ?? 'debit').toLowerCase();
    const openingBalanceType = typeRaw === 'credit' ? 'credit' : 'debit';
    if (code) rows.push({ code, openingBalance, openingBalanceType });
  }
  return rows;
}

export default function AccountsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [obModalOpen, setObModalOpen] = useState(false);
  const [obCsv, setObCsv] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const queryClient = useQueryClient();

  const { data: tree, isLoading } = useQuery({
    queryKey: ['accounts', 'tree'],
    queryFn: () => api.get<AccountNode[]>('/accounts/tree'),
  });

  const { data: flatAccounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api.get<AccountNode[]>('/accounts'),
  });

  const flatList = useMemo(() => {
    if (Array.isArray(flatAccounts)) {
      return flatAccounts.map((a: { id: string; code: string; name: string }) => ({
        id: a.id,
        code: a.code,
        name: a.name,
      }));
    }
    return tree ? flattenAccounts(tree) : [];
  }, [tree, flatAccounts]);

  const createMutation = useMutation({
    mutationFn: (data: CreateAccountFormData) => api.post('/accounts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['accounts', 'tree'] });
      setModalOpen(false);
    },
  });

  const obMutation = useMutation({
    mutationFn: (data: { code: string; openingBalance: string; openingBalanceType: 'debit' | 'credit' }[]) =>
      api.post<{ updated: number; notFound: string[]; errors: string[] }>('/accounts/opening-balances', { data }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['accounts', 'tree'] });
      setObModalOpen(false);
      setObCsv('');
      alert(`Updated ${res?.updated ?? 0} account(s).${(res?.notFound?.length ?? 0) > 0 ? ` Not found: ${res.notFound.join(', ')}` : ''}`);
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateAccountFormData>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: {
      code: '',
      name: '',
      accountType: AccountType.ASSET,
      parentId: undefined,
      isGroup: false,
      description: '',
    },
  });

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onSubmit = (data: CreateAccountFormData) => {
    createMutation.mutate(data);
  };

  const openModal = () => {
    reset();
    setModalOpen(true);
  };

  const accountTypes = Object.values(AccountType);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Chart of Accounts</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setObModalOpen(true)}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium shadow-sm"
          >
            Import opening balances
          </button>
          <button
            type="button"
            onClick={openModal}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm"
          >
            Add Account
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          </div>
        ) : tree && tree.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {tree.map((node) => (
              <TreeNode
                key={node.id}
                node={node}
                level={0}
                expanded={expanded}
                onToggle={toggleExpand}
              />
            ))}
          </div>
        ) : (
          <div className="p-12 text-center text-slate-500">No accounts yet. Add your first account.</div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setModalOpen(false)}
            onKeyDown={(e) => e.key === 'Escape' && setModalOpen(false)}
            role="button"
            tabIndex={0}
            aria-label="Close modal"
          />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Add Account</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Code</label>
                <input
                  {...register('code')}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder="e.g. 1000"
                />
                {errors.code && (
                  <p className="mt-1 text-sm text-red-600">{errors.code.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                <input
                  {...register('name')}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder="Account name"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Account Type</label>
                <select
                  {...register('accountType')}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                >
                  {accountTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Parent Account</label>
                <select
                  {...register('parentId')}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">None</option>
                  {flatList.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} - {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isGroup"
                  {...register('isGroup')}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="isGroup" className="text-sm font-medium text-slate-700">
                  Group account
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  {...register('description')}
                  rows={2}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder="Optional description"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
                >
                  {createMutation.isPending ? 'Saving...' : 'Add Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {obModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setObModalOpen(false)}
            onKeyDown={(e) => e.key === 'Escape' && setObModalOpen(false)}
            role="button"
            tabIndex={0}
            aria-label="Close modal"
          />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-2">Import opening balances</h2>
            <p className="text-sm text-slate-600 mb-3">
              Paste CSV with columns: <code className="bg-slate-100 px-1 rounded">code</code>,{' '}
              <code className="bg-slate-100 px-1 rounded">openingBalance</code>,{' '}
              <code className="bg-slate-100 px-1 rounded">debit</code> or <code className="bg-slate-100 px-1 rounded">credit</code>. Header row optional.
            </p>
            <textarea
              value={obCsv}
              onChange={(e) => setObCsv(e.target.value)}
              rows={10}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              placeholder={'code,openingBalance,debit\n1000,50000,debit\n2000,30000,credit'}
            />
            <div className="flex gap-3 pt-3">
              <button
                type="button"
                onClick={() => setObModalOpen(false)}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const data = parseOpeningBalancesCsv(obCsv);
                  if (data.length === 0) {
                    alert('No valid rows. Use code, openingBalance, debit|credit.');
                    return;
                  }
                  obMutation.mutate(data);
                }}
                disabled={obMutation.isPending}
                className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium disabled:opacity-50"
              >
                {obMutation.isPending ? 'Importing...' : 'Import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
