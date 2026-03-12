import { pgTable, uuid, varchar, jsonb, timestamptz } from 'drizzle-orm/pg-core';
import { journeys } from './journeys';

export const leadMagnetConfigs = pgTable('lead_magnet_configs', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull().unique(),
  type: varchar('type', { length: 50 }).notNull(),
  promptTemplate: varchar('prompt_template', { length: 5000 }).notNull(),
  qualifyingQuestions: jsonb('qualifying_questions').default([]).notNull(),
  outputFormat: varchar('output_format', { length: 20 }).default('both').notNull(),
  createdAt: timestamptz('created_at').defaultNow().notNull(),
  updatedAt: timestamptz('updated_at').defaultNow().notNull(),
});
