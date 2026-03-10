interface CoaEntry {
  code: string;
  name: string;
  accountType: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense' | 'cogs';
  accountSubType?: string;
  isGroup: boolean;
  level: number;
  parentCode?: string;
}

export const TRADING_COMPANY_COA: CoaEntry[] = [
  { code: '1000', name: 'Assets', accountType: 'asset', isGroup: true, level: 1 },
  { code: '1100', name: 'Cash & Bank', accountType: 'asset', isGroup: true, level: 2, parentCode: '1000' },
  { code: '1101', name: 'Cash in Hand', accountType: 'asset', accountSubType: 'cash', isGroup: false, level: 3, parentCode: '1100' },
  { code: '1102', name: 'Bank Account', accountType: 'asset', accountSubType: 'bank', isGroup: false, level: 3, parentCode: '1100' },
  { code: '1200', name: 'Receivables', accountType: 'asset', isGroup: true, level: 2, parentCode: '1000' },
  { code: '1201', name: 'Accounts Receivable', accountType: 'asset', accountSubType: 'receivable', isGroup: false, level: 3, parentCode: '1200' },
  { code: '1202', name: 'Advance to Suppliers', accountType: 'asset', accountSubType: 'advance', isGroup: false, level: 3, parentCode: '1200' },
  { code: '1300', name: 'Inventory', accountType: 'asset', isGroup: true, level: 2, parentCode: '1000' },
  { code: '1301', name: 'Merchandise Inventory', accountType: 'asset', accountSubType: 'inventory', isGroup: false, level: 3, parentCode: '1300' },
  { code: '1302', name: 'Goods in Transit', accountType: 'asset', accountSubType: 'inventory', isGroup: false, level: 3, parentCode: '1300' },
  { code: '1400', name: 'Fixed Assets', accountType: 'asset', isGroup: true, level: 2, parentCode: '1000' },
  { code: '1401', name: 'Furniture & Fixtures', accountType: 'asset', accountSubType: 'fixed_asset', isGroup: false, level: 3, parentCode: '1400' },
  { code: '1402', name: 'Vehicles', accountType: 'asset', accountSubType: 'fixed_asset', isGroup: false, level: 3, parentCode: '1400' },
  { code: '1403', name: 'Computer Equipment', accountType: 'asset', accountSubType: 'fixed_asset', isGroup: false, level: 3, parentCode: '1400' },
  { code: '1410', name: 'Accumulated Depreciation', accountType: 'asset', accountSubType: 'contra', isGroup: false, level: 3, parentCode: '1400' },

  { code: '2000', name: 'Liabilities', accountType: 'liability', isGroup: true, level: 1 },
  { code: '2100', name: 'Payables', accountType: 'liability', isGroup: true, level: 2, parentCode: '2000' },
  { code: '2101', name: 'Accounts Payable', accountType: 'liability', accountSubType: 'payable', isGroup: false, level: 3, parentCode: '2100' },
  { code: '2102', name: 'Advance from Customers', accountType: 'liability', accountSubType: 'advance', isGroup: false, level: 3, parentCode: '2100' },
  { code: '2200', name: 'Accruals & Taxes', accountType: 'liability', isGroup: true, level: 2, parentCode: '2000' },
  { code: '2201', name: 'Accrued Expenses', accountType: 'liability', accountSubType: 'accrual', isGroup: false, level: 3, parentCode: '2200' },
  { code: '2202', name: 'Sales Tax Payable', accountType: 'liability', accountSubType: 'tax', isGroup: false, level: 3, parentCode: '2200' },
  { code: '2203', name: 'Income Tax Payable', accountType: 'liability', accountSubType: 'tax', isGroup: false, level: 3, parentCode: '2200' },
  { code: '2300', name: 'Loans', accountType: 'liability', isGroup: true, level: 2, parentCode: '2000' },
  { code: '2301', name: 'Bank Loan', accountType: 'liability', accountSubType: 'loan', isGroup: false, level: 3, parentCode: '2300' },

  { code: '3000', name: 'Equity', accountType: 'equity', isGroup: true, level: 1 },
  { code: '3001', name: 'Capital', accountType: 'equity', accountSubType: 'capital', isGroup: false, level: 2, parentCode: '3000' },
  { code: '3002', name: 'Retained Earnings', accountType: 'equity', accountSubType: 'retained', isGroup: false, level: 2, parentCode: '3000' },
  { code: '3003', name: 'Drawings', accountType: 'equity', accountSubType: 'drawings', isGroup: false, level: 2, parentCode: '3000' },

  { code: '4000', name: 'Revenue', accountType: 'revenue', isGroup: true, level: 1 },
  { code: '4001', name: 'Sales', accountType: 'revenue', accountSubType: 'sales', isGroup: false, level: 2, parentCode: '4000' },
  { code: '4002', name: 'Sales Returns', accountType: 'revenue', accountSubType: 'sales_return', isGroup: false, level: 2, parentCode: '4000' },
  { code: '4003', name: 'Sales Discounts', accountType: 'revenue', accountSubType: 'discount', isGroup: false, level: 2, parentCode: '4000' },
  { code: '4004', name: 'Other Income', accountType: 'revenue', accountSubType: 'other', isGroup: false, level: 2, parentCode: '4000' },

  { code: '5000', name: 'Cost of Goods Sold', accountType: 'cogs', isGroup: true, level: 1 },
  { code: '5001', name: 'Purchases', accountType: 'cogs', accountSubType: 'purchase', isGroup: false, level: 2, parentCode: '5000' },
  { code: '5002', name: 'Purchase Returns', accountType: 'cogs', accountSubType: 'purchase_return', isGroup: false, level: 2, parentCode: '5000' },
  { code: '5003', name: 'Freight In', accountType: 'cogs', accountSubType: 'freight', isGroup: false, level: 2, parentCode: '5000' },
  { code: '5004', name: 'Customs & Duties', accountType: 'cogs', accountSubType: 'duties', isGroup: false, level: 2, parentCode: '5000' },

  { code: '6000', name: 'Expenses', accountType: 'expense', isGroup: true, level: 1 },
  { code: '6001', name: 'Salaries & Wages', accountType: 'expense', accountSubType: 'payroll', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6002', name: 'Rent', accountType: 'expense', accountSubType: 'admin', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6003', name: 'Utilities', accountType: 'expense', accountSubType: 'admin', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6004', name: 'Office Supplies', accountType: 'expense', accountSubType: 'admin', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6005', name: 'Depreciation', accountType: 'expense', accountSubType: 'depreciation', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6006', name: 'Insurance', accountType: 'expense', accountSubType: 'admin', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6007', name: 'Marketing & Advertising', accountType: 'expense', accountSubType: 'marketing', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6008', name: 'Transportation', accountType: 'expense', accountSubType: 'transport', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6009', name: 'Bank Charges', accountType: 'expense', accountSubType: 'finance', isGroup: false, level: 2, parentCode: '6000' },
  { code: '6010', name: 'Miscellaneous Expense', accountType: 'expense', accountSubType: 'other', isGroup: false, level: 2, parentCode: '6000' },
];
