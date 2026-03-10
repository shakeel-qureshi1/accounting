# 05 — Reporting & Audit Readiness

---

## Reporting Architecture

Reports are generated from the database, not from AI. The reporting engine supports:

- **Real-time reports** — generated on demand from live data
- **Scheduled reports** — generated on a cron schedule, delivered via email (PDF/Excel)
- **Cached reports** — heavy reports generated once and cached until underlying data changes
- **Background generation** — large reports queued via BullMQ to avoid blocking the UI
- **Export formats** — PDF, Excel (.xlsx), CSV, and on-screen interactive view
- **Drill-down** — click any summary figure to see underlying transactions
- **Comparative** — side-by-side comparisons across periods (month-over-month, year-over-year, budget-vs-actual)
- **Date flexibility** — monthly, quarterly, annual, custom date range for all reports
- **Multi-entity** — reports can be generated per company, per branch, or consolidated

---

## Core Accounting Reports

| Report | Description | Standards |
|--------|-------------|-----------|
| **Trial Balance** | Opening, closing, and period-specific | — |
| **General Ledger** | Detailed and summary, by account or date | — |
| **Day Book / Journal Register** | All entries for a period | — |
| **Bank Book** | Bank-wise transaction register | — |
| **Cash Book** | Cash receipts and payments | — |
| **Customer Ledger** | Per-customer transaction history | — |
| **Vendor Ledger** | Per-vendor transaction history | — |
| **AR Aging** | 30/60/90/120+ day buckets | — |
| **AP Aging** | 30/60/90/120+ day buckets | — |
| **Bank Reconciliation Statement** | Reconciled vs unreconciled items | — |
| **Inventory Ledger** | Stock movement per item | — |
| **Fixed Asset Register** | Asset details with depreciation schedule | — |

---

## Financial Statements (IFRS/IAS Compliant)

### Primary Statements

| Statement | Standard | Features |
|-----------|----------|----------|
| **Statement of Financial Position** (Balance Sheet) | IAS 1 | Classified (current/non-current), comparative periods, notes linkage |
| **Statement of Profit or Loss and OCI** (Income Statement) | IAS 1 | By nature or function, OCI section, EPS if applicable |
| **Statement of Cash Flows** | IAS 7 | Direct and indirect method, auto-generated from GL data |
| **Statement of Changes in Equity** | IAS 1 | Share capital, reserves, retained earnings, dividends, OCI |
| **Notes to Financial Statements** | IAS 1 | Configurable note templates, auto-populated where possible |

### IFRS-Specific Disclosure Support

| Standard | Disclosure | System Support |
|----------|-----------|---------------|
| IFRS 15 | Revenue recognition | Contract-based revenue schedules, performance obligation tracking |
| IFRS 16 | Lease accounting | Right-of-use asset register, lease liability amortization |
| IFRS 9 | Financial instruments | Classification (amortized cost / FVOCI / FVTPL), ECL calculation support |
| IAS 36 | Impairment | Impairment testing records, carrying amount vs recoverable amount |
| IAS 24 | Related party | Related party master, auto-flag related party transactions |
| IAS 10 | Events after reporting | Post-period event log with impact assessment |
| IAS 16 | Property, plant & equipment | Full asset register with revaluation support |
| IAS 38 | Intangible assets | Intangible asset register, amortization |
| IAS 37 | Provisions & contingencies | Provision register with review schedule |
| IAS 19 | Employee benefits | Gratuity / pension obligation calculations |

---

## Management Reports

| Report | Purpose |
|--------|---------|
| **KPI Dashboard** | Key performance indicators with trend charts |
| **Branch/Cost Center Profitability** | P&L by branch, department, or cost center |
| **Margin Analysis** | Gross margin, net margin by product/service/customer |
| **Variance Analysis** | Budget vs actual with favorable/unfavorable classification |
| **Working Capital Report** | Current ratio, quick ratio, cash conversion cycle |
| **Liquidity Report** | Cash position, short-term obligations, coverage ratios |
| **Budgets vs Actuals** | Line-by-line comparison with variance percentages |
| **Ratio Analysis** | Liquidity, profitability, efficiency, leverage ratios |
| **Sales Analysis** | By customer, product, salesperson, region, period |
| **Purchase Analysis** | By vendor, item, category, period |
| **Cash Flow Forecast** | Projected cash position based on AR/AP aging and recurring items |
| **Expense Analysis** | By category, department, trend over time |

---

## Tax / Compliance Reports

| Report | Frequency | Format |
|--------|-----------|--------|
| **Sales Tax Summary** | Monthly | Screen + FBR XML/Excel |
| **Sales Tax Return (Annexes A-H)** | Monthly | FBR-compliant format |
| **Provincial Sales Tax Return** | Monthly/Quarterly | SRB/PRA/KPRA/BRA format |
| **WHT Monthly Statement** | Monthly | FBR format |
| **WHT Certificates** | On demand | Per vendor/section |
| **Challan Register** | Monthly | For tax deposits |
| **Income Tax Computation** | Annual | Workpaper format |
| **Advance Tax Schedule** | Quarterly | Section 147 computation |
| **FED Return** | Monthly | FBR format |
| **Filer/Non-Filer Summary** | On demand | ATL verification status |
| **Tax Reconciliation** | Monthly/Annual | Declared vs books |
| **Compliance Calendar Status** | Ongoing | Filed/pending/overdue |

---

## Custom Report Builder

- **Drag-and-drop interface** — select columns, filters, grouping, sorting
- **Data sources** — any module (GL, AR, AP, inventory, payroll, tax)
- **Calculated fields** — formulas, ratios, running totals
- **Conditional formatting** — highlight based on thresholds
- **Save as template** — reuse across periods
- **Schedule delivery** — auto-generate and email on schedule
- **Share with team** — report templates shareable within tenant
- **Pivot table view** — for ad-hoc analysis

---

## Audit Readiness Module

> The system prepares everything humans need. Humans review, audit, and finalize.

### Audit Support Pack

A downloadable pack containing everything an auditor needs:

| Component | Contents |
|-----------|----------|
| **Financial Statements** | Balance Sheet, P&L, Cash Flow, Changes in Equity, Notes |
| **Schedules** | Detailed schedules for every balance sheet / P&L line item |
| **Reconciliations** | Bank reconciliations, inter-company, vendor/customer |
| **Supporting Documents** | Linked source documents for sampled transactions |
| **Account Summaries** | Per-account summary with transaction listing |
| **Exception Reports** | Unusual items, manual entries, large transactions, reversals |
| **Audit Trail Extract** | Full modification history for the period |
| **Tax Workpapers** | Tax computations, WHT summaries, sales tax reconciliations |
| **Approval Records** | Who approved what, when, at which step |
| **Opening Balance Verification** | Prior year closing tied to current year opening |

### Audit Workspace Features

- **Query management** — auditor raises questions on specific line items or transactions
- **Document request workflow** — auditor requests → assigned to preparer → response with attachments → auditor reviews
- **Transaction sampling** — system can generate random or stratified samples for audit testing
- **Reviewer comments** — per-transaction, per-account, or per-statement level
- **Sign-off workflow** — multi-level review sign-off (preparer → reviewer → partner)
- **Sealed period verification** — auditor can confirm periods are locked
- **Management representation letter support** — template with auto-populated data points

### What the System Does NOT Do

- Does **not** replace the auditor's professional judgment
- Does **not** generate the signed audit opinion
- Does **not** auto-certify compliance
- Does **not** make audit assertions — it provides evidence for humans to make assertions

---

## Annual Report Preparation Workspace

For listed companies or entities requiring formal annual reports:

### What the System Prepares

| Section | System Capability |
|---------|------------------|
| **Financial Statements** | Fully generated from books, IFRS-formatted |
| **Directors' Report Data** | Revenue growth, profit trends, dividend history, KPIs — data points auto-extracted |
| **Corporate Governance Data** | Board meeting attendance, committee composition (if tracked) |
| **Notes to Accounts** | Template-based, auto-populated where data exists |
| **Schedules & Annexures** | All supporting schedules generated from GL |
| **Five/Ten Year Summary** | Historical comparison (if historical data imported) |
| **Segment Reporting** | If cost centers map to reportable segments (IFRS 8) |
| **Related Party Disclosures** | Auto-flagged from related party master (IAS 24) |
| **Tax Reconciliation Note** | Effective tax rate reconciliation |

### What Humans Must Do

- Write narrative sections (chairman's message, directors' review)
- Make accounting estimates and judgments
- Review and adjust AI-suggested disclosures
- Final formatting and design
- Board approval and signing
- Auditor sign-off

### Report Periods Supported

- **Annual** — full fiscal year
- **Quarterly** — interim financial statements (IAS 34)
- **Monthly** — management reporting packs
- **Custom date range** — any arbitrary period for ad-hoc analysis
