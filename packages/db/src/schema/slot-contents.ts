import { pgTable, uuid, varchar, jsonb, integer, boolean, timestamptz } from 'drizzle-orm/pg-core';
import { journeys } from './journeys';
import { segments } from './segments';

export const slotContents = pgTable('slot_contents', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull(),
  segmentId: uuid('segment_id').references(() => segments.id, { onDelete: 'cascade' }).notNull(),
  slotType: varchar('slot_type', { length: 10 }).notNull(),
  content: jsonb('content').notNull(),
  version: integer('version').default(1).notNull(),
  approved: boolean('approved').default(true).notNull(),
  createdAt: timestamptz('created_at').defaultNow().notNull(),
  updatedAt: timestamptz('updated_at').defaultNow().notNull(),
});
