import { pgTable, uuid, varchar, text, numeric, timestamp, date, pgEnum } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';
import { companies } from './company';
import { fiscalPeriods } from './company';
import { accounts } from './accounts';
import { users } from './users';

export const journalEntryTypeEnum = pgEnum('journal_entry_type', ['manual', 'adjusting', 'closing', 'recurring']);
export const journalEntryStatusEnum = pgEnum('journal_entry_status', ['draft', 'posted', 'void']);

export const journalEntries = pgTable('journal_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  fiscalPeriodId: uuid('fiscal_period_id').notNull().references(() => fiscalPeriods.id),
  entryNumber: varchar('entry_number', { length: 50 }).notNull(),
  entryType: journalEntryTypeEnum('entry_type').notNull().default('manual'),
  entryDate: date('entry_date').notNull(),
  description: text('description').notNull(),
  reference: text('reference'),
  status: journalEntryStatusEnum('status').notNull().default('draft'),
  totalDebit: numeric('total_debit', { precision: 20, scale: 4 }).notNull().default('0'),
  totalCredit: numeric('total_credit', { precision: 20, scale: 4 }).notNull().default('0'),
  createdBy: uuid('created_by').notNull().references(() => users.id),
  approvedBy: uuid('approved_by').references(() => users.id),
  postedAt: timestamp('posted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const journalEntryLines = pgTable('journal_entry_lines', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  journalEntryId: uuid('journal_entry_id').notNull().references(() => journalEntries.id, { onDelete: 'cascade' }),
  accountId: uuid('account_id').notNull().references(() => accounts.id),
  debit: numeric('debit', { precision: 20, scale: 4 }).notNull().default('0'),
  credit: numeric('credit', { precision: 20, scale: 4 }).notNull().default('0'),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
