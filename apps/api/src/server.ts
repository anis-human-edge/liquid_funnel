import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { journeyRoutes } from './routes/journeys';
import { segmentRoutes } from './routes/segments';
import { contentLibraryRoutes } from './routes/content-library';
import { slotRoutes } from './routes/slots';
import { leadRoutes } from './routes/leads';
import { analyticsRoutes } from './routes/analytics';
import { visitorRoutes } from './routes/visitor';

const app = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV === 'development'
      ? { target: 'pino-pretty' }
      : undefined,
  },
});

async function start() {
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  });

  await app.register(websocket);

  // Health check
  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  // Creator API routes
  await app.register(journeyRoutes, { prefix: '/api/journeys' });
  await app.register(segmentRoutes, { prefix: '/api' });
  await app.register(contentLibraryRoutes, { prefix: '/api' });
  await app.register(slotRoutes, { prefix: '/api' });
  await app.register(leadRoutes, { prefix: '/api' });
  await app.register(analyticsRoutes, { prefix: '/api' });

  // Visitor-facing routes
  await app.register(visitorRoutes, { prefix: '/api/visitor' });

  const port = Number(process.env.API_PORT) || 3001;
  const host = process.env.API_HOST || '0.0.0.0';

  await app.listen({ port, host });
  app.log.info(`Creator API running on http://${host}:${port}`);
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export { app };
