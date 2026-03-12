import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { leadMagnetRoutes } from './routes/lead-magnet';
import { chatRoutes } from './routes/chat';

const app = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV === 'development'
      ? { target: 'pino-pretty' }
      : undefined,
  },
});

async function start() {
  await app.register(cors, { origin: true });
  await app.register(websocket);

  app.get('/health', async () => ({ status: 'ok', service: 'ai-runtime' }));

  await app.register(leadMagnetRoutes, { prefix: '/api/lead-magnet' });
  await app.register(chatRoutes, { prefix: '/ws' });

  const port = Number(process.env.AI_RUNTIME_PORT) || 3002;
  await app.listen({ port, host: '0.0.0.0' });
  app.log.info(`AI Runtime Service running on port ${port}`);
}

start().catch((err) => {
  console.error('Failed to start AI Runtime:', err);
  process.exit(1);
});
