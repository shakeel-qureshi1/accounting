import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { eq } from 'drizzle-orm';
import * as bcrypt from 'bcryptjs';
import { users } from './schema/users';
import { tenants } from './schema/tenants';
import { tenantUsers } from './schema/users';
import { roles } from './schema/rbac';
import { permissions } from './schema/rbac';
import { rolePermissions } from './schema/rbac';

const connectionString = process.env.DATABASE_URL!;

const SUPER_ADMIN = {
  email: 'superadmin@ymtads.com',
  password: 'SuperAdmin@2026',
  name: 'Super Admin',
  tenantName: 'System Administration',
  tenantSlug: 'system-admin',
};

async function seedSuperAdmin() {
  const client = postgres(connectionString);
  const db = drizzle(client);

  console.log('Creating Super Admin...\n');

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, SUPER_ADMIN.email))
    .limit(1);

  if (existingUser) {
    console.log('Super Admin already exists:');
    console.log(`  Email: ${SUPER_ADMIN.email}`);
    console.log(`  ID:    ${existingUser.id}`);
    await client.end();
    process.exit(0);
  }

  const [tenant] = await db.insert(tenants).values({
    name: SUPER_ADMIN.tenantName,
    slug: SUPER_ADMIN.tenantSlug,
    status: 'active',
  }).returning();

  const passwordHash = await bcrypt.hash(SUPER_ADMIN.password, 12);

  const [user] = await db.insert(users).values({
    email: SUPER_ADMIN.email,
    passwordHash,
    name: SUPER_ADMIN.name,
  }).returning();

  const [ownerRole] = await db.insert(roles).values({
    tenantId: tenant.id,
    name: 'Super Admin',
    description: 'System-level super administrator with unrestricted access',
    isSystem: true,
  }).returning();

  const allPerms = await db.select().from(permissions);
  if (allPerms.length > 0) {
    await db.insert(rolePermissions).values(
      allPerms.map((p) => ({ roleId: ownerRole.id, permissionId: p.id })),
    );
  }

  await db.insert(tenantUsers).values({
    tenantId: tenant.id,
    userId: user.id,
    roleId: ownerRole.id,
    status: 'active',
  });

  console.log('Super Admin created successfully!\n');
  console.log('┌──────────────────────────────────────────────┐');
  console.log('│          SUPER ADMIN CREDENTIALS             │');
  console.log('├──────────────────────────────────────────────┤');
  console.log(`│  Email:    ${SUPER_ADMIN.email.padEnd(33)}│`);
  console.log(`│  Password: ${SUPER_ADMIN.password.padEnd(33)}│`);
  console.log('├──────────────────────────────────────────────┤');
  console.log(`│  User ID:  ${user.id}  │`);
  console.log(`│  Tenant:   ${SUPER_ADMIN.tenantSlug.padEnd(33)}│`);
  console.log(`│  Role:     Super Admin (all 29 permissions)  │`);
  console.log('└──────────────────────────────────────────────┘');
  console.log('\n⚠  Change the password after first login!');

  await client.end();
  process.exit(0);
}

seedSuperAdmin().catch((err) => {
  console.error('Failed to create Super Admin:', err);
  process.exit(1);
});
