#!/usr/bin/env node
// Measure FetchLayer X (Twitter) Search freshness and response time.
// Zero dependencies, Node 18+.
//
//   export FETCHLAYER_API_KEY=...            # free key: https://fetchlayer.dev/signin
//   node bench/freshness.mjs                 # 4 queries x 5 rounds = 20 calls (20 credits)
//   node bench/freshness.mjs --rounds 10 --interval 3 --queries "news,the,love,good" --json out.json
//
// For each Latest-tab search it records:
//   - newest result age: response received - createdAt of the newest tweet returned
//     (createdAt has 1 s resolution, so ages are whole-second accurate)
//   - response time: request sent -> full JSON body received, on your network
// Calls are sequential, one at a time, with --interval seconds between them.

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const KEY = process.env.FETCHLAYER_API_KEY;
if (!KEY) {
  console.error('Set FETCHLAYER_API_KEY (free key: https://fetchlayer.dev/signin)');
  process.exit(1);
}
const BASE = args.base ?? 'https://api.fetchlayer.dev/twitter';
const QUERIES = (args.queries ?? 'news,the,love,good').split(',').map((q) => q.trim()).filter(Boolean);
const ROUNDS = Number(args.rounds ?? 5);
const INTERVAL_S = Number(args.interval ?? 3);
const COUNT = Number(args.count ?? 20);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (xs, p) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};

const samples = [];
const startedAt = new Date();
for (let round = 0; round < ROUNDS; round++) {
  for (const query of QUERIES) {
    if (samples.length) await sleep(INTERVAL_S * 1000);
    const t0 = Date.now();
    let status = 0;
    let body = null;
    try {
      const res = await fetch(`${BASE}/search`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, product: 'Latest', count: COUNT, timeoutMs: 30000 }),
      });
      status = res.status;
      body = await res.json().catch(() => null);
    } catch (e) {
      status = -1;
    }
    const t1 = Date.now();
    const tweets = Array.isArray(body?.tweets) ? body.tweets : [];
    const times = tweets.map((t) => Date.parse(t.createdAt)).filter(Number.isFinite);
    const newest = times.length ? Math.max(...times) : null;
    const sample = {
      at: new Date(t0).toISOString(),
      query,
      status,
      code: body?.code ?? null,
      items: tweets.length,
      responseMs: t1 - t0,
      newestAgeS: newest === null ? null : Math.max(0, (t1 - newest) / 1000),
    };
    samples.push(sample);
    console.log(
      `${sample.at}  ${String(status).padEnd(3)} ${query.padEnd(10)} items=${String(sample.items).padStart(3)}  response=${sample.responseMs} ms  newest age=${sample.newestAgeS ?? '-'} s`,
    );
  }
}

const ok = samples.filter((s) => s.status === 200 && s.items > 0);
const ages = ok.map((s) => s.newestAgeS);
const rts = samples.filter((s) => s.status === 200).map((s) => s.responseMs);
const summary = {
  window: `${startedAt.toISOString()} .. ${new Date().toISOString()}`,
  calls: samples.length,
  ok200: samples.filter((s) => s.status === 200).length,
  withTweets: ok.length,
  errors: samples.filter((s) => s.status !== 200).map((s) => `${s.status} ${s.code ?? ''}`.trim()),
  newestAgeS: { n: ages.length, p50: pct(ages, 50), p95: pct(ages, 95), max: ages.length ? Math.max(...ages) : null },
  responseMs: { n: rts.length, p50: pct(rts, 50), p95: pct(rts, 95), max: rts.length ? Math.max(...rts) : null },
};
console.log('\n' + JSON.stringify(summary, null, 2));
if (args.json) {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(args.json, JSON.stringify({ summary, samples }, null, 2));
}
