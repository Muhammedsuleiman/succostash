-- Fix member_limit column default (was incorrectly set to 30, should be 200)
ALTER TABLE "companies" ALTER COLUMN "member_limit" SET DEFAULT 200;
--> statement-breakpoint
-- Add missing indices that were defined in the schema but never applied
CREATE INDEX IF NOT EXISTS "members_status_idx" ON "members" USING btree ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "members_membership_idx" ON "members" USING btree ("whop_membership_id");
