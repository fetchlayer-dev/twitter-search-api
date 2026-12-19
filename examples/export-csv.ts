// Export an X (Twitter) search to CSV.
//
//   npx tsx examples/export-csv.ts "#buildinpublic -filter:retweets" 5 > tweets.csv
//
// Arguments: query, max pages (default 3; each page is one request, up to `count` tweets).
import { FetchLayerTwitter, parseTweetDate, type Tweet } from '@fetchlayer/twitter';

const query = process.argv[2] ?? '#buildinpublic -filter:retweets';
const maxPages = Number(process.argv[3] ?? 3);

const COLUMNS: Array<[string, (t: Tweet) => unknown]> = [
  ['id', (t) => t.id],
  ['created_at', (t) => parseTweetDate(t.createdAt)?.toISOString()],
  ['author_handle', (t) => t.author?.handle],
  ['author_name', (t) => t.author?.name],
  ['author_followers', (t) => t.author?.followersCount],
  ['author_verified', (t) => t.author?.verified],
  ['text', (t) => t.fullText ?? t.text],
  ['lang', (t) => t.lang],
  ['likes', (t) => t.counts?.likes],
  ['reposts', (t) => t.counts?.reposts],
  ['replies', (t) => t.counts?.replies],
  ['quotes', (t) => t.counts?.quotes],
  ['bookmarks', (t) => t.counts?.bookmarks],
  ['views', (t) => t.counts?.views],
  ['is_reply', (t) => Boolean(t.inReplyToStatusId)],
  ['is_quote', (t) => t.isQuote],
  ['is_retweet', (t) => t.isRetweet],
  ['media_count', (t) => (Array.isArray(t.media) ? t.media.length : 0)],
  ['url', (t) => t.url],
];

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const twitter = new FetchLayerTwitter();
process.stdout.write(COLUMNS.map(([name]) => name).join(',') + '\n');

let rows = 0;
for await (const tweet of twitter.searchTweets({ query, product: 'Latest', count: 100 }, { maxPages })) {
  process.stdout.write(COLUMNS.map(([, get]) => cell(get(tweet))).join(',') + '\n');
  rows++;
}
console.error(`${rows} tweets written`);
