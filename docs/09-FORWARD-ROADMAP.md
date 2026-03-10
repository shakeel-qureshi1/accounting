# 09 — Forward Roadmap (Current State & What’s Next)

> **Purpose**: Single source of truth for what exists today and what to build next, aligned with all planning docs (00–08, 04–05).
>
> **Use this doc** when you want to “move forward” or implement “everything discussed in the docs.”
>
> **Progress tracking**: See **[PROGRESS-AND-REMAINING.md](./PROGRESS-AND-REMAINING.md)** for a concise list of what has been done and what is left.

---

## Current State (As Built)

### Live Now

| Area | Status | Notes |
|------|--------|--------|
| **URL** | ✅ | `http://example.ymtads.com/accounting/` (path-based; see [02](./02-multi-tenant-saas.md), [07](./07-domains-roles-permissions.md)) |
| **API** | ✅ | NestJS at `/accounting/api/`; JWT + refresh; tenant via `X-Tenant-Slug` or subdomain |
| **Frontend** | ✅ | Next.js 14, basePath `/accounting`; login, register, onboarding, dashboard, CoA, journal entries, reports, settings |
| **Database** | ✅ | PostgreSQL 16 + RLS on tenant tables; Drizzle schema; migrations + seed |
| **Redis** | ✅ | Docker; available for sessions/cache (not yet wired in app) |
| **Auth & tenancy** | ✅ | Register (creates tenant + user + Owner role), login, refresh, logout; tenant resolution middleware |
| **RBAC** | ✅ | Owner / Admin / Accountant; 29 permissions; JWT claims; guards |
| **Super Admin** | ✅ | `superadmin@ymtads.com` / `SuperAdmin@2026`; tenant `system-admin`; all permissions |
| **Company setup** | ✅ | Wizard: company info → fiscal year (periods) → CoA template (Pakistan / IFRS / Trading / Blank) |
| **Chart of Accounts** | ✅ | CRUD, tree, templates, import (API); opening balance on accounts |
| **General Ledger** | ✅ | Journal entries (draft/post/void), double-entry enforcement, lines by account |
| **Fiscal** | ✅ | Fiscal years, periods, lock/unlock |
| **Reports** | ✅ | Trial Balance, General Ledger, Day Book, Balance Sheet, P&L (API + UI) |
| **Audit** | ✅ | Audit log table + interceptor (create/update/delete with old/new values) |
| **nginx** | ✅ | Proxies `/accounting` → Next.js, `/accounting/api/` → NestJS |

### Repo Layout

```
accounting/
├── apps/api/          # NestJS (auth, tenant, user, company, fiscal, coa, ledger, report)
├── apps/web/          # Next.js (auth, onboarding, dashboard, accounts, journal, reports, settings)
├── packages/shared/   # Types, enums, Zod schemas, constants
├── packages/db/       # Drizzle schema, migrations, seeds (permissions, CoA templates, super admin)
├── packages/ui/       # Shared UI utils (cn, etc.)
├── docker/            # PostgreSQL 16, Redis 7
└── docs/              # 00–09 (this file = 09)
```

---

## Phase 1 — Remaining (From [08](./08-development-phases.md))

These complete the “Foundation” phase as defined in the docs.

| Item | Doc ref | Priority |
|------|---------|----------|
| **Report export (PDF, Excel)** | [05](./05-reporting-audit-readiness.md) | High |
| **Opening balance import** (Excel/CSV) | 08 Phase 1, [04](./04-modules-features.md) | High |
| **Basic data import** (customers, vendors) | 08 Phase 1, 04 | Medium |
| **S3-compatible storage** (MinIO dev) | 08 Phase 1 | Medium |
| **CI/CD pipeline** | 08 Phase 1 | Medium |

---

## Phase 2 — Core Business ([08](./08-development-phases.md), [04](./04-modules-features.md))

Full AR/AP/Sales/Purchase/Banking so the system can be used for daily accounting.

| Module | Key capabilities (from docs) |
|--------|------------------------------|
| **Accounts Receivable** | Customer master (NTN, STRN, filer), sales invoices, credit/debit notes, receipts, advance receipts, aging (30/60/90/120+), statement of account, PDC |
| **Accounts Payable** | Vendor master (NTN, STRN, WHT), purchase invoices, payments, advance payments, aging, maker-checker approval, PDC |
| **Sales** | Quotation → Sales Order → Delivery Note → Invoice → Receipt; tax-inclusive/exclusive; discounts; price lists; recurring invoices; returns |
| **Purchase** | Requisition → PO → GRN → Invoice → Payment; 3-way match; partial receipts |
| **Banking & Cash** | Bank register, bank reconciliation (manual + import), cash book, petty cash (imprest), cheque lifecycle, fund transfers |
| **Multi-Currency** | Currency master, SBP rate feed, FC transactions, realized gain/loss, FC bank accounts |

---

## Phase 3 — Pakistan Tax Engine ([08](./08-development-phases.md), [04](./04-modules-features.md))

| Area | Key capabilities |
|------|-------------------|
| **WHT** | Rate engine (filer/non-filer), sections 149–236, thresholds, ATL, auto-deduction, monthly statement, CPR, certificates, challan |
| **Federal Sales Tax** | Output/input, supply categories, further tax, apportionment, monthly return (Annexes A–H), FBR export, e-invoicing readiness |
| **Provincial** | SRB, PRA, KPRA, BRA, ICT — rates, categories, returns |
| **Income Tax** | Computation (entity types), slabs, minimum tax, ACT, super tax, credits, advance tax (s.147), annual return prep |
| **Other** | FED, customs, WWF/WPPF/EOBI/SESSI, compliance calendar, penalty calculator |

---

## Phase 4 — Extended Modules ([08](./08-development-phases.md), [04](./04-modules-features.md))

| Module | Key capabilities |
|--------|-------------------|
| **Inventory** | Item master, costing (FIFO/avg/std), multi-warehouse, movements, batch/serial, stock count, reorder, reports |
| **Fixed Assets** | Register, depreciation (SLM, WDV, Pakistan Third Schedule), acquisition/disposal/revaluation, auto depreciation |
| **Payroll** | Employee master, Pakistan salary structure, deductions (tax, PF, EOBI, SESSI), payslips, GL posting, leave, gratuity |
| **Budgeting** | Budget by account/department/cost center, approval, budget vs actual, variance, cash flow forecast |
| **Cost Centers & Projects** | Masters, transaction tagging, profitability, allocation rules, project P&L |

---

## Phase 5 — Advanced Reporting & Audit ([08](./08-development-phases.md), [05](./05-reporting-audit-readiness.md))

| Area | Key capabilities |
|------|-------------------|
| **IFRS reporting** | Balance Sheet, P&L, OCI, Cash Flow (IAS 7), Changes in Equity, Notes, IFRS 9/15/16, IAS 24/36/37 |
| **Custom report builder** | Drag-and-drop, calculated fields, templates, schedule, drill-down |
| **Management reports** | KPI dashboard, branch/cost center profitability, ratios, working capital, margin |
| **Audit readiness** | Audit pack (ZIP), auditor workspace, query workflow, sampling, sign-off, representation letter |
| **Month/year-end close** | Close checklist, task assignment, dependent tasks, retained earnings, timeline |

---

## Phase 6 — SaaS Platform & Collaboration ([08](./08-development-phases.md), [04](./04-modules-features.md))

| Area | Key capabilities |
|------|-------------------|
| **Multi-company** | Multiple companies per tenant, inter-company, consolidation (IFRS 10), eliminations |
| **SaaS admin** | Tenant list, revenue, usage; subscription/billing; plans; Stripe/JazzCash; dunning; lifecycle |
| **Approval workflows** | Multi-step chains, sequential/parallel, delegation, email approval, segregation of duties |
| **Document management** | Attachments to transactions, categories, versioning, bulk upload, per-tenant quotas |
| **Collaboration** | Auditor/consultant access, handover packs, time-limited access, comments |
| **Custom domain** | Domain config UI, DNS verification, auto-SSL |

---

## Phase 7 — AI Layer ([03](./03-ai-layer.md), [08](./08-development-phases.md))

| Area | Key capabilities |
|------|-------------------|
| **AI infra** | Orchestration, LLM integration, RAG, vector DB (tenant-partitioned), usage metering, audit log |
| **Predictive** | Cash flow prediction, duplicate/suspicious detection, tax mismatch, reconciliation suggestions |
| **Notice response** | Notice upload, OCR, classification, data extraction, response drafting, checklist |
| **Tenant-scoped chat** | Q&A over company data, citations, confidence, human review |
| **Controls** | Per-tenant opt-in, credit limits, feature flags |

---

## Phase 8 — Polish, Scale & Integrations ([08](./08-development-phases.md))

Integrations (bank feeds, JazzCash/Stripe, FBR API, SBP rates, REST/webhooks), performance, global search, mobile/PWA, security/MFA, support docs, vertical modules (trading, manufacturing, services, construction), beta and launch.

---

## Design Principles (From [00](./00-index.md))

1. **Rules + SQL + retrieval first, AI second** — DB logic for most operations; AI for exceptions and queries.
2. **One SaaS, many private client brains** — Tenant isolation at every layer.
3. **Advisory AI only** — Auditable, confidence-based, human review.
4. **System prepares, humans finalize** — Platform assembles; humans review and sign off.
5. **TypeScript-first** — End-to-end type safety; Python only for ML where needed.

---

## Domain & Routing (Implemented vs Docs)

- **Docs** ([02](./02-multi-tenant-saas.md), [07](./07-domains-roles-permissions.md)) describe subdomain per tenant (`clientname.yourapp.com`) and optional custom domain.
- **Current implementation**: Path-based — `example.ymtads.com/accounting/` for app and API; tenant passed via header `X-Tenant-Slug` (and optionally subdomain when used). Custom domain and subdomain routing can be added later per 02/07.

---

## Suggested Next Steps (In Order)

1. **Phase 1 completion**
   - Add PDF and Excel export for Trial Balance, GL, Day Book, Balance Sheet, P&L (see [05](./05-reporting-audit-readiness.md)).
   - Add opening balance import (CSV/Excel) for accounts.
   - Add basic customer/vendor import (CSV/Excel).
   - Optional: MinIO (or S3) for document storage; CI/CD for build/deploy.

2. **Phase 2**
   - Customer and vendor masters (schema + API + UI).
   - Sales invoices and receipts (AR).
   - Purchase invoices and payments (AP).
   - Banking: bank accounts, reconciliation, cash book, petty cash (as in [04](./04-modules-features.md), [08](./08-development-phases.md)).

3. **Then**
   - Proceed through Phases 3–8 as in [08](./08-development-phases.md) and detailed in [04](./04-modules-features.md), [05](./05-reporting-audit-readiness.md), [03](./03-ai-layer.md).

---

## Reference

| Doc | Content |
|-----|---------|
| [00](./00-index.md) | Index and principles |
| [01](./01-architecture-tech-stack.md) | Architecture and tech stack |
| [02](./02-multi-tenant-saas.md) | Multi-tenant and RLS |
| [03](./03-ai-layer.md) | AI (Phase 7) |
| [04](./04-modules-features.md) | Modules and features |
| [05](./05-reporting-audit-readiness.md) | Reporting and audit |
| [06](./06-pricing-strategy.md) | Pricing |
| [07](./07-domains-roles-permissions.md) | Domains, roles, permissions |
| [08](./08-development-phases.md) | 8-phase roadmap |
| **09** | **This document — current state and forward roadmap** |
