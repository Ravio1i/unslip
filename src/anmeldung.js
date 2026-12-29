// Anmeldung mit einem Code per E-Mail und die Wege, die an einem Konto hängen (E-Mail, Google, Apple), siehe ADR-0010.
// Adressen und Kennungen stehen nie im Klartext in der Datenbank, nur als HMAC mit dem Secret AUTH_SECRET.
// Ändert sich AUTH_SECRET, findet kein verbundener Weg mehr zu seinem Konto.
const te = new TextEncoder(), STUNDE = 36e5, TAG = 864e5;
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const hash = async s => b64(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? te.encode(s) : s));
export const zufall = n => b64(crypto.getRandomValues(new Uint8Array(n)));
// Ein Fehler, den die App kennt. Alles andere wird zu 500
export class Fehler extends Error { constructor(status, fehler) { super(fehler); this.status = status; this.fehler = fehler; } }

export const CODE_MINUTEN = 10, VERSUCHE = 5, JE_ADRESSE_STUNDE = 5, JE_IP_STUNDE = 20, ALLE_TAG = 500, NEU_JE_IP_TAG = 5, NEU_TAG = 200;
export const TABELLEN = [
  // Wege zu einem Konto. kennung und adresse sind HMACs. adresse ist die bestätigte Adresse dahinter, sie führt immer zum selben Konto
  'CREATE TABLE IF NOT EXISTS wege(anbieter TEXT NOT NULL, kennung TEXT NOT NULL, nutzer TEXT NOT NULL, adresse TEXT, PRIMARY KEY(anbieter, kennung))',
  'CREATE INDEX IF NOT EXISTS wege_adresse ON wege(adresse)',
  'CREATE INDEX IF NOT EXISTS wege_nutzer ON wege(nutzer)',
  'CREATE TABLE IF NOT EXISTS mailcodes(id TEXT PRIMARY KEY, adresse TEXT NOT NULL, code TEXT NOT NULL, versuche INTEGER NOT NULL DEFAULT 0, bis INTEGER NOT NULL)',
  // Zählt Mails und neue Konten für die Grenzen. Nach einem Tag gelöscht
  'CREATE TABLE IF NOT EXISTS zaehler(was TEXT NOT NULL, t INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS zaehler_was ON zaehler(was, t)',
  // Wer beim Weg zu Google oder Apple schon angemeldet war und ihn nur verbinden will
  'CREATE TABLE IF NOT EXISTS verbinden(zustand TEXT PRIMARY KEY, nutzer TEXT NOT NULL, bis INTEGER NOT NULL)',
];

export const geheimDa = env => (env.AUTH_SECRET || '').length >= 32;
export const mailDa = env => geheimDa(env) && (env.MAIL_MODE === 'log' || !!(env.SCW_SECRET_KEY && env.SCW_PROJECT_ID && env.MAIL_FROM));
export async function hmac(env, text) {
  if (!geheimDa(env)) throw new Fehler(503, 'aus');
  const k = await crypto.subtle.importKey('raw', te.encode(env.AUTH_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', k, te.encode(text)));
}
export const adressHash = (env, email) => hmac(env, 'mail|' + email.trim().toLowerCase());
// Vergleicht zwei gleich lange Texte, ohne früher aufzuhören
function gleich(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// Sechs Ziffern, jede Zahl gleich wahrscheinlich
function ziffern() {
  const z = new Uint32Array(1);
  do crypto.getRandomValues(z); while (z[0] >= 4294000000);
  return String(z[0] % 1e6).padStart(6, '0');
}
const zahl = (db, was, seit) => db.prepare('SELECT count(*) n FROM zaehler WHERE was=? AND t>?').bind(was, seit).first('n');

/* ---------- Code per E-Mail ---------- */
// Der Betreff verrät nichts über die App, er steht oft auf dem Sperrbildschirm
const mailText = c => [`Dein Code: ${c}`, `Dein Code zum Anmelden bei Unslip: ${c}\n\nEr gilt ${CODE_MINUTEN} Minuten. Wenn du dich nicht anmelden wolltest, kannst du diese Mail ignorieren.`];
// Versand über Scaleway in Paris. MAIL_MODE=log (nur lokal) schreibt den Code stattdessen ins Protokoll
async function sende(env, an, code) {
  if (env.MAIL_MODE === 'log') return console.log('Anmeldecode:', code);
  const [subject, text] = mailText(code); let r;
  try {
    r = await (env.HOLE || fetch)('https://api.scaleway.com/transactional-email/v1alpha1/regions/fr-par/emails', {
      method: 'POST', headers: { 'X-Auth-Token': env.SCW_SECRET_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from: { email: env.MAIL_FROM, name: 'Unslip' }, to: [{ email: an }], subject, text, project_id: env.SCW_PROJECT_ID }),
    });
  } catch (_) {}
  if (!r?.ok) { console.error('Mailversand:', r?.status ?? 'nicht erreichbar'); throw new Fehler(503, 'mail'); } // nur der Status, nie Adresse oder Code
}
export async function mailStart(env, body, ip, jetzt = Date.now()) {
  if (!mailDa(env)) throw new Fehler(503, 'aus');
  const db = env.DB, email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z0-9-]{2,}$/.test(email)) throw new Fehler(400, 'adresse');
  const adresse = await adressHash(env, email), ipHash = await hmac(env, 'ip|' + ip);
  if (await zahl(db, 'e|' + adresse, jetzt - STUNDE) >= JE_ADRESSE_STUNDE || await zahl(db, 'i|' + ipHash, jetzt - STUNDE) >= JE_IP_STUNDE || await zahl(db, 'mail', jetzt - TAG) >= ALLE_TAG) throw new Fehler(429, 'zu oft');
  const id = zufall(24), code = ziffern();
  await db.batch([
    db.prepare('DELETE FROM mailcodes WHERE adresse=? OR bis<?').bind(adresse, jetzt), // nur der neueste Code einer Adresse gilt
    db.prepare('DELETE FROM zaehler WHERE t<?').bind(jetzt - TAG),
    db.prepare('INSERT INTO mailcodes(id, adresse, code, bis) VALUES(?,?,?,?)').bind(id, adresse, await hmac(env, `code|${id}|${code}`), jetzt + CODE_MINUTEN * 6e4),
    ...['e|' + adresse, 'i|' + ipHash, 'mail'].map(w => db.prepare('INSERT INTO zaehler VALUES(?,?)').bind(w, jetzt)),
  ]);
  try { await sende(env, email, code); }
  catch (e) { await db.prepare('DELETE FROM mailcodes WHERE id=?').bind(id).run(); throw e; }
  return { challenge: id };
}
// Prüft den Code und liefert den Weg dazu
export async function mailPruefe(env, body, jetzt = Date.now()) {
  const db = env.DB, falsch = () => new Fehler(401, 'code'), id = String(body.challenge || ''), code = String(body.code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(code)) throw falsch();
  const z = await db.prepare('SELECT adresse, code FROM mailcodes WHERE id=? AND bis>?').bind(id, jetzt).first();
  if (!z) throw falsch();
  // Erst zählen, dann vergleichen: So helfen auch viele Versuche zur selben Zeit nicht weiter
  if ((await db.prepare('UPDATE mailcodes SET versuche=versuche+1 WHERE id=? AND versuche<?').bind(id, VERSUCHE).run()).meta.changes !== 1 || !gleich(z.code, await hmac(env, `code|${id}|${code}`))) throw falsch();
  // Ein Code gilt genau einmal: nur wer ihn löscht, kommt hinein
  if ((await db.prepare('DELETE FROM mailcodes WHERE id=?').bind(id).run()).meta.changes !== 1) throw falsch();
  return { anbieter: 'email', kennung: z.adresse, adresse: z.adresse };
}

/* ---------- Konten und ihre Wege ---------- */
// Wer aus personen gelöscht wurde, kommt nicht mehr hinein und blockiert auch keinen Weg
const verwaist = db => db.prepare('DELETE FROM wege WHERE nutzer NOT IN (SELECT id FROM personen)');
const finde = async (db, w) => await db.prepare('SELECT w.nutzer FROM wege w JOIN personen p ON p.id=w.nutzer WHERE w.anbieter=? AND w.kennung=?').bind(w.anbieter, w.kennung).first('nutzer')
  || w.adresse && await db.prepare('SELECT w.nutzer FROM wege w JOIN personen p ON p.id=w.nutzer WHERE w.adresse=? LIMIT 1').bind(w.adresse).first('nutzer') || null;
const merke = (db, w, nutzer) => db.prepare('INSERT OR IGNORE INTO wege(anbieter, kennung, nutzer, adresse) SELECT ?1,?2,id,?4 FROM personen WHERE id=?3').bind(w.anbieter, w.kennung, nutzer, w.adresse || null);

// Kennung der Person zu einem geprüften Weg. Dieselbe bestätigte Adresse führt immer zum selben Konto.
// Neue Konten gibt es nur mit KONTEN_OFFEN=1
export async function konto(env, w, ip, jetzt = Date.now()) {
  const db = env.DB, da = await finde(db, w);
  if (da) { await db.batch([verwaist(db), merke(db, w, da)]); return da; }
  if (env.KONTEN_OFFEN !== '1') throw new Fehler(403, 'kein konto');
  const ipHash = 'n|' + await hmac(env, 'ip|' + ip);
  if (await zahl(db, ipHash, jetzt - TAG) >= NEU_JE_IP_TAG || await zahl(db, 'neu', jetzt - TAG) >= NEU_TAG) throw new Fehler(429, 'zu oft');
  const id = zufall(16);
  await db.batch([
    verwaist(db),
    db.prepare('DELETE FROM zaehler WHERE t<?').bind(jetzt - TAG),
    // Meldet sich dieselbe Adresse zweimal zugleich an, entsteht trotzdem nur ein Konto. start '-' heißt: kein Zugangscode
    db.prepare("INSERT INTO personen(id, name, start) SELECT ?1, '', '-' WHERE NOT EXISTS(SELECT 1 FROM wege WHERE anbieter=?2 AND kennung=?3 OR adresse=?4)").bind(id, w.anbieter, w.kennung, w.adresse || null),
    db.prepare('INSERT OR IGNORE INTO wege(anbieter, kennung, nutzer, adresse) SELECT ?1,?2,id,?3 FROM personen WHERE id=?4').bind(w.anbieter, w.kennung, w.adresse || null, id),
    ...[ipHash, 'neu'].map(x => db.prepare('INSERT INTO zaehler VALUES(?,?)').bind(x, jetzt)),
  ]);
  const wer = await finde(db, w);
  if (wer !== id) await merke(db, w, wer).run();
  return wer;
}
// Hängt einen geprüften Weg an das angemeldete Konto. Konten werden dabei nie zusammengelegt
export async function verbinde(db, ich, w) {
  await verwaist(db).run();
  const wem = await finde(db, w);
  if (wem && wem !== ich) throw new Fehler(409, 'vergeben');
  if (await db.prepare('SELECT 1 da FROM wege WHERE nutzer=? AND anbieter=? AND kennung<>?').bind(ich, w.anbieter, w.kennung).first('da')) throw new Fehler(409, 'schon da');
  await merke(db, w, ich).run();
}
const CODE_GILT = "EXISTS(SELECT 1 FROM personen p LEFT JOIN codes c ON c.nutzer=p.id WHERE p.id=?1 AND coalesce(c.code, p.start)<>'-')";
export async function liste(db, ich) {
  const { results } = await db.prepare('SELECT DISTINCT anbieter FROM wege WHERE nutzer=? ORDER BY anbieter').bind(ich).all();
  return { wege: results.map(r => r.anbieter), code: !!await db.prepare(`SELECT ${CODE_GILT} da`).bind(ich).first('da') };
}
// Ein Weg muss bleiben. Ein Passkey zählt nicht: Mit dem Gerät wäre auch das Konto weg
export async function trenne(db, ich, anbieter) {
  const r = await db.prepare(`DELETE FROM wege WHERE nutzer=?1 AND anbieter=?2 AND (${CODE_GILT} OR EXISTS(SELECT 1 FROM wege WHERE nutzer=?1 AND anbieter<>?2))`).bind(ich, anbieter).run();
  const l = await liste(db, ich);
  if (!r.meta.changes && l.wege.includes(anbieter)) throw new Fehler(409, 'letzter');
  return l;
}
// Der Zugangscode lässt sich erst abschalten, wenn es zwei andere Wege gibt
export async function codeAus(db, ich) {
  const r = await db.prepare("INSERT OR REPLACE INTO codes(nutzer, code) SELECT ?1, '-' WHERE (SELECT count(DISTINCT anbieter) FROM wege WHERE nutzer=?1)>=2").bind(ich).run();
  if (!r.meta.changes) throw new Fehler(409, 'letzter');
  return liste(db, ich);
}
