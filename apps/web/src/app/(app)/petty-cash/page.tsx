'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { createPettyCashAccountSchema, replenishPettyCashSchema, type CreatePettyCashAccountInput, type ReplenishPettyCashInput } from '@accounting/shared';
import { z } from 'zod';

type FormData = z.infer<typeof createPettyCashAccountSchema>;
type ReplenishFormData = z.infer<typeof replenishPettyCashSchema>;

interface BankAccount {
  id: string;
  name: string;
  accountNumber?: string;
  currency: string;
  isActive: boolean;
}

interface PettyCashAccount {
  id: string;
  name: string;
  currency: string;
  glAccountId: string;
  imprestAmount: string;
  isActive: boolean;
  glAccountCode: string | null;
  glAccountName: string | null;
}

interface AccountOption {
  id: string;
  code: string;
  name: string;
  isGroup?: boolean;
}

function flattenAccounts(nodes: { id: string; code: string; name: string; isGroup: boolean; children?: unknown[] }[]): AccountOption[] {
  const result: AccountOption[] = [];
  function walk(n: typeof nodes) {
    for (const node of n) {
      result.push({ id: node.id, code: node.code, name: node.name, isGroup: node.isGroup });
      if (node.children?.length) walk(node.children as typeof nodes);
    }
  }
  walk(nodes);
  return result;
}

export default function PettyCashPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PettyCashAccount | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [replenishAccount, setReplenishAccount] = useState<PettyCashAccount | null>(null);
  const queryClient = useQueryClient();

  const { data: list = [], isLoading } = useQuery({
    queryKey: ['petty-cash-accounts'],
    queryFn: () => api.get<PettyCashAccount[]>('/petty-cash-accounts'),
  });

  const { data: bankAccounts = [] } = useQuery({
    queryKey: ['bank-accounts'],
    queryFn: () => api.get<BankAccount[]>('/bank-accounts'),
    enabled: !!replenishAccount,
  });

  const { data: tree } = useQuery({
    queryKey: ['accounts', 'tree'],
    queryFn: () => api.get<{ id: string; code: string; name: string; isGroup: boolean; children?: unknown[] }[]>('/accounts/tree'),
  });

  const leafAccounts = tree ? flattenAccounts(tree).filter((a) => !a.isGroup) : [];

  const defaultValues: FormData = {
    name: '',
    currency: 'PKR',
    glAccountId: '',
    imprestAmount: '0',
  };

  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm<FormData>({
    resolver: zodResolver(createPettyCashAccountSchema),
    defaultValues,
  });

  const replenishDefaultValues: ReplenishFormData = { amount: '', fromBankAccountId: '', reference: '' };
  const replenishForm = useForm<ReplenishFormData>({
    resolver: zodResolver(replenishPettyCashSchema),
    defaultValues: replenishDefaultValues,
  });

  const replenishMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ReplenishPettyCashInput }) =>
      api.post(`/petty-cash-accounts/${id}/replenish`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['petty-cash-accounts'] });
      setReplenishAccount(null);
      replenishForm.reset(replenishDefaultValues);
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreatePettyCashAccountInput) => api.post('/petty-cash-accounts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['petty-cash-accounts'] });
      setModalOpen(false);
      setEditing(null);
      reset(defaultValues);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: FormData }) => api.put(`/petty-cash-accounts/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['petty-cash-accounts'] });
      setModalOpen(false);
      setEditing(null);
      reset(defaultValues);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/petty-cash-accounts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['petty-cash-accounts'] });
      setDeleteId(null);
    },
  });

  const openCreate = () => {
    setEditing(null);
    reset(defaultValues);
    setModalOpen(true);
  };

  const openEdit = (p: PettyCashAccount) => {
    setEditing(p);
    setValue('name', p.name);
    setValue('currency', p.currency);
    setValue('glAccountId', p.glAccountId);
    setValue('imprestAmount', p.imprestAmount);
    setModalOpen(true);
  };

  const onSubmit = (data: FormData) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const onReplenishSubmit = (data: ReplenishFormData) => {
    if (!replenishAccount) return;
    replenishMutation.mutate({ id: replenishAccount.id, data });
  };

  const openReplenish = (p: PettyCashAccount) => {
    setReplenishAccount(p);
    replenishForm.reset(replenishDefaultValues);
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Petty Cash</h1>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm"
        >
          Add Petty Cash Account
        </button>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          </div>
        ) : list.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No petty cash accounts yet. Add one and link it to a GL account (e.g. Petty Cash).
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Name</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">GL Account</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-700">Currency</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Imprest amount</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-800">{p.name}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {p.glAccountCode} {p.glAccountName ? `— ${p.glAccountName}` : ''}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{p.currency}</td>
                    <td className="py-3 px-4 text-right">{formatCurrency(p.imprestAmount, p.currency)}</td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/petty-cash/register/${p.id}`}
                        className="text-blue-600 hover:underline mr-3"
                      >
                        Register
                      </Link>
                      <button type="button" onClick={() => openReplenish(p)} className="text-blue-600 hover:underline mr-3">
                        Replenish
                      </button>
                      <button type="button" onClick={() => openEdit(p)} className="text-blue-600 hover:underline mr-3">
                        Edit
                      </button>
                      <button type="button" onClick={() => setDeleteId(p.id)} className="text-red-600 hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => { setModalOpen(false); setEditing(null); }}
            onKeyDown={(e) => e.key === 'Escape' && (setModalOpen(false), setEditing(null))}
            role="button"
            tabIndex={0}
            aria-label="Close modal"
          />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              {editing ? 'Edit Petty Cash Account' : 'Add Petty Cash Account'}
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                <input {...register('name')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Currency</label>
                <input {...register('currency')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">GL Account *</label>
                <select {...register('glAccountId')} required className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                  <option value="">Select account</option>
                  {leafAccounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
                  ))}
                </select>
                {errors.glAccountId && <p className="mt-1 text-sm text-red-600">{errors.glAccountId.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Imprest amount</label>
                <input {...register('imprestAmount')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setModalOpen(false); setEditing(null); }}
                  className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
                >
                  {editing ? (updateMutation.isPending ? 'Saving...' : 'Save') : (createMutation.isPending ? 'Adding...' : 'Add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {replenishAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => { setReplenishAccount(null); }}
            onKeyDown={(e) => e.key === 'Escape' && setReplenishAccount(null)}
            role="button"
            tabIndex={0}
            aria-label="Close modal"
          />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              Replenish: {replenishAccount.name}
            </h2>
            <form onSubmit={replenishForm.handleSubmit(onReplenishSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">From bank account *</label>
                <select
                  {...replenishForm.register('fromBankAccountId')}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Select bank account</option>
                  {bankAccounts.filter((b) => b.isActive).map((b) => (
                    <option key={b.id} value={b.id}>{b.name}{b.accountNumber ? ` (${b.accountNumber})` : ''}</option>
                  ))}
                </select>
                {replenishForm.formState.errors.fromBankAccountId && (
                  <p className="mt-1 text-sm text-red-600">{replenishForm.formState.errors.fromBankAccountId.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount *</label>
                <input
                  {...replenishForm.register('amount')}
                  type="text"
                  inputMode="decimal"
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
                {replenishForm.formState.errors.amount && (
                  <p className="mt-1 text-sm text-red-600">{replenishForm.formState.errors.amount.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reference (optional)</label>
                <input {...replenishForm.register('reference')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReplenishAccount(null)}
                  className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={replenishMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
                >
                  {replenishMutation.isPending ? 'Posting...' : 'Replenish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setDeleteId(null)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 p-6 max-w-sm">
            <p className="text-slate-700 mb-4">Delete this petty cash account? The GL account will not be affected.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(deleteId)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
