'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { createExchangeRateSchema, type CreateExchangeRateInput, type BulkExchangeRatesInput } from '@accounting/shared';

interface Currency {
  code: string;
  name: string;
  symbol: string | null;
}

interface ExchangeRateRow {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: string;
  effectiveDate: string;
}

const CSV_FORMAT = 'date (YYYY-MM-DD), from_currency (e.g. USD), to_currency (e.g. PKR), rate. First row can be a header.';

function parseRatesCsv(csv: string): BulkExchangeRatesInput['rates'] {
  const lines = csv.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return [];
  const rows = lines.map((line) => line.split(',').map((c) => c.trim()));
  const isHeader = (row: string[]) => {
    const first = (row[0] ?? '').toLowerCase();
    return first === 'date' || first === 'effective_date' || /^\d{4}-\d{2}-\d{2}$/.test(first) === false;
  };
  const firstRow = rows[0];
  const start = firstRow && isHeader(firstRow) ? 1 : 0;
  const rates: BulkExchangeRatesInput['rates'] = [];
  for (let i = start; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;
    const [effectiveDate, fromCurrency, toCurrency, rate] = row;
    if (!effectiveDate || !fromCurrency || !toCurrency || !rate) continue;
    rates.push({
      effectiveDate,
      fromCurrency,
      toCurrency,
      rate,
    });
  }
  return rates;
}

export default function ExchangeRatesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCsv, setImportCsv] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const parsedRates = useMemo(() => parseRatesCsv(importCsv), [importCsv]);

  const { data: currencies = [] } = useQuery({
    queryKey: ['currencies'],
    queryFn: () => api.get<Currency[]>('/currencies'),
  });
  const { data: rates = [], isLoading } = useQuery({
    queryKey: ['currencies', 'rates'],
    queryFn: () => api.get<ExchangeRateRow[]>('/currencies/rates'),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateExchangeRateInput) => api.post('/currencies/rates', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currencies'] });
      setModalOpen(false);
      reset(defaultValues);
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/currencies/rates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currencies'] });
      setDeleteId(null);
    },
  });

  const bulkImportMutation = useMutation({
    mutationFn: (body: BulkExchangeRatesInput) =>
      api.post<{ count: number; ids: string[]; errors?: { index: number; message: string }[] }>('/currencies/rates/bulk', body),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['currencies'] });
      if (!data?.errors?.length) {
        setImportModalOpen(false);
        setImportCsv('');
      }
    },
  });

  const [sbpMessage, setSbpMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fetchSbpMutation = useMutation({
    mutationFn: (body?: { url?: string }) =>
      api.post<{ count: number; message?: string }>('/currencies/rates/fetch-sbp', body ?? {}),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['currencies'] });
      setSbpMessage({ type: 'success', text: `Imported ${data?.count ?? 0} rates.` });
      setTimeout(() => setSbpMessage(null), 5000);
    },
    onError: (err: Error) => {
      const text = err.message?.includes('not configured') ? 'SBP URL not configured.' : err.message || 'Failed to fetch SBP rates.';
      setSbpMessage({ type: 'error', text });
      setTimeout(() => setSbpMessage(null), 5000);
    },
  });

  const defaultValues: CreateExchangeRateInput = {
    fromCurrency: 'USD',
    toCurrency: 'PKR',
    rate: '',
    effectiveDate: new Date().toISOString().slice(0, 10),
  };
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateExchangeRateInput>({
    resolver: zodResolver(createExchangeRateSchema),
    defaultValues,
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Exchange Rates</h1>
        <div className="flex flex-wrap items-center gap-2">
          {sbpMessage && (
            <span className={`text-sm ${sbpMessage.type === 'success' ? 'text-green-700' : 'text-red-700'}`}>
              {sbpMessage.text}
            </span>
          )}
          <button
            type="button"
            onClick={() => fetchSbpMutation.mutate({})}
            disabled={fetchSbpMutation.isPending}
            className="rounded-md border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {fetchSbpMutation.isPending ? 'Fetching…' : 'Fetch from SBP'}
          </button>
          <button
            type="button"
            onClick={() => { setImportCsv(''); bulkImportMutation.reset(); setImportModalOpen(true); }}
            className="rounded-md border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Import rates
          </button>
          <button
            type="button"
            onClick={() => { reset(defaultValues); setModalOpen(true); }}
            className="rounded-md bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700"
          >
            Add rate
          </button>
        </div>
      </div>

      <p className="mb-4 text-sm text-slate-600">
        Record exchange rates (e.g. 1 USD = X PKR) for a given date. Used for reporting and converting foreign currency amounts.
      </p>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          </div>
        ) : rates.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No exchange rates yet. Add a rate (e.g. USD → PKR).</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left py-3 px-4 font-medium text-slate-700">From</th>
                <th className="text-left py-3 px-4 font-medium text-slate-700">To</th>
                <th className="text-right py-3 px-4 font-medium text-slate-700">Rate</th>
                <th className="text-left py-3 px-4 font-medium text-slate-700">Effective date</th>
                <th className="text-right py-3 px-4 font-medium text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rates.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium">{r.fromCurrency}</td>
                  <td className="py-3 px-4">{r.toCurrency}</td>
                  <td className="py-3 px-4 text-right">{r.rate}</td>
                  <td className="py-3 px-4">{formatDate(r.effectiveDate)}</td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => setDeleteId(r.id)} className="text-red-600 hover:underline">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setModalOpen(false)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Add exchange rate</h2>
            <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">From currency</label>
                  <select {...register('fromCurrency')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">To currency</label>
                  <select {...register('toCurrency')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm">
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Rate (1 from = X to)</label>
                <input {...register('rate')} type="text" inputMode="decimal" placeholder="e.g. 278.5" className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                {errors.rate && <p className="mt-1 text-sm text-red-600">{errors.rate.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Effective date</label>
                <input type="date" {...register('effectiveDate')} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50">
                  {createMutation.isPending ? 'Adding...' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => { setImportModalOpen(false); setImportCsv(''); bulkImportMutation.reset(); }} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-2">Import exchange rates</h2>
            <p className="text-sm text-slate-600 mb-3">{CSV_FORMAT}</p>
            <textarea
              value={importCsv}
              onChange={(e) => setImportCsv(e.target.value)}
              placeholder={'2024-01-15,USD,PKR,278.5\n2024-01-16,USD,PKR,279.1'}
              rows={8}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm font-mono"
            />
            {parsedRates.length > 0 && (
              <p className="text-sm text-slate-500 mt-1">{parsedRates.length} row(s) parsed.</p>
            )}
            {bulkImportMutation.data?.errors && bulkImportMutation.data.errors.length > 0 && (
              <div className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
                <p className="font-medium mb-1">Validation errors:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  {bulkImportMutation.data.errors.map((e) => (
                    <li key={e.index}>Row {e.index + 1}: {e.message}</li>
                  ))}
                </ul>
              </div>
            )}
            {bulkImportMutation.isSuccess && bulkImportMutation.data && !bulkImportMutation.data.errors?.length && (
              <p className="mt-3 text-sm text-green-700">{bulkImportMutation.data.count} rate(s) imported.</p>
            )}
            <div className="flex gap-3 mt-4">
              <button
                type="button"
                onClick={() => { setImportModalOpen(false); setImportCsv(''); bulkImportMutation.reset(); }}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (parsedRates.length === 0) return;
                  bulkImportMutation.mutate({ rates: parsedRates });
                }}
                disabled={parsedRates.length === 0 || bulkImportMutation.isPending}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
              >
                {bulkImportMutation.isPending ? 'Importing...' : 'Import'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setDeleteId(null)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl border border-slate-200 p-6 max-w-sm">
            <p className="text-slate-700 mb-4">Delete this exchange rate?</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
                Cancel
              </button>
              <button type="button" onClick={() => deleteMutation.mutate(deleteId)} disabled={deleteMutation.isPending} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
