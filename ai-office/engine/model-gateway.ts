import { anthropic } from '@ai-sdk/anthropic';
import type { ModelConfig, TaskType } from '@/types/agent';

// Model selection based on task type
const MODEL_MAP: Record<TaskType, ModelConfig> = {
  strategic_analysis: {
    model: 'claude-opus-5-5',
    maxTokens: 8192,
    temperature: 0.7,
    reasoning: 'Complex reasoning requires most capable model',
  },
  code_development: {
    model: 'claude-sonnet-5-5',
    maxTokens: 8192,
    temperature: 0.3,
    reasoning: 'Code needs precision and speed balance',
  },
  research_web: {
    model: 'claude-sonnet-5-5',
    maxTokens: 8192,
    temperature: 0.5,
    reasoning: 'Web research needs good comprehension with speed',
  },
  document_writing: {
    model: 'claude-sonnet-5-5',
    maxTokens: 8192,
    temperature: 0.6,
    reasoning: 'Document writing needs quality and coherence',
  },
  data_analysis: {
    model: 'claude-sonnet-5-5',
    maxTokens: 4096,
    temperature: 0.3,
    reasoning: 'Data analysis needs precision',
  },
  market_research: {
    model: 'claude-sonnet-5-5',
    maxTokens: 8192,
    temperature: 0.5,
    reasoning: 'Market research needs good synthesis',
  },
  design_creative: {
    model: 'claude-sonnet-5-5',
    maxTokens: 4096,
    temperature: 0.8,
    reasoning: 'Creative tasks benefit from higher temperature',
  },
  sales_strategy: {
    model: 'claude-sonnet-5-5',
    maxTokens: 4096,
    temperature: 0.6,
    reasoning: 'Sales strategy needs quality reasoning',
  },
  quality_review: {
    model: 'claude-sonnet-5-5',
    maxTokens: 4096,
    temperature: 0.2,
    reasoning: 'Quality review needs consistency and low hallucination',
  },
  classification: {
    model: 'claude-haiku-5-5',
    maxTokens: 1024,
    temperature: 0.1,
    reasoning: 'Classification needs speed and low cost',
  },
  quick_response: {
    model: 'claude-haiku-5-5',
    maxTokens: 2048,
    temperature: 0.5,
    reasoning: 'Quick responses need speed',
  },
  verification: {
    model: 'claude-sonnet-5-5',
    maxTokens: 4096,
    temperature: 0.1,
    reasoning: 'Verification needs high precision',
  },
};

export function selectModel(taskType: TaskType): ModelConfig {
  return MODEL_MAP[taskType] ?? MODEL_MAP.quick_response;
}

export function getAnthropicModel(modelId: string) {
  // Map to actual Anthropic model IDs
  const modelMapping: Record<string, string> = {
    'claude-opus-5-5': 'claude-opus-4-5',      // Use latest available
    'claude-sonnet-5-5': 'claude-sonnet-4-5',
    'claude-haiku-5-5': 'claude-haiku-4-5',
  };
  const resolvedId = modelMapping[modelId] ?? 'claude-sonnet-4-5';
  return anthropic(resolvedId);
}

// Daily cost tracking (in-memory, persisted to DB periodically)
let dailyCost = 0;
const DAILY_HARD_LIMIT_USD = 50;

export function trackCost(costUsd: number): void {
  dailyCost += costUsd;
}

export function getDailyCost(): number {
  return dailyCost;
}

export function isOverDailyLimit(): boolean {
  return dailyCost >= DAILY_HARD_LIMIT_USD;
}

export function resetDailyCost(): void {
  dailyCost = 0;
}

// Estimate cost (approximate, based on public pricing)
export function estimateCost(model: string, inputTokens: number, outputTokens: number): number {
  // Approximate 2026 pricing (MTok = per million tokens)
  const pricing: Record<string, { input: number; output: number }> = {
    'claude-opus-5-5': { input: 15, output: 75 },
    'claude-sonnet-5-5': { input: 3, output: 15 },
    'claude-haiku-5-5': { input: 0.25, output: 1.25 },
  };
  const p = pricing[model] ?? pricing['claude-sonnet-5-5'];
  return (inputTokens / 1_000_000) * p.input + (outputTokens / 1_000_000) * p.output;
}
