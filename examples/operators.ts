// X (Twitter) search operator cookbook: run any recipe by name and print what came back.
//
//   npx tsx examples/operators.ts              # list recipes
//   npx tsx examples/operators.ts viral-media  # run one (one request)
//
// Every recipe uses typed parameters of the FetchLayer search endpoint. The response's
// effectiveQuery shows the full X query those parameters became.
import { FetchLayerTwitter, type SearchParams } from '@fetchlayer/twitter';

const hoursAgo = (h: number) => Math.floor(Date.now() / 1000) - h * 3600;

export const RECIPES: Record<string, { what: string; params: SearchParams }> = {
  'exact-phrase': {
    what: 'Newest posts with an exact phrase',
    params: { query: '"open source"', product: 'Latest' },
  },
  'any-of': {
    what: 'Either keyword (OR in upper case), no reposts',
    params: { query: 'postgres OR sqlite', excludeRetweets: true, product: 'Latest' },
  },
  grouping: {
    what: 'Grouped logic: a phrase plus any of several words',
    params: { query: '"design system" (figma OR storybook OR tokens)', product: 'Latest' },
  },
  'exclude-words': {
    what: 'A keyword without unwanted words',
    params: { query: 'python -snake -monty', product: 'Latest' },
  },
  hashtag: {
    what: 'A hashtag, original posts only',
    params: { query: '#buildinpublic', excludeReplies: true, excludeRetweets: true, product: 'Latest' },
  },
  cashtag: {
    what: 'A stock or crypto cashtag',
    params: { query: '$NVDA', excludeRetweets: true, product: 'Latest' },
  },
  'from-account': {
    what: 'Posts by one account in the last 7 days',
    params: { from: 'nasa', sinceTime: hoursAgo(24 * 7), product: 'Latest' },
  },
  'replies-to': {
    what: 'Replies sent to an account (customer-support view)',
    params: { to: 'github', product: 'Latest' },
  },
  mentions: {
    what: 'Posts mentioning an account, not by it',
    params: { mentioning: 'vercel', query: '-from:vercel', product: 'Latest' },
  },
  'last-hour': {
    what: 'A topic in the last hour only',
    params: { query: 'bitcoin', sinceTime: hoursAgo(1), product: 'Latest' },
  },
  'date-range': {
    what: 'A fixed UTC date range (since inclusive, until exclusive)',
    params: { query: 'world cup', since: '2026-06-11', until: '2026-06-12', product: 'Top' },
  },
  'media-only': {
    what: 'Posts with images or video',
    params: { query: 'aurora', hasMedia: true, product: 'Latest' },
  },
  'video-only': {
    what: 'Posts with video (GIFs included)',
    params: { query: 'rocket launch', hasVideos: true, product: 'Top' },
  },
  'quote-posts': {
    what: 'Quote posts about a topic',
    params: { query: 'open source filter:quote', product: 'Latest' },
  },
  'quotes-of-a-post': {
    what: 'Posts quoting one specific post',
    params: { query: 'quoted_tweet_id:20', product: 'Latest' },
  },
  'newer-than-id': {
    what: 'Only posts newer than a post id you already have (incremental sync)',
    params: { query: 'news', sinceId: '2000000000000000000', product: 'Latest' },
  },
  people: {
    what: 'Accounts (profiles) matching a keyword',
    params: { query: 'data engineer', product: 'People' },
  },
  completeness: {
    what: 'A fuller result set, returning whatever is ready within 20 s',
    params: { query: 'climate', product: 'Latest', prioritize: 'completeness', partialResults: true, timeoutMs: 20000 },
  },
};

const name = process.argv[2];
if (!name || !RECIPES[name]) {
  console.log('Recipes:\n' + Object.entries(RECIPES).map(([k, r]) => `  ${k.padEnd(16)} ${r.what}`).join('\n'));
  process.exit(name ? 1 : 0);
}

const twitter = new FetchLayerTwitter();
const res = await twitter.search({ count: 10, ...RECIPES[name].params });
console.log(`effectiveQuery: ${res.effectiveQuery ?? res.query}`);
if (res.partial) console.log('partial: true (more results are coming; request nextCursor to get them)');
for (const t of res.tweets ?? []) console.log(`- @${t.author?.handle} ${t.createdAt}: ${t.text?.replace(/\s+/g, ' ').slice(0, 120)}`);
for (const p of res.profiles ?? []) console.log(`- @${p.handle} (${p.followersCount} followers): ${p.description ?? ''}`);
console.log(`nextCursor: ${res.nextCursor ?? 'none'}`);
