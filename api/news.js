import { get, send } from '../lib.mjs';
// only:true = the feed is already Bitcoin-only. Everything else is filtered to Bitcoin stories.
const FEEDS = [
  ['Cointelegraph', 'https://cointelegraph.com/rss/tag/bitcoin', true],
  ['Bitcoin Magazine', 'https://bitcoinmagazine.com/feed', true],
  ['Bitcoin.com News', 'https://news.bitcoin.com/feed/'],
  ['Decrypt', 'https://decrypt.co/feed'],
  ['Blockworks', 'https://blockworks.co/feed'],
  ['CryptoSlate', 'https://cryptoslate.com/feed/'],
  ['Bitcoinist', 'https://bitcoinist.com/feed/'],
  ['NewsBTC', 'https://www.newsbtc.com/feed/'],
  ['crypto.news', 'https://crypto.news/feed/'],
  ['CNBC', 'https://www.cnbc.com/id/100727362/device/rss/rss.html'],
];
const BTC = /\b(bitcoin|btc|bitcoin's|satoshi|saylor|microstrategy|halving|hash ?rate|bitcoin miners?|lightning network|ibit)\b/i;
const BEATS = [
  ['etfs', /\betfs?\b|\bibit\b|\bfbtc\b|blackrock|grayscale|\b(in|out)flows?\b/i],
  ['policy', /\bsec\b|cftc|\bfed\b|federal reserve|senat|congress|\bbill\b|\blaws?\b|court|judge|regulat|(?<!\.)\btax|\bban(s|ned)?\b|sanction|trump|parliament|minist|licen[cs]e|\bfbi\b|\bdoj\b|lawsuit|strategic (bitcoin )?reserve|central bank/i],
  ['mining', /\bmin(er|ers|ing)\b|hash ?(rate|price)|difficulty|halving|\bmara\b|\briot\b|cleanspark|bitmain|\basics?\b/i],
  ['companies', /saylor|microstrategy|\bstrategy('s)?\b|coinbase|metaplanet|tether|binance|kraken|\bipo\b|acqui|treasury (firm|compan)|\bceo\b|robinhood|\bblock inc|stripe|paypal|tesla|gamestop/i],
  ['network', /lightning|taproot|\bbip\b|bitcoin core|\bnodes?\b|quantum|wallets?\b|hack|exploit|layer.?2|ordinals|runes|protocol|soft fork|satoshi/i],
  ['markets', /pric(e|es|ing)|rall(y|ies)|surg|soar|jump|climb|slump|slid|drop|fall|crash|plunge|rebound|recover|liquidat|futures|options|perp|bull|bear|support|resistance|trader|analyst|whale|\$\d|all-time high|breakout|market|short squeeze/i],
];
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…' };
const dec = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => {
  if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
});
const raw = s => (s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
const text = s => dec(dec(raw(s)).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const tag = (x, n) => (x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i')) || [])[1];
const https = u => { try { const p = new URL(u); return p.protocol === 'https:' ? p : null; } catch { return null; } };
function cleanLink(u) { const p = https(dec(raw(u)).trim()); if (!p) return null; for (const k of [...p.searchParams.keys()]) if (/^utm_|^ref$|^source$/.test(k)) p.searchParams.delete(k); return p.href; }
function image(x) {
  const m = x.match(/<media:(?:content|thumbnail)[^>]*?url="([^"]+)"/i) || x.match(/<enclosure[^>]*?url="([^"]+)"/i) || x.match(/<bnmedia:post-thumbnail[\s\S]*?(https:[^<\]\s]+)/i) || dec(raw(x)).match(/<img[^>]*?src="([^"]+)"/i);
  const p = m && https(dec(m[1])); return p ? p.href : null;
}
function short(s, n = 170) { if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, c.lastIndexOf(' ')).replace(/[\s,;:.–—-]+$/, '') + '…'; }
// The first whole sentence or two of the publisher's own feed summary, for the anchor to read. Nothing cut mid-sentence.
export function gist(b, t) {
  const c = b.replace(/\s*(The post\b.*appeared first on.*|This post\b.*|\[…\]|\[\.\.\.\]|Read more.*)$/i, '').trim(), out = []; let n = 0;
  for (const q of c.split(/(?<=[a-z0-9%)”"'’][.!?][”"’]?)\s+(?=[“"A-Z0-9$])/)) { if (!/[.!?][”"’]?$/.test(q) || /(…|\.\.\.)$/.test(q) || n + q.length > 235) break; out.push(q); n += q.length + 1; if (n > 120) break; }
  const g = out.join(' '); return g.length >= 40 && g.toLowerCase() !== t.toLowerCase() ? g : '';
}
export function parse(xml, source, only) {
  const out = [];
  for (const [, x] of xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)) {
    const t = text(tag(x, 'title')), u = cleanLink(tag(x, 'link') || ''), d = Date.parse(text(tag(x, 'pubDate') || tag(x, 'dc:date')));
    if (!t || !u || !d || d > Date.now() + 6e5) continue;
    let body = text(tag(x, 'description')); if (body.startsWith(source)) body = body.slice(source.length).trim(); if (body.startsWith(t)) body = body.slice(t.length).trim();
    const cats = [...x.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map(m => text(m[1])).join(' | ');
    if (!only && !BTC.test(t) && !BTC.test(cats) && !BTC.test(body.slice(0, 220))) continue;
    const beats = BEATS.filter(([, re]) => re.test(t)).map(b => b[0]);
    out.push({ t, u, s: source, d, x: short(body), g: gist(body, t), i: image(x), b: beats.length ? beats : ['markets'] });
  }
  return out;
}
const words = s => new Set(s.toLowerCase().replace(/[^a-z0-9$ ]/g, ' ').split(/\s+/).filter(w => w.length > 3));
export function merge(lists) {
  const all = lists.flat().sort((a, b) => b.d - a.d), kept = [], seen = new Set();
  for (const it of all) {
    if (seen.has(it.u) || it.d < Date.now() - 8 * 864e5) continue;
    seen.add(it.u); const w = words(it.t);
    const twin = kept.find(k => { if (Math.abs(k.d - it.d) > 36e5 * 20) return false; let n = 0; for (const q of w) if (k.w.has(q)) n++; return n >= 4 && n / Math.min(w.size, k.w.size) > .7; });
    if (twin) { if (twin.s !== it.s && !twin.also.includes(it.s)) twin.also.push(it.s); continue; }
    kept.push({ ...it, w, also: [] });
  }
  return kept.slice(0, 140).map(({ w, ...k }) => ({ ...k, id: hash(k.u) }));
}
function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
const last = new Map(); // a feed that hiccups keeps its last good copy while this instance is warm
export default async function handler(req, res) {
  const got = await Promise.all(FEEDS.map(async ([name, url, only]) => {
    try { const items = parse(await get(url, 'text'), name, only); if (items.length) last.set(name, items); return { name, ok: true, items }; }
    catch (e) { console.warn('feed', name, String(e)); return { name, ok: false, items: last.get(name) || [] }; }
  }));
  const items = merge(got.map(g => g.items));
  if (!items.length) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({ error: 'No feed answered' }); }
  send(res, { at: Date.now(), sources: got.map(g => ({ name: g.name, ok: g.ok, n: g.items.length })), items }, 30, 600);
}
