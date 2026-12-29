import { neueSchluessel, sende } from './push.js';
import { faellig, uhrBald, uhrMeldung } from './plan.js';
import { empfiehl, gueltig as zeilenOk } from './ki.js';
import { TABELLEN as WARTET, an as symptideAn, altDa, merkeVor, sende as anSymptide } from './symptide.js';
import * as Verbindung from './verbindung.js';
import * as Oidc from './oidc.js';
import { TABELLE as EINWILLIGUNGEN, FASSUNG, gilt, eingewilligt, willigeEin } from './einwilligung.js';
import { b64, unb64, hash, zufall, Fehler, TABELLEN, mailDa, mailStart, mailPruefe, konto, verbinde, liste, trenne, codeAus } from './anmeldung.js';

const TAG = 864e5, SITZUNG = 390 * TAG;
const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
// Push geht nur an echte Push-Dienste, nicht an beliebige Adressen
const DIENST = /(^fcm\.googleapis\.com|\.push\.services\.mozilla\.com|\.push\.apple\.com|\.notify\.windows\.com)$/;
const PFAD = /^(log|meta)\/[\w-]{1,60}$/;

// Je Datenbank einmal. Gemerkt wird nur, dass die Tabellen stehen, nie das Promise: Es gehört zu einer Anfrage, und endet die vorher,
// scheitern alle, die darauf warten
const bereit = new WeakSet();
async function schema(db) {
  if (bereit.has(db)) return;
  await tabellen(db); bereit.add(db);
}
const tabellen = db => db.batch([
  // Wer die App nutzt. start ist der SHA-256 des Startcodes, betreiber = 1 zeigt „Mein Katalog“, symptide = 1 heißt: Einträge
  // gehen mit dem gemeinsamen Schlüssel von früher ins Tagebuch Symptide, neue Verbindungen stehen in symptide_verbindung. Von Hand trägt man Personen nur hier ein, Namen gehören nicht ins Repo.
  // '-' als start oder als code heißt: kein Zugangscode
  'CREATE TABLE IF NOT EXISTS personen(id TEXT PRIMARY KEY, name TEXT NOT NULL, start TEXT NOT NULL, betreiber INTEGER NOT NULL DEFAULT 0, symptide INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS frage(id TEXT PRIMARY KEY, bis INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS codes(nutzer TEXT PRIMARY KEY, code TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS eintraege(nutzer TEXT NOT NULL, path TEXT NOT NULL, data TEXT NOT NULL, t TEXT, PRIMARY KEY(nutzer, path))',
  'CREATE INDEX IF NOT EXISTS eintraege_t ON eintraege(nutzer, t)',
  'CREATE TABLE IF NOT EXISTS sitzungen(id TEXT PRIMARY KEY, nutzer TEXT NOT NULL, bis INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS passkeys(id TEXT PRIMARY KEY, nutzer TEXT NOT NULL, spki TEXT NOT NULL, alg INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS pushziele(endpoint TEXT PRIMARY KEY, nutzer TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS meldungen(nutzer TEXT NOT NULL, k TEXT NOT NULL, ms INTEGER NOT NULL, inhalt TEXT NOT NULL, PRIMARY KEY(nutzer, k))',
  EINWILLIGUNGEN,
  ...WARTET,
  ...Verbindung.TABELLEN,
  ...TABELLEN,
].map(s => db.prepare(s)));

const keks = req => (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-s=([\w-]+)/)?.[1];
const setzeKeks = (v, s) => ({ 'set-cookie': `__Host-s=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${s}` });
// Legt eine Sitzung an und liefert ihren Keks. Wer gerade gelöscht wird, bekommt keine mehr
async function sitzung(db, ich) {
  const s = zufall(32);
  const [neu] = await db.batch([
    db.prepare('INSERT INTO sitzungen SELECT ?1,id,?3 FROM personen WHERE id=?2').bind(await hash(s), ich, Date.now() + SITZUNG),
    db.prepare('DELETE FROM sitzungen WHERE bis<?').bind(Date.now()),
    db.prepare('DELETE FROM frage WHERE bis<?').bind(Date.now()),
  ]);
  if (!neu.meta.changes) throw new Fehler(401, 'anmelden');
  return setzeKeks(s, SITZUNG / 1000);
}
const neueSitzung = async (db, ich) => json({ in: true, ich }, 200, await sitzung(db, ich));
// Kennung der angemeldeten Person oder null
async function angemeldet(req, env) {
  const s = keks(req);
  return s ? env.DB.prepare('SELECT p.id FROM sitzungen s JOIN personen p ON p.id=s.nutzer WHERE s.id=? AND s.bis>?').bind(await hash(s), Date.now()).first('id') : null;
}
async function neueFrage(db) {
  const c = zufall(32);
  await db.prepare('INSERT INTO frage VALUES(?,?)').bind(c, Date.now() + 5 * 6e4).run();
  return c;
}
// Prüft Art, Herkunft und die einmal gültige Zufallsfrage einer Passkey-Antwort
async function pruefeClient(db, roh, art, origin) {
  const c = JSON.parse(new TextDecoder().decode(roh));
  if (c.type !== art || c.origin !== origin) return false;
  const r = await db.prepare('DELETE FROM frage WHERE id=? AND bis>?').bind(String(c.challenge), Date.now()).run();
  return r.meta.changes === 1;
}
// WebAuthn liefert ES256-Signaturen als DER, WebCrypto will r und s mit je 32 Byte
function derZuRoh(d) {
  const out = new Uint8Array(64); let i = 2;
  for (const o of [0, 32]) {
    const n = d[i + 1]; let v = d.slice(i + 2, i + 2 + n); i += 2 + n;
    while (v.length > 32) v = v.slice(1);
    out.set(v, o + 32 - v.length);
  }
  return out;
}
// Liefert die Kennung der Person, der der Passkey gehört, sonst null
async function pruefePasskey(db, b, url) {
  const pk = await db.prepare('SELECT k.nutzer, k.spki, k.alg FROM passkeys k JOIN personen p ON p.id=k.nutzer WHERE k.id=?').bind(String(b.id)).first();
  if (!pk) return null;
  const client = unb64(b.client), auth = unb64(b.auth);
  if (!await pruefeClient(db, client, 'webauthn.get', url.origin)) return null;
  if (b64(auth.slice(0, 32)) !== await hash(url.hostname) || (auth[32] & 5) !== 5) return null; // anwesend und geprüft
  const daten = new Uint8Array([...auth, ...new Uint8Array(await crypto.subtle.digest('SHA-256', client))]);
  const es = pk.alg === -7, a = es ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('spki', unb64(pk.spki), a, false, ['verify']);
  const ok = await crypto.subtle.verify(es ? { name: 'ECDSA', hash: 'SHA-256' } : a, key, es ? derZuRoh(unb64(b.sig)) : unb64(b.sig), daten);
  return ok ? pk.nutzer : null;
}
async function schluessel(db) {
  const da = () => db.prepare("SELECT v FROM kv WHERE k='vapid'").first('v');
  let v = await da();
  if (!v) { await db.prepare("INSERT OR IGNORE INTO kv VALUES('vapid',?)").bind(JSON.stringify(await neueSchluessel())).run(); v = await da(); }
  return JSON.parse(v);
}
// Beide prüfen die Einwilligung noch einmal im selben Schritt: Wird gleichzeitig alles gelöscht, bliebe der Eintrag sonst liegen
const schreibe = (db, ich, pfad, daten) => db.prepare(`INSERT INTO eintraege SELECT ?1,?2,?3,?4 WHERE ${gilt('?1')} ON CONFLICT(nutzer, path) DO UPDATE SET data=?3, t=?4`).bind(ich, pfad, JSON.stringify(daten), typeof daten.t === 'string' ? daten.t : null);
// Nur einzelne Felder ändern, null löscht das Feld
const ergaenze = (db, ich, pfad, teil) => db.prepare(`INSERT INTO eintraege SELECT ?1,?2,json_patch('{}',?3),NULL WHERE ${gilt('?1')} ON CONFLICT(nutzer, path) DO UPDATE SET data=json_patch(data,?3)`).bind(ich, pfad, JSON.stringify(teil));
// Hat die Prüfung im selben Schritt etwas abgelehnt? Dann darf die App den Eintrag nicht für gesendet halten
const fehlt = r => !r.meta.changes, OHNE_JA = () => json({ fehler: 'einwilligung' }, 403), ABGEMELDET = () => json({ fehler: 'anmelden' }, 401);
// Ein in der App erstellter Code (codes) ersetzt den aus personen
const werHat = async (db, code) => db.prepare('SELECT p.id FROM personen p LEFT JOIN codes c ON c.nutzer=p.id WHERE coalesce(c.code, p.start)=?').bind(await hash(code)).first('id');
const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 Zeichen, 20 davon sind 100 Bit
const neuerCode = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => ZEICHEN[b & 31]).join('');
const gueltig = (p, d) => PFAD.test(p) && d && typeof d === 'object' && !Array.isArray(d) && JSON.stringify(d).length < 20000;

// Was Gesundheitsdaten annimmt oder weitergibt. Abrufen, Herunterladen und Löschen gehen immer
const NUR_MIT = ['PUT /doc', 'POST /import', 'POST /empfehlungen', 'POST /push', 'POST /push/test', 'POST /symptide/start'];
// Alles zu einer Person außer dem, was Verbindung.loese löscht. Ein Test vergleicht das mit den Tabellen
const EINTRAEGE = ['eintraege', 'meldungen', 'pushziele', 'passkeys', 'sitzungen', 'einwilligungen'], KONTO = [...EINTRAEGE, 'codes', 'wege', 'verbinden'];

async function api(req, env, ctx) {
  const url = new URL(req.url), db = env.DB, weg = req.method + ' ' + url.pathname.slice(4);
  const ip = req.headers.get('cf-connecting-ip') || '-', oidc = url.pathname.match(/^\/api\/auth\/(google|apple)\/(start|callback)$/);
  // Hin zu Google oder Apple und zurück. Der Rückruf von Apple ist ein POST von dessen Seite, ihn schützt der Keks mit dem Zustand
  if (oidc && req.method === (oidc[2] === 'callback' && oidc[1] === 'apple' ? 'POST' : 'GET')) {
    await schema(db);
    const kopf = new Headers({ 'cache-control': 'no-store' });
    if (oidc[2] === 'start') { const z = await Oidc.start(env, oidc[1], url); kopf.set('location', z.url); kopf.append('set-cookie', z.keks); }
    else {
      const z = await Oidc.rueckruf(env, oidc[1], req, url, ip); kopf.set('location', '/?login=' + z.login); kopf.append('set-cookie', z.keks);
      if (z.nutzer) kopf.append('set-cookie', (await sitzung(db, z.nutzer))['set-cookie']);
    }
    return new Response(null, { status: 302, headers: kopf });
  }
  if (req.method !== 'GET' && req.headers.get('origin') !== url.origin) return json({ fehler: 'herkunft' }, 403);
  await schema(db);
  const body = req.method === 'GET' ? {} : await req.json().catch(() => null) || {};

  // Ohne Anmeldung erreichbar, darum gebremst
  if (['POST /code', 'POST /login/start', 'POST /login', 'POST /auth/email/start', 'POST /auth/email/verify', 'POST /wege/email'].includes(weg) && env.BREMSE && !(await env.BREMSE.limit({ key: ip })).success) return json({ fehler: 'zu oft' }, 429);
  if (weg === 'POST /code') {
    const c = String(body.code || '').toUpperCase().replace(/[^A-Z2-9]/g, '');
    const ich = await werHat(db, c);
    return ich ? neueSitzung(db, ich) : json({ fehler: 'code' }, 401);
  }
  if (weg === 'POST /login/start') return json({ challenge: await neueFrage(db) });
  if (weg === 'POST /login') {
    const wer = await pruefePasskey(db, body, url).catch(() => null);
    return wer ? neueSitzung(db, wer) : json({ fehler: 'passkey' }, 401);
  }
  // Welche Wege es hier gibt. Ohne die Secrets dazu bleibt es beim Zugangscode und dem Passkey
  if (weg === 'GET /auth/providers') return json({ email: mailDa(env), ...Oidc.verfuegbar(env) });
  if (weg === 'POST /auth/email/start') return json(await mailStart(env, body, ip));
  if (weg === 'POST /auth/email/verify') return neueSitzung(db, await konto(env, await mailPruefe(env, body), ip));
  const ich = await angemeldet(req, env);
  // Zurück aus Symptide, aufgerufen vom Browser. Code und Zustand verschwinden dabei aus der Adresse
  if (weg === 'GET /symptide/callback') return new Response(null, { status: 302, headers: { location: '/?symptide=' + await Verbindung.rueckruf(env, ich, ich && await hash(keks(req)), url, p => ctx?.waitUntil(p)), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
  if (!ich) return json({ fehler: 'anmelden' }, 401);
  if (weg === 'GET /ich') return json({ ich }); // nach dem Rückweg von Google oder Apple: Wer ist jetzt angemeldet?
  // Ein noch offenes Fenster der vorher angemeldeten Person darf nichts in dieses Konto schreiben
  if (![null, ich].includes(req.headers.get('x-ich'))) return json({ fehler: 'person' }, 409);

  if (NUR_MIT.includes(weg) && !await eingewilligt(db, ich)) return OHNE_JA();

  // Läuft nach der Antwort weiter und darf scheitern, der Eintrag ist da schon gespeichert
  const nebenbei = () => { if (symptideAn(env)) ctx?.waitUntil(anSymptide(env).catch(e => console.log('Symptide', String(e)))); };
  switch (weg) {
    case 'GET /all': {
      const alle = url.searchParams.has('alles');
      const { results } = await db.prepare(`SELECT path, data FROM eintraege WHERE nutzer=?1 AND (path LIKE 'meta/%' OR path IN (SELECT path FROM eintraege WHERE nutzer=?1 AND path LIKE 'log/%' ORDER BY t DESC LIMIT ${alle ? 100000 : 2000}))`).bind(ich).all();
      const person = await db.prepare(`SELECT p.name, p.betreiber, p.symptide, v.seit, ${gilt('p.id')} ja FROM personen p LEFT JOIN symptide_verbindung v ON v.nutzer=p.id WHERE p.id=?`).bind(ich).first();
      if (!person) return ABGEMELDET(); // Konto gerade gelöscht
      const { name, betreiber, symptide, seit, ja } = person, knopf = Verbindung.geht(env);
      // Die Einträge sind schon JSON. Unverändert durchreichen spart Rechenzeit
      return new Response(`{"ich":${JSON.stringify({ id: ich, name, einwilligung: !!ja, betreiber: !!betreiber, symptide: altDa(env) && !!symptide || knopf && !!seit, ...(knopf && { symptideKnopf: true, ...(seit && { symptideSeit: seit }) }) })},"docs":{${results.map(r => JSON.stringify(r.path) + ':' + r.data).join(',')}}}`, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }
    case 'POST /einwilligung':
      if (body.gesundheit !== true || body.alter !== true || body.fassung !== FASSUNG) return json({ fehler: 'daten' }, 400);
      return await willigeEin(db, ich, await hash(keks(req))) ? json({ ok: true }) : ABGEMELDET();
    case 'PUT /doc':
      if (body.teil) {
        if (!/^meta\//.test(body.path) || !gueltig(body.path, body.teil)) return json({ fehler: 'daten' }, 400);
        return fehlt(await ergaenze(db, ich, body.path, body.teil).run()) ? OHNE_JA() : json({ ok: true });
      }
      if (!gueltig(body.path, body.data)) return json({ fehler: 'daten' }, 400);
      if (fehlt((await db.batch([schreibe(db, ich, body.path, body.data), ...merkeVor(env, ich, body.path, body.data)]))[0])) return OHNE_JA();
      nebenbei();
      return json({ ok: true });
    case 'DELETE /doc':
      await db.batch([db.prepare('DELETE FROM eintraege WHERE nutzer=? AND path=?').bind(ich, String(body.path)), ...merkeVor(env, ich, String(body.path), null)]);
      nebenbei();
      return json({ ok: true });
    case 'POST /import': {
      const e = Object.entries(body.docs || {});
      if (!e.length || !e.every(([p, d]) => gueltig(p, d))) return json({ fehler: 'daten' }, 400);
      for (let i = 0; i < e.length; i += 50) if ((await db.batch(e.slice(i, i + 50).map(([p, d]) => schreibe(db, ich, p, d)))).some(fehlt)) return OHNE_JA();
      return json({ n: e.length });
    }
    case 'POST /empfehlungen': {
      if (!zeilenOk(body.zeilen)) return json({ fehler: 'daten' }, 400);
      // Ohne eigenes Einschalten geht nichts an die KI, auch nicht aus einem alten Fenster
      const an = await db.prepare("SELECT data FROM eintraege WHERE nutzer=? AND path='meta/ki'").bind(ich).first('data');
      if (!an || JSON.parse(an).tipps !== true) return json({ fehler: 'aus' }, 403);
      if (env.BREMSE && !(await env.BREMSE.limit({ key: 'ki-' + ich })).success) return json({ fehler: 'zu oft' }, 429);
      // Keine Zeilen ins Protokoll. Ist das freie Tageskontingent verbraucht, schlägt der Aufruf fehl und kostet nichts
      try { return json({ tipps: await empfiehl(env.AI, body.zeilen) }); } catch (_) { return json({ fehler: 'ki' }, 503); }
    }
    case 'POST /passkey/start': return json({ challenge: await neueFrage(db) });
    case 'POST /passkey':
      if (![-7, -257].includes(body.alg) || !await pruefeClient(db, unb64(body.client), 'webauthn.create', url.origin)) return json({ fehler: 'passkey' }, 400);
      // Wird gleichzeitig das Konto gelöscht, darf davon nichts übrig bleiben, auch kein Passkey und kein Code
      return fehlt(await db.prepare('INSERT INTO passkeys SELECT ?1,id,?3,?4 FROM personen WHERE id=?2').bind(String(body.id), ich, String(body.spki), body.alg).run()) ? ABGEMELDET() : json({ ok: true });
    // Handy verloren: alles außer dieser Anmeldung beenden, auch Fingerabdrücke und Erinnerungen
    case 'POST /abmelden/andere':
      await db.batch([
        db.prepare('DELETE FROM sitzungen WHERE nutzer=? AND id<>?').bind(ich, await hash(keks(req))),
        db.prepare('DELETE FROM passkeys WHERE nutzer=?').bind(ich),
        db.prepare('DELETE FROM pushziele WHERE nutzer=?').bind(ich),
      ]);
      return json({ ok: true });
    case 'POST /code/neu': {
      const c = neuerCode();
      return fehlt(await db.prepare('INSERT OR REPLACE INTO codes SELECT id,?2 FROM personen WHERE id=?1').bind(ich, await hash(c)).run()) ? ABGEMELDET() : json({ code: c });
    }
    case 'GET /wege': return json(await liste(db, ich));
    case 'POST /wege/verbinden': { const z = await Oidc.start(env, String(body.anbieter), url, ich); return json({ url: z.url }, 200, { 'set-cookie': z.keks }); }
    case 'POST /wege/email': await verbinde(db, ich, await mailPruefe(env, body)); return json(await liste(db, ich));
    case 'DELETE /wege': return json(await trenne(db, ich, String(body.anbieter)));
    case 'POST /symptide/start': return json(await Verbindung.starte(env, ich, await hash(keks(req)), url));
    case 'DELETE /symptide': return json(await Verbindung.trenne(env, ich));
    case 'POST /code/aus': return json(await codeAus(db, ich));
    // Beides ist ein Widerruf der Einwilligung und meldet überall ab. /loeschen nimmt Einträge und Einstellungen, Zugangscode und verbundene
    // Wege gelten weiter. /konto/loeschen nimmt alles zu dieser Person
    case 'POST /loeschen':
    case 'POST /konto/loeschen': {
      const ganz = weg === 'POST /konto/loeschen';
      if (body.sicher !== 'ja') return json({ fehler: 'daten' }, 400);
      const symptideKey = await Verbindung.loese(env, ich, [
        // Offene Codes per E-Mail hängen an der Adresse, die steht nur in wege. Darum zuerst
        ...(ganz ? [db.prepare('DELETE FROM mailcodes WHERE adresse IN (SELECT adresse FROM wege WHERE nutzer=?)').bind(ich)] : []),
        ...(ganz ? KONTO : EINTRAEGE).map(t => db.prepare(`DELETE FROM ${t} WHERE nutzer=?`).bind(ich)),
        db.prepare('DELETE FROM symptide WHERE EXISTS (SELECT 1 FROM personen WHERE id=? AND symptide=1)').bind(ich),
        ...(ganz ? [db.prepare('DELETE FROM personen WHERE id=?').bind(ich)] : []),
      ]);
      // Weiß Symptide davon nichts, muss die Person dort selbst trennen: Den Schlüssel gibt es hier nicht mehr
      return json({ ok: true, ...(symptideKey && !await Verbindung.widerrufe(env, symptideKey) && { symptideOffen: true }) }, 200, setzeKeks('', 0));
    }
    case 'POST /logout':
      await db.prepare('DELETE FROM sitzungen WHERE id=?').bind(await hash(keks(req))).run();
      return json({ ok: true }, 200, setzeKeks('', 0));
    case 'GET /push/key': return json({ key: (await schluessel(db)).pub });
    case 'POST /push': {
      const u = URL.canParse(body.endpoint) && new URL(body.endpoint);
      if (!u || u.protocol !== 'https:' || !DIENST.test(u.hostname)) return json({ fehler: 'daten' }, 400);
      const [neu] = await db.batch([
        db.prepare(`INSERT OR REPLACE INTO pushziele SELECT ?1,?2 WHERE ${gilt('?2')}`).bind(u.href, ich),
        db.prepare('DELETE FROM pushziele WHERE nutzer=?1 AND rowid NOT IN (SELECT rowid FROM pushziele WHERE nutzer=?1 ORDER BY rowid DESC LIMIT 10)').bind(ich),
        db.prepare("INSERT OR REPLACE INTO kv VALUES('origin',?)").bind(url.origin),
      ]);
      return fehlt(neu) ? OHNE_JA() : json({ ok: true });
    }
    case 'DELETE /push':
      await db.prepare('DELETE FROM pushziele WHERE nutzer=? AND endpoint=?').bind(ich, String(body.endpoint)).run();
      return json({ ok: true });
    case 'POST /push/test':
      return json({ n: await melde(db, ich, { key: 'test-' + zufall(8), art: 'test', titel: 'Es klappt', text: 'So sehen deine Erinnerungen aus.' }) });
    case 'GET /next': {
      const { results } = await db.prepare('SELECT ms, inhalt FROM meldungen WHERE nutzer=? AND ms>? ORDER BY ms DESC LIMIT 5').bind(ich, Date.now() - 20 * 6e4).all();
      const alle = results.filter(r => results[0].ms - r.ms < 6e4).map(r => JSON.parse(r.inhalt)); // was zusammen fällig wurde
      return json({ ...alle[0], alle });
    }
  }
  return json({ fehler: 'weg' }, 404);
}

// Jede Meldung geht wegen des eindeutigen Schlüssels höchstens einmal raus
async function melde(db, wer, m) {
  const neu = await db.prepare(`INSERT OR IGNORE INTO meldungen SELECT ?1,?2,?3,?4 WHERE ${gilt('?1')}`).bind(wer, m.key, Date.now(), JSON.stringify(m)).run();
  if (!neu.meta.changes) return 0;
  const { results } = await db.prepare('SELECT endpoint FROM pushziele WHERE nutzer=?').bind(wer).all();
  if (!results.length) return 0;
  const k = await schluessel(db), origin = await db.prepare("SELECT v FROM kv WHERE k='origin'").first('v');
  const ok = await Promise.all(results.map(async ({ endpoint }) => {
    try {
      const r = await sende(endpoint, k, origin);
      if (r.status === 404 || r.status === 410) await db.prepare('DELETE FROM pushziele WHERE endpoint=?').bind(endpoint).run();
      else if (!r.ok) console.log('Push abgelehnt', r.status, await r.text());
      return r.ok;
    } catch (e) { console.log('Push fehlgeschlagen', String(e)); return false; }
  }));
  // Kein Gerät erreicht: Eintrag wieder freigeben, dann versucht es der nächste Lauf im Zeitfenster nochmal
  if (!ok.some(Boolean)) await db.prepare('DELETE FROM meldungen WHERE nutzer=? AND k=?').bind(wer, m.key).run();
  return ok.filter(Boolean).length;
}

async function takt(env) {
  const db = env.DB, ms = Date.now();
  await schema(db);
  await anSymptide(env, ms).catch(e => console.log('Symptide', String(e)));
  const { results } = await db.prepare(`SELECT DISTINCT nutzer FROM pushziele WHERE nutzer IN (SELECT id FROM personen) AND ${gilt('pushziele.nutzer')}`).all();
  for (const { nutzer } of results) await erinnere(db, nutzer, ms).catch(e => console.log('Erinnerung', String(e)));
  if (new Date(ms).getUTCMinutes() === 0) await db.batch([
    db.prepare('DELETE FROM meldungen WHERE ms<?').bind(ms - 3 * TAG),
    db.prepare('DELETE FROM frage WHERE bis<?').bind(ms),
    db.prepare('DELETE FROM sitzungen WHERE bis<?').bind(ms),
  ]);
  await Promise.all(results.map(r => uhr(db, r.nutzer, ms).catch(e => console.log('Uhr', String(e)))));
}
// Der Cron kommt nur jede Minute. Endet der Spaziergang in der nächsten Minute, hier bis dahin warten (kostet keine Rechenzeit)
// und noch einmal nachsehen, ob er inzwischen pausiert, abgebrochen oder in der offenen App zu Ende ist
const lies = async (db, wer, pfad) => JSON.parse(await db.prepare('SELECT data FROM eintraege WHERE nutzer=? AND path=?').bind(wer, pfad).first('data') || '{}');
async function uhr(db, wer, ms) {
  const u = await lies(db, wer, 'meta/uhr');
  if (!uhrBald(ms, u)) return;
  await new Promise(f => setTimeout(f, Math.max(0, u.bis + 2000 - Date.now())));
  if ((await lies(db, wer, 'meta/uhr')).bis === u.bis) await melde(db, wer, uhrMeldung(u));
}
async function erinnere(db, wer, ms) {
  const plan = await db.prepare("SELECT data FROM eintraege WHERE nutzer=? AND path='meta/plan'").bind(wer).first('data');
  const { results } = await db.prepare("SELECT path, data FROM eintraege WHERE nutzer=? AND t>? AND path LIKE 'log/%' ORDER BY t DESC LIMIT 50").bind(wer, new Date(ms - 3 * 36e5).toISOString()).all();
  const log = results.map(r => ({ ...JSON.parse(r.data), id: r.path.slice(4) }));
  for (const m of faellig(ms, plan ? JSON.parse(plan) : {}, log, await lies(db, wer, 'meta/uhr'))) await melde(db, wer, m);
}

export default {
  async fetch(req, env, ctx) {
    try { return await api(req, env, ctx); } catch (e) { if (e instanceof Fehler) return json({ fehler: e.fehler }, e.status); console.log(String(e && e.stack || e)); return json({ fehler: 'server' }, 500); }
  },
  scheduled: (_, env, ctx) => ctx.waitUntil(takt(env)),
};
