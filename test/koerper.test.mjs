import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/koerper.js';
const { teil, weit, orte, staerkste, beideBeine, name, lies, frei, haeufig, uebersicht, feiner, MAX, PINSEL } = globalThis.Koerper;
const st = (lv, ...p) => ({ lv, r: PINSEL, p: p.flat() });
// Stellen auf der Haut, in mm: rechts ist negativ, hinten ist negativ
const KREUZ = [-40, 1080, -90], PO = [-90, 900, -120], HUEFTE = [-175, 940, 0], LEISTE = [-80, 880, 90], OBER = [-130, 700, -70], WADE = [-170, 350, -50], FUSS = [-200, 40, 100], KNIE = [-150, 520, 90];

test('Körperteile und Seiten stimmen', () => {
  for (const [p, t] of [[KREUZ, 'kreuz'], [PO, 'po'], [HUEFTE, 'huefte'], [LEISTE, 'leiste'], [OBER, 'ohinten'], [KNIE, 'knie'], [WADE, 'wade'], [FUSS, 'fuss'], [[0, 1650, 0], 'kopf'], [[-60, 1300, -100], 'ruecken'], [[-400, 1150, 60], 'arm']]) {
    assert.equal(teil(...p).t, t, p.join()); if (t !== 'kopf') { assert.equal(teil(...p).s, 'rechts'); assert.equal(teil(-p[0], p[1], p[2]).s, 'links'); }
  }
  assert.equal(name(st('mittel', OBER, [-190, 700, 0])), 'Oberschenkel rechts hinten und außen');
});
test('Ausstrahlung folgt der tiefsten Stelle', () => {
  assert.equal(weit([st('leicht', KREUZ)]), 0);
  assert.equal(weit([st('leicht', KREUZ), st('stark', PO)]), 1);
  assert.equal(weit([st('leicht', KREUZ, PO, OBER)]), 2);
  assert.equal(weit([st('leicht', KREUZ, PO, OBER, WADE)]), 3);
  assert.equal(weit([st('leicht', FUSS), st('stark', KREUZ)]), 4);
});
test('Am Bein gibt es keine Lücke, die als Rücken zählt', () => {
  const b = readFileSync(new URL('../public/koerper.bin', import.meta.url)), n = b.readUInt32LE(0);
  let bein = 0;
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [0, 2, 4].map(k => b.readInt16LE(8 + i * 6 + k) / 10); if (y > 800) continue; bein++;
    const w = weit([st('leicht', [x, y, z])]);
    assert.ok(y < 100 ? w === 4 : y <= 475 ? w === 3 : w === 2, `${x},${y},${z}: ${w}`);
  }
  assert.ok(bein > 2000);
});
test('Stärke, Orte, beide Beine', () => {
  assert.equal(staerkste([st('leicht', PO), st('stark', WADE), st('mittel', PO)]), 'stark');
  assert.deepEqual(orte([st('leicht', KREUZ, PO)]), ['ruecken', 'po']);
  assert.equal(beideBeine([st('leicht', OBER, WADE)]), false);
  assert.equal(beideBeine([st('leicht', OBER), st('leicht', [170, 350, -50])]), true);
});
test('Alte und kaputte Einträge stören nicht', () => {
  assert.deepEqual(lies({ kind: 'pain', places: ['po'] }), []); assert.deepEqual(lies(undefined), []);
  assert.deepEqual(lies({ stellen: [null, { lv: '"><b>', p: [1, 2, 3] }, { lv: 'stark', p: [1, 2] }, { lv: 'stark', p: [1, 2, 'x'] }] }), []);
  assert.equal(frei([st('leicht', PO, PO)]), MAX - 2);
});
test('In der Nacht bis zur Wade markiert zählt für die Phase wie beim Schmerz am Tag', async () => {
  await import('../public/phase.js');
  const ms = Date.parse('2026-12-23T12:00:00Z'), meta = { p: 'aufbauen', seit: '2026-12-01T08:00:00Z' }, nacht = x => [{ kind: 'night', t: '2026-12-23T07:00:00Z', level: 'leicht', pos: [], ...x }];
  const mit = globalThis.Phase.stand(nacht({ reach: 'wade' }), meta, ms), tag = globalThis.Phase.stand([{ kind: 'pain', t: '2026-12-23T07:00:00Z', level: 'leicht', reach: 'wade' }], meta, ms), ohne = globalThis.Phase.stand(nacht({}), meta, ms);
  assert.equal(mit.heute, tag.heute); assert.notEqual(mit.heute, ohne.heute);
});

test('Gesamtansicht zählt Tage, Farbe ist die häufigste Stärke', () => {
  const tage = [[st('leicht', PO), st('leicht', PO), st('leicht', PO)], [st('leicht', PO)], [st('leicht', PO), st('stark', KREUZ)], [st('mittel', PO)]];
  assert.deepEqual(uebersicht(tage), [{ name: 'Po rechts', tage: 4, lv: 'leicht' }, { name: 'Unterer Rücken rechts', tage: 1, lv: 'stark' }]);
  const { lv, a } = haeufig(tage, [...PO, ...KREUZ, 90, 900, -120]);
  assert.deepEqual([...lv], [0, 2, 0]);
  assert.equal(a[0], 1); assert.ok(a[1] > .7 && a[1] < .85); assert.equal(a[2], 0);
  assert.equal(haeufig([[st('leicht', PO)]], PO).a[0], 1); // nur ein Tag: volle Farbe
  // Gleich oft: die stärkere zählt. Am selben Tag gilt die stärkste
  assert.equal(uebersicht([[st('leicht', PO)], [st('stark', PO)]])[0].lv, 'stark');
  assert.equal(uebersicht([[st('leicht', PO), st('mittel', PO)]])[0].lv, 'mittel');
  assert.deepEqual(uebersicht([]), []);
});
test('Gesamtansicht färbt nie das andere Bein und füllt Striche ohne Lücke', () => {
  const l = [[st('mittel', [-30, 600, -40], [-30, 520, -40])]], { a } = haeufig(l, [-30, 560, -40, 5, 600, -40, -30, 450, -40]);
  assert.ok(a[0] > 0); assert.equal(a[1], 0); assert.equal(a[2], 0);
});

test('Feineres Netz hat keine langen Kanten und dieselbe Fläche', () => {
  const pos = [0, 0, 0, 100, 0, 0, 0, 60, 0, 100, 60, 0], nor = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], f = feiner(pos, nor, [0, 1, 2, 1, 3, 2], 11);
  let flaeche = 0; const p = i => f.pos.slice(i * 3, i * 3 + 3);
  for (let t = 0; t < f.idx.length; t += 3) {
    const [a, b, c] = [p(f.idx[t]), p(f.idx[t + 1]), p(f.idx[t + 2])], g = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    assert.ok(g > 0); flaeche += g; for (const [u, v] of [[a, b], [b, c], [c, a]]) assert.ok(Math.hypot(u[0] - v[0], u[1] - v[1]) <= 11);
  }
  assert.ok(Math.abs(flaeche - 6000) < 1e-6);
});
