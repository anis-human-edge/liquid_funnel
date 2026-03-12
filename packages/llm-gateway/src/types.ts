import type { LLMUseCase } from '@liquid/shared';

export interface LLMProviderConfig {
  anthropic: {
    apiKey: string;
    defaultModel: string;
  };
  openai: {
    apiKey: string;
    defaultModel: string;
  };
}

export interface ModelMapping {
  useCase: LLMUseCase;
  primaryModel: string;
  primaryProvider: 'anthropic' | 'openai';
  fallbackModel: string;
  fallbackProvider: 'anthropic' | 'openai';
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  cacheHit: boolean;
}
