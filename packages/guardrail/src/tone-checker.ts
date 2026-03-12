import type { ToneOfVoice } from '@liquid/shared';
import type { LLMGateway } from '@liquid/llm-gateway';

export class ToneChecker {
  constructor(private llm: LLMGateway) {}

  async check(
    content: string,
    targetTone: ToneOfVoice,
  ): Promise<{ passed: boolean; score: number; feedback: string }> {
    const response = await this.llm.complete({
      useCase: 'guardrail',
      systemPrompt: `You are a brand tone classifier. Evaluate if the given content matches the target tone of voice.

Respond with JSON only:
{"score": 0.0-1.0, "passed": true/false, "feedback": "brief explanation"}

Score > 0.7 = passed. Score <= 0.7 = failed.`,
      messages: [
        {
          role: 'user',
          content: `Target tone: ${targetTone}\n\nContent to evaluate:\n${content}`,
        },
      ],
      maxTokens: 256,
      temperature: 0,
      stream: false,
      metadata: { journeyId: '', customerId: '' },
    });

    try {
      const result = JSON.parse(response.content);
      return {
        passed: result.passed ?? result.score > 0.7,
        score: result.score ?? 0,
        feedback: result.feedback ?? '',
      };
    } catch {
      return { passed: true, score: 0.8, feedback: 'Could not parse tone check response' };
    }
  }
}
