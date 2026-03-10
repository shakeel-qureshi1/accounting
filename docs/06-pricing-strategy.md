# 06 — Pricing Strategy

---

## Pricing Model

**Base plan + included users + included invoice volume + add-on modules + optional AI/OCR usage**

Pricing should not rely on a single factor. Multiple dimensions ensure fair pricing for different business sizes and usage patterns.

---

## Pricing Dimensions

| Dimension | How It Works |
|-----------|-------------|
| **Plan Tier** | Base feature set and limits per tier |
| **Invoice Volume** | Included invoices per month; overage charged per invoice |
| **Users** | Included users per plan; additional users at per-user rate |
| **AI Credits** | Metered AI usage (queries, notice analysis, chat); included allowance per tier + purchasable top-ups |
| **OCR Pages** | Metered document processing; included allowance per tier + purchasable top-ups |
| **Add-On Modules** | Optional paid modules beyond base plan |
| **Storage** | Included document storage; overage charged per GB |

---

## Plan Tiers

### Starter
**Target**: Freelancers, sole proprietors, very small businesses

| Feature | Included |
|---------|----------|
| Users | Up to 3 |
| Invoices | Up to 500/month |
| Modules | Core accounting (GL, CoA, AR, AP, Banking, Sales, Purchase) |
| Tax | Basic WHT + Sales Tax |
| Reports | Standard financial reports |
| AI | Not included (purchasable add-on) |
| Storage | 5 GB |
| Support | Email, knowledge base |

### Growth
**Target**: SMEs with accounting teams

| Feature | Included |
|---------|----------|
| Users | Up to 10 |
| Invoices | Up to 2,000/month |
| Modules | All core + Inventory + Fixed Assets + Multi-Currency |
| Tax | Full Pakistan tax engine |
| Reports | Standard + management reports |
| AI | 100 AI credits/month included |
| OCR | 50 pages/month included |
| Storage | 25 GB |
| Support | Email + priority queue |
| Extras | Approval workflows, bank reconciliation import |

### Professional
**Target**: Mid-size businesses, multi-branch operations

| Feature | Included |
|---------|----------|
| Users | Up to 25 |
| Invoices | Up to 10,000/month |
| Modules | All Growth + Payroll + Budgeting + Cost Centers + Multi-Branch |
| Tax | Full tax engine + return preparation + compliance calendar |
| Reports | All reports + custom report builder |
| AI | 500 AI credits/month + notice analysis |
| OCR | 200 pages/month |
| Storage | 100 GB |
| Support | Email + chat + phone |
| Extras | Auditor access, month-end close module, audit workspace |

### Enterprise
**Target**: Large businesses, listed companies, multi-entity groups

| Feature | Included |
|---------|----------|
| Users | Unlimited |
| Invoices | Unlimited |
| Modules | Everything |
| Tax | Full engine + compliance dashboard + automated filing prep |
| Reports | All reports + annual report workspace + BI exports |
| AI | Unlimited AI credits |
| OCR | Unlimited pages |
| Storage | 500 GB (expandable) |
| Support | Dedicated account manager + SLA |
| Extras | Multi-company consolidation, API access, custom domain, white-label option |

---

## Paid Add-On Modules

Available for any plan tier (some require minimum tier):

| Add-On | Description | Minimum Tier |
|--------|-------------|-------------|
| **Tax Pack** | Full Pakistan tax engine (if not in base plan) | Starter |
| **Payroll** | Employee management, salary processing, tax deductions | Growth |
| **Inventory Plus** | BOM, manufacturing, batch/serial tracking, multi-warehouse | Growth |
| **AI Copilot** | AI chat, predictive intelligence, smart suggestions | Growth |
| **OCR / Document Automation** | Notice scanning, document extraction, auto-classification | Growth |
| **API & Integrations** | REST API access, webhooks, third-party connectors | Growth |
| **Multi-Branch / Multi-Entity** | Branch accounting, inter-company, consolidation | Professional |
| **Custom Domain / White Label** | client's own domain, branded UI | Professional |
| **Auditor Collaboration** | External auditor access, audit workspace, query management | Professional |
| **Advanced Reporting / BI** | Custom report builder, scheduled reports, BI export | Growth |
| **E-Commerce Integration** | Shopify, WooCommerce, Daraz connectors | Growth |
| **CRM-Lite** | Customer/vendor 360, communication log, collection follow-up | Growth |

---

## Overage Pricing

| Dimension | Overage Rate |
|-----------|-------------|
| Additional users | Per user / month |
| Invoice overage | Per 100 invoices |
| AI credits | Per credit pack (100 credits) |
| OCR pages | Per page pack (50 pages) |
| Storage | Per 10 GB / month |

Exact pricing to be determined based on cost analysis and market research.

---

## Billing Mechanics

- **Monthly or annual billing** (annual = discount, typically 15-20%)
- **Free trial** — 14 or 30 days on Growth plan (no credit card required for trial)
- **Upgrade/downgrade** — prorated mid-cycle
- **Usage tracking dashboard** — tenant admins see real-time usage vs limits
- **Overage alerts** — notifications at 80% and 100% of included limits
- **Payment methods** — credit card (Stripe), bank transfer, JazzCash/EasyPaisa for Pakistan market
- **Dunning** — automated payment retry + email sequence for failed payments
- **Grace period** — 7-day grace after failed payment before suspension

---

## Revenue Considerations

At 300 tenants (target initial scale):

| Metric | Conservative | Moderate | Optimistic |
|--------|-------------|----------|-----------|
| Avg revenue per tenant / month | $30 | $60 | $100 |
| Monthly recurring revenue (MRR) | $9,000 | $18,000 | $30,000 |
| Annual recurring revenue (ARR) | $108,000 | $216,000 | $360,000 |

Key growth levers:
- Upsell add-on modules to existing tenants
- AI/OCR usage growth as tenants adopt features
- User expansion within tenants
- Plan tier upgrades as businesses grow
