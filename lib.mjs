export const UA = { 'user-agent': 'Mozilla/5.0 (compatible; BitcoinNewsNetwork/1.0; RSS reader)', accept: '*/*' };
export async function get(url, type = 'json', ms = 6000) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return r[type]();
}
export function send(res, body, fresh, stale) {
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('CDN-Cache-Control', `public, s-maxage=${fresh}, stale-while-revalidate=${stale}`);
  res.status(200).json(body);
}
