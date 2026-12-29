// „Mit Symptide verbinden“ (ADR-0012): Unslip ist der Client, Symptide fragt die Person und gibt einen Schlüssel nur für sie heraus
// (OAuth 2.0 mit Einmalcode und PKCE). Der Schlüssel darf dort nur Einträge aus Unslip schreiben und löschen, nichts lesen.
// Den Knopf gibt es erst, wenn SYMPTIDE_APP (wrangler.jsonc) und das Secret SYMPTIDE_SECRET da sind.
import { b64, unb64, hash, zufall, Fehler } from './anmeldung.js';

const te = new TextEncoder(), FRIST = 6e5;
export const TABELLEN = [
  // Angefangenes Verbinden, zehn Minuten gültig. zustand ist der SHA-256 von state, sitzung die Anmeldung, in der es anfing,
  // dran = 1, sobald die Person zurück ist
  'CREATE TABLE IF NOT EXISTS symptide_start(zustand TEXT PRIMARY KEY, nutzer TEXT NOT NULL, sitzung TEXT NOT NULL, pruefer TEXT NOT NULL, bis INTEGER NOT NULL, dran INTEGER NOT NULL DEFAULT 0)',
  // Je Person höchstens eine Verbindung. schluessel ist verschlüsselt und verlässt den Server nur in Richtung Symptide
  'CREATE TABLE IF NOT EXISTS symptide_verbindung(nutzer TEXT PRIMARY KEY, schluessel TEXT NOT NULL, seit INTEGER NOT NULL)',
];
export const geht = env => !!env.SYMPTIDE_APP && (env.SYMPTIDE_SECRET || '').length >= 32;

// Die Kennung der Person geht in die Verschlüsselung ein: Ein Schlüssel in der falschen Zeile lässt sich nicht lesen
const aes = async env => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', te.encode('symptide|' + env.SYMPTIDE_SECRET)), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function verschliesse(env, ich, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(ich) }, await aes(env), te.encode(text)));
}
export async function oeffne(env, ich, zu) {
  const [iv, rest] = zu.split('.');
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv), additionalData: te.encode(ich) }, await aes(env), unb64(rest)));
}

const rueck = url => url.origin + '/api/symptide/callback';
const formular = (env, weg, felder) => fetch(`${env.SYMPTIDE_APP}/api/oauth/${weg}`, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(felder).toString() });

// Schritt 1: liefert die Adresse in Symptide, die die App im selben Tab öffnet. Es gilt nur der neueste Anfang einer Person,
// so können nie zwei zugleich eine Verbindung speichern
export async function starte(env, ich, sitzung, url, jetzt = Date.now()) {
  if (!geht(env)) throw new Fehler(503, 'aus');
  const zustand = zufall(32), pruefer = zufall(32), z = new URL(env.SYMPTIDE_APP + '/api/oauth/authorize');
  const [, neu] = await env.DB.batch([
    env.DB.prepare('DELETE FROM symptide_start WHERE bis<? OR nutzer=?').bind(jetzt, ich),
    env.DB.prepare('INSERT INTO symptide_start(zustand, nutzer, sitzung, pruefer, bis) SELECT ?1,id,?3,?4,?5 FROM personen WHERE id=?2').bind(await hash(zustand), ich, sitzung, pruefer, jetzt + FRIST),
  ]);
  if (!neu.meta.changes) throw new Fehler(401, 'anmelden'); // Konto gerade gelöscht
  z.search = new URLSearchParams({ response_type: 'code', client_id: 'unslip', redirect_uri: rueck(url), state: zustand, code_challenge: await hash(pruefer), code_challenge_method: 'S256' });
  return { url: z.href };
}

// Schritt 2: zurück aus Symptide. Liefert, was die App melden soll. ich ist die Person, die in diesem Browser angemeldet ist, oder null, sitzung ihre Anmeldung.
// Nur wer das Verbinden selbst in diesem Browser angefangen hat, darf es beenden. Sonst könnte jemand das Tagebuch einer anderen Person an sein eigenes Konto hängen
export async function rueckruf(env, ich, sitzung, url, nebenbei, jetzt = Date.now()) {
  const db = env.DB, p = url.searchParams, zustand = p.get('state');
  if (!geht(env) || !zustand) return 'fehler';
  if (!ich) return 'anmelden';
  try {
    const id = await hash(zustand), z = await db.prepare('SELECT nutzer, sitzung, pruefer, bis FROM symptide_start WHERE zustand=?').bind(id).first(), ende = db.prepare('DELETE FROM symptide_start WHERE zustand=?').bind(id);
    // dran: Ein Zustand gilt einmal. Die Zeile bleibt stehen, bis die Verbindung gespeichert ist: Trennen, Löschen und ein neuer Anfang
    // nehmen sie weg, dann darf hier nichts mehr entstehen
    if (!z || (await db.prepare('UPDATE symptide_start SET dran=1 WHERE zustand=? AND dran=0').bind(id).run()).meta.changes !== 1) return 'abgelaufen';
    if (z.nutzer !== ich || z.sitzung !== sitzung || z.bis <= jetzt) { await ende.run(); return 'abgelaufen'; }
    if (!p.get('code')) { await ende.run(); return p.get('error') === 'access_denied' ? 'abgebrochen' : 'fehler'; }
    const r = await formular(env, 'token', { grant_type: 'authorization_code', client_id: 'unslip', code: p.get('code'), redirect_uri: rueck(url), code_verifier: z.pruefer });
    if (r.status !== 200) throw new Error('token ' + r.status);
    const neu = (await r.json()).access_token;
    if (typeof neu !== 'string' || !/^[\w.~+/=-]{20,500}$/.test(neu)) throw new Error('token form');
    let alt, da;
    try {
      alt = await schluesselVon(env, ich);
      const zu = await verschliesse(env, ich, neu), nur = 'EXISTS(SELECT 1 FROM symptide_verbindung WHERE nutzer=?1 AND schluessel=?2)';
      da = (await db.batch([
        db.prepare('INSERT OR REPLACE INTO symptide_verbindung SELECT nutzer, ?2, ?3 FROM symptide_start WHERE zustand=?1').bind(id, zu, jetzt),
        // Die Verbindung von früher (gemeinsamer Schlüssel) endet hier, sonst ginge jeder Eintrag doppelt. Was noch wartet, zieht mit um
        ...zieheUm(db, ich, zu), db.prepare(`UPDATE personen SET symptide=0 WHERE id=?1 AND ${nur}`).bind(ich, zu),
        // Neue Fassung für alles Wartende: Was gerade noch an das vorige Ziel unterwegs ist, gilt damit nicht als hier angekommen
        db.prepare(`UPDATE symptide_wartet SET ver=ver||'+' WHERE nutzer=?1 AND ${nur}`).bind(ich, zu),
        ende,
      ]))[0].meta.changes === 1;
    } catch (e) { nebenbei(widerrufe(env, neu)); throw e; }
    if (!da) { nebenbei(widerrufe(env, neu)); return 'abgelaufen'; } // inzwischen getrennt, gelöscht oder neu angefangen
    // War es vorher ein anderes Konto in Symptide, gälte dort der alte Schlüssel sonst weiter
    if (alt) nebenbei(widerrufe(env, alt));
    return 'ok';
  } catch (e) { console.error('Symptide verbinden:', e.name === 'Error' ? e.message : e.name); return 'fehler'; } // nie Code oder Schlüssel
}

// Die Warteschlange von früher (Tabelle symptide) kennt keine Person, sie gehört der mit symptide = 1. Mit ich nur, wenn sie dieser Person gehört
// und deren neue Verbindung (zu) wirklich gespeichert ist
export const zieheUm = (db, ich = null, zu = null) => {
  const wer = 'p.symptide=1 AND (?1 IS NULL OR p.id=?1 AND EXISTS(SELECT 1 FROM symptide_verbindung v WHERE v.nutzer=?1 AND v.schluessel=?2))';
  return [
    db.prepare(`INSERT OR IGNORE INTO symptide_wartet SELECT p.id, s.path, s.ver, s.ab, s.n FROM symptide s JOIN personen p ON ${wer}`).bind(ich, zu),
    db.prepare(`DELETE FROM symptide WHERE EXISTS(SELECT 1 FROM personen p WHERE ${wer})`).bind(ich, zu),
  ];
};

// Der Schlüssel im Klartext, null ohne Verbindung oder wenn er sich nicht mehr lesen lässt
export async function schluesselVon(env, ich) {
  return lesbar(env, ich, await gespeichert(env.DB, ich).first('schluessel'));
}
const gespeichert = (db, ich) => db.prepare('SELECT schluessel FROM symptide_verbindung WHERE nutzer=?').bind(ich);
const lesbar = async (env, ich, zu) => zu && geht(env) ? oeffne(env, ich, zu).catch(() => null) : null;
export const widerrufe = async (env, schluessel) => { try { return (await formular(env, 'revoke', { token: schluessel })).status === 200; } catch (_) { return false; } };
const kontoWeg = (db, ich) => ['symptide_start', 'symptide_verbindung', 'symptide_wartet'].map(t => db.prepare(`DELETE FROM ${t} WHERE nutzer=?`).bind(ich));
// Löscht die Verbindung zusammen mit dem, was in mehr steht, und liefert den Schlüssel, der bis eben galt. Gelesen wird er im selben Schritt:
// Wird gleichzeitig ein Verbinden fertig, bliebe sonst dessen Schlüssel in Symptide gültig
export async function loese(env, ich, mehr = []) {
  const [r] = await env.DB.batch([gespeichert(env.DB, ich), ...kontoWeg(env.DB, ich), ...mehr]);
  return lesbar(env, ich, r.results[0]?.schluessel);
}
// Hier endet die Verbindung immer, auch wenn Symptide gerade nicht antwortet. abgemeldet sagt, ob Symptide es weiß
export async function trenne(env, ich) {
  const schluessel = await loese(env, ich);
  return { abgemeldet: !!schluessel && await widerrufe(env, schluessel) };
}
