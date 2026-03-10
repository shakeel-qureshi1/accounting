import { z } from 'zod';
import { AccountType, BalanceType, JournalEntryType } from './enums';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  tenantName: z.string().min(2, 'Organization name must be at least 2 characters'),
  tenantSlug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
});

export const companySetupSchema = z.object({
  name: z.string().min(2, 'Company name is required'),
  legalName: z.string().optional(),
  ntn: z.string().optional(),
  strn: z.string().optional(),
  cnic: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().default('Pakistan'),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  baseCurrency: z.string().default('PKR'),
  industry: z.string().optional(),
  fiscalYearStart: z.string(),
  fiscalYearEnd: z.string(),
  coaTemplate: z.enum(['pakistan-standard', 'ifrs-general', 'trading-company', 'blank']),
});

export const createAccountSchema = z.object({
  code: z.string().min(1, 'Account code is required'),
  name: z.string().min(1, 'Account name is required'),
  accountType: z.nativeEnum(AccountType),
  accountSubType: z.string().optional(),
  parentId: z.string().uuid().optional().nullable(),
  isGroup: z.boolean().default(false),
  openingBalance: z.string().default('0'),
  openingBalanceType: z.nativeEnum(BalanceType).optional(),
  description: z.string().optional(),
});

export const updateAccountSchema = createAccountSchema.partial();

const journalLineSchema = z.object({
  accountId: z.string().uuid(),
  debit: z.string().default('0'),
  credit: z.string().default('0'),
  description: z.string().optional(),
});

export const createJournalEntrySchema = z.object({
  entryDate: z.string(),
  entryType: z.nativeEnum(JournalEntryType).default(JournalEntryType.MANUAL),
  description: z.string().min(1, 'Description is required'),
  reference: z.string().optional(),
  lines: z.array(journalLineSchema).min(2, 'At least 2 lines required'),
});

export const updateJournalEntrySchema = createJournalEntrySchema.partial();

export const inviteUserSchema = z.object({
  email: z.string().email('Invalid email'),
  roleId: z.string().uuid('Invalid role'),
});

export const createCustomerSchema = z.object({
  code: z.string().max(50).optional(),
  name: z.string().min(1, 'Name is required'),
  contactName: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  ntn: z.string().optional(),
  strn: z.string().optional(),
  isFiler: z.boolean().optional(),
  creditTermsDays: z.number().int().min(0).optional(),
});
export const updateCustomerSchema = createCustomerSchema.partial();

export const createVendorSchema = z.object({
  code: z.string().max(50).optional(),
  name: z.string().min(1, 'Name is required'),
  contactName: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  ntn: z.string().optional(),
  strn: z.string().optional(),
  bankAccountName: z.string().optional(),
  bankAccountIban: z.string().optional(),
  whtSection: z.string().optional(),
  isFiler: z.boolean().optional(),
});
export const updateVendorSchema = createVendorSchema.partial();

export const createWhtRateSchema = z.object({
  sectionCode: z.string().min(1, 'Section code is required').max(20),
  sectionName: z.string().max(255).optional(),
  rateFiler: z.string().min(1).refine((v) => !Number.isNaN(parseFloat(v)) && parseFloat(v) >= 0),
  rateNonFiler: z.string().min(1).refine((v) => !Number.isNaN(parseFloat(v)) && parseFloat(v) >= 0),
  effectiveFrom: z.string().min(1, 'Effective from date is required'),
});
export type CreateWhtRateInput = z.infer<typeof createWhtRateSchema>;

const invoiceLineSchema = z.object({
  description: z.string().min(1),
  quantity: z.string().default('1'),
  unitPrice: z.string().default('0'),
  amount: z.string().default('0'),
});

export const createSalesInvoiceSchema = z.object({
  customerId: z.string().uuid(),
  invoiceNumber: z.string().min(1, 'Invoice number is required'),
  invoiceDate: z.string().min(1, 'Invoice date is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  subtotal: z.string().default('0'),
  taxTotal: z.string().default('0'),
  total: z.string().default('0'),
  currency: z.string().default('PKR'),
  exchangeRate: z.string().optional(),
  reference: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(invoiceLineSchema).optional(),
});
export const updateSalesInvoiceSchema = createSalesInvoiceSchema.partial();

export const createReceiptSchema = z.object({
  customerId: z.string().uuid(),
  receiptDate: z.string().min(1, 'Receipt date is required'),
  amount: z.string().min(1, 'Amount is required'),
  paymentMethod: z.string().default('cash'),
  reference: z.string().optional(),
  notes: z.string().optional(),
  chequeNumber: z.string().optional(),
  chequeDate: z.string().optional(),
  settlementExchangeRate: z.string().optional(),
  allocations: z.array(z.object({ salesInvoiceId: z.string().uuid(), amountAllocated: z.string() })).optional(),
});
export const updateReceiptSchema = createReceiptSchema.partial();
export const createPurchaseInvoiceSchema = z.object({
  vendorId: z.string().uuid(),
  invoiceNumber: z.string().min(1, 'Invoice number is required'),
  invoiceDate: z.string().min(1, 'Invoice date is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  subtotal: z.string().default('0'),
  taxTotal: z.string().default('0'),
  total: z.string().default('0'),
  currency: z.string().default('PKR'),
  exchangeRate: z.string().optional(),
  reference: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(invoiceLineSchema).optional(),
});
export const updatePurchaseInvoiceSchema = createPurchaseInvoiceSchema.partial();

export const createPaymentSchema = z.object({
  vendorId: z.string().uuid(),
  paymentDate: z.string().min(1, 'Payment date is required'),
  amount: z.string().min(1, 'Amount is required'),
  paymentMethod: z.string().default('cash'),
  reference: z.string().optional(),
  notes: z.string().optional(),
  chequeNumber: z.string().max(100).optional(),
  chequeDate: z.string().optional(),
  settlementExchangeRate: z.string().optional(),
  allocations: z.array(z.object({ purchaseInvoiceId: z.string().uuid(), amountAllocated: z.string() })).optional(),
});

export const updatePaymentChequeStatusSchema = z.object({
  status: z.enum(['issued', 'presented', 'cleared', 'bounced']),
});
export type UpdatePaymentChequeStatusInput = z.infer<typeof updatePaymentChequeStatusSchema>;

export const createBankAccountSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  accountNumber: z.string().optional(),
  bankName: z.string().optional(),
  currency: z.string().default('PKR'),
  glAccountId: z.string().uuid('Select a GL account'),
});
export const updateBankAccountSchema = createBankAccountSchema.partial();

export const createBankReconciliationSchema = z.object({
  statementDate: z.string().min(1, 'Statement date is required'),
  statementBalance: z.string().min(1, 'Statement balance is required'),
  notes: z.string().optional(),
});
export type CreateBankReconciliationInput = z.infer<typeof createBankReconciliationSchema>;

export const bankStatementLineSchema = z.object({
  lineDate: z.string().min(1, 'Date is required'),
  description: z.string().optional(),
  amount: z.string(),
  reference: z.string().optional(),
});
export const importBankStatementLinesSchema = z.object({
  lines: z.array(bankStatementLineSchema).min(1, 'At least one line is required'),
});
export type ImportBankStatementLinesInput = z.infer<typeof importBankStatementLinesSchema>;

export const patchStatementLineMatchSchema = z.object({
  matchedJournalLineId: z.string().uuid().nullable(),
});
export type PatchStatementLineMatchInput = z.infer<typeof patchStatementLineMatchSchema>;

export const createFundTransferSchema = z.object({
  fromBankAccountId: z.string().uuid('Select source bank account'),
  toBankAccountId: z.string().uuid('Select destination bank account'),
  amount: z.string().min(1, 'Amount is required'),
  transferDate: z.string().min(1, 'Transfer date is required'),
  reference: z.string().optional(),
});
export type CreateFundTransferInput = z.infer<typeof createFundTransferSchema>;

export const createPettyCashAccountSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  currency: z.string().default('PKR'),
  glAccountId: z.string().uuid('Select a GL account'),
  imprestAmount: z.string().default('0'),
});
export const updatePettyCashAccountSchema = createPettyCashAccountSchema.partial();
export type CreatePettyCashAccountInput = z.infer<typeof createPettyCashAccountSchema>;
export type UpdatePettyCashAccountInput = z.infer<typeof updatePettyCashAccountSchema>;

export const replenishPettyCashSchema = z.object({
  amount: z.string().min(1, 'Amount is required'),
  fromBankAccountId: z.string().uuid('Select a bank account'),
  reference: z.string().optional(),
});
export type ReplenishPettyCashInput = z.infer<typeof replenishPettyCashSchema>;

export const createExchangeRateSchema = z.object({
  fromCurrency: z.string().length(3, 'Use 3-letter code'),
  toCurrency: z.string().length(3, 'Use 3-letter code'),
  rate: z.string().min(1, 'Rate is required'),
  effectiveDate: z.string().min(1, 'Date is required'),
});
export type CreateExchangeRateInput = z.infer<typeof createExchangeRateSchema>;

export const bulkExchangeRatesSchema = z.object({
  rates: z.array(
    z.object({
      fromCurrency: z.string().min(1, 'From currency is required'),
      toCurrency: z.string().min(1, 'To currency is required'),
      rate: z.string().min(1, 'Rate is required'),
      effectiveDate: z.string().min(1, 'Effective date is required'),
    })
  ).min(1, 'At least one rate is required'),
});
export type BulkExchangeRatesInput = z.infer<typeof bulkExchangeRatesSchema>;

export const fetchSbpRatesSchema = z.object({
  url: z.string().optional(),
}).default({});
export type FetchSbpRatesInput = z.infer<typeof fetchSbpRatesSchema>;

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CompanySetupInput = z.infer<typeof companySetupSchema>;
export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
export type CreateJournalEntryInput = z.infer<typeof createJournalEntrySchema>;
export type UpdateJournalEntryInput = z.infer<typeof updateJournalEntrySchema>;
export type InviteUserInput = z.infer<typeof inviteUserSchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type CreateVendorInput = z.infer<typeof createVendorSchema>;
export type UpdateVendorInput = z.infer<typeof updateVendorSchema>;
export type CreateSalesInvoiceInput = z.infer<typeof createSalesInvoiceSchema>;
export type UpdateSalesInvoiceInput = z.infer<typeof updateSalesInvoiceSchema>;
export type CreateReceiptInput = z.infer<typeof createReceiptSchema>;
export type UpdateReceiptInput = z.infer<typeof updateReceiptSchema>;
export type CreatePurchaseInvoiceInput = z.infer<typeof createPurchaseInvoiceSchema>;
export type UpdatePurchaseInvoiceInput = z.infer<typeof updatePurchaseInvoiceSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type CreateBankAccountInput = z.infer<typeof createBankAccountSchema>;
export type UpdateBankAccountInput = z.infer<typeof updateBankAccountSchema>;
