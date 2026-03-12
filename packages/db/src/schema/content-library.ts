import { pgTable, uuid, varchar, text, boolean, timestamp } from 'drizzle-orm/pg-core';
import { journeys } from './journeys';

export const contentLibrary = pgTable('content_library', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull(),
  category: varchar('category', { length: 50 }).notNull(),
  content: text('content').notNull(),
  embedding: text('embedding'), // TODO: use vector('embedding', { dimensions: 1024 }) with pgvector in prod
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
