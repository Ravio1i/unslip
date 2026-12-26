import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import '../public/phase.js';
import '../public/steigern.js';
import '../public/gym.js';
const { UEBUNGEN, GERAETE, NIE, Q, plan, stufe } = globalThis.Gym, alle = Object.keys(GERAETE);

test('Jede Übung ist vollständig', () => {
  for (const [id, e] of Object.entries(UEBUNGEN)) {
    assert.ok(e.n && e.how && e.ab >= 1 && e.ab <= 4 && ['beleg', 'praxis'].includes(e.b), id);
    assert.ok(e.ab === 1 || e.weg, id + ' braucht einen Grund');
    assert.ok(e.g.every(g => GERAETE[g]) && e.q.every(q => Q[q]), id);
    assert.ok(e.b === 'praxis' || e.q.includes('mgb'), id + ' belegt nur mit Protokoll');
    assert.ok(existsSync(new URL(`../public/fig/${id}.webp`, import.meta.url)), id + ' ohne Bild');
  }
  assert.ok(NIE.every(n => n[1] && n[2].every(q => Q[q])));
});
test('Beruhigen: nur Gehen, egal welche Geräte', () => {
  const p = plan(1, alle);
  assert.deepEqual([p.jetzt, p.auch], [['laufband'], []]);
  assert.ok(p.spaeter.includes('halten45') && p.spaeter.includes('thrust'));
});
test('Nichts wird vor seiner Phase vorgeschlagen', () => {
  for (const nr of [1, 2, 3, 4]) { const p = plan(nr, alle); for (const id of [...p.jetzt, ...p.auch]) assert.ok(UEBUNGEN[id].ab <= nr, id); }
});
test('45-Grad-Bank und Kabelzug: Halten ab Aufbauen, Heben erst bei Stabil', () => {
  const g = ['bank45', 'kabel'];
  assert.deepEqual(plan(2, g).jetzt, ['waden']);
  assert.ok(plan(3, g).jetzt.includes('halten45') && !plan(3, g).auch.includes('heben45'));
  const p = plan(4, g); assert.ok(p.jetzt.includes('heben45') && !p.jetzt.includes('halten45') && p.auch.includes('halten45'));
});
test('Vorbeugen passt gerade nicht: Halten statt Heben', () => {
  const p = plan(4, alle, ['heben45', 'rdl', 'kniebeuge']);
  assert.ok(p.jetzt.includes('halten45') && ![...p.jetzt, ...p.auch, ...p.spaeter].includes('rdl'));
});
test('Tagesform geht vor Phase', () => {
  const s = x => stufe({ nr: 4, schub: false, level: 'keine', zug: 0, kraftEben: false, ...x }).nr;
  assert.deepEqual([s({}), s({ schub: true }), s({ level: 'stark' }), s({ level: 'mittel' }), s({ zug: 3 }), s({ zug: 2 }), s({ kraftEben: true }), s({ nr: 1 })], [4, 1, 1, 1, 1, 1, 1, 1]);
});
test('Steigerung nutzt die Anstrengung pro Übung', () => {
  const jetzt = new Date(2026, 11, 23, 18).getTime(), am = (n, h) => new Date(2026, 11, 23 - n, h).toISOString();
  const e = { ...UEBUNGEN.thrust, kg: 20 }, rows = [];
  for (const n of [1, 3, 5]) rows.push({ kind: 'session', t: am(n, 18), r: 'gym', done: ['thrust', 'pallof'], dosis: { thrust: { kg: 20, mal: 10, saetze: 2 } }, last: { thrust: 'leicht', pallof: 'schwer' }, after: { lv: 'keine', t: am(n, 18) } });
  for (const n of [0, 2, 4]) rows.push({ kind: 'pain', t: am(n, 9), level: 'keine', reach: 'ruecken' });
  const st = x => globalThis.Steigern.stand('thrust', e, { rows, jetzt, erlaubt: { hoch: true, gewicht: true }, ...x });
  assert.equal(st().art, 'hoch'); assert.deepEqual(st().neu, { kg: 20, mal: 11, saetze: 2 });
  assert.equal(st({ erlaubt: { hoch: true, gewicht: false } }).art, 'sperre');
  rows.forEach(r => { if (r.last) r.last.thrust = 'passt'; }); assert.equal(st().art, '');
});
