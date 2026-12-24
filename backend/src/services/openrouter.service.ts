import { env } from '../config/env';
import { logger } from '../utils/logger';

const TIMEOUT_MS = 25000;

export interface ChatTurn {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function extractContent(payload: {
  choices?: Array<{ message?: { content?: unknown; reasoning?: unknown } }>;
}): string {
  const message = payload.choices?.[0]?.message;
  if (!message) return '';
  if (typeof message.content === 'string' && message.content.trim()) {
    return message.content.trim();
  }
  if (Array.isArray(message.content)) {
    return message.content
      .map((part) => (typeof part === 'string' ? part : typeof (part as { text?: string }).text === 'string' ? (part as { text: string }).text : ''))
      .join('\n')
      .trim();
  }
  if (typeof message.reasoning === 'string' && message.reasoning.trim()) {
    return message.reasoning.trim();
  }
  return '';
}

export function openRouterModelChain() {
  return [
    env.OPENROUTER_MODEL || env.AI_MODEL,
    'openrouter/free',
    'nvidia/nemotron-3.5-lightning:free',
    'google/gemma-4-31b-it:free',
    'google/gemma-4-26b-a4b-it:free',
  ].filter((value, index, all) => value && all.indexOf(value) === index);
}

export async function completeChat(
  messages: ChatTurn[],
  options?: { json?: boolean; maxTokens?: number }
): Promise<{ text: string; model: string }> {
  if (!env.isOpenRouterConfigured) {
    throw new Error('OpenRouter API key is not configured');
  }

  let lastError = 'OpenRouter request failed';

  for (const model of openRouterModelChain()) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': env.corsOrigins[0] || 'http://localhost:3001',
          'X-Title': 'WaterWatch AI',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.3,
          max_tokens: options?.maxTokens ?? 900,
          reasoning: { exclude: true },
          ...(options?.json ? { response_format: { type: 'json_object' } } : {}),
        }),
      });

      const payload = (await response.json()) as {
        error?: { message?: string };
        choices?: Array<{ message?: { content?: unknown; reasoning?: unknown } }>;
        model?: string;
      };

      if (!response.ok) {
        lastError = payload.error?.message || `OpenRouter request failed with status ${response.status}`;
        logger.warn('OpenRouter API error', model, response.status, lastError);
        if (response.status === 402 || /free-models-per-day|never purchased credits/i.test(lastError)) {
          break;
        }
        continue;
      }

      const text = extractContent(payload);
      if (text) return { text, model: payload.model || model };
      lastError = 'OpenRouter returned an empty response';
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'OpenRouter request failed';
      logger.warn('OpenRouter request error', model, lastError);
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(lastError);
}
