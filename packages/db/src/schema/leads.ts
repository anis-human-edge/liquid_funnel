import { pgTable, uuid, varchar, real, jsonb, boolean, timestamptz } from 'drizzle-orm/pg-core';
import { journeys } from './journeys';
import { segments } from './segments';

export const leads = pgTable('leads', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull(),
  segmentId: uuid('segment_id').references(() => segments.id),
  emailEncrypted: varchar('email_encrypted', { length: 500 }).notNull(),
  emailHash: varchar('email_hash', { length: 64 }).notNull(),
  companyName: varchar('company_name', { length: 255 }),
  companyUrl: varchar('company_url', { length: 500 }),
  role: varchar('role', { length: 255 }),
  industry: varchar('industry', { length: 255 }),
  companySize: varchar('company_size', { length: 50 }),
  intentScore: real('intent_score'),
  sourceUtm: jsonb('source_utm'),
  conversationTranscript: jsonb('conversation_transcript'),
  leadMagnetOutput: jsonb('lead_magnet_output'),
  exported: boolean('exported').default(false).notNull(),
  createdAt: timestamptz('created_at').defaultNow().notNull(),
});
