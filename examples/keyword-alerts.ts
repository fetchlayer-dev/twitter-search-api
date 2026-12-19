// Keyword alerts: watch several X (Twitter) searches and send matching tweets to a webhook
// (Slack, Discord or any URL that accepts JSON), or print them when no webhook is set.
//
//   export FETCHLAYER_API_KEY=...
//   export ALERT_WEBHOOK_URL=https://hooks.slack.com/services/...   # optional
//   npx tsx examples/keyword-alerts.ts
import { FetchLayerTwitter, type Tweet } from '@fetchlayer/twitter';

interface AlertRule {
  name: string;
  /** Any X search query: words, "phrases", OR, -exclusions, #hashtags, from:… */
  query: string;
  /** Optional extra filters on the tweet itself. */
  minFollowers?: number;
  minLikes?: number;
}

// Edit these for your brand, product or topic.
const RULES: AlertRule[] = [
  { name: 'Brand mentions', query: '"fetchlayer" -from:fetchlayer', minFollowers: 0 },
  { name: 'Product feedback', query: '"your product" (bug OR broken OR "feature request") -filter:retweets' },
  { name: 'Hiring signal', query: '"hiring" "data engineer" -filter:retweets', minFollowers: 1000 },
];

const INTERVAL_SECONDS = Number(process.env.ALERT_INTERVAL_SECONDS ?? 60);
const WEBHOOK = process.env.ALERT_WEBHOOK_URL;
const twitter = new FetchLayerTwitter();

async function notify(rule: AlertRule, t: Tweet) {
  const text = `[${rule.name}] @${t.author?.handle} (${t.author?.followersCount ?? '?'} followers): ${t.text}\n${t.url}`;
  if (!WEBHOOK) return console.log(text + '\n');
  // Slack reads `text`, Discord reads `content`; send both.
  const res = await fetch(WEBHOOK, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, content: text }),
  });
  if (!res.ok) console.error(`webhook ${res.status} for ${t.url}`);
}

const matches = (rule: AlertRule, t: Tweet) =>
  (t.author?.followersCount ?? 0) >= (rule.minFollowers ?? 0) && (t.counts?.likes ?? 0) >= (rule.minLikes ?? 0);

// One monitor per rule, all running together. Each poll of each rule is one request.
await Promise.all(
  RULES.map(async (rule) => {
    for await (const tweet of twitter.watchSearch({ query: rule.query, intervalSeconds: INTERVAL_SECONDS })) {
      if (matches(rule, tweet)) await notify(rule, tweet);
    }
  }),
);
