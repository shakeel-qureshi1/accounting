interface CoaEntry {
  code: string;
  name: string;
  accountType: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense' | 'cogs';
  accountSubType?: string;
  isGroup: boolean;
  level: number;
  parentCode?: string;
}

export const IFRS_GENERAL_COA: CoaEntry[] = [
  { code: '1000', name: 'Assets', accountType: 'asset', isGroup: true, level: 1 },
  { code: '1100', name: 'Current Assets', accountType: 'asset', isGroup: true, level: 2, parentCode: '1000' },
  { code: '1110', name: 'Cash and Cash Equivalents', accountType: 'asset', isGroup: false, level: 3, parentCode: '1100' },
  { code: '1120', name: 'Trade Receivables', accountType: 'asset', accountSubType: 'receivable', isGroup: false, level: 3, parentCode: '1100' },
  { code: '1130', name: 'Inventories', accountType: 'asset', accountSubType: 'inventory', isGroup: false, level: 3, parentCode: '1100' },
  { code: '1140', name: 'Prepayments', accountType: 'asset', accountSubType: 'prepaid', isGroup: false, level: 3, parentCode: '1100' },
  { code: '1150', name: 'Other Current Assets', accountType: 'asset', isGroup: false, level: 3, parentCode: '1100' },
  { code: '1200', name: 'Non-Current Assets', accountType: 'asset', isGroup: true, level: 2, parentCode: '1000' },
  { code: '1210', name: 'Property, Plant and Equipment', accountType: 'asset', accountSubType: 'fixed_asset', isGroup: false, level: 3, parentCode: '1200' },
  { code: '1220', name: 'Accumulated Depreciation', accountType: 'asset', accountSubType: 'contra', isGroup: false, level: 3, parentCode: '1200' },
  { code: '1230', name: 'Intangible Assets', accountType: 'asset', accountSubType: 'intangible', isGroup: false, level: 3, parentCode: '1200' },
  { code: '1240', name: 'Right-of-Use Assets', accountType: 'asset', accountSubType: 'rou', isGroup: false, level: 3, parentCode: '1200' },
  { code: '1250', name: 'Investment Property', accountType: 'asset', accountSubType: 'investment', isGroup: false, level: 3, parentCode: '1200' },

  { code: '2000', name: 'Liabilities', accountType: 'liability', isGroup: true, level: 1 },
  { code: '2100', name: 'Current Liabilities', accountType: 'liability', isGroup: true, level: 2, parentCode: '2000' },
  { code: '2110', name: 'Trade Payables', accountType: 'liability', accountSubType: 'payable', isGroup: false, level: 3, parentCode: '2100' },
  { code: '2120', name: 'Accrued Expenses', accountType: 'liability', accountSubType: 'accrual', isGroup: false, level: 3, parentCode: '2100' },
  { code: '2130', name: 'Current Tax Liabilities', accountType: 'liability', accountSubType: 'tax', isGroup: false, level: 3, parentCode: '2100' },
  { code: '2140', name: 'Short-term Borrowings', accountType: 'liability', accountSubType: 'loan', isGroup: false, level: 3, parentCode: '2100' },
  { code: '2150', name: 'Current Lease Liabilities', accountType: 'liability', accountSubType: 'lease', isGroup: false, level: 3, parentCode: '2100' },
  { code: '2160', name: 'Provisions (Current)', accountType: 'liability', accountSubType: 'provision', isGroup: false, level: 3, parentCode: '2100' },
  { code: '2200', name: 'Non-Current Liabilities', accountType: 'liability', isGroup: true, level: 2, parentCode: '2000' },
  { code: '2210', name: 'Long-term Borrowings', accountType: 'liability', accountSubType: 'long_term_loan', isGroup: false, level: 3, parentCode: '2200' },
  { code: '2220', name: 'Non-Current Lease Liabilities', accountType: 'liability', accountSubType: 'lease', isGroup: false, level: 3, parentCode: '2200' },
  { code: '2230', name: 'Deferred Tax Liabilities', accountType: 'liability', accountSubType: 'deferred_tax', isGroup: false, level: 3, parentCode: '2200' },
  { code: '2240', name: 'Employee Benefits', accountType: 'liability', accountSubType: 'benefit', isGroup: false, level: 3, parentCode: '2200' },

  { code: '3000', name: 'Equity', accountType: 'equity', isGroup: true, level: 1 },
  { code: '3100', name: 'Share Capital', accountType: 'equity', accountSubType: 'capital', isGroup: false, level: 2, parentCode: '3000' },
  { code: '3200', name: 'Share Premium', accountType: 'equity', accountSubType: 'capital', isGroup: false, level: 2, parentCode: '3000' },
  { code: '3300', name: 'Retained Earnings', accountType: 'equity', accountSubType: 'retained', isGroup: false, level: 2, parentCode: '3000' },
  { code: '3400', name: 'Other Reserves', accountType: 'equity', accountSubType: 'reserve', isGroup: false, level: 2, parentCode: '3000' },

  { code: '4000', name: 'Revenue', accountType: 'revenue', isGroup: true, level: 1 },
  { code: '4100', name: 'Revenue from Contracts', accountType: 'revenue', accountSubType: 'sales', isGroup: false, level: 2, parentCode: '4000' },
  { code: '4200', name: 'Other Income', accountType: 'revenue', accountSubType: 'other', isGroup: false, level: 2, parentCode: '4000' },
  { code: '4300', name: 'Finance Income', accountType: 'revenue', accountSubType: 'finance', isGroup: false, level: 2, parentCode: '4000' },

  { code: '5000', name: 'Cost of Sales', accountType: 'cogs', isGroup: true, level: 1 },
  { code: '5100', name: 'Cost of Goods Sold', accountType: 'cogs', accountSubType: 'cogs', isGroup: false, level: 2, parentCode: '5000' },
  { code: '5200', name: 'Cost of Services', accountType: 'cogs', accountSubType: 'cos', isGroup: false, level: 2, parentCode: '5000' },

  { code: '6000', name: 'Operating Expenses', accountType: 'expense', isGroup: true, level: 1 },
  { code: '6100', name: 'Employee Benefits Expense', accountType: 'expense', accountSubType: 'payroll', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6200', name: 'Depreciation and Amortization', accountType: 'expense', accountSubType: 'depreciation', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6300', name: 'Rent and Occupancy', accountType: 'expense', accountSubType: 'admin', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6400', name: 'Professional Fees', accountType: 'expense', accountSubType: 'professional', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6500', name: 'Selling and Distribution', accountType: 'expense', accountSubType: 'marketing', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6600', name: 'General and Administrative', accountType: 'expense', accountSubType: 'admin', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6700', name: 'Finance Costs', accountType: 'expense', accountSubType: 'finance', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6800', name: 'Income Tax Expense', accountType: 'expense', accountSubType: 'tax', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6900', name: 'Other Expenses', accountType: 'expense', accountSubType: 'other', isGroup: false, level: 2, parentCode: '6000' },
];
