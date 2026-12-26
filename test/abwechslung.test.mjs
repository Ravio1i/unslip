import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import '../public/phase.js';
import '../public/gym.js';
const { UEBUNG, RUNDE, KRAFTRUNDEN, familie, wechsel, stand } = globalThis.Phase;
const lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const { X, TI, R, ART, ARTEN, ARTVON } = vm.runInNewContext(lies('daten.js') + ';({X,TI,R,ART,ARTEN,ARTVON})');
const w = {}; vm.runInNewContext(lies('figur.js'), { window: w, THREE: {} });
const ms = +new Date(2026, 11, 26, 15), H = 36e5, war = (r, std) => ({ kind: 'session', r, t: new Date(ms - std * H).toISOString() });

test('Jede Übung hat Pose, Bild, Tipp und Phase', () => {
  for (const id of Object.keys(X)) assert.ok(w.Figur.has(id) && TI[id]?.length && UEBUNG[id] && existsSync(new URL(`../public/fig/${id}.webp`, import.meta.url)), id);
});
test('Jede Phase hat mehrere Einheiten, jede nur mit Übungen bis zu dieser Phase', () => {
  for (const nr of [1, 2, 3, 4]) assert.ok(Object.keys(R).filter(r => RUNDE[r] === nr).length >= 2, nr);
  for (const [r, e] of Object.entries(R)) if (r !== 'katalog') for (const x of e.x) assert.ok(X[x] && UEBUNG[x] <= RUNDE[r], r + ' ' + x);
});
test('Vorschläge wechseln ab, nie über die eigene Phase hinaus', () => {
  const o = { p: 'erholen', ms, rows: [] };
  assert.equal(wechsel('kraft', o), 'kraft');
  assert.equal(wechsel('kraft', { ...o, rows: [war('kraft', 48)] }), 'stehen');
  assert.equal(wechsel('kraft', { ...o, rows: [war('kraft', 96), war('stehen', 48)] }), 'ruecken');
  assert.equal(wechsel('kraft', { ...o, rows: [war('kraft', 96), war('stehen', 48), war('ruecken', 24)] }), 'kraft');
  for (const [i, p] of ['beruhigen', 'erholen', 'aufbauen', 'stabil'].entries()) for (const k of ['locker', 'beweglich', 'kraft'].slice(0, i ? 3 : 1)) {
    const rows = [], da = new Set(); for (let n = 9; n > 0; n--) { const r = wechsel(k, { ...o, p, rows }); da.add(r); rows.push(war(r, n * 24)); }
    assert.ok(da.size > 1, p + k); for (const r of da) assert.ok(RUNDE[r] <= i + 1 && familie(k).includes(r), p + r);
  }
});
test('Zieht es ins Bein, bleibt es bei der bekannten Einheit, frisch Gemachtes löst keinen Wechsel aus', () => {
  const o = { p: 'aufbauen', ms, rows: [war('locker', 24), war('beweglich', 24)] };
  assert.equal(wechsel('locker', { ...o, zug: 3 }), 'locker'); assert.equal(wechsel('locker', { ...o, zug: 2 }), 'sanft');
  assert.equal(wechsel('beweglich', { ...o, zug: 2 }), 'beweglich');
  assert.equal(wechsel('locker', { ...o, rows: [war('locker', 1)], frisch: 3 * H }), 'locker');
  assert.equal(wechsel('beweglich', { ...o, geht: x => x !== 'dehnen' }), 'mobil');
});
test('Neue Einheiten zählen für den Aufstieg, „Sanft im Liegen“ nicht', () => {
  const offen = r => stand([...Array(12)].flatMap((_, i) => [{ kind: 'pain', t: war('', i * 24).t, level: 'leicht', reach: 'po' }, ...(i < 4 ? [{ ...war(r, i * 24), done: [...R[r].x], after: { lv: 'leicht', dir: 'gleich', t: war('', i * 24).t } }] : [])]), { p: 'erholen', seit: war('', 480).t }, ms).hoch.offen.length;
  for (const r of ['dehnen', 'mobil', ...KRAFTRUNDEN]) assert.equal(offen(r), 0, r);
  assert.equal(offen('sanft'), 1);
});
test('Jede Übung hat genau eine Art, auch im Gym', () => {
  const alle = Object.values(ARTEN).flat(), soll = [...Object.keys(X), ...Object.keys(globalThis.Gym.UEBUNGEN)];
  assert.deepEqual([...alle].sort(), [...soll].sort()); assert.deepEqual(Object.keys(ARTEN), Object.keys(ART));
  for (const id of soll) assert.ok(ART[ARTVON[id]].n && (!X[id] || X[id].art === ARTVON[id]), id);
});
test('Rücken in Bauchlage gibt es leicht und schwerer, beide zählen zur Richtung „hinten“', () => {
  assert.ok(UEBUNG.rueckenw < UEBUNG.rueckenbrust); assert.ok(R.halten.x.includes('rueckenbrust'));
  assert.match(lies('erkunden.js'), /hinten: \[[^\]]*'rueckenw', 'rueckenbrust'/);
});
test('Jede Phase hat eine lange Einheit: mindestens 10 Übungen, etwa 15 bis 30 Minuten, ohne Sprünge', () => {
  const dur = e => (e.zeit || e.halt * e.mal + e.ab * (e.mal - (e.we || e.rk ? 0 : 1))) * (e.s ? 2 : 1) + (e.s ? 10 : 0);
  const lang = Object.keys(R).filter(r => RUNDE[r] && R[r].x.length >= 10);
  for (const nr of [1, 2, 3, 4]) assert.ok(lang.some(r => RUNDE[r] === nr), 'Phase ' + nr);
  for (const r of lang) {
    const min = R[r].x.reduce((a, x) => a + dur(X[x]) + 8, 0) / 60;
    assert.ok(min >= 14 && min <= 30, r + ' ' + min.toFixed(1)); assert.ok(R[r].x.length <= 15 && new Set(R[r].x).size === R[r].x.length, r);
    for (const x of R[r].x) assert.ok(X[x].art !== 'plyometrie' && !X[x].raus, r + ' ' + x);
    assert.match(lies('app.js'), new RegExp(`BILD=\\{[^}]*\\b${r}:'`), r);
  }
});
