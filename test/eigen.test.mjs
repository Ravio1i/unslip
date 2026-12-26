import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import '../public/phase.js';
import '../public/ort.js';
import '../public/gym.js';
import '../public/eigen.js';
const { Eigen, Ort, Gym, Phase } = globalThis;
const { X, TI, R } = vm.runInNewContext(readFileSync(new URL('../public/daten.js', import.meta.url), 'utf8') + ';({X,TI,R})');
const TESTS = ['testrueck', 'testrechts', 'testlinks', 'testbeide', 'testvor', 'jefferson'], ALLE = [...Object.keys(X).filter(x => !TESTS.includes(x)), ...Object.keys(Gym.UEBUNGEN)];
const ab = { ...Phase.UEBUNG, ...Object.fromEntries(Object.entries(Gym.UEBUNGEN).map(([id, e]) => [id, e.ab])) };
const pruefe = (ids, o = {}) => Eigen.pruefe(ids, { ab, phasen: ['Beruhigen', 'Erholen', 'Aufbauen', 'Stabil bleiben'], nr: 3, sanft: ['gehen', 'bein', 'atmen', 'laufband'], kraft: ['bruecke', 'plank'], beugt: ['child', 'knie'], ...o, gym: { ids: Object.keys(Gym.UEBUNGEN), nr: 3, grund: '', zu: [], warum: '', ...o.gym } });

test('Alle Übungen lassen sich aussuchen, jede einmal, Bewegungstests nicht', () => {
  const g = Eigen.gruppen({ R, orte: Ort.ORTE, gym: Object.keys(Gym.UEBUNGEN), katalog: true }), l = g.flatMap(x => x[1]);
  assert.deepEqual([...l].sort(), [...ALLE].sort());
  const ohne = Eigen.gruppen({ R, orte: Ort.ORTE, gym: [], gut: ['cobra'] });
  assert.ok(!ohne.some(x => x[0] === R.katalog.n) && ohne[0][1].includes('cobra') && ohne.find(x => x[0] === 'Locker')[1].includes('cobra'));
});
test('Kaputte oder fremde Daten fallen heraus', () => {
  const l = Eigen.liste({ 'e-1': { n: '  Mein   Morgen ', x: ['gehen', 'gehen', 'weg', 5], t: '2' }, 'e-2': { n: '', x: ['cobra'], t: '1' }, 'e-3': { n: 'Leer', x: [] }, 'e-4': null, locker: { n: 'x', x: ['gehen'] } }, x => ALLE.includes(x));
  assert.deepEqual(l.map(e => [e.id, e.n, e.x]), [['e-2', 'Meine Einheit', ['cobra']], ['e-1', 'Mein Morgen', ['gehen']]]);
  assert.deepEqual(Eigen.liste(undefined, () => true), []);
});
test('Nichts ist gesperrt: Was weniger passt, bekommt einen Hinweis', () => {
  assert.deepEqual(pruefe(['cobra', 'gehen'], { zu: { cobra: 'Zog zuletzt ins Bein' } }), { gehen: ['gehen'], hin: { cobra: 'Zog zuletzt ins Bein' } });
  for (const o of [{ level: 'stark' }, { schlecht: true }]) assert.deepEqual(pruefe(['gehen', 'cobra', 'plank', 'laufband'], o).gehen, ['gehen', 'laufband']);
  assert.deepEqual(pruefe(['laufband', 'goblet'], { nr: 1, gym: { nr: 1, grund: 'Eher kein Krafttraining' } }).hin, { goblet: 'Eher kein Krafttraining' });
  assert.equal(pruefe(['rdl'], { nr: 4, gym: { nr: 4, zu: ['rdl'], warum: 'Vorbeugen' } }).hin.rdl, 'Vorbeugen');
});
test('Hinweis bei späterer Phase und nach Tagesform', () => {
  const p = pruefe(['gehen', 'cobra', 'katze', 'plank'], { nr: 1 });
  assert.deepEqual(p.gehen, ['gehen', 'cobra']);
  assert.equal(p.hin.plank, 'Passt eher ab der Phase „Aufbauen“');
  assert.deepEqual(Object.keys(pruefe(['cobra', 'katze'], { zug: 3 }).hin), ['katze']);
  assert.deepEqual(Object.keys(pruefe(['child'], { frueh: true }).hin), ['child']);
  assert.deepEqual(Object.keys(pruefe(['katze', 'bruecke'], { kraftEben: true }).hin), ['bruecke']);
  assert.deepEqual(pruefe(['puppy'], { nr: 1, gut: ['puppy'] }).gehen, ['puppy']);
});
test('Eigene Einheiten zählen für den Aufstieg nur mit passenden Übungen', () => {
  const ms = new Date(2026, 11, 23, 14).getTime(), t = d => new Date(ms - d * 864e5).toISOString();
  const offen = x => Phase.stand([...Array(12)].flatMap((_, i) => [{ kind: 'pain', t: t(i), level: 'leicht', reach: 'po' }, ...(i < 4 ? [{ kind: 'session', r: 'e-1', rn: 'Morgens', done: [x], after: { lv: 'leicht', dir: 'gleich', t: t(i) }, t: t(i) }] : [])]), { p: 'erholen', seit: t(20) }, ms).hoch.offen;
  assert.equal(offen('katze').length, 0);
  for (const x of ['gehen', 'aufstehen', 'child']) assert.equal(offen(x).length, 1, x);
});
