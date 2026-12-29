import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const seite = n => { const a = js.indexOf(`\n${n}(){`); assert.ok(a > 0, n); return js.slice(a, js.indexOf('},\n', a)); };

// "Heute" wählt schon Einheit und Dauer. Der Bereich Einheiten fängt deshalb mit einem Start an, nicht mit einer langen Liste
test('Einheiten zeigt oben den Regler mit Starten und darunter drei Wege', () => {
  const s = seite('uebungen');
  assert.match(s, /\$\{dRegler\(\)\}/);
  assert.match(s, /data-zlos/);
  assert.ok(s.indexOf('dRegler()') < s.indexOf('data-zlos') && s.indexOf('data-zlos') < s.indexOf('<h2>Mehr</h2>'));
  for (const weg of ['data-go="alle"', 'data-go="gym"', 'data-go="erkunden"']) assert.ok(s.includes(weg), weg);
  assert.doesNotMatch(s, /phListe\(\)/);
});

test('Die Liste aller Einheiten bleibt, eine Seite tiefer', () => {
  const s = seite('alle');
  assert.match(s, /phListe\(\)/);
  assert.match(s, /data-zeit/);
  assert.match(s, /data-r="gut"/);
  assert.match(s, /data-go="uebungen">Zurück/);
});

test('Von dort führt Zurück wieder zur Liste, und der Bereich bleibt in der Leiste markiert', () => {
  // Von einer Einheit zur nächsten (Vorschlag "Ruhig") bleibt das Ziel von "Zurück", wie es war
  assert.match(js, /S\.av=cur=='auswahl'\?S\.av\|\|'uebungen':cur=='alle'\?'alle':'uebungen'/);
  assert.match(js, /data-go="\$\{z\.r\?'auswahl':'alle'\}">Zurück/);
  assert.match(js, /const m=\{alle:'uebungen',zeit:'uebungen'/);
});

// Der Start auf "Einheiten" hat seine eigene Wahl: Was unter "Dauer wählen" oder "Nach Zeit" gewählt wurde, bleibt
test('Die Seite überschreibt die Wahl von "Nach Zeit" nicht und startet trotzdem die Phase von heute', () => {
  assert.doesNotMatch(seite('uebungen'), /S\.zt=/);
  assert.match(seite('uebungen'), /dFrei\(\{p:phase\(\)\.p\}\)/);
  // Der Knopf sagt selbst, dass er die Einheit dieser Seite startet: Die Seite erscheint auch als Ersatz unter anderer Adresse
  assert.match(seite('uebungen'), /data-zlos="hier"/);
  assert.match(js, /'zlos'in D\)\{const b=D\.zlos\?dFrei\(\{p:phase\(\)\.p\}\):dUm\(dFrei\(\)\)/);
});

test('Jede Zeile unter "Mehr" ist ein Weg, auch "Mein Katalog", und die offene Liste bleibt beim Ziehen offen', () => {
  const mehr = seite('uebungen').split('<h2>Mehr</h2>')[1];
  assert.doesNotMatch(mehr, /[^Z]zeile\(/);
  assert.equal(mehr.match(/wegZ\(/g).length, 4);
  assert.match(js, /auf=o\.querySelector\('details\[open\]'\)/);
});

test('"Alle Einheiten" behält geänderte Einheiten wie die Seite Einheiten (Zurück und Vor im Browser)', () => {
  const m = /const UMDA=\[([^\]]*)\]/.exec(js);
  assert.ok(m);
  assert.ok(m[1].includes("'uebungen'"));
  assert.ok(m[1].includes("'alle'"));
});

// Der echte Code aus app.js mit einem Speicher im Test
const klappen = (lager, voll) => {
  const a = js.indexOf("const ZUK="), quelle = js.slice(a, js.indexOf('\n//', a));
  const localStorage = { getItem: k => lager.get(k) ?? null, setItem: (k, v) => { if (voll) throw new Error('voll'); lager.set(k, v); }, removeItem: k => lager.delete(k) };
  return new Function('localStorage', 'sym', quelle + ';return{abschnitt,zuMerk}')(localStorage, () => '<svg></svg>');
};
const offen = html => /^<details[^>]* open>/.test(html);

test('Abschnitte sind zuerst offen, lassen sich einklappen und bleiben es nach dem Neuladen', () => {
  const lager = new Map(), k = klappen(lager);
  assert.ok(offen(k.abschnitt('erholen', 'Erholen', '<p>Liste</p>')));
  assert.match(k.abschnitt('erholen', 'Erholen', ''), /<summary><h2>Erholen<\/h2>/);
  k.zuMerk('erholen', false); k.zuMerk('erholen', false);
  const neu = klappen(lager);
  assert.ok(!offen(neu.abschnitt('erholen', 'Erholen', '')));
  assert.ok(offen(neu.abschnitt('beruhigen', 'Beruhigen', '')), 'andere Abschnitte bleiben offen');
  neu.zuMerk('erholen', true);
  assert.ok(offen(neu.abschnitt('erholen', 'Erholen', '')));
  assert.equal(lager.size, 0);
});

test('Ein kaputter oder voller Speicher lässt die Abschnitte offen und stört nicht', () => {
  for (const kaputt of ['{', 'null', '"erholen"', '{"a":1}']) assert.ok(offen(klappen(new Map([['unslip-zu', kaputt]])).abschnitt('erholen', 'Erholen', '')), kaputt);
  assert.doesNotThrow(() => klappen(new Map(), true).zuMerk('erholen', false));
});

test('Die Liste nutzt die Abschnitte, „Nach Zeit“ und „Außerdem“ bleiben immer sichtbar', () => {
  assert.match(js, /map\(i=>abschnitt\(Phase\.IDS\[i-1\],name\(i\),je\(i\)\)\)/);
  assert.match(js, /addEventListener\('toggle',e=>\{[^\n]*zuMerk\(k,e\.target\.open\)\},true\)/);
  assert.doesNotMatch(seite('alle'), /abschnitt\(/);
});
