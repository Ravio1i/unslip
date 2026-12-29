// Anmeldung mit Google und Apple (OpenID Connect, Code-Ablauf). Die Rückruf-Adresse ist immer
// <aufgerufene Adresse>/api/auth/<anbieter>/callback, so gehen dev und prod. Angefragt wird nur die E-Mail-Adresse, kein Name.
import { b64, unb64, hash, zufall, hmac, adressHash, geheimDa, Fehler, konto, verbinde } from './anmeldung.js';

const te = new TextEncoder(), td = new TextDecoder();
const ANBIETER = {
  google: {
    auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', jwks: 'https://www.googleapis.com/oauth2/v3/certs',
    iss: ['https://accounts.google.com', 'accounts.google.com'], scope: 'openid email', form: false,
    da: env => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), id: env => env.GOOGLE_CLIENT_ID, geheim: async env => env.GOOGLE_CLIENT_SECRET,
  },
  apple: {
    // Apple schickt die Antwort als Formular (POST) von seiner Seite, sonst gibt es keine Adresse
    auth: 'https://appleid.apple.com/auth/authorize', token: 'https://appleid.apple.com/auth/token', jwks: 'https://appleid.apple.com/auth/keys',
    iss: ['https://appleid.apple.com'], scope: 'email', form: true,
    da: env => !!(env.APPLE_SERVICES_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY), id: env => env.APPLE_SERVICES_ID, geheim: appleGeheimnis,
  },
};
export const verfuegbar = env => Object.fromEntries(Object.entries(ANBIETER).map(([n, a]) => [n, geheimDa(env) && a.da(env)]));

// Apple will statt eines festen Geheimnisses ein kurzlebiges, mit dem privaten Schlüssel (.p8) signiertes Token
async function appleGeheimnis(env, jetzt) {
  const key = await crypto.subtle.importKey('pkcs8', unb64(env.APPLE_PRIVATE_KEY.replace(/-----[^-]+-----|\s/g, '')), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const teil = o => b64(te.encode(JSON.stringify(o))), s = Math.floor(jetzt / 1000);
  const t = teil({ alg: 'ES256', kid: env.APPLE_KEY_ID }) + '.' + teil({ iss: env.APPLE_TEAM_ID, iat: s, exp: s + 300, aud: 'https://appleid.apple.com', sub: env.APPLE_SERVICES_ID });
  return t + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(t)));
}
const setzeKeks = (wert, form, sekunden) => `__Host-o=${wert}; Path=/; Secure; HttpOnly; SameSite=${form ? 'None' : 'Lax'}; Max-Age=${sekunden}`;
const liesKeks = req => (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-o=([\w-]+)/)?.[1];
const nonce = zustand => hash('nonce|' + zustand);
function anbieter(env, name) {
  if (!Object.hasOwn(ANBIETER, name)) throw new Fehler(404, 'weg');
  if (!verfuegbar(env)[name]) throw new Fehler(503, 'aus');
  return ANBIETER[name];
}

// Schritt 1: Adresse beim Anbieter und der Keks mit dem Zustand. Wer schon angemeldet ist und nur verbinden will, steht als
// ich in der Datenbank: Beim Rückruf von Apple schickt der Browser den Keks der Sitzung nicht mit
export async function start(env, name, url, ich = null, jetzt = Date.now()) {
  const a = anbieter(env, name), zustand = zufall(32), z = new URL(a.auth);
  z.search = new URLSearchParams({ client_id: a.id(env), redirect_uri: `${url.origin}/api/auth/${name}/callback`, response_type: 'code', scope: a.scope, state: zustand, nonce: await nonce(zustand), ...(a.form && { response_mode: 'form_post' }) });
  if (ich && !(await env.DB.batch([
    env.DB.prepare('DELETE FROM verbinden WHERE bis<?').bind(jetzt),
    env.DB.prepare('INSERT INTO verbinden SELECT ?1,id,?3 FROM personen WHERE id=?2').bind(await hash(zustand), ich, jetzt + 6e5),
  ]))[1].meta.changes) throw new Fehler(401, 'anmelden'); // Konto gerade gelöscht
  return { url: z.href, keks: setzeKeks(zustand, a.form, 600) };
}
async function verbindetFuer(db, zustand, jetzt) {
  const id = await hash(zustand), z = await db.prepare('SELECT nutzer, bis FROM verbinden WHERE zustand=?').bind(id).first();
  if (!z) return null;
  if ((await db.prepare('DELETE FROM verbinden WHERE zustand=?').bind(id).run()).meta.changes !== 1 || z.bis <= jetzt) throw new Error('verbinden abgelaufen');
  return z.nutzer;
}

let lager = {};
export const leereLager = () => { lager = {}; };
async function schluessel(a, kid, hole, jetzt) {
  let l = lager[a.jwks];
  if (!l || l.bis < jetzt || !l.keys.some(k => k.kid === kid)) {
    const r = await hole(a.jwks); if (!r.ok) throw new Error('jwks');
    l = lager[a.jwks] = { bis: jetzt + 36e5, keys: (await r.json()).keys || [] };
  }
  return l.keys.find(k => k.kid === kid && k.kty === 'RSA');
}
// Prüft das ID-Token: Signatur (RS256), Aussteller, Empfänger, Ablauf und die Einmal-Zahl
async function pruefeToken(a, token, { clientId, erwartet, hole, jetzt }) {
  const t = String(token).split('.'); if (t.length !== 3) throw new Error('form');
  const kopf = JSON.parse(td.decode(unb64(t[0]))), c = JSON.parse(td.decode(unb64(t[1])));
  if (kopf.alg !== 'RS256') throw new Error('alg');
  const jwk = await schluessel(a, kopf.kid, hole, jetzt); if (!jwk) throw new Error('kid');
  const RS = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, RS, false, ['verify']);
  if (!await crypto.subtle.verify(RS.name, key, unb64(t[2]), te.encode(`${t[0]}.${t[1]}`))) throw new Error('signatur');
  const aud = [c.aud].flat();
  if (!a.iss.includes(c.iss) || aud.length !== 1 || aud[0] !== clientId || !(c.exp * 1000 > jetzt - 6e4) || c.nonce !== erwartet || typeof c.sub !== 'string' || !c.sub) throw new Error('inhalt');
  return c;
}

const GRUND = { 'kein konto': 'kein-konto', 'zu oft': 'zu-oft', vergeben: 'vergeben', 'schon da': 'schon-da' };
// Schritt 2: der Rückruf. Liefert { login } für die App (steht dann in der Adresse), den gelöschten Keks und bei einer Anmeldung die Person
export async function rueckruf(env, name, req, url, ip, jetzt = Date.now()) {
  const a = anbieter(env, name), hole = env.HOLE || fetch, keks = setzeKeks('', a.form, 0);
  try {
    const p = a.form ? new URLSearchParams(await req.text()) : url.searchParams, zustand = liesKeks(req);
    if (!zustand || p.get('state') !== zustand) return { login: 'fehler', keks };
    const ich = await verbindetFuer(env.DB, zustand, jetzt);
    if (!p.get('code')) return { login: 'fehler', keks }; // zum Beispiel beim Anbieter abgebrochen
    const r = await hole(a.token, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', code: p.get('code'), redirect_uri: `${url.origin}/api/auth/${name}/callback`, client_id: a.id(env), client_secret: await a.geheim(env, jetzt) }) });
    if (!r.ok) throw new Error('token ' + r.status);
    const c = await pruefeToken(a, (await r.json()).id_token, { clientId: a.id(env), erwartet: await nonce(zustand), hole, jetzt });
    // Nur eine Adresse, die der Anbieter als bestätigt meldet, darf zu einem Konto führen
    const sicher = [true, 'true'].includes(c.email_verified) && typeof c.email === 'string' && c.email.includes('@');
    const w = { anbieter: name, kennung: await hmac(env, `${name}|${c.sub}`), adresse: sicher ? await adressHash(env, c.email) : null };
    if (ich) { await verbinde(env.DB, ich, w); return { login: 'verbunden', keks }; }
    return { login: 'ok', keks, nutzer: await konto(env, w, ip, jetzt) };
  } catch (e) {
    if (e instanceof Fehler && GRUND[e.fehler]) return { login: GRUND[e.fehler], keks };
    console.error('Anmeldung über', name, 'gescheitert:', e.message);
    return { login: 'fehler', keks };
  }
}
