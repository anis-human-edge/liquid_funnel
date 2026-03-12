import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '@liquid/db';
import { contentLibrary, leadMagnetConfigs, journeys } from '@liquid/db';
import { eq } from 'drizzle-orm';
import { LLMGateway } from '@liquid/llm-gateway';

const gateway = new LLMGateway({
  anthropic: { apiKey: process.env.ANTHROPIC_API_KEY || '', defaultModel: 'claude-sonnet-4-5-20250514' },
  openai: { apiKey: process.env.OPENAI_API_KEY || '', defaultModel: 'gpt-4o' },
});

const auditRequestSchema = z.object({
  journeyId: z.string().uuid(),
  sessionId: z.string(),
  url: z.string().url(),
});

export async function leadMagnetRoutes(app: FastifyInstance) {
  // URL Audit lead magnet
  app.post('/url-audit', async (request, reply) => {
    const body = auditRequestSchema.parse(request.body);

    // Load journey context
    const journey = await db.query.journeys.findFirst({
      where: eq(journeys.id, body.journeyId),
    });

    if (!journey) {
      return reply.status(404).send({ error: 'Journey not found' });
    }

    // Load content library for RAG
    const library = await db.query.contentLibrary.findMany({
      where: eq(contentLibrary.journeyId, body.journeyId),
    });

    const libraryContext = library
      .filter((e) => e.active)
      .map((e) => `[${e.category}] ${e.content}`)
      .join('\n');

    // TODO: Run actual Lighthouse audit via Lambda
    // For now, generate analysis using LLM
    const response = await gateway.complete({
      useCase: 'lead_magnet',
      systemPrompt: `You are an expert website auditor for ${journey.name}.

CONTENT LIBRARY (your source of truth):
${libraryContext}

BRAND CONSTRAINTS:
- Tone: ${(journey.brandKit as Record<string, unknown>)?.tone || 'professional'}
- Be specific and actionable in your findings.
- Reference actual data from the URL when possible.
- Limit to 3-5 key findings.

Respond in JSON format:
{
  "findings": [
    {"title": "string", "severity": "high|medium|low", "description": "string", "recommendation": "string"}
  ],
  "overallScore": 0-100,
  "summary": "string"
}`,
      messages: [
        { role: 'user', content: `Please audit this website: ${body.url}` },
      ],
      maxTokens: 2048,
      temperature: 0.6,
      stream: false,
      metadata: {
        journeyId: body.journeyId,
        customerId: '',
        visitorSessionId: body.sessionId,
      },
    });

    return {
      success: true,
      data: {
        sessionId: body.sessionId,
        audit: JSON.parse(response.content),
        model: response.modelUsed,
        cost: response.costUsd,
      },
    };
  });

  // ROI Calculator
  app.post('/roi-calculator', async (request, reply) => {
    const body = z.object({
      journeyId: z.string().uuid(),
      sessionId: z.string(),
      answers: z.record(z.union([z.string(), z.number()])),
    }).parse(request.body);

    // Load journey context
    const journey = await db.query.journeys.findFirst({
      where: eq(journeys.id, body.journeyId),
    });

    if (!journey) {
      return reply.status(404).send({ error: 'Journey not found' });
    }

    const library = await db.query.contentLibrary.findMany({
      where: eq(contentLibrary.journeyId, body.journeyId),
    });

    const libraryContext = library
      .filter((e) => e.active)
      .map((e) => `[${e.category}] ${e.content}`)
      .join('\n');

    const response = await gateway.complete({
      useCase: 'lead_magnet',
      systemPrompt: `You are an ROI calculator for ${journey.name}.

CONTENT LIBRARY:
${libraryContext}

Calculate a personalised ROI based on the visitor's answers.
Use ONLY facts and pricing from the content library.
Be specific with numbers and methodology.

Respond in JSON format:
{
  "roi": {"monthlySavings": number, "annualSavings": number, "paybackPeriodMonths": number},
  "methodology": "string explaining the calculation",
  "recommendations": ["string"]
}`,
      messages: [
        { role: 'user', content: `My answers: ${JSON.stringify(body.answers)}` },
      ],
      maxTokens: 1024,
      temperature: 0.3,
      stream: false,
      metadata: {
        journeyId: body.journeyId,
        customerId: '',
        visitorSessionId: body.sessionId,
      },
    });

    return {
      success: true,
      data: {
        sessionId: body.sessionId,
        calculation: JSON.parse(response.content),
        model: response.modelUsed,
        cost: response.costUsd,
      },
    };
  });
}
