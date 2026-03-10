import { pgTable, uuid, varchar, text, boolean, integer, numeric, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';
import { companies } from './company';

export const accountTypeEnum = pgEnum('account_type', ['asset', 'liability', 'equity', 'revenue', 'expense', 'cogs']);
export const balanceTypeEnum = pgEnum('balance_type', ['debit', 'credit']);

export const accounts = pgTable('accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  parentId: uuid('parent_id'),
  code: varchar('code', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  accountType: accountTypeEnum('account_type').notNull(),
  accountSubType: varchar('account_sub_type', { length: 100 }),
  level: integer('level').notNull().default(1),
  isGroup: boolean('is_group').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  openingBalance: numeric('opening_balance', { precision: 20, scale: 4 }).notNull().default('0'),
  openingBalanceType: balanceTypeEnum('opening_balance_type'),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
