# 01 — Architecture & Tech Stack

---

## Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | Next.js + TypeScript + Tailwind CSS + ShadCN UI | Server-side rendering for dashboards, type safety, modern component library |
| **Backend** | NestJS + TypeScript | Enterprise-grade modularity for 20+ modules, decorator-based DI, strong TypeScript support |
| **Database** | PostgreSQL | ACID compliance critical for financial data, row-level security for multi-tenancy, JSONB for flexible config |
| **Cache / Queues** | Redis + BullMQ | Session management, rate limiting, exchange rate caching; background jobs for report generation, OCR, AI tasks |
| **File Storage** | S3-compatible (MinIO self-hosted / AWS S3 cloud) | Documents, attachments, generated reports, uploaded notices |
| **Search** | PostgreSQL full-text search (initial) | Start with built-in capabilities; avoid premature Elasticsearch dependency |
| **Vector DB** | Qdrant (later, if AI retrieval grows) | Tenant-scoped vector search for AI RAG over company documents |
| **PDF Generation** | Puppeteer or @react-pdf | Invoices, reports, WHT certificates, payslips |
| **Auth** | JWT + Refresh Tokens + RBAC | Stateless auth with tenant-scoped token claims |
| **Deployment** | Docker + Docker Compose (dev), Kubernetes (production) | Container-based isolation, horizontal scaling |

### Why TypeScript End-to-End

- Type safety prevents silent financial calculation errors
- Shared types between frontend and backend (monorepo with shared packages)
- Single language reduces context switching for the team
- Python used **only** for ML/data science components (anomaly detection models, custom OCR pipelines)

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Client Layer                         │
│  Next.js Web App  ·  Mobile-Responsive  ·  PWA-ready    │
└──────────────────────────┬──────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                    API Gateway (NestJS)                   │
│  Auth · Tenant Resolution · Rate Limiting · Routing      │
└──┬──────────┬──────────┬──────────┬──────────┬──────────┘
   │          │          │          │          │
   ▼          ▼          ▼          ▼          ▼
┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────────────┐
│ Core │ │ Biz  │ │ Tax  │ │Report│ │  AI Layer    │
│Modules│ │Modules│ │Engine│ │Engine│ │ (Orchestrator)│
└──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘ └──────┬───────┘
   │        │        │        │             │
   ▼        ▼        ▼        ▼             ▼
┌─────────────────────────────────────────────────────────┐
│                   Infrastructure                         │
│  PostgreSQL · Redis · S3 · BullMQ · Qdrant (future)     │
└─────────────────────────────────────────────────────────┘
```

---

## Core Modules Breakdown

### Core Accounting Modules
- General Ledger (GL)
- Chart of Accounts (CoA)
- Accounts Receivable (AR)
- Accounts Payable (AP)
- Banking & Cash Management

### Business Modules
- Sales Module (quotation → invoice → receipt)
- Purchase Module (requisition → PO → GRN → invoice)
- Inventory Management
- Fixed Assets
- Payroll
- Multi-Currency
- Budgeting & Forecasting
- Cost Center & Project Accounting

### Tax Engine (Pakistan-Specific)
- Income Tax (FBR)
- Withholding Tax (all sections: 149–236 series)
- Federal Sales Tax
- Provincial Sales Tax (SRB, PRA, KPRA, BRA, ICT)
- Federal Excise Duty
- Customs Duty
- Statutory Levies (WWF, WPPF, EOBI, Social Security)

### Platform Modules (SaaS Layer)
- Multi-Tenant Administration
- Onboarding & Migration
- Document Management
- Approval Workflows
- Reconciliation Engine
- Month-End / Year-End Close
- Auditor/Consultant Collaboration
- AI Predictive Intelligence
- AI Notice Response & Correspondence
- SaaS Billing & Subscription Management
- Support / Help Center

---

## Database Design Principles

1. **Tenant isolation via `tenant_id`** on every business table
2. **PostgreSQL Row-Level Security (RLS)** as the enforcement layer — queries physically cannot return another tenant's data
3. **Shared schema, shared database** model (most cost-effective at 300-tenant scale)
4. **Immutable audit trail** — no hard deletes, before/after values stored for every mutation
5. **Strict double-entry enforcement** — debits must equal credits at the database constraint level
6. **Fiscal period controls** — database-level prevention of posting to locked periods

---

## Queue / Background Job Architecture

BullMQ workers handle long-running or resource-intensive tasks:

| Job Type | Priority | Notes |
|----------|----------|-------|
| Report generation (PDF/Excel) | Normal | Tenant-scoped, cached results |
| Sales tax return preparation | Normal | Monthly batch per tenant |
| AI inference requests | Low | Rate-limited per tenant plan |
| OCR document processing | Low | Only when user uploads a notice/scan |
| Bank statement import & matching | Normal | On-demand per reconciliation |
| Scheduled report delivery (email) | Normal | Cron-triggered |
| Depreciation posting | Normal | Monthly batch |
| Exchange rate sync | High | Daily SBP rate fetch |

---

## Deployment Architecture

### Development
- Docker Compose with PostgreSQL, Redis, MinIO, app containers
- Hot reload for both frontend and backend
- Seed data for Pakistan tax configuration

### Production
- Kubernetes cluster
- Horizontal pod autoscaling for API and worker nodes
- Managed PostgreSQL (or self-managed with replication)
- Redis cluster for cache/session HA
- S3 for object storage
- CDN for static frontend assets
- SSL termination at ingress
- Separate worker deployments for queue processing
