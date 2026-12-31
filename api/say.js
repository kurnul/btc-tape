// Hands out one line of Bitcoinia's audio. Only fixed line keys and stories from the feed exist here, never free text.
import { shelf, voiced } from '../voice/store.mjs';
import { line } from '../public/lines.js';
export default async function handler(req, res) {
  const k = String(req.query.k || ''); if (!/^[a-z0-9-]{2,24}$/.test(k)) return res.status(400).json({ error: 'Unknown line' });
  try {
    let a = await shelf(k); if (!a) { const t = /^(head|gist)-/.test(k) ? null : line(k); if (t) a = await voiced(k, t); }
    if (!a) { res.setHeader('Cache-Control', 'no-store'); return res.status(404).json({ error: 'Unknown line' }); }
    res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Cache-Control', 'public, max-age=86400'); res.setHeader('CDN-Cache-Control', 'public, s-maxage=864000'); res.statusCode = 200; res.end(Buffer.from(a.b, 'base64'));
  } catch (e) { console.warn('say', k, String(e)); res.setHeader('Cache-Control', 'no-store'); res.status(503).json({ error: 'No voice right now' }); }
}
