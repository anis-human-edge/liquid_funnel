import { pgTable, uuid, varchar, text, boolean, timestamptz, vector } from 'drizzle-orm/pg-core';
import { journeys } from './journeys';

export const contentLibrary = pgTable('content_library', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull(),
  category: varchar('category', { length: 50 }).notNull(),
  content: text('content').notNull(),
  embedding: vector('embedding', { dimensions: 1024 }),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamptz('created_at').defaultNow().notNull(),
});
