import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { permissions } from './schema/rbac';
import { currencies } from './schema/currencies';
import { SEED_PERMISSIONS } from './seeds/permissions';
import { sql } from 'drizzle-orm';

const SEED_CURRENCIES = [
  { code: 'PKR', name: 'Pakistani Rupee', symbol: 'Rs', decimalPlaces: '2' },
  { code: 'USD', name: 'US Dollar', symbol: '$', decimalPlaces: '2' },
  { code: 'EUR', name: 'Euro', symbol: '€', decimalPlaces: '2' },
  { code: 'GBP', name: 'British Pound', symbol: '£', decimalPlaces: '2' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED', decimalPlaces: '2' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR', decimalPlaces: '2' },
];

const connectionString = process.env.DATABASE_URL!;

async function seed() {
  const client = postgres(connectionString);
  const db = drizzle(client);

  console.log('Seeding permissions...');

  const existing = await db.select().from(permissions);
  const existingSet = new Set(existing.map((p) => `${p.module}:${p.action}`));
  const toInsert = SEED_PERMISSIONS.filter((p) => !existingSet.has(`${p.module}:${p.action}`));
  if (toInsert.length > 0) {
    await db.insert(permissions).values(
      toInsert.map((p) => ({
        module: p.module,
        action: p.action,
        description: p.description,
      }))
    );
    console.log(`Seeded ${toInsert.length} new permission(s). Total: ${existing.length + toInsert.length}.`);
  } else if (existing.length === 0) {
    await db.insert(permissions).values(
      SEED_PERMISSIONS.map((p) => ({
        module: p.module,
        action: p.action,
        description: p.description,
      }))
    );
    console.log(`Seeded ${SEED_PERMISSIONS.length} permissions.`);
  } else {
    console.log(`Permissions already up to date (${existing.length} found).`);
  }

  console.log('Seeding currencies...');
  const existingCurrencies = await db.select().from(currencies);
  const currencyCodes = new Set(existingCurrencies.map((c) => c.code));
  const currenciesToInsert = SEED_CURRENCIES.filter((c) => !currencyCodes.has(c.code));
  if (currenciesToInsert.length > 0) {
    await db.insert(currencies).values(currenciesToInsert);
    console.log(`Seeded ${currenciesToInsert.length} currencies.`);
  } else {
    console.log(`Currencies already seeded (${existingCurrencies.length} found).`);
  }

  console.log('Applying RLS policies...');

  const tablesWithTenantId = [
    'tenant_users', 'refresh_tokens', 'roles', 'role_permissions',
    'companies', 'fiscal_years', 'fiscal_periods', 'accounts',
    'journal_entries', 'journal_entry_lines', 'audit_logs',
    'customers', 'vendors',
    'sales_invoices', 'sales_invoice_lines', 'receipts', 'receipt_allocations',
    'purchase_invoices', 'purchase_invoice_lines', 'payments', 'payment_allocations',
    'bank_accounts',
    'bank_reconciliations',
    'bank_statement_lines',
    'petty_cash_accounts',
    'exchange_rates',
    'wht_rates',
    'withholding_transactions',
  ];

  for (const table of tablesWithTenantId) {
    try {
      await db.execute(sql.raw(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`));
      await db.execute(sql.raw(
        `DO $$ BEGIN
          CREATE POLICY tenant_isolation_select ON ${table}
            FOR SELECT USING (tenant_id = current_setting('app.current_tenant')::uuid);
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$`
      ));
      await db.execute(sql.raw(
        `DO $$ BEGIN
          CREATE POLICY tenant_isolation_insert ON ${table}
            FOR INSERT WITH CHECK (tenant_id = current_setting('app.current_tenant')::uuid);
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$`
      ));
      await db.execute(sql.raw(
        `DO $$ BEGIN
          CREATE POLICY tenant_isolation_update ON ${table}
            FOR UPDATE USING (tenant_id = current_setting('app.current_tenant')::uuid);
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$`
      ));
      await db.execute(sql.raw(
        `DO $$ BEGIN
          CREATE POLICY tenant_isolation_delete ON ${table}
            FOR DELETE USING (tenant_id = current_setting('app.current_tenant')::uuid);
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$`
      ));
      console.log(`  RLS enabled on ${table}`);
    } catch (err) {
      console.log(`  RLS already configured or error on ${table}:`, (err as Error).message);
    }
  }

  console.log('Seed complete!');
  await client.end();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
