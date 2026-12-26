import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/phase.js';
const { stand, steigern, UEBUNG, RUNDE } = globalThis.Phase;
const JETZT = new Date(2026, 11, 23, 18).getTime();
const am = (n, h = 12) => { const d = new Date(2026, 11, 23 - n, h); return d.toISOString(); };
const s = (n, level, reach = 'ruecken', h) => ({ kind: 'pain', t: am(n, h), level, reach });
const r = (n, x = {}) => ({ kind: 'session', t: am(n), r: 'kraft', done: ['bruecke'], after: { lv: 'keine', t: am(n), ...x } });
const g = (p, n, x) => ({ p, seit: am(n, 0), ...x });
const viele = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test('Ohne Auswahl gilt vorsichtig Beruhigen, mit Tipp aus den Einträgen', () => {
  assert.deepEqual([stand([], undefined, JETZT).p, stand([], undefined, JETZT).gewaehlt, stand([], undefined, JETZT).tipp], ['beruhigen', false, null]);
  assert.equal(stand([s(1, 'mittel', 'fuss')], undefined, JETZT).tipp, 'beruhigen');
  assert.equal(stand([s(1, 'leicht')], undefined, JETZT).tipp, 'erholen');
  assert.equal(stand([s(9, 'stark')], undefined, JETZT).tipp, null);
  assert.equal(stand([], { p: 'quatsch', seit: am(1) }, JETZT).p, 'beruhigen');
});
test('Ein Alarm gilt nur für den Tag, zwei stufen zurück', () => {
  const a = stand([s(0, 'stark')], g('aufbauen', 9), JETZT);
  assert.deepEqual([a.p, a.heute, a.schub, a.rueck, steigern(a)], ['aufbauen', 'beruhigen', true, null, 'nein']);
  const b = stand([s(1, 'stark')], g('aufbauen', 9), JETZT);
  assert.deepEqual([b.p, b.heute, steigern(b)], ['aufbauen', 'aufbauen', 'last']);
  const c = stand([s(0, 'leicht', 'wade'), s(2, 'stark')], g('stabil', 9), JETZT);
  assert.equal(c.rueck.p, 'beruhigen'); assert.equal(c.p, 'beruhigen');
  assert.equal(stand([s(0, 'stark', 'po', 8), s(0, 'stark', 'po', 15)], g('erholen', 9), JETZT).rueck, null); // ein Tag zählt einmal
});
test('Zug ins Bein nach einer Einheit und starke Nacht sind Alarm', () => {
  assert.ok(stand([r(0, { lv: 'leicht', dir: 'raus' })], g('erholen', 5), JETZT).schub);
  assert.ok(stand([{ kind: 'night', t: am(0), level: 'stark' }], g('erholen', 5), JETZT).schub);
  assert.ok(!stand([s(0, 'mittel', 'ober')], g('erholen', 5), JETZT).schub);
});
test('Alarm vor einer bewussten Auswahl stuft nicht erneut zurück', () => {
  assert.equal(stand([s(1, 'stark'), s(2, 'stark')], g('erholen', 0), JETZT).rueck, null);
});
test('Drei mittlere Tage führen von Aufbauen zu Erholen', () => {
  assert.equal(stand([0, 1, 3].map(n => s(n, 'mittel')), g('aufbauen', 9), JETZT).p, 'erholen');
  assert.equal(stand([0, 1].map(n => s(n, 'mittel')), g('aufbauen', 9), JETZT).p, 'aufbauen');
  assert.equal(stand([0, 1, 3].map(n => s(n, 'mittel')), g('erholen', 9), JETZT).p, 'erholen');
});
test('Hoch nur als Frage: 3 ruhige Tage reichen für Erholen', () => {
  const ok = [0, 1, 2].map(n => s(n, 'mittel', 'ober'));
  const a = stand(ok, g('beruhigen', 5), JETZT);
  assert.deepEqual([a.p, a.hoch.p, a.hoch.ok, a.hoch.fragen], ['beruhigen', 'erholen', true, true]);
  assert.equal(stand(ok, g('beruhigen', 5, { frage: am(1) }), JETZT).hoch.fragen, false);
  assert.equal(stand(ok.slice(1), g('beruhigen', 5), JETZT).hoch.ok, false);
  assert.equal(stand([...ok, s(3, 'leicht', 'fuss')], g('beruhigen', 5), JETZT).hoch.ok, false);
});
test('Bewegungstests zählen als Messwert, aber nicht als Krafteinheit', () => {
  assert.ok(stand([{ ...r(0, { lv: 'leicht', reach: 'wade' }), r: 'test' }], g('erholen', 5), JETZT).schub);
  const tests = [...viele(12, i => s(i, 'leicht', 'po')), ...viele(4, i => ({ ...r(i), r: 'test' }))];
  assert.equal(stand(tests, g('erholen', 14), JETZT).hoch.ok, false);
});
test('Aufbauen braucht 14 Tage, 10 Eintragstage und 4 Einheiten', () => {
  const gut = [...viele(12, i => s(i, 'leicht', 'po')), ...viele(4, i => r(i))];
  assert.equal(stand(gut, g('erholen', 14), JETZT).hoch.ok, true);
  assert.equal(stand(gut, g('erholen', 12), JETZT).hoch.ok, false);
  assert.equal(stand(gut.slice(0, 14), g('erholen', 14), JETZT).hoch.ok, false);
  assert.equal(stand([...gut, s(4, 'leicht', 'ober')], g('erholen', 14), JETZT).hoch.ok, false);
  assert.equal(stand(gut, g('stabil', 40), JETZT).hoch, null);
});
test('Jede Übung und Einheit der App hat eine Phase, Einheiten enthalten nichts Späteres', () => {
  const { X, R } = new Function(readFileSync(new URL('../public/daten.js', import.meta.url), 'utf8') + ';return {X,R}')();
  for (const id of Object.keys(X)) assert.ok(UEBUNG[id], id);
  for (const [id, x] of Object.entries(R)) if (id !== 'katalog') { assert.ok(RUNDE[id], id); x.x.forEach(e => assert.ok(UEBUNG[e] <= RUNDE[id], id + ' ' + e)); }
});
test('Alarm wirkt 24 Stunden, auch über Mitternacht', () => {
  const p = (std, ms = JETZT) => stand([{ kind: 'pain', t: new Date(ms - std * 36e5).toISOString(), level: 'stark', reach: 'po' }], g('aufbauen', 9), ms);
  assert.equal(p(23).heute, 'beruhigen');
  assert.equal(p(25).heute, 'aufbauen');
});
test('Ein Abbruch zählt als Alarm, auch wenn danach „kein Schmerz“ kam', () => {
  assert.equal(stand([r(0, {}), { ...r(0), stop: 'bruecke' }], g('aufbauen', 9), JETZT).schub, true);
  assert.equal(stand([r(0)], g('aufbauen', 9), JETZT).schub, false);
});
test('Für den Aufstieg zählt höchstens eine Einheit pro Tag', () => {
  const tage = viele(14, i => s(i, 'keine')), auf = rows => stand([...tage, ...rows].sort((a, b) => a.t < b.t ? 1 : -1), g('erholen', 14), JETZT).hoch;
  const voll = auf(viele(8, i => r(i + 1))), einTag = auf(viele(8, () => r(1)));
  assert.equal(voll.offen.length, 0, voll.offen.join());
  assert.ok(einTag.offen.length > 0);
  assert.ok(auf(viele(8, i => ({ ...r(i + 1), r: 'locker' }))).offen.length > 0, 'Locker zählt nicht');
});
test('Vier Wochen ohne Besserung: Hinweis auf die Praxis, abschaltbar', () => {
  const rows = viele(30, i => s(i, 'leicht'));
  assert.ok(stand(rows, g('erholen', 29), JETZT).still);
  assert.ok(!stand(rows, g('erholen', 10), JETZT).still);
  assert.ok(!stand(rows, g('erholen', 29, { still: am(2) }), JETZT).still);
});
test('„Weiß nicht“ bringt keinen Aufstieg und hebt keinen Alarm auf', () => {
  const w = { lv: 'leicht', dir: 'weissnicht' }, tage = [0, 1, 2];
  assert.equal(stand(tage.map(n => r(n, w)), g('beruhigen', 5), JETZT).hoch.ok, false);
  assert.equal(stand(tage.map(n => r(n, { lv: 'leicht', dir: 'besser' })), g('beruhigen', 5), JETZT).hoch.ok, true);
  const gut = viele(12, i => s(i, 'leicht', 'po'));
  assert.equal(stand([...gut, ...viele(4, i => r(i, w))], g('erholen', 14), JETZT).hoch.ok, false);
  assert.ok(stand([{ ...r(0, { lv: 'leicht', dir: 'raus' }), later: { ...w, t: am(0, 13) } }], g('erholen', 5), JETZT).schub);
  assert.ok(stand([r(0, { lv: 'stark', dir: 'weissnicht' })], g('erholen', 5), JETZT).schub);
});
test('„Schlechter“ hält den Aufstieg heute und morgen auf, danach geht es weiter', () => {
  const a = (n, dir) => r(n, { lv: 'leicht', dir });
  assert.equal(stand([a(0, 'schlechter'), a(1, 'besser'), a(2, 'besser')], g('beruhigen', 5), JETZT).hoch.ok, false);
  assert.equal(stand([a(0, 'besser'), a(1, 'schlechter'), a(2, 'besser')], g('beruhigen', 5), JETZT).hoch.ok, false);
  assert.equal(stand([a(0, 'besser'), a(1, 'besser'), a(2, 'schlechter')], g('beruhigen', 5), JETZT).hoch.ok, true);
});
