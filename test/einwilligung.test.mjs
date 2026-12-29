// Ohne ausdrückliches Ja keine Gesundheitsdaten, und löschen heißt wirklich alles (ADR-0013)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { FASSUNG } from '../src/einwilligung.js';
import { hash } from '../src/anmeldung.js';
import { d1 } from './hilfe/d1.mjs';
import { JA } from './hilfe/ja.mjs';

const O = 'https://test.example', eintrag = { path: 'log/eins', data: { kind: 'pain', level: 'leicht', t: '2026-12-29T10:00:00Z' } };
async function aufbau(mehr = {}) {
  const env = { DB: d1(), ...mehr }, sql = (q, ...w) => env.DB.roh.prepare(q).all(...w), leg = (q, ...w) => env.DB.roh.prepare(q).run(...w);
  const ruf = async (weg, body, s) => {
    const [method, p] = weg.split(' '), neben = [];
    const r = await worker.fetch(new Request(O + '/api' + p, { method, headers: { origin: O, ...(s && { cookie: '__Host-s=' + s }) }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env, { waitUntil: x => neben.push(x) });
    await Promise.all(neben); return { st: r.status, o: await r.json(), s: r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/)?.[1] };
  };
  const takt = async () => { let p; worker.scheduled(null, env, { waitUntil: x => { p = x; } }); await p; };
  await ruf('GET /all');
  const rein = async id => { leg('INSERT INTO personen(id, name, start, symptide) VALUES(?,?,?,?)', id, 'Test', await hash(id.repeat(4)), +(id === 'A')); return (await ruf('POST /code', { code: id.repeat(4) })).s; };
  return { env, sql, leg, ruf, takt, a: await rein('A'), b: await rein('B') };
}
const abfang = async f => { const echt = globalThis.fetch, post = []; globalThis.fetch = async (u, o) => { post.push({ u: String(u), body: o.body }); return new Response('{}', { status: 200 }); }; try { await f(post); } finally { globalThis.fetch = echt; } };

test('Ohne Einwilligung nimmt der Server keine Gesundheitsdaten an und gibt keine weiter, lesen und löschen gehen trotzdem', async () => {
  const { sql, ruf, a } = await aufbau();
  for (const weg of ['PUT /doc', 'POST /import', 'POST /empfehlungen', 'POST /push', 'POST /push/test', 'POST /symptide/start']) { const r = await ruf(weg, eintrag, a); assert.deepEqual([r.st, r.o.fehler], [403, 'einwilligung'], weg); }
  assert.equal(sql('SELECT * FROM eintraege').length, 0);
  const { st, o } = await ruf('GET /all?alles', null, a); assert.deepEqual([st, o.ich.einwilligung], [200, false]);
  assert.equal((await ruf('DELETE /doc', eintrag, a)).st, 200);
});
test('Es braucht beide Haken und die aktuelle Fassung, danach geht es, aber nur für diese Person', async () => {
  const { sql, leg, ruf, a, b } = await aufbau();
  for (const x of [{}, { ...JA, alter: false }, { ...JA, gesundheit: 'ja' }, { ...JA, fassung: FASSUNG - 1 }]) assert.equal((await ruf('POST /einwilligung', x, a)).st, 400);
  assert.equal((await ruf('POST /einwilligung', JA)).st, 401);
  assert.equal((await ruf('POST /einwilligung', JA, a)).st, 200);
  assert.deepEqual([(await ruf('PUT /doc', eintrag, a)).st, (await ruf('PUT /doc', eintrag, b)).st], [200, 403]);
  assert.equal((await ruf('GET /all', null, a)).o.ich.einwilligung, true);
  assert.deepEqual(sql('SELECT nutzer, fassung FROM einwilligungen').map(z => ({ ...z })), [{ nutzer: 'A', fassung: FASSUNG }]); assert.ok(sql('SELECT t FROM einwilligungen')[0].t > 1e12);
  leg('UPDATE einwilligungen SET fassung=0'); // ein geänderter Text fragt neu, der Eintrag bleibt
  assert.equal((await ruf('PUT /doc', eintrag, a)).st, 403); assert.ok((await ruf('GET /all', null, a)).o.docs['log/eins']);
});
test('Ohne Einwilligung schweigen auch die Erinnerungen, und an Symptide geht nur noch, dass etwas gelöscht ist', () => abfang(async post => {
  const { sql, leg, ruf, takt, a } = await aufbau({ SYMPTIDE_URL: 'https://alt.example/unslip', SYMPTIDE_KEY: 'k' });
  await ruf('POST /einwilligung', JA, a); await ruf('PUT /doc', eintrag, a); assert.equal(post.length, 1);
  await ruf('POST /push', { endpoint: 'https://fcm.googleapis.com/x' }, a);
  leg("INSERT INTO eintraege VALUES('A','meta/uhr',?,NULL)", JSON.stringify({ bis: Date.now() - 1000, min: 10 }));
  leg('DELETE FROM einwilligungen'); leg("INSERT INTO symptide_wartet VALUES('A','log/eins','v',0,0)"); post.length = 0;
  await takt(); assert.equal(post.length, 0); assert.equal(sql('SELECT * FROM meldungen').length, 0); assert.equal(sql('SELECT * FROM symptide_wartet').length, 1);
  await ruf('DELETE /doc', eintrag, a); assert.deepEqual(post.map(p => JSON.parse(p.body)), [{ id: 'eins', data: null }]);
  await ruf('POST /einwilligung', JA, a); post.length = 0; await takt(); assert.ok(post.some(p => p.u === 'https://fcm.googleapis.com/x'), 'mit Einwilligung meldet dieselbe Uhr');
}));
test('Alle Daten löschen ist auch ein Widerruf, das Konto bleibt', async () => {
  const { sql, ruf, a } = await aufbau();
  await ruf('POST /einwilligung', JA, a); await ruf('PUT /doc', eintrag, a); assert.equal((await ruf('POST /loeschen', { sicher: 'ja' }, a)).st, 200);
  assert.deepEqual([sql('SELECT * FROM eintraege').length, sql('SELECT * FROM einwilligungen').length], [0, 0]);
  const { s } = await ruf('POST /code', { code: 'AAAA' }); assert.equal((await ruf('GET /all', null, s)).o.ich.einwilligung, false);
});
test('Konto löschen entfernt alles dieser Person aus jeder Tabelle und lässt andere in Ruhe', async () => {
  const { sql, leg, ruf, a, b } = await aufbau();
  const mitNutzer = sql("SELECT m.name FROM sqlite_master m, pragma_table_info(m.name) i WHERE m.type='table' AND i.name='nutzer'").map(z => z.name);
  // Jede Tabelle mit einer Person bekommt für beide eine Zeile, auch eine, die es heute noch nicht gibt
  for (const s of [a, b]) { await ruf('POST /einwilligung', JA, s); await ruf('PUT /doc', eintrag, s); }
  for (const t of mitNutzer) for (const n of ['A', 'B']) {
    if (sql(`SELECT 1 FROM ${t} WHERE nutzer=?`, n).length) continue;
    const sp = sql(`SELECT name, type FROM pragma_table_info('${t}')`);
    leg(`INSERT INTO ${t}(${sp.map(x => x.name)}) VALUES(${sp.map(() => '?')})`, ...sp.map(x => x.name === 'nutzer' ? n : x.type === 'INTEGER' ? 1 : t + n));
  }
  const da = n => mitNutzer.filter(t => sql(`SELECT 1 FROM ${t} WHERE nutzer=?`, n).length);
  assert.deepEqual([da('A'), da('B')], [mitNutzer, mitNutzer]);
  assert.equal((await ruf('POST /konto/loeschen', {}, a)).st, 400); assert.deepEqual(da('A'), mitNutzer);
  const r = await ruf('POST /konto/loeschen', { sicher: 'ja' }, a); assert.deepEqual([r.st, r.s], [200, '']);
  assert.deepEqual([da('A'), da('B')], [[], mitNutzer]); assert.deepEqual(sql('SELECT id FROM personen').map(z => z.id), ['B']);
  assert.deepEqual([(await ruf('GET /all', null, a)).st, (await ruf('POST /code', { code: 'AAAA' })).st, (await ruf('GET /all', null, b)).st], [401, 401, 200]);
});
// Lässt etwas genau zwischen der Prüfung am Anfang und dem Speichern passieren
const dazwischen = (env, muster, f) => { const echt = env.DB.prepare; env.DB.prepare = sql => { if (muster.test(sql)) { env.DB.prepare = echt; f(); } return echt(sql); }; };
test('Verschwindet die Einwilligung während des Speicherns, erfährt es die App und behält den Eintrag', async () => {
  for (const [weg, body] of [['PUT /doc', eintrag], ['PUT /doc', { path: 'meta/x', teil: { a: 1 } }], ['POST /import', { docs: { 'log/eins': eintrag.data } }]]) {
    const { env, sql, leg, ruf, a } = await aufbau(); await ruf('POST /einwilligung', JA, a);
    dazwischen(env, /INSERT INTO eintraege/, () => leg('DELETE FROM einwilligungen'));
    const r = await ruf(weg, body, a); assert.deepEqual([r.st, r.o.fehler], [403, 'einwilligung'], weg); assert.equal(sql('SELECT * FROM eintraege').length, 0);
  }
});
test('Ein Ja, das sich mit dem Löschen überschneidet, hebt den Widerruf nicht auf', async () => {
  const { env, sql, leg, ruf, a } = await aufbau();
  dazwischen(env, /INTO einwilligungen/, () => leg("DELETE FROM sitzungen WHERE nutzer='A'")); // so wie bei „Alle meine Daten löschen“, die Person bleibt
  assert.equal((await ruf('POST /einwilligung', JA, a)).st, 401); assert.equal(sql('SELECT * FROM einwilligungen').length, 0);
});
test('Wird das Konto gleichzeitig gelöscht, bleibt nichts Neues davon liegen', async () => {
  for (const [weg, body, tab, st] of [['POST /code/neu', {}, 'codes', 401], ['POST /push', { endpoint: 'https://fcm.googleapis.com/x' }, 'pushziele', 403],
    ['POST /code', { code: 'AAAA' }, 'sitzungen', 401], ['POST /wege/verbinden', { anbieter: 'google' }, 'verbinden', 401], ['POST /symptide/start', {}, 'symptide_start', 401]]) {
    const { env, sql, leg, ruf, a } = await aufbau({ AUTH_SECRET: 'a'.repeat(32), GOOGLE_CLIENT_ID: 'x', GOOGLE_CLIENT_SECRET: 'x', SYMPTIDE_APP: 'https://symptide.example', SYMPTIDE_SECRET: 's'.repeat(32) }); await ruf('POST /einwilligung', JA, a);
    dazwischen(env, new RegExp('INTO ' + tab), () => { for (const t of ['personen WHERE id', 'sitzungen WHERE nutzer', 'einwilligungen WHERE nutzer']) leg(`DELETE FROM ${t}='A'`); });
    const r = await ruf(weg, body, a); assert.equal(r.st, st, weg); assert.equal(r.o.code, undefined); assert.equal(sql(`SELECT * FROM ${tab} WHERE nutzer='A'`).length, 0, tab);
  }
});
test('Wird das Konto während des Abrufs gelöscht, heißt es abgemeldet statt Serverfehler', async () => {
  const { env, leg, ruf, a } = await aufbau(); dazwischen(env, /SELECT p\.name/, () => leg("DELETE FROM personen WHERE id='A'"));
  assert.equal((await ruf('GET /all', null, a)).st, 401);
});
test('Konto löschen nimmt auch offene Codes per E-Mail mit, die nur an der Adresse hängen', async () => {
  const { sql, leg, ruf, a } = await aufbau();
  for (const [n, x] of [['A', 'adresse-a'], ['B', 'adresse-b']]) { leg('INSERT INTO wege VALUES(?,?,?,?)', 'email', x, n, x); leg('INSERT INTO mailcodes(id, adresse, code, bis) VALUES(?,?,?,?)', n, x, 'c', 9e15); }
  await ruf('POST /konto/loeschen', { sicher: 'ja' }, a); assert.deepEqual(sql('SELECT id FROM mailcodes').map(z => z.id), ['B']);
});
test('Die App schickt die Fassung, die der Server verlangt, und fragt mit zwei Haken, die nicht gesetzt sind', () => {
  const lies = n => readFileSync(new URL('../public/' + n, import.meta.url), 'utf8'), app = lies('app.js');
  assert.equal(+lies('store.js').match(/FASSUNG = (\d+)/)[1], FASSUNG);
  const seite = app.slice(app.indexOf('\neinwilligung(){'), app.indexOf('\nprivat:'));
  assert.equal(seite.split('<input type="checkbox" required>').length, 3); assert.doesNotMatch(seite, /checked/);
  for (const t of ['Ich willige ein, dass Unslip meine Gesundheitsdaten speichert', 'mindestens 16 Jahre', 'jederzeit widerrufen', 'data-sichern', 'data-kontoweg', 'data-raus']) assert.ok(seite.includes(t), t);
  // Ohne Ja führt jede Seite hierher. Eine Kopie von früher kennt das Feld nicht und sperrt niemanden aus
  assert.ok(app.includes("const fehltJa=()=>db.ich().einwilligung===false;")); assert.ok(app.includes("function show(){if(da&&fehltJa()&&cur!='start')cur='einwilligung';else if(cur=='einwilligung')cur='heute';"));
});
