# Accounting SaaS Platform — Planning Documentation Index

> **Project**: Multi-Tenant SaaS Accounting, Tax, Audit-Support, Reporting & AI-Assisted Compliance Platform
>
> **Status**: Phase 1 built; see [09 — Forward Roadmap](./09-FORWARD-ROADMAP.md) for current state and next steps.
>
> **Last Updated**: 2026-03-09

---

## What This Platform Is

This is not a simple bookkeeping tool. It is a full-scale multi-tenant SaaS platform designed to:

- Help businesses manage accounting and tax (with deep Pakistan FBR/provincial compliance)
- Enable team collaboration with role-based access
- Give auditors and consultants complete working data
- Provide AI-assisted answers grounded in each client's private company records
- Support IFRS/IAS international standards

---

## Planning Documents

| # | Document | Description |
|---|----------|-------------|
| 01 | [Architecture & Tech Stack](./01-architecture-tech-stack.md) | System architecture, technology choices, infrastructure design |
| 02 | [Multi-Tenant SaaS Architecture](./02-multi-tenant-saas.md) | Tenant isolation, data partitioning, domain routing, SaaS billing/admin |
| 03 | [AI Layer](./03-ai-layer.md) | AI predictive intelligence, notice response, model selection, cost strategy |
| 04 | [Modules & Features](./04-modules-features.md) | All platform modules — core accounting through vertical-specific features |
| 05 | [Reporting & Audit Readiness](./05-reporting-audit-readiness.md) | Financial reports, management reports, tax reports, audit support, annual reporting |
| 06 | [Pricing Strategy](./06-pricing-strategy.md) | Plan tiers, pricing dimensions, add-on modules |
| 07 | [Domains, Roles & Permissions](./07-domains-roles-permissions.md) | Domain strategy, user roles, RBAC, permission model |
| 08 | [Development Phases](./08-development-phases.md) | Phased delivery roadmap from foundation to AI and polish |
| 09 | [Forward Roadmap](./09-FORWARD-ROADMAP.md) | **Current state, what’s built, and what’s next** (single source of truth) |

---

## Core Design Principles

1. **Rules + SQL + Retrieval first, AI second** — do not send all invoices to an LLM; use database logic for most operations and reserve AI for exceptions, summaries, and user queries
2. **One SaaS platform, many private client brains** — tenant isolation at every layer, no cross-client data mixing
3. **Advisory AI only** — AI is auditable, confidence-based, grounded in company data, and always subject to human review
4. **The system prepares, humans finalize** — for audit and annual reports, the platform assembles everything; humans review, audit, and sign off
5. **TypeScript-first** — end-to-end type safety critical for financial math; Python only for ML/data science components

---

## Reference

- [Original Blueprint](../accounting_software_blueprint_2a1cf8a6.plan.md) — the initial 21-module feature specification
