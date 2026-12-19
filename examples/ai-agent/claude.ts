// AI-agent recipe: give Claude a real-time X (Twitter) search tool and ask a question.
//
//   export FETCHLAYER_API_KEY=...      # https://fetchlayer.dev/signin
//   ant auth login                     # or: export ANTHROPIC_API_KEY=...
//   npx tsx examples/ai-agent/claude.ts "What are people on X saying about Bun 2 in the last hour?"
//
// Prefer no code? `npx fetchlayer x` adds the FetchLayer MCP server to Claude Code, Cursor, Codex and others.
import Anthropic from '@anthropic-ai/sdk';
import { runSearchX, searchXTool, type SearchXInput } from './x-search-tool';

const question = process.argv[2] ?? 'What are developers on X saying about TypeScript right now? Summarize the main themes with links.';

const client = new Anthropic();
const tools: Anthropic.Tool[] = [searchXTool];
const messages: Anthropic.MessageParam[] = [{ role: 'user', content: question }];

for (let turn = 0; turn < 8; turn++) {
  const response = await client.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    output_config: { effort: 'medium' },
    system: `Today is ${new Date().toISOString()}. Use search_x for anything about what is happening on X; cite post URLs.`,
    tools,
    messages,
  });

  if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
    console.error(`Stopped: ${response.stop_reason}`);
    break;
  }

  messages.push({ role: 'assistant', content: response.content });
  const calls = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use');

  if (calls.length === 0) {
    for (const block of response.content) if (block.type === 'text') console.log(block.text);
    break;
  }

  // Run every tool call of this turn, then return all results in one user message.
  const results: Anthropic.ToolResultBlockParam[] = await Promise.all(
    calls.map(async (call) => {
      try {
        console.error(`search_x ${JSON.stringify(call.input)}`);
        return { type: 'tool_result' as const, tool_use_id: call.id, content: await runSearchX(call.input as SearchXInput) };
      } catch (err) {
        return { type: 'tool_result' as const, tool_use_id: call.id, content: String(err), is_error: true };
      }
    }),
  );
  messages.push({ role: 'user', content: results });
}
