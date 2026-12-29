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
