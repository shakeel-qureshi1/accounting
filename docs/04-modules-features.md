# 04 — Modules & Features

This document covers all platform modules, including the original 21 core modules from the blueprint and the expanded features identified during planning discussions.

---

## Core Accounting Modules (from Blueprint)

These are fully specified in the [original blueprint](../accounting_software_blueprint_2a1cf8a6.plan.md). Summary below with cross-references.

| Module | Key Capabilities |
|--------|-----------------|
| **Chart of Accounts** | Multi-level hierarchy (up to 8 levels), Pakistan/IFRS templates, account attributes, opening balance import |
| **General Ledger** | Double-entry enforcement, journal types (manual, recurring, reversing, closing), fiscal year/period management, maker-checker approval |
| **Accounts Receivable** | Customer master with NTN/STRN/filer status, invoicing, receipts, aging, dunning, bad debt, PDC, WHT tracking |
| **Accounts Payable** | Vendor master, purchase invoices, payments, aging, PDC, payment approval workflow, WHT deduction at source |
| **Banking & Cash** | Bank reconciliation (manual + import), petty cash (imprest), cheque management (full lifecycle), fund transfers |
| **Sales Module** | Full cycle: quotation → sales order → delivery note → invoice → receipt → credit note; price lists, recurring invoices |
| **Purchase Module** | Full cycle: requisition → PO → GRN → invoice → payment → debit note; 3-way matching, supplier comparison |
| **Inventory** | FIFO/weighted avg/standard costing, multi-warehouse, batch/serial tracking, reorder alerts, stock take |
| **Fixed Assets** | Full lifecycle, 6 depreciation methods incl. Pakistan Third Schedule rates, revaluation, impairment, disposal |
| **Payroll** | Pakistan salary structure, income tax slabs, PF/EOBI/SESSI deductions, payslip generation, GL auto-posting |
| **Multi-Currency** | SBP exchange rate feed, realized/unrealized gain/loss, period-end revaluation, multi-currency statements |
| **Budgeting & Forecasting** | Budget by account/department/cost center/project, variance analysis, budget approval, cash flow forecasting |
| **Cost Center & Project** | Cost center/project masters, transaction tagging, profitability analysis, cost allocation rules |
| **Multi-Company & Multi-Branch** | Separate books per company/branch, inter-branch transactions, consolidated statements (IFRS 10) |

### Tax Engine (Pakistan-Specific)
| Module | Coverage |
|--------|----------|
| **Income Tax** | All entity types, configurable slabs, minimum tax (s.113), ACT (s.113C), super tax (s.4C), tax credits, advance tax |
| **Withholding Tax** | Sections 149–236 series, filer/non-filer rates, ATL API integration, threshold tracking, CPR tracking, challan prep |
| **Federal Sales Tax** | 18% standard, input/output, further tax, monthly return (Annexes A-H), FBR format export, e-invoicing readiness |
| **Provincial Sales Tax** | SRB, PRA, KPRA, BRA, ICT — separate rates, categories, return formats per province |
| **Federal Excise Duty** | Goods + services FED, ad valorem vs specific, return preparation |
| **Customs Duty** | HS code management, duty calculation (customs + RD + ACD), landed cost, import sales tax, advance income tax |
| **Statutory Levies** | WWF, WPPF, EOBI, Social Security (SESSI/PESSI), Professional Tax, Property Tax |
| **Tax Calendar** | Auto-generated compliance calendar, deadline alerts, penalty calculator |

---

## Expanded Features (New Additions)

### 1. Onboarding & Migration Tools

- **Setup wizard** — guided company configuration (5-step flow)
- **CoA template selector** — Pakistan Standard, IFRS, industry-specific, or import custom
- **Data import engine** — bulk import for:
  - Chart of accounts
  - Customer/vendor masters
  - Opening balances (with date specification)
  - Historical transactions (for comparative reporting)
  - Bank statements
  - Employee records
- **Import validation** — pre-import checks with error reporting (missing accounts, unbalanced entries, duplicate records)
- **Migration from other software** — import adapters for common formats (Tally, QuickBooks, Excel-based books)
- **Parallel run support** — ability to run old and new system side-by-side during transition

### 2. Document Management & Attachments

- **Attach documents to any transaction** — invoices, receipts, contracts, supporting evidence
- **Document categories** — invoice, contract, notice, correspondence, identity document, bank statement, tax certificate
- **Version control** — track document revisions
- **OCR text extraction** — searchable text from scanned documents
- **Bulk upload** — drag-and-drop multiple files
- **Storage management** — per-tenant storage quotas, compression, thumbnail generation
- **Audit trail** — who uploaded, when, linked to which records

### 3. Approval Workflows (Strengthened)

- **Configurable workflow engine** — define multi-step approval chains per document type
- **Approval types**:
  - Journal entries (above threshold)
  - Purchase orders (by amount tier)
  - Payments (all or above threshold)
  - Credit notes
  - Write-offs
  - Budget overrides
  - User access changes
- **Workflow features**:
  - Sequential and parallel approvals
  - Delegation (out-of-office)
  - Auto-escalation on timeout
  - Approval via email link
  - Rejection with mandatory reason
  - Audit trail of all approval actions

### 4. Accounting Controls & Audit Trail (Strengthened)

- **Immutable audit log** — every create, update, soft-delete logged with before/after values
- **User, timestamp, IP address, device** on every action
- **Transaction locking** — approved entries cannot be modified (only reversed)
- **Period locking** — prevent any posting to closed periods
- **Sequential numbering enforcement** — no gaps in document numbers
- **Segregation of duties** — configurable rules preventing same user from creating and approving
- **Suspicious activity alerts** — unusual posting patterns, off-hours activity, bulk modifications

### 5. Tax Operations Layer (Strengthened)

- **Tax return workspace** — dedicated UI for preparing each return type
- **Return status tracking** — draft → reviewed → approved → filed → acknowledged
- **Filing record** — store acknowledgment numbers, filing dates, challan references
- **Amendment tracking** — revised return preparation with difference highlighting
- **Tax payment tracking** — link challans to returns, track payment status
- **Refund tracking** — claim submission, status updates, adjustment against future liability
- **Tax provision computation** — current and deferred tax calculations

### 6. E-Invoicing / Compliance Readiness

- **FBR POS integration** — for retail businesses, real-time invoice reporting
- **E-invoice format support** — generate invoices in FBR-specified electronic format
- **QR code on invoices** — for verification
- **Digital signature** — on generated documents (future-ready)
- **Regulatory format export** — XML/JSON for FBR, provincial authorities

### 7. Finance-Focused CRM-Lite

- **Customer 360 view** — all financial interactions, outstanding balance, payment history, credit score
- **Vendor 360 view** — purchase history, payment record, WHT status, compliance status
- **Communication log** — track emails, calls, follow-ups linked to financial records
- **Collection follow-up** — automated reminders with escalation workflow
- **Customer/vendor grouping and segmentation** — for analysis and bulk actions
- **Contact management** — multiple contacts per customer/vendor with roles

### 8. Operational Accounting Features

- **Deferred revenue recognition** — schedule and auto-post
- **Prepaid expense management** — amortization schedules
- **Accrual management** — auto-reverse accruals
- **Inter-company billing** — transfer pricing, service charges between related entities
- **Provisional entries** — mark entries as provisional, finalize later
- **Allocation engine** — distribute expenses across cost centers/departments by rules (headcount, area, revenue proportion)

### 9. Deeper Inventory (Extensions)

- **Bill of Materials (BOM)** — for manufacturing entities
- **Work orders / production orders** — track manufacturing process
- **Landed cost allocation** — distribute import costs across inventory items
- **Consignment tracking** — goods held by third parties
- **Inventory forecasting** — demand-based reorder suggestions
- **Multi-unit of measure** — purchase in cartons, sell in pieces, with conversion ratios
- **Expiry date tracking** — for perishable goods

### 10. Vertical-Specific Modules

Configurable modules for industry verticals:

| Vertical | Features |
|----------|----------|
| **Trading** | Import/export tracking, LC management, forex exposure, landed cost |
| **Manufacturing** | BOM, work orders, WIP tracking, production costing |
| **Services** | Time tracking, project billing, retainer management |
| **Construction** | Project-based accounting, progress billing, retention tracking |
| **Real Estate** | Unit/plot management, installment scheduling, transfer tracking |
| **Retail** | POS integration, barcode scanning, daily sales summary |
| **Healthcare** | Patient billing, insurance claims, department-wise costing |

### 11. Search & Productivity Tools

- **Global search** — search across all modules (transactions, customers, vendors, items, documents)
- **Smart filters** — saved filter presets per module
- **Keyboard shortcuts** — power-user navigation
- **Bulk actions** — bulk approve, bulk post, bulk export
- **Favorites / bookmarks** — pin frequently used reports or records
- **Recent items** — quick access to recently viewed/edited records
- **Notification center** — in-app notifications for approvals, deadlines, alerts

### 12. Reconciliation Engine

- **Bank reconciliation** — auto-match imported bank statements with book entries
- **Inter-company reconciliation** — match transactions between related entities
- **Vendor statement reconciliation** — match vendor statement with AP ledger
- **Customer reconciliation** — match customer records with AR ledger
- **Matching rules** — configurable matching criteria (amount, date range, reference number, fuzzy matching)
- **Exception handling** — unmatched items workflow with resolution options
- **Reconciliation reports** — matched, unmatched, partially matched summaries

### 13. Month-End & Year-End Close Module

- **Close checklist** — configurable checklist of close activities per period
- **Task assignment** — assign close tasks to team members with deadlines
- **Status dashboard** — visual progress of close process
- **Dependent tasks** — task B cannot start until task A is complete
- **Close activities** include:
  - Bank reconciliation completion
  - Accrual entries
  - Depreciation posting
  - Currency revaluation
  - Inventory valuation
  - Tax provision
  - Inter-company settlements
  - Management adjustments
  - Period lock
- **Year-end close** — retained earnings transfer, opening balance generation, period 13 adjustments
- **Close timeline tracking** — how many days to close, trend over months

### 14. Auditor / Tax Consultant Collaboration

- **External user roles** — auditor, tax consultant (with scoped access)
- **Audit workspace** — dedicated area where auditors can:
  - View financial statements and ledgers
  - Request documents and explanations
  - Leave queries and comments on specific transactions
  - Mark items as reviewed / requires attention
  - Download audit packs
- **Request-response workflow** — auditor raises query → assigned to preparer → response with attachments → auditor reviews
- **Sealed periods** — auditor can verify that periods are locked and unchanged
- **Audit log access** — auditors can view (not modify) the full audit trail
- **Consultant handover packs** — auto-generated summary of relevant data for tax consultants

### 15. Support / Help Center

- **In-app help** — contextual help tooltips and guided tours per module
- **Knowledge base** — searchable articles on features, tax rules, workflows
- **Video tutorials** — embedded training content
- **Support ticket system** — tenant users can raise support tickets
- **Live chat** (optional) — for premium plans
- **Release notes** — in-app changelog for new features and updates
- **Feedback collection** — feature requests and bug reports from within the app
