import Fastify from 'fastify';
import cors from '@fastify/cors';
import { generateRoutes } from './routes/generate';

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

  app.get('/health', async () => ({ status: 'ok', service: 'generation' }));

  await app.register(generateRoutes, { prefix: '/api/generate' });

  const port = Number(process.env.GENERATION_PORT) || 3003;
  await app.listen({ port, host: '0.0.0.0' });
  app.log.info(`Generation Service running on port ${port}`);
}

start().catch((err) => {
  console.error('Failed to start Generation Service:', err);
  process.exit(1);
});
