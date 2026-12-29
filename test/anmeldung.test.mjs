import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { hash, NEU_JE_IP_TAG, JE_ADRESSE_STUNDE } from '../src/anmeldung.js';
import { leereLager } from '../src/oidc.js';
import { d1 } from './hilfe/d1.mjs';
import { JA } from './hilfe/ja.mjs';

const O = 'https://test.example', b64 = p => Buffer.from(p).toString('base64url'), te = new TextEncoder();
const rsa = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const paar = await rsa(), fremd = await rsa(), jwk = { ...await crypto.subtle.exportKey('jwk', paar.publicKey), kid: 'k1' };
const p8 = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const apfel = Buffer.from(await crypto.subtle.exportKey('pkcs8', p8.privateKey)).toString('base64');
const AUD = { google: 'g-client', apple: 'a-client' }, ISS = { google: 'https://accounts.google.com', apple: 'https://appleid.apple.com' };
const MAIL = 'test@example.com', ANDERE = 'andere@example.com';

async function aufbau({ offen = true } = {}) {
  leereLager();
  const mails = [], z = { token: null, tausch: null, mailOk: true };
  const env = { DB: d1(), AUTH_SECRET: 'x'.repeat(40), SCW_SECRET_KEY: 's', SCW_PROJECT_ID: 'p', MAIL_FROM: 'code@example.com', ...(offen && { KONTEN_OFFEN: '1' }),
    GOOGLE_CLIENT_ID: AUD.google, GOOGLE_CLIENT_SECRET: 'g', APPLE_SERVICES_ID: AUD.apple, APPLE_TEAM_ID: 'T', APPLE_KEY_ID: 'K', APPLE_PRIVATE_KEY: apfel,
    HOLE: async (u, o) => {
      if (u.includes('scaleway')) { mails.push(JSON.parse(o.body)); return new Response('{}', { status: z.mailOk ? 200 : 500 }); }
      if (!o) return Response.json({ keys: [jwk] });
      z.tausch = Object.fromEntries(o.body); return Response.json({ id_token: z.token });
    } };
  const frage = (weg, { s, o, ip = '1', ...kopf } = {}, body) => { const [method, p] = weg.split(' '); return worker.fetch(new Request(O + '/api' + p, { method, headers: { origin: O, 'cf-connecting-ip': ip, cookie: [s && '__Host-s=' + s, o && '__Host-o=' + o].filter(Boolean).join('; '), ...kopf }, body }), env); };
  const keks = (r, n) => r.headers.getSetCookie().map(k => k.match(new RegExp(`^__Host-${n}=([\\w-]*)`))?.[1]).find(x => x !== undefined);
  const ruf = async (weg, body, k) => { const r = await frage(weg, k, weg.startsWith('GET') ? undefined : JSON.stringify(body ?? {})); return { st: r.status, o: await r.json(), s: keks(r, 's'), z: keks(r, 'o') }; };
  const code = async (email, k) => { const r = await ruf('POST /auth/email/start', { email }, k); return { st: r.st, challenge: r.o.challenge, code: mails.at(-1)?.subject.match(/\d{6}/)[0] }; };
  const perMail = async (email, k) => ruf('POST /auth/email/verify', await code(email, k), k);
  // Geht den ganzen Weg über den Anbieter. inhalt überschreibt Felder des ID-Tokens, s ist eine Sitzung, die nur verbinden will
  async function ueber(name, inhalt = {}, { s, key = paar.privateKey, keksWeg = false, ...k } = {}) {
    let ziel, o;
    if (s) { const r = await ruf('POST /wege/verbinden', { anbieter: name }, { s }); ziel = new URL(r.o.url); o = r.z; }
    else { const r = await frage(`GET /auth/${name}/start`); ziel = new URL(r.headers.get('location')); o = keks(r, 'o'); }
    const state = ziel.searchParams.get('state'), t = [{ alg: 'RS256', kid: 'k1' }, { iss: ISS[name], aud: AUD[name], sub: name + '-1', exp: Date.now() / 1000 + 600, nonce: ziel.searchParams.get('nonce'), email: MAIL, email_verified: true, ...inhalt }].map(x => b64(JSON.stringify(x))).join('.');
    z.token = t + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, te.encode(t)));
    const zurueck = new URLSearchParams({ code: 'c0de', state }), mit = { ...k, ...(!keksWeg && { o }) };
    // Beim Rückruf von Apple fehlt der Keks der Sitzung, und die Herkunft ist fremd
    const r = name === 'apple' ? await frage('POST /auth/apple/callback', { ...mit, origin: ISS.apple }, zurueck) : await frage('GET /auth/google/callback?' + zurueck, mit);
    return { st: r.status, ort: r.headers.get('location'), s: keks(r, 's'), ziel };
  }
  const wer = async s => (await ruf('GET /ich', null, { s })).o.ich, sql = (q, ...w) => env.DB.roh.prepare(q).all(...w);
  await ruf('GET /all');
  // Jemand von früher, mit eigenem Zugangscode
  const alt = async () => { env.DB.roh.prepare('INSERT INTO personen(id, name, start) VALUES(?,?,?)').run('alt', 'Test', await hash('AAAA')); env.DB.roh.prepare('INSERT INTO codes VALUES(?,?)').run('alt', await hash('AAAA')); return (await ruf('POST /code', { code: 'AAAA' })).s; };
  return { env, z, mails, ruf, code, perMail, ueber, wer, sql, alt };
}

test('Code per Mail: neues Konto, danach dasselbe, Betreff ohne den Namen der App', async () => {
  const { mails, perMail, wer, sql } = await aufbau();
  const a = await perMail(MAIL), b = await perMail('  TEST@example.com ');
  assert.deepEqual([a.st, b.st], [200, 200]); assert.equal(await wer(a.s), await wer(b.s)); assert.equal(sql('SELECT * FROM personen').length, 1);
  assert.match(mails[0].subject, /^Dein Code: \d{6}$/); assert.deepEqual(mails[0].to, [{ email: MAIL }]);
});
test('Adresse und Kennung stehen nirgends im Klartext in der Datenbank', async () => {
  const { perMail, ueber, code, sql } = await aufbau();
  await perMail(MAIL); await ueber('google'); await ueber('apple', { email: ANDERE }); await code(MAIL);
  const alles = sql("SELECT name FROM sqlite_master WHERE type='table'").map(t => JSON.stringify(sql(`SELECT * FROM ${t.name}`))).join();
  assert.doesNotMatch(alles, /example\.com|google-1|apple-1/); assert.match(alles, /google/);
});
test('Ein Code gilt einmal, zehn Minuten und fünf Versuche', async () => {
  const { env, ruf, code } = await aufbau(), pruefe = x => ruf('POST /auth/email/verify', x);
  const a = await code(MAIL), falsch = { ...a, code: a.code === '000000' ? '000001' : '000000' };
  for (let i = 0; i < 5; i++) assert.equal((await pruefe(falsch)).st, 401);
  assert.equal((await pruefe(a)).st, 401);
  const b = await code(MAIL); assert.equal((await pruefe(b)).st, 200); assert.equal((await pruefe(b)).st, 401);
  const c = await code(MAIL); env.DB.roh.exec('UPDATE mailcodes SET bis=1'); assert.equal((await pruefe(c)).st, 401);
});
test('Grenzen: Mails je Adresse und neue Konten je Anschluss', async () => {
  const { code, perMail, sql } = await aufbau();
  for (let i = 0; i < JE_ADRESSE_STUNDE; i++) assert.equal((await code(MAIL, { ip: 'a' + i })).st, 200);
  assert.equal((await code(MAIL, { ip: 'z' })).st, 429);
  for (let i = 0; i < NEU_JE_IP_TAG; i++) assert.equal((await perMail(`t${i}@example.com`, { ip: 'b' })).st, 200);
  assert.equal((await perMail('zuviel@example.com', { ip: 'b' })).st, 429); assert.equal(sql('SELECT * FROM personen').length, NEU_JE_IP_TAG);
});
test('Mailversand gescheitert oder nicht eingerichtet: klare Antwort, kein Code bleibt liegen', async () => {
  const { env, z, ruf, code, sql } = await aufbau();
  z.mailOk = false; assert.equal((await code(MAIL)).st, 503); assert.equal(sql('SELECT * FROM mailcodes').length, 0);
  assert.equal((await ruf('POST /auth/email/start', { email: 'keine' })).st, 400);
  assert.deepEqual((await ruf('GET /auth/providers')).o, { email: true, google: true, apple: true });
  delete env.AUTH_SECRET; assert.deepEqual((await ruf('GET /auth/providers')).o, { email: false, google: false, apple: false }); assert.equal((await code(MAIL)).st, 503);
});
test('Google und Apple: anmelden, gefragt wird nur nach der Adresse', async () => {
  const { z, ueber, wer, sql } = await aufbau(), g = await ueber('google'), a = await ueber('apple');
  assert.deepEqual([g.st, g.ort, a.st, a.ort], [302, '/?login=ok', 302, '/?login=ok']);
  assert.deepEqual([g.ziel.searchParams.get('scope'), a.ziel.searchParams.get('scope')], ['openid email', 'email']);
  assert.equal(g.ziel.searchParams.get('redirect_uri'), O + '/api/auth/google/callback');
  assert.equal(z.tausch.client_secret.split('.').length, 3); // Apple bekommt ein signiertes Token
  assert.equal(await wer(g.s), await wer(a.s)); assert.equal(sql('SELECT * FROM personen').length, 1);
});
test('Dieselbe bestätigte Adresse führt immer zum selben Konto, eine unbestätigte nie', async () => {
  const { perMail, ueber, wer } = await aufbau(), g = await ueber('google'), m = await perMail(MAIL);
  assert.equal(await wer(g.s), await wer(m.s));
  const u = await ueber('apple', { email_verified: false }); assert.notEqual(await wer(u.s), await wer(m.s));
  // Die Kennung zählt zuerst: Eine neue Adresse bei Google ändert nichts am Konto
  assert.equal(await wer((await ueber('google', { email: ANDERE })).s), await wer(g.s));
});
test('Gefälschte oder fremde Antworten melden nicht an', async () => {
  const { ueber, sql } = await aufbau();
  for (const [inhalt, k] of [[{}, { key: fremd.privateKey }], [{ aud: 'andere' }], [{ iss: 'https://boese.example' }], [{ nonce: 'x' }], [{ exp: 1 }], [{ sub: '' }], [{}, { keksWeg: true }]]) {
    const r = await ueber('google', inhalt, k); assert.deepEqual([r.ort, r.s], ['/?login=fehler', undefined]);
  }
  assert.equal(sql('SELECT * FROM personen').length, 0);
});
test('Solange Konten geschlossen sind, kommt nur hinein, wer schon eines hat', async () => {
  const { alt, perMail, ueber, wer, sql } = await aufbau({ offen: false }), s = await alt();
  assert.equal((await perMail(MAIL)).st, 403); assert.equal((await ueber('google')).ort, '/?login=kein-konto');
  assert.equal((await ueber('google', {}, { s })).ort, '/?login=verbunden');
  // Verbunden ist Google, damit gehört auch der Code an dieselbe Adresse zum Konto
  assert.equal(await wer((await ueber('google')).s), 'alt'); assert.equal(await wer((await perMail(MAIL)).s), 'alt'); assert.equal(sql('SELECT * FROM personen').length, 1);
});
test('Verbinden: Apple ohne Sitzungskeks, Vergebenes bleibt beim anderen Konto, je Anbieter eines', async () => {
  const { alt, ruf, code, perMail, ueber } = await aufbau(), s = await alt(), b = await perMail(ANDERE);
  assert.equal((await ueber('apple', {}, { s })).ort, '/?login=verbunden');
  assert.equal((await ueber('google', { email: ANDERE }, { s })).ort, '/?login=vergeben');
  assert.equal((await ueber('apple', { sub: 'apple-2' }, { s })).ort, '/?login=schon-da');
  assert.equal((await ruf('POST /wege/email', await code(ANDERE), { s })).o.fehler, 'vergeben');
  assert.deepEqual((await ruf('POST /wege/email', await code(MAIL), { s })).o, { wege: ['apple', 'email'], code: true });
  assert.deepEqual((await ruf('GET /wege', null, { s: b.s })).o, { wege: ['email'], code: false });
  assert.equal((await ruf('POST /wege/verbinden', { anbieter: 'constructor' }, { s })).st, 404); assert.equal((await ruf('GET /wege')).st, 401);
});
test('Ein Weg bleibt immer, der Zugangscode lässt sich erst mit zwei anderen abschalten', async () => {
  const { alt, ruf, ueber, perMail } = await aufbau(), s = await alt(), weg = anbieter => ruf('DELETE /wege', { anbieter }, { s });
  await ueber('google', {}, { s }); assert.equal((await ruf('POST /code/aus', {}, { s })).o.fehler, 'letzter');
  await ueber('apple', {}, { s }); assert.deepEqual((await ruf('POST /code/aus', {}, { s })).o, { wege: ['apple', 'google'], code: false });
  for (const code of ['AAAA', '-', '']) assert.equal((await ruf('POST /code', { code })).st, 401);
  assert.deepEqual((await weg('google')).o, { wege: ['apple'], code: false }); assert.equal((await weg('apple')).st, 409);
  const { code } = (await ruf('POST /code/neu', {}, { s })).o; assert.equal((await ruf('POST /code', { code })).st, 200); assert.deepEqual((await weg('apple')).o, { wege: [], code: true });
  const neu = await perMail(ANDERE); assert.equal((await ruf('DELETE /wege', { anbieter: 'email' }, { s: neu.s })).o.fehler, 'letzter');
});
test('Wer aus personen gelöscht ist, kommt auch über verbundene Wege nicht mehr hinein', async () => {
  const { env, alt, ueber } = await aufbau({ offen: false }), s = await alt();
  await ueber('google', {}, { s }); env.DB.roh.exec("DELETE FROM personen WHERE id='alt'");
  assert.equal((await ueber('google')).ort, '/?login=kein-konto');
});
test('Ein neues Konto beginnt leer und schreibt nichts ins Tagebuch eines anderen', async () => {
  const { env, ruf, perMail, sql } = await aufbau(); Object.assign(env, { SYMPTIDE_KEY: 'k', SYMPTIDE_URL: 'https://test.example/unslip' });
  const { s } = await perMail(MAIL); assert.deepEqual((await ruf('GET /all', null, { s })).o.docs, {}); await ruf('POST /einwilligung', JA, { s });
  assert.equal((await ruf('PUT /doc', { path: 'log/a', data: { kind: 'pain', level: 'leicht', t: '2026-12-27T10:00:00Z' } }, { s })).st, 200);
  const ich = (await ruf('GET /all', null, { s })).o.ich; assert.deepEqual([ich.name, ich.betreiber, ich.symptide], ['', false, false]); assert.equal(sql('SELECT * FROM symptide').length, 0);
});
