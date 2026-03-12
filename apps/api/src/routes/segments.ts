import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '@liquid/db';
import { segments } from '@liquid/db';
import { eq } from 'drizzle-orm';

const createSegmentSchema = z.object({
  name: z.string().min(1).max(255),
  utmRules: z.record(z.string()),
  priority: z.number().int().min(0).optional(),
});

const updateSegmentSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  utmRules: z.record(z.string()).optional(),
  priority: z.number().int().min(0).optional(),
});

export async function segmentRoutes(app: FastifyInstance) {
  // Create segment
  app.post('/journeys/:journeyId/segments', async (request, reply) => {
    const { journeyId } = request.params as { journeyId: string };
    const body = createSegmentSchema.parse(request.body);

    const [segment] = await db.insert(segments).values({
      journeyId,
      name: body.name,
      utmRules: body.utmRules,
      priority: body.priority ?? 0,
      isDefault: false,
    }).returning();

    return reply.status(201).send({ success: true, data: segment });
  });

  // List segments for a journey
  app.get('/journeys/:journeyId/segments', async (request) => {
    const { journeyId } = request.params as { journeyId: string };

    const allSegments = await db.query.segments.findMany({
      where: eq(segments.journeyId, journeyId),
      orderBy: (segments, { asc }) => [asc(segments.priority)],
    });

    return { success: true, data: allSegments };
  });

  // Update segment
  app.patch('/segments/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateSegmentSchema.parse(request.body);

    const [updated] = await db.update(segments)
      .set(body)
      .where(eq(segments.id, id))
      .returning();

    if (!updated) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Segment not found' },
      });
    }

    return { success: true, data: updated };
  });

  // Delete segment
  app.delete('/segments/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const deleted = await db.delete(segments)
      .where(eq(segments.id, id))
      .returning();

    if (deleted.length === 0) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Segment not found' },
      });
    }

    return { success: true, data: { deleted: true } };
  });
}
