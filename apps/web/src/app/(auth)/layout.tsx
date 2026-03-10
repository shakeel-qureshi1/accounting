'use client';

import { cn } from '@/lib/utils';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div
        className={cn(
          'w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-sm'
        )}
      >
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-blue-600">Accounting</h1>
        </div>
        {children}
      </div>
    </div>
  );
}
