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
test('Übersicht: Entfernen und Tauschen gelten auch nach dem Regler, nie doppelt, nie leer', () => {
  const { geaendert, aendere } = Dauer, l = ['gehen', 'katze', 'bug'];
  assert.equal(geaendert(l, null), l);
  const weg = aendere(null, l, 'katze'); assert.deepEqual(geaendert(l, weg), ['gehen', 'bug']); assert.deepEqual(geaendert([...l, 'child'], weg), ['gehen', 'bug', 'child']);
  let u = aendere(null, l, 'katze', 'becken'); u = aendere(u, l, 'becken', 'cobra');
  assert.deepEqual(geaendert(l, u), ['gehen', 'cobra', 'bug'], 'zweimal tauschen bleibt an derselben Stelle'); assert.deepEqual(u.nein, ['katze', 'becken']);
  assert.deepEqual(geaendert(['gehen', 'katze', 'cobra'], u), ['gehen', 'cobra'], 'steht der Ersatz schon in der Liste, kommt er nur einmal');
  assert.deepEqual(geaendert(l, aendere(u, l, 'cobra')), ['gehen', 'bug'], 'auch der Ersatz lässt sich entfernen');
  assert.deepEqual(geaendert(['katze'], weg), ['katze'], 'leer wird die Einheit nie');
  const alle = { weg: ['gehen', 'bug'], statt: {}, nein: [] }; assert.deepEqual(geaendert(['gehen', 'bug'], aendere(alle, ['gehen', 'bug'], 'bug')), ['gehen'], 'auch danach wirkt das Entfernen');
  const l3 = ['bein', 'armheben', 'bauch'], u3 = { weg: ['knieauf', 'armheben', 'bauch'], statt: { bein: 'knieauf' }, nein: [] }; assert.deepEqual(geaendert(l3, u3), l3);
  assert.deepEqual(geaendert(l3, aendere(u3, l3, 'bein', 'rueck')), ['rueck', 'armheben', 'bauch'], 'auch ein früherer Tausch stört dann nicht');
  assert.deepEqual(geaendert(['bein', 'fersen'], aendere({ weg: [], statt: { armheben: 'fersen' }, nein: [] }, ['bein', 'fersen'], 'fersen', 'bug')), ['bein', 'bug'], 'der Ersatz steht inzwischen selbst in der Liste');
});
test('Eigene Reihenfolge: bleibt beim Tauschen, Entfernen und am Regler, nichts geht verloren', () => {
  const { geaendert, aendere, verschiebe } = Dauer, l = ['a', 'b', 'c', 'd'];
  const u = verschiebe(null, l, 'd', 'b', false); assert.deepEqual(geaendert(l, u), ['a', 'd', 'b', 'c']);
  assert.deepEqual(geaendert(l, verschiebe(null, l, 'a', 'c', true)), ['b', 'c', 'a', 'd']);
  assert.deepEqual(geaendert(['a', 'b', 'x', 'c', 'd', 'y'], u), ['a', 'd', 'y', 'b', 'x', 'c'], 'Neues bleibt hinter seinem Vorgänger');
  assert.deepEqual(geaendert(['z', 'b', 'd'], u), ['z', 'd', 'b'], 'kürzer und mit neuem Anfang');
  const t = aendere(u, l, 'd', 'n'); assert.deepEqual(geaendert(l, t), ['a', 'n', 'b', 'c'], 'der Ersatz steht an derselben Stelle');
  assert.deepEqual(geaendert(l, aendere(t, l, 'b')), ['a', 'n', 'c']);
  assert.deepEqual(geaendert(l, verschiebe(aendere(null, l, 'b', 'n'), ['a', 'n', 'c', 'd'], 'n', 'd', true)), ['a', 'c', 'd', 'n'], 'erst tauschen, dann verschieben');
  assert.equal('folge' in aendere(null, l, 'b'), false);
});
test('Lange halten verschiebt: Scrollen und Wischen brechen es ab, es geht auch mit Knöpfen, auf „Heute“ gilt es bis zum nächsten Eintrag', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /else if\(Math\.hypot\(e\.clientX-z\.x,e\.clientY-z\.y\)>=10\)zugAus\(\)/); assert.match(app, /'pointercancel',e=>\{if\(zg&&e\.pointerId==zg\.id\)zugAus\(\)\}/);
  assert.match(app, /'touchmove',e=>\{if\(zg&&zg\.an&&e\.cancelable\)e\.preventDefault\(\)\},\{passive:false\}/); assert.match(app, /data-umhoch="[^>]*aria-label="Nach oben: /); assert.match(app, /data-umrunter="[^>]*aria-label="Nach unten: /);
  // Kommt mittendrin ein Abgleich, wird die Liste nicht unter dem Finger ausgetauscht, sondern nach dem Loslassen oder Abbrechen
  const zug = (ende, an = true) => {
    const knoten = () => ({ style: {}, isConnected: true, classList: { remove() {} }, querySelector: () => ({ dataset: { umweg: 'a' } }) }), l = [knoten(), knoten()], h = {}, tat = [];
    new Function('w', `const{$,S,cur,document,show,umOrdne,clearTimeout,cancelAnimationFrame,performance}=w;let zg=w.zg,zugZeit;${app.match(/function zugAus\(\).*\n/)[0]}${app.match(/document\.addEventListener\('pointerup',e=>\{const z=zg.*\n/)[0]}${app.match(/document\.addEventListener\('pointercancel',e=>\{if\(zg.*\n/)[0]}${app.match(/const live=.*\n/)[0]};w.live=live`)(Object.assign(h, {
      $: () => ({ hidden: true }), S: { q: {} }, cur: 'heute', document: { addEventListener: (n, f) => { h[n] = f; }, activeElement: { matches: () => false } }, show: () => tat.push('neu gezeichnet'), umOrdne: () => tat.push('verschoben'),
      clearTimeout() {}, cancelAnimationFrame() {}, performance: { now: () => 0 }, zg: { id: 1, an, w: l[0], l, i: 0, n: ende === 'verschoben' ? 1 : 0 } }));
    h.live(); const waehrend = tat.length; h[ende === 'abgebrochen' ? 'pointercancel' : 'pointerup']({ pointerId: 1 }); return [waehrend, ...tat];
  };
  assert.deepEqual(zug('gleiche Stelle'), [0, 'neu gezeichnet']); assert.deepEqual(zug('abgebrochen'), [0, 'neu gezeichnet']); assert.deepEqual(zug('verschoben'), [0, 'verschoben'], 'zeichnet selbst neu');
  assert.deepEqual(zug('nur getippt', false), [1, 'neu gezeichnet']);
  const k = l => new Function('w', `const{cur,S,vor,last,Heute,lvl,RE,reach,ortJetzt}=w;${app.match(/const heuteK=.*\n/)[0]};return umK()`)({ cur: 'heute', S: {}, vor: () => ['locker'], last: () => l, Heute: { marke: (e, a, b) => [e.t, a, b].join('|') }, lvl: e => e.level, RE: ['po', 'wade'], reach: e => e.r, ortJetzt: () => '' });
  assert.equal(k({ t: 1, level: 'leicht', r: 0 }), k({ t: 1, level: 'leicht', r: 0 })); assert.notEqual(k({ t: 1, level: 'leicht', r: 0 }), k({ t: 1, level: 'stark', r: 0 })); assert.doesNotThrow(() => k(null));
});
test('Ersatz: gleiche Art, nichts aus der Liste, nichts Abgelehntes, nur aus dem Vorrat', () => {
  const e = (x, ids, o = {}) => Dauer.ersatz({ ids, x, vorrat: pool(2), sek, art, ...o });
  for (const nr of [1, 2, 3, 4]) for (const r of Object.keys(Phase.RUNDE).filter(r => R[r]?.x.length && Phase.RUNDE[r] <= nr)) for (const x of R[r].x) {
    const y = e(x, R[r].x, { vorrat: pool(nr) }); if (!y) continue;
    assert.ok(!R[r].x.includes(y) && Phase.UEBUNG[y] <= nr && [art(x), Dauer.NAH[art(x)]].includes(art(y)), `${r} ${x} ${y}`);
  }
  assert.equal(art(e('bruecke', R.kraft.x)), 'isometrie'); assert.notEqual(e('bruecke', R.kraft.x, { nein: [e('bruecke', R.kraft.x)] }), e('bruecke', R.kraft.x));
  assert.equal(art(e('gehen', ['gehen', 'marschstand'], { vorrat: pool(2).filter(y => !X[y].raus) })), 'mobilitaet', 'keine Ausdauer mehr übrig: verwandte Art');
  assert.equal(e('gehen', ['gehen'], { vorrat: ['tandem'] }), '', 'nichts Verwandtes: ehrlich nichts');
  assert.equal(e('katze', ['katze'], { gern: ['kreis'] }), 'kreis');
  const max = sek('bug') + sek('marschstand'), z = e('marschstand', ['marschstand', 'bug'], { max }); assert.ok(sek(z) + sek('bug') <= max, 'bleibt in der gewählten Zeit');
});
// app.js braucht einen Browser, deshalb laufen hier nur die herausgelösten Teile mit erfundenem Stand
test('Was als Ersatz in Frage kommt: nie vor der Phase, nichts Pausiertes, bei starkem Schmerz nur Passendes', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), quelle = app.match(/function umVorrat\(x\)[\s\S]*?\n const\{gehen,hin\}.*\n/)[0];
  const alle = Object.keys(X), KRAFT = alle.filter(x => art(x) === 'kraft'), SANFT = ['gehen', 'bein', 'atmen'];
  const v = (x, o = {}) => new Function('w', `const{cur,S,Phase,phase,last,nurKat,X,ortPlan,Gym,ALLE,Ort,KRAFT,SANFT,frueh,vorneZu,Erkunden,pausen,ePruef,rows,bad,lvl,heuteK,dVorrat}=w;${quelle};return umVorrat`)({
    cur: 'zeit', S: { zt: { p: 'stabil' }, r: '' }, Phase, phase: () => ({ heute: 'erholen' }), last: () => null, nurKat: () => [], X, ortPlan: () => ({ jetzt: ['gehen'], auch: ['rueck'] }), Gym: { UEBUNGEN: {} }, ALLE: alle, Ort, KRAFT, SANFT,
    frueh: () => false, vorneZu: () => false, Erkunden: { GRUPPE: { vorne: ['hinge'] } }, pausen: () => ({ vier: {} }), ePruef: l => ({ gehen: l.filter(y => !KRAFT.includes(y)), hin: Object.fromEntries(l.filter(y => KRAFT.includes(y)).map(y => [y, y === 'donkey' ? 'anders' : 'Bein'])) }), rows: [], bad: () => false, lvl: l => l.level, heuteK: () => 'locker', dVorrat: () => ['vier', 'pogo', 'gehen', 'katze', 'plank'], ...o })(x);
  const [gut, sonst] = v('stufe'); assert.ok(gut.length && sonst.length && sonst.every(y => KRAFT.includes(y) && y !== 'donkey'), 'nur mit demselben Hinweis');
  for (const y of [...gut, ...sonst]) assert.ok(Phase.UEBUNG[y] <= 2 && y !== 'vier' && art(y) !== 'plyometrie', y);
  assert.deepEqual(v('katze')[1], [], 'was passt, wird nie durch etwas weniger Passendes ersetzt');
  assert.deepEqual(v('stufe', { last: () => ({ level: 'stark' }) })[1], []); assert.deepEqual(v('stufe', { rows: [1], bad: () => true })[1], []);
  assert.ok(v('gehen', { cur: 'auswahl', S: { r: 'ruhig' } }).flat().every(y => SANFT.includes(y)));
  assert.deepEqual(v('gehen', { cur: 'uebungen', S: {} }), [['gehen', 'rueck'], []]);
  assert.deepEqual(v('katze', { cur: 'heute', S: {} }), [['gehen', 'katze'], []], '„Heute“: nichts Pausiertes, keine Sprünge, keine spätere Phase'); assert.deepEqual(v('katze', { cur: 'heute', S: {}, heuteK: () => 'ruhig' }), [['gehen'], []]);
});
test('Wischen: senkrecht scrollt der Browser, der Rand bleibt der Zurück-Geste, ein Knopf macht dasselbe', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /\.wzv\{[^}]*touch-action:pan-y pinch-zoom/); assert.match(html, /\.wzk\{[^}]*visibility:hidden\}/);
  assert.ok(app.includes('e.clientX<RAND||e.clientX>innerWidth-RAND')); assert.match(app, /data-wzm aria-expanded="false" aria-label="\$\{X\[x\]\.n\}: entfernen, tauschen oder verschieben"/);
  // Ein zweiter Finger darf eine laufende Geste nicht verlieren
  assert.ok(app.includes("'pointerdown',e=>{if(!e.isPrimary)return;wg=null;")); assert.equal(app.split('if(!g||e.pointerId!=g.id)return;').length, 4);
  assert.ok(app.includes("'pointerup',e=>{const g=wg;if(!g||e.pointerId!=g.id)return;wg=null;")); assert.ok(app.includes("'pointercancel',e=>{const g=wg;if(!g||e.pointerId!=g.id)return;wg=null;"));
  assert.ok(app.includes("D.go=='abend'){S.um=null;")); assert.ok(app.includes("cur='heute';if(cur=='heute'?!umJetzt():!UMDA.includes(cur))S.um=null;const vorGezeigt"));
  // Die Änderung gilt nur für dieses Mal: Der Start und ein neues Öffnen vergessen sie, gespeichert wird sie nie
  assert.match(app, /function play\(r,ids,ab\)\{if\(!ids\.length\)return;S\.um=null;/); assert.doesNotMatch(app.match(/function umTu[\s\S]*?\n(?=\/\/)/)[0], /db\.|put\(/);
});
test('Nach einer Änderung stimmen „Gemischt“ und der Hinweis zur Zeit', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), quelle = app.match(/const umIds=.*\n/)[0];
  const d = (b, u, m = 10) => new Function('Dauer', 'umJetzt', 'rdi', 'dMin', 'R', quelle.replace(/umJetzt=\(\)=>[^,]*,/, '') + 'return dUm')(Dauer, () => u, l => l.length * 60, () => m, { kurz: { x: ['a', 'b', 'x'] } })(b);
  const b = { ids: ['a', 'b', 'c'], dazu: ['b', 'c'], sek: 180, gemischt: true }, u = o => ({ weg: [], statt: {}, nein: [], ...o });
  assert.equal(d(b, null), b); const um = d({ ...b, knapp: true }, u({ folge: ['c', 'a', 'b'] })); assert.deepEqual([um.ids, um.gemischt, um.knapp, um.sek], [['c', 'a', 'b'], true, true, 180], 'nur umsortiert: sonst bleibt alles');
  assert.equal(d({ ...b, rein: true }, u({ weg: ['a'] })).gemischt, false, '„Ruhig“ und Abend heißen nie „Gemischt“'); assert.equal(d(b, u({ weg: ['c'] })).gemischt, false); assert.equal(d(b, u({ weg: ['a'] })).gemischt, true);
  assert.equal(d({ ...b, dazu: ['c'], gemischt: false }, u({ statt: { b: 'x' } })).gemischt, true, 'ein Ersatz zählt als dazugekommen');
  assert.equal(d({ ...b, r: 'kurz', dazu: ['c'], gemischt: false }, u({ statt: { b: 'x' } })).gemischt, false, 'gehört er selbst zur Einheit, zählt er nicht als dazugekommen');
  assert.equal(d(b, u({ weg: ['c'] })).ueber, false); assert.equal(d(b, u({ weg: ['c'] }), 1).ueber, true);
});
