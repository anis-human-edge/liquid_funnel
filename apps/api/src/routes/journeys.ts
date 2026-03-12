import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '@liquid/db';
import { journeys, segments, slotContents } from '@liquid/db';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const createJourneySchema = z.object({
  name: z.string().min(1).max(255),
  productDescription: z.string().min(1),
  audienceDescription: z.string().min(1),
  offerDescription: z.string().min(1),
  websiteUrl: z.string().url().optional(),
  segments: z.array(z.object({
    name: z.string(),
    utmRules: z.record(z.string()),
  })).optional(),
});

const updateJourneySchema = z.object({
  name: z.string().min(1).max(255).optional(),
  status: z.enum(['draft', 'published', 'paused', 'archived']).optional(),
  brandKit: z.object({
    primaryColor: z.string().optional(),
    secondaryColor: z.string().optional(),
    headingFont: z.string().optional(),
    bodyFont: z.string().optional(),
    logoUrl: z.string().optional(),
    tone: z.enum(['professional', 'conversational', 'bold', 'technical', 'friendly']).optional(),
    complianceRules: z.array(z.string()).optional(),
  }).optional(),
});

export async function journeyRoutes(app: FastifyInstance) {
  // Create new journey (triggers generation)
  app.post('/', async (request, reply) => {
    const body = createJourneySchema.parse(request.body);

    const slug = `${body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80)}-${nanoid(6)}`;

    const [journey] = await db.insert(journeys).values({
      creatorId: '00000000-0000-0000-0000-000000000000', // TODO: from auth
      name: body.name,
      slug,
      status: 'draft',
      brandKit: {
        primaryColor: '#2563EB',
        secondaryColor: '#F8FAFC',
        headingFont: 'Inter',
        bodyFont: 'Inter',
        tone: 'professional',
        complianceRules: [],
      },
    }).returning();

    // Create default segment
    await db.insert(segments).values({
      journeyId: journey.id,
      name: 'Default',
      utmRules: {},
      isDefault: true,
      priority: 0,
    });

    // Create additional segments if provided
    if (body.segments) {
      for (let i = 0; i < body.segments.length; i++) {
        await db.insert(segments).values({
          journeyId: journey.id,
          name: body.segments[i].name,
          utmRules: body.segments[i].utmRules,
          isDefault: false,
          priority: i + 1,
        });
      }
    }

    // TODO: Queue AI generation job

    return reply.status(201).send({
      success: true,
      data: journey,
    });
  });

  // Get journey details
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const journey = await db.query.journeys.findFirst({
      where: eq(journeys.id, id),
    });

    if (!journey) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Journey not found' },
      });
    }

    return { success: true, data: journey };
  });

  // List all journeys
  app.get('/', async (request) => {
    const allJourneys = await db.query.journeys.findMany({
      orderBy: (journeys, { desc }) => [desc(journeys.updatedAt)],
    });

    return { success: true, data: allJourneys };
  });

  // Update journey
  app.patch('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateJourneySchema.parse(request.body);

    const [updated] = await db.update(journeys)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(journeys.id, id))
      .returning();

    if (!updated) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Journey not found' },
      });
    }

    return { success: true, data: updated };
  });

  // Publish journey
  app.post('/:id/publish', async (request, reply) => {
    const { id } = request.params as { id: string };

    const [updated] = await db.update(journeys)
      .set({
        status: 'published',
        publishedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(journeys.id, id))
      .returning();

    if (!updated) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Journey not found' },
      });
    }

    // TODO: Deploy to edge CDN (pre-render variants, push to KV)

    return { success: true, data: updated };
  });

  // Unpublish journey
  app.post('/:id/unpublish', async (request, reply) => {
    const { id } = request.params as { id: string };

    const [updated] = await db.update(journeys)
      .set({
        status: 'paused',
        updatedAt: new Date(),
      })
      .where(eq(journeys.id, id))
      .returning();

    if (!updated) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Journey not found' },
      });
    }

    return { success: true, data: updated };
  });

  // Delete (archive) journey
  app.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const [updated] = await db.update(journeys)
      .set({ status: 'archived', updatedAt: new Date() })
      .where(eq(journeys.id, id))
      .returning();

    if (!updated) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Journey not found' },
      });
    }

    return { success: true, data: { archived: true } };
  });
}
