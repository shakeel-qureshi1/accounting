export const PERMISSIONS = {
  TENANT_MANAGE: 'tenant:manage',
  TENANT_VIEW: 'tenant:view',
  USER_CREATE: 'user:create',
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',
  USER_INVITE: 'user:invite',
  COMPANY_CREATE: 'company:create',
  COMPANY_READ: 'company:read',
  COMPANY_UPDATE: 'company:update',
  COA_CREATE: 'coa:create',
  COA_READ: 'coa:read',
  COA_UPDATE: 'coa:update',
  COA_DELETE: 'coa:delete',
  COA_IMPORT: 'coa:import',
  JOURNAL_CREATE: 'journal:create',
  JOURNAL_READ: 'journal:read',
  JOURNAL_UPDATE: 'journal:update',
  JOURNAL_POST: 'journal:post',
  JOURNAL_VOID: 'journal:void',
  PERIOD_READ: 'period:read',
  PERIOD_LOCK: 'period:lock',
  PERIOD_UNLOCK: 'period:unlock',
  REPORT_TRIAL_BALANCE: 'report:trial_balance',
  REPORT_GENERAL_LEDGER: 'report:general_ledger',
  REPORT_DAY_BOOK: 'report:day_book',
  REPORT_BALANCE_SHEET: 'report:balance_sheet',
  REPORT_PNL: 'report:pnl',
  REPORT_EXPORT: 'report:export',
  AUDIT_READ: 'audit:read',
} as const;

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

export const ROLE_DEFINITIONS = {
  OWNER: {
    name: 'Owner',
    description: 'Full access to all features',
    permissions: ALL_PERMISSIONS,
  },
  ADMIN: {
    name: 'Admin',
    description: 'All permissions except billing',
    permissions: ALL_PERMISSIONS.filter(p => p !== PERMISSIONS.TENANT_MANAGE),
  },
  ACCOUNTANT: {
    name: 'Accountant',
    description: 'GL, CoA, reports, journal entries',
    permissions: [
      PERMISSIONS.COA_CREATE, PERMISSIONS.COA_READ, PERMISSIONS.COA_UPDATE, PERMISSIONS.COA_IMPORT,
      PERMISSIONS.JOURNAL_CREATE, PERMISSIONS.JOURNAL_READ, PERMISSIONS.JOURNAL_UPDATE, PERMISSIONS.JOURNAL_POST,
      PERMISSIONS.PERIOD_READ,
      PERMISSIONS.REPORT_TRIAL_BALANCE, PERMISSIONS.REPORT_GENERAL_LEDGER, PERMISSIONS.REPORT_DAY_BOOK,
      PERMISSIONS.REPORT_BALANCE_SHEET, PERMISSIONS.REPORT_PNL, PERMISSIONS.REPORT_EXPORT,
      PERMISSIONS.COMPANY_READ,
    ],
  },
} as const;

export const COA_TEMPLATES = ['pakistan-standard', 'ifrs-general', 'trading-company', 'blank'] as const;
export type CoaTemplate = typeof COA_TEMPLATES[number];

export const CURRENCIES = [
  { code: 'PKR', name: 'Pakistani Rupee', symbol: 'Rs' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'ر.س' },
] as const;
