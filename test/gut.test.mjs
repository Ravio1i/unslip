import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import '../public/phase.js';
import '../public/erkunden.js';
import '../public/gut.js';
const { gilt, jetzt } = globalThis.Gut, { X, TI } = vm.runInNewContext(readFileSync(new URL('../public/daten.js', import.meta.url), 'utf8') + ';({X,TI})');
const t = d => new Date(Date.parse('2026-12-24T12:00:00Z') - d * 864e5).toISOString(), L = { nr: 1, level: 'leicht', zug: 1, stunde: 14 }, ALLE = ['child', 'puppy'];

test('Neue Haltungen haben Text, Hinweis, Bild, Phase und Richtung', () => {
  for (const id of ALLE) assert.ok(X[id] && TI[id]?.length && globalThis.Phase.UEBUNG[id] && existsSync(new URL(`../public/fig/${id}.webp`, import.meta.url)), id);
  const stop = id => Object.keys(globalThis.Erkunden.pausen([{ kind: 'session', t: t(1), stop: id }], Date.parse(t(0))));
  assert.ok(stop('knie').includes('child') && !stop('knie').includes('puppy') && stop('cobra').includes('puppy'));
});
test('Markierung gilt, bis die Übung ins Bein zog. Neu markiert gilt sie wieder', () => {
  const g = { child: t(3), puppy: t(2), quatsch: t(1) }, stop = { kind: 'session', t: t(1), stop: 'child' };
  assert.deepEqual(gilt([], g), ['puppy', 'child']);
  assert.deepEqual(gilt([stop], g), ['puppy']);
  assert.deepEqual(gilt([stop], { ...g, child: t(0) }), ['child', 'puppy']);
  assert.deepEqual(gilt([], undefined), []);
});
test('Markiertes geht vor die Phase, aber kein Vorschlag, wenn es stark ist oder zuletzt nicht guttat', () => {
  assert.deepEqual(jetzt(ALLE, L), ALLE);
  assert.deepEqual(jetzt(ALLE, { ...L, level: 'mittel' }), ALLE);
  assert.deepEqual(jetzt(ALLE, { ...L, level: 'stark' }), []);
  assert.deepEqual(jetzt(ALLE, { ...L, schlecht: true }), []);
  assert.deepEqual(jetzt(ALLE, { ...L, zu: ['child'] }), ['puppy']);
  assert.deepEqual(jetzt(['taube', 'plank'], { ...L, kraft: ['plank'] }), []);
});
test('Vorbeugen nicht frühmorgens und nicht bei Zug bis Wade oder Fuß', () => {
  assert.deepEqual(jetzt(ALLE, { ...L, stunde: 7 }), ['puppy']);
  assert.deepEqual(jetzt([...ALLE, 'nerv'], { ...L, zug: 3 }), ['puppy']);
});
