'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';

const COA_TEMPLATES = [
  { id: 'pakistan-standard', name: 'Pakistan Standard', description: 'Standard chart of accounts for Pakistani businesses' },
  { id: 'ifrs', name: 'IFRS', description: 'International Financial Reporting Standards' },
  { id: 'trading', name: 'Trading', description: 'Trading company template' },
  { id: 'blank', name: 'Blank', description: 'Start with an empty chart of accounts' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  const [company, setCompany] = useState({
    name: '',
    legalName: '',
    ntn: '',
    industry: '',
    baseCurrency: 'PKR',
  });

  const [fiscalYear, setFiscalYear] = useState({
    startDate: '2024-07-01',
    endDate: '2025-06-30',
  });

  const [coaTemplate, setCoaTemplate] = useState('');

  const setupMutation = useMutation({
    mutationFn: (payload: {
      company: typeof company;
      fiscalYear: typeof fiscalYear;
      coaTemplate: string;
    }) => api.post('/company/setup', payload),
    onSuccess: () => {
      router.push('/dashboard');
    },
  });

  const updateCompany = (field: string, value: string) =>
    setCompany((prev) => ({ ...prev, [field]: value }));

  const updateFiscalYear = (field: string, value: string) =>
    setFiscalYear((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      setStep((s) => s + 1);
      return;
    }
    setupMutation.mutate({
      company,
      fiscalYear,
      coaTemplate,
    });
  };

  const canProceedStep1 = company.name.trim().length > 0;
  const canProceedStep2 = fiscalYear.startDate && fiscalYear.endDate;
  const canProceedStep3 = !!coaTemplate;

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="mx-auto max-w-2xl px-4">
        <h1 className="mb-8 text-center text-2xl font-semibold text-slate-900">
          Welcome to Accounting
        </h1>

        <div className="mb-8 flex justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-2 w-16 rounded-full ${
                step >= s ? 'bg-blue-600' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-slate-200 bg-white p-8 shadow-sm"
        >
          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-slate-900">
                Step 1: Company Information
              </h2>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">
                  Company Name *
                </label>
                <input
                  type="text"
                  value={company.name}
                  onChange={(e) => updateCompany('name', e.target.value)}
                  required
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">
                  Legal Name
                </label>
                <input
                  type="text"
                  value={company.legalName}
                  onChange={(e) => updateCompany('legalName', e.target.value)}
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">NTN</label>
                <input
                  type="text"
                  value={company.ntn}
                  onChange={(e) => updateCompany('ntn', e.target.value)}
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
                  value={company.industry}
                  onChange={(e) => updateCompany('industry', e.target.value)}
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">
                  Base Currency
                </label>
                <select
                  value={company.baseCurrency}
                  onChange={(e) => updateCompany('baseCurrency', e.target.value)}
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="PKR">PKR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-slate-900">
                Step 2: Fiscal Year
              </h2>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">
                  Start Date
                </label>
                <input
                  type="date"
                  value={fiscalYear.startDate}
                  onChange={(e) => updateFiscalYear('startDate', e.target.value)}
                  required
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">
                  End Date
                </label>
                <input
                  type="date"
                  value={fiscalYear.endDate}
                  onChange={(e) => updateFiscalYear('endDate', e.target.value)}
                  required
                  className="block rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <p className="text-sm text-slate-600">
                Default: July 1 to June 30 (Pakistan fiscal year)
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-slate-900">
                Step 3: Chart of Accounts Template
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {COA_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCoaTemplate(t.id)}
                    className={`flex flex-col rounded-lg border-2 p-4 text-left transition ${
                      coaTemplate === t.id
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span className="font-medium text-slate-900">{t.name}</span>
                    <span className="mt-1 text-sm text-slate-600">
                      {t.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={
                (step === 1 && !canProceedStep1) ||
                (step === 2 && !canProceedStep2) ||
                (step === 3 && !canProceedStep3) ||
                setupMutation.isPending
              }
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              {step < 3
                ? 'Next'
                : setupMutation.isPending
                  ? 'Setting up...'
                  : 'Complete Setup'}
            </button>
          </div>

          {setupMutation.isError && (
            <div className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-600">
              {setupMutation.error instanceof Error
                ? setupMutation.error.message
                : 'Setup failed'}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
