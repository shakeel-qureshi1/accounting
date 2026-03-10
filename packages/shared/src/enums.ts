export enum TenantStatus {
  TRIAL = 'trial',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  CANCELLED = 'cancelled',
}

export enum UserStatus {
  ACTIVE = 'active',
  INVITED = 'invited',
  DISABLED = 'disabled',
}

export enum AccountType {
  ASSET = 'asset',
  LIABILITY = 'liability',
  EQUITY = 'equity',
  REVENUE = 'revenue',
  EXPENSE = 'expense',
  COGS = 'cogs',
}

export enum BalanceType {
  DEBIT = 'debit',
  CREDIT = 'credit',
}

export enum JournalEntryType {
  MANUAL = 'manual',
  ADJUSTING = 'adjusting',
  CLOSING = 'closing',
  RECURRING = 'recurring',
}

export enum JournalEntryStatus {
  DRAFT = 'draft',
  POSTED = 'posted',
  VOID = 'void',
}

export enum FiscalYearStatus {
  OPEN = 'open',
  CLOSED = 'closed',
}

export enum FiscalPeriodStatus {
  OPEN = 'open',
  LOCKED = 'locked',
  CLOSED = 'closed',
}

export enum AuditAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
}
