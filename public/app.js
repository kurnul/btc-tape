const $ = i => document.getElementById(i);
const el = (t, a = {}, ...k) => { const n = document.createElement(t); for (const [q, v] of Object.entries(a)) if (v != null && v !== false) q === 'class' ? n.className = v : q in n && q !== 'list' ? n[q] = v : n.setAttribute(q, v); n.append(...k.filter(x => x != null)); return n; };
const usd = (n, d = 0) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (n, d = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d) + '%';
const dir = n => n > 0 ? 'up' : n < 0 ? 'dn' : '';
const ago = t => { const m = Math.max(0, (Date.now() - t) / 6e4); return m < 1 ? 'Just now' : m < 60 ? `${m | 0} min` : m < 1440 ? `${m / 60 | 0} hr` : `${m / 1440 | 0} d`; };
const agoL = t => { const a = ago(t); return a === 'Just now' ? 'just now' : a + ' ago'; };
const BEATS = { markets: 'Markets', etfs: 'ETFs', policy: 'Policy', mining: 'Mining', companies: 'Companies', network: 'Technology' };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const S = { p: 0, o: 0, h: 0, l: 0, v: 0, news: [], c: {}, r: '24h', beat: '', q: '', src: '', shown: 14, sel: null, chain: null, wsAt: 0, newsAt: 0 };
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r.json(); };

/* ---- stage: fit the picture, then pin the live screen and tape onto it ---- */
const Q = /*QUADS*/{"screen":[[0.44979,0.24054],[0.76955,0.23995],[0.76154,0.55921],[0.45122,0.54814]],"tape":[[-0.13012,0.74896],[0.82893,0.74896],[0.8333,0.8129],[-0.13849,0.8129]]}/*END*/;
const W = 1600, H = 1000;
function pin(node, w, h, quad) {
  const [a, b, c, d] = quad.map(([x, y]) => [x * W, y * H]);
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1];
  const z = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / z, k = (dx1 * sy - sx * dy1) / z;
  const A = b[0] - a[0] + g * b[0], B = d[0] - a[0] + k * d[0], D = b[1] - a[1] + g * b[1], E = d[1] - a[1] + k * d[1];
  node.style.transform = `matrix3d(${A / w},${D / w},0,${g / w},${B / h},${E / h},0,${k / h},0,0,1,0,${a[0]},${a[1]},0,1)`;
}
pin($('screen'), 900, 564, Q.screen);
{ // show only the stretch of tape left of the coin
  const x = .757, [a, b, c, d] = Q.tape, m = (p, q, x) => [x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])];
  pin($('tape'), 1600, 100, [m(a, b, 0), m(a, b, x), m(d, c, x), m(d, c, 0)]);
}
function fit() {
  const w = innerWidth, h = innerHeight, tall = w < 900 || w / h < 1.15, hero = $('hero'), st = $('stage');
  document.documentElement.classList.toggle('tall', tall);
  if (tall) {
    const s = Math.min(w * .93 / (.33 * W), 1.05), top = .12 * H * s, sh = .86 * H * s - top;
    const x = Math.min(0, Math.max(w - W * s, w / 2 - .609 * W * s));
    st.style.transform = `translate(${x}px,${-top + 18}px) scale(${s})`; st.style.clipPath = 'inset(0 0 15% 0)';
    hero.style.paddingTop = sh + 18 + 'px'; hero.style.setProperty('--sh', sh + 18 + 'px');
  } else {
    st.style.clipPath = hero.style.paddingTop = ''; const hh = hero.clientHeight, s = Math.max(w / W, hh / H);
    st.style.transform = `translate(${Math.min(0, (w - W * s) * .55)}px,${(hh - H * s) * .5}px) scale(${s})`;
  }
}
fit(); addEventListener('resize', fit);

/* ---- price ---- */
let shownP = 0, conn = false;
function setPrice(p) {
  if (!p) return; const was = S.p; S.p = p; if (S.l) S.l = Math.min(S.l, p); if (S.h) S.h = Math.max(S.h, p);
  const now = performance.now(); if (now - shownP < 250 && was) return; shownP = now;
  const t = usd(p, 2); $('navp').textContent = usd(p); $('bigp').textContent = t; $('tvp').textContent = usd(p);
  if (was && was !== p) { const b = $('bigp'); b.className = p > was ? 't-up' : 't-dn'; clearTimeout(setPrice.t); setPrice.t = setTimeout(() => b.className = '', 160); }
  if (S.o) {
    const c = (p / S.o - 1) * 100; for (const i of ['navc', 'tvd']) { $(i).textContent = pct(c); $(i).className = (i === 'navc' ? 'chg ' : '') + dir(c); }
    const h = Math.abs(c) < .3 ? 'Bitcoin is flat over 24 hours.' : `Bitcoin is ${c > 0 ? 'up' : 'down'} ${Math.abs(c).toFixed(1)}% in 24 hours.`;
    if ($('h1').textContent !== h) $('h1').textContent = h; document.title = `${usd(p)} ${pct(c)} | Bitcoin News Network`;
  }
  drawTV();
}
function live(on) { conn = on; $('conn').classList.toggle('live', on); $('conn').title = on ? 'Live from Coinbase' : 'Reconnecting'; }
let back = 1e3;
function socket() {
  let ws; try { ws = new WebSocket('wss://ws-feed.exchange.coinbase.com'); } catch { return; }
  ws.onopen = () => ws.send(JSON.stringify({ type: 'subscribe', product_ids: ['BTC-USD'], channels: ['ticker'] }));
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type !== 'ticker') return; back = 1e3; S.wsAt = Date.now(); if (!conn) live(true); S.o = +m.open_24h; S.h = +m.high_24h; S.l = +m.low_24h; S.v = +m.volume_24h; setPrice(+m.price); };
  ws.onclose = () => { S.wsAt = 0; setTimeout(socket, back = Math.min(back * 2, 3e4)); };
  socket.ws = ws;
}
/* when the stream is blocked or down, ask Coinbase directly every 5 seconds */
async function poll() {
  if (document.hidden || Date.now() - S.wsAt < 8e3) return;
  try { const j = await (await fetch('https://api.exchange.coinbase.com/products/BTC-USD/stats', { signal: AbortSignal.timeout(4500) })).json(); if (!+j.last || Date.now() - S.wsAt < 8e3) return; S.pollAt = Date.now(); Object.assign(S, { o: +j.open, h: +j.high, l: +j.low, v: +j.volume }); setPrice(+j.last); live(true); $('conn').title = 'Price from Coinbase, refreshed every 5 seconds'; }
  catch { if (Date.now() - (S.pollAt || 0) > 3e4) live(false); }
}
setInterval(poll, 5e3); setTimeout(poll, 2500);
setInterval(() => { if (S.wsAt && Date.now() - S.wsAt > 45e3 && socket.ws?.readyState === 1) socket.ws.close(); }, 15e3);
async function market(r) {
  try { const j = await json('/api/market?r=' + r); S.c[r] = j.c; if (Date.now() - Math.max(S.wsAt, S.pollAt || 0) > 2e4) { Object.assign(S, { o: j.s.o, h: j.s.h, l: j.s.l, v: j.s.v }); setPrice(j.s.p); if (Date.now() - j.at < 9e4) $('conn').title = `Price from ${j.s.src}, refreshed every 20 seconds`; }
    if (r === S.r) chart(); if (r === '24h') flag(); return true; } catch { if (r === S.r && !S.c[r]) $('plot').dataset.err = 1; return false; }
}
function flag() {
  const c = S.c['24h']; if (!c?.length || !S.p) return; const from = Date.now() / 1000 - 1200, b = c.find(k => k[0] >= from - 300); const f = $('flag');
  const m = b ? (S.p / b[1] - 1) * 100 : 0; f.hidden = Math.abs(m) < 1; if (!f.hidden) f.textContent = `Moving now: ${m > 0 ? 'up' : 'down'} ${Math.abs(m).toFixed(1)}% in 20 minutes`;
}
/* price at a moment, from the finest candles that cover it */
function at(ms) {
  const t = ms / 1000; for (const [r, g] of [['24h', 300], ['7d', 3600], ['30d', 21600]]) { const c = S.c[r]; if (!c?.length || t < c[0][0]) continue; let lo = 0, hi = c.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; c[m][0] + g <= t ? lo = m : hi = m - 1; } return c[lo][1]; } return null;
}
const move = n => { const a = at(n.d); return a && S.p ? (S.p / a - 1) * 100 : null; };

/* ---- monitor ---- */
let ch = 0, hold = calm, timer;
function tune(n) { ch = (n + 4) % 4; document.querySelectorAll('.ch').forEach((c, i) => { c.classList.toggle('on', i === ch); c.inert = i !== ch; }); if (ch === 1) nextStory(); if (ch === 0) drawTV(); clearTimeout(timer); if (!hold) timer = setTimeout(() => tune(ch + 1), ch === 0 ? 11e3 : 7e3); }
let si = -1; function nextStory() { if (!S.news.length) return; si = (si + 1) % Math.min(6, S.news.length); const n = S.news[si]; $('tvt').textContent = n.t; $('tvs').textContent = `${n.s}, ${agoL(n.d)}`; $('tvw').href = n.u; }
$('prev').onclick = () => tune(ch - 1); $('next').onclick = () => tune(ch + 1);
$('hold').onclick = () => { hold = !hold; $('hold').setAttribute('aria-pressed', hold); tune(ch); };
function drawTV() {
  if (ch !== 0 || !S.c['24h']) return; const x = $('tvc').getContext('2d'), c = S.c['24h'].map(k => k[1]); if (S.p) c.push(S.p);
  x.clearRect(0, 0, 900, 560); const lo = Math.min(...c), hi = Math.max(...c), X = i => 44 + i / (c.length - 1) * 800, Y = v => 500 - (v - lo) / (hi - lo || 1) * 300;
  x.strokeStyle = 'rgba(157,191,171,.16)'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(44, 200 + i * 100); x.lineTo(856, 200 + i * 100); x.stroke(); }
  x.beginPath(); c.forEach((v, i) => i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(0), Y(v))); x.strokeStyle = '#ff8a1e'; x.lineWidth = 6; x.lineJoin = 'round'; x.shadowColor = '#ff8a1e'; x.shadowBlur = 22; x.stroke();
  const g = x.createLinearGradient(0, 200, 0, 540); g.addColorStop(0, 'rgba(255,138,30,.3)'); g.addColorStop(1, 'rgba(255,138,30,0)'); x.shadowBlur = 0; x.lineTo(844, 560); x.lineTo(44, 560); x.fillStyle = g; x.fill();
  x.beginPath(); x.arc(X(c.length - 1), Y(c.at(-1)), 11, 0, 7); x.fillStyle = '#fff3e2'; x.fill();
}

/* ---- tape ---- */
function tape() {
  const mk = () => { const f = document.createDocumentFragment(); if (S.p && S.o) { const c = (S.p / S.o - 1) * 100; f.append(el('span', {}, `BTC ${S.p.toFixed(0)} ${pct(c)}`)); }
    S.news.slice(0, 14).forEach(n => f.append(el('a', { href: n.u, target: '_blank', rel: 'noopener', tabIndex: -1 }, n.t.toUpperCase(), el('i', {}, n.s.toUpperCase())))); return f; };
  const r = $('run'); r.replaceChildren(mk(), mk()); r.setAttribute('aria-hidden', 'true'); requestAnimationFrame(() => r.style.animationDuration = Math.max(40, r.scrollWidth / 2 / 82) + 's');
}

/* ---- wire ---- */
const match = n => (!S.beat || n.b.includes(S.beat)) && (!S.src || n.s === S.src) && (!S.q || (n.t + ' ' + n.x).toLowerCase().includes(S.q));
let pending = null, seen = new Set();
async function news(first) {
  try {
    const j = await json('/api/news'); S.newsAt = j.at; S.sources = j.sources; const add = j.items.filter(n => !S.news.some(o => o.id === n.id));
    if (first || !S.news.length || scrollY < 200) { put(j.items, first ? [] : add); } else if (add.length) { pending = [j.items, add]; const b = $('fresh'); b.hidden = false; b.textContent = add.length === 1 ? 'Show 1 new story' : `Show ${add.length} new stories`; } else put(j.items, []);
    stat();
  } catch { if (!S.news.length) { $('wstat').textContent = 'The news feeds are not answering. Trying again in a moment.'; $('lead').replaceChildren(); setTimeout(() => news(true), 6e3); return; } $('wstat').textContent = `Feeds are slow right now. Showing stories from ${agoL(S.newsAt)}.`; }
}
function put(items, add) { S.news = items; seen = new Set(add.map(n => n.id)); if (!S.news.some(n => n.id === S.sel)) S.sel = null; $('fresh').hidden = true; pending = null; opts(); wire(); lead(); tape(); beats(); chart(); if (ch === 1 && si < 0) nextStory(); seen.clear(); }
$('fresh').onclick = () => pending && put(...pending);
function stat() { if (!S.sources) return; const ok = S.sources.filter(s => s.n).length; $('wstat').textContent = `Checked ${agoL(S.newsAt)} across ${ok} newsrooms`; }
function opts() {
  const cur = $('src').value, names = [...new Set(S.news.map(n => n.s))].sort(); $('src').replaceChildren(new Option('All sources', ''), ...names.map(n => new Option(n, n))); $('src').value = names.includes(cur) ? cur : ''; S.src = $('src').value;
  $('chips').replaceChildren(...[['', 'All'], ...Object.entries(BEATS)].map(([k, v]) => el('button', { 'aria-pressed': String(S.beat === k), onclick: () => beat(k) }, v)));
}
function beat(k) { S.beat = k; S.shown = 14; S.sel = null; opts(); wire(); lead(); }
function mv(n) { const m = move(n); return m == null ? el('span', { class: 'mv' }) : el('span', { class: 'mv ' + dir(+m.toFixed(1)), title: 'Bitcoin since this story was published' }, pct(m)); }
const art = n => `/img/${n.b[0] === 'network' ? 'markets' : n.b[0]}.webp`;
function thumb(n) { const i = el('img', { src: n.i || art(n), alt: '', loading: 'lazy', referrerPolicy: 'no-referrer', width: 92, height: 62 }); i.onerror = () => { i.onerror = null; i.src = art(n); }; return i; }
function wire() {
  const all = S.news.filter(match), first = S.sel || all[0]?.id;
  $('rows').replaceChildren(...all.slice(0, S.shown).map(n => { const a = el('a', { href: n.u, target: '_blank', rel: 'noopener', class: n.id === first ? 'sel' : '' }, el('time', { dateTime: new Date(n.d).toISOString(), class: Date.now() - n.d < 18e5 ? 'hot' : '' }, ago(n.d)), el('div', {}, el('b', {}, n.t), el('small', {}, n.s + (n.also.length ? ` and ${n.also.length} more` : '') + ' · ' + n.b.slice(0, 2).map(b => BEATS[b]).join(', '))), mv(n), thumb(n));
    const pick = () => { if (S.sel === n.id) return; S.sel = n.id; document.querySelectorAll('#rows a.sel').forEach(x => x.classList.remove('sel')); a.classList.add('sel'); lead(); }; a.onpointerenter = e => e.pointerType === 'mouse' && pick(); a.onfocus = pick;
    return el('li', { class: seen.has(n.id) ? 'new' : '' }, a); }));
  if (!all.length && S.news.length) $('rows').append(el('li', { class: 'none' }, 'No stories match. Clear the search or pick another beat.'));
  $('more').hidden = all.length <= S.shown;
}
function lead() {
  const all = S.news.filter(match), n = S.news.find(x => x.id === S.sel) || all[0]; if (!n) return $('lead').replaceChildren();
  const m = move(n), a = at(n.d), link = { href: n.u, target: '_blank', rel: 'noopener' }, pica = art(n);
  const pic = el('a', { ...link, class: 'pic', tabIndex: -1, 'aria-hidden': 'true' }); const im = el('img', { src: n.i || pica, alt: '', referrerPolicy: 'no-referrer' }); im.onerror = () => { im.onerror = null; im.src = pica; }; pic.append(im);
  $('lead').replaceChildren(pic, el('h3', {}, el('a', link, n.t)), el('p', { class: 'by' }, `${n.s}, ${agoL(n.d)}`), n.x ? el('p', { class: 'ex' }, n.x) : null,
    a && m != null ? el('p', { class: 'since' }, el('span', {}, 'BTC when published ', el('b', {}, usd(a))), el('b', { class: dir(+m.toFixed(1)) }, pct(m) + ' since')) : '',
    el('p', { class: 'acts' }, el('a', { ...link, class: 'btn' }, `Read at ${n.s}`), el('a', { class: 'btn ghost', target: '_blank', rel: 'noopener', href: 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(n.t) + '&url=' + encodeURIComponent(n.u) }, 'Share on X')));
}
$('q').oninput = e => { S.q = e.target.value.trim().toLowerCase(); S.shown = 14; S.sel = null; wire(); lead(); };
$('src').onchange = e => { S.src = e.target.value; S.shown = 14; S.sel = null; wire(); lead(); };
$('more').onclick = () => { S.shown += 20; wire(); };

/* ---- chart ---- */
const RANGE = { '1h': '1 hour', '24h': '24 hours', '7d': '7 days', '30d': '30 days', '1y': '1 year' };
$('seg').append(...Object.keys(RANGE).map(k => el('button', { 'aria-pressed': String(k === S.r), 'aria-label': RANGE[k], onclick: e => { S.r = k; [...$('seg').children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); $('tip').hidden = true; chart(); market(k); } }, k.toUpperCase())));
const NS = 'http://www.w3.org/2000/svg', sv = (t, a, ...k) => { const n = document.createElementNS(NS, t); for (const [q, v] of Object.entries(a)) n.setAttribute(q, v); n.append(...k); return n; };
let geo = null;
const when = (t, r) => new Date(t * 1000).toLocaleString('en-US', r === '1h' || r === '24h' ? { hour: 'numeric', minute: '2-digit' } : r === '1y' ? { month: 'short', year: '2-digit' } : { month: 'short', day: 'numeric' });
function chart() {
  const svg = $('svg'), r = S.r, c = S.c[r]; if (!c?.length) { svg.replaceChildren(); geo = null; return; }
  const w = svg.clientWidth, h = svg.clientHeight, pr = w < 600 ? 58 : 74, pb = 58, pt = 14, d = S.p && Date.now() - S.wsAt < 6e4 ? [...c, [Date.now() / 1000, S.p]] : c;
  const v = d.map(k => k[1]); let lo = Math.min(...v), hi = Math.max(...v); const pad = (hi - lo) * .08 || 1; lo -= pad; hi += pad;
  const t0 = d[0][0], t1 = d.at(-1)[0], X = t => (t - t0) / (t1 - t0) * (w - pr), Y = p => pt + (hi - p) / (hi - lo) * (h - pb - pt);
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw), out = [];
  for (let p = Math.ceil(lo / step) * step; p < hi; p += step) out.push(sv('line', { class: 'g', x1: 0, x2: w - pr, y1: Y(p), y2: Y(p) }), sv('text', { x: w - pr + 12, y: Y(p) + 4 }, usd(p, step < 1 ? 1 : 0)));
  const nx = w < 600 ? 3 : 6; for (let i = 0; i < nx; i++) { const t = t0 + (t1 - t0) * (i + .5) / nx; out.push(sv('text', { x: X(t), y: h - 4, 'text-anchor': 'middle' }, when(t, r))); }
  const line = d.map((k, i) => (i ? 'L' : 'M') + X(k[0]).toFixed(1) + ' ' + Y(k[1]).toFixed(1)).join('');
  out.push(sv('defs', {}, sv('linearGradient', { id: 'fill', x1: 0, x2: 0, y1: 0, y2: 1 }, sv('stop', { offset: 0, 'stop-color': '#ff8a1e', 'stop-opacity': .24 }), sv('stop', { offset: 1, 'stop-color': '#ff8a1e', 'stop-opacity': 0 }))),
    sv('path', { d: line + `L${X(t1)} ${h - pb}L0 ${h - pb}Z`, fill: 'url(#fill)' }), sv('path', { d: line, fill: 'none', stroke: '#ff8a1e', 'stroke-width': 2, 'stroke-linejoin': 'round' }), sv('circle', { cx: X(t1), cy: Y(v.at(-1)), r: 4.5, fill: '#ff8a1e' }));
  const cross = sv('line', { y1: pt, y2: h - pb, stroke: '#efe7d4', 'stroke-opacity': .5, visibility: 'hidden' }), dotm = sv('circle', { r: 5, fill: '#ff8a1e', stroke: '#101a16', 'stroke-width': 2, visibility: 'hidden' }); out.push(cross, dotm);
  const groups = []; for (const n of [...S.news].reverse()) { const t = n.d / 1000; if (t < t0 || t > t1) continue; const x = X(t), g = groups.at(-1); if (g && x - g.x0 < 32) g.n.push(n); else groups.push({ x0: x, n: [n] }); }
  const y = h - pb + 20; for (const g of groups) { g.x = Math.max(11, g.n.reduce((s, n) => s + X(n.d / 1000), 0) / g.n.length); g.el = sv('g', { class: 'pin' }, sv('line', { x1: g.x, x2: g.x, y1: y - 11, y2: y - 20, stroke: '#efe7d4', 'stroke-opacity': .5 }), sv('circle', { cx: g.x, cy: y, r: 11 }), sv('text', { x: g.x, y: y + 4, 'text-anchor': 'middle' }, String(g.n.length))); out.push(g.el); }
  svg.replaceChildren(...out); const c0 = (v.at(-1) / v[0] - 1) * 100; svg.setAttribute('aria-label', `Bitcoin over ${RANGE[r]}: ${usd(v.at(-1))}, ${pct(c0)}. ${groups.reduce((s, g) => s + g.n.length, 0)} headlines marked.`);
  geo = { d, X, Y, w, h, pr, pb, t0, t1, cross, dotm, groups, r }; stats(c0);
}
function hover(e) {
  if (!geo) return; const b = $('plot').getBoundingClientRect(), x = Math.max(0, Math.min(geo.w - geo.pr, e.clientX - b.left)), t = geo.t0 + x / (geo.w - geo.pr) * (geo.t1 - geo.t0);
  const k = geo.d.reduce((a, q) => Math.abs(q[0] - t) < Math.abs(a[0] - t) ? q : a), px = geo.X(k[0]), py = geo.Y(k[1]);
  geo.cross.setAttribute('x1', px); geo.cross.setAttribute('x2', px); geo.dotm.setAttribute('cx', px); geo.dotm.setAttribute('cy', py); for (const n of [geo.cross, geo.dotm]) n.setAttribute('visibility', 'visible');
  const g = geo.groups.reduce((a, q) => Math.abs(q.x - x) < Math.abs((a?.x ?? 1e9) - x) ? q : a, null), on = g && Math.abs(g.x - x) < 14 ? g : null; geo.groups.forEach(q => q.el.classList.toggle('on', q === on)); geo.on = on;
  const tip = $('tip'); tip.replaceChildren(el('b', {}, usd(k[1])), new Date(k[0] * 1000).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), ...(on ? on.n.slice(-3).reverse().map(n => el('p', {}, n.t, el('br'), el('small', {}, `${n.s}, ${new Date(n.d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`))) : [])); if (on && on.n.length > 3) tip.append(el('p', {}, el('small', {}, `and ${on.n.length - 3} more`)));
  tip.hidden = false; const tw = tip.offsetWidth, th = tip.offsetHeight; tip.style.left = (px + 18 + tw > geo.w ? Math.max(0, px - tw - 18) : px + 18) + 'px'; tip.style.top = Math.max(0, Math.min(geo.h - geo.pb - th - 6, py - th / 2)) + 'px';
}
$('plot').onpointermove = hover; $('plot').onpointerdown = hover; $('plot').onpointerleave = () => { $('tip').hidden = true; if (geo) for (const n of [geo.cross, geo.dotm]) n.setAttribute('visibility', 'hidden'); geo?.groups.forEach(q => q.el.classList.remove('on')); };
$('plot').onclick = e => { if (e.pointerType === 'touch' || !geo?.on || !e.target.closest('.pin')) return; const n = geo.on.n.at(-1); S.beat = S.q = S.src = ''; $('q').value = $('src').value = ''; S.sel = n.id; const i = S.news.indexOf(n); S.shown = Math.max(S.shown, i + 3); opts(); wire(); lead(); $('wire').scrollIntoView(); };
function stats(c) { if (!S.h) return; const top = S.chain?.blocks?.[0]?.h, cap = top ? (19687500 + (top - 840000) * 3.125) * S.p : 0; $('stats').replaceChildren(...[...(cap ? [['Market cap', '$' + (cap / 1e12).toFixed(2) + 'T']] : []), ['24-hour high', usd(S.h)], ['24-hour low', usd(S.l)], ['Coinbase volume, 24 hours', Math.round(S.v).toLocaleString('en-US') + ' BTC'], [`Change over ${RANGE[S.r]}`, pct(c, 2), dir(c)]].map(([a, b, k]) => el('div', {}, el('dt', {}, a), el('dd', { class: k || '' }, b)))); }
new ResizeObserver(() => chart()).observe($('plot'));

/* ---- beats ---- */
function beats() {
  $('cards').replaceChildren(...['markets', 'etfs', 'policy', 'mining', 'companies'].map(k => { const l = S.news.filter(n => n.b.includes(k)), day = l.filter(n => Date.now() - n.d < 864e5).length;
    return el('button', { class: 'card', onclick: () => { beat(k); $('wire').scrollIntoView(); } }, el('img', { src: `/img/${k}.webp`, alt: '', loading: 'lazy' }), el('div', {}, el('span', {}, day === 0 ? 'Quiet today' : day === 1 ? '1 story today' : `${day} stories today`), el('h3', {}, BEATS[k]), el('p', {}, l[0]?.t || 'Nothing new yet'))); }));
}
const slide = d => $('cards').scrollBy({ left: d * $('cards').clientWidth * .8, behavior: calm ? 'auto' : 'smooth' }); $('bl').onclick = () => slide(-1); $('br').onclick = () => slide(1);

/* ---- network ---- */
async function chain() {
  let j; try { j = await json('/api/chain'); } catch { if (!S.chain) $('cstat').textContent = 'Network data is unavailable right now. Trying again shortly.'; return; }
  const top = S.chain?.blocks[0]?.h; S.chain = j; drawChain(top);
}
function drawChain(prev) {
  const j = S.chain; if (!j) return; const b = j.blocks[0];
  if (b) { $('cstat').textContent = `Block ${b.h.toLocaleString('en-US')} was mined ${agoL(b.t * 1000)}`; $('tvh').textContent = b.h.toLocaleString('en-US'); $('tvb').textContent = `${b.pool ? b.pool + ', ' : ''}${agoL(b.t * 1000)}, ${b.n.toLocaleString('en-US')} transactions`; }
  $('blocks').replaceChildren(...j.blocks.map(k => { const a = el('a', { href: 'https://mempool.space/block/' + k.h, target: '_blank', rel: 'noopener', title: `${(k.w / 4e4).toFixed(0)}% full` }, el('b', {}, k.h.toLocaleString('en-US')), el('small', {}, agoL(k.t * 1000)), el('small', {}, `${k.n.toLocaleString('en-US')} tx`), el('small', {}, k.pool)); a.style.setProperty('--f', Math.min(100, k.w / 4e4) + '%'); return el('li', { class: prev && k.h > prev ? 'new' : '' }, a); }));
  const f = [], card = (h, s, p, x) => f.push(el('div', { class: 'fact' }, el('h3', {}, h), el('strong', {}, s), x || null, el('p', {}, p)));
  if (j.fng) { const m = el('div', { class: 'meter' }, el('i')); m.firstChild.style.left = j.fng.v + '%'; card('Fear and greed index', `${j.fng.v}, ${j.fng.k.toLowerCase()}`, '0 is extreme fear, 100 is extreme greed', m); }
  if (j.fees) card('Fee to send now', `${+j.fees.fast.toFixed(1)} sat/vB`, `${+j.fees.hour.toFixed(1)} sat/vB if you can wait an hour`);
  if (j.hash) card('Mining power', `${(j.hash / 1e18).toFixed(0)} EH/s`, j.diff ? `Difficulty on track to change ${pct(j.diff.pct)} in ${j.diff.left.toLocaleString('en-US')} blocks` : '');
  if (b) { const left = 1050000 - b.h; if (left > 0) card('Next halving', `${left.toLocaleString('en-US')} blocks`, `About ${new Date(Date.now() + left * 6e5).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} at ten minutes a block`); }
  $('facts').replaceChildren(...f);
}

/* ---- live tv ---- */
document.querySelectorAll('[data-tv]').forEach(b => b.onclick = () => { $('tvf').replaceChildren(el('iframe', { src: 'https://www.youtube.com/embed/live_stream?channel=UCIALMKvObZNtJ6AmdCLP7Lg&autoplay=1', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, title: 'Bloomberg Television live', referrerPolicy: 'strict-origin-when-cross-origin' })); $('tv').showModal(); });
$('tv').onclose = () => $('tvf').replaceChildren(); $('tvx').onclick = () => $('tv').close(); $('tv').onclick = e => e.target === $('tv') && $('tv').close();

/* ---- coin: everything comes from coin.json. Set live, ticker, contract and buy at launch ---- */
async function coin() {
  let c; try { c = await (await fetch('/coin.json', { cache: 'no-cache' })).json(); } catch { return; } if (!c.live || !c.contract) return;
  $('coinh').textContent = `${c.ticker ? '$' + c.ticker.replace(/^\$/, '') : 'The coin'} is live on Etchy`; $('coinp').textContent = 'Bitcoin News Network has its own coin: a Bitcoin Rune that trades on Solana, launched through Etchy. This is the only contract address. Check it before you trade.';
  $('cav').textContent = c.contract; $('buy').textContent = 'Buy on Etchy'; if (/^https:\/\/([\w-]+\.)*etchy\.fun\//.test(c.buy)) $('buy').href = c.buy;
  const b = $('copy'); b.hidden = false; b.onclick = async () => { try { await navigator.clipboard.writeText(c.contract); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('cav')); b.textContent = 'Press copy'; } setTimeout(() => b.textContent = 'Copy address', 1600); };
}
coin(); setInterval(() => document.hidden || coin(), 6e4);

/* ---- keep it live ---- */
opts(); tune(0); socket(); news(true); chain(); market('24h').then(() => { wire(); lead(); tape(); }); market('7d').then(() => { wire(); lead(); });
const every = (ms, f) => setInterval(() => document.hidden || f(), ms);
every(3e4, () => news()); every(2e4, () => { market('24h'); if (S.r !== '24h') market(S.r); }); every(2e4, chain); every(3e5, () => market('7d')); every(1e4, () => { stat(); drawChain(S.chain?.blocks[0]?.h); });
every(6e4, () => { wire(); if (!$('lead').contains(document.activeElement)) lead(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { news(); chain(); market('24h'); } });
