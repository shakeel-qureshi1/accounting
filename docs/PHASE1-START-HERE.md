# Phase 1 — Start Here (Handoff Document)

> **Purpose**: This document is the single starting point for the next chat session. It tells the AI exactly what has been decided, what exists, and what to build — step by step.
>
> **Instruction to AI**: Read this document fully, then execute each section in order. Do not re-plan or ask questions — everything has been decided.

---

## Current Status

**Phase 1 foundation has been built.** For up-to-date **current state** and **what to build next** (Phase 1 remaining, Phase 2–8), use:

- **[09 — Forward Roadmap](./09-FORWARD-ROADMAP.md)** — single source of truth for “what exists” and “what’s next” from the docs.

### What exists already (summary)

- **Planning docs** at `/var/www/html/example.ymtads.com/accounting/docs/` — `00-index.md` through `09-FORWARD-ROADMAP.md`
- **Live app** at `http://example.ymtads.com/accounting/` — Next.js frontend, NestJS API, path-based routing
- **Monorepo** — Turborepo with `apps/api`, `apps/web`, `packages/shared`, `packages/db`, `packages/ui`
- **Infrastructure** — Git, pnpm, Docker, PostgreSQL 16, Redis 7, nginx config for `/accounting` and `/accounting/api/`
- **Auth & tenancy** — Register, login, refresh, logout; JWT; tenant resolution (header/subdomain); RLS on tenant tables
- **RBAC** — Owner, Admin, Accountant; 29 permissions; Super Admin user (`superadmin@ymtads.com`)
- **Company & CoA** — Setup wizard, fiscal years/periods, Chart of Accounts (CRUD, tree, templates, import)
- **General Ledger** — Journal entries (draft/post/void), double-entry, report APIs (Trial Balance, GL, Day Book, Balance Sheet, P&L)
- **Audit** — Audit log table and interceptor

### What to do next

See **[09 — Forward Roadmap](./09-FORWARD-ROADMAP.md)**: Phase 1 remaining (report PDF/Excel export, opening balance import, customer/vendor import, optional S3/CI-CD), then Phase 2 (AR/AP, Sales, Purchase, Banking).

### Server info

- **OS**: Amazon Linux 2023
- **CPU**: 4 cores
- **RAM**: 7.6 GB
- **Disk**: 467 GB free on /
- **Node.js**: v18.20.6
- **npm**: 10.8.2
- **nginx**: 1.26.3 (installed)
- **Users**: root, ec2-user, shakeel, vinay
- **Web root**: `/var/www/html/example.ymtads.com/`

---

## Step 1: Server Setup (run as root)

Install all required system dependencies:

```bash
# Git
dnf install -y git

# pnpm (global via npm)
npm install -g pnpm@latest

# Docker
dnf install -y docker
systemctl enable docker
systemctl start docker

# Docker Compose plugin
mkdir -p /usr/local/lib/docker/cli-plugins
curl -SL https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64 -o /usr/local/lib/docker/cli-plugins/docker-compose
chmod +x /usr/local/lib/docker/cli-plugins/docker-compose

# Add shakeel user to docker group so they can run docker without sudo later
usermod -aG docker shakeel

# Verify
git --version
pnpm --version
docker --version
docker compose version
```

Then create Docker Compose for PostgreSQL and Redis:

**File**: `/var/www/html/example.ymtads.com/accounting/docker/docker-compose.yml`

```yaml
version: "3.9"

services:
  postgres:
    image: postgres:16-alpine
    container_name: accounting_postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: accounting
      POSTGRES_PASSWORD: accounting_dev_2026
      POSTGRES_DB: accounting_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U accounting"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: accounting_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
  redis_data:
```

Start the services:

```bash
cd /var/www/html/example.ymtads.com/accounting/docker
docker compose up -d
docker compose ps
```

---

## Step 2: Scaffold Turborepo Monorepo

**Working directory**: `/var/www/html/example.ymtads.com/accounting/`

### Project structure to create

```
accounting/
├── apps/
│   ├── web/                    # Next.js 14 frontend (App Router)
│   └── api/                    # NestJS backend
├── packages/
│   ├── shared/                 # Shared TS types, enums, constants, Zod validators
│   ├── ui/                     # Shared ShadCN-based UI components
│   └── db/                     # Drizzle schema, migrations, seeds
├── docker/
│   └── docker-compose.yml      # PostgreSQL + Redis
├── docs/                       # Planning docs (already exists)
├── turbo.json
├── pnpm-workspace.yaml
├── package.json
├── .env.example
├── .env
├── .gitignore
└── tsconfig.base.json
```

### Key technology decisions (already finalized)

| Component | Choice | Why |
|-----------|--------|-----|
| Frontend | Next.js 14 + TypeScript + Tailwind CSS + ShadCN UI | App Router, server components, modern UI |
| Backend | NestJS + TypeScript | Modular, decorator-based, enterprise-grade |
| Database | PostgreSQL 16 | ACID, RLS for multi-tenancy |
| ORM | Drizzle ORM | Best TypeScript inference, SQL-like, RLS-friendly |
| Cache | Redis 7 | Sessions, rate limiting, caching |
| Auth | JWT access tokens (15min) + refresh tokens (7d) | Stateless, tenant-scoped claims |
| Validation | Zod (shared between front and back) | Type-safe, shared schemas |
| Monorepo | Turborepo + pnpm workspaces | Caching, parallel builds, shared packages |
| UI | ShadCN UI + Tailwind CSS | Composable, accessible, professional |

---

## Step 3: Database Schema (Phase 1 tables)

Use Drizzle ORM schema-as-code in `packages/db/`.

### Tables to create

**Auth & Tenancy:**
- `tenants` — id, name, slug (unique, for subdomain), status (trial/active/suspended/cancelled), settings (JSONB), created_at, updated_at
- `users` — id, email (unique), password_hash, name, mfa_enabled, created_at, updated_at
- `tenant_users` — id, tenant_id, user_id, role_id, status (active/invited/disabled), invited_by, joined_at
- `refresh_tokens` — id, user_id, tenant_id, token_hash, expires_at, created_at

**RBAC:**
- `roles` — id, tenant_id, name, description, is_system (boolean), created_at
- `permissions` — id, module, action, description
- `role_permissions` — id, role_id, permission_id

**Company:**
- `companies` — id, tenant_id, name, legal_name, ntn, strn, cnic, address, city, country, phone, email, logo_url, base_currency, industry, settings (JSONB), created_at, updated_at
- `fiscal_years` — id, tenant_id, company_id, name, start_date, end_date, status (open/closed), created_at
- `fiscal_periods` — id, tenant_id, fiscal_year_id, name, period_number (1-13), start_date, end_date, status (open/locked/closed), created_at

**Chart of Accounts:**
- `accounts` — id, tenant_id, company_id, parent_id (self-ref), code, name, account_type (enum: asset/liability/equity/revenue/expense/cogs), account_sub_type, level (1-8), is_group (boolean), is_active, opening_balance (numeric 20,4), opening_balance_type (debit/credit), description, created_at, updated_at

**General Ledger:**
- `journal_entries` — id, tenant_id, company_id, fiscal_period_id, entry_number, entry_type (enum: manual/adjusting/closing/recurring), entry_date, description, reference, status (draft/posted/void), total_debit (numeric 20,4), total_credit (numeric 20,4), created_by, approved_by, posted_at, created_at, updated_at
- `journal_entry_lines` — id, tenant_id, journal_entry_id, account_id, debit (numeric 20,4), credit (numeric 20,4), description, created_at

**Audit:**
- `audit_logs` — id, tenant_id, user_id, table_name, record_id, action (create/update/delete), old_values (JSONB), new_values (JSONB), ip_address, created_at

### RLS Policy (apply to every table with tenant_id)

```sql
ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON table_name
  USING (tenant_id = current_setting('app.current_tenant')::uuid);

CREATE POLICY tenant_isolation_insert ON table_name
  FOR INSERT WITH CHECK (tenant_id = current_setting('app.current_tenant')::uuid);
```

### Seed data

**Predefined roles** (created per tenant):
- Owner — all permissions
- Admin — all except billing
- Accountant — GL, CoA, reports, journal entries

**Predefined permissions** (system-wide):
- `tenant:manage`, `tenant:view`
- `user:create`, `user:read`, `user:update`, `user:delete`, `user:invite`
- `company:create`, `company:read`, `company:update`
- `coa:create`, `coa:read`, `coa:update`, `coa:delete`, `coa:import`
- `journal:create`, `journal:read`, `journal:update`, `journal:post`, `journal:void`
- `period:read`, `period:lock`, `period:unlock`
- `report:trial_balance`, `report:general_ledger`, `report:day_book`, `report:balance_sheet`, `report:pnl`, `report:export`

**Chart of Accounts templates** (3 templates, seeded on company creation based on user selection):
1. Pakistan Standard (SBP/SECP aligned) — ~80 accounts
2. IFRS General — ~60 accounts
3. Trading Company — ~50 accounts

---

## Step 4: Backend (NestJS API)

### Modules to build

```
apps/api/src/
├── app.module.ts
├── main.ts
├── config/                     # Environment config, validation
├── common/
│   ├── decorators/             # @CurrentUser, @CurrentTenant, @Permissions
│   ├── guards/                 # JwtAuthGuard, RbacGuard, TenantGuard
│   ├── interceptors/           # AuditLogInterceptor, TransformInterceptor
│   ├── filters/                # GlobalExceptionFilter
│   ├── middleware/              # TenantMiddleware (resolves tenant, sets RLS context)
│   └── pipes/                  # ZodValidationPipe
├── database/
│   └── database.module.ts      # Drizzle connection, tenant context per request
└── modules/
    ├── auth/
    │   ├── auth.module.ts
    │   ├── auth.controller.ts  # POST /auth/register, POST /auth/login, POST /auth/refresh, POST /auth/logout
    │   ├── auth.service.ts
    │   └── strategies/         # JWT strategy
    ├── tenant/
    │   ├── tenant.module.ts
    │   ├── tenant.controller.ts # GET /tenant/current, PUT /tenant/settings
    │   └── tenant.service.ts
    ├── user/
    │   ├── user.module.ts
    │   ├── user.controller.ts  # GET /users, POST /users/invite, PUT /users/:id/role, DELETE /users/:id
    │   └── user.service.ts
    ├── company/
    │   ├── company.module.ts
    │   ├── company.controller.ts # POST /company/setup, GET /company, PUT /company
    │   └── company.service.ts
    ├── fiscal/
    │   ├── fiscal.module.ts
    │   ├── fiscal.controller.ts # GET /fiscal-years, GET /fiscal-periods, PUT /fiscal-periods/:id/lock
    │   └── fiscal.service.ts
    ├── coa/
    │   ├── coa.module.ts
    │   ├── coa.controller.ts   # GET /accounts, POST /accounts, PUT /accounts/:id, POST /accounts/import, GET /accounts/tree, GET /accounts/templates
    │   └── coa.service.ts
    ├── ledger/
    │   ├── ledger.module.ts
    │   ├── ledger.controller.ts # GET /journal-entries, POST /journal-entries, PUT /journal-entries/:id, POST /journal-entries/:id/post, POST /journal-entries/:id/void
    │   └── ledger.service.ts
    └── report/
        ├── report.module.ts
        ├── report.controller.ts # GET /reports/trial-balance, GET /reports/general-ledger, GET /reports/day-book, GET /reports/balance-sheet, GET /reports/pnl
        └── report.service.ts
```

### Key API endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register user + create tenant |
| POST | `/auth/login` | Login, returns JWT + refresh token |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | Invalidate refresh token |
| GET | `/tenant/current` | Get current tenant info |
| GET | `/users` | List tenant users |
| POST | `/users/invite` | Invite user to tenant |
| POST | `/company/setup` | Create company with fiscal year + CoA template |
| GET | `/company` | Get company details |
| PUT | `/company` | Update company |
| GET | `/fiscal-years` | List fiscal years |
| GET | `/fiscal-periods` | List fiscal periods |
| PUT | `/fiscal-periods/:id/lock` | Lock/unlock period |
| GET | `/accounts` | List accounts (flat) |
| GET | `/accounts/tree` | Get accounts as tree |
| POST | `/accounts` | Create account |
| PUT | `/accounts/:id` | Update account |
| POST | `/accounts/import` | Import accounts from CSV |
| GET | `/accounts/templates` | List available CoA templates |
| GET | `/journal-entries` | List journal entries (with filters) |
| POST | `/journal-entries` | Create journal entry |
| PUT | `/journal-entries/:id` | Update draft journal entry |
| POST | `/journal-entries/:id/post` | Post a draft entry |
| POST | `/journal-entries/:id/void` | Void a posted entry |
| GET | `/reports/trial-balance` | Trial balance report |
| GET | `/reports/general-ledger` | GL detail report |
| GET | `/reports/day-book` | Day book / journal register |
| GET | `/reports/balance-sheet` | Balance sheet |
| GET | `/reports/pnl` | Profit & loss |

### Tenant resolution middleware logic

1. Extract hostname from request
2. Parse subdomain (e.g., `acme` from `acme.accounting.ymtads.com`)
3. Look up tenant by slug
4. Set `app.current_tenant` session variable on the DB connection
5. Attach tenant to request object
6. If no tenant found → 404

### JWT token claims

```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "tenantId": "tenant-uuid",
  "role": "owner",
  "permissions": ["journal:create", "journal:post", "report:trial_balance", ...]
}
```

---

## Step 5: Frontend (Next.js)

### Page structure

```
apps/web/app/
├── (auth)/
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── forgot-password/page.tsx
├── (app)/                      # Protected layout with sidebar
│   ├── layout.tsx              # Dashboard shell (sidebar + topbar)
│   ├── dashboard/page.tsx      # Home dashboard
│   ├── accounts/
│   │   └── page.tsx            # Chart of Accounts tree view
│   ├── journal-entries/
│   │   ├── page.tsx            # List view with filters
│   │   └── new/page.tsx        # Create/edit journal entry
│   ├── reports/
│   │   ├── trial-balance/page.tsx
│   │   ├── general-ledger/page.tsx
│   │   ├── day-book/page.tsx
│   │   ├── balance-sheet/page.tsx
│   │   └── pnl/page.tsx
│   └── settings/
│       ├── company/page.tsx
│       ├── fiscal-periods/page.tsx
│       └── users/page.tsx
├── onboarding/
│   └── page.tsx                # Company setup wizard (3 steps)
├── layout.tsx                  # Root layout
└── page.tsx                    # Redirect to dashboard or login
```

### UI Design

- **Sidebar**: Fixed left sidebar with logo, navigation links (Dashboard, Chart of Accounts, Journal Entries, Reports dropdown, Settings dropdown)
- **Top bar**: Company name, user avatar/menu, notifications bell
- **Color scheme**: Professional blue/slate (light mode default, dark mode support)
- **Components**: ShadCN UI (Button, Input, Table, Dialog, Select, Combobox, Toast, Tabs, Card, DropdownMenu, Sheet, Command)
- **Data tables**: Tanstack Table for journal entries and account lists
- **Forms**: React Hook Form + Zod validation (same Zod schemas from shared package)
- **State**: Tanstack Query for server state management
- **Charts**: Recharts for dashboard (basic bar/line charts for Phase 1)

### Onboarding wizard (3 steps)

1. **Company Info** — business name, legal name, NTN, industry, base currency
2. **Fiscal Year** — start month (July for Pakistan default, January for IFRS), auto-generates periods
3. **Chart of Accounts** — select template (Pakistan Standard / IFRS / Trading) or "start blank"

---

## Step 6: nginx Configuration

Configure nginx to serve the app:

```nginx
server {
    listen 80;
    server_name accounting.ymtads.com;

    # Next.js frontend
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }

    # NestJS API
    location /api/ {
        proxy_pass http://127.0.0.1:4000/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## Environment Variables

**File**: `.env`

```
# Database
DATABASE_URL=postgresql://accounting:accounting_dev_2026@localhost:5432/accounting_db

# Redis
REDIS_URL=redis://localhost:6379

# Auth
JWT_SECRET=generate-a-64-char-random-string-here
JWT_REFRESH_SECRET=generate-another-64-char-random-string-here
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# App
APP_URL=http://accounting.ymtads.com
API_PORT=4000
WEB_PORT=3000
NODE_ENV=development

# Passwords (bcrypt rounds)
BCRYPT_ROUNDS=12
```

---

## Execution Order

When the next chat starts, tell the AI:

> "Read `/var/www/html/example.ymtads.com/accounting/docs/PHASE1-START-HERE.md` and execute it step by step. We are running as root. Start from Step 1."

The AI should:

1. **Step 1**: Install git, pnpm, Docker. Create docker-compose.yml. Start PostgreSQL + Redis.
2. **Step 2**: Scaffold Turborepo monorepo. Initialize all packages (web, api, shared, ui, db). Install dependencies.
3. **Step 3**: Write Drizzle schema for all Phase 1 tables. Run migrations. Seed permissions and CoA templates.
4. **Step 4**: Build all NestJS modules (auth, tenant, user, company, fiscal, coa, ledger, report). Wire up middleware, guards, interceptors.
5. **Step 5**: Build Next.js pages (auth, onboarding, dashboard, accounts, journal entries, reports, settings). Install ShadCN components.
6. **Step 6**: Configure nginx. Test the full flow end-to-end.

### Todo status to track

| ID | Task | Status |
|----|------|--------|
| server-setup | Install git, pnpm, Docker, run PostgreSQL + Redis | pending |
| scaffold-monorepo | Scaffold Turborepo monorepo with all packages | pending |
| database-schema | Create Drizzle schema, migrations, seeds, RLS | pending |
| auth-tenancy | Auth module + tenant resolution + JWT | pending |
| rbac | Roles, permissions, guards | pending |
| company-setup | Company wizard API + fiscal year generation | pending |
| chart-of-accounts | CoA CRUD, templates, import, tree view | pending |
| general-ledger | Journal entries with double-entry enforcement | pending |
| basic-reports | Trial Balance, GL, Day Book, BS, P&L with export | pending |
| frontend-ui | All Next.js pages and components | pending |
