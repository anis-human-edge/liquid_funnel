import type { FastifyInstance } from 'fastify';
import { db } from '@liquid/db';
import { contentLibrary, journeys } from '@liquid/db';
import { eq } from 'drizzle-orm';
import { LLMGateway } from '@liquid/llm-gateway';
import { GuardrailPipeline } from '@liquid/guardrail';
import type { LLMMessage } from '@liquid/shared';

const gateway = new LLMGateway({
  anthropic: { apiKey: process.env.ANTHROPIC_API_KEY || '', defaultModel: 'claude-sonnet-4-5-20250514' },
  openai: { apiKey: process.env.OPENAI_API_KEY || '', defaultModel: 'gpt-4o' },
});

const guardrail = new GuardrailPipeline(gateway);

export async function chatRoutes(app: FastifyInstance) {
  app.get('/visitor/chat/:journeyId', { websocket: true }, async (socket, request) => {
    const { journeyId } = request.params as { journeyId: string };
    const conversationHistory: LLMMessage[] = [];

    // Load journey and content library
    const journey = await db.query.journeys.findFirst({
      where: eq(journeys.id, journeyId),
    });

    if (!journey) {
      socket.send(JSON.stringify({ type: 'error', message: 'Journey not found' }));
      socket.close();
      return;
    }

    const library = await db.query.contentLibrary.findMany({
      where: eq(contentLibrary.journeyId, journeyId),
    });

    const libraryContext = library
      .filter((e) => e.active)
      .map((e) => `[${e.category}] ${e.content}`)
      .join('\n');

    const blocklistEntries = library
      .filter((e) => e.category === 'blocklist' && e.active)
      .map((e) => e.content);

    guardrail.configure({
      blocklistTerms: blocklistEntries,
      contentLibrary: library.filter((e) => e.active).map((e) => ({
        content: e.content,
        category: e.category,
      })),
    });

    const brandKit = journey.brandKit as Record<string, unknown>;

    const systemPrompt = `You are a knowledgeable assistant for ${journey.name}.
You help visitors understand the product and guide them toward the right solution.

CONTENT LIBRARY (your only source of truth):
${libraryContext}

RULES:
- Only reference facts, pricing, and claims from the Content Library.
- If asked about something not in the library, say "I'd recommend speaking with our team about that — shall I set up a quick call?"
- Never invent discounts, promotional offers, or competitor comparisons not in the library.
- Tone: ${brandKit?.tone || 'professional'}
- Maximum response length: 3 sentences unless the visitor asks for detail.`;

    socket.send(JSON.stringify({ type: 'ready', journeyId }));

    socket.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());

        if (message.type === 'message') {
          conversationHistory.push({
            role: 'user',
            content: message.content,
          });

          // Stream response
          const stream = gateway.stream({
            useCase: 'objection_intercept',
            systemPrompt,
            messages: conversationHistory,
            maxTokens: 512,
            temperature: 0.5,
            stream: true,
            metadata: {
              journeyId,
              customerId: '',
              visitorSessionId: message.sessionId || '',
            },
          });

          let fullResponse = '';
          for await (const chunk of stream) {
            if (chunk.text) {
              fullResponse += chunk.text;
              socket.send(JSON.stringify({
                type: 'stream',
                text: chunk.text,
                done: chunk.done,
              }));
            }
          }

          // Run guardrail check on complete response (async, non-blocking for the response)
          const guardrailResult = await guardrail.validate(fullResponse);
          if (!guardrailResult.passed) {
            console.warn('Guardrail flagged response:', guardrailResult);
            // Log for creator review but don't retract (already streamed)
          }

          conversationHistory.push({
            role: 'assistant',
            content: fullResponse,
          });

          socket.send(JSON.stringify({ type: 'done' }));
        }
      } catch (err) {
        socket.send(JSON.stringify({
          type: 'error',
          message: 'Failed to process message',
        }));
      }
    });

    socket.on('close', () => {
      // Cleanup: log conversation, update session state
    });
  });
}
