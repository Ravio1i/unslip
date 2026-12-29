import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { sende } from '../src/symptide.js';
import { d1 } from './hilfe/d1.mjs';
import { JA } from './hilfe/ja.mjs';

const O = 'https://test.example', APP = 'https://tagebuch.example', ALT = 'https://alt.example/api/unslip', RUECK = O + '/api/symptide/callback', t = '2026-12-28T10:00:00.000Z';
const sha = x => createHash('sha256').update(x).digest('base64url'), schmerz = (level = 'leicht') => ({ kind: 'pain', t, level });

// Ein nachgestelltes Symptide: gibt Codes und Schlüssel aus und merkt sich, was ankommt
async function aufbau(mehr = {}) {
  const env = { DB: d1(), SYMPTIDE_APP: APP, SYMPTIDE_SECRET: 'g'.repeat(32), ...mehr }, sql = (q, ...w) => env.DB.roh.prepare(q).all(...w);
  const sy = { codes: new Map(), gilt: new Map(), post: [], weg: [], token: null, beimTausch: null, status: null, waehrend: null, nr: 0 };
  globalThis.fetch = async (url, o) => {
    const js = (x, status = 200) => new Response(JSON.stringify(x), { status }), key = o.headers.authorization?.slice(7);
    if (url === ALT) { const w = sy.waehrend; sy.waehrend = null; await w?.(); sy.post.push({ key, alt: true, ...JSON.parse(o.body) }); return js({}); }
    const p = new URLSearchParams(o.body);
    if (url === APP + '/api/oauth/token') {
      if (sy.token) return sy.token(js);
      const w = sy.beimTausch; sy.beimTausch = null; await w?.();
      const z = sy.codes.get(p.get('code')); sy.codes.delete(p.get('code'));
      if (!z || p.get('grant_type') !== 'authorization_code' || p.get('client_id') !== 'unslip' || p.get('redirect_uri') !== RUECK || sha(p.get('code_verifier')) !== z.challenge) return js({ error: 'invalid_grant' }, 400);
      const k = `schluessel-${++sy.nr}-`.padEnd(43, 'x'); sy.gilt.set(k, z.wer); return js({ access_token: k, token_type: 'Bearer', scope: 'eintraege:schreiben' });
    }
    if (url === APP + '/api/oauth/revoke') { if (sy.status === 0) throw new TypeError('Netz'); sy.weg.push(p.get('token')); sy.gilt.delete(p.get('token')); return js({}); }
    assert.equal(url, APP + '/api/unslip');
    const w = sy.waehrend; sy.waehrend = null; await w?.();
    if (!sy.gilt.has(key)) return js({}, 401);
    if (sy.status === 0) throw new TypeError('Netz');
    if (sy.status) return js({}, sy.status);
    sy.post.push({ wer: sy.gilt.get(key), ...JSON.parse(o.body) }); return js({});
  };
  const frage = async (weg, body, s) => {
    const neben = [], [method, p] = weg.split(' ');
    const r = await worker.fetch(new Request(O + '/api' + p, { method, headers: { ...(method !== 'GET' && { origin: O }), ...(s && { cookie: '__Host-s=' + s }) }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env, { waitUntil: x => neben.push(x) });
    await Promise.all(neben); return r;
  };
  const ruf = async (...a) => { const r = await frage(...a); return { st: r.status, o: await r.json(), s: r.headers.get('set-cookie')?.match(/__Host-s=([\w-]*)/)?.[1] }; };
  await ruf('GET /all');
  const rein = async (id, symptide = 0) => { env.DB.roh.prepare('INSERT INTO personen(id, name, start, symptide) VALUES(?,?,?,?)').run(id, 'Test', sha(id.toUpperCase().repeat(4)), symptide); const { s } = await ruf('POST /code', { code: id.repeat(4) }); await ruf('POST /einwilligung', JA, s); return s; };
  const start = async s => new URL((await ruf('POST /symptide/start', {}, s)).o.url);
  // Wie die Person in Symptide zustimmt: liefert die Rückkehr mit Code
  const zustimmen = (u, wer) => { const code = 'code' + ++sy.nr; sy.codes.set(code, { wer, challenge: u.searchParams.get('code_challenge') }); return `?code=${code}&state=${u.searchParams.get('state')}`; };
  const zurueck = async (q, s) => { const r = await frage('GET /symptide/callback' + q, null, s); assert.equal(r.status, 302); assert.equal(r.headers.get('cache-control'), 'no-store'); return r.headers.get('location'); };
  const verbinde = async (s, wer) => zurueck(zustimmen(await start(s), wer), s);
  const lege = (path, data, s) => ruf('PUT /doc', { path: 'log/' + path, data }, s), ich = async s => (await ruf('GET /all', null, s)).o.ich;
  const wartet = () => sql('SELECT nutzer, path FROM symptide_wartet').map(x => x.nutzer + ' ' + x.path);
  return { env, sql, sy, frage, ruf, start, zustimmen, zurueck, verbinde, lege, ich, wartet, rein, a: await rein('a'), b: await rein('b') };
}

test('Der ganze Weg: anfangen, zustimmen, Schlüssel holen, senden', async () => {
  const { sql, sy, start, zustimmen, zurueck, lege, ich, ruf, a } = await aufbau();
  assert.deepEqual([(await ich(a)).symptide, (await ich(a)).symptideKnopf, (await ich(a)).symptideSeit], [false, true, undefined]);
  await lege('vorher', schmerz(), a);
  const u = await start(a), q = Object.fromEntries(u.searchParams);
  assert.equal(u.origin + u.pathname, APP + '/api/oauth/authorize'); assert.match(q.state, /^[\w-]{43}$/); assert.match(q.code_challenge, /^[\w-]{43}$/);
  assert.deepEqual({ ...q, state: '', code_challenge: '' }, { response_type: 'code', client_id: 'unslip', redirect_uri: RUECK, state: '', code_challenge: '', code_challenge_method: 'S256' });
  assert.equal(await zurueck(zustimmen(u, 'A'), a), '/?symptide=ok');
  await lege('x', schmerz('stark'), a); await ruf('DELETE /doc', { path: 'log/x' }, a);
  assert.deepEqual(sy.post.map(p => [p.wer, p.id, p.data?.level]), [['A', 'x', 3], ['A', 'x', undefined]]); // was vorher da war, wird nicht nachgetragen
  // Der Browser erfährt nur, dass verbunden ist, und in der Datenbank steht kein Schlüssel im Klartext
  const i = await ich(a), [key] = sy.gilt.keys(); assert.equal(i.symptide, true); assert.ok(i.symptideSeit > 1e12);
  assert.ok(!JSON.stringify((await ruf('GET /all', null, a)).o).includes(key));
  const db = sql("SELECT name FROM sqlite_master WHERE type='table'").map(x => JSON.stringify(sql(`SELECT * FROM ${x.name}`))).join(); assert.ok(!db.includes(key)); assert.ok(!db.includes(q.state));
});
test('Zwei Personen zur selben Zeit: jeder Eintrag geht nur ins eigene Tagebuch, auch bei gleichem Pfad', async () => {
  const { sy, start, zustimmen, zurueck, lege, a, b } = await aufbau(), [ua, ub] = [await start(a), await start(b)];
  assert.deepEqual([await zurueck(zustimmen(ub, 'B'), b), await zurueck(zustimmen(ua, 'A'), a)], ['/?symptide=ok', '/?symptide=ok']);
  await Promise.all([lege('x', schmerz('leicht'), a), lege('x', schmerz('stark'), b)]);
  assert.deepEqual(sy.post.map(p => p.wer + p.data.level).sort(), ['A1', 'B3']);
});
test('Abgebrochen, abgelaufen, unbekannt, doppelt oder ohne Anmeldung: Es entsteht keine Verbindung', async () => {
  const { env, sql, sy, start, zustimmen, zurueck, ruf, a } = await aufbau(), st = u => u.searchParams.get('state');
  assert.equal(await zurueck(`?error=access_denied&state=${st(await start(a))}`, a), '/?symptide=abgebrochen');
  assert.equal(await zurueck(`?error=invalid_request&state=${st(await start(a))}`, a), '/?symptide=fehler');
  const alt = zustimmen(await start(a), 'A'); env.DB.roh.exec('UPDATE symptide_start SET bis=1'); assert.equal(await zurueck(alt, a), '/?symptide=abgelaufen');
  assert.equal(await zurueck('?code=x&state=' + 'z'.repeat(43), a), '/?symptide=abgelaufen'); assert.equal(await zurueck('?code=x', a), '/?symptide=fehler');
  assert.equal(await zurueck(zustimmen(await start(a), 'A')), '/?symptide=anmelden');
  assert.equal((await ruf('POST /symptide/start')).st, 401);
  assert.equal(sy.codes.size, 2); // weder der abgelaufene noch der ohne Anmeldung wurde eingelöst
  const q = zustimmen(await start(a), 'A'); await zurueck(q, a); assert.equal(await zurueck(q, a), '/?symptide=abgelaufen'); assert.equal(sql('SELECT * FROM symptide_verbindung').length, 1);
});
test('Mit dem Zustand einer anderen Person wird der Code nicht eingelöst', async () => {
  const { sql, sy, start, zustimmen, zurueck, a, b } = await aufbau(), q = zustimmen(await start(a), 'B');
  assert.equal(await zurueck(q, b), '/?symptide=abgelaufen'); assert.equal(await zurueck(q, a), '/?symptide=abgelaufen');
  assert.equal(sy.codes.size, 1); assert.equal(sql('SELECT * FROM symptide_verbindung').length, 0);
});
test('Lehnt Symptide den Code ab oder antwortet Unsinn, bleibt alles, wie es war', async () => {
  const { sql, sy, verbinde, a } = await aufbau();
  for (const f of [js => js({ error: 'invalid_grant' }, 400), js => js({}, 429), js => js({}), js => js({ access_token: 'kurz' }), js => js({ access_token: 'x'.repeat(30) + '\n' }), () => new Response('<html>'), () => { throw new TypeError('Netz'); }]) { sy.token = f; assert.equal(await verbinde(a, 'A'), '/?symptide=fehler'); }
  assert.equal(sql('SELECT * FROM symptide_verbindung').length, 0);
});
test('In Symptide getrennt (401): Schlüssel und Wartendes dieser Person sind weg, die andere läuft weiter', async () => {
  const { sy, verbinde, lege, ich, wartet, a, b } = await aufbau(); await verbinde(a, 'A'); await verbinde(b, 'B');
  sy.status = 500; await lege('1', schmerz(), a); await lege('2', schmerz(), a); await lege('3', schmerz(), b); sy.status = null;
  sy.gilt.delete([...sy.gilt.keys()][0]); await lege('4', schmerz(), a);
  assert.deepEqual(wartet(), ['b log/3']); assert.deepEqual([(await ich(a)).symptide, (await ich(b)).symptide], [false, true]);
  await lege('5', schmerz(), a); assert.deepEqual(wartet(), ['b log/3']); // ohne Verbindung wird nichts mehr vorgemerkt
});
test('Ein 401 für den alten Schlüssel nimmt eine neue Verbindung nicht mit', async () => {
  const { env, sy, verbinde, lege, ich, wartet, a } = await aufbau(); await verbinde(a, 'A'); sy.gilt.clear();
  sy.waehrend = () => verbinde(a, 'A'); await lege('1', schmerz(), a);
  assert.equal((await ich(a)).symptide, true); assert.deepEqual(wartet(), ['a log/1']);
  await sende(env, Date.now() + 2 * 6e4); assert.deepEqual(sy.post.map(p => p.id), ['1']); assert.deepEqual(wartet(), []);
});
test('Ausgeschaltet in Symptide (423) oder nicht erreichbar: behalten und immer seltener versuchen', async () => {
  const { env, sql, sy, verbinde, lege, a } = await aufbau(); await verbinde(a, 'A'); sy.status = 423; await lege('1', schmerz(), a);
  let ms = Date.now(), abstand = [];
  for (let i = 0; i < 9; i++) { ms += 61 * 6e4; await sende(env, ms); abstand.push((sql('SELECT ab FROM symptide_wartet')[0].ab - ms) / 6e4); }
  assert.deepEqual(abstand, [2, 4, 8, 16, 32, 60, 60, 60, 60]);
  sy.status = null; await sende(env, ms + 61 * 6e4); assert.equal(sy.post.length, 1); assert.equal(sql('SELECT * FROM symptide_wartet').length, 0);
});
test('Trennen meldet den Schlüssel in Symptide ab und endet hier auch dann, wenn Symptide nicht antwortet', async () => {
  const { sql, sy, verbinde, lege, ich, ruf, wartet, a, b } = await aufbau(); await verbinde(b, 'B'); await verbinde(a, 'A');
  assert.deepEqual((await ruf('DELETE /symptide', {}, a)).o, { abgemeldet: true }); assert.equal(sy.weg.length, 1); assert.deepEqual([...sy.gilt.values()], ['B']);
  await lege('1', schmerz(), a); assert.equal(sy.post.length, 0); assert.equal((await ich(a)).symptide, false);
  await verbinde(a, 'A'); sy.status = 0; await lege('2', schmerz(), a); assert.deepEqual((await ruf('DELETE /symptide', {}, a)).o, { abgemeldet: false });
  assert.deepEqual(wartet(), []); assert.deepEqual(sql('SELECT nutzer FROM symptide_verbindung').map(x => x.nutzer), ['b']);
});
test('Alles löschen trennt auch Symptide, nur für diese Person', async () => {
  const { sql, sy, verbinde, start, ruf, a, b } = await aufbau(); await verbinde(b, 'B'); await verbinde(a, 'A'); await start(a);
  assert.equal((await ruf('POST /loeschen', { sicher: 'ja' }, a)).st, 200); assert.deepEqual([...sy.gilt.values()], ['B']);
  assert.deepEqual(sql('SELECT nutzer FROM symptide_verbindung').map(x => x.nutzer), ['b']); assert.equal(sql('SELECT * FROM symptide_start').length, 0);
});
test('Alles löschen sagt, wenn Symptide vom Trennen nichts weiß', async () => {
  const { sy, verbinde, ruf, a, b } = await aufbau(); await verbinde(a, 'A'); await verbinde(b, 'B');
  assert.deepEqual((await ruf('POST /loeschen', { sicher: 'ja' }, a)).o, { ok: true }); sy.status = 0;
  assert.deepEqual((await ruf('POST /loeschen', { sicher: 'ja' }, b)).o, { ok: true, symptideOffen: true });
});
test('Trennen oder alles löschen, während Symptide den Schlüssel ausgibt: Es bleibt keine Verbindung und kein gültiger Schlüssel', async () => {
  for (const [weg, body] of [['DELETE /symptide', {}], ['POST /loeschen', { sicher: 'ja' }]]) {
    const { sql, sy, verbinde, ruf, a } = await aufbau(); sy.beimTausch = () => ruf(weg, body, a);
    assert.equal(await verbinde(a, 'A'), '/?symptide=abgelaufen'); assert.equal(sql('SELECT * FROM symptide_verbindung').length, 0); assert.equal(sy.gilt.size, 0);
  }
});
test('Wird ein Verbinden genau vor dem Trennen oder Löschen fertig, wird auch dessen Schlüssel abgemeldet', async () => {
  for (const [weg, body] of [['DELETE /symptide', {}], ['POST /loeschen', { sicher: 'ja' }]]) {
    const { env, sql, sy, verbinde, ruf, a } = await aufbau(), batch = env.DB.batch; await verbinde(a, 'Alt'); let mal = 0;
    env.DB.batch = async l => { env.DB.batch = batch; mal++; assert.equal(await verbinde(a, 'Neu'), '/?symptide=ok'); return batch(l); };
    assert.equal((await ruf(weg, body, a)).st, 200); assert.equal(mal, 1); assert.equal(sy.gilt.size, 0, weg); assert.equal(sql('SELECT * FROM symptide_verbindung').length, 0);
  }
});
test('Zwei Anfänge derselben Person: Nur der neueste zählt, kein Schlüssel bleibt unbemerkt gültig', async () => {
  const { sql, sy, start, zustimmen, zurueck, verbinde, a } = await aufbau();
  const alt = zustimmen(await start(a), 'A'); await start(a); assert.equal(await zurueck(alt, a), '/?symptide=abgelaufen');
  sy.beimTausch = () => verbinde(a, 'Neu'); assert.equal(await verbinde(a, 'Alt'), '/?symptide=abgelaufen');
  assert.deepEqual([...sy.gilt.values()], ['Neu']); assert.equal(sql('SELECT * FROM symptide_verbindung').length, 1);
});
test('Beenden kann nur der Browser, in dem es anfing, auch bei derselben Person', async () => {
  const { sql, ruf, start, zustimmen, zurueck, a } = await aufbau(), zweite = (await ruf('POST /code', { code: 'aaaa' })).s;
  assert.equal(await zurueck(zustimmen(await start(a), 'A'), zweite), '/?symptide=abgelaufen'); assert.equal(sql('SELECT * FROM symptide_verbindung').length, 0);
});
test('Scheitert die Datenbank nach dem Ausgeben, wird der neue Schlüssel wieder abgemeldet', async () => {
  for (const teil of ['SELECT schluessel FROM symptide_verbindung', 'INSERT OR REPLACE INTO symptide_verbindung']) {
    const { env, sy, verbinde, a } = await aufbau(), echt = env.DB.prepare;
    sy.beimTausch = () => { env.DB.prepare = q => { if (q.startsWith(teil)) throw new Error('Datenbank'); return echt(q); }; };
    assert.equal(await verbinde(a, 'A'), '/?symptide=fehler'); assert.equal(sy.nr > 0, true); assert.equal(sy.gilt.size, 0, teil);
  }
});
test('Verbindet sich die Person neu, während noch etwas über die alte Verbindung läuft, kommt alles im neuen Tagebuch an', async () => {
  const { env, sql, sy, rein, verbinde, lege, wartet } = await aufbau({ SYMPTIDE_KEY: 'gemeinsam', SYMPTIDE_URL: ALT }), c = await rein('c', 1);
  for (const x of ['1', '2']) { env.DB.roh.prepare('INSERT INTO eintraege VALUES(?,?,?,?)').run('c', 'log/' + x, JSON.stringify(schmerz()), t); env.DB.roh.prepare('INSERT INTO symptide_wartet VALUES(?,?,?,0,0)').run('c', 'log/' + x, 'v'); }
  sy.waehrend = () => verbinde(c, 'C'); await sende(env);
  assert.deepEqual(sy.post.map(p => (p.wer || 'alt') + p.id), ['alt1', 'C1', 'C2']); assert.deepEqual(wartet(), []);
});
test('Verbindung und Warteschlange enden bei 401 in einem Schritt', async () => {
  const { env, sy, verbinde, lege, wartet, a } = await aufbau(); await verbinde(a, 'A'); sy.gilt.clear();
  // Verbindet sich die Person gleich nach dem Aufräumen neu und wartet dann etwas, bleibt es stehen
  const batch = env.DB.batch; let dann = null;
  env.DB.batch = async l => { const r = await batch(l); if (l.length === 2 && dann && !env.DB.roh.prepare('SELECT 1 FROM symptide_verbindung').get()) { const f = dann; dann = null; await f(); } return r; };
  dann = async () => { await verbinde(a, 'A'); sy.status = 423; await lege('2', schmerz(), a); };
  await lege('1', schmerz(), a); assert.equal(dann, null); assert.deepEqual(wartet(), ['a log/2']);
});
test('Neu verbinden meldet den Schlüssel davor ab', async () => {
  const { sql, sy, verbinde, a } = await aufbau(); await verbinde(a, 'A'); await verbinde(a, 'Anders');
  assert.deepEqual([...sy.gilt.values()], ['Anders']); assert.equal(sql('SELECT * FROM symptide_verbindung').length, 1);
});
test('Die Verbindung von früher läuft weiter, bis die Person sich neu verbindet. Danach geht nichts doppelt', async () => {
  const { env, sql, sy, rein, verbinde, lege, ich, wartet, a } = await aufbau({ SYMPTIDE_KEY: 'gemeinsam', SYMPTIDE_URL: ALT }), c = await rein('c', 1);
  await verbinde(a, 'A'); await lege('1', schmerz(), c); await lege('1', schmerz(), a);
  assert.deepEqual(sy.post.map(p => p.wer || p.key), ['gemeinsam', 'A']); assert.deepEqual([(await ich(c)).symptide, (await ich(c)).symptideSeit], [true, undefined]);
  await lege('w', { kind: 'note', t, note: 'x' }, c); env.DB.roh.exec("INSERT INTO symptide VALUES('log/1', 'alt', 0, 0)"); sy.post = [];
  await verbinde(c, 'C'); assert.deepEqual(wartet(), ['c log/1']); assert.equal(sql('SELECT * FROM symptide').length, 0);
  await sende(env); await lege('2', schmerz(), c); assert.deepEqual(sy.post.map(p => [p.wer, p.id]), [['C', '1'], ['C', '2']]);
  // Nach dem Trennen lebt die alte Verbindung nicht wieder auf, und eine liegen gebliebene Zeile löscht in Symptide nichts
  sy.gilt.clear(); await lege('3', schmerz(), c); sy.post = []; env.DB.roh.exec("INSERT INTO symptide VALUES('log/2', 'alt', 0, 0)"); await lege('4', schmerz(), c); await sende(env); assert.deepEqual(sy.post, []);
});
test('Die App hat für jeden Ausgang einen Text', () => {
  const lies = p => readFileSync(new URL(p, import.meta.url), 'utf8'), app = lies('../public/app.js'), texte = app.match(/const SYTEXT=\{(.*)\};/)[1];
  const gruende = [...lies('../src/verbindung.js').matchAll(/(?:return|\?|:) '([a-z]+)'(?=[; ])/g)].map(m => m[1]).filter(g => g !== 'token');
  for (const g of ['ok', 'abgebrochen', 'abgelaufen', 'anmelden', 'fehler']) { assert.ok(gruende.includes(g), g); assert.match(texte, new RegExp(`(^|,)${g}:'`)); }
  for (const g of gruende) assert.match(texte, new RegExp(`(^|,)${g}:'`), g);
});
test('Ohne Secret gibt es den Knopf nicht, und nichts geht raus', async () => {
  for (const mehr of [{ SYMPTIDE_SECRET: undefined }, { SYMPTIDE_SECRET: 'kurz' }, { SYMPTIDE_APP: undefined }]) {
    const { sql, ruf, zurueck, lege, ich, a } = await aufbau(mehr); env0(sql); await lege('1', schmerz(), a);
    assert.equal('symptideKnopf' in await ich(a), false); assert.equal((await ich(a)).symptide, false);
    assert.equal((await ruf('POST /symptide/start', {}, a)).st, 503); assert.equal(await zurueck('?code=x&state=y', a), '/?symptide=fehler'); assert.equal(sql('SELECT * FROM symptide_wartet').length, 0);
  }
  function env0(sql) { sql("INSERT INTO symptide_verbindung VALUES('a', 'x.y', 1)"); }
});
test('Lässt sich der Schlüssel nicht lesen, geht nichts verloren und nichts mit falschem Schlüssel raus', async () => {
  const { env, sy, verbinde, lege, wartet, a } = await aufbau(); await verbinde(a, 'A'); env.SYMPTIDE_SECRET = 'h'.repeat(32);
  await lege('1', schmerz(), a); assert.equal(sy.post.length, 0); assert.deepEqual(wartet(), ['a log/1']);
  env.SYMPTIDE_SECRET = 'g'.repeat(32); await sende(env, Date.now() + 2 * 6e4); assert.equal(sy.post.length, 1);
});
