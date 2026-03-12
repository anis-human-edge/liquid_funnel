import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import type { LLMRequest, LLMResponse, LLMMessage } from '@liquid/shared';
import { ModelRouter } from './router';
import type { LLMProviderConfig } from './types';

export class LLMGateway {
  private anthropic: Anthropic;
  private openai: OpenAI;
  private router: ModelRouter;

  constructor(config: LLMProviderConfig) {
    this.anthropic = new Anthropic({ apiKey: config.anthropic.apiKey });
    this.openai = new OpenAI({ apiKey: config.openai.apiKey });
    this.router = new ModelRouter();
  }

  async complete(request: LLMRequest): Promise<LLMResponse> {
    const mapping = this.router.getMapping(request.useCase);
    const startTime = Date.now();

    try {
      const response = await this.callProvider(
        mapping.primaryProvider,
        mapping.primaryModel,
        request,
        mapping.timeoutMs,
      );
      return {
        ...response,
        latencyMs: Date.now() - startTime,
      };
    } catch (primaryError) {
      console.warn(
        `Primary model ${mapping.primaryModel} failed for ${request.useCase}:`,
        primaryError,
      );

      try {
        const response = await this.callProvider(
          mapping.fallbackProvider,
          mapping.fallbackModel,
          request,
          mapping.timeoutMs,
        );
        return {
          ...response,
          latencyMs: Date.now() - startTime,
        };
      } catch (fallbackError) {
        console.error(
          `Fallback model ${mapping.fallbackModel} also failed for ${request.useCase}:`,
          fallbackError,
        );
        throw new Error(
          `All LLM providers failed for use case: ${request.useCase}`,
        );
      }
    }
  }

  async *stream(
    request: LLMRequest,
  ): AsyncGenerator<{ text: string; done: boolean }> {
    const mapping = this.router.getMapping(request.useCase);

    if (mapping.primaryProvider === 'anthropic') {
      yield* this.streamAnthropic(mapping.primaryModel, request);
    } else {
      yield* this.streamOpenAI(mapping.primaryModel, request);
    }
  }

  private async callProvider(
    provider: 'anthropic' | 'openai',
    model: string,
    request: LLMRequest,
    timeoutMs: number,
  ): Promise<Omit<LLMResponse, 'latencyMs'>> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      if (provider === 'anthropic') {
        return await this.callAnthropic(model, request, controller.signal);
      } else {
        return await this.callOpenAI(model, request, controller.signal);
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  private async callAnthropic(
    model: string,
    request: LLMRequest,
    signal: AbortSignal,
  ): Promise<Omit<LLMResponse, 'latencyMs'>> {
    const userMessages = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

    const response = await this.anthropic.messages.create(
      {
        model,
        max_tokens: request.maxTokens,
        temperature: request.temperature,
        system: request.systemPrompt,
        messages: userMessages,
      },
      { signal },
    );

    const textContent = response.content.find((c) => c.type === 'text');

    return {
      content: textContent?.text || '',
      modelUsed: model,
      provider: 'anthropic',
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      costUsd: this.calculateCost('anthropic', model, response.usage.input_tokens, response.usage.output_tokens),
      cacheHit: false,
    };
  }

  private async callOpenAI(
    model: string,
    request: LLMRequest,
    signal: AbortSignal,
  ): Promise<Omit<LLMResponse, 'latencyMs'>> {
    const messages: OpenAI.ChatCompletionMessageParam[] = [
      { role: 'system', content: request.systemPrompt },
      ...request.messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
    ];

    const response = await this.openai.chat.completions.create(
      {
        model,
        max_tokens: request.maxTokens,
        temperature: request.temperature,
        messages,
      },
      { signal },
    );

    return {
      content: response.choices[0]?.message?.content || '',
      modelUsed: model,
      provider: 'openai',
      inputTokens: response.usage?.prompt_tokens || 0,
      outputTokens: response.usage?.completion_tokens || 0,
      costUsd: this.calculateCost(
        'openai',
        model,
        response.usage?.prompt_tokens || 0,
        response.usage?.completion_tokens || 0,
      ),
      cacheHit: false,
    };
  }

  private async *streamAnthropic(
    model: string,
    request: LLMRequest,
  ): AsyncGenerator<{ text: string; done: boolean }> {
    const userMessages = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

    const stream = this.anthropic.messages.stream({
      model,
      max_tokens: request.maxTokens,
      temperature: request.temperature,
      system: request.systemPrompt,
      messages: userMessages,
    });

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        yield { text: event.delta.text, done: false };
      }
    }

    yield { text: '', done: true };
  }

  private async *streamOpenAI(
    model: string,
    request: LLMRequest,
  ): AsyncGenerator<{ text: string; done: boolean }> {
    const messages: OpenAI.ChatCompletionMessageParam[] = [
      { role: 'system', content: request.systemPrompt },
      ...request.messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
    ];

    const stream = await this.openai.chat.completions.create({
      model,
      max_tokens: request.maxTokens,
      temperature: request.temperature,
      messages,
      stream: true,
    });

    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content || '';
      if (text) {
        yield { text, done: false };
      }
    }

    yield { text: '', done: true };
  }

  private calculateCost(
    provider: string,
    model: string,
    inputTokens: number,
    outputTokens: number,
  ): number {
    const pricing: Record<string, { input: number; output: number }> = {
      'claude-sonnet-4-5-20250514': { input: 3.0, output: 15.0 },
      'claude-haiku-4-5-20251001': { input: 1.0, output: 5.0 },
      'gpt-4o': { input: 2.5, output: 10.0 },
      'gpt-4o-mini': { input: 0.15, output: 0.6 },
    };

    const rate = pricing[model] || { input: 3.0, output: 15.0 };
    return (inputTokens * rate.input + outputTokens * rate.output) / 1_000_000;
  }
}
