import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

const visitorEventSchema = z.object({
  eventType: z.string(),
  journeyId: z.string(),
  sessionId: z.string(),
  segmentId: z.string().optional(),
  deviceType: z.enum(['desktop', 'tablet', 'mobile']),
  utmParams: z.record(z.string()).optional(),
  eventData: z.record(z.unknown()).optional(),
  timestamp: z.number(),
});

export async function visitorRoutes(app: FastifyInstance) {
  // Beacon endpoint for analytics events
  app.post('/events', async (request, reply) => {
    const events = z.array(visitorEventSchema).parse(request.body);

    // TODO: Forward to analytics pipeline (Kinesis/ClickHouse)
    // Fire-and-forget — respond immediately
    return reply.status(202).send({ success: true });
  });

  // Initiate lead magnet interaction
  app.post('/lead-magnet', async (request, reply) => {
    const body = z.object({
      journeyId: z.string(),
      sessionId: z.string(),
      input: z.string(), // URL for audit, answers for calculator, etc.
      type: z.enum(['url_audit', 'roi_calculator', 'strategy_snippet', 'benchmark']),
    }).parse(request.body);

    // TODO: Route to AI Runtime Service

    return reply.status(202).send({
      success: true,
      data: { message: 'Processing', sessionId: body.sessionId },
    });
  });
}
