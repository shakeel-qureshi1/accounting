'use client';

import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';

interface AuditLogRow {
  id: string;
  userId: string;
  tableName: string;
  recordId: string;
  action: 'create' | 'update' | 'delete';
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  createdAt: string;
  userEmail?: string;
  userName?: string;
}

const LIMIT = 100;

function JsonCell({ value }: { value: Record<string, unknown> | null }) {
  const [expanded, setExpanded] = useState(false);
  if (value == null) return <span className="text-slate-400">—</span>;
  const str = JSON.stringify(value);
  const truncated = str.length > 80 ? str.slice(0, 80) + '…' : str;
  return (
    <div className="max-w-[200px]">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="text-left text-sm text-slate-700 hover:text-slate-900 font-mono break-all"
      >
        {expanded ? str : truncated}
      </button>
    </div>
  );
}

export default function AuditLogPage() {
  const [tableNameFilter, setTableNameFilter] = useState('');
  const [appliedTableFilter, setAppliedTableFilter] = useState('');
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<AuditLogRow[]>([]);

  const params = new URLSearchParams();
  params.set('limit', String(LIMIT));
  params.set('offset', String(page * LIMIT));
  if (appliedTableFilter) params.set('tableName', appliedTableFilter);

  const { data = [], isLoading, isFetching } = useQuery({
    queryKey: ['audit-logs', page, appliedTableFilter],
    queryFn: async () => {
      const res = await api.get<AuditLogRow[]>(`/audit-logs?${params.toString()}`);
      return Array.isArray(res) ? res : [];
    },
  });

  useEffect(() => {
    if (page === 0) {
      setItems(data);
    } else {
      setItems((prev) => [...prev.slice(0, page * LIMIT), ...data]);
    }
  }, [data, page]);

  const applyFilter = useCallback(() => {
    setAppliedTableFilter(tableNameFilter.trim());
    setPage(0);
    setItems([]);
  }, [tableNameFilter]);

  const loadMore = useCallback(() => {
    setPage((p) => p + 1);
  }, []);

  const hasMore = data.length === LIMIT;
  const showLoadMore = page === 0 ? hasMore : items.length > 0 && hasMore;

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-900">Audit Log</h1>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Filter by entity (table name)"
            value={tableNameFilter}
            onChange={(e) => setTableNameFilter(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyFilter()}
            className="rounded border border-slate-300 px-3 py-2 text-sm w-56"
          />
          <button
            type="button"
            onClick={applyFilter}
            className="rounded-md bg-slate-700 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Apply
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow">
        {isLoading && page === 0 ? (
          <div className="p-12 text-center text-slate-500">Loading...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                      User
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                      Entity
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                      Record ID
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                      Action
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                      Old
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                      New
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {items.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {formatDate(row.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {row.userEmail ?? row.userName ?? row.userId}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-700">
                        {row.tableName}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600 text-xs">
                        {row.recordId.slice(0, 8)}…
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${
                            row.action === 'create'
                              ? 'bg-green-100 text-green-800'
                              : row.action === 'update'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {row.action}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <JsonCell value={row.oldValues} />
                      </td>
                      <td className="px-4 py-3">
                        <JsonCell value={row.newValues} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {items.length === 0 && !isLoading && (
              <div className="p-8 text-center text-slate-500">
                No audit log entries found.
              </div>
            )}
            {showLoadMore && (
              <div className="border-t border-slate-200 px-4 py-3 flex justify-center">
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={isFetching}
                  className="rounded-md bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-50"
                >
                  {isFetching ? 'Loading…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
