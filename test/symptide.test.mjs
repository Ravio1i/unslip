import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';
import { sende, wandle } from '../src/symptide.js';
import { JA } from './hilfe/ja.mjs';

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
const O = 'https://test.example', ZIEL = 'https://ziel.example/api/unslip', sha = c => createHash('sha256').update(c).digest('base64url'), t = '2026-12-25T10:00:00.000Z';
const personen = db => { db.roh.exec('CREATE TABLE personen(id TEXT PRIMARY KEY, name TEXT NOT NULL, start TEXT NOT NULL, betreiber INTEGER NOT NULL DEFAULT 0, symptide INTEGER NOT NULL DEFAULT 0)'); for (const [id, name, c, eins] of [['eins', 'A', 'AAAA', 1], ['zwei', 'B', 'BBBB', 0]]) db.roh.prepare('INSERT INTO personen VALUES(?,?,?,?,?)').run(id, name, sha(c), eins, eins); return db; };
const env = { DB: personen(d1()), SYMPTIDE_URL: ZIEL, SYMPTIDE_KEY: 'geheim' };
let neben = [], post = [], status = 200, waehrend = null;
globalThis.fetch = async (url, o) => { assert.equal(url, ZIEL); assert.equal(o.headers.authorization, 'Bearer geheim'); post.push(JSON.parse(o.body)); await waehrend?.(); if (!status) throw new Error('Netz'); return new Response('{}', { status }); };
async function ruf(weg, body, s) {
  const [m, p] = weg.split(' '), r = await worker.fetch(new Request(O + '/api' + p, { method: m, headers: { origin: O, ...(s ? { cookie: '__Host-s=' + s } : {}) }, body: m === 'GET' ? undefined : JSON.stringify(body) }), env, { waitUntil: p => neben.push(p) });
  const l = neben; neben = []; await Promise.all(l);
  return { st: r.status, o: await r.json(), s: r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/)?.[1] };
}
const rein = async code => { const { s } = await ruf('POST /code', { code }); await ruf('POST /einwilligung', JA, s); return s; }, wartet = () => env.DB.roh.prepare('SELECT (SELECT count(*) FROM symptide)+(SELECT count(*) FROM symptide_wartet) n').get().n;
const lauf = f => { post = []; status = 200; waehrend = null; return f(); };

test('Einträge werden verständlich übersetzt, Notizen bleiben hier', () => {
  assert.deepEqual(wandle({ kind: 'session', t, r: 'beweglich', titel: 'Einheit Beweglich', min: 12, offen: true, after: { lv: 'leicht', dir: 'besser', note: 'GEHEIM', t }, later: { lv: 'keine', dir: 'gleich', t } }),
    { kind: 'unslip', name: 'Einheit Beweglich', t, tags: ['etwa 12 Min.', 'danach besser', 'danach Schmerz leicht', 'später gleich', 'später kein Schmerz'] });
  assert.deepEqual(wandle({ kind: 'pain', t, level: 'stark', reach: 'wade', stellen: [{ a: 'kribbeln', p: [1, 2, 3] }, { lv: 'stark', p: [1, 2, 3] }], note: 'GEHEIM' }), { kind: 'symptom', name: 'Rückenschmerzen', level: 3, t, tags: ['bis Wade', 'Kribbeln'] });
  assert.deepEqual(wandle({ kind: 'night', t, level: 'mittel', pos: ['bauch'] }), { kind: 'symptom', name: 'Rückenschmerzen', level: 2, t, tags: ['Nacht'] });
  assert.deepEqual(wandle({ kind: 'pain', t, level: 'keine', reach: 'ruecken' }), { kind: 'unslip', name: 'Keine Rückenschmerzen', t });
  assert.deepEqual(wandle({ kind: 'session', t, stop: 'katze', after: { dir: 'raus', t } }).tags, ['abgebrochen', 'danach weiter ins Bein']);
  assert.deepEqual([{ r: 'ruhig' }, { r: 'e-1', rn: 'Meine' }, { r: 'katze' }, { r: 'test' }].map(x => wandle({ kind: 'session', t, ...x }).name), ['Einheit Ruhig', 'Einheit Meine', 'Einheit', 'Bewegungstest']); // alte Einträge
  for (const d of [{ kind: 'move', t }, { kind: 'note', t, note: 'x' }, { kind: 'nerv', t }, { kind: 'pain', t }, { kind: 'pain', level: 'stark' }]) assert.equal(wandle(d), null);
});
test('Nur diese eine Person, Änderung und Löschen treffen denselben Eintrag', () => lauf(async () => {
  const a = await rein('AAAA'), b = await rein('BBBB'), e = { kind: 'session', t, titel: 'Einheit Kraft', offen: true };
  await ruf('PUT /doc', { path: 'log/x', data: e }, b); await ruf('DELETE /doc', { path: 'log/x' }, b); assert.equal(post.length, 0);
  await ruf('PUT /doc', { path: 'log/x', data: { kind: 'move', t } }, a); await ruf('PUT /doc', { path: 'meta/plan', teil: { ziel: 3 } }, a); assert.equal(post.length, 0);
  await ruf('PUT /doc', { path: 'log/x', data: e }, a); await ruf('PUT /doc', { path: 'log/x', data: { ...e, after: { dir: 'besser', t } } }, a); await ruf('DELETE /doc', { path: 'log/x' }, a);
  assert.deepEqual(post.map(p => [p.id, p.data?.tags]), [['x', undefined], ['x', ['danach besser']], ['x', undefined]]);
  assert.equal(post[2].data, null); assert.equal(wartet(), 0);
  assert.deepEqual([(await ruf('GET /all', null, a)).o.ich.symptide, (await ruf('GET /all', null, b)).o.ich.symptide], [true, false]);
}));
test('Symptide nicht erreichbar: Unslip speichert trotzdem, der Eintrag kommt später', () => lauf(async () => {
  const a = await rein('AAAA'), jetzt = Date.now();
  for (status of [0, 500, 401]) assert.equal((await ruf('PUT /doc', { path: 'log/y' + status, data: { kind: 'pain', t, level: 'leicht' } }, a)).st, 200);
  assert.equal(wartet(), 3); status = 200; post = [];
  await sende(env, jetzt); assert.equal(post.length, 0); // noch nicht wieder dran
  await sende(env, jetzt + 2 * 6e4); assert.equal(post.length, 3); assert.equal(wartet(), 0);
}));
test('Ändert sich ein Eintrag während des Sendens, kommt am Ende die neue Fassung an', () => lauf(async () => {
  const a = await rein('AAAA'), e = level => ({ kind: 'pain', t, level });
  waehrend = async () => { waehrend = null; await ruf('PUT /doc', { path: 'log/z', data: e('stark') }, a); };
  await ruf('PUT /doc', { path: 'log/z', data: e('leicht') }, a);
  assert.deepEqual(post.map(p => p.data.level), [1, 3]); assert.equal(wartet(), 0);
}));
test('Löscht eine andere Person ihr Konto, bleibt Wartendes stehen', () => lauf(async () => {
  const a = await rein('AAAA'), b = await rein('BBBB'); status = 500;
  await ruf('PUT /doc', { path: 'log/q', data: { kind: 'pain', t, level: 'leicht' } }, a); assert.equal(wartet(), 1);
  assert.equal((await ruf('POST /loeschen', { sicher: 'ja' }, b)).st, 200); assert.equal(wartet(), 1);
  assert.equal((await ruf('POST /loeschen', { sicher: 'ja' }, a)).st, 200); assert.equal(wartet(), 0);
}));
test('Was noch in der Warteschlange von früher steht, geht weiter raus', () => lauf(async () => {
  const a = await rein('AAAA'); status = 500; await ruf('PUT /doc', { path: 'log/frueher', data: { kind: 'pain', t, level: 'leicht' } }, a); status = 200; post = [];
  env.DB.roh.exec("DELETE FROM symptide_wartet; INSERT INTO symptide VALUES('log/frueher', 'alt', 0, 0)");
  await sende(env); assert.deepEqual(post.map(p => [p.id, p.data.level]), [['frueher', 1]]); assert.equal(wartet(), 0);
}));
test('Ohne Schlüssel passiert nichts, Abgelehntes hält nichts auf', () => lauf(async () => {
  const a = await rein('AAAA'); status = 400;
  await ruf('PUT /doc', { path: 'log/w', data: { kind: 'pain', t, level: 'leicht' } }, a); assert.equal(wartet(), 0);
  delete env.SYMPTIDE_KEY; post = [];
  await ruf('PUT /doc', { path: 'log/v', data: { kind: 'pain', t, level: 'leicht' } }, a); assert.deepEqual([post.length, wartet()], [0, 0]);
}));
