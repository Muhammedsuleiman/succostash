import {
  pgTable,
  text,
  integer,
  real,
  boolean,
  timestamp,
  jsonb,
  uuid,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const companies = pgTable('companies', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  plan: text('plan').notNull().default('free'),
  memberLimit: integer('member_limit').notNull().default(200),
  installedAt: timestamp('installed_at').notNull().defaultNow(),
  lastSyncAt: timestamp('last_sync_at'),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  // Tracks the seller's keepr subscription status.
  // Values mirror Whop membership statuses: 'active' | 'trialing' | 'past_due' | 'expired' | 'canceled'
  // 'past_due' = payment failed but still in Whop's retry window (show warning banner)
  // 'expired'/'canceled' = access fully lapsed (Whop blocks the iframe; this is a local record)
  subscriptionStatus: text('subscription_status').notNull().default('active'),
  settings: jsonb('settings').default('{}'),
});

export const members = pgTable(
  'members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: text('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    whopUserId: text('whop_user_id').notNull(),
    whopMembershipId: text('whop_membership_id').notNull(),
    whopPlanId: text('whop_plan_id'),
    username: text('username'),
    email: text('email'),
    name: text('name'),
    status: text('status').notNull().default('active'),
    joinedAt: timestamp('joined_at').notNull(),
    renewalDate: timestamp('renewal_date'),
    cancelAtPeriodEnd: boolean('cancel_at_period_end').default(false),
    cancelledAt: timestamp('cancelled_at'),
    tenureDays: integer('tenure_days').notNull().default(0),
    creatorNote: text('creator_note'),
    manualOverride: boolean('manual_override').default(false),
    lastSeenAt: timestamp('last_seen_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index('members_company_idx').on(t.companyId),
    whopUserIdx: uniqueIndex('members_whop_user_idx').on(t.whopUserId, t.companyId),
    statusIdx: index('members_status_idx').on(t.status),
    membershipIdx: index('members_membership_idx').on(t.whopMembershipId),
  })
);

export const activityEvents = pgTable(
  'activity_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    companyId: text('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    eventSource: text('event_source').notNull().default('whop_webhook'),
    metadata: jsonb('metadata').default('{}'),
    occurredAt: timestamp('occurred_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => ({
    memberIdx: index('events_member_idx').on(t.memberId),
    companyIdx: index('events_company_idx').on(t.companyId),
    typeIdx: index('events_type_idx').on(t.eventType),
    occurredIdx: index('events_occurred_idx').on(t.occurredAt),
  })
);

export const healthScores = pgTable('health_scores', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .notNull()
    .references(() => members.id, { onDelete: 'cascade' })
    .unique(),
  companyId: text('company_id').notNull(),
  score: real('score').notNull().default(50),
  tier: text('tier').notNull().default('stable'),
  loginSignal: real('login_signal').default(50),
  paymentSignal: real('payment_signal').default(50),
  frequencySignal: real('frequency_signal').default(50),
  sentimentSignal: real('sentiment_signal').default(50),
  tenureMultiplier: real('tenure_multiplier').default(1.0),
  paymentPenalty: real('payment_penalty').default(0),
  previousScore: real('previous_score'),
  scoreDelta: real('score_delta'),
  calculatedAt: timestamp('calculated_at').notNull().defaultNow(),
});

export const scoreHistory = pgTable(
  'score_history',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    companyId: text('company_id').notNull(),
    score: real('score').notNull(),
    tier: text('tier').notNull(),
    recordedAt: timestamp('recorded_at').notNull(),
  },
  (t) => ({
    memberIdx: index('history_member_idx').on(t.memberId),
    recordedIdx: index('history_recorded_idx').on(t.recordedAt),
  })
);

export const alerts = pgTable(
  'alerts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    companyId: text('company_id').notNull(),
    alertType: text('alert_type').notNull(),
    fromTier: text('from_tier'),
    toTier: text('to_tier'),
    message: text('message').notNull(),
    isRead: boolean('is_read').default(false),
    resolvedAt: timestamp('resolved_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index('alerts_company_idx').on(t.companyId),
    readIdx: index('alerts_read_idx').on(t.isRead),
  })
);

export const automations = pgTable('automations', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: text('company_id')
    .notNull()
    .references(() => companies.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  isActive: boolean('is_active').default(true),
  triggerType: text('trigger_type').notNull(),
  triggerValue: jsonb('trigger_value').default('{}'),
  actionType: text('action_type').notNull(),
  actionPayload: jsonb('action_payload').default('{}'),
  lastRunAt: timestamp('last_run_at'),
  triggerCount: integer('trigger_count').default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const interventions = pgTable('interventions', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .notNull()
    .references(() => members.id, { onDelete: 'cascade' }),
  companyId: text('company_id').notNull(),
  automationId: uuid('automation_id').references(() => automations.id),
  type: text('type').notNull(),
  payload: jsonb('payload').default('{}'),
  outcome: text('outcome'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const surveys = pgTable('surveys', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .notNull()
    .references(() => members.id, { onDelete: 'cascade' }),
  companyId: text('company_id').notNull(),
  score: integer('score'),
  comment: text('comment'),
  sentAt: timestamp('sent_at').notNull().defaultNow(),
  respondedAt: timestamp('responded_at'),
});
