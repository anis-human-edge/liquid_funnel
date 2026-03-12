import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '@liquid/db';
import { journeys, segments, slotContents, contentLibrary, leadMagnetConfigs, objectionConfigs } from '@liquid/db';
import { eq } from 'drizzle-orm';
import { LLMGateway } from '@liquid/llm-gateway';
import { SLOT_NAMES, type SlotType } from '@liquid/shared';

const gateway = new LLMGateway({
  anthropic: { apiKey: process.env.ANTHROPIC_API_KEY || '', defaultModel: 'claude-sonnet-4-5-20250514' },
  openai: { apiKey: process.env.OPENAI_API_KEY || '', defaultModel: 'gpt-4o' },
});

const generateSchema = z.object({
  journeyId: z.string().uuid(),
  productDescription: z.string().min(1),
  audienceDescription: z.string().min(1),
  offerDescription: z.string().min(1),
  websiteUrl: z.string().url().optional(),
  segments: z.array(z.object({
    id: z.string().uuid(),
    name: z.string(),
  })).optional(),
});

export async function generateRoutes(app: FastifyInstance) {
  // Full funnel generation
  app.post('/funnel', async (request, reply) => {
    const body = generateSchema.parse(request.body);

    const journey = await db.query.journeys.findFirst({
      where: eq(journeys.id, body.journeyId),
    });

    if (!journey) {
      return reply.status(404).send({ error: 'Journey not found' });
    }

    const brandKit = journey.brandKit as Record<string, unknown>;

    // Get all segments for this journey
    const journeySegments = await db.query.segments.findMany({
      where: eq(segments.journeyId, body.journeyId),
    });

    const segmentList = journeySegments.map((s) => `- ${s.name} (${s.isDefault ? 'default' : JSON.stringify(s.utmRules)})`).join('\n');

    // Generate slot content for each segment
    const systemPrompt = `You are Liquid's funnel generation engine. Your job is to create high-converting B2B landing page content.

BRAND CONSTRAINTS (non-negotiable):
- Tone: ${brandKit?.tone || 'professional'}
- Compliance rules: ${JSON.stringify(brandKit?.complianceRules || [])}

PRODUCT: ${body.productDescription}
AUDIENCE: ${body.audienceDescription}
OFFER: ${body.offerDescription}

OUTPUT FORMAT:
Generate content for each slot in JSON:
{
  "slots": {
    "S01": {"text": "Hero headline (max 15 words)"},
    "S02": {"text": "Hero subheadline (max 30 words)"},
    "S03": {"imageUrl": "suggested image search query"},
    "S04": {"text": "Pain point 1\\nPain point 2\\nPain point 3\\nPain point 4"},
    "S05": {"text": "Solution feature 1\\nSolution feature 2\\nSolution feature 3"},
    "S06": {"text": "Social proof / testimonial placeholder"},
    "S07": {"config": {"type": "url_audit", "prompt": "widget prompt text"}},
    "S08": {"config": {"triggers": [], "responses": {}}},
    "S09": {"text": "CTA button text", "config": {"destination": "/signup"}},
    "S10": {"text": "Secondary CTA text", "config": {"destination": "/demo"}},
    "S11": {"text": "Trust elements description"},
    "S12": {"text": "Footer content"}
  }
}

RULES:
- Never invent pricing, statistics, or customer names.
- Use only facts provided in the product description.
- Headline must be max 15 words.
- All claims must be directly supportable from the product description.
- If you cannot generate confident content for a slot, use "[CREATOR_INPUT_NEEDED]".`;

    const results: Record<string, Record<string, unknown>> = {};

    for (const segment of journeySegments) {
      const segmentPrompt = segment.isDefault
        ? 'Generate universal content suitable for all audiences.'
        : `Generate content specifically tailored for: ${segment.name}. UTM rules: ${JSON.stringify(segment.utmRules)}`;

      const response = await gateway.complete({
        useCase: 'funnel_generation',
        systemPrompt,
        messages: [{ role: 'user', content: segmentPrompt }],
        maxTokens: 4096,
        temperature: 0.7,
        stream: false,
        metadata: {
          journeyId: body.journeyId,
          customerId: journey.creatorId,
        },
      });

      try {
        const generated = JSON.parse(response.content);
        results[segment.id] = generated.slots;

        // Store slot contents in database
        for (const [slotType, content] of Object.entries(generated.slots)) {
          await db.insert(slotContents).values({
            journeyId: body.journeyId,
            segmentId: segment.id,
            slotType,
            content: content as Record<string, unknown>,
          });
        }
      } catch (err) {
        app.log.error(`Failed to parse generation for segment ${segment.name}:`, err);
      }
    }

    // Generate content library entries from product description
    const libraryResponse = await gateway.complete({
      useCase: 'funnel_generation',
      systemPrompt: `Extract structured content library entries from the following product information.

Respond in JSON:
{
  "entries": [
    {"category": "product_fact|pricing|claim|testimonial", "content": "extracted fact or claim"}
  ]
}

Extract: product facts, claims/benefits, pricing information, and generate placeholder testimonials.`,
      messages: [
        {
          role: 'user',
          content: `Product: ${body.productDescription}\nAudience: ${body.audienceDescription}\nOffer: ${body.offerDescription}`,
        },
      ],
      maxTokens: 2048,
      temperature: 0.5,
      stream: false,
      metadata: { journeyId: body.journeyId, customerId: journey.creatorId },
    });

    try {
      const libraryData = JSON.parse(libraryResponse.content);
      for (const entry of libraryData.entries) {
        await db.insert(contentLibrary).values({
          journeyId: body.journeyId,
          category: entry.category,
          content: entry.content,
        });
      }
    } catch (err) {
      app.log.error('Failed to parse content library generation:', err);
    }

    // Create default lead magnet config
    await db.insert(leadMagnetConfigs).values({
      journeyId: body.journeyId,
      type: 'url_audit',
      promptTemplate: `Analyse the visitor's website and provide 3-5 actionable findings related to ${body.productDescription}`,
      qualifyingQuestions: [],
      outputFormat: 'both',
    });

    // Create default objection config
    await db.insert(objectionConfigs).values({
      journeyId: body.journeyId,
      triggers: [
        { type: 'price_objection', conditions: { section: 'pricing', dwellTimeMs: 10000, scrollDirection: 'reversing_up' } },
        { type: 'confusion', conditions: { dwellTimeMs: 15000, noInteractionMs: 8000 } },
        { type: 'general_hesitation', conditions: { section: 'cta', dwellTimeMs: 5000, scrollDirection: 'reversing_up' } },
      ],
      interceptTypes: {
        price_objection: 'roi_calculator_chat',
        confusion: 'clarification_chat',
        general_hesitation: 'social_proof_cta',
      },
      responseTemplates: {
        price_objection: 'Curious whether this pays for itself? Let me run the numbers for your team size.',
        confusion: 'Looks like you\'re weighing your options. Can I answer a quick question?',
        general_hesitation: 'Companies like yours typically see significant results. Want to learn more?',
      },
    });

    return {
      success: true,
      data: {
        journeyId: body.journeyId,
        segmentsGenerated: Object.keys(results).length,
        slotsPerSegment: Object.keys(results[Object.keys(results)[0]] || {}).length,
      },
    };
  });

  // Regenerate a single slot
  app.post('/slot', async (request, reply) => {
    const body = z.object({
      slotContentId: z.string().uuid(),
      journeyId: z.string().uuid(),
      slotType: z.string(),
      context: z.string().optional(),
    }).parse(request.body);

    const journey = await db.query.journeys.findFirst({
      where: eq(journeys.id, body.journeyId),
    });

    if (!journey) {
      return reply.status(404).send({ error: 'Journey not found' });
    }

    const brandKit = journey.brandKit as Record<string, unknown>;
    const slotName = SLOT_NAMES[body.slotType as SlotType] || body.slotType;

    const response = await gateway.complete({
      useCase: 'funnel_generation',
      systemPrompt: `Regenerate the "${slotName}" slot for a B2B landing page.
Tone: ${brandKit?.tone || 'professional'}
${body.context ? `Additional context: ${body.context}` : ''}

Respond with JSON: {"text": "content", "imageUrl": "optional", "config": {}}`,
      messages: [
        { role: 'user', content: `Regenerate the ${slotName} slot with fresh, compelling content.` },
      ],
      maxTokens: 512,
      temperature: 0.8,
      stream: false,
      metadata: { journeyId: body.journeyId, customerId: journey.creatorId },
    });

    try {
      const content = JSON.parse(response.content);

      await db.update(slotContents)
        .set({ content, updatedAt: new Date() })
        .where(eq(slotContents.id, body.slotContentId));

      return { success: true, data: { content, model: response.modelUsed } };
    } catch {
      return reply.status(500).send({ error: 'Failed to parse regenerated content' });
    }
  });
}
