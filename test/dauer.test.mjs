import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import '../public/phase.js';
import '../public/ort.js';
import '../public/dauer.js';
const { Dauer, Phase, Ort } = globalThis;
const { X, R, ART } = vm.runInNewContext(readFileSync(new URL('../public/daten.js', import.meta.url), 'utf8') + ';({X,R,ART})');
// Dieselbe Rechnung wie build() in app.js: 8 Sek. Vorlauf, 10 Sek. Seitenwechsel, Pausen zwischen den Wiederholungen
const sek = id => { const e = X[id]; return 8 + (e.zeit || e.halt * e.mal + e.ab * (e.mal - (e.we || e.rk ? 0 : 1))) * (e.s ? 2 : 1) + (e.s ? 10 : 0); };
const LAST = ['isometrie', 'stabilitaet', 'kraft', 'balance', 'plyometrie'], art = x => X[x].art, last = Object.keys(X).filter(x => ['kraft', 'plyometrie'].includes(art(x)));
const pool = nr => Object.keys(X).filter(x => Phase.UEBUNG[x] <= nr && !/^test|^jefferson/.test(x) && !Ort.ORTE.sitzen.x.includes(x));
const bau = (r, m, nr = Phase.RUNDE[r], o = {}) => Dauer.bau({ kern: R[r].x, vorrat: pool(nr), m, sek, art, last, kraft: Phase.KRAFTRUNDEN.includes(r), ...o });

test('Jede Einheit passt samt Pausen in die gewählte Zeit, nichts doppelt, nichts aus späteren Phasen', () => {
  for (const nr of [1, 2, 3, 4]) for (const r of Object.keys(Phase.RUNDE).filter(r => R[r]?.x.length && Phase.RUNDE[r] <= nr)) for (const m of Dauer.STUFEN) {
    const b = bau(r, m, nr), wo = `${r} ${m} ${nr}: ${b.ids}`;
    assert.ok(b.ids.length && b.sek <= m * 60 && !b.laenger, wo);
    assert.equal(b.sek, b.ids.reduce((a, x) => a + sek(x), 0), wo);
    assert.equal(new Set(b.ids).size, b.ids.length, wo);
    assert.ok(b.ids.every(x => Phase.UEBUNG[x] <= nr), wo);
    assert.ok(!b.knapp || b.sek < m * 48 && m > 15, wo);
  }
});
test('Mehr Zeit gibt mehr Übungen, ab „Erholen“ reicht es für 30 Minuten', () => {
  for (const nr of [2, 3, 4]) for (const r of ['locker', 'beweglich', 'kraft']) {
    const l = Dauer.STUFEN.map(m => bau(r, m, nr)); for (let i = 1; i < l.length; i++) assert.ok(l[i].sek > l[i - 1].sek && l[i].ids.length >= l[i - 1].ids.length + (i > 1), `${r} ${nr} ${Dauer.STUFEN[i]}`);
    assert.ok(l.at(-1).sek > 28 * 60);
  }
});
test('Lange Einheiten sind gemischt: viele Arten, keine nimmt mehr als die Hälfte ein', () => {
  for (const nr of [2, 3, 4]) for (const r of ['locker', 'beweglich', 'kraft']) for (const m of [20, 30]) {
    const b = bau(r, m, nr), je = {}; for (const x of b.ids) je[art(x)] = (je[art(x)] || 0) + sek(x);
    assert.ok(Object.keys(je).length >= 5 && Math.max(...Object.values(je)) <= b.sek / 2, `${r} ${m} ${JSON.stringify(je)}`);
    assert.ok(b.ids.some(x => LAST.includes(art(x))) && !je.plyometrie);
  }
});
test('Der Kern bleibt ganz und in seiner Reihenfolge, wenn er passt. Ruhe kommt zum Schluss', () => {
  const b = bau('locker', 30, 2); assert.deepEqual(b.ids.filter(x => R.locker.x.includes(x)), [...R.locker.x]);
  const a = bau('abend', 15, 1); assert.equal(art(a.ids.at(-1)), 'erholung');
  assert.deepEqual(bau('kraft', 10, 2, { vorrat: [] }).ids, [...R.kraft.x]);
});
test('Passt der Kern nicht ganz, kommt dran, was am längsten her ist', () => {
  const z = { tief: 5, bruecke: 1, vier: 4, muschel: 3 };
  const b = bau('kraft', 3, 2, { zuletzt: x => z[x] || 9 }); assert.deepEqual(b.ids, ['tief', 'bruecke']);
  assert.ok(bau('kraft', 3, 2, { zuletzt: x => x === 'vier' ? 1 : 9 }).ids.includes('vier'));
});
test('Kraft kommt zu einer lockeren Einheit erst ab 15 Minuten dazu, „Tut gut“ zuerst', () => {
  assert.ok(!bau('beweglich', 10, 3).ids.some(x => last.includes(x))); assert.ok(bau('beweglich', 20, 3).ids.some(x => last.includes(x)));
  assert.ok(bau('beweglich', 10, 2, { gern: ['child'] }).ids.includes('child'));
});
test('Reicht der Vorrat nicht, bleibt es ehrlich kürzer. Passt gar nichts, kommt das Kürzeste', () => {
  const b = Dauer.bau({ kern: ['gehen', 'bein'], vorrat: ['atmen'], m: 30, sek, art }); assert.deepEqual(b.ids, ['gehen', 'bein', 'atmen']); assert.ok(b.knapp);
  const c = Dauer.bau({ kern: ['gehen'], m: 3, sek, art }); assert.deepEqual([c.ids, c.laenger, c.knapp], [['gehen'], true, false]);
  assert.deepEqual(Dauer.bau({ kern: [], vorrat: ['gehen'], m: 5, sek, art }).ids, []);
});
test('Gespeicherte Werte: Unbekanntes wird zu 10 Minuten', () => {
  assert.deepEqual([undefined, 7, '5', 30, 3].map(Dauer.stufe), [10, 10, 10, 30, 3]);
  assert.equal(Dauer.text(3), 'unter 3 Min.'); assert.equal(Dauer.text(20), 'bis 20 Min.');
  for (const x of Dauer.AEHNLICH.flat()) assert.ok(X[x], x); assert.ok(ART);
});
test('Eine lange gemischte Einheit zählt für den Aufstieg, eine nur sanfte nicht', () => {
  const ms = new Date(2026, 11, 23, 14).getTime(), t = d => new Date(ms - d * 864e5).toISOString();
  const offen = x => Phase.stand([...Array(12)].flatMap((_, i) => [{ kind: 'pain', t: t(i), level: 'leicht', reach: 'po' }, ...(i < 4 ? [{ kind: 'session', r: 'locker', dauer: 20, done: x, after: { lv: 'leicht', dir: 'gleich', t: t(i) }, t: t(i) }] : [])]), { p: 'erholen', seit: t(20) }, ms).hoch.offen.length;
  assert.equal(offen(['gehen', 'katze']), 0); assert.equal(offen(['gehen', 'child']), 1);
});
test('Selbst gewählte Phase: erst ihre eigenen Übungen, der Rest nur, wenn sie nicht reichen', () => {
  for (const [r, n] of [['locker', 1], ['kraft', 2], ['rumpf', 3], ['ganz', 4]]) for (const m of Dauer.STUFEN) {
    const alle = pool(n).filter(x => art(x) !== 'plyometrie'), eigen = alle.filter(x => Phase.UEBUNG[x] === n), b = bau(r, m, n, { kraft: true, vorrat: eigen, rest: alle }), wo = `${r} ${m}: ${b.ids}`;
    assert.ok(b.ids.length && b.sek <= m * 60 && !b.ids.some(x => art(x) === 'plyometrie' || Phase.UEBUNG[x] > n), wo);
    if (n === 2 && m === 20) assert.ok(b.sek > 18 * 60 && b.ids.filter(x => Phase.UEBUNG[x] === 2).length > b.ids.length / 2, wo);
    if (n === 4 && m === 30) assert.ok(b.sek > 28 * 60, wo);
  }
});
