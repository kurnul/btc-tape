// Every sentence Bitcoinia can say, addressed by a short key. The page shows the text; the voice is made from the same text.
export const SRC = ['Cointelegraph', 'Bitcoin Magazine', 'Bitcoin.com News', 'Decrypt', 'Blockworks', 'CryptoSlate', 'Bitcoinist', 'NewsBTC', 'crypto.news', 'CNBC'];
const LEAD = [s => `Our top story, from ${s}.`, s => `Also this hour, ${s} reports.`, s => `Also making news, from ${s}.`, s => `Next up, a story from ${s}.`, s => `And from ${s}.`, s => `This just in, from ${s}.`];
const MOOD = { ef: 'extreme fear', f: 'fear', n: 'neutral', g: 'greed', eg: 'extreme greed' };
const usd = h => '$' + (h * 100).toLocaleString('en-US'), way = d => d === 'u' ? 'up' : 'down', hr = n => n === 1 ? 'an hour' : `${n} hours`;
const R = [
  [/^greet-([man])$/, m => `Good ${{ m: 'morning', a: 'afternoon', n: 'evening' }[m[1]]}. I'm Bitcoinia, and this is the Bitcoin News Network.`],
  [/^back$/, () => "You're watching the Bitcoin News Network. Here's where things stand."],
  [/^top-([0-3])$/, m => ["This is the Bitcoin News Network. I'm Bitcoinia, and we're live.", "You're live with Bitcoinia, on the Bitcoin News Network.", "I'm Bitcoinia. If you're just joining us, here's what's moving Bitcoin.", "Welcome back to the Bitcoin News Network. Let's get to the headlines."][m[1]]],
  [/^stay-([0-2])$/, m => ["More Bitcoin news in just a moment.", "Stay with us. There's more on the way.", "You're up to date. We'll be right back with more."][m[1]]],
  [/^out$/, () => "That's the latest for now. Stay right there. The news doesn't stop, and neither do I."],
  [/^price-(\d{2,5})$/, m => `Bitcoin is trading at about ${usd(+m[1])}.`],
  [/^day-([ud])-(\d{1,3})$/, m => `That's ${way(m[1])} ${(m[2] / 10).toFixed(1)}% in the last 24 hours.`],
  [/^day-flat$/, () => "That's flat over the last 24 hours."],
  [/^was-(\d{2,5})$/, m => `Bitcoin was at ${usd(+m[1])} when that came out.`],
  [/^since-([ud])-(\d{1,3})$/, m => `It's ${way(m[1])} ${(m[2] / 10).toFixed(1)}% since then.`],
  [/^since-flat$/, () => 'It has barely moved since.'],
  [/^lead-([0-5])-(\d)$/, m => LEAD[m[1]](SRC[m[2]])],
  [/^block-(\d{1,2})$/, m => `On the network, the latest block was mined ${+m[1] < 1 ? 'moments ago' : +m[1] === 1 ? 'a minute ago' : +m[1] + ' minutes ago'}.`],
  [/^fee-(\d{1,3})$/, m => `Sending a transaction right now costs about ${+m[1]} ${+m[1] === 1 ? 'sat' : 'sats'} per byte.`],
  [/^fng-(\d{1,3})$/, m => +m[1] > 100 ? null : `And the market mood. The fear and greed index is at ${+m[1]}.`],
  [/^mood-(ef|f|n|g|eg)$/, m => `That's ${MOOD[m[1]]}.`],
];
export function line(key) { for (const [re, f] of R) { const m = key.match(re); if (m) return f(m); } return null; }
export const headline = t => t.replace(/\s+/g, ' ').replace(/[.…\s]+$/, '') + (/[?!]$/.test(t) ? '' : '.');
