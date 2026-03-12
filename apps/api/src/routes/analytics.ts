import type { FastifyInstance } from 'fastify';

export async function analyticsRoutes(app: FastifyInstance) {
  // Dashboard overview metrics
  app.get('/journeys/:journeyId/analytics/overview', async (request) => {
    const { journeyId } = request.params as { journeyId: string };

    // TODO: Query ClickHouse for real metrics
    return {
      success: true,
      data: {
        visitors: { total: 0, bySegment: {} },
        leadCaptures: { total: 0, conversionRate: 0 },
        leadMagnetEngagement: { rate: 0 },
        interceptTriggerRate: 0,
        interceptSaveRate: 0,
        topPerformingSegment: null,
        aiComputeCost: { current: 0, projected: 0 },
      },
    };
  });

  // Raw event stream
  app.get('/journeys/:journeyId/analytics/events', async (request) => {
    const { journeyId } = request.params as { journeyId: string };

    // TODO: Query ClickHouse
    return { success: true, data: [] };
  });

  // Active alerts
  app.get('/journeys/:journeyId/alerts', async (request) => {
    const { journeyId } = request.params as { journeyId: string };

    // TODO: Query alerts from analytics pipeline
    return { success: true, data: [] };
  });
}
