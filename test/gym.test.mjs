import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

test('Gewicht in der laufenden Einheit: die Zeile steht, solange kein Satz läuft', () => {
  const { kgZeile, zeigtGewicht, kgLies, dauerText } = globalThis.Gym, e = { ...UEBUNGEN.tragen, last: true, kg: 12.5 };
  assert.equal(zeigtGewicht(e, { lauf: 0, bis: 0 }), true, 'vor dem Satz');
  assert.equal(zeigtGewicht(e, { lauf: 0, bis: 123 }), true, 'in der Pause');
  assert.equal(zeigtGewicht(e, { lauf: 123 }), false, 'nicht, während der Satz läuft');
  assert.equal(zeigtGewicht({ ...UEBUNGEN.waden }, { lauf: 0 }), false, 'nicht ohne Gewicht');
  // Zu: die Zahl ist ein Knopf, der das Feld öffnet. Auf: ein Feld für Kommazahlen mit dem letzten Wert
  const zu = kgZeile(e, false), auf = kgZeile(e, true);
  assert.match(zu, /<button class="kgzahl" data-gkg [^>]*>12,5 kg<\/button>/); assert.ok(!zu.includes('<input'));
  assert.match(auf, /<input id="gkg"[^>]*inputmode="decimal"[^>]*value="12,5">/);
  for (const z of [zu, auf]) { assert.match(z, /Gewicht pro Hantel/); assert.match(z, /data-gst="kg,-2"/); assert.match(z, /data-gst="kg,2"/); }
  assert.match(kgZeile({ g: [], last: true }, true), /value="0"/);
  // Das Feld: Komma oder Punkt, Unlesbares ändert nichts
  assert.equal(kgLies('12,5'), 12.5); assert.equal(kgLies(' 40 '), 40); assert.equal(kgLies('7.25'), 7.25); assert.equal(kgLies('999'), 300); assert.equal(kgLies('0'), 0);
  for (const x of ['', 'abc', '-5', '12,555', '1e3', '12 kg']) assert.equal(kgLies(x), null, x);
  // Ab 60 Sekunden steht die Dauer in Minuten
  assert.equal(dauerText(600), '10 Min.'); assert.equal(dauerText(60), '1 Min.'); assert.equal(dauerText(90), '1,5 Min.'); assert.equal(dauerText(45), '45 s');
});

test('Die App zeigt die Zeile in der laufenden Einheit und übernimmt das Feld', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), lauf = app.slice(app.indexOf('gymrun(){'), app.indexOf('function gWeiter'));
  assert.match(lauf, /\$\{Gym\.zeigtGewicht\(e,g\)\?Gym\.kgZeile\(e,S\.gkg==id\):''\}/);
  assert.match(app, /'gkg'in D\)\{S\.gkg=S\.ex;/);
  assert.match(app, /const v=Gym\.kgLies\(f\.value\),alt=X\[id\]\.kg\|\|0;if\(v==null\)say\([^)]*\);else if\(v!=alt\)vonHand\(id,'kg',v,v>alt\)/);
});

test('ein Tipp auf einen Knopf bei offenem Gewichtsfeld geht nicht verloren', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const teil = app.slice(app.indexOf('let kgDruck=false;'), app.indexOf("document.addEventListener('keydown',e=>{if(e.target.id=='gkg'"));
  const hoerer = {}, spaeter = [];
  let gezeichnet = 0, feld = { value: '12,5' };
  const S = { gkg: 'latzug' }, X = { latzug: { kg: 10 } }, gesetzt = [];
  const lauf = new Function('S', 'X', 'Gym', '$', 'say', 'vonHand', 'show', 'scrollTo', 'scrollY', 'document', 'setTimeout', teil);
  lauf(S, X, Gym, () => feld, () => {}, (id, was, v) => { gesetzt.push([id, was, v]); X[id][was] = v; }, () => { gezeichnet++; }, () => {}, 0,
    { addEventListener: (art, f) => { (hoerer[art] ||= []).push(f); } }, (f) => spaeter.push(f));
  const los = (art, e) => hoerer[art].forEach((f) => f(e));
  const knopf = { closest: (s) => (s == 'button' ? {} : null) };
  // Finger auf dem Plus-Knopf: das Feld verliert den Fokus, der Wert gilt, aber gezeichnet wird noch nicht
  los('pointerdown', { target: knopf });
  los('focusout', { target: { id: 'gkg' } });
  assert.deepEqual(gesetzt, [['latzug', 'kg', 12.5]]);
  assert.equal(S.gkg, null);
  assert.equal(gezeichnet, 0);
  // Finger hoch: erst nach dem Klick wird neu gezeichnet
  los('pointerup', {});
  assert.equal(gezeichnet, 0);
  spaeter.forEach((f) => f());
  assert.equal(gezeichnet, 1);
  // Ohne Knopf (Tipp daneben, Enter) wird sofort gezeichnet
  S.gkg = 'latzug'; feld = { value: '15' };
  los('focusout', { target: { id: 'gkg' } });
  assert.equal(gezeichnet, 2);
  assert.equal(X.latzug.kg, 15);
});
