import { pgTable, uuid, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { journeys } from './journeys';

export const objectionConfigs = pgTable('objection_configs', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull().unique(),
  triggers: jsonb('triggers').default([]).notNull(),
  interceptTypes: jsonb('intercept_types').default({}).notNull(),
  responseTemplates: jsonb('response_templates').default({}).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
