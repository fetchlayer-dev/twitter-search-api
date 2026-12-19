// A provider-neutral "search_x" tool for LLM agents.
// The JSON Schema works with Claude, OpenAI-style function calling, MCP servers and most agent frameworks.
import { FetchLayerTwitter, parseTweetDate } from '@fetchlayer/twitter';

export const searchXTool = {
  name: 'search_x',
  description:
    'Search recent posts on X (Twitter). Returns up to `limit` posts with author, time, text, engagement counts and URL. ' +
    'Use product "Latest" for the newest posts (real-time), "Top" for the most engaged. ' +
    'The query accepts X search syntax such as "exact phrase", OR, -word, #hashtag, from:handle, since:YYYY-MM-DD and -filter:retweets.',
  input_schema: {
    type: 'object' as const,
    properties: {
      query: { type: 'string', description: 'X search query, at most 512 characters.' },
      product: { type: 'string', enum: ['Latest', 'Top'], description: 'Latest = newest first; Top = most engaged.' },
      limit: { type: 'integer', minimum: 1, maximum: 50, description: 'How many posts to return (default 20).' },
    },
    required: ['query'],
    additionalProperties: false,
  },
};

export interface SearchXInput {
  query: string;
  product?: 'Latest' | 'Top';
  limit?: number;
}

const twitter = new FetchLayerTwitter(); // reads FETCHLAYER_API_KEY

/** Runs the tool and returns compact text an LLM can read cheaply (one line per post). */
export async function runSearchX(input: SearchXInput): Promise<string> {
  const limit = Math.min(Math.max(input.limit ?? 20, 1), 50);
  const res = await twitter.search({ query: input.query, product: input.product ?? 'Latest', count: limit });
  const tweets = (res.tweets ?? []).slice(0, limit);
  if (!tweets.length) return `No posts found for ${JSON.stringify(input.query)}.`;
  return tweets
    .map((t) => {
      const when = parseTweetDate(t.createdAt)?.toISOString() ?? '';
      const text = (t.fullText ?? t.text ?? '').replace(/\s+/g, ' ');
      return `${when} @${t.author?.handle} (${t.author?.followersCount ?? '?'} followers) likes=${t.counts?.likes ?? 0} reposts=${t.counts?.reposts ?? 0}: ${text} <${t.url}>`;
    })
    .join('\n');
}
