# FetchLayer X (Twitter) Search API: real-time tweet search

<p align="center">
<a href="https://fetchlayer.dev/twitter-scraper">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fetchlayer-dev/twitter-search-api/main/assets/banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/fetchlayer-dev/twitter-search-api/main/assets/banner-light.svg">
  <img alt="FetchLayer X Search API: real-time tweet search" src="https://raw.githubusercontent.com/fetchlayer-dev/twitter-search-api/main/assets/banner.png" width="100%">
</picture>
</a>
</p>

<p align="center">
<a href="https://fetchlayer.dev/"><picture><source media="(prefers-color-scheme: light)" srcset="https://fetchlayer.dev/api/badge/tile/requests.svg?theme=light"><img alt="FetchLayer Requests today (live)" src="https://fetchlayer.dev/api/badge/tile/requests.svg?theme=dark" width="200"></picture></a>&nbsp;
<a href="https://status.fetchlayer.dev/"><picture><source media="(prefers-color-scheme: light)" srcset="https://fetchlayer.dev/api/badge/tile/uptime.svg?theme=light"><img alt="FetchLayer Uptime, 30 days (live)" src="https://fetchlayer.dev/api/badge/tile/uptime.svg?theme=dark" width="200"></picture></a>&nbsp;
<a href="https://fetchlayer.dev/mcp"><picture><source media="(prefers-color-scheme: light)" srcset="https://fetchlayer.dev/api/badge/tile/mcp-tools.svg?theme=light"><img alt="FetchLayer MCP tools (live)" src="https://fetchlayer.dev/api/badge/tile/mcp-tools.svg?theme=dark" width="200"></picture></a>&nbsp;
<a href="https://fetchlayer.dev/documentation"><picture><source media="(prefers-color-scheme: light)" srcset="https://fetchlayer.dev/api/badge/tile/platforms.svg?theme=light"><img alt="FetchLayer Platforms (live)" src="https://fetchlayer.dev/api/badge/tile/platforms.svg?theme=dark" width="200"></picture></a>
</p>

<p align="center">
<a href="https://www.npmjs.com/package/@fetchlayer/twitter"><img alt="npm" src="https://img.shields.io/npm/v/@fetchlayer/twitter?label=%40fetchlayer%2Ftwitter"></a>&nbsp;
<a href="LICENSE"><img alt="license" src="https://img.shields.io/github/license/fetchlayer-dev/twitter-search-api"></a>&nbsp;
<a href="https://fetchlayer.dev/documentation/twitter"><img alt="docs" src="https://img.shields.io/badge/docs-fetchlayer.dev-111"></a>
</p>

A **Twitter search API** for real-time tweet search: on busy queries, the Latest tab returns posts that are seconds old, as JSON. Search X by keyword, phrase, hashtag, account or date with standard X search operators, page through results with cursors, and watch a search live, from your app or your AI agent. It is an official [FetchLayer](https://fetchlayer.dev/) client: one API key, no X developer account.

- **Real-time:** the Latest tab returns the newest posts first. [Measured](#how-real-time-is-it-measured): on busy queries the newest result was 4 s old at p50 (6 s at p95).
- **Operators:** `"exact phrase"`, `OR`, `-word`, `#hashtag`, `$cashtag`, `from:`, `to:`, `since:`, `filter:media`, … ([cookbook](#search-operators)).
- **Cursor paging, typed fields, retries, and a live monitor** in the [`@fetchlayer/twitter`](https://github.com/fetchlayer-dev/twitter-scraper-js) SDK.
- **Built for LLMs:** a ready-made `search_x` tool, an [MCP server](https://fetchlayer.dev/mcp), [AGENTS.md](AGENTS.md) and [llms.txt](llms.txt).

## Quick start

**Use it from your AI agent (no code):**

```bash
npx fetchlayer x
```

This finds Claude Code, Codex, Cursor, VS Code, Antigravity, OpenCode and Hermes on your machine, signs you up free and adds the FetchLayer MCP server to each one. Then ask your agent things like "what is X saying about our launch in the last hour?".

**Use it from code:**

```bash
npm install @fetchlayer/twitter
export FETCHLAYER_API_KEY=...   # free key, 30 requests, no card: https://fetchlayer.dev/signin
```

```ts
import { FetchLayerTwitter } from "@fetchlayer/twitter";

const twitter = new FetchLayerTwitter(); // reads FETCHLAYER_API_KEY

const { tweets, nextCursor } = await twitter.search({
  query: '"open source" -filter:retweets',
  product: "Latest", // newest first
  count: 20,
});

for (const t of tweets ?? []) {
  console.log(t.createdAt, `@${t.author?.handle}`, t.text, t.counts?.likes, t.url);
}
```

Or with `curl`:

```bash
curl -X POST https://api.fetchlayer.dev/twitter/search \
  -H "Authorization: Bearer $FETCHLAYER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query": "\"open source\" -filter:retweets", "product": "Latest", "count": 20}'
```

## How real-time is it? (measured)

Measured on 2026-12-19, 10:15–10:18 UTC, through the public API with a production key: 32 searches on the Latest tab for high-volume queries (`news`, `the`, `love`, `good`), sent one at a time.

| Metric | p50 | p95 | n |
| --- | --- | --- | --- |
| Newest result age: time from a post's `createdAt` to our response arriving, for the newest post returned | 4.0 s | 6.0 s | 32 |
| Response time: request sent → full JSON received, from our test machine | 2.0 s | 3.6 s | 32 |

All 32 searches returned results. Newest result age on busy queries shows how close to "now" the Latest tab reaches; it is not the delay for one particular post. Numbers vary with time of day, query and your network. Measure it yourself with the zero-dependency script:

```bash
export FETCHLAYER_API_KEY=...
node bench/freshness.mjs                        # 4 queries x 5 rounds = 20 requests
node bench/freshness.mjs --queries "bitcoin,ai" --rounds 10 --json results.json
```

## Recipes

Each one is a runnable file in [`examples/`](examples). Clone the repo, `npm install`, set `FETCHLAYER_API_KEY`, and run it.

| Recipe | Run | What it does |
| --- | --- | --- |
| [Live search monitor](examples/live-monitor.ts) | `npm run monitor -- '"open source"' 15` | Polls the Latest tab and prints each new tweet once (de-duplicated by id) |
| [Keyword alerts](examples/keyword-alerts.ts) | `npm run alerts` | Several searches at once; matching tweets go to a Slack/Discord webhook |
| [Operator cookbook](examples/operators.ts) | `npm run operators -- cashtag` | 18 ready-made searches; prints the X query each one became |
| [Export to CSV](examples/export-csv.ts) | `npm run export -- "#buildinpublic" 5 > tweets.csv` | Pages through a search and writes one row per tweet |
| [AI agent (Claude)](examples/ai-agent/claude.ts) | `npm run agent -- "What is X saying about Bun?"` | Gives an LLM a `search_x` tool and lets it research live posts |
| [Freshness benchmark](bench/freshness.mjs) | `npm run bench` | Reproduces the real-time numbers above, zero dependencies |

### Live search monitor

```ts
for await (const tweet of twitter.watchSearch({ query: "#buildinpublic", intervalSeconds: 15 })) {
  console.log(tweet.createdAt, tweet.url, tweet.text);
}
```

`watchSearch` polls the Latest tab, remembers the ids it has already seen and yields each new tweet once, oldest first. The first poll only marks what exists (pass `emitInitial: true` to get it too). Each poll is one request, so pick the interval you need.

### Pagination with cursors

Every list response has `nextCursor`. Send it back as `cursor`, with the same other parameters, for the next page. A null `nextCursor` means it was the last page.

```ts
const page1 = await twitter.search({ query: "postgres", product: "Latest", count: 100 });
const page2 = await twitter.search({ query: "postgres", product: "Latest", count: 100, cursor: page1.nextCursor! });

// or let the SDK follow the cursors, with a hard cap
for await (const tweet of twitter.searchTweets({ query: "postgres", product: "Latest" }, { maxPages: 5 })) { /* … */ }
```

You can also pass `maxItems` (1–500) and the API follows the pages for you in one call, for up to about 90 seconds. The last page comes whole, so slightly more than `maxItems` can arrive; if the call stops early it returns `hasMore` and `nextCursor`.

### Fuller results: `prioritize` and `partialResults`

By default a search returns the fastest answer. `prioritize: "completeness"` asks for a fuller set, which can take longer. Add `partialResults: true` (it applies only with `completeness`) and `timeoutMs` to get whatever is ready in time: `partial: true` in the response means more results are coming, and requesting the returned `nextCursor` gets them.

```ts
const res = await twitter.search({ query: "climate", product: "Latest", prioritize: "completeness", partialResults: true, timeoutMs: 20000 });
if (res.partial) { /* request res.nextCursor for the rest */ }
```

## Search operators

Type these in `query`, or use the typed parameters in the right-hand column (the response's `effectiveQuery` shows the full query it ran).

| Operator | Finds | Example | Typed parameter |
| --- | --- | --- | --- |
| `"exact phrase"` | The exact phrase | `"open source"` | |
| `OR` (upper case) | Either term | `postgres OR sqlite` | |
| `-word`, `-operator` | Excludes a word or an operator | `python -snake` | |
| `( … )` | Groups terms | `"design system" (figma OR tokens)` | |
| `#hashtag` | A hashtag | `#buildinpublic` | |
| `$cashtag` | A cashtag | `$NVDA` | |
| `@handle` | Posts containing @handle | `@vercel` | `mentioning: "vercel"` |
| `from:handle` | Posts by an account | `from:nasa` | `from: "nasa"` |
| `to:handle` | Replies to an account | `to:github` | `to: "github"` |
| `since:YYYY-MM-DD` | From that UTC day on | `since:2026-12-01` | `since` (a date means 00:00 UTC, or an ISO time) |
| `until:YYYY-MM-DD` | Before that UTC day (exclusive) | `until:2026-12-02` | `until` |
| `since_time:` / `until_time:` | Unix-seconds window | `since_time:1766100000` | `sinceTime` / `untilTime` |
| `since_id:` / `max_id:` | Newer than / up to a post id | `since_id:2134229964983853132` | `sinceId` / `maxId` |
| `filter:media` | Posts with images or video | `aurora filter:media` | `hasMedia: true` (`false` = only without) |
| `filter:images` | Posts with images | `filter:images` | `hasImages: true` |
| `filter:videos` | Posts with video (GIFs included) | `filter:videos` | `hasVideos: true` |
| `filter:replies` / `-filter:replies` | Only replies / no replies | `-filter:replies` | `excludeReplies: true` (set true to exclude) |
| `-filter:retweets`, `-filter:nativeretweets` | No reposts | `-filter:retweets` | `excludeRetweets: true` (set true to exclude) |
| `filter:quote` | Quote posts | `open source filter:quote` | |
| `quoted_tweet_id:` | Posts quoting one post | `quoted_tweet_id:20` | or `getTweetQuotes()` |

**Not supported:** `near:`, `within:`, `geocode:`, `filter:follows`, `filter:social` and `filter:trusted` are ignored, and the response carries a note saying so. A query that is empty once those are removed, or an operator with a malformed value (e.g. `since:2026-13-40`), returns `400 invalid_query`. An unknown `name:value` is searched as plain text. A query can be at most 512 characters, filters and operators included (longer is a final `400 query_too_long`). `since` must be before `until`. `query` may be empty when at least one typed filter is given.

Run any of the 18 recipes in [`examples/operators.ts`](examples/operators.ts): `npm run operators -- <name>`.

## Response fields

`search` returns `tweets` (for Top, Latest, Media and Lists) or `profiles` (for People), plus `nextCursor`, `itemCount`, `query`, `effectiveQuery` and `product`. Every tweet has:

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Tweet id as a string (too big for a JS number) |
| `createdAt` | string | UTC, as X writes it: `Sat Dec 19 10:11:21 +0000 2026` (`parseTweetDate()` turns it into a `Date`) |
| `text` / `fullText` | string | Full text, long posts included; `fullText` has `&amp;` etc. unescaped |
| `lang` | string \| null | Language X detected (BCP 47) |
| `url` | string | `https://x.com/<handle>/status/<id>` |
| `author` | object | `id`, `handle`, `name`, `followersCount`, `followingCount`, `verified`, `verifiedType`, `description`, `avatarUrl`, … |
| `counts` | object | `likes`, `reposts`, `replies`, `quotes`, `bookmarks`, `views` |
| `conversationId`, `inReplyToStatusId`, `inReplyToUserId` | string \| null | Thread and reply links |
| `isQuote`, `quotedTweet`, `isRetweet`, `retweetedTweet` | | The quoted or reposted post, one level deep |
| `media`, `mediaDetails` | array | Photos, videos and GIFs: URLs, alt text, sizes, video variants |
| `entities`, `card`, `poll`, `communityNote`, `editControl`, `possiblySensitive`, `isPromoted` | | When present |

All of them are typed in [`@fetchlayer/twitter`](https://github.com/fetchlayer-dev/twitter-scraper-js) (`Tweet`, `TwitterUser`, `SearchParams`, `SearchResponse`), generated from the [OpenAPI spec](https://fetchlayer.dev/documentation/twitter/openapi.json). Full reference: [X (Twitter) API docs](https://fetchlayer.dev/documentation/twitter).

## Using with AI agents and LLMs

[`examples/ai-agent/x-search-tool.ts`](examples/ai-agent/x-search-tool.ts) is a provider-neutral `search_x` tool: a JSON Schema plus a handler that returns one compact line per post, so a model reads many posts for few tokens. [`claude.ts`](examples/ai-agent/claude.ts) wires it into a Claude tool-use loop; the same schema works with any function-calling model.

Copy this block into your agent's instructions:

```ts
// npm i @fetchlayer/twitter   ·   export FETCHLAYER_API_KEY=...   (free key: https://fetchlayer.dev/signin)
import { FetchLayerTwitter } from "@fetchlayer/twitter";
const twitter = new FetchLayerTwitter();
const { tweets, nextCursor } = await twitter.search({ query: "your topic", product: "Latest", count: 20 });
for (const t of tweets ?? []) console.log(`${t.createdAt} @${t.author?.handle}: ${t.text} ${t.url}`);
```

- **MCP:** `npx fetchlayer x`, or connect the [FetchLayer MCP server](https://fetchlayer.dev/mcp) to any MCP client.
- **[AGENTS.md](AGENTS.md)** tells coding agents (Claude Code, Codex, Cursor, Copilot) how to use this API correctly: paging, errors, costs.
- **[llms.txt](llms.txt)** is a compact summary for LLM context.

## FAQ

**Do I need an X developer account?**
No. You need a FetchLayer API key, which is free to start (30 requests, no card) at [fetchlayer.dev/signin](https://fetchlayer.dev/signin).

**How fresh are the results?**
On the Latest tab, for busy queries, the newest result was 4 s old at p50 and 6 s at p95 in our measurement (n=32, 2026-12-19); see [the numbers and the script](#how-real-time-is-it-measured) to check for yourself.

**How do I get only new tweets since my last check?**
Use `watchSearch()`, or keep the newest id you have and pass it as `sinceId`. The Latest tab is ordered newest first.

**How much does it cost?**
Billing is per page of results: each page returned is one request credit (a call that walks several pages bills one per page). Pay as you go ($1.99 per 1,000 requests), and top-up credits never expire. See [pricing](https://fetchlayer.dev/pricing). Failed requests are not billed.

**Are there rate limits?**
There are no fixed rate limits. The shared API adapts to demand, so requests can be slower when demand is high. Guaranteed requests per second are available on dedicated enterprise plans. A 429 comes from your own account's quota or spend cap; retryable ones are retried for you.

**What happens when a search is temporarily unavailable?**
You get a `503` with `retryable: true` and a `Retry-After` header; it is not billed. The SDK waits and retries for you (`maxRetries`, default 3).

**Can I search by location?**
No. `near:`, `within:` and `geocode:` are ignored, and the response carries a note saying so.

**Is the SDK open source?**
Yes, MIT. The API itself is hosted by FetchLayer.

## Related SDKs

- [@fetchlayer/sdk](https://github.com/fetchlayer-dev/fetchlayer-js) — every platform in one typed JavaScript & TypeScript client (`npm i @fetchlayer/sdk`)
- [fetchlayer-go](https://github.com/fetchlayer-dev/fetchlayer-go) — the Go SDK, every platform (`go get github.com/fetchlayer-dev/fetchlayer-go`)
- [fetchlayer-rust](https://github.com/fetchlayer-dev/fetchlayer-rust) — the Rust SDK, every platform, async and blocking (`cargo add fetchlayer`)
- [fetchlayer-python](https://github.com/fetchlayer-dev/fetchlayer-python) — the Python SDK, every platform, sync and async (`pip install fetchlayer`)
- [@fetchlayer/twitter](https://github.com/fetchlayer-dev/twitter-scraper-js): the full X (Twitter) SDK, with profiles, followers, replies, threads, quotes and video transcripts
- [@fetchlayer/reddit](https://github.com/fetchlayer-dev/reddit-scraper-js): Reddit
- [@fetchlayer/tiktok](https://github.com/fetchlayer-dev/tiktok-scraper-js) — TikTok videos, profiles, comments, hashtags and transcripts (`npm i @fetchlayer/tiktok`)
- [@fetchlayer/youtube](https://github.com/fetchlayer-dev/youtube-scraper-js): YouTube comments and transcripts
- [@fetchlayer/appstore](https://github.com/fetchlayer-dev/appstore-scraper-js): App Store reviews
- All SDKs: [github.com/fetchlayer-dev](https://github.com/fetchlayer-dev)

## Links

[X (Twitter) search API](https://fetchlayer.dev/twitter-scraper) · [API docs](https://fetchlayer.dev/documentation/twitter) · [MCP server](https://fetchlayer.dev/mcp) · [Pricing](https://fetchlayer.dev/pricing) · [Status](https://status.fetchlayer.dev/) · [Support](https://fetchlayer.dev/contact)

Made by [FetchLayer](https://fetchlayer.dev/), the public-data API for 41 platforms.

## License

MIT © 2026 HootCodes LTD
