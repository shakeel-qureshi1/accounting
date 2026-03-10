# 07 — Domains, Roles & Permissions

---

## Domain Strategy

### Default: Subdomain per Tenant
Every tenant automatically gets:
```
clientname.yourapp.com
```
- Provisioned at signup
- SSL auto-configured (wildcard cert or Let's Encrypt)
- No additional cost

### Premium: Custom Domain
Enterprise/Professional tenants can optionally configure:
```
app.clientdomain.com
```
- Client adds a CNAME record pointing to your platform
- Platform verifies DNS ownership
- SSL auto-provisioned via Let's Encrypt / cert-manager
- Domain stored in `tenant_domains` table and resolved at API gateway

### Avoid: Direct IP Pointing
- Do not encourage clients to point domains directly to server IPs
- Fragile (IP changes break everything)
- No automatic SSL provisioning
- No load balancer flexibility

### Domain Resolution Flow
```
1. Request arrives → extract hostname
2. Check subdomain pattern (*.yourapp.com) → extract slug → lookup tenant
3. If not subdomain → check custom domain table → lookup tenant
4. If no match → 404 / redirect to marketing site
5. Set tenant context → proceed with request
```

---

## User Roles

Each tenant manages its own users and roles. A user belongs to one or more tenants (e.g., an accountant serving multiple clients).

### Predefined Roles

| Role | Description | Typical Access |
|------|-------------|---------------|
| **Owner** | Tenant creator, full control | Everything including billing, plan management, user management |
| **Admin** | Administrative control | Everything except billing/plan changes |
| **Accountant** | Core accounting operations | GL, AR, AP, banking, journal entries, reports |
| **Finance Manager** | Financial oversight | All accounting + budgets, forecasting, approvals, management reports |
| **AP Staff** | Accounts payable operations | Vendor management, purchase invoices, payments |
| **AR Staff** | Accounts receivable operations | Customer management, sales invoices, receipts |
| **Sales Staff** | Sales operations | Quotations, sales orders, delivery notes (no GL access) |
| **Purchase Staff** | Purchase operations | Requisitions, purchase orders (no GL access) |
| **Inventory Staff** | Warehouse operations | Stock movements, stock take, item management |
| **Payroll Manager** | Payroll operations | Employee records, salary processing, payslips |
| **Tax Manager** | Tax operations | Tax returns, compliance calendar, WHT management |
| **Auditor** (external) | Audit access | Read-only financial data, audit workspace, query raising |
| **Tax Consultant** (external) | Tax advisory access | Read-only tax data, notice workspace, correspondence |
| **Read-Only Executive** | Dashboard and report viewing | Dashboards, financial statements, management reports (no transactions) |
| **Custom Role** | User-defined | Any combination of permissions |

### External vs Internal Roles

| Type | Examples | Characteristics |
|------|----------|----------------|
| **Internal** | Owner, Admin, Accountant, AP/AR Staff | Full tenant membership, can create/edit transactions |
| **External** | Auditor, Tax Consultant | Scoped access, read-heavy, collaboration features, may have time-limited access |

---

## Permission Model

Permissions are controlled by three layers:

### Layer 1: Tenant Membership
- A user must be an active member of a tenant to access any data
- Membership is managed by tenant Owner/Admin
- A user can belong to multiple tenants (e.g., an accounting firm user)
- Switching between tenants via tenant selector in the UI

### Layer 2: Role Assignment
- Each user has one role per tenant
- Roles carry a set of permissions
- Predefined roles have default permission sets
- Custom roles allow any combination

### Layer 3: Granular Permissions

#### Module-Level Permissions
```
module:[module_name]:[action]

Examples:
  module:general_ledger:view
  module:general_ledger:create
  module:accounts_receivable:approve
  module:payroll:export
  module:tax_engine:file
```

#### Action Types per Module
| Action | Description |
|--------|-------------|
| `view` | Read/view records and reports |
| `create` | Create new records |
| `update` | Edit existing records |
| `delete` | Soft-delete records |
| `approve` | Approve pending items (maker-checker) |
| `post` | Post entries to GL |
| `print` | Print/download documents |
| `export` | Export data (Excel, CSV, PDF) |
| `configure` | Change module settings |

#### Data-Level Permissions (Optional)
For larger organizations with branches/departments:
```
data:branch:[branch_id]:view
data:department:[dept_id]:create
data:cost_center:[cc_id]:*
```

This allows restricting a user to only see/edit transactions for their branch or department.

---

## Permission Matrix (Default Roles)

| Permission | Owner | Admin | Accountant | Finance Mgr | AP Staff | AR Staff | Auditor | Read-Only |
|-----------|-------|-------|-----------|------------|---------|---------|---------|-----------|
| Company settings | Full | Full | — | View | — | — | — | — |
| User management | Full | Full | — | — | — | — | — | — |
| Billing/Plan | Full | — | — | — | — | — | — | — |
| GL - View | Yes | Yes | Yes | Yes | — | — | Yes | Yes |
| GL - Create/Post | Yes | Yes | Yes | Yes | — | — | — | — |
| GL - Approve | Yes | Yes | — | Yes | — | — | — | — |
| AR - Full | Yes | Yes | Yes | Yes | — | Yes | — | — |
| AP - Full | Yes | Yes | Yes | Yes | Yes | — | — | — |
| Banking | Yes | Yes | Yes | Yes | — | — | View | View |
| Tax Engine | Yes | Yes | Yes | Yes | — | — | View | View |
| Payroll | Yes | Yes | — | Yes | — | — | View | — |
| Reports | Yes | Yes | Yes | Yes | Limited | Limited | Yes | Yes |
| Audit Workspace | Yes | Yes | — | Yes | — | — | Full | — |
| AI Features | Yes | Yes | Yes | Yes | — | — | — | — |

---

## Authentication & Security

### Authentication Flow
1. User logs in with email + password
2. Optional: MFA (TOTP / SMS)
3. JWT issued with claims: `user_id`, `tenant_id`, `role`, `permissions[]`
4. Refresh token for session continuity
5. Token validated on every API request

### Session Security
- JWT expiry: 15 minutes (access token)
- Refresh token expiry: 7 days (configurable per tenant)
- Concurrent session limit (configurable)
- Session revocation on password change
- IP-based anomaly detection (optional)

### Maker-Checker (Dual Control)
For critical operations, configurable per tenant:
- Same user cannot create and approve the same transaction
- Approval threshold configuration (e.g., journal entries above PKR 100,000 require approval)
- Multi-level approval chains for high-value transactions

### Segregation of Duties Rules
Configurable rules such as:
- User who creates a vendor cannot approve payments to that vendor
- User who creates a journal entry cannot approve it
- User who manages payroll cannot approve their own salary changes

---

## Invitation & Onboarding Flow

1. **Admin sends invitation** — email address + role selection
2. **User receives email** — invitation link with token
3. **New user** → registration form (name, password, MFA setup)
4. **Existing user** (already on platform for another tenant) → confirm join
5. **User lands in tenant** — sees role-appropriate dashboard
6. **First-time guided tour** — contextual walkthrough of available features

### External User (Auditor/Consultant) Flow
1. **Admin creates external access** — selects role (Auditor/Tax Consultant), sets access period
2. **External user receives invitation** — separate access flow
3. **Access is time-limited** — auto-expires after audit/engagement period
4. **Scoped access** — only the modules and data relevant to their role
5. **Activity logging** — all external user actions are logged
