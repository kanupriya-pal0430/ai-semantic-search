import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import type { LanguageModel } from 'ai';

export const isDemo = !process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY;

/** Picks a real model if a key is set, otherwise the demo model. Server only. */
export function getModel(demoModel: LanguageModel): LanguageModel {
  if (process.env.OPENAI_API_KEY) return openai(process.env.AI_MODEL || 'gpt-5.4-mini');
  if (process.env.ANTHROPIC_API_KEY) return anthropic(process.env.AI_MODEL || 'claude-haiku-5-5');
  return demoModel;
}
