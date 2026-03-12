import { pgTable, uuid, varchar, jsonb, timestamptz } from 'drizzle-orm/pg-core';
import { creators } from './creators';

export const journeys = pgTable('journeys', {
  id: uuid('id').primaryKey().defaultRandom(),
  creatorId: uuid('creator_id').references(() => creators.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 100 }).unique().notNull(),
  status: varchar('status', { length: 20 }).default('draft').notNull(),
  brandKit: jsonb('brand_kit').default({}).notNull(),
  publishedAt: timestamptz('published_at'),
  createdAt: timestamptz('created_at').defaultNow().notNull(),
  updatedAt: timestamptz('updated_at').defaultNow().notNull(),
});
