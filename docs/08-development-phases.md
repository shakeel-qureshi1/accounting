# 08 — Development Phases

This is the revised phased delivery roadmap incorporating all expanded features from the planning discussions. The original blueprint had 6 phases over 18 months. This revision extends to 8 phases to cover the full SaaS platform scope.

---

## Phase 1 — Foundation (Months 1–3)

**Goal**: Core platform infrastructure + basic accounting that works for a single tenant.

### Infrastructure
- [ ] Project scaffolding: Next.js frontend + NestJS backend monorepo
- [ ] PostgreSQL setup with multi-tenant schema (tenant_id on all tables, RLS policies)
- [ ] Redis for cache and sessions
- [ ] Docker Compose development environment
- [ ] CI/CD pipeline setup
- [ ] S3-compatible storage setup (MinIO for dev)

### Auth & Tenancy
- [ ] User registration and login (email/password)
- [ ] JWT auth with refresh tokens
- [ ] Tenant creation and subdomain provisioning
- [ ] Tenant resolution middleware
- [ ] RBAC engine with predefined roles (Owner, Admin, Accountant)
- [ ] User invitation flow

### Core Accounting
- [ ] Company setup wizard (name, NTN, fiscal year, currency)
- [ ] Chart of Accounts — multi-level hierarchy, Pakistan/IFRS templates
- [ ] General Ledger — double-entry journal entries, manual + recurring
- [ ] Fiscal year and period management (open/close periods)
- [ ] Period locking
- [ ] Audit trail (immutable log on all mutations)

### Basic Reports
- [ ] Trial Balance
- [ ] General Ledger detail report
- [ ] Day Book / Journal Register
- [ ] PDF and Excel export

### Onboarding
- [ ] CoA template selector (5+ templates)
- [ ] Opening balance import (Excel/CSV)
- [ ] Basic data import (customers, vendors)

---

## Phase 2 — Core Business (Months 3–6)

**Goal**: Full AR/AP/Sales/Purchase/Banking cycle. The system can be used for daily accounting.

### Accounts Receivable
- [ ] Customer master (NTN, STRN, filer status, credit terms)
- [ ] Sales invoices, credit notes, debit notes
- [ ] Receipt recording (cash, cheque, bank transfer)
- [ ] Advance receipts and adjustment
- [ ] Customer aging (30/60/90/120+)
- [ ] Customer statement of account
- [ ] PDC management
- [ ] Auto-reconciliation (FIFO or manual)

### Accounts Payable
- [ ] Vendor master (NTN, STRN, bank details, WHT sections)
- [ ] Purchase invoices, credit notes, debit notes
- [ ] Payment processing
- [ ] Advance payments and adjustment
- [ ] Vendor aging
- [ ] Payment approval workflow (maker-checker)
- [ ] PDC management (outgoing)

### Sales Module
- [ ] Quotation → Sales Order → Delivery Note → Invoice → Receipt flow
- [ ] Tax-inclusive and tax-exclusive pricing
- [ ] Discounts (line-level and invoice-level)
- [ ] Price lists (multiple, date-effective)
- [ ] Recurring invoices
- [ ] Sales return / credit note

### Purchase Module
- [ ] Purchase Requisition → PO → GRN → Invoice → Payment flow
- [ ] 3-way matching (PO ↔ GRN ↔ Invoice)
- [ ] Partial receipts and deliveries
- [ ] Supplier comparison

### Banking & Cash
- [ ] Bank account register
- [ ] Bank reconciliation (manual + CSV/Excel import + auto-matching)
- [ ] Cash book
- [ ] Petty cash (imprest system)
- [ ] Cheque management (full lifecycle)
- [ ] Fund transfers

### Multi-Currency
- [ ] Currency master with SBP rate feed
- [ ] Foreign currency transactions
- [ ] Realized exchange gain/loss
- [ ] Foreign currency bank accounts

---

## Phase 3 — Pakistan Tax Engine (Months 6–9)

**Goal**: Complete Pakistan tax compliance. The system handles WHT, sales tax, income tax, and generates returns.

### Withholding Tax (All Sections)
- [ ] WHT rate engine with filer/non-filer rates and effective dates
- [ ] Section 149 (salary), 150 (dividends), 151 (profit on debt)
- [ ] Section 152 (non-residents), 153 (goods/services/contracts)
- [ ] Section 154 (exports), 155 (rent), 156 (prizes)
- [ ] Section 231A, 231AA (banking), 236G/H (distributors/retailers)
- [ ] Full 236 series (A through Y)
- [ ] Threshold-based applicability
- [ ] ATL (Active Taxpayer List) verification (manual + API)
- [ ] Auto-deduction on invoice/payment processing
- [ ] Monthly WHT statement (FBR format)
- [ ] CPR tracking
- [ ] WHT certificates for vendors
- [ ] Challan preparation

### Federal Sales Tax
- [ ] Output tax on sales, input tax on purchases
- [ ] Supply categories (taxable, zero-rated, exempt, reduced)
- [ ] Further tax on unregistered persons
- [ ] Input tax apportionment (mixed supplies)
- [ ] Sales tax withholding agents
- [ ] Monthly return preparation (Annexes A through H)
- [ ] FBR format export (XML/Excel)
- [ ] E-invoicing readiness

### Provincial Sales Tax
- [ ] SRB (Sindh) — rates, categories, return format
- [ ] PRA (Punjab) — rates, categories, return format
- [ ] KPRA (KP) — rates, categories, return format
- [ ] BRA (Balochistan) — rates, categories, return format
- [ ] ICT — rates and handling
- [ ] Province-wise tax ledger

### Income Tax
- [ ] Tax computation for all entity types (individual, AOP, company)
- [ ] Configurable slabs (per Finance Act)
- [ ] Minimum tax (s.113), ACT (s.113C), super tax (s.4C)
- [ ] Tax credits (s.61, 62, 64, 65B)
- [ ] Advance tax computation (quarterly, s.147)
- [ ] Annual return data preparation

### Other Taxes & Compliance
- [ ] FED (Federal Excise Duty) — goods + services
- [ ] Customs duty and landed cost
- [ ] WWF, WPPF, EOBI, Social Security
- [ ] Tax compliance calendar with alerts
- [ ] Penalty calculator

---

## Phase 4 — Extended Modules (Months 9–12)

**Goal**: Inventory, fixed assets, payroll, budgeting, cost centers. The system is feature-complete for most SMEs.

### Inventory Management
- [ ] Item master with costing methods (FIFO, weighted avg, standard)
- [ ] Multi-warehouse support
- [ ] Stock movements (receipt, issue, transfer, adjustment)
- [ ] Batch/lot tracking
- [ ] Serial number tracking
- [ ] Physical stock count
- [ ] Reorder alerts
- [ ] Stock reports (ledger, summary, aging, valuation)

### Fixed Assets
- [ ] Asset register with lifecycle tracking
- [ ] Depreciation methods (SLM, WDV, DDB, SYD, UoP, Pakistan Third Schedule)
- [ ] Acquisition, disposal, revaluation, impairment
- [ ] Auto depreciation posting (monthly)
- [ ] Asset reports

### Payroll
- [ ] Employee master
- [ ] Pakistan salary structure (basic + allowances)
- [ ] Deductions (income tax, PF, EOBI, SESSI)
- [ ] Payslip generation
- [ ] Bank-wise disbursement summary
- [ ] GL auto-posting
- [ ] Leave management
- [ ] Gratuity calculation

### Budgeting & Forecasting
- [ ] Budget creation (by account, department, cost center, project)
- [ ] Budget approval workflow
- [ ] Budget vs actual reports
- [ ] Variance analysis
- [ ] Cash flow forecasting

### Cost Centers & Projects
- [ ] Cost center and project masters
- [ ] Transaction tagging
- [ ] Profitability analysis
- [ ] Cost allocation rules
- [ ] Project-wise P&L

---

## Phase 5 — Advanced Reporting & Audit (Months 12–15)

**Goal**: Full IFRS reporting, audit readiness, annual report preparation, custom reports.

### Financial Reporting (IFRS)
- [ ] Balance Sheet (IAS 1) with comparative periods
- [ ] P&L and OCI (IAS 1)
- [ ] Cash Flow Statement — direct + indirect (IAS 7)
- [ ] Changes in Equity (IAS 1)
- [ ] Notes to Financial Statements (configurable templates)
- [ ] IFRS disclosure support (IFRS 9, 15, 16; IAS 24, 36, 37)

### Custom Report Builder
- [ ] Drag-and-drop report design
- [ ] Calculated fields and formulas
- [ ] Save as template
- [ ] Scheduled generation and email delivery
- [ ] Drill-down from summary to transaction

### Management Reports
- [ ] KPI dashboard
- [ ] Branch/cost center profitability
- [ ] Ratio analysis
- [ ] Working capital report
- [ ] Margin analysis

### Audit Readiness Module
- [ ] Audit support pack generation (downloadable ZIP)
- [ ] Audit workspace for external auditors
- [ ] Query management workflow (raise → assign → respond → review)
- [ ] Transaction sampling
- [ ] Sign-off workflow
- [ ] Management representation letter support

### Annual Report Workspace
- [ ] Financial statement assembly
- [ ] Schedule generation
- [ ] Disclosure auto-population
- [ ] Historical comparison data
- [ ] Export for annual report compilation

### Month-End / Year-End Close
- [ ] Close checklist with task assignment
- [ ] Dependent task management
- [ ] Status dashboard
- [ ] Year-end retained earnings transfer
- [ ] Close timeline tracking

---

## Phase 6 — SaaS Platform & Collaboration (Months 15–18)

**Goal**: Multi-company, SaaS administration, approval workflows, collaboration tools. The platform is ready for paying tenants.

### Multi-Company & Consolidation
- [ ] Multiple companies per tenant
- [ ] Separate books per company
- [ ] Inter-company transactions
- [ ] Consolidated financial statements (IFRS 10)
- [ ] Elimination entries

### SaaS Administration
- [ ] Platform admin dashboard (tenant list, revenue, usage)
- [ ] Subscription and billing engine
- [ ] Plan management (Starter / Growth / Professional / Enterprise)
- [ ] Usage tracking and overage billing
- [ ] Payment integration (Stripe, bank transfer, JazzCash)
- [ ] Dunning management
- [ ] Tenant lifecycle management (trial → active → suspended → cancelled)

### Approval Workflows (Advanced)
- [ ] Configurable multi-step approval chains
- [ ] Sequential and parallel approvals
- [ ] Delegation and auto-escalation
- [ ] Email-based approval
- [ ] Segregation of duties rules

### Document Management
- [ ] Attach documents to any transaction
- [ ] Document categories and version control
- [ ] Bulk upload
- [ ] Per-tenant storage quotas

### Collaboration Features
- [ ] Auditor / tax consultant external access
- [ ] Consultant handover packs
- [ ] Time-limited access for external users
- [ ] In-app messaging / comments on transactions

### Custom Domain Support
- [ ] Custom domain configuration UI
- [ ] DNS verification
- [ ] Auto-SSL provisioning
- [ ] Domain resolution at gateway

---

## Phase 7 — AI Layer (Months 18–22)

**Goal**: AI predictive intelligence, notice response system, and tenant-scoped AI chat.

### AI Infrastructure
- [ ] AI orchestration service (NestJS)
- [ ] LLM integration (external API — GPT-4 class)
- [ ] RAG pipeline over tenant-specific data
- [ ] Vector DB setup (Qdrant) with tenant partitioning
- [ ] AI usage metering and credit tracking
- [ ] AI audit logging (every query + response + model + confidence)

### AI Predictive Intelligence
- [ ] Cash flow prediction model
- [ ] Duplicate/suspicious transaction detection
- [ ] Tax mismatch detection
- [ ] Unusual expense flagging
- [ ] Reconciliation anomaly suggestions
- [ ] Fraud / control red flag scoring

### AI Notice Response & Correspondence
- [ ] Notice upload (PDF, image)
- [ ] OCR / Document AI extraction
- [ ] Notice classification (type, authority, urgency)
- [ ] Structured data extraction (deadlines, sections, amounts)
- [ ] Company record matching
- [ ] Gap identification
- [ ] Response letter drafting
- [ ] Strategy suggestions
- [ ] Checklist generation
- [ ] Internal memo / consultant handover notes

### AI Chat (Tenant-Scoped)
- [ ] Conversational Q&A over company data
- [ ] Per-tenant, per-thread chat memory
- [ ] Source citations in responses
- [ ] Confidence scoring
- [ ] Human review workflow for AI suggestions

### AI Feature Controls
- [ ] Per-tenant AI opt-in
- [ ] Monthly credit limits
- [ ] Model routing (simple → cheap model, complex → stronger model)
- [ ] AI feature flags (predictive, notice, chat — separate toggles)

---

## Phase 8 — Polish, Scale & Integrations (Months 22–26)

**Goal**: Performance, integrations, mobile, security hardening, and production readiness.

### Integrations
- [ ] Bank feeds (HBL, UBL, MCB, ABL, Meezan)
- [ ] Payment gateways (JazzCash, EasyPaisa, Stripe)
- [ ] E-commerce (Shopify, WooCommerce, Daraz)
- [ ] FBR API (ATL verification, e-filing data export)
- [ ] SBP exchange rate auto-fetch
- [ ] REST API for third-party integrations
- [ ] Webhook support
- [ ] Zapier/Make connectors

### Performance & Scale
- [ ] Query optimization for large tenants
- [ ] Report generation caching
- [ ] Database indexing audit
- [ ] Horizontal scaling testing
- [ ] Load testing (target: 300 tenants, 200K invoices)
- [ ] CDN for frontend assets

### Search & Productivity
- [ ] Global search across all modules
- [ ] Keyboard shortcuts
- [ ] Bulk actions (approve, post, export)
- [ ] Favorites / bookmarks
- [ ] Notification center

### Mobile & UX
- [ ] Mobile-responsive refinement
- [ ] PWA support
- [ ] Touch-optimized workflows for common tasks

### Security & Compliance
- [ ] Penetration testing
- [ ] Security audit
- [ ] Data encryption review (at rest + in transit)
- [ ] MFA enforcement options
- [ ] IP whitelisting (optional)
- [ ] Session management hardening
- [ ] GDPR/data protection compliance review

### Support & Documentation
- [ ] In-app help (contextual tooltips, guided tours)
- [ ] Knowledge base
- [ ] Video tutorials
- [ ] Support ticket system
- [ ] Release notes / changelog

### Vertical-Specific Modules (Select)
- [ ] Trading (import/export, LC management)
- [ ] Manufacturing (BOM, work orders)
- [ ] Services (project billing, retainer management)
- [ ] Construction (progress billing, retention)

### Beta & Launch
- [ ] Beta program with 10-20 real businesses
- [ ] Feedback collection and iteration
- [ ] Production Kubernetes deployment
- [ ] Monitoring and alerting setup
- [ ] Launch preparation

---

## Phase Summary

| Phase | Duration | Focus | Key Deliverable |
|-------|----------|-------|----------------|
| 1 | Months 1–3 | Foundation | Working GL with tenant isolation |
| 2 | Months 3–6 | Core Business | Full AR/AP/Sales/Purchase/Banking |
| 3 | Months 6–9 | Tax Engine | Complete Pakistan tax compliance |
| 4 | Months 9–12 | Extended Modules | Inventory, Assets, Payroll, Budgets |
| 5 | Months 12–15 | Reporting & Audit | IFRS statements, audit workspace, close module |
| 6 | Months 15–18 | SaaS & Collaboration | Multi-company, billing, approvals, external access |
| 7 | Months 18–22 | AI Layer | Predictive AI, notice response, tenant-scoped chat |
| 8 | Months 22–26 | Polish & Scale | Integrations, security, mobile, beta, launch |

**Total estimated timeline**: ~26 months to full platform with AI.

**MVP for first paying tenants**: End of Phase 3 (~9 months) — core accounting + tax engine is sufficient for Pakistan SMEs.
