import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/rueckblick.js';
import { MODELL, empfiehl, gueltig, lies } from '../src/ki.js';
const ms = new Date(2026, 11, 24, 12).getTime(), t = (d, h) => new Date(2026, 11, 24 - d, h).toISOString();
const N = { NP: { stufe: 'Rücken, Beine hoch', bauch: 'Bauch' }, lvl: r => r.level, zug: r => ['ruecken', 'po', 'ober', 'wade', 'fuss'].indexOf(r.reach), runde: r => ({ kraft: 'Kraft' })[r] };
const rueck = (rows, tage = 7) => globalThis.Rueckblick.rueck(rows, tage, N, ms);
const nacht = (d, level, pos) => ({ kind: 'night', t: t(d, 7), level, pos: [pos], note: 'GEHEIM' });

test('Unter drei Tagen gibt es keinen Rückblick', () => {
  const r = rueck([nacht(1, 'stark', 'bauch'), nacht(2, 'stark', 'bauch'), nacht(9, 'stark', 'bauch')]);
  assert.ok(r.wenig && r.aktiv === 2 && !r.ki.length);
});
test('Zählt Nächte, Lagen, Tageszeit und Einheiten aus, ohne Notizen', () => {
  const rows = [nacht(1, 'stark', 'bauch'), nacht(2, 'mittel', 'bauch'), nacht(3, 'leicht', 'stufe'), nacht(4, 'keine', 'stufe'), ...[1, 2, 3].map(d => ({ kind: 'pain', t: t(d, 19), level: 'mittel', reach: d === 1 ? 'wade' : 'po' })),
    ...[1, 2].map(d => ({ kind: 'session', t: t(d, 12), r: 'kraft', after: { lv: 'leicht', dir: 'schlechter', t: t(d, 12), note: 'GEHEIM' } }))];
  const r = rueck(rows);
  assert.deepEqual(r.zeilen, ['Mittel oder stark: an 3 Tagen von 4', 'Zog bis in Wade oder Fuß: an 1 Tag von 4', 'Abends: 3 von 3 Einträgen mittel oder stark', 'Nächte: 2 von 4 mit wenig oder keinem Schmerz',
    'Nächte mit „Rücken, Beine hoch“: 2 von 2 mit wenig oder keinem Schmerz', 'Nächte mit „Bauch“: 0 von 2 mit wenig oder keinem Schmerz', 'Einheit „Kraft“: danach 2 Mal schlechter, bei 2 Einheiten', 'Bewegt oder geübt: an 2 Tagen von 7']);
  assert.ok(!r.ki.some(z => /Einheit|Wade|GEHEIM/.test(z)) && r.ki.every(z => r.zeilen.includes(z)) && gueltig(r.ki));
});
test('„Das tat dir gut“ zeigt nur eine Einheit, die nie schlechter war', () => {
  const gut = (...dirs) => rueck([1, 2, 3].map(d => ({ kind: 'pain', t: t(d, 19), level: 'mittel', reach: 'po' })).concat(dirs.map((dir, i) => ({ kind: 'session', t: t(i + 1, 12), r: 'kraft', after: { lv: 'leicht', dir, t: t(i + 1, 12) } })))).bild.gut;
  assert.equal(gut('besser', 'besser', 'gleich').besser, 2);
  for (const d of [['besser'], ['besser', 'besser', 'schlechter'], ['besser', 'besser', 'gleich', 'gleich'], []]) assert.equal(gut(...d), null, d.join());
});
test('Nur passende Empfehlungen kommen durch', () => {
  const z = ['Abends: 3 von 3 Einträgen mittel oder stark', 'Nächte mit „Bauch“: 0 von 2 mit wenig oder keinem Schmerz', 'Nächte mit „Rücken“: 3 von 3 mit wenig oder keinem Schmerz'], text = a => lies(a, z).map(x => x.text);
  assert.deepEqual(text('1: Steh heute öfter kurz auf.\n2: Probier heute Nacht eine andere Lage aus.\n9: Gibt es nicht.\nHallo'), ['Steh heute öfter kurz auf.', 'Probier heute Nacht eine andere Lage aus.']);
  assert.deepEqual(text('2: Schlaf heute wieder auf dem Bauch.\n3: Probier eine andere Lage aus.'), []);
  for (const s of ['Mach heute eine Runde Kraft.', 'Mach heute eine Einheit Kraft.', 'Nimm eine Ibuprofen.', 'Dehn dich abends.', 'Das ist harmlos.', 'Plane den Tag mit weniger Bewegung.', 'Leg dich öfter hin.', 'Geh 3 Mal raus.']) assert.deepEqual(text('1: ' + s), [], s);
});
test('An die KI gehen nur Regel, Beispiele und Zeilen', async () => {
  let a; const r = await empfiehl({ run: async (...x) => { a = x; return { response: '1: Steh öfter kurz auf.' }; } }, ['Abends: 3 von 3 Einträgen mittel oder stark']);
  assert.deepEqual(r, [{ zu: 0, text: 'Steh öfter kurz auf.' }]);
  assert.equal(a[0], MODELL); assert.equal(a[1].messages.at(-1).content, '1: Abends: 3 von 3 Einträgen mittel oder stark');
  assert.ok(!gueltig([]) && !gueltig(['a\nb']) && !gueltig(['x'.repeat(201)]));
});
test('Raster nach Tageszeit: stärkster Schmerz je Feld, Nacht zählt zur Nacht, Leeres bleibt leer', () => {
  const R = ['ruecken', 'po', 'ober', 'wade', 'fuss'], n = { lvl: r => r.level, reach: r => r.reach ? R.indexOf(r.reach) : null };
  const rows = [{ id: 'a', kind: 'pain', t: t(0, 7), level: 'leicht', reach: 'fuss' }, { id: 'b', kind: 'pain', t: t(0, 9), level: 'mittel', reach: 'po' }, { id: 'n', ...nacht(0, 'stark', 'bauch') },
    { id: 's', kind: 'session', t: t(1, 10), after: { lv: 'leicht', reach: 'po', t: t(1, 11) }, later: { lv: 'keine', t: t(1, 17) } }, { id: 'o', kind: 'pain', t: t(6, 23), level: 'leicht' },
    { id: 'x', kind: 'pain', t: t(7, 12), level: 'stark' }, { id: 'm', kind: 'move', t: t(2, 12) }, { id: 'z', kind: 'note', t: t(2, 12) }, { id: 'l', kind: 'pain', t: t(2, 12) }];
  const g = globalThis.Rueckblick.raster(rows, n, ms);
  assert.equal(g.length, 7);
  assert.deepEqual(g[0].felder, [{ lv: 'stark', weit: null, ids: ['n'] }, { lv: 'mittel', weit: 4, ids: ['a', 'b'] }, null, null]);
  assert.deepEqual(g[1].felder, [null, null, { lv: 'leicht', weit: 1, ids: ['s'] }, { lv: 'keine', weit: 0, ids: ['s'] }]);
  assert.deepEqual(g[2].felder, [null, null, null, null]);
  assert.deepEqual(g[6].felder, [null, null, null, { lv: 'leicht', weit: null, ids: ['o'] }]);
});
test('Besserung: Schnitt je Tag, Lücken bleiben leer, Linie erst ab 10 Tagen', () => {
  const R = ['ruecken', 'po', 'ober', 'wade', 'fuss'], n = { lvl: r => r.level, reach: r => r.reach ? R.indexOf(r.reach) : null }, p = (d, h, level, reach) => ({ id: d + '-' + h, kind: 'pain', t: t(d, h), level, reach });
  const T = rows => globalThis.Rueckblick.trend(rows, n, ms), wenig = T([p(0, 8, 'stark', 'fuss'), p(0, 11, 'leicht', 'po'), p(2, 9, 'keine'), p(28, 9, 'stark', 'fuss')]);
  assert.equal(wenig.tage.length, 28); assert.ok(wenig.wenig);
  assert.deepEqual([wenig.stark[27], wenig.stark[26], wenig.stark[25]], [{ v: 2, n: 2, linie: null }, { v: null, n: 0, linie: null }, { v: 0, n: 1, linie: null }]);
  assert.deepEqual([wenig.weit[27].v, wenig.weit[25].v, wenig.stark[0].v], [2.5, 0, null]);
  assert.deepEqual([wenig.woche, wenig.davor], [{ von: 2, schlimm: 1 }, { von: 0, schlimm: 0 }]);
  // 9 Tage reichen nicht, 10 schon. Nach einer langen Lücke bricht die Linie ab
  const tage = a => a.map(d => p(d, 9, d > 13 ? 'stark' : 'leicht', 'po'));
  assert.ok(T(tage([0, 1, 2, 3, 4, 20, 21, 22, 23])).stark.every(x => x.linie == null));
  const g = T(tage([0, 1, 2, 3, 4, 20, 21, 22, 23, 24]));
  assert.ok(!g.wenig && g.stark[27].linie === 1 && g.stark[6].linie === 3 && g.stark[15].linie == null);
});
