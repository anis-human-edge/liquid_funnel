import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '@liquid/db';
import { slotContents } from '@liquid/db';
import { eq } from 'drizzle-orm';

const updateSlotContentSchema = z.object({
  content: z.object({
    text: z.string().optional(),
    imageUrl: z.string().optional(),
    config: z.record(z.unknown()).optional(),
  }),
});

export async function slotRoutes(app: FastifyInstance) {
  // List all slots for a journey
  app.get('/journeys/:journeyId/slots', async (request) => {
    const { journeyId } = request.params as { journeyId: string };

    const slots = await db.query.slotContents.findMany({
      where: eq(slotContents.journeyId, journeyId),
      orderBy: (sc, { asc }) => [asc(sc.slotType)],
    });

    return { success: true, data: slots };
  });

  // Update slot content
  app.patch('/slot-content/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateSlotContentSchema.parse(request.body);

    const existing = await db.query.slotContents.findFirst({
      where: eq(slotContents.id, id),
    });

    if (!existing) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Slot content not found' },
      });
    }

    const [updated] = await db.update(slotContents)
      .set({
        content: body.content,
        version: existing.version + 1,
        updatedAt: new Date(),
      })
      .where(eq(slotContents.id, id))
      .returning();

    return { success: true, data: updated };
  });

  // Regenerate slot content (AI)
  app.post('/slot-content/:id/regenerate', async (request, reply) => {
    const { id } = request.params as { id: string };

    const existing = await db.query.slotContents.findFirst({
      where: eq(slotContents.id, id),
    });

    if (!existing) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Slot content not found' },
      });
    }

    // TODO: Call Generation Service to regenerate this specific slot

    return { success: true, data: { message: 'Regeneration queued', slotId: id } };
  });
}
