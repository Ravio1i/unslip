import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/phase.js';
import '../public/erkunden.js';
import { faellig } from '../src/plan.js';
const { stand, ergebnis, richtung, zuStark, RI } = globalThis.Erkunden, { Phase } = globalThis;
const JETZT = new Date(2026, 11, 23, 14).getTime(), am = (n, h = 12, m = 0) => new Date(2026, 11, 23 - n, h, m).toISOString();
const z = (lv, reach = 'ruecken') => ({ lv, reach });
// Test vor n Tagen: Zustand davor, danach, später
function t(n, ri, von, nach, spaeter, x = {}) {
  const a = { ...nach, t: am(n), dir: richtung(von, nach) }, r = { kind: 'session', r: 'test', t: am(n), done: [RI[ri].id], test: { ri, von }, after: a, ...x };
  if (spaeter) r.later = { ...spaeter, t: am(n, 12, 10), dir: richtung(von, spaeter) };
  return r;
}
const M = z('mittel', 'po'), L = z('leicht', 'po'), gut = (n, ri) => t(n, ri, M, L, L), gleich = (n, ri) => t(n, ri, L, L, L);
const ph = (p, rows = []) => Phase.stand(rows, { p, seit: am(20) }, JETZT);
const lage = (rows, p, ms = JETZT) => stand(rows, ph(p, rows), ms), von = (s, ri) => s.liste.find(x => x.ri === ri);

test('Ergebnis zählt erst mit der zweiten Antwort als gut', () => {
  assert.equal(ergebnis(gut(1, 'hinten'), JETZT), 'gut');
  assert.equal(ergebnis(t(1, 'hinten', z('mittel', 'ober'), z('mittel', 'po'), z('mittel', 'po')), JETZT), 'gut'); // wandert Richtung Rücken
  assert.equal(ergebnis(t(1, 'hinten', M, L), JETZT), 'gleich');
  assert.equal(ergebnis(t(0, 'hinten', M, L), JETZT), 'offen');
  assert.equal(ergebnis(t(1, 'hinten', M, L, M), JETZT), 'gleich'); // Besserung hielt nicht
  assert.equal(ergebnis(t(1, 'hinten', L, L, M), JETZT), 'schlechter');
});
test('Weiter ins Bein, stark oder abgebrochen heißt stopp, auch wenn es danach nachlässt', () => {
  assert.equal(ergebnis(t(1, 'hinten', M, z('leicht', 'ober'), L), JETZT), 'stopp');
  assert.equal(ergebnis(t(1, 'hinten', M, z('stark', 'po'), L), JETZT), 'stopp');
  assert.equal(ergebnis(t(1, 'hinten', M, z('keine'), z('keine'), { stop: 'testrueck' }), JETZT), 'stopp');
  assert.ok(zuStark(z('leicht', 'wade')) && zuStark(z('stark')) && !zuStark(z('mittel', 'ober')) && !zuStark(z('keine', 'fuss')));
});
test('Beruhigen: nur nach hinten und zur Seite, Vorbeugen mit Hinweis', () => {
  const s = lage([], 'beruhigen');
  assert.deepEqual(s.liste.filter(x => !x.hin).map(x => x.ri), ['hinten', 'rechts', 'links']);
  assert.equal(s.vorschlag, 'hinten');
});
test('Vorbeugen in Stufen: liegend, stehend, dann Jefferson Curl erst ab Aufbauen', () => {
  const offen = (rows, p) => lage(rows, p).liste.filter(x => !x.hin).map(x => x.ri).slice(3);
  assert.deepEqual(offen([], 'erholen'), ['beide']);
  assert.deepEqual(offen([gleich(3, 'beide')], 'erholen'), ['beide', 'vorne']);
  const zwei = [gleich(9, 'beide'), gleich(6, 'vorne'), gut(3, 'vorne')];
  assert.deepEqual(offen(zwei, 'erholen'), ['beide', 'vorne']);
  assert.deepEqual(offen(zwei, 'aufbauen'), ['beide', 'vorne', 'jefferson']);
  assert.deepEqual(offen(zwei.slice(0, 2), 'aufbauen'), ['beide', 'vorne']);
  assert.ok(von(lage(zwei, 'aufbauen', new Date(2026, 11, 23, 8).getTime()), 'beide').hin); // frühmorgens nicht
});
test('Schlechter Test: Hinweis für die Richtung, beim Vorbeugen für alle Stufen, danach von vorn', () => {
  const raus = n => t(n, 'vorne', L, z('leicht', 'ober'), z('leicht', 'ober')), vor = [gleich(12, 'beide'), gleich(10, 'vorne')];
  const s = lage([...vor, raus(6)], 'aufbauen');
  assert.deepEqual(['beide', 'vorne', 'jefferson', 'hinten'].map(r => !!von(s, r).hin), [true, true, true, false]);
  assert.equal(von(s, 'vorne').urteil, 'meiden');
  const spaeter = lage([...vor, raus(8)], 'aufbauen');
  assert.deepEqual(['beide', 'vorne', 'jefferson'].map(r => !!von(spaeter, r).hin), [false, true, true]);
  const schlechter = n => t(n, 'hinten', L, L, M);
  assert.ok(von(lage([schlechter(2)], 'erholen'), 'hinten').hin); assert.ok(!von(lage([schlechter(4)], 'erholen'), 'hinten').hin);
});
test('Kein Vorschlag bei Schub, am selben Tag nochmal oder kurz nach einer Einheit', () => {
  const stark = { kind: 'pain', t: am(0, 9), level: 'leicht', reach: 'fuss' }, runde = m => ({ kind: 'session', r: 'locker', t: am(0, 13, m), done: ['cobra'], after: { lv: 'leicht', dir: 'gleich', t: am(0, 13, m) } });
  for (const r of [[stark], [gleich(0, 'hinten')], [runde(30)]]) { const s = lage(r, 'erholen'); assert.ok(s.hin); assert.equal(s.vorschlag, null); }
  assert.equal(lage([{ ...runde(0), t: am(0, 12) }], 'erholen').hin, null);
});
test('Eingestreut je nach Phase, die am längsten nicht getestete Richtung zuerst', () => {
  assert.equal(lage([gleich(1, 'hinten')], 'beruhigen').vorschlag, null);
  assert.equal(lage([gleich(2, 'hinten')], 'beruhigen').vorschlag, 'rechts');
  assert.equal(lage([gleich(4, 'hinten')], 'aufbauen').vorschlag, null);
  assert.equal(lage([gleich(5, 'hinten')], 'aufbauen').vorschlag, 'rechts');
  assert.equal(lage([gleich(13, 'hinten')], 'stabil').vorschlag, null);
});
test('Urteil braucht zwei gute Tests', () => {
  assert.equal(von(lage([gut(2, 'hinten')], 'erholen'), 'hinten').urteil, 'vielleicht');
  assert.equal(von(lage([gut(2, 'hinten'), gut(4, 'hinten')], 'erholen'), 'hinten').urteil, 'gut');
  assert.equal(von(lage([gut(40, 'hinten')], 'erholen'), 'hinten').urteil, 'offen');
});
test('Ein schlechter Test ist auch für die Phase ein Alarm', () => {
  const r = t(0, 'hinten', L, z('leicht', 'ober'));
  assert.equal(ph('erholen', [r]).schub, true);
});
test('Rückfrage nach einem Test schon nach 10 Minuten', () => {
  const e = (m, r) => { const x = new Date(JETZT - m * 6e4).toISOString(); return [{ id: 'q', kind: 'session', r, t: x, after: { t: x } }]; };
  const n = (m, r) => faellig(JETZT, { runden: false, bewegen: false }, e(m, r)).length;
  assert.deepEqual([n(9, 'test'), n(10, 'test'), n(10, 'locker'), n(15, 'locker')], [0, 1, 0, 1]);
});
test('Schlechter Test oder Abbruch: die ganze Richtung wird eine Weile nicht vorgeschlagen', () => {
  const { pausen, vorneMeiden } = globalThis.Erkunden, nach = t(1, 'hinten', M, z('leicht', 'ober'), L);
  const p = pausen([nach], JETZT);
  for (const id of ['cobra', 'stuetz', 'rueck', 'bauch']) assert.ok(p[id], id);
  assert.ok(!p.gehen && !p.bruecke);
  assert.deepEqual(pausen([t(8, 'hinten', M, z('leicht', 'ober'), L)], JETZT), {});
  const ab = { kind: 'session', r: 'kraft', t: am(1), done: ['bruecke'], stop: 'bruecke', after: { dir: 'raus', t: am(1) } };
  assert.deepEqual(Object.keys(pausen([ab], JETZT)), ['bruecke']);
  assert.ok(pausen([{ ...ab, stop: 'cobra' }], JETZT).stuetz);
  assert.ok(p.becken && pausen([{ ...ab, stop: 'knierollen' }], JETZT).twist);
  const vorn = [t(1, 'beide', M, z('leicht', 'ober'), L)];
  assert.ok(vorneMeiden(vorn, ph('aufbauen', vorn), JETZT));
  assert.ok(!vorneMeiden([nach], ph('aufbauen', [nach]), JETZT));
});
test('Ein eigener Eintrag nach der Wartezeit beantwortet die Frage nach der Einheit', () => {
  const { beantwortet, mitSpaeter } = globalThis.Erkunden, s = { kind: 'session', r: 'ruhig', t: am(0), after: { lv: 'mittel', t: am(0) } };
  const p = (m, level = 'leicht', reach = 'po') => ({ kind: 'pain', t: am(0, 12, m), level, reach }), s2 = { ...s, after: { lv: 'leicht', t: am(0, 13) } };
  assert.deepEqual([[s], [p(5), s], [p(-5), s], [p(52), s], [s2, s]].map(r => beantwortet(s, r)), [false, false, false, true, true]);
  const test = t(0, 'hinten', M, L); assert.equal(beantwortet(test, [s2, test]), false);
  assert.deepEqual([[], [p(15)], [p(15, 'stark')], [p(15, 'leicht', 'ober')]].map(r => ergebnis(mitSpaeter(test, r), JETZT)), ['offen', 'gut', 'stopp', 'stopp']);
});
