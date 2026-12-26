import test from 'node:test';
import assert from 'node:assert/strict';
import { faellig, sauber, uhrBald, uhrMeldung } from '../src/plan.js';
import { neueSchluessel, sende, unb64 } from '../src/push.js';
const um = z => Date.parse(`2026-12-23T${z}:00+01:00`), keys = (z, p, e = []) => faellig(um(z), p, e).map(x => x.key.replace('2026-12-23-', ''));

test('Einheiten und Bewegung zur richtigen Berliner Zeit', () => {
  assert.deepEqual(keys('07:30'), ['r450']);
  assert.deepEqual(keys('07:34'), ['r450']);
  assert.deepEqual(keys('07:35'), []);
  assert.deepEqual(keys('09:00'), ['b9']);
  assert.deepEqual(keys('13:00'), ['r780']); // keine doppelte Meldung zur Einheit
  assert.deepEqual(keys('21:00'), []);
  assert.deepEqual(keys('09:00', { bewegen: false }), []);
  assert.equal(faellig(Date.parse('2026-07-01T07:30:00+02:00'), {}, [])[0].key, '2026-07-01-r450'); // Sommerzeit
});
test('Nach Bewegung keine Stundenmeldung', () => {
  const vor = m => [{ id: 'a', kind: 'move', t: new Date(um('10:00') - m * 6e4).toISOString() }];
  assert.deepEqual(keys('10:00', {}, vor(10)), []);
  assert.deepEqual(keys('10:00', {}, vor(40)), ['b10']);
});
test('Rückfrage 15 Minuten nach der Einheit, einmal und nur wenn offen', () => {
  const s = (m, x) => { const t = new Date(um('08:20') - m * 6e4).toISOString(); return [{ id: 'q', kind: 'session', t, after: { t }, ...x }]; };
  assert.deepEqual(keys('08:20', {}, s(14)), []);
  assert.deepEqual(keys('08:20', {}, s(15)), ['frage-q']);
  const p = m => ({ id: 'p', kind: 'pain', level: 'leicht', t: new Date(um('08:20') - m * 6e4).toISOString() });
  assert.deepEqual(keys('08:20', {}, [p(5), ...s(20)]), []); // selbst eingetragen, also beantwortet
  assert.deepEqual(keys('08:20', {}, [p(18), ...s(20)]), ['frage-q']); assert.deepEqual(keys('08:20', {}, [...s(20), p(30)]), ['frage-q']);
  assert.deepEqual(keys('08:20', {}, s(61)), []);
  assert.deepEqual(keys('08:20', {}, s(15, { later: { lv: 'leicht' } })), []);
  assert.deepEqual(keys('08:20', {}, s(15, { leise: true })), []); // Abendeinheit und im Bett
});
test('Push ist gültig unterschrieben und trägt keinen Inhalt', async () => {
  const k = await neueSchluessel(); let r;
  const alt = globalThis.fetch; globalThis.fetch = async (u, o) => { r = { u, o }; return new Response(null, { status: 201 }); };
  try { await sende('https://push.example/abc', k, 'https://app.example'); } finally { globalThis.fetch = alt; }
  assert.equal(r.o.body, undefined);
  const [, jwt, pub] = r.o.headers.Authorization.match(/^vapid t=(.+), k=(.+)$/), [a, b, c] = jwt.split('.');
  assert.equal(JSON.parse(new TextDecoder().decode(unb64(b))).aud, 'https://push.example');
  const key = await crypto.subtle.importKey('raw', unb64(pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64(c), new TextEncoder().encode(a + '.' + b)));
});
test('Unsinn im Plan legt die Erinnerungen nicht lahm', () => {
  assert.deepEqual(keys('07:30', { slots: null }), ['r450']);
  assert.deepEqual(keys('07:30', { slots: ['7:30', '99:99', {}, '<b>'] }), ['r450']);
  assert.deepEqual(keys('09:00', { von: -1e9, bis: 1e9 }), ['b9']);
});
test('Nach einer noch offenen Einheit wird nicht gefragt', () => {
  const e = { id: 'a', kind: 'session', t: new Date(um('10:10')).toISOString(), offen: true, after: { dir: 'raus', t: new Date(um('10:10')).toISOString() } };
  assert.deepEqual(keys('10:30', {}, [e]), []);
});

test('Zahl der Einheiten ist frei wählbar, von 1 bis 8', () => {
  assert.deepEqual(sauber({ slots: ['12:00'] }).slots, ['12:00']);
  assert.equal(sauber({ slots: Array.from({ length: 12 }, (_, i) => `${8 + i}:00`) }).slots.length, 8);
});
test('Spaziergang: Mitteilung am Ende, keine Erinnerung ans Bewegen unterwegs', () => {
  const ms = um('09:00'), u = (m, min = 20) => ({ bis: ms + m * 6e4, min });
  assert.deepEqual([-6, -4, .5, 2].map(m => uhrBald(ms, u(m))), [false, true, true, false]);
  for (const x of [undefined, {}, { bis: null }, { bis: 'x' }]) assert.equal(uhrBald(ms, x), false);
  assert.equal(uhrMeldung(u(0)).titel, '20 Minuten sind um'); assert.equal(uhrMeldung({ bis: 1, min: '<b>' }).titel, 'Die Zeit ist um');
  assert.deepEqual(faellig(ms, {}, [], u(10)).map(x => x.art), []); assert.deepEqual(faellig(ms, {}, [], u(-10)).map(x => x.art), ['bewegen']);
});
