import type {
  LanguageModelV4,
  LanguageModelV4Content,
  LanguageModelV4Prompt,
  LanguageModelV4StreamPart,
  LanguageModelV4Usage,
} from '@ai-sdk/provider';

/**
 * A fake language model, used when no API key is set.
 * It implements the same interface as a real provider, so the rest of the app
 * runs the exact same code path in demo mode and in real mode.
 * It follows simple rules. It is NOT an AI model.
 */
export interface DemoReply {
  text?: string;
  toolCalls?: Array<{ name: string; input: unknown }>;
}

const usage: LanguageModelV4Usage = {
  inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 0, text: 0, reasoning: 0 },
};

export function lastUserText(prompt: LanguageModelV4Prompt): string {
  const message = prompt.findLast((m) => m.role === 'user');
  if (!message || message.role !== 'user') return '';
  return message.content.map((p) => (p.type === 'text' ? p.text : '')).join(' ');
}

export function systemText(prompt: LanguageModelV4Prompt): string {
  return prompt.map((m) => (m.role === 'system' ? m.content : '')).join('\n');
}

/** Tool results the model has received since the last user message. */
export function toolResults(prompt: LanguageModelV4Prompt) {
  const start = prompt.findLastIndex((m) => m.role === 'user');
  return prompt.slice(start + 1).flatMap((m) =>
    m.role === 'tool'
      ? m.content.flatMap((p) =>
          p.type === 'tool-result'
            ? [{ name: p.toolName, value: 'value' in p.output ? p.output.value : null }]
            : [],
        )
      : [],
  );
}

export function createDemoModel(
  reply: (prompt: LanguageModelV4Prompt) => DemoReply,
  delayMs = 22,
): LanguageModelV4 {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const build = (prompt: LanguageModelV4Prompt) => {
    const { text, toolCalls = [] } = reply(prompt);
    const calls = toolCalls.map((c) => ({
      type: 'tool-call' as const,
      toolCallId: `demo-${crypto.randomUUID()}`,
      toolName: c.name,
      input: JSON.stringify(c.input),
    }));
    const finishReason = {
      unified: calls.length ? ('tool-calls' as const) : ('stop' as const),
      raw: undefined,
    };
    return { text, calls, finishReason };
  };

  return {
    specificationVersion: 'v4',
    provider: 'demo',
    modelId: 'demo',
    supportedUrls: {},

    async doGenerate({ prompt }) {
      const { text, calls, finishReason } = build(prompt);
      const content: LanguageModelV4Content[] = [...calls];
      if (text) content.unshift({ type: 'text', text });
      await sleep(400);
      return { content, finishReason, usage, warnings: [] };
    },

    async doStream({ prompt, abortSignal }) {
      const { text, calls, finishReason } = build(prompt);
      const stream = new ReadableStream<LanguageModelV4StreamPart>({
        async start(controller) {
          controller.enqueue({ type: 'stream-start', warnings: [] });
          await sleep(350);
          if (text) {
            controller.enqueue({ type: 'text-start', id: 't1' });
            for (const word of text.match(/\S+\s*/g) ?? []) {
              if (abortSignal?.aborted) break;
              controller.enqueue({ type: 'text-delta', id: 't1', delta: word });
              await sleep(delayMs);
            }
            controller.enqueue({ type: 'text-end', id: 't1' });
          }
          for (const call of calls) {
            controller.enqueue({ type: 'tool-input-start', id: call.toolCallId, toolName: call.toolName });
            controller.enqueue({ type: 'tool-input-delta', id: call.toolCallId, delta: call.input });
            controller.enqueue({ type: 'tool-input-end', id: call.toolCallId });
            await sleep(350);
            controller.enqueue(call);
          }
          controller.enqueue({ type: 'finish', finishReason, usage });
          controller.close();
        },
      });
      return { stream };
    },
  };
}
