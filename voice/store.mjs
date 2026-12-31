// One shelf of finished audio for every visitor: made once, kept in Vercel's runtime cache, handed out by the CDN.
import { getCache } from '@vercel/functions';
import { speak, mp3, SR } from './voice.mjs';
const V = 'v2', DAILY = 420, warm = new Map(), busy = new Map();   // DAILY: seconds of new speech a day, to stay inside the plan
const c = () => { try { return getCache(); } catch { return null; } };
export const read = async k => { try { return await c()?.get(V + ':' + k) ?? null; } catch { return null; } };
export const write = async (k, v, ttl) => { try { await c()?.set(V + ':' + k, v, { ttl }); } catch (e) { console.warn('cache', String(e)); } };
export async function shelf(k) { if (warm.has(k)) return warm.get(k); const h = await read('a:' + k); if (h) { keep(k, h); return h; } return null; }
function keep(k, v) { warm.set(k, v); if (warm.size > 160) warm.delete(warm.keys().next().value); }
export async function voiced(k, text) {
  const h = await shelf(k); if (h && h.t === text) return h;
  if (!busy.has(k)) busy.set(k, (async () => {
    const day = 'sec:' + new Date().toISOString().slice(0, 10), used = +(await read(day)) || 0; if (used > DAILY) throw new Error('daily voice limit');
    const at = Date.now(), x = await speak(text), v = { t: text, d: +(x.length / SR).toFixed(3), b: mp3(x).toString('base64') }; console.log('voiced', k, v.d + 's in', Date.now() - at + 'ms');
    keep(k, v); await write('a:' + k, v, 86400 * 10); await write(day, used + v.d, 172800); return v;
  })().finally(() => busy.delete(k)));
  return busy.get(k);
}
