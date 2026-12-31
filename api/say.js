// Speaks one line in Bitcoinia's voice. It only accepts the fixed line keys and the ids of stories already in the feed, never free text.
import { getCache } from '@vercel/functions';
import { speak, mp3 } from '../voice/voice.mjs';
import { line, headline } from '../public/lines.js';
const HOST = process.env.NEWS_ORIGIN || 'https://bitcoinnewsnetwork.fun', DAILY = 160, VERSION = 'v1';
const warm = new Map(), busy = new Map();
const store = () => { try { return getCache(); } catch { return null; } };
async function words(k) {
  const m = k.match(/^head-([a-z0-9]{1,8})$/); if (!m) return line(k);
  const j = await fetch(HOST + '/api/news', { signal: AbortSignal.timeout(8000) }).then(r => r.json()), n = j.items.slice(0, 40).find(x => x.id === m[1]); return n ? headline(n.t).slice(0, 240) : null;
}
async function make(k) {
  const c = store(), id = `${VERSION}:${k}`, hit = await c?.get(id).catch(() => null); if (hit) return Buffer.from(hit, 'base64');
  const t = await words(k); if (!t) return null;
  const day = 'n:' + new Date().toISOString().slice(0, 10), n = +(await c?.get(day).catch(() => 0) || 0); if (n >= DAILY) throw new Error('daily voice limit');
  const b = mp3(await speak(t)); await Promise.all([c?.set(id, b.toString('base64'), { ttl: 86400 * 10 }), c?.set(day, n + 1, { ttl: 172800 })]).catch(() => {}); return b;
}
export default async function handler(req, res) {
  const k = String(req.query.k || ''); if (!/^[a-z0-9-]{2,24}$/.test(k)) return res.status(400).json({ error: 'Unknown line' });
  try {
    let b = warm.get(k); if (!b) { if (!busy.has(k)) busy.set(k, make(k).finally(() => busy.delete(k))); b = await busy.get(k); }
    if (!b) return res.status(404).json({ error: 'Unknown line' }); warm.set(k, b); if (warm.size > 300) warm.delete(warm.keys().next().value);
    res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Cache-Control', 'public, max-age=86400'); res.setHeader('CDN-Cache-Control', 'public, s-maxage=864000'); res.statusCode = 200; res.end(b);
  } catch (e) { console.warn('say', k, String(e)); res.setHeader('Cache-Control', 'no-store'); res.status(503).json({ error: 'No voice right now' }); }
}
