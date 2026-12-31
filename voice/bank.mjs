import { speak, mp3 } from './voice.mjs'; import { line } from './lines.js'; import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
const [, , part, of] = process.argv, OUT = 'clips'; mkdirSync(OUT, { recursive: true }); const K = ['greet-m', 'greet-a', 'greet-n', 'back', 'out', 'day-flat', 'since-flat', 'mood-ef', 'mood-f', 'mood-n', 'mood-g', 'mood-eg'];
for (let l = 0; l < 6; l++) for (const s of [0, 1, 2, 3, 5, 7, 8, 9, 4, 6]) K.push(`lead-${l}-${s}`);
for (let i = 1; i <= 100; i++) for (const d of 'ud') { K.push(`since-${d}-${i}`); if (i > 2) K.push(`day-${d}-${i}`); }
for (let r = 0; r <= 60; r++) for (const h of r ? [508 + r, 508 - r] : [508]) K.push(`price-${h}`, `was-${h}`);
for (let i = 0; i < 60; i++) K.push(`block-${i}`); for (let i = 1; i <= 30; i++) K.push(`fee-${i}`); for (let i = 5; i <= 95; i++) K.push(`fng-${i}`);
if (part === 'list') { console.log(K.length); process.exit(); }
let n = 0; const t = Date.now(); for (let i = +part; i < K.length; i += +of) { const f = `${OUT}/${K[i]}.mp3`; if (existsSync(f)) continue; writeFileSync(f, mp3(await speak(line(K[i])))); if (++n % 20 === 0) console.log(n, ((Date.now() - t) / 1000).toFixed(0) + 's'); } console.log('BANKDONE', part);
