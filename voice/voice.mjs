// Bitcoinia's voice. One pipeline for the site, the clip bank and the videos, so she always sounds the same.
// Speech model: Kokoro-82M (Apache-2.0), run locally with ONNX Runtime.
import ort from 'onnxruntime-node';
import { phonemize } from 'phonemizer';
import { Mp3Encoder } from '@breezystack/lamejs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
export const SR = 24000;
let S, V, ST; const DIR = process.env.VOICE_DIR || join(process.cwd(), 'voice');
export async function load(style) {
  V ??= JSON.parse(readFileSync(join(DIR, 'vocab.json'), 'utf8')); if (style || !ST) ST = style || new Float32Array(readFileSync(join(DIR, 'bitcoinia.f32')).buffer.slice(0));
  S ??= await ort.InferenceSession.create(join(DIR, 'kokoro.onnx'), { graphOptimizationLevel: 'all', intraOpNumThreads: 0 });
}
const LETTERS = /\b(ETF|SEC|NSA|CTO|CEO|CFO|FBI|DOJ|CFTC|AI|US|UK|EU|IPO|AMA|DEX|CPI|GDP|IRS|XRP|SOL|IBIT|FBTC|API|BIP|USD|UAE|NYSE|IMF|ECB|PSBT|NFT|DAO|OTC|PPI|FOMC|BNB|HBAR|ADA|JP|MSTR|LTH|STH)(s|'s|’s)?\b/g;
const BIG = { k: 'thousand', m: 'million', b: 'billion', t: 'trillion', bn: 'billion', mn: 'million', tn: 'trillion' };
export function spoken(t) {
  return t.replace(/[“”"«»*]/g, '').replace(/[‘’]/g, "'").replace(/U\.S\.?/g, 'US').replace(/\s[–—-]\s/g, ', ').replace(/[–—]/g, ', ')
    .replace(/\bBTC\b/g, 'Bitcoin').replace(/\bETH\b/g, 'Ether').replace(/\bvs\b\.?/gi, 'versus').replace(/&/g, ' and ').replace(/(\w)\.(com|news|fun|tax)\b/gi, '$1 dot $2')
    .replace(/(\d),(?=\d{3})/g, '$1').replace(/(\d{4,})\.\d+/g, '$1')
    .replace(/\$\s?(\d+(?:\.\d+)?)\s?(k|m|b|t|bn|mn|tn|thousand|million|billion|trillion)?\b(?:\s(?=\w))?/gi, (m, n, u) => `${n} ${u ? (BIG[u.toLowerCase()] || u) + ' ' : ''}dollars${/\s$/.test(m) ? ' ' : ''}`)
    .replace(/(\d)(K|M|B)\b/g, (m, n, u) => `${n} ${BIG[u.toLowerCase()]}`).replace(/([+−-])(\d+(?:\.\d+)?)%/g, (m, s, n) => `${s === '+' ? 'plus' : 'minus'} ${n} percent`).replace(/%/g, ' percent')
    .replace(LETTERS, (m, a, s) => a.split('').join(' ') + (s ? (s === 's' ? "'s" : "'s") : '')).replace(/#(\d)/g, 'number $1').replace(/[|/]/g, ', ').replace(/[()[\]]/g, ', ').replace(/\s+/g, ' ').replace(/ ([,.;:!?])/g, '$1').replace(/,(\s*,)+/g, ',').replace(/[,\s]+([.!?])/g, '$1').trim();
}
async function ipa(t) {
  const parts = t.split(/(\s*[;:,.!?]+(?=\s|$)\s*)/); let o = '';
  for (let i = 0; i < parts.length; i++) o += i % 2 ? parts[i].trim()[0] + ' ' : parts[i].trim() ? (await phonemize(parts[i], 'en-us')).join(' ') : '';
  return o.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l').replace(/(?<=[a-zɹː])(?=hˈʌndɹɪd)/g, ' ').replace(/ z(?=[;:,.!? ]|$)/g, 'z').replace(/(?<=nˈaɪn)ti(?!ː)/g, 'di').replace(/bɪtkˈɔɪniə/g, 'bɪtkˈɔɪniə').replace(/\s+/g, ' ').replace(/ ([,.;:!?])/g, '$1').replace(/,(\s*,)+/g, ',').replace(/[,\s]+([.!?])/g, '$1').trim();
}
export async function raw(text, speed) {
  await load(); const p = await ipa(spoken(text)), ids = [...p].map(c => V[c]).filter(x => x != null).slice(0, 505), n = ids.length;
  const f = { style: new ort.Tensor('float32', ST.slice(n * 256, n * 256 + 256), [1, 256]) }, names = S.inputNames, tok = names.includes('tokens') ? 'tokens' : 'input_ids';
  f[tok] = new ort.Tensor('int64', BigInt64Array.from([0, ...ids, 0].map(BigInt)), [1, n + 2]); f.speed = SPT(speed);
  const r = await S.run(f); return Float32Array.from(r[S.outputNames[0]].data);
}
let SPT = v => new ort.Tensor('float32', [v], [1]);
/* ---- broadcast chain: brighter pitch, trim, warmth and presence, compression, level ---- */
function biq(x, b0, b1, b2, a0, a1, a2) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } }
function hp(x, f, q = .71) { const w = 2 * Math.PI * f / SR, c = Math.cos(w), a = Math.sin(w) / 2 / q; biq(x, (1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + a, -2 * c, 1 - a); }
function peak(x, f, g, q = 1) { const A = 10 ** (g / 40), w = 2 * Math.PI * f / SR, c = Math.cos(w), a = Math.sin(w) / 2 / q; biq(x, 1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A); }
export const TONE = { speed: 1.09, pitch: 1.09 };
export async function speak(text, o = TONE) {
  const a = await raw(text, o.speed / o.pitch), n = Math.floor((a.length - 2) / o.pitch), x = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = i * o.pitch, k = p | 0, f = p - k; x[i] = a[k] * (1 - f) + a[k + 1] * f; }
  hp(x, 95); peak(x, 240, -1.5, .9); peak(x, 3300, 3, .8); peak(x, 7500, 2, .8);
  let e = 0; const at = Math.exp(-1 / (SR * .004)), re = Math.exp(-1 / (SR * .11)), th = .1; for (let i = 0; i < n; i++) { const v = Math.abs(x[i]); e = v > e ? at * e + (1 - at) * v : re * e + (1 - re) * v; if (e > th) x[i] *= (e / th) ** (1 / 2.8 - 1); }
  let s = 0, c = 0; for (const v of x) if (Math.abs(v) > .015) { s += v * v; c++; } const g = .16 / Math.sqrt(s / (c || 1)); for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] * g * 1.05) * .95;
  let i0 = 0, i1 = n - 1; while (i0 < n && Math.abs(x[i0]) < .012) i0++; while (i1 > i0 && Math.abs(x[i1]) < .012) i1--;
  const y = x.slice(Math.max(0, i0 - 480), Math.min(n, i1 + 2200)); for (let i = 0; i < 200; i++) { y[i] *= i / 200; y[y.length - 1 - i] *= i / 200; } return y;
}
export function mp3(x, kbps = 56) { const e = new Mp3Encoder(1, SR, kbps), q = new Int16Array(x.length), out = []; for (let i = 0; i < x.length; i++) q[i] = Math.max(-1, Math.min(1, x[i])) * 32767; for (let i = 0; i < q.length; i += 1152) out.push(Buffer.from(e.encodeBuffer(q.subarray(i, i + 1152)))); out.push(Buffer.from(e.flush())); return Buffer.concat(out); }
export function wav(x) { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-1, Math.min(1, x[i])) * 32767 | 0, 44 + i * 2); return b; }
