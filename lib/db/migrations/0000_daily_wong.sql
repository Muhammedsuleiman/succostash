CREATE TABLE IF NOT EXISTS "activity_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"company_id" text NOT NULL,
	"event_type" text NOT NULL,
	"event_source" text DEFAULT 'whop_webhook' NOT NULL,
	"metadata" jsonb DEFAULT '{}',
	"occurred_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"company_id" text NOT NULL,
	"alert_type" text NOT NULL,
	"from_tier" text,
	"to_tier" text,
	"message" text NOT NULL,
	"is_read" boolean DEFAULT false,
	"resolved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "automations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" text NOT NULL,
	"name" text NOT NULL,
	"is_active" boolean DEFAULT true,
	"trigger_type" text NOT NULL,
	"trigger_value" jsonb DEFAULT '{}',
	"action_type" text NOT NULL,
	"action_payload" jsonb DEFAULT '{}',
	"last_run_at" timestamp,
	"trigger_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "companies" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"plan" text DEFAULT 'free' NOT NULL,
	"member_limit" integer DEFAULT 30 NOT NULL,
	"installed_at" timestamp DEFAULT now() NOT NULL,
	"last_sync_at" timestamp,
	"settings" jsonb DEFAULT '{}'
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "health_scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"company_id" text NOT NULL,
	"score" real DEFAULT 50 NOT NULL,
	"tier" text DEFAULT 'stable' NOT NULL,
	"login_signal" real DEFAULT 50,
	"payment_signal" real DEFAULT 50,
	"frequency_signal" real DEFAULT 50,
	"sentiment_signal" real DEFAULT 50,
	"tenure_multiplier" real DEFAULT 1,
	"payment_penalty" real DEFAULT 0,
	"previous_score" real,
	"score_delta" real,
	"calculated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "health_scores_member_id_unique" UNIQUE("member_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "interventions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"company_id" text NOT NULL,
	"automation_id" uuid,
	"type" text NOT NULL,
	"payload" jsonb DEFAULT '{}',
	"outcome" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" text NOT NULL,
	"whop_user_id" text NOT NULL,
	"whop_membership_id" text NOT NULL,
	"whop_plan_id" text,
	"username" text,
	"email" text,
	"name" text,
	"status" text DEFAULT 'active' NOT NULL,
	"joined_at" timestamp NOT NULL,
	"renewal_date" timestamp,
	"cancel_at_period_end" boolean DEFAULT false,
	"cancelled_at" timestamp,
	"tenure_days" integer DEFAULT 0 NOT NULL,
	"creator_note" text,
	"manual_override" boolean DEFAULT false,
	"last_seen_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "score_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"company_id" text NOT NULL,
	"score" real NOT NULL,
	"tier" text NOT NULL,
	"recorded_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "surveys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"company_id" text NOT NULL,
	"score" integer,
	"comment" text,
	"sent_at" timestamp DEFAULT now() NOT NULL,
	"responded_at" timestamp
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "activity_events" ADD CONSTRAINT "activity_events_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "alerts" ADD CONSTRAINT "alerts_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "automations" ADD CONSTRAINT "automations_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "health_scores" ADD CONSTRAINT "health_scores_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "interventions" ADD CONSTRAINT "interventions_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "interventions" ADD CONSTRAINT "interventions_automation_id_automations_id_fk" FOREIGN KEY ("automation_id") REFERENCES "public"."automations"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "members" ADD CONSTRAINT "members_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "score_history" ADD CONSTRAINT "score_history_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "surveys" ADD CONSTRAINT "surveys_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "events_member_idx" ON "activity_events" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "events_company_idx" ON "activity_events" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "events_type_idx" ON "activity_events" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "events_occurred_idx" ON "activity_events" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "alerts_company_idx" ON "alerts" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "alerts_read_idx" ON "alerts" USING btree ("is_read");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "members_company_idx" ON "members" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "members_whop_user_idx" ON "members" USING btree ("whop_user_id","company_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "history_member_idx" ON "score_history" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "history_recorded_idx" ON "score_history" USING btree ("recorded_at");