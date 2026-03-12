import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';

export const creators = pgTable('creators', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  name: varchar('name', { length: 255 }),
  organization: varchar('organization', { length: 255 }),
  subscriptionTier: varchar('subscription_tier', { length: 50 }).default('trial'),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  clerkUserId: varchar('clerk_user_id', { length: 255 }).unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
