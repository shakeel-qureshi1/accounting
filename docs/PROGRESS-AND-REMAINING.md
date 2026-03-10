# Progress & Remaining — Accounting App

> **Purpose**: Track what has been implemented and what is left from the roadmap.  
> Update this document as features are completed or priorities change.  
> See [09-FORWARD-ROADMAP.md](./09-FORWARD-ROADMAP.md) for phase definitions and [08-development-phases.md](./08-development-phases.md) for full phase breakdown.

---

## What We Have Done So Far

### Foundation (Phase 1 — Complete)

| Item | Status | Notes |
|------|--------|--------|
| **Auth & tenancy** | ✅ | Register, login, refresh, logout; tenant resolution; path-based app at `example.ymtads.com/accounting/` |
| **RBAC** | ✅ | Owner / Admin / Accountant; permissions; JWT; guards |
| **Company setup** | ✅ | Wizard: company → fiscal year → CoA template (Pakistan / IFRS / Trading / Blank) |
| **Chart of Accounts** | ✅ | CRUD, tree, templates, opening balance on accounts |
| **Fiscal** | ✅ | Fiscal years, periods, lock/unlock |
| **General Ledger** | ✅ | Journal entries (draft/post/void), double-entry, lines by account |
| **Reports** | ✅ | Trial Balance, General Ledger, Day Book, Balance Sheet, P&L (API + UI) |
| **Report export** | ✅ | PDF and Excel for Trial Balance, GL, Day Book, Balance Sheet, P&L |
| **Opening balance import** | ✅ | CSV paste on CoA page; code + opening balance (debit/credit); API `POST /accounts/opening-balances` |
| **Audit** | ✅ | Audit log table + interceptor (create/update/delete with old/new values) |

### Phase 2 — Core Business (Partial)

| Module | Item | Status | Notes |
|--------|------|--------|--------|
| **Masters** | Customer master | ✅ | Schema, API CRUD, UI list/add/edit/delete, search; NTN, STRN, isFiler, creditTermsDays |
| **Masters** | Vendor master | ✅ | Schema, API CRUD, UI list/add/edit/delete, search; NTN, STRN, bank details, whtSection |
| **AR** | Sales invoices | ✅ | Schema, API (list/create/update/post/void), UI with lines; draft/posted/void |
| **AR** | Receipts | ✅ | Schema, API (list/create), UI; allocations to sales invoices |
| **AR** | GL posting for AR | ✅ | Post invoice → Dr Receivable Cr Revenue; receipt → Dr Cash Cr Receivable |
| **AR** | Aging report | ✅ | `GET /ar/aging`; buckets Current, 1–30, 31–60, 61–90, 90+ days |
| **AR** | Customer statement | ✅ | `GET /ar/customers/:id/statement`; date range; running balance |
| **AR** | PDC (post-dated cheques) | ✅ | Receipts: optional cheque_number, cheque_date; list filter postDated=true; UI PDC badge when chequeDate > today, “Post-dated only” filter |
| **AP** | Purchase invoices | ✅ | Schema, API (list/create/update/post/void), UI with lines |
| **AP** | Payments | ✅ | Schema, API (list/create), UI; allocations to purchase invoices |
| **AP** | GL posting for AP | ✅ | Post invoice → Dr Expense Cr Payable; payment → Dr Payable Cr Cash |
| **AP** | Aging report | ✅ | `GET /ap/aging`; same bucket structure as AR |
| **AP** | Vendor statement | ✅ | `GET /ap/vendors/:id/statement`; date range; running balance |
| **AP** | Maker-checker (purchase invoices) | ✅ | `approved_by` / `approved_at` on purchase_invoices; `POST /ap/purchase-invoices/:id/approve`; permission `ap:approve`; optional company setting `apRequiresApproval` to require approval before post; UI Approve button and Approved badge |
| **AP** | Maker-checker (payments) | ✅ | `approved_by` / `approved_at` / `posted_at` on payments; `POST /ap/payments/:id/approve`, `POST /ap/payments/:id/post`; company setting `apPaymentsRequireApproval`; when enabled, create payment without JE then Approve → Post; UI Approve/Post buttons and Approved/Posted badges |
| **AP** | PDC (post-dated cheques) | ✅ | Payments: optional cheque_number, cheque_date; list filter postDated=true; UI PDC badge when chequeDate > today, “Post-dated only” filter |
| **AP** | Cheque lifecycle | ✅ | payments.cheque_status (issued/presented/cleared/bounced), cheque_cleared_at; `PATCH /ap/payments/:id/cheque-status`; UI status badge and “Mark presented” / “Mark cleared” / “Mark bounced” for cheque payments |
| **Banking** | Bank accounts | ✅ | Schema, API CRUD, UI; link to GL account |
| **Banking** | Bank register | ✅ | `GET /bank-accounts/:id/register`; posted JE lines for that bank’s GL; running balance |
| **Banking** | Bank reconciliation | ✅ | Manual: statement date + statement balance; ledger balance computed; draft/complete; list on register page |
| **Banking** | Bank reconciliation import | ✅ | Schema `bank_statement_lines`; `POST /bank-accounts/:id/reconciliations/:recId/statement-lines` (body: lines array); `GET` reconciliation returns `statementLines`; UI “Import lines” on register page for draft reconciliations — paste CSV (date, description, amount, reference) |
| **Banking** | Reconciliation line matching | ✅ | `bank_statement_lines.matched_journal_line_id`; `PATCH .../statement-lines/:lineId` (body: matchedJournalLineId); `GET` reconciliation returns `ledgerLinesForRecon`; `GET .../reconciliations/:recId/ledger-lines`; UI “Match lines” modal with dropdown to link statement lines to ledger lines |
| **Banking** | Fund transfers | ✅ | `POST /bank-accounts/transfers`; between two bank accounts; creates posted JE |
| **Banking / Cash** | Cash book | ✅ | `GET /reports/cash-book`; register for default cash account (company settings); Reports → Cash Book |
| **Banking / Cash** | Petty cash (imprest) | ✅ | Schema `petty_cash_accounts`; API CRUD + `GET /petty-cash-accounts/:id/register`; UI list/add/edit/delete, Register; imprest amount; post JEs to GL for transactions |
| **Banking / Cash** | Petty cash replenishment | ✅ | `POST /petty-cash-accounts/:id/replenish` (body: amount, fromBankAccountId, reference?); creates posted JE Dr petty cash GL Cr bank GL; UI Replenish button and modal on list and register pages |
| **Banking / Cash** | Petty cash vouchers | ✅ | “New voucher” on register page: date, description, lines (petty cash GL + other accounts); creates and posts manual JE; no new schema |
| **Company** | Default GL accounts | ✅ | Settings → Company: default account codes (receivable, revenue, cash, payable, expense) for AR/AP |
| **Company** | AP require approval (maker-checker) | ✅ | Settings → Company: checkbox “Require approval for purchase invoices”; when enabled, post is blocked until invoice is approved |
| **Company** | AP payments require approval | ✅ | Settings → Company: checkbox “Require approval for AP payments”; when enabled, payment is created without JE, then Approve → Post |
| **Company** | Realized gain/loss account | ✅ | Settings → Company: optional GL account for realized FX gain/loss; used when posting FC receipts/payments |
| **Multi-currency** | Currency master | ✅ | Seed: PKR, USD, EUR, GBP, AED, SAR |
| **Multi-currency** | Exchange rates | ✅ | Schema (tenant, company, from/to, rate, effectiveDate); API CRUD; Settings → Exchange Rates |
| **Multi-currency** | Bulk / SBP rate import | ✅ | `POST /currencies/rates/bulk` (body: rates[]); Settings → Exchange Rates “Import rates” modal with CSV paste (date, from_currency, to_currency, rate) |
| **Multi-currency** | SBP fetch | ✅ | `POST /currencies/rates/fetch-sbp` (optional url); uses SBP_RATES_URL or request url; fetches CSV, bulk-inserts rates; Settings “Fetch from SBP” button |
| **Multi-currency** | FC transactions & realized G/L | ✅ | Invoices: exchangeRate (default 1); receipts/payments: settlementExchangeRate; company setting realizedGainLossAccountId; posting posts realized gain/loss JE line when FC settlement rate differs from invoice rate |
| **Dashboard** | Summary cards | ✅ | Sales invoices count, receipts count, purchase invoices count, payments count |
| **Dashboard** | Post-dated cheques | ✅ | Card “Post-dated cheques: X receipts, Y payments” with links to AR (receipts, postDated) and AP (payments, postDated); AR/AP pages read tab and postDated from URL |

### Technical / Repo

- **API**: NestJS; modules: auth, tenant, user, company, fiscal, coa, ledger, report, customer, vendor, ar, ap, banking, petty-cash, currency, audit.
- **DB**: PostgreSQL + Drizzle; RLS on tenant-scoped tables; migrations in `packages/db/drizzle/` (through 0013_fc_exchange_rates); seed for permissions (incl. audit:read), currencies, RLS. Tables: sales_invoices/purchase_invoices (exchange_rate), receipts/payments (settlement_exchange_rate), others as before.
- **Web**: Next.js; dashboard, accounts, customers, vendors, ar, ap, banking, banking/register/[id], petty-cash, petty-cash/register/[id], reports/*, settings (company, fiscal-periods, exchange-rates, users, audit-log).
- **Shared**: Zod schemas and types in `packages/shared` for all entities above.

---

## What Is Left

### Phase 2 — Remaining

**Phase 2 is complete.** All items (masters, AR, AP, banking, petty cash, company settings, multi-currency, dashboard, audit log UI) are implemented. No Phase 2 work remains.

### Phase 3 — Pakistan Tax

| Area | Notes |
|------|--------|
| **WHT** | Rate engine (filer/non-filer), sections 149–236, thresholds, ATL, certificates, challan, CPR |
| **Federal Sales Tax** | Output/input, supply categories, monthly return (Annexes), FBR export, e-invoicing readiness |
| **Provincial** | SRB, PRA, KPRA, BRA, ICT — rates, returns |
| **Income Tax** | Computation, slabs, minimum tax, ACT, super tax, advance tax, annual return prep |
| **Other** | FED, customs, WWF/WPPF/EOBI/SESSI, compliance calendar, penalty calculator |

### Phase 4 — Extended Modules

- **Inventory**: Item master, costing, multi-warehouse, movements, batch/serial, stock count, reorder.
- **Fixed Assets**: Register, depreciation (SLM, WDV, Pakistan Third Schedule), acquisition/disposal.
- **Payroll**: Employee master, Pakistan salary structure, deductions, payslips, GL posting, leave, gratuity.
- **Budgeting**: Budget by account/department/cost center, approval, budget vs actual, variance.
- **Cost Centers & Projects**: Masters, tagging, profitability, allocation, project P&L.

### Phase 5 — Reporting & Audit

- **Audit log UI** ✅ — `GET /audit-logs` (tenant-scoped, limit/offset, tableName filter); Settings → Audit log page (date, user, entity, action, old/new); permission `audit:read`.
- IFRS reporting, custom report builder, management reports (KPI, profitability, ratios), audit pack, month/year-end close.

### Phase 6 — SaaS & Collaboration

- Multi-company, SaaS admin (tenants, billing, plans), approval workflows, document management, collaboration, custom domain.

### Phase 7 — AI Layer

- AI infra, predictive (cash flow, duplicate detection, reconciliation suggestions), notice response, tenant-scoped chat, controls.

### Phase 8 — Polish & Integrations

- Bank feeds, JazzCash/Stripe, FBR API, SBP rates, REST/webhooks, performance, global search, mobile/PWA, MFA, support docs, vertical modules.

---

## Review & test (latest)

- **Review**: Seed RLS list matches all tenant-scoped tables (payments, receipts, bank_statement_lines, petty_cash_accounts, exchange_rates, etc.). API modules (auth, tenant, user, company, fiscal, coa, ledger, report, customer, vendor, ar, ap, banking, petty-cash, currency, audit) registered in `AppModule`. Web nav includes Audit Log under Settings; dashboard links to AR/AP with `tab` and `postDated` work via URL params.
- **Fixes applied**: Audit log “Load more” no longer duplicates items (effect now uses `prev.slice(0, page * LIMIT)` when merging pages). `.env.example` updated with optional `SBP_RATES_URL`.
- **Build**: `pnpm build` succeeds (shared, db, api, web). No project-level test suite; verification is build + manual/smoke.
- **Deploy**: Migrations and seed require `DATABASE_URL` in the environment; run `pnpm db:migrate` then `pnpm db:seed` on the target environment.

---

## Deploy / Environment Notes

### Deployment checklist (all updates to date)

1. **Environment**
   - Set `DATABASE_URL` (PostgreSQL connection string) for the DB package and API (e.g. in `.env` at repo root or in `packages/db`).
   - Optional: Set `SBP_RATES_URL` or `SBP_RATES_CSV_URL` for “Fetch from SBP” on Settings → Exchange Rates.

2. **Install and build**
   - From repo root: `pnpm install` then `pnpm build`. Build has been verified (shared, db, api, web).

3. **Database**
   - **Migrations**: Run `pnpm db:migrate` from repo root (requires `DATABASE_URL`). Migrations applied in order:  
     `0005_petty_cash_accounts` → `0006_purchase_invoice_approval` → `0007_bank_statement_lines` → `0008_ap_payment_approval` → `0009_statement_line_matched_ledger` → `0010_receipts_cheque_fields` → `0011_payments_cheque_fields` → `0012_payments_cheque_status` → `0013_fc_exchange_rates`.
   - **Seed**: Run `pnpm db:seed` to seed permissions (including `audit:read`, `ap:approve`, etc.), currencies, and RLS on tenant-scoped tables.

4. **Roles**
   - New permissions (e.g. `audit:read`, `ap:approve`, banking, petty_cash, currency) must be assigned to roles (e.g. Owner/Admin) for existing tenants; new tenants get them if registration grants “all” permissions.

5. **Run**
   - Start API and web (e.g. `pnpm dev` or your production process). Web build output is under `apps/web/.next`.

6. **Optional**
   - Copy `.env.example` to `.env` and set `DATABASE_URL`, JWT secrets, and optionally `SBP_RATES_URL` for “Fetch from SBP”.

### Migrations summary (0005–0013)

| Migration | Purpose |
|-----------|---------|
| 0005 | `petty_cash_accounts` table |
| 0006 | `purchase_invoices`: `approved_by`, `approved_at` |
| 0007 | `bank_statement_lines` table |
| 0008 | `payments`: `approved_by`, `approved_at`, `posted_at` |
| 0009 | `bank_statement_lines`: `matched_journal_line_id` |
| 0010 | `receipts`: `cheque_number`, `cheque_date` |
| 0011 | `payments`: `cheque_number`, `cheque_date` |
| 0012 | `payments`: `cheque_status`, `cheque_cleared_at` |
| 0013 | Invoices: `exchange_rate`; receipts/payments: `settlement_exchange_rate` |

---

## Reference

- [09-FORWARD-ROADMAP.md](./09-FORWARD-ROADMAP.md) — Current state and phase overview  
- [08-development-phases.md](./08-development-phases.md) — Full 8-phase roadmap  
- [04-modules-features.md](./04-modules-features.md) — Module and feature details  
