import { pgTable, uuid, varchar, text, jsonb, timestamp, date, integer, pgEnum } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';

export const fiscalYearStatusEnum = pgEnum('fiscal_year_status', ['open', 'closed']);
export const fiscalPeriodStatusEnum = pgEnum('fiscal_period_status', ['open', 'locked', 'closed']);

export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  legalName: varchar('legal_name', { length: 255 }),
  ntn: varchar('ntn', { length: 50 }),
  strn: varchar('strn', { length: 50 }),
  cnic: varchar('cnic', { length: 50 }),
  address: text('address'),
  city: varchar('city', { length: 100 }),
  country: varchar('country', { length: 100 }).default('Pakistan'),
  phone: varchar('phone', { length: 30 }),
  email: varchar('email', { length: 255 }),
  logoUrl: text('logo_url'),
  baseCurrency: varchar('base_currency', { length: 10 }).notNull().default('PKR'),
  industry: varchar('industry', { length: 100 }),
  /** settings: defaultAccountCodes, apRequiresApproval, apPaymentsRequireApproval, realizedGainLossAccountId (uuid, optional) for FX realized G/L */
  settings: jsonb('settings').default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const fiscalYears = pgTable('fiscal_years', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 100 }).notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  status: fiscalYearStatusEnum('status').notNull().default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const fiscalPeriods = pgTable('fiscal_periods', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  fiscalYearId: uuid('fiscal_year_id').notNull().references(() => fiscalYears.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 100 }).notNull(),
  periodNumber: integer('period_number').notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  status: fiscalPeriodStatusEnum('status').notNull().default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
