import { pgTable, uuid, varchar, jsonb, integer, boolean, timestamptz } from 'drizzle-orm/pg-core';
import { journeys } from './journeys';

export const segments = pgTable('segments', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  utmRules: jsonb('utm_rules').notNull(),
  priority: integer('priority').default(0).notNull(),
  isDefault: boolean('is_default').default(false).notNull(),
  createdAt: timestamptz('created_at').defaultNow().notNull(),
});
