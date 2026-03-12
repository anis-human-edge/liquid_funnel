import type { FastifyInstance } from 'fastify';
import { db } from '@liquid/db';
import { leads } from '@liquid/db';
import { eq } from 'drizzle-orm';

export async function leadRoutes(app: FastifyInstance) {
  // List leads for a journey
  app.get('/journeys/:journeyId/leads', async (request) => {
    const { journeyId } = request.params as { journeyId: string };
    const query = request.query as { page?: string; pageSize?: string };

    const page = parseInt(query.page || '1', 10);
    const pageSize = Math.min(parseInt(query.pageSize || '50', 10), 100);
    const offset = (page - 1) * pageSize;

    const allLeads = await db.query.leads.findMany({
      where: eq(leads.journeyId, journeyId),
      orderBy: (leads, { desc }) => [desc(leads.createdAt)],
      limit: pageSize,
      offset,
    });

    return {
      success: true,
      data: allLeads,
      pagination: {
        page,
        pageSize,
        total: allLeads.length, // TODO: actual count query
        totalPages: 1,
      },
    };
  });

  // Get lead detail
  app.get('/leads/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const lead = await db.query.leads.findFirst({
      where: eq(leads.id, id),
    });

    if (!lead) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Lead not found' },
      });
    }

    return { success: true, data: lead };
  });

  // Export leads
  app.post('/journeys/:journeyId/leads/export', async (request) => {
    const { journeyId } = request.params as { journeyId: string };

    // TODO: Generate CSV export and return download URL
    return {
      success: true,
      data: { message: 'Export queued', journeyId },
    };
  });
}
