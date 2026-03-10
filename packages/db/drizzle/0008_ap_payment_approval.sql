ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "approved_by" uuid;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "approved_at" timestamp with time zone;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "posted_at" timestamp with time zone;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "payments" ADD CONSTRAINT "payments_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
