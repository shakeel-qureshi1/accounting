---
name: Accounting Software Blueprint
overview: A complete feature specification and architectural blueprint for an SME-focused web-based accounting software (SaaS) compliant with IFRS/IAS international standards and comprehensive Pakistani taxation (FBR income tax, sales tax, provincial taxes, withholding taxes, and all ancillary levies).
todos:
  - id: phase1-foundation
    content: "Phase 1: Foundation -- Company setup, RBAC, Chart of Accounts, General Ledger, Basic Reports"
    status: pending
  - id: phase2-core
    content: "Phase 2: Core Business -- AR, AP, Sales, Purchase, Banking, Multi-currency"
    status: pending
  - id: phase3-tax
    content: "Phase 3: Tax Engine -- WHT (all sections), Sales Tax (federal+provincial), Income Tax, Compliance Dashboard"
    status: pending
  - id: phase4-extended
    content: "Phase 4: Extended Modules -- Inventory, Fixed Assets, Payroll, Budgeting, Cost Centers"
    status: pending
  - id: phase5-advanced
    content: "Phase 5: Advanced -- Custom reports, Analytics, Multi-company, API integrations"
    status: pending
  - id: phase6-polish
    content: "Phase 6: Polish -- Performance, Mobile UX, Documentation, Security audit, Beta testing"
    status: pending
isProject: false
---

# Accounting Software -- Full Feature Specification & Blueprint

---

## Recommended Technology Stack

- **Frontend**: Next.js (React) + TypeScript + Tailwind CSS + ShadCN UI
- **Backend**: NestJS (Node.js) + TypeScript
- **Database**: PostgreSQL (ACID-compliant, critical for financial data)
- **Cache**: Redis (sessions, rate limiting, exchange rates)
- **File Storage**: S3-compatible (MinIO for self-hosted, AWS S3 for cloud)
- **Search/Reporting**: Elasticsearch (advanced report queries)
- **Queue**: BullMQ (background jobs: report generation, tax calculations)
- **Auth**: JWT + Refresh Tokens + RBAC
- **Deployment**: Docker + Docker Compose (dev), Kubernetes (production)
- **PDF Generation**: Puppeteer or @react-pdf

**Why this stack**: TypeScript end-to-end ensures type safety (critical for financial math), PostgreSQL provides the transactional guarantees accounting demands, NestJS gives enterprise-grade modularity for 20+ modules.

---

## High-Level Architecture

```mermaid
graph TB
    subgraph clientLayer [Client Layer]
        WebApp[Web Application - Next.js]
    end

    subgraph apiGateway [API Gateway]
        Gateway[NestJS API Gateway]
    end

    subgraph coreModules [Core Modules]
        GL[General Ledger]
        CoA[Chart of Accounts]
        AR[Accounts Receivable]
        AP[Accounts Payable]
        Banking[Banking and Cash]
        Inventory[Inventory]
        FixedAssets[Fixed Assets]
        Payroll[Payroll]
    end

    subgraph businessModules [Business Modules]
        Sales[Sales Module]
        Purchase[Purchase Module]
        Budget[Budgeting]
        MultiCurrency[Multi-Currency]
    end

    subgraph taxEngine [Tax Engine - Pakistan]
        IncomeTax[Income Tax - FBR]
        SalesTax[Sales Tax - Federal]
        ProvincialTax[Provincial Sales Tax]
        WHT[Withholding Tax]
        FED[Federal Excise Duty]
        OtherTax[WWF / WPPF / EOBI]
    end

    subgraph reporting [Reporting Engine]
        FinReports[IFRS Financial Statements]
        TaxReports[Tax Returns and Annexures]
        CustomReports[Custom Report Builder]
        Dashboard[Dashboard and Analytics]
    end

    subgraph infrastructure [Infrastructure]
        DB[(PostgreSQL)]
        Cache[(Redis)]
        FileStore[(S3 Storage)]
        Queue[BullMQ Jobs]
    end

    WebApp --> Gateway
    Gateway --> coreModules
    Gateway --> businessModules
    Gateway --> taxEngine
    Gateway --> reporting
    coreModules --> DB
    businessModules --> DB
    taxEngine --> DB
    reporting --> DB
    Gateway --> Cache
    Gateway --> FileStore
    Gateway --> Queue
```



---

## MODULE 1: Chart of Accounts (CoA)

- Multi-level hierarchical account structure (up to 8 levels)
- Account types: **Assets, Liabilities, Equity, Revenue, Expenses, Cost of Goods Sold**
- Sub-types: Current Assets, Non-Current Assets, Current Liabilities, Long-Term Liabilities, etc.
- Default CoA templates:
  - Pakistan Standard (SBP/SECP aligned)
  - IFRS Template
  - Industry-specific templates (Manufacturing, Trading, Services, Construction)
- Account numbering scheme (configurable: 4-digit, 6-digit, segmented)
- Account attributes: currency, tax applicability, cost center mapping, department
- Account activation/deactivation (no deletion if transactions exist)
- Opening balance import (Excel/CSV)
- Account grouping and tagging for custom reporting

---

## MODULE 2: General Ledger (GL)

- Strict **double-entry bookkeeping** enforcement (debits must equal credits)
- Journal entry types:
  - Manual journal entries
  - System-generated (auto-posted from sub-ledgers)
  - Recurring journal entries (daily/weekly/monthly/yearly)
  - Reversing entries
  - Adjusting entries
  - Closing entries
- **Fiscal year management**: configurable fiscal year (July-June for Pakistan, Jan-Dec, custom)
- **Period management**: 12 monthly periods + adjustment period (Period 13)
- Period locking (prevent posting to closed periods)
- Year-end closing process with retained earnings transfer
- Inter-company journal entries (for multi-company setups)
- Batch posting
- Journal entry approval workflow (maker-checker)
- Reports: Trial Balance, General Ledger detail, Account-wise ledger, Day Book

---

## MODULE 3: Accounts Receivable (AR)

- **Customer master**: name, CNIC/NTN, STRN, contact info, credit terms, credit limit, filer/non-filer status, customer group
- Sales invoice creation (linked to sales module)
- Credit notes and debit notes
- Receipt/collection recording (cash, cheque, bank transfer, online)
- Advance receipts and adjustment
- Customer aging report (30/60/90/120+ days)
- Customer statement of account
- Dunning letters (automated reminders)
- Bad debt write-off
- PDC (Post-Dated Cheque) management
- Multi-currency receivables with exchange gain/loss
- WHT deduction tracking (tax deducted by customer)
- Auto-reconciliation of receipts against invoices (FIFO or manual)

---

## MODULE 4: Accounts Payable (AP)

- **Vendor/Supplier master**: name, NTN, STRN, bank details, payment terms, filer/non-filer status, WHT applicable sections
- Purchase invoice recording
- Credit notes and debit notes from suppliers
- Payment processing (cheque, bank transfer, cash, online)
- Advance payments and adjustment
- Vendor aging report (30/60/90/120+ days)
- Vendor statement of account
- PDC management (outgoing)
- Payment approval workflow
- Multi-currency payables with exchange gain/loss
- WHT deduction at source (auto-calculation per applicable section)
- Withholding tax certificate generation (CPR tracking)

---

## MODULE 5: Banking & Cash Management

- **Bank account register**: multiple bank accounts, opening balances
- Bank reconciliation:
  - Manual reconciliation
  - Import bank statement (CSV, Excel, OFX/QIF formats)
  - Auto-matching of transactions
  - Reconciliation report
- Cash book (receipts and payments)
- Petty cash management with imprest system
- Cheque management:
  - Cheque book register
  - Cheque printing (configurable templates)
  - Post-dated cheque tracking (receivable and payable)
  - Cheque status tracking (issued, cleared, bounced, cancelled, stale)
- Fund transfers between accounts
- Cash flow statement (direct and indirect method)
- Bank charges and interest recording
- Standing instructions / recurring payments

---

## MODULE 6: Sales Module

Full sales cycle:

```mermaid
graph LR
    Quotation[Quotation / Estimate] --> SalesOrder[Sales Order]
    SalesOrder --> DeliveryNote[Delivery Note / DO]
    DeliveryNote --> SalesInvoice[Sales Invoice]
    SalesInvoice --> Receipt[Receipt / Collection]
    SalesInvoice --> CreditNote[Sales Return / Credit Note]
```



- **Quotation/Estimate**: with validity period, terms, conversion to sales order
- **Sales Order**: confirmation, partial delivery tracking
- **Delivery Note / Challan**: stock deduction, tracking
- **Sales Invoice**:
  - Product and service invoices
  - Tax-inclusive and tax-exclusive pricing
  - Automatic sales tax calculation (federal + provincial)
  - WHT applicability flag
  - Discount (line-level and invoice-level, percentage and fixed)
  - Multiple payment terms
  - Recurring invoices
  - FBR-compliant invoice format
- **Sales Return / Credit Note**: stock reversal, tax adjustment
- **Price Lists**: multiple price lists, customer-specific pricing, date-effective pricing
- **Reports**: Sales register, salesperson-wise, customer-wise, product-wise, region-wise

---

## MODULE 7: Purchase Module

Full purchase cycle:

```mermaid
graph LR
    PurchaseReq[Purchase Requisition] --> PO[Purchase Order]
    PO --> GRN[Goods Received Note]
    GRN --> PurchaseInvoice[Purchase Invoice]
    PurchaseInvoice --> Payment[Payment]
    PurchaseInvoice --> DebitNote[Purchase Return / Debit Note]
```



- **Purchase Requisition**: internal request, approval workflow
- **Purchase Order**: supplier-wise, terms, partial receipt tracking
- **Goods Received Note (GRN)**: quality check, partial receipt, stock addition
- **Purchase Invoice**: matching with PO/GRN (3-way matching), variance handling
- **Purchase Return / Debit Note**: stock reversal, tax adjustment
- **Supplier comparison**: for same items across vendors
- **Reports**: Purchase register, vendor-wise, item-wise, landed cost analysis

---

## MODULE 8: Inventory Management

- **Item Master**: code, name, description, unit of measure, barcode, HSN/HS code, category, tax applicability
- **Costing Methods** (configurable per item or globally):
  - FIFO (First In, First Out)
  - Weighted Average Cost
  - Specific Identification
  - Standard Costing
- Multi-warehouse / multi-location support
- Stock movements: purchase receipt, sales issue, transfer, adjustment, write-off
- Stock transfer between warehouses
- Reorder level alerts
- Batch/lot tracking (optional)
- Serial number tracking (optional)
- Physical stock count / stock take
- **Reports**: Stock ledger, Stock summary, Stock aging, Stock valuation, Movement analysis, ABC analysis

---

## MODULE 9: Fixed Assets Management

- Asset register with full lifecycle tracking
- Asset categories with default depreciation rules
- **Depreciation methods**:
  - Straight Line Method (SLM)
  - Written Down Value / Declining Balance (WDV)
  - Double Declining Balance
  - Sum of Years Digits
  - Units of Production
  - Pakistan Income Tax depreciation rates (as per Third Schedule)
- Asset acquisition (direct purchase, from AP, capital WIP)
- Asset disposal (sale, scrap, write-off) with gain/loss calculation
- Asset revaluation (IFRS compliant)
- Asset impairment
- Asset split and merge
- Auto depreciation posting (monthly/yearly)
- **Reports**: Asset register, Depreciation schedule, Asset movement, Disposal report

---

## MODULE 10: Payroll

- **Employee master**: personal info, CNIC, bank details, department, designation, joining date, employment type
- **Salary structure**:
  - Basic salary
  - House rent allowance
  - Conveyance allowance
  - Medical allowance
  - Utility allowance
  - Other allowances (configurable)
  - Overtime
  - Bonuses
- **Deductions**:
  - Income tax (auto-calculated per slab)
  - Provident fund (employee + employer contribution)
  - EOBI (employee + employer contribution)
  - SESSI / PESSI (Social Security)
  - Loans and advances recovery
  - Other deductions
- Payslip generation (PDF)
- Salary disbursement (bank-wise summary for bulk transfer)
- Payroll journal entry (auto-post to GL)
- Leave management (earned, casual, sick, annual)
- Gratuity calculation
- Full and final settlement
- **Reports**: Payroll register, Department-wise summary, Bank-wise disbursement, Tax deduction certificate

---

## MODULE 11: Multi-Currency

- Currency master (PKR as base, support for USD, EUR, GBP, AED, SAR, CNY, etc.)
- Daily exchange rate management (manual entry or API feed from SBP)
- Transaction recording in foreign currency with PKR equivalent
- Realized exchange gain/loss (on payment/receipt)
- Unrealized exchange gain/loss (on revaluation)
- Period-end currency revaluation
- Multi-currency financial statements
- Foreign currency bank accounts

---

## MODULE 12: Budgeting & Forecasting

- Budget creation by account, department, cost center, project
- Budget periods (monthly, quarterly, annual)
- Budget revision and versioning
- Budget vs. Actual comparison reports
- Variance analysis (favorable/unfavorable)
- Budget approval workflow
- Cash flow forecasting
- Alerts on budget overrun

---

## MODULE 13: Cost Center & Project Accounting

- Cost center master (departments, branches, divisions)
- Project master with project budgets
- Transaction tagging to cost centers and projects
- Profitability analysis by cost center / project
- Cost allocation rules
- Project-wise P&L

---

## MODULE 14: Multi-Company & Multi-Branch

- Multiple company profiles under one account
- Separate CoA, fiscal year, and tax settings per company
- Branch accounting with branch-wise books
- Inter-branch transactions and settlements
- Consolidated financial statements (IFRS 10 compliant)
- Elimination entries for consolidation

---

## MODULE 15: Financial Reporting (IFRS/IAS Compliant)

All reports aligned with **IFRS for SMEs** and full **IFRS** standards:

### Primary Financial Statements

- **Statement of Financial Position** (Balance Sheet) -- IAS 1
- **Statement of Profit or Loss and Other Comprehensive Income** (Income Statement) -- IAS 1
- **Statement of Cash Flows** (Direct and Indirect method) -- IAS 7
- **Statement of Changes in Equity** -- IAS 1
- **Notes to Financial Statements** (configurable templates)

### Management Reports

- Trial Balance (opening, closing, period)
- General Ledger (detailed and summary)
- Day Book / Journal Register
- Aging reports (AR and AP)
- Bank Reconciliation Statement
- Ratio analysis (liquidity, profitability, efficiency, leverage)

### Custom Reporting

- Drag-and-drop report builder
- Report templates (save and reuse)
- Export to PDF, Excel, CSV
- Scheduled report generation (email delivery)
- Comparative reports (year-over-year, month-over-month)
- Drill-down from summary to transaction

### IFRS-Specific Disclosures

- Revenue recognition (IFRS 15)
- Lease accounting (IFRS 16)
- Financial instruments classification (IFRS 9)
- Impairment (IAS 36)
- Related party disclosures (IAS 24)
- Events after reporting period (IAS 10)

---

## MODULE 16: Pakistan Taxation -- Complete Implementation

This is the most critical differentiator. Below is every tax head with full detail.

### 16.1 Income Tax (Federal -- FBR)

**Tax computation for all entity types:**


| Entity Type                  | Tax Treatment                                    |
| ---------------------------- | ------------------------------------------------ |
| Salaried Individual          | Progressive slabs per Finance Act                |
| Non-Salaried Individual      | Separate slabs                                   |
| Association of Persons (AOP) | AOP-specific slabs                               |
| Company (Private/Public)     | Corporate rate (29% standard, 20% small company) |
| Small Company                | Reduced rate with eligibility check              |


**Key Features:**

- Configurable tax slabs (updated each Finance Act / July 1)
- Minimum tax under Section 113 (1.25% of turnover)
- Alternative Corporate Tax (ACT) under Section 113C
- Super Tax (Section 4C) computation
- Tax credits: Section 61 (charitable donations), Section 62 (investment in shares), Section 64 (contribution to approved pension fund), Section 65B (employment generation)
- Brought forward losses and depreciation (unabsorbed)
- Advance tax quarterly computation (Section 147)
- Annual return data preparation

### 16.2 Withholding Tax (WHT) -- Complete Section-Wise

This is the **backbone of Pakistan's tax collection**. The system must handle:

- **Section 149** -- Salary: auto-deduct per monthly slab projection
- **Section 150** -- Dividends: 15% filer / 30% non-filer
- **Section 151** -- Profit on Debt: 15% filer / 30% non-filer
- **Section 152** -- Payments to Non-Residents: per treaty rates or 20%
- **Section 153** -- Goods/Services/Contracts:
  - Goods: filer rates vs non-filer rates (configurable)
  - Services: filer rates vs non-filer rates
  - Contracts: filer rates vs non-filer rates
  - Minimum threshold tracking
- **Section 154** -- Export proceeds: 1%
- **Section 155** -- Rental income: 15% filer / 20% non-filer
- **Section 156** -- Prizes and winnings: 15% filer / 30% non-filer
- **Section 156A** -- Commission/brokerage
- **Section 231A** -- Cash withdrawal from bank: 0.6% filer / 0.6% non-filer (different thresholds)
- **Section 231AA** -- Banking transactions
- **Section 236G** -- Sales to distributors/dealers/wholesalers
- **Section 236H** -- Sales to retailers
- **Section 236I** -- Electricity bill collection
- **Section 236** series (236A through 236Y) -- various advance taxes

**WHT Engine Features:**

- Automatic filer/non-filer status check (via ATL API integration or manual)
- Rate lookup engine with effective date management
- Threshold-based applicability (e.g., Section 153 minimum PKR 75,000)
- Auto-deduction on invoice/payment processing
- Monthly WHT statement generation (as per FBR format)
- Annual WHT return data
- CPR (Computerized Payment Receipt) number tracking
- WHT certificates for vendors/suppliers
- Challan preparation for tax deposit

### 16.3 Sales Tax (Federal -- FBR)

- **Standard Rate**: 18% (configurable per Finance Act)
- Registration status tracking (registered vs unregistered persons)
- **Output Tax**: on sales invoices
- **Input Tax**: on purchase invoices (claimable credit)
- **Net Sales Tax** = Output Tax - Input Tax
- Further tax on supplies to unregistered persons (3%)
- Extra tax (configurable)
- **Supply Categories**:
  - Taxable supplies (standard rate)
  - Zero-rated supplies (export, specific schedules)
  - Exempt supplies (Fifth Schedule)
  - Reduced rate supplies (Eighth Schedule)
- Input tax apportionment (for mixed supplies)
- Sales tax withholding (for designated withholding agents)
- Debit/Credit notes for sales tax adjustments
- **Monthly Sales Tax Return** preparation:
  - Annex-A: Supplies made during the period
  - Annex-B: Supplies received during the period (input)
  - Annex-C: Imports
  - Annex-D: Summary
  - Annex-F: Debit/Credit notes
  - Annex-H: Stock position
- FBR format-compliant export (XML/Excel for upload)
- E-invoicing readiness (FBR POS integration for retail)

### 16.4 Provincial Sales Tax on Services

Separate handling for each province:

- **SRB** (Sindh Revenue Board): Sindh-specific rates, categories, and return format
- **PRA** (Punjab Revenue Authority): Punjab-specific rates, categories, and return format
- **KPRA** (Khyber Pakhtunkhwa Revenue Authority): KP-specific rates and return format
- **BRA** (Balochistan Revenue Authority): Balochistan-specific rates and return format
- **ICT** (Islamabad Capital Territory): Federal area services

**Features per province:**

- Configurable service categories and rates
- Input tax credit rules (varies by province)
- Monthly/quarterly return preparation
- Province-wise tax ledger

### 16.5 Federal Excise Duty (FED)

- FED on goods (First Schedule)
- FED on services (telecom, banking, insurance, etc.)
- Ad valorem vs specific rate handling
- FED return preparation
- Input FED adjustment

### 16.6 Customs Duty (Import/Export)

- HS Code management and lookup
- Import duty calculation:
  - Customs duty
  - Regulatory duty (RD)
  - Additional customs duty (ACD)
  - Anti-dumping duty
- Landed cost calculation for inventory costing
- Import sales tax (under Section 3 of Sales Tax Act)
- Advance income tax on imports (Section 148)
- GD (Goods Declaration) reference tracking

### 16.7 Other Statutory Levies

- **Workers Welfare Fund (WWF)**: 2% of assessable income (if income exceeds PKR 500,000)
- **Workers Profit Participation Fund (WPPF)**: 5% of profit (for companies with 50+ employees)
- **EOBI**: Employer 6% of minimum wage, Employee 1% of minimum wage
- **Social Security (SESSI/PESSI)**: Provincial rates
- **Professional Tax**: Provincial (Punjab, Sindh, etc.)
- **Property Tax**: Tracking and recording

### 16.8 Tax Calendar & Compliance Dashboard

- Auto-generated tax compliance calendar:
  - WHT deposit: 7th of following month
  - Monthly sales tax return: 18th of following month
  - Quarterly advance tax: Sep 15, Dec 15, Mar 15, Jun 15
  - Annual income tax return: Sep 30 (companies), various for individuals
  - Provincial returns: per province deadlines
- Compliance status dashboard (filed/pending/overdue)
- Alerts and reminders (email/in-app)
- Penalty calculator for late filing/payment

---

## MODULE 17: Audit Trail & Security

- Complete, immutable audit trail for every transaction
- Before/after values for every edit
- User, timestamp, IP address logging
- Transaction locking after approval
- No hard delete -- only soft delete with trail
- Digital signature support (future)
- Data encryption at rest and in transit
- Two-factor authentication (2FA)
- Session management
- IP whitelisting (optional)

---

## MODULE 18: User & Access Management (RBAC)

- Predefined roles: Super Admin, Admin, Accountant, Sales, Purchase, Inventory, View-Only
- Custom role creation with granular permissions:
  - Module-level access (GL, AR, AP, etc.)
  - Action-level access (create, read, update, delete, approve, print, export)
  - Data-level access (branch, department, cost center)
- Maker-checker (dual control) for critical transactions
- Approval workflows (configurable hierarchy)
- User activity dashboard

---

## MODULE 19: Dashboard & Analytics

- **Executive Dashboard**: Revenue, Expenses, Profit, Cash Position, Receivables, Payables
- **Accounting Dashboard**: Unposted entries, Bank reconciliation status, Period status
- **Tax Dashboard**: Upcoming deadlines, WHT summary, Sales tax position, Compliance status
- **Sales Dashboard**: Top customers, Sales trend, Outstanding invoices
- **Purchase Dashboard**: Top vendors, Purchase trend, Pending POs
- KPI widgets (configurable)
- Date range filters, drill-down capability
- Charts: Line, Bar, Pie, Donut, Area, Waterfall (for cash flow)
- Real-time data refresh

---

## MODULE 20: Settings & Configuration

- **Company Setup**: Name, NTN, STRN, CNIC (for sole proprietor), address, logo, fiscal year, base currency
- **Tax Configuration**: Tax slabs, WHT rates, sales tax rates -- all editable per Finance Act year
- **Number Series**: Configurable document numbering (invoice, PO, JV, etc.)
- **Email Templates**: Invoice, Statement, Reminder, WHT Certificate
- **Print Templates**: Customizable invoice, receipt, cheque, report layouts
- **Data Import/Export**: Excel/CSV import for master data, opening balances, and historical data
- **Backup & Restore**: Automated daily backups, manual backup download
- **Integration Settings**: Bank feeds, FBR API, payment gateways

---

## MODULE 21: Integration & API

- **RESTful API** for third-party integrations
- **Bank Feeds**: Major Pakistani banks (HBL, UBL, MCB, ABL, Meezan, etc.)
- **Payment Gateways**: JazzCash, EasyPaisa, Stripe, PayPal
- **E-Commerce**: Shopify, WooCommerce, Daraz integration
- **FBR Integration**: ATL (Active Taxpayer List) verification API, e-filing data export
- **SBP Exchange Rates**: Auto-fetch daily rates
- **Webhook support** for real-time event notifications
- **Zapier/Make** integration for workflow automation

---

## Data Model Overview (Key Entities)

```mermaid
erDiagram
    Company ||--o{ Branch : has
    Company ||--o{ FiscalYear : has
    Company ||--o{ ChartOfAccount : has
    ChartOfAccount ||--o{ JournalEntryLine : posted_to
    JournalEntry ||--|{ JournalEntryLine : contains
    Customer ||--o{ SalesInvoice : receives
    SalesInvoice ||--|{ SalesInvoiceLine : contains
    SalesInvoice ||--o{ TaxLine : has
    Vendor ||--o{ PurchaseInvoice : sends
    PurchaseInvoice ||--|{ PurchaseInvoiceLine : contains
    PurchaseInvoice ||--o{ TaxLine : has
    BankAccount ||--o{ BankTransaction : records
    Item ||--o{ StockMovement : tracked_by
    Employee ||--o{ PayrollEntry : receives
    TaxConfiguration ||--o{ TaxRate : defines
    WHTSection ||--o{ WHTTransaction : generates
```



---

## Suggested Development Phases

### Phase 1 -- Foundation (Months 1-3)

- Company setup, User management, RBAC
- Chart of Accounts with Pakistan/IFRS templates
- General Ledger with journal entries
- Basic financial reports (Trial Balance, P&L, Balance Sheet)

### Phase 2 -- Core Business (Months 3-6)

- Accounts Receivable and Accounts Payable
- Sales Module (Quotation to Invoice)
- Purchase Module (PO to Invoice)
- Banking and Reconciliation
- Multi-currency support

### Phase 3 -- Tax Engine (Months 6-9)

- WHT engine (all sections)
- Federal Sales Tax with return preparation
- Provincial Sales Tax (SRB, PRA, KPRA, BRA)
- Income Tax computation
- Tax compliance dashboard

### Phase 4 -- Extended Modules (Months 9-12)

- Inventory Management
- Fixed Assets
- Payroll with tax integration
- Budgeting
- Cost Centers and Project Accounting

### Phase 5 -- Advanced Features (Months 12-15)

- Custom report builder
- Dashboard and analytics
- Multi-company and consolidation
- FBR/Bank API integrations
- E-commerce integrations

### Phase 6 -- Polish and Scale (Months 15-18)

- Performance optimization
- Mobile-responsive refinement
- Documentation and help system
- Beta testing with real businesses
- Security audit and penetration testing

