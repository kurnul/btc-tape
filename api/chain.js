import { get, send } from '../lib.mjs';
const M = 'https://mempool.space/api';
export default async function handler(req, res) {
  const [blocks, fees, diff, hash, pool, fng] = (await Promise.allSettled([
    get(M + '/v1/blocks'), get(M + '/v1/fees/recommended'), get(M + '/v1/difficulty-adjustment'), get(M + '/v1/mining/hashrate/3d'), get(M + '/mempool'), get('https://api.alternative.me/fng/?limit=1'),
  ])).map(r => r.status === 'fulfilled' ? r.value : null);
  if (!blocks && !fng) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({ error: 'Network source unavailable' }); }
  send(res, {
    at: Date.now(),
    blocks: (blocks || []).slice(0, 7).map(b => ({ h: b.height, t: b.timestamp, n: b.tx_count, w: b.weight, pool: b.extras?.pool?.name || '', fee: b.extras?.medianFee ?? null, r: b.extras?.reward ?? null })),
    fees: fees && { fast: fees.fastestFee, hour: fees.hourFee, eco: fees.economyFee },
    diff: diff && { pct: diff.difficultyChange, left: diff.remainingBlocks, at: diff.estimatedRetargetDate, done: diff.progressPercent },
    hash: hash?.currentHashrate ?? null, pool: pool && { n: pool.count, v: pool.vsize },
    fng: fng?.data?.[0] ? { v: +fng.data[0].value, k: fng.data[0].value_classification } : null,
  }, 15, 300);
}
