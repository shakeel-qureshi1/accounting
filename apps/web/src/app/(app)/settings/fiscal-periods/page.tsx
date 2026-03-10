'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';

interface FiscalPeriod {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isLocked: boolean;
}

export default function FiscalPeriodsPage() {
  const queryClient = useQueryClient();

  const { data: periods = [], isLoading } = useQuery({
    queryKey: ['fiscal-periods'],
    queryFn: async () => {
      const res = await api.get<FiscalPeriod[] | { data: FiscalPeriod[] }>(
        '/fiscal-periods'
      );
      return Array.isArray(res) ? res : (res as { data: FiscalPeriod[] }).data ?? [];
    },
  });

  const lockMutation = useMutation({
    mutationFn: (id: string) => api.post(`/fiscal-periods/${id}/lock`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fiscal-periods'] });
    },
  });

  const unlockMutation = useMutation({
    mutationFn: (id: string) => api.post(`/fiscal-periods/${id}/unlock`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fiscal-periods'] });
    },
  });

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">
        Fiscal Periods
      </h1>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow">
        {isLoading ? (
          <div className="p-8 text-center text-slate-500">Loading...</div>
        ) : (
          <>
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    Start Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    End Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {periods.map((period, idx) => (
                  <tr
                    key={period.id}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-slate-900">
                      {period.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                      {formatDate(period.startDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                      {formatDate(period.endDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          period.isLocked
                            ? 'border-green-200 bg-green-100 text-green-800'
                            : 'border-yellow-200 bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {period.isLocked ? 'Locked' : 'Open'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {period.isLocked ? (
                        <button
                          type="button"
                          onClick={() => unlockMutation.mutate(period.id)}
                          disabled={unlockMutation.isPending}
                          className="rounded bg-amber-600 px-2 py-1 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          Unlock
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => lockMutation.mutate(period.id)}
                          disabled={lockMutation.isPending}
                          className="rounded bg-green-600 px-2 py-1 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          Lock
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {periods.length === 0 && (
              <div className="p-8 text-center text-slate-500">
                No fiscal periods found.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
