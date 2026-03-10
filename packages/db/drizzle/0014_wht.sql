-- WHT (withholding tax) Phase 3 v1
-- Tables: wht_rates, withholding_transactions
-- Payments: withheld_amount; Vendors: is_filer

CREATE TABLE IF NOT EXISTS "wht_rates" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "section_code" varchar(20) NOT NULL,
  "section_name" varchar(255),
  "rate_filer" numeric(8, 4) NOT NULL DEFAULT '0',
  "rate_non_filer" numeric(8, 4) NOT NULL DEFAULT '0',
  "effective_from" date NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "withholding_transactions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "payment_id" uuid NOT NULL REFERENCES "payments"("id") ON DELETE CASCADE,
  "vendor_id" uuid NOT NULL REFERENCES "vendors"("id") ON DELETE RESTRICT,
  "section_code" varchar(20) NOT NULL,
  "rate_used" numeric(8, 4) NOT NULL,
  "amount_withheld" numeric(20, 4) NOT NULL,
  "wht_payable_account_id" uuid REFERENCES "accounts"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "withheld_amount" numeric(20, 4) NOT NULL DEFAULT '0';
ALTER TABLE "vendors" ADD COLUMN IF NOT EXISTS "is_filer" boolean DEFAULT false;
