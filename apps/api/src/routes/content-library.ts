import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '@liquid/db';
import { contentLibrary } from '@liquid/db';
import { eq, and } from 'drizzle-orm';

const createEntrySchema = z.object({
  category: z.enum(['product_fact', 'pricing', 'claim', 'testimonial', 'objection_response', 'competitor', 'blocklist']),
  content: z.string().min(1),
});

const updateEntrySchema = z.object({
  category: z.enum(['product_fact', 'pricing', 'claim', 'testimonial', 'objection_response', 'competitor', 'blocklist']).optional(),
  content: z.string().min(1).optional(),
  active: z.boolean().optional(),
});

export async function contentLibraryRoutes(app: FastifyInstance) {
  // List all entries for a journey
  app.get('/journeys/:journeyId/content-library', async (request) => {
    const { journeyId } = request.params as { journeyId: string };

    const entries = await db.query.contentLibrary.findMany({
      where: eq(contentLibrary.journeyId, journeyId),
      orderBy: (cl, { asc }) => [asc(cl.category), asc(cl.createdAt)],
    });

    return { success: true, data: entries };
  });

  // Add entry
  app.post('/journeys/:journeyId/content-library', async (request, reply) => {
    const { journeyId } = request.params as { journeyId: string };
    const body = createEntrySchema.parse(request.body);

    const [entry] = await db.insert(contentLibrary).values({
      journeyId,
      category: body.category,
      content: body.content,
    }).returning();

    // TODO: Generate embedding for RAG

    return reply.status(201).send({ success: true, data: entry });
  });

  // Update entry
  app.patch('/content-library/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateEntrySchema.parse(request.body);

    const [updated] = await db.update(contentLibrary)
      .set(body)
      .where(eq(contentLibrary.id, id))
      .returning();

    if (!updated) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Entry not found' },
      });
    }

    return { success: true, data: updated };
  });

  // Delete entry
  app.delete('/content-library/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const deleted = await db.delete(contentLibrary)
      .where(eq(contentLibrary.id, id))
      .returning();

    if (deleted.length === 0) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Entry not found' },
      });
    }

    return { success: true, data: { deleted: true } };
  });

  // Bulk import
  app.post('/journeys/:journeyId/content-library/import', async (request, reply) => {
    const { journeyId } = request.params as { journeyId: string };
    const entries = z.array(createEntrySchema).parse(request.body);

    const inserted = await db.insert(contentLibrary).values(
      entries.map((entry) => ({
        journeyId,
        category: entry.category,
        content: entry.content,
      })),
    ).returning();

    return reply.status(201).send({ success: true, data: inserted });
  });
}
