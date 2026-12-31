// The broadcast. Time is cut into three-minute slots; each slot is written once and every visitor plays the same one against the same clock.
import { read, write, shelf, voiced } from '../voice/store.mjs';
import { line, headline, SRC } from '../public/lines.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
export const SLOT = 180;
const HOST = process.env.NEWS_ORIGIN || 'https://bitcoinnewsnetwork.fun', wait = ms => new Promise(r => setTimeout(r, ms));
let BANK; const bank = () => BANK ??= JSON.parse(readFileSync(join(process.cwd(), 'public/voice/index.json'), 'utf8'));
const json = u => fetch(HOST + u, { signal: AbortSignal.timeout(9000) }).then(r => { if (!r.ok) throw new Error(u + r.status); return r.json(); });
const PROMO = /mining program|cloud mining|presale|registration bonus|sponsored|earn \$?\d|investors use|best crypto to buy/i;
const tenth = v => Math.min(999, Math.round(Math.abs(v) * 10)), ud = v => v > 0 ? 'u' : 'd';
async function build(n) {
  const fresh = Date.now() < n * SLOT * 1000 - 12e3;   // a slot that is still ahead of us has time to record new stories
  const [news, day, week, chain, prev] = await Promise.all([json('/api/news'), json('/api/market?r=24h').catch(() => null), json('/api/market?r=7d').catch(() => null), json('/api/chain').catch(() => null), read('show:' + (n - 1))]);
  const P = day?.s.p, at = ms => { const t = ms / 1000; for (const [m, g] of [[day, 300], [week, 3600]]) { const c = m?.c; if (!c?.length || t < c[0][0]) continue; let v = c[0][1]; for (const k of c) if (k[0] + g <= t) v = k[1]; return v; } return null; };
  const until = Date.now() + (fresh ? 34e3 : 15e3); let made = 0;
  const say = async (k, t) => { const b = bank()[k]; if (b && (!t || b.t === t)) return { k, t: t || line(k), d: b.d ?? b, f: 1 }; const text = t || line(k); if (!text) return null; const h = await shelf(k); if (h && h.t === text) return { k, t: text, d: h.d }; if (Date.now() > until) return null; try { const v = await voiced(k, text); made++; return { k, t: text, d: v.d }; } catch { return null; } };
  const some = async a => (await Promise.all(a.map(k => say(k)))).filter(Boolean);
  const items = [], told = prev?.told || []; let used = 0; const GAP = .16, HOLD = .75;
  const len = l => l.reduce((a, x) => a + x.d + GAP, HOLD), add = (o, lines) => { if (!lines.length || used + len(lines) > SLOT - 1) return false; items.push({ ...o, lines }); used += len(lines); return true; };
  add({ kind: 'logo' }, await some([`top-${n % 4}`]));
  if (P && day.s.o) { const c = (P / day.s.o - 1) * 100; add({ kind: 'price' }, await some([`price-${Math.round(P / 100)}`, tenth(c) < 3 ? 'day-flat' : `day-${ud(c)}-${tenth(c)}`])); }
  const tail = []; { const b = chain?.blocks?.[0], f = chain?.fees, g = chain?.fng, M = { 'extreme fear': 'ef', fear: 'f', neutral: 'n', greed: 'g', 'extreme greed': 'eg' };
    if (n % 2 && b) tail.push([{ kind: 'block' }, await some([`block-${Math.min(59, Math.max(0, Math.round((Date.now() / 1000 - b.t) / 60)))}`, ...(f ? [`fee-${Math.min(200, Math.max(1, Math.round(f.fast)))}`] : [])])]);
    if (!(n % 2) && g) tail.push([{ kind: 'mood' }, await some([`fng-${g.v}`, `mood-${M[g.k.toLowerCase()]}`])]); tail.push([{ kind: 'logo' }, await some([`stay-${n % 3}`])]); }
  const reserve = tail.reduce((a, [, l]) => a + len(l), 0), pool = news.items.filter(x => Date.now() - x.d < 36 * 36e5 && !PROMO.test(x.t + ' ' + x.x)).slice(0, 26);
  const order = [...pool.filter(x => !told.includes(x.id)), ...told.map(id => pool.find(x => x.id === id)).filter(Boolean)], now = []; let slot = 0;
  for (const x of [...order, ...order, ...order]) {
    if (used > SLOT - reserve - 9 || slot > 11) break; if (now.at(-1) === x.id) continue;
    const src = SRC.indexOf(x.s), hot = !told.includes(x.id) && Date.now() - x.d < 15 * 6e4, a = at(x.d), m = a && P ? (P / a - 1) * 100 : null;
    const h = await say('head-' + x.id, headline(x.t)); if (!h) continue; const g = x.g ? await say('gist-' + x.id, x.g) : null;
    const lines = [src < 0 ? null : await say(`lead-${hot ? 5 : slot ? 1 + (slot - 1) % 4 : 0}-${src}`), h, g, ...(m == null ? [] : [await say(`was-${Math.round(a / 100)}`), await say(tenth(m) < 1 ? 'since-flat' : `since-${ud(m)}-${tenth(m)}`)])].filter(Boolean);
    if (used + len(lines) > SLOT - reserve) continue;
    add({ kind: 'story', id: x.id, s: x.s, b: x.b[0], m, hot, point: true }, lines); now.push(x.id); slot++;
  }
  for (const [o, l] of tail) add(o, l);
  // spread what is left over as breathing room, then stamp every line with its second
  const spare = Math.max(0, SLOT - .6 - used) / Math.max(1, items.length), pad = Math.min(spare, 2.2); let t = .3;
  for (const i of items) { i.s0 = +t.toFixed(2); for (const l of i.lines) { l.s = +t.toFixed(2); t += l.d + GAP; } t += HOLD + pad; i.s1 = +t.toFixed(2); }
  return { n, slot: SLOT, items, told: [...told.filter(id => !now.includes(id)), ...new Set(now)].slice(-60), made };
}
const busy = new Map();
async function get(n) {
  const h = await read('show:' + n); if (h) return h; const l = await read('lock:' + n);
  if (l && Date.now() - l < 45e3) for (let i = 0; i < 40; i++) { await wait(1000); const g = await read('show:' + n); if (g) return g; }
  await write('lock:' + n, Date.now(), 60); const s = await build(n); const o = await read('show:' + n); if (o) return o; await write('show:' + n, s, 3600); return s;
}
export default async function handler(req, res) {
  const cur = Math.floor(Date.now() / 1000 / SLOT), n = +req.query.n; res.setHeader('Cache-Control', 'no-store');
  if (!Number.isInteger(n) || n < cur - 1 || n > cur + 1) return res.status(404).json({ error: 'That part of the show is not on air' });
  try { if (!busy.has(n)) busy.set(n, get(n).finally(() => busy.delete(n))); const { told, ...s } = await busy.get(n);
    if (s.items.length < 3) return res.status(503).json({ error: 'Setting up' });
    res.setHeader('CDN-Cache-Control', 'public, s-maxage=600'); res.setHeader('Cache-Control', 'public, max-age=300'); res.status(200).json(s);
  } catch (e) { console.error('show', n, String(e)); res.status(503).json({ error: 'Setting up' }); }
}
