import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';

// Kleiner Ersatz für D1 im Speicher, mit den Methoden, die der Server nutzt
function d1() {
  const s = new DatabaseSync(':memory:');
  const satz = (sql, w = []) => ({
    bind: (...x) => satz(sql, x),
    lauf() { const p = s.prepare(sql); return /^\s*SELECT/i.test(sql) ? { results: p.all(...w), meta: {} } : { results: [], meta: { changes: Number(p.run(...w).changes) } }; },
    async all() { return this.lauf(); }, async run() { return this.lauf(); },
    async first(k) { const z = this.lauf().results[0]; return z ? k ? z[k] : z : null; },
  });
  return { roh: s, prepare: sql => satz(sql), async batch(l) { s.exec('BEGIN'); try { const r = l.map(x => x.lauf()); s.exec('COMMIT'); return r; } catch (e) { s.exec('ROLLBACK'); throw e; } } };
}
const O = 'https://test.example', sha = c => createHash('sha256').update(c).digest('base64url');
const personen = db => { db.roh.exec('CREATE TABLE personen(id TEXT PRIMARY KEY, name TEXT NOT NULL, start TEXT NOT NULL, betreiber INTEGER NOT NULL DEFAULT 0, symptide INTEGER NOT NULL DEFAULT 0)'); for (const [id, name, c, eins] of [['eins', 'A', 'AAAA', 1], ['zwei', 'B', 'BBBB', 0]]) db.roh.prepare('INSERT INTO personen VALUES(?,?,?,?,?)').run(id, name, sha(c), eins, eins); return db; };
const env = { DB: personen(d1()) };
async function ruf(weg, body, { s, ...kopf } = {}) {
  const [m, p] = weg.split(' ');
  const r = await worker.fetch(new Request(O + '/api' + p, { method: m, headers: { origin: O, ...(s ? { cookie: '__Host-s=' + s } : {}), ...kopf }, body: m === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env);
  return { st: r.status, o: await r.json(), s: r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/)?.[1] };
}
const rein = async c => (await ruf('POST /code', { code: c })).s;

test('Ohne Anmeldung und von fremder Herkunft geht nichts', async () => {
  assert.equal((await ruf('GET /all')).st, 401);
  assert.equal((await ruf('POST /code', { code: 'AAAA' }, { origin: 'https://boese.example' })).st, 403);
  assert.equal((await ruf('POST /code', { code: 'ZZZZ' })).st, 401);
  assert.equal((await ruf('POST /code', null)).st, 401);
});
test('Personen sind getrennt, ein altes Fenster schreibt nicht ins falsche Konto', async () => {
  const a = await rein('AAAA'), b = await rein('BBBB');
  await ruf('PUT /doc', { path: 'log/eins', data: { kind: 'move', t: '2026-12-23T10:00:00Z' } }, { s: a });
  assert.ok((await ruf('GET /all', null, { s: a })).o.docs['log/eins']);
  assert.deepEqual((await ruf('GET /all', null, { s: b })).o.docs, {});
  assert.equal((await ruf('PUT /doc', { path: 'log/zwei', data: { kind: 'move' } }, { s: b, 'x-ich': 'eins' })).st, 409);
  await ruf('DELETE /doc', { path: 'log/eins' }, { s: b });
  assert.ok((await ruf('GET /all', null, { s: a })).o.docs['log/eins']);
});
test('Einstellungen werden feldweise ergänzt, Einträge nicht', async () => {
  const s = await rein('AAAA'), teil = (path, teil) => ruf('PUT /doc', { path, teil }, { s });
  await teil('meta/zeiten', { bug: { mal: 8 } }); await teil('meta/zeiten', { bug: { halt: 5 }, baer: { mal: 6 } }); await teil('meta/zeiten', { baer: null });
  assert.deepEqual((await ruf('GET /all', null, { s })).o.docs['meta/zeiten'], { bug: { mal: 8, halt: 5 } });
  assert.equal((await teil('log/x', { a: 1 })).st, 400);
});
test('Push nur an echte Dienste, höchstens zehn Geräte', async () => {
  const s = await rein('AAAA'), p = endpoint => ruf('POST /push', { endpoint }, { s });
  for (const u of ['https://boese.example/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.boese.example/x', 'x', null]) assert.equal((await p(u)).st, 400, u);
  for (let i = 0; i < 12; i++) assert.equal((await p('https://fcm.googleapis.com/fcm/send/' + i)).st, 200);
  assert.equal(env.DB.roh.prepare('SELECT count(*) n FROM pushziele').get().n, 10);
});
test('Gescheiterte Erinnerung wird freigegeben und nochmal versucht', async () => {
  const s = await rein('BBBB'), echt = globalThis.fetch; let n = 0, status = 500;
  await ruf('POST /push', { endpoint: 'https://fcm.googleapis.com/fcm/send/b' }, { s });
  globalThis.fetch = async () => { n++; return new Response('', { status }); };
  try {
    assert.equal((await ruf('POST /push/test', {}, { s })).o.n, 0);
    assert.equal(env.DB.roh.prepare("SELECT count(*) n FROM meldungen WHERE nutzer='zwei'").get().n, 0);
    status = 201; assert.equal((await ruf('POST /push/test', {}, { s })).o.n, 1); assert.equal(n, 2);
    assert.equal((await ruf('GET /next', null, { s })).o.alle.length, 1);
    status = 410; await ruf('POST /push/test', {}, { s });
    assert.equal(env.DB.roh.prepare("SELECT count(*) n FROM pushziele WHERE nutzer='zwei'").get().n, 0);
  } finally { globalThis.fetch = echt; }
});
test('Neuer Code ersetzt den alten, andere Geräte lassen sich abmelden', async () => {
  const a = await rein('AAAA'), b = await rein('AAAA'), f = await rein('BBBB'), { code } = (await ruf('POST /code/neu', {}, { s: a })).o;
  assert.match(code, /^[A-Z2-9]{20}$/);
  assert.equal((await ruf('POST /code', { code: 'AAAA' })).st, 401);
  assert.equal((await ruf('POST /code', { code: code.toLowerCase().match(/.{5}/g).join('-') })).st, 200);
  await ruf('POST /abmelden/andere', {}, { s: a });
  assert.deepEqual([(await ruf('GET /all', null, { s: a })).st, (await ruf('GET /all', null, { s: b })).st, (await ruf('GET /all', null, { s: f })).st], [200, 401, 200]);
});
test('Alles löschen trifft nur die eigene Person und braucht die Bestätigung', async () => {
  const a = env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='eins'").get().n, s = await rein('BBBB');
  await ruf('PUT /doc', { path: 'log/f', data: { kind: 'move' } }, { s });
  assert.equal((await ruf('POST /loeschen', {}, { s })).st, 400);
  assert.equal((await ruf('POST /loeschen', { sicher: 'ja' }, { s })).st, 200);
  assert.equal((await ruf('GET /all', null, { s })).st, 401);
  assert.deepEqual([env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='zwei'").get().n, env.DB.roh.prepare("SELECT count(*) n FROM eintraege WHERE nutzer='eins'").get().n], [0, a]);
});
test('Zu viele Anmeldeversuche werden gebremst', async () => {
  env.BREMSE = { limit: async () => ({ success: false }) };
  assert.equal((await ruf('POST /code', { code: 'BBBB' })).st, 429);
  delete env.BREMSE;
});
test('Empfehlungen nur nach eigenem Einschalten', async () => {
  const s = await rein('BBBB'), frage = z => ruf('POST /empfehlungen', { zeilen: z }, { s }), z = ['Abends: 3 von 3 Einträgen mittel oder stark'], schalte = tipps => ruf('PUT /doc', { path: 'meta/ki', teil: { tipps } }, { s });
  let n = 0; env.AI = { run: async () => { n++; return { response: '1: Steh öfter kurz auf.' }; } };
  try {
    assert.equal((await ruf('POST /empfehlungen', { zeilen: z })).st, 401);
    assert.equal((await frage(z)).st, 403); await schalte(true);
    assert.deepEqual((await frage(z)).o, { tipps: [{ zu: 0, text: 'Steh öfter kurz auf.' }] });
    assert.equal((await frage('x')).st, 400);
    await schalte(false); assert.equal((await frage(z)).st, 403); assert.equal(n, 1);
    await schalte(true); env.AI = { run: async () => { throw new Error('Kontingent'); } }; assert.equal((await frage(z)).st, 503);
  } finally { delete env.AI; }
});
test('Spaziergang: der Server meldet das Ende einmal, nach Pause oder Abbruch gar nicht', async () => {
  const s = await rein('BBBB'), echt = globalThis.fetch, n = () => env.DB.roh.prepare("SELECT count(*) n FROM meldungen WHERE nutzer='zwei' AND k LIKE 'uhr-%'").get().n;
  const lauf = async () => { let p; worker.scheduled({}, env, { waitUntil: x => { p = x; } }); return p; }, stell = teil => ruf('PUT /doc', { path: 'meta/uhr', teil }, { s });
  await ruf('POST /push', { endpoint: 'https://fcm.googleapis.com/fcm/send/b' }, { s });
  globalThis.fetch = async () => new Response('', { status: 201 });
  try {
    await stell({ bis: Date.now() + 9 * 6e4, min: 20 }); await lauf(); assert.equal(n(), 0);
    await stell({ bis: null, min: null }); await lauf(); assert.equal(n(), 0);
    // Während der Server wartet, wird pausiert
    await stell({ bis: Date.now() - 1500, min: 20 }); const w = lauf(); await new Promise(f => setTimeout(f, 100)); await stell({ bis: null }); await w; assert.equal(n(), 0);
    await stell({ bis: Date.now() - 3000, min: 20 }); await lauf(); await lauf(); assert.equal(n(), 1);
    assert.equal((await ruf('GET /next', null, { s })).o.alle.find(m => m.art === 'uhr').titel, '20 Minuten sind um');
  } finally { globalThis.fetch = echt; }
});

test('Der Zugang endet, sobald die Person nicht mehr in der Tabelle steht', async () => {
  const s = await rein('BBBB'); assert.equal((await ruf('GET /all', null, { s })).st, 200);
  env.DB.roh.exec("DELETE FROM personen WHERE id='zwei'");
  assert.equal((await ruf('GET /all', null, { s })).st, 401); assert.equal((await ruf('POST /code', { code: 'BBBB' })).st, 401);
});
