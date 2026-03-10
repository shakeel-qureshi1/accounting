import { pgTable, uuid, varchar, text, numeric, timestamp, date, pgEnum } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';
import { companies } from './company';
import { customers } from './customers-vendors';
import { vendors } from './customers-vendors';
import { users } from './users';

export const salesInvoiceStatusEnum = pgEnum('sales_invoice_status', ['draft', 'posted', 'void']);
export const purchaseInvoiceStatusEnum = pgEnum('purchase_invoice_status', ['draft', 'posted', 'void']);

// ——— AR: Sales Invoices ———
export const salesInvoices = pgTable('sales_invoices', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'restrict' }),
  invoiceNumber: varchar('invoice_number', { length: 50 }).notNull(),
  invoiceDate: date('invoice_date').notNull(),
  dueDate: date('due_date').notNull(),
  subtotal: numeric('subtotal', { precision: 20, scale: 4 }).notNull().default('0'),
  taxTotal: numeric('tax_total', { precision: 20, scale: 4 }).notNull().default('0'),
  total: numeric('total', { precision: 20, scale: 4 }).notNull().default('0'),
  currency: varchar('currency', { length: 10 }).notNull().default('PKR'),
  exchangeRate: numeric('exchange_rate', { precision: 20, scale: 6 }).default('1'),
  status: salesInvoiceStatusEnum('status').notNull().default('draft'),
  reference: varchar('reference', { length: 100 }),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const salesInvoiceLines = pgTable('sales_invoice_lines', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  salesInvoiceId: uuid('sales_invoice_id').notNull().references(() => salesInvoices.id, { onDelete: 'cascade' }),
  description: text('description').notNull(),
  quantity: numeric('quantity', { precision: 20, scale: 4 }).notNull().default('1'),
  unitPrice: numeric('unit_price', { precision: 20, scale: 4 }).notNull().default('0'),
  amount: numeric('amount', { precision: 20, scale: 4 }).notNull().default('0'),
  sortOrder: numeric('sort_order', { precision: 5, scale: 0 }).default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ——— AR: Receipts ———
export const receipts = pgTable('receipts', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'restrict' }),
  receiptDate: date('receipt_date').notNull(),
  amount: numeric('amount', { precision: 20, scale: 4 }).notNull().default('0'),
  paymentMethod: varchar('payment_method', { length: 50 }).default('cash'),
  reference: varchar('reference', { length: 100 }),
  notes: text('notes'),
  chequeNumber: varchar('cheque_number', { length: 100 }),
  chequeDate: date('cheque_date'),
  settlementExchangeRate: numeric('settlement_exchange_rate', { precision: 20, scale: 6 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const receiptAllocations = pgTable('receipt_allocations', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  receiptId: uuid('receipt_id').notNull().references(() => receipts.id, { onDelete: 'cascade' }),
  salesInvoiceId: uuid('sales_invoice_id').notNull().references(() => salesInvoices.id, { onDelete: 'cascade' }),
  amountAllocated: numeric('amount_allocated', { precision: 20, scale: 4 }).notNull().default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ——— AP: Purchase Invoices ———
export const purchaseInvoices = pgTable('purchase_invoices', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  vendorId: uuid('vendor_id').notNull().references(() => vendors.id, { onDelete: 'restrict' }),
  invoiceNumber: varchar('invoice_number', { length: 50 }).notNull(),
  invoiceDate: date('invoice_date').notNull(),
  dueDate: date('due_date').notNull(),
  subtotal: numeric('subtotal', { precision: 20, scale: 4 }).notNull().default('0'),
  taxTotal: numeric('tax_total', { precision: 20, scale: 4 }).notNull().default('0'),
  total: numeric('total', { precision: 20, scale: 4 }).notNull().default('0'),
  currency: varchar('currency', { length: 10 }).notNull().default('PKR'),
  exchangeRate: numeric('exchange_rate', { precision: 20, scale: 6 }).default('1'),
  status: purchaseInvoiceStatusEnum('status').notNull().default('draft'),
  reference: varchar('reference', { length: 100 }),
  notes: text('notes'),
  approvedBy: uuid('approved_by').references(() => users.id),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const purchaseInvoiceLines = pgTable('purchase_invoice_lines', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  purchaseInvoiceId: uuid('purchase_invoice_id').notNull().references(() => purchaseInvoices.id, { onDelete: 'cascade' }),
  description: text('description').notNull(),
  quantity: numeric('quantity', { precision: 20, scale: 4 }).notNull().default('1'),
  unitPrice: numeric('unit_price', { precision: 20, scale: 4 }).notNull().default('0'),
  amount: numeric('amount', { precision: 20, scale: 4 }).notNull().default('0'),
  sortOrder: numeric('sort_order', { precision: 5, scale: 0 }).default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ——— AP: Payments ———
export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  vendorId: uuid('vendor_id').notNull().references(() => vendors.id, { onDelete: 'restrict' }),
  paymentDate: date('payment_date').notNull(),
  amount: numeric('amount', { precision: 20, scale: 4 }).notNull().default('0'),
  paymentMethod: varchar('payment_method', { length: 50 }).default('cash'),
  reference: varchar('reference', { length: 100 }),
  notes: text('notes'),
  chequeNumber: varchar('cheque_number', { length: 100 }),
  chequeDate: date('cheque_date'),
  chequeStatus: varchar('cheque_status', { length: 20 }),
  chequeClearedAt: timestamp('cheque_cleared_at', { withTimezone: true }),
  approvedBy: uuid('approved_by').references(() => users.id),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  postedAt: timestamp('posted_at', { withTimezone: true }),
  settlementExchangeRate: numeric('settlement_exchange_rate', { precision: 20, scale: 6 }),
  withheldAmount: numeric('withheld_amount', { precision: 20, scale: 4 }).notNull().default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const paymentAllocations = pgTable('payment_allocations', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  paymentId: uuid('payment_id').notNull().references(() => payments.id, { onDelete: 'cascade' }),
  purchaseInvoiceId: uuid('purchase_invoice_id').notNull().references(() => purchaseInvoices.id, { onDelete: 'cascade' }),
  amountAllocated: numeric('amount_allocated', { precision: 20, scale: 4 }).notNull().default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
