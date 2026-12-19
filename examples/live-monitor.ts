// Live X (Twitter) search monitor: poll the Latest tab, print each new tweet once.
//
//   export FETCHLAYER_API_KEY=...        # free key: https://fetchlayer.dev/signin
//   npx tsx examples/live-monitor.ts '"open source" -filter:retweets' 15
//
// Each poll is one request (one credit). At 15 s that is 240 requests an hour: pick the interval you need.
import { FetchLayerTwitter, parseTweetDate } from '@fetchlayer/twitter';

const query = process.argv[2] ?? 'typescript -filter:retweets';
const intervalSeconds = Number(process.argv[3] ?? 15);

const twitter = new FetchLayerTwitter(); // reads FETCHLAYER_API_KEY
const stop = new AbortController();
process.on('SIGINT', () => stop.abort());

console.log(`Watching "${query}" every ${intervalSeconds}s. Ctrl+C to stop.`);

try {
  for await (const tweet of twitter.watchSearch({ query, intervalSeconds, signal: stop.signal })) {
    const posted = parseTweetDate(tweet.createdAt);
    const ageS = posted ? Math.round((Date.now() - posted.getTime()) / 1000) : '?';
    console.log(`[${ageS}s old] @${tweet.author?.handle}: ${tweet.text?.replace(/\s+/g, ' ').slice(0, 140)}`);
    console.log(`           ${tweet.url}`);
  }
} catch (err) {
  if (!stop.signal.aborted) throw err;
}
