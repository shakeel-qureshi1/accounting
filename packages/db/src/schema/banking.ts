import { pgTable, uuid, varchar, boolean, timestamp, date, numeric, pgEnum } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';
import { companies } from './company';
import { accounts } from './accounts';
import { users } from './users';
import { journalEntryLines } from './ledger';

export const bankAccounts = pgTable('bank_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  accountNumber: varchar('account_number', { length: 100 }),
  bankName: varchar('bank_name', { length: 255 }),
  currency: varchar('currency', { length: 10 }).notNull().default('PKR'),
  glAccountId: uuid('gl_account_id').notNull().references(() => accounts.id, { onDelete: 'restrict' }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const bankReconciliationStatusEnum = pgEnum('bank_reconciliation_status', ['draft', 'completed']);

export const bankReconciliations = pgTable('bank_reconciliations', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  bankAccountId: uuid('bank_account_id').notNull().references(() => bankAccounts.id, { onDelete: 'cascade' }),
  statementDate: date('statement_date').notNull(),
  statementBalance: numeric('statement_balance', { precision: 20, scale: 4 }).notNull(),
  ledgerBalance: numeric('ledger_balance', { precision: 20, scale: 4 }).notNull(),
  difference: numeric('difference', { precision: 20, scale: 4 }).notNull().default('0'),
  status: bankReconciliationStatusEnum('status').notNull().default('draft'),
  notes: varchar('notes', { length: 500 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid('created_by').references(() => users.id),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const bankStatementLines = pgTable('bank_statement_lines', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  reconciliationId: uuid('reconciliation_id').notNull().references(() => bankReconciliations.id, { onDelete: 'cascade' }),
  lineDate: date('line_date').notNull(),
  description: varchar('description', { length: 500 }),
  amount: numeric('amount', { precision: 20, scale: 4 }).notNull(),
  reference: varchar('reference', { length: 200 }),
  matchedJournalLineId: uuid('matched_journal_line_id').references(() => journalEntryLines.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
