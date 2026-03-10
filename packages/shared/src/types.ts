import type { AccountType, BalanceType, TenantStatus, JournalEntryStatus, JournalEntryType, FiscalYearStatus, FiscalPeriodStatus, UserStatus } from './enums';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  settings: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  email: string;
  name: string;
  mfaEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TenantUser {
  id: string;
  tenantId: string;
  userId: string;
  roleId: string;
  status: UserStatus;
  invitedBy: string | null;
  joinedAt: Date;
}

export interface Role {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  createdAt: Date;
}

export interface Permission {
  id: string;
  module: string;
  action: string;
  description: string | null;
}

export interface Company {
  id: string;
  tenantId: string;
  name: string;
  legalName: string | null;
  ntn: string | null;
  strn: string | null;
  cnic: string | null;
  address: string | null;
  city: string | null;
  country: string;
  phone: string | null;
  email: string | null;
  logoUrl: string | null;
  baseCurrency: string;
  industry: string | null;
  settings: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface FiscalYear {
  id: string;
  tenantId: string;
  companyId: string;
  name: string;
  startDate: string;
  endDate: string;
  status: FiscalYearStatus;
  createdAt: Date;
}

export interface FiscalPeriod {
  id: string;
  tenantId: string;
  fiscalYearId: string;
  name: string;
  periodNumber: number;
  startDate: string;
  endDate: string;
  status: FiscalPeriodStatus;
  createdAt: Date;
}

export interface Account {
  id: string;
  tenantId: string;
  companyId: string;
  parentId: string | null;
  code: string;
  name: string;
  accountType: AccountType;
  accountSubType: string | null;
  level: number;
  isGroup: boolean;
  isActive: boolean;
  openingBalance: string;
  openingBalanceType: BalanceType | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  children?: Account[];
}

export interface JournalEntry {
  id: string;
  tenantId: string;
  companyId: string;
  fiscalPeriodId: string;
  entryNumber: string;
  entryType: JournalEntryType;
  entryDate: string;
  description: string;
  reference: string | null;
  status: JournalEntryStatus;
  totalDebit: string;
  totalCredit: string;
  createdBy: string;
  approvedBy: string | null;
  postedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lines?: JournalEntryLine[];
}

export interface JournalEntryLine {
  id: string;
  tenantId: string;
  journalEntryId: string;
  accountId: string;
  debit: string;
  credit: string;
  description: string | null;
  createdAt: Date;
  account?: Account;
}

export interface AuditLog {
  id: string;
  tenantId: string;
  userId: string;
  tableName: string;
  recordId: string;
  action: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: Date;
}

export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string;
  role: string;
  permissions: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface TrialBalanceRow {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: AccountType;
  debit: string;
  credit: string;
}

export interface GeneralLedgerRow {
  date: string;
  entryNumber: string;
  description: string;
  debit: string;
  credit: string;
  balance: string;
}
