'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Users,
  Building2,
  Receipt,
  Banknote,
  Landmark,
  Wallet,
  BarChart3,
  Settings,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import clsx from 'clsx';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/accounts', label: 'Chart of Accounts', icon: BookOpen },
  { href: '/journal-entries', label: 'Journal Entries', icon: FileText },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/vendors', label: 'Vendors', icon: Building2 },
  { href: '/ar', label: 'Receivables (AR)', icon: Receipt },
  { href: '/ap', label: 'Payables (AP)', icon: Banknote },
  { href: '/banking', label: 'Banking', icon: Landmark },
  { href: '/petty-cash', label: 'Petty Cash', icon: Wallet },
] as const;

const reportsItems = [
  { href: '/reports/trial-balance', label: 'Trial Balance' },
  { href: '/reports/general-ledger', label: 'General Ledger' },
  { href: '/reports/day-book', label: 'Day Book' },
  { href: '/reports/cash-book', label: 'Cash Book' },
  { href: '/reports/balance-sheet', label: 'Balance Sheet' },
  { href: '/reports/pnl', label: 'Profit & Loss' },
] as const;

const settingsItems = [
  { href: '/settings/company', label: 'Company' },
  { href: '/settings/fiscal-periods', label: 'Fiscal Periods' },
  { href: '/settings/exchange-rates', label: 'Exchange Rates' },
  { href: '/settings/users', label: 'Users' },
  { href: '/settings/audit-log', label: 'Audit Log' },
] as const;

function isNavActive(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href !== '/dashboard' && pathname.startsWith(href + '/')) return true;
  return false;
}

function NavLink({
  href,
  label,
  icon: Icon,
  isActive,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: boolean;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
        isActive
          ? 'bg-slate-800 text-white'
          : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {label}
    </Link>
  );
}

function SubNavLink({
  href,
  label,
  isActive,
}: {
  href: string;
  label: string;
  isActive: boolean;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        'flex items-center gap-2 rounded-lg px-3 py-2 pl-6 text-sm transition-colors',
        isActive
          ? 'bg-slate-800 text-white'
          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
      )}
    >
      <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
      {label}
    </Link>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' && localStorage.getItem('accessToken');
    if (!token) {
      router.replace('/login');
    }
  }, [router]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar - Desktop */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-white transition-transform duration-200 ease-in-out',
          'md:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4 md:justify-center">
          <Link href="/dashboard" className="text-xl font-bold">
            Accounting
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 hover:bg-slate-800 md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <NavLink
                  href={item.href}
                  label={item.label}
                  icon={item.icon}
                  isActive={isNavActive(pathname, item.href)}
                />
              </li>
            ))}

            <li className="pt-4">
              <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <BarChart3 className="h-4 w-4" />
                Reports
              </div>
              <ul className="mt-1 space-y-1">
                {reportsItems.map((item) => (
                  <li key={item.href}>
                    <SubNavLink
                      href={item.href}
                      label={item.label}
                      isActive={pathname === item.href}
                    />
                  </li>
                ))}
              </ul>
            </li>

            <li className="pt-4">
              <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Settings className="h-4 w-4" />
                Settings
              </div>
              <ul className="mt-1 space-y-1">
                {settingsItems.map((item) => (
                  <li key={item.href}>
                    <SubNavLink
                      href={item.href}
                      label={item.label}
                      isActive={pathname === item.href}
                    />
                  </li>
                ))}
              </ul>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main content */}
      <div className="flex flex-1 flex-col md:pl-64">
        {/* Top bar */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 hover:bg-slate-100 md:hidden"
            aria-label="Open sidebar"
          >
            <Menu className="h-5 w-5 text-slate-600" />
          </button>

          <div className="flex flex-1 items-center justify-between">
            <div className="hidden md:block">
              <span className="text-sm font-medium text-slate-600">
                Company Name
              </span>
            </div>

            <div className="ml-auto flex items-center gap-3">
              <span className="text-sm text-slate-600">
                {user?.name ?? 'User'}
              </span>
              <button
                type="button"
                onClick={() => logout()}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        {/* Content area */}
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
