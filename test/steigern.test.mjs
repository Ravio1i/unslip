import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/steigern.js';
const S = globalThis.Steigern, TAG = 864e5, jetzt = new Date(2027, 1, 20, 18).getTime();
const am = (vor, h = 9) => { const d = new Date(jetzt); d.setDate(d.getDate() - vor); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const e = { halt: 6, ab: 4, mal: 8 }, pain = (vor, level = 'leicht', reach = 'po', h) => ({ kind: 'pain', t: am(vor, h), level, reach });
const runde = (vor, x = {}, d = { halt: 6, mal: 8 }) => ({ kind: 'session', r: 'kraft', t: am(vor, 17), done: ['bruecke'], dosis: { bruecke: d }, after: { lv: 'leicht', dir: 'gleich', last: 'passt', t: am(vor, 17) }, ...x });
const alle = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(v => pain(v)), gute = [...alle, runde(1), runde(3), runde(5)];
const st = (rows, x = {}, d = e) => S.stand('bruecke', d, { rows, jetzt, ...x });

test('Drei gute Tage führen zu einem Vorschlag', () => {
  const r = st(gute);
  assert.equal(r.art, 'hoch'); assert.deepEqual(r.neu, { halt: 6, mal: 10 });
  assert.equal(st([...alle, runde(1), runde(3)]).gut, 2);
  assert.equal(st([...alle, runde(0), runde(1), runde(3)]).gut, 2, 'heute zählt erst morgen');
  assert.equal(st([...alle, runde(1), runde(1), runde(1)]).gut, 1, 'ein Tag zählt einmal');
});
test('Serie allein reicht nicht', () => {
  const s = x => st([...alle, runde(1, x), runde(3), runde(5)]).art;
  assert.notEqual(s({ after: { lv: 'leicht', dir: 'gleich', last: 'schwer', t: am(1, 17) } }), 'hoch');
  assert.notEqual(s({ after: { lv: 'mittel', dir: 'gleich', last: 'passt', t: am(1, 17) } }), 'hoch', 'danach schlimmer');
  assert.equal(s({ after: { lv: 'leicht', dir: 'raus', last: 'passt', t: am(1, 17) } }), 'sperre');
  assert.equal(st(gute.map(r => r.kind == 'pain' && r.t == am(4) ? pain(4, 'mittel') : r)).gut, 2, 'Folgetag schlimmer');
  assert.equal(st(gute.filter(r => r.kind != 'pain' || r.t == am(0))).gut, 1, 'ohne Angabe am Folgetag zählt der Tag nicht');
  assert.equal(st(gute.map(({ dosis, ...r }) => r)).gut, 0, 'alte Einträge ohne Dosis');
});
test('Akut wird nie gesteigert', () => {
  assert.equal(st([...gute, pain(2, 'leicht', 'fuss', 20)]).art, 'sperre');
  assert.equal(st([...gute, pain(6, 'stark', 'po', 20)]).art, 'sperre');
  assert.equal(st([...gute, pain(0, 'mittel', 'po', 12)]).art, 'sperre');
  assert.equal(st(gute, { erlaubt: { hoch: false, grund: 'x' } }).grund, 'x');
});
test('Höchstens einmal pro Woche, Nein gilt eine Woche, nur eine Übung auf einmal', () => {
  assert.equal(st(gute, { st: { bruecke: { hoch: am(6), t: am(6) } } }).art, '');
  assert.equal(st(gute, { st: { bruecke: { nein: am(3) } } }).art, '');
  assert.equal(st(gute, { st: { bruecke: { nein: am(8) } } }).art, 'hoch');
  assert.equal(st(gute, { st: { vier: { hoch: am(1), t: am(1) } } }).art, '');
});
test('Zurück nach Abbruch, nach schlechter Steigerung und nach Pause', () => {
  const d = { halt: 6, mal: 10 }, raus = { after: { lv: 'mittel', dir: 'raus', t: am(1, 17) } };
  assert.deepEqual(st([...alle, runde(1, { stop: 'bruecke' }, d)], {}, d).neu, { halt: 6, mal: 8 });
  assert.equal(st([...alle, runde(1, raus, d)], { st: { bruecke: { hoch: am(3), t: am(3) } } }, d).art, 'runter');
  assert.equal(st([...alle, runde(1, raus, d)], {}, d).art, 'sperre', 'ohne frische Steigerung bleibt die Dosis');
  assert.equal(st([...alle, runde(1, { stop: 'bruecke' }, d)], { st: { bruecke: { t: am(0) } } }, d).art, 'sperre', 'nur einmal zurück');
  assert.deepEqual(st([pain(0), runde(20, {}, d)], {}, d).neu, { halt: 6, mal: 8 });
  assert.equal(st([...alle, runde(3, {}, d)], { erlaubt: { rueckfall: am(1) } }, d).art, 'runter');
  assert.equal(st([...alle, runde(3, {}, d)], { erlaubt: { rueckfall: am(1) }, st: { bruecke: { t: am(0) } } }, d).art, '');
  assert.deepEqual(st([pain(0), runde(40)], {}, { halt: 10, mal: 10 }).neu, { halt: 6, mal: 8 });
  assert.equal(st([pain(0), runde(40)]).art, '', 'weniger als der Start geht nicht');
});
test('Leiter: erst Wiederholungen, dann länger, dann Schluss', () => {
  const z = S.ZIEL.bruecke, weg = []; let d = { halt: 6, mal: 8 };
  while (d) { weg.push(d.halt + 'x' + d.mal); d = S.hoch(d, z); }
  assert.deepEqual(weg, ['6x8', '6x10', '8x8', '8x10', '10x8', '10x10']);
  let p = { halt: 15, mal: 3 }, n = 0; while (S.hoch(p, S.ZIEL.plank)) { p = S.hoch(p, S.ZIEL.plank); n++; }
  assert.deepEqual([p.halt, n], [40, 5]);
  for (const k in S.ZIEL) for (let a = { halt: S.ZIEL[k].halt?.[0], mal: S.ZIEL[k].mal[0] }, b; (b = S.hoch(a, S.ZIEL[k])); a = b) assert.deepEqual(S.runter(b, S.ZIEL[k]), a, k);
});
test('Gewicht: kleiner Sprung, bei leichten Gewichten erst mehr Wiederholungen', () => {
  const z = { mal: [8, 12], kg: 2.5 };
  assert.deepEqual(S.hoch({ kg: 40, mal: 12, saetze: 3 }, z), { kg: 42.5, mal: 8, saetze: 3 });
  assert.deepEqual(S.hoch({ kg: 10, mal: 12 }, z), { kg: 10, mal: 13 });
  assert.deepEqual(S.hoch({ kg: 10, mal: 15 }, z), { kg: 12.5, mal: 8 });
  assert.equal(S.hoch({ mal: 8 }, z), null);
  assert.deepEqual(S.anfang({ kg: 40, mal: 12 }, z), { kg: 20, mal: 8 });
  assert.equal(S.text({ kg: 42.5, saetze: 3, mal: 8 }), '42,5 kg, 3 Sätze, 8 Mal');
  const d = { kg: 40, mal: 12 }, r = last => [...alle, ...[1, 3, 5].map(v => runde(v, { after: { lv: 'leicht', dir: 'gleich', last, t: am(v, 17) } }, d))];
  assert.equal(st(r('leicht'), { z }, d).art, 'hoch');
  assert.equal(st(r('passt'), { z }, d).art, '', 'Gewicht nur, wenn noch Luft war');
  assert.equal(st(r('leicht'), { z, erlaubt: { gewicht: false } }, d).art, 'sperre');
});
test('Starke Nacht, Zug in den Oberschenkel oder offene Einheit: keine Steigerung', () => {
  assert.notEqual(st([...gute, { kind: 'night', t: am(2, 7), level: 'stark', pos: [] }]).art, 'hoch');
  assert.notEqual(st([...gute, pain(0, 'leicht', 'ober', 12)]).art, 'hoch');
  assert.notEqual(st([...alle, runde(1, { offen: true, after: undefined }), runde(3), runde(5)]).art, 'hoch');
});
test('„Weiß nicht“ ist kein guter Tag und hebt nichts auf, „Schlechter“ sperrt', () => {
  const n = (dir, x) => ({ after: { lv: 'leicht', dir, last: 'passt', t: am(1, 17) }, ...x });
  const w = st([...alle, runde(1, n('weissnicht')), runde(3), runde(5)]);
  assert.equal(w.gut, 2); assert.notEqual(w.art, 'hoch');
  assert.equal(st([...alle, runde(1, n('besser')), runde(3), runde(5)]).art, 'hoch');
  assert.equal(st([...alle, runde(1, n('schlechter')), runde(3), runde(5)]).art, 'sperre');
  assert.equal(st([...alle, runde(1, n('raus', { later: { lv: 'leicht', dir: 'weissnicht', t: am(1, 18) } })), runde(3), runde(5)]).art, 'sperre');
  assert.equal(st([...gute, pain(0, 'mittel', 'po', 12), runde(0, { after: { lv: 'leicht', dir: 'weissnicht', t: am(0, 17) } })]).art, 'sperre', 'mittel bleibt die letzte sichere Angabe');
});
test('Ein stärkerer eigener Eintrag kurz nach der Einheit zählt wie die Antwort darauf', () => {
  const spaet = (level, m) => ({ kind: 'pain', t: new Date(Date.parse(am(1, 17)) + m * 6e4).toISOString(), level, reach: 'po' });
  assert.equal(st(gute).art, 'hoch'); assert.equal(st([...gute, spaet('leicht', 30)]).art, 'hoch');
  assert.equal(st([...gute, spaet('mittel', 30)]).gut, 0);
});
