import { pgTable, uuid, varchar, boolean, timestamp, numeric } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';
import { companies } from './company';
import { accounts } from './accounts';

export const pettyCashAccounts = pgTable('petty_cash_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  currency: varchar('currency', { length: 10 }).notNull().default('PKR'),
  glAccountId: uuid('gl_account_id').notNull().references(() => accounts.id, { onDelete: 'restrict' }),
  imprestAmount: numeric('imprest_amount', { precision: 20, scale: 4 }).notNull().default('0'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
