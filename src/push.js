// Web Push ohne Inhalt: Der Text wird erst auf dem Handy über /api/next geholt,
// damit keine Gesundheitsangaben über den Push-Dienst laufen.
const te = new TextEncoder();
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

export async function neueSchluessel() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) };
}

export async function sende(endpoint, keys, subject, now = Date.now()) {
  const key = await crypto.subtle.importKey('jwk', keys.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const kopf = b64(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const inhalt = b64(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })));
  const sig = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(kopf + '.' + inhalt)));
  return fetch(endpoint, { method: 'POST', headers: { TTL: '900', Urgency: 'high', 'Content-Length': '0', Authorization: `vapid t=${kopf}.${inhalt}.${sig}, k=${keys.pub}` } });
}
