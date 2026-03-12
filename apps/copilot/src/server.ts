import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { LLMGateway } from '@liquid/llm-gateway';

const app = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV === 'development'
      ? { target: 'pino-pretty' }
      : undefined,
  },
});

const gateway = new LLMGateway({
  anthropic: { apiKey: process.env.ANTHROPIC_API_KEY || '', defaultModel: 'claude-sonnet-4-5-20250514' },
  openai: { apiKey: process.env.OPENAI_API_KEY || '', defaultModel: 'gpt-4o' },
});

async function start() {
  await app.register(cors, { origin: true });
  await app.register(websocket);

  app.get('/health', async () => ({ status: 'ok', service: 'copilot' }));

  // WebSocket endpoint for real-time NL queries
  app.get('/ws/copilot/:journeyId', { websocket: true }, async (socket, request) => {
    const { journeyId } = request.params as { journeyId: string };

    socket.send(JSON.stringify({ type: 'ready', journeyId }));

    socket.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());

        if (message.type === 'query') {
          const systemPrompt = `You are the Liquid AI Co-Pilot, an analytics assistant for conversion journey ${journeyId}.

You help creators understand their funnel performance and recommend improvements.

When the creator asks about performance, provide data-backed answers.
When recommending changes, be specific about what to change and the expected impact.
Format responses with markdown for readability.

NOTE: Analytics data integration is coming soon. For now, provide helpful guidance based on general conversion optimisation best practices.`;

          const stream = gateway.stream({
            useCase: 'copilot_analytics',
            systemPrompt,
            messages: [{ role: 'user', content: message.content }],
            maxTokens: 2048,
            temperature: 0.3,
            stream: true,
            metadata: { journeyId, customerId: '' },
          });

          for await (const chunk of stream) {
            if (chunk.text) {
              socket.send(JSON.stringify({
                type: 'stream',
                text: chunk.text,
                done: chunk.done,
              }));
            }
          }

          socket.send(JSON.stringify({ type: 'done' }));
        }
      } catch (err) {
        socket.send(JSON.stringify({
          type: 'error',
          message: 'Failed to process query',
        }));
      }
    });
  });

  const port = Number(process.env.COPILOT_PORT) || 3004;
  await app.listen({ port, host: '0.0.0.0' });
  app.log.info(`Co-Pilot Service running on port ${port}`);
}

start().catch((err) => {
  console.error('Failed to start Co-Pilot Service:', err);
  process.exit(1);
});
