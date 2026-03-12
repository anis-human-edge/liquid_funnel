import type { LLMUseCase } from '@liquid/shared';
import type { ModelMapping } from './types';

const MODEL_MAPPINGS: ModelMapping[] = [
  {
    useCase: 'funnel_generation',
    primaryModel: 'claude-sonnet-4-5-20250514',
    primaryProvider: 'anthropic',
    fallbackModel: 'gpt-4o',
    fallbackProvider: 'openai',
    maxTokens: 4096,
    temperature: 0.7,
    timeoutMs: 60_000,
  },
  {
    useCase: 'lead_magnet',
    primaryModel: 'claude-sonnet-4-5-20250514',
    primaryProvider: 'anthropic',
    fallbackModel: 'gpt-4o',
    fallbackProvider: 'openai',
    maxTokens: 2048,
    temperature: 0.6,
    timeoutMs: 15_000,
  },
  {
    useCase: 'objection_intercept',
    primaryModel: 'claude-haiku-4-5-20251001',
    primaryProvider: 'anthropic',
    fallbackModel: 'gpt-4o-mini',
    fallbackProvider: 'openai',
    maxTokens: 512,
    temperature: 0.5,
    timeoutMs: 5_000,
  },
  {
    useCase: 'copilot_analytics',
    primaryModel: 'claude-sonnet-4-5-20250514',
    primaryProvider: 'anthropic',
    fallbackModel: 'gpt-4o',
    fallbackProvider: 'openai',
    maxTokens: 2048,
    temperature: 0.3,
    timeoutMs: 10_000,
  },
  {
    useCase: 'guardrail',
    primaryModel: 'claude-haiku-4-5-20251001',
    primaryProvider: 'anthropic',
    fallbackModel: 'gpt-4o-mini',
    fallbackProvider: 'openai',
    maxTokens: 256,
    temperature: 0.0,
    timeoutMs: 3_000,
  },
  {
    useCase: 'embedding',
    primaryModel: 'text-embedding-3-large',
    primaryProvider: 'openai',
    fallbackModel: 'text-embedding-3-small',
    fallbackProvider: 'openai',
    maxTokens: 0,
    temperature: 0,
    timeoutMs: 5_000,
  },
];

export class ModelRouter {
  getMapping(useCase: LLMUseCase): ModelMapping {
    const mapping = MODEL_MAPPINGS.find((m) => m.useCase === useCase);
    if (!mapping) {
      throw new Error(`No model mapping found for use case: ${useCase}`);
    }
    return mapping;
  }

  getAllMappings(): ModelMapping[] {
    return [...MODEL_MAPPINGS];
  }
}
