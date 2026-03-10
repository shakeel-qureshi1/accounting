# 02 — Multi-Tenant SaaS Architecture

---

## Tenancy Model

**Approach**: Shared database, shared schema, tenant isolation via `tenant_id` column + PostgreSQL Row-Level Security (RLS).

**Why this model at 300-tenant scale**:
- Lowest operational cost (single database to manage)
- Simplest deployment and migration story
- RLS provides hard isolation at the database engine level
- Can migrate high-value tenants to dedicated schemas/databases later if needed

---

## Tenant Isolation — Every Layer

### Database Layer
- Every business table has a `tenant_id` column (NOT NULL, indexed)
- RLS policies enforce `WHERE tenant_id = current_setting('app.current_tenant')::uuid`
- Application sets tenant context on every connection from the resolved tenant
- Cross-tenant queries are physically impossible through normal application paths
- Superadmin/platform queries bypass RLS via separate connection role

### Application Layer
- Tenant resolved at API gateway from subdomain or custom domain lookup
- Tenant ID injected into request context (NestJS guard / middleware)
- Every service method receives tenant context — no raw queries without it
- Tenant-scoped dependency injection where applicable

### File Storage Layer
- S3 bucket prefix per tenant: `tenants/{tenant_id}/documents/...`
- Pre-signed URLs scoped to tenant prefix
- No shared file paths between tenants

### AI / Vector Search Layer
- Vector collections partitioned by `tenant_id`
- RAG retrieval queries always filtered to requesting tenant
- Chat memory stored per tenant + per conversation thread
- AI opt-in controlled at the tenant level

### Cache Layer
- Redis key namespace: `tenant:{tenant_id}:*`
- Session tokens carry tenant claims
- No shared cache keys between tenants

---

## Domain & Routing Strategy

### Default Access
Every tenant gets a subdomain automatically:
```
clientname.yourapp.com
```

### Premium Custom Domain (Optional Add-On)
Enterprise tenants can map their own domain:
```
app.clientdomain.com → CNAME to yourapp.com → tenant resolution via domain lookup table
```

### How It Works
1. Request arrives at load balancer
2. API gateway extracts hostname
3. Lookup in `tenant_domains` table (subdomain or custom domain)
4. Resolve `tenant_id`
5. Set tenant context for the request lifecycle

### Domain Table Schema
```
tenant_domains
├── id (uuid, PK)
├── tenant_id (uuid, FK → tenants)
├── domain_type ('subdomain' | 'custom')
├── domain_value (e.g., 'acme' or 'app.acmecorp.com')
├── ssl_status ('pending' | 'active' | 'failed')
├── is_primary (boolean)
├── verified_at (timestamp)
└── created_at / updated_at
```

### SSL for Custom Domains
- Auto-provisioned via Let's Encrypt / cert-manager in Kubernetes
- Verification via DNS CNAME record check
- Avoid direct IP-pointing as the main pattern (fragile, no SSL auto-provision)

---

## Tenant Lifecycle

### Onboarding Flow
1. **Sign Up** → create tenant record, assign subdomain
2. **Company Setup Wizard** → business name, NTN, STRN, fiscal year, base currency, industry
3. **CoA Selection** → choose template (Pakistan Standard, IFRS, industry-specific) or import custom
4. **User Invitations** → owner invites team members with roles
5. **Data Migration** (optional) → import opening balances, customer/vendor masters, historical data via Excel/CSV
6. **Configuration** → tax rates, number series, approval workflows, payment terms

### Tenant States
```
trial → active → suspended → cancelled → archived
                      ↑           ↑
                      └── payment_failed
                      └── admin_action
```

### Data Retention
- Active tenants: full access
- Suspended: read-only access, no new transactions
- Cancelled: 90-day grace period for data export
- Archived: data retained per legal requirements (7 years for financial records), access via support request

---

## Multi-Tenant Data Model — Core Tables

```
tenants
├── id (uuid, PK)
├── name
├── slug (unique, used for subdomain)
├── status ('trial' | 'active' | 'suspended' | 'cancelled' | 'archived')
├── plan_id (FK → plans)
├── subscription_status
├── trial_ends_at
├── settings (JSONB — fiscal year, currency, tax config, feature flags)
├── ai_enabled (boolean, default false)
├── created_at / updated_at

tenant_users
├── id (uuid, PK)
├── tenant_id (uuid, FK → tenants)
├── user_id (uuid, FK → users)
├── role_id (uuid, FK → roles)
├── status ('active' | 'invited' | 'disabled')
├── invited_by
├── joined_at

users (global — one user can belong to multiple tenants)
├── id (uuid, PK)
├── email (unique)
├── password_hash
├── name
├── mfa_enabled
├── last_login_at
├── created_at
```

---

## SaaS Administration Features

### Platform Admin Dashboard
- Tenant list with status, plan, user count, transaction volume
- Revenue dashboard (MRR, churn, growth)
- Usage metrics per tenant (invoices, API calls, AI credits, OCR pages)
- Tenant impersonation (for support, with audit trail)
- Feature flag management per tenant or globally
- Announcement / maintenance notice broadcast

### Tenant Self-Service Admin
- Company settings management
- User and role management
- Subscription and billing management
- Usage dashboard (invoice count, storage used, AI credits remaining)
- Data export / account closure request
- Custom domain configuration (premium)

### Billing & Subscription Engine
- Plan assignment and tier upgrades/downgrades
- Usage tracking (invoices processed, OCR pages, AI queries)
- Overage billing for exceeded limits
- Invoice generation for tenant subscriptions
- Payment integration (Stripe, JazzCash, bank transfer)
- Dunning management for failed payments

---

## Security Considerations

| Concern | Mitigation |
|---------|-----------|
| Cross-tenant data leak | RLS at DB level, tenant context in every query, integration tests verifying isolation |
| Tenant impersonation abuse | Audit-logged, time-limited, requires platform admin role |
| Noisy neighbor (performance) | Per-tenant rate limiting, query timeouts, separate worker queues for heavy tenants |
| Data breach scope | Each tenant's data is logically isolated; breach of app credentials affects only one tenant's session context |
| Regulatory (data residency) | Configurable per tenant if needed; default shared infrastructure for Pakistan-based clients |
