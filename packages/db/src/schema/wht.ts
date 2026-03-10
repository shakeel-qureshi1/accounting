import { pgTable, uuid, varchar, numeric, date, timestamp } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';
import { companies } from './company';
import { payments } from './ar-ap';
import { vendors } from './customers-vendors';
import { accounts } from './accounts';

/** WHT rate by section; effective-dated. Filer vs non-filer rates. */
export const whtRates = pgTable('wht_rates', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  sectionCode: varchar('section_code', { length: 20 }).notNull(),
  sectionName: varchar('section_name', { length: 255 }),
  rateFiler: numeric('rate_filer', { precision: 8, scale: 4 }).notNull().default('0'),
  rateNonFiler: numeric('rate_non_filer', { precision: 8, scale: 4 }).notNull().default('0'),
  effectiveFrom: date('effective_from').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Snapshot of WHT deducted on a payment; used for register/statement. */
export const withholdingTransactions = pgTable('withholding_transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  paymentId: uuid('payment_id').notNull().references(() => payments.id, { onDelete: 'cascade' }),
  vendorId: uuid('vendor_id').notNull().references(() => vendors.id, { onDelete: 'restrict' }),
  sectionCode: varchar('section_code', { length: 20 }).notNull(),
  rateUsed: numeric('rate_used', { precision: 8, scale: 4 }).notNull(),
  amountWithheld: numeric('amount_withheld', { precision: 20, scale: 4 }).notNull(),
  whtPayableAccountId: uuid('wht_payable_account_id').references(() => accounts.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
