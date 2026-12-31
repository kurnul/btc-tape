import { get, send } from '../lib.mjs';
// seconds per candle, number of candles, Kraken interval in minutes
const R = { '1h': [60, 60, 1], '24h': [300, 288, 5], '7d': [3600, 168, 60], '30d': [21600, 120, 240], '1y': [86400, 365, 1440] };
const CB = 'https://api.exchange.coinbase.com/products/BTC-USD';
async function coinbase([g, n]) {
  const end = Math.ceil(Date.now() / 1000 / g) * g, parts = [];
  for (let e = end, left = n; left > 0; left -= 290, e -= 290 * g) {
    const k = Math.min(left, 290); parts.push(get(`${CB}/candles?granularity=${g}&start=${new Date((e - k * g) * 1000).toISOString()}&end=${new Date(e * 1000).toISOString()}`));
  }
  const m = new Map(); for (const p of await Promise.all(parts)) for (const [t, , , , c] of p) m.set(t, c);
  return [...m].sort((a, b) => a[0] - b[0]);
}
async function kraken([g, n, i]) {
  const j = await get(`https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=${i}`);
  return j.result[Object.keys(j.result).find(k => k !== 'last')].filter(r => r[0] > Date.now() / 1000 - g * n).map(r => [r[0], +r[4]]);
}
async function stats() {
  try { const s = await get(CB + '/stats'); return { p: +s.last, o: +s.open, h: +s.high, l: +s.low, v: +s.volume, src: 'Coinbase' }; }
  catch { const t = Object.values((await get('https://api.kraken.com/0/public/Ticker?pair=XBTUSD')).result)[0]; const c = await kraken(R['24h']); return { p: +t.c[0], o: c[0][1], h: +t.h[1], l: +t.l[1], v: +t.v[1], src: 'Kraken' }; }
}
export default async function handler(req, res) {
  const k = R[req.query.r] ? req.query.r : '24h';
  try {
    const [c, s] = await Promise.all([coinbase(R[k]).then(c => { if (c.length < 10) throw 0; return c; }).catch(() => kraken(R[k])), stats()]);
    send(res, { at: Date.now(), r: k, c, s }, k === '1h' ? 4 : k === '24h' ? 10 : 60, 300);
  } catch (e) { console.error(String(e)); res.setHeader('Cache-Control', 'no-store'); res.status(502).json({ error: 'Price source unavailable' }); }
}
