import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import '../public/phase.js';
import '../public/ort.js';
const { ORTE, waehle, aktiv, plan } = globalThis.Ort, ab = globalThis.Phase.UEBUNG;
const { X, TI, R } = vm.runInNewContext(readFileSync(new URL('../public/daten.js', import.meta.url), 'utf8') + ';({X,TI,R})');
const jetzt = Date.parse('2026-12-23T09:00:00Z'), LIEGEN = ['bauch', 'stuetz', 'cobra', 'katze', 'po', 'nerv', 'knie', 'tief', 'bruecke', 'vier', 'muschel'];

test('Jede Übung hat Text, Hinweis, Bild und Phase, jeder Ort eine Einheit', () => {
  for (const [o, e] of Object.entries(ORTE)) {
    assert.ok(R[o] && globalThis.Phase.RUNDE[o] === 1, o);
    for (const id of [...e.x, ...e.ruhig, ...e.auch]) {
      assert.ok(X[id] && TI[id]?.length && ab[id], id);
      assert.ok(existsSync(new URL(`../public/fig/${id}.webp`, import.meta.url)), id + ' ohne Bild');
    }
  }
});
test('Hinlegen nur im Bett, dort nichts im Stehen, im Sitzen nichts im Stehen', () => {
  const { bett, ...rest } = ORTE, IMBETT = [...LIEGEN, 'child', 'puppy', 'becken', 'huefte', 'knierollen', 'atmen', 'fersen', 'armheben', 'knieauf', 'oeffnen', 'bauchkissen', 'posatz', 'marsch'];
  for (const id of [...bett.x, ...bett.ruhig, ...bett.auch]) assert.ok(IMBETT.includes(id) && !['katze', 'vier'].includes(id), id);
  for (const e of Object.values(rest)) assert.ok(![...e.x, ...e.ruhig, ...e.auch].some(id => LIEGEN.includes(id)));
  for (const nr of [1, 2, 3, 4]) for (const id of plan('sitzen', { nr, ab, level: 'keine' }).jetzt) assert.ok(!['gehen', 'rueck', 'bein', 'schwing', 'aufstehen'].includes(id), id);
});
test('Phase geht vor: nichts erscheint zu früh', () => {
  for (const o in ORTE) for (const nr of [1, 2]) { const p = plan(o, { nr, ab, level: 'leicht' }); assert.ok(p.jetzt.length); for (const id of [...p.jetzt, ...p.auch]) assert.ok(ab[id] <= nr, id); }
  assert.ok(!plan('buero', { nr: 1, ab, level: 'leicht' }).jetzt.includes('aufstehen'));
  assert.ok(plan('buero', { nr: 2, ab, level: 'leicht' }).jetzt.includes('aufstehen'));
  assert.ok(!plan('buero', { nr: 4, ab, level: 'mittel' }).jetzt.includes('aufstehen'));
});
test('Stark oder schlechte Einheit: nur die ruhige Variante', () => {
  for (const o in ORTE) for (const x of [{ level: 'stark' }, { level: 'keine', schlecht: true }]) {
    const p = plan(o, { nr: 4, ab, ...x }); assert.deepEqual([p.jetzt, p.auch, p.ruhig], [ORTE[o].ruhig, [], true]);
  }
});
test('Zug bis Wade oder Fuß: wie zuhause die sanften Übungen der ersten Phase', () => {
  for (const o in ORTE) { const p = plan(o, { nr: 4, ab, level: 'leicht', zug: 4 }); assert.equal(p.ruhig, false); for (const id of [...p.jetzt, ...p.auch]) assert.equal(ab[id], 1, id); }
  assert.ok(plan('buero', { nr: 4, ab, level: 'leicht', zug: 3 }).jetzt.includes('rueck'));
});
test('Was zuletzt nicht guttat, fehlt im Vorschlag, im Stehen bleibt Gehen', () => {
  assert.ok(!plan('buero', { nr: 2, ab, level: 'leicht', zu: ['rueck'] }).jetzt.includes('rueck'));
  assert.deepEqual(plan('unterwegs', { nr: 2, ab, level: 'leicht', zu: ['rueck', 'schwing'] }).jetzt, ['gehen']);
  assert.deepEqual(plan('bett', { nr: 2, ab, level: 'leicht', zu: ['becken', 'huefte', 'knierollen'] }).jetzt, ['atmen']);
  assert.deepEqual(plan('bett', { nr: 1, ab, level: 'leicht' }).jetzt, ['becken', 'huefte', 'atmen']);
});
test('Nichts verschwindet: Was gerade weniger passt, steht in sonst', () => {
  for (const [o, e] of Object.entries(ORTE)) for (const x of [{ level: 'stark' }, { level: 'mittel' }, { level: 'keine', zug: 4, zu: ['rueck', 'becken'] }]) {
    const p = plan(o, { nr: 1, ab, ...x }), da = [...p.jetzt, ...p.auch, ...p.sonst];
    assert.equal(new Set(da).size, da.length); for (const id of [...e.x, ...e.auch]) assert.ok(da.includes(id), o + ' ' + id);
  }
});
test('Die Auswahl läuft von selbst ab', () => {
  const g = waehle('sitzen', jetzt);
  assert.equal(aktiv(g, jetzt + 2.9 * 36e5), 'sitzen'); assert.equal(aktiv(g, jetzt + 3 * 36e5), '');
  assert.ok(Object.values(ORTE).every(e => e.std <= 12));
  assert.deepEqual([aktiv(waehle('', jetzt), jetzt), aktiv(undefined, jetzt), aktiv({ o: 'toString', bis: g.bis }, jetzt)], ['', '', '']);
});
test('Orts-Einheiten zählen nicht für die nächste Phase', () => {
  const t = n => new Date(2026, 11, 23 - n, 9).toISOString(), g = { p: 'erholen', seit: t(20) }, ms = +new Date(2026, 11, 23, 18);
  const rows = r => Array.from({ length: 13 }, (_, n) => ({ kind: 'session', t: t(n), r, done: ['aufstehen'], after: { lv: 'keine', t: t(n) } }));
  assert.equal(globalThis.Phase.stand(rows('buero'), g, ms).hoch.ok, false);
  assert.equal(globalThis.Phase.stand(rows('kraft'), g, ms).hoch.ok, true);
});
