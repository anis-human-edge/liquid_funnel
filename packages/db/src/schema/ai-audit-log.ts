import { pgTable, serial, uuid, varchar, integer, numeric, text, boolean, timestamptz } from 'drizzle-orm/pg-core';
import { journeys } from './journeys';

export const aiAuditLog = pgTable('ai_audit_log', {
  id: serial('id').primaryKey(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'set null' }),
  visitorSessionId: varchar('visitor_session_id', { length: 64 }),
  useCase: varchar('use_case', { length: 50 }),
  modelUsed: varchar('model_used', { length: 100 }),
  inputTokens: integer('input_tokens'),
  outputTokens: integer('output_tokens'),
  costUsd: numeric('cost_usd', { precision: 10, scale: 6 }),
  contentServed: text('content_served'),
  guardrailPassed: boolean('guardrail_passed'),
  createdAt: timestamptz('created_at').defaultNow().notNull(),
});
