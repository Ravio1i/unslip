// Issue 33: Stärke nie nur als Farbe, sichtbarer Fokus, lesbare gesperrte Knöpfe, Rückmeldung beim Drücken, Schrift in rem, Seitentitel
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
await import('../public/heute.js');
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const hell = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const kontrast = (a, b) => { const [x, y] = [hell(a), hell(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const paar = n => html.match(new RegExp(`--${n}:light-dark\\((#[0-9a-f]{6}),(#[0-9a-f]{6})\\)`)).slice(1);

test('Der Fenstertitel nennt die Seite', () => {
  assert.equal(Heute.titel('Verlauf'), 'Verlauf · Unslip');
  assert.equal(Heute.titel('  Wie ist\n es jetzt? '), 'Wie ist es jetzt? · Unslip');
  assert.equal(Heute.titel(''), 'Unslip');
  assert.equal(Heute.titel(undefined), 'Unslip');
  assert.equal(Heute.titel('Unslip'), 'Unslip');
  assert.match(app, /document\.title=Heute\.titel\(\$\('app'\)\.querySelector\('h1'\)\?\.textContent\)/);
});

test('Jede Stärke hat neben der Farbe eine eigene Füllhöhe, im Kalender einen Strich, in der Tageszeit eine Höhe', () => {
  const hoehe = k => +html.match(new RegExp(`i\\[data-lv=${k}\\]\\{[^}]*--h:(\\d+)%`))[1];
  assert.ok(hoehe('leicht') < hoehe('mittel') && hoehe('mittel') < hoehe('stark'));
  assert.match(html, /i\[data-lv=keine\]\{background:radial-gradient/);
  const strich = k => +html.match(new RegExp(`\\.kal button\\[data-lv=${k}\\]\\{[^}]*--h:(\\d+)%`))[1];
  assert.ok(strich('leicht') < strich('mittel') && strich('mittel') < strich('stark'));
  assert.match(app, /HO=\[8,20,32,44\]/);
  // Kein Zeichen für eine Stärke bekommt seine Farbe mehr direkt, alle laufen über lz()
  assert.match(app, /const lz=k=>LV\[k\]\?`data-lv="\$\{k\}"`/);
  assert.ok(app.match(/\$\{lz\(/g).length >= 10);
  assert.doesNotMatch(app, /style="background:var\(--\$\{(lvl\(l\)|t\.lv|x|l)\}/);
  assert.match(app, /Farbe und Strich oben: stärkster Schmerz/);
});

test('Der Fokusring hat überall mindestens 3:1', () => {
  assert.doesNotMatch(html, /outline:3px solid var\(--or\)/);
  assert.match(html, /--fok:var\(--act\)/);
  assert.match(html, /--bg:light-dark\(#fff,#0c1530\)/);
  const [aH, aD] = paar('act'), [bH, bD] = ['#ffffff', '#0c1530'];
  assert.ok(kontrast(aH, bH) >= 3 && kontrast(aD, bD) >= 3);
  assert.match(html, /#pl,\.pk,\.hero\{--fok:#fff\}/);
  for (const f of ['#132b66', '#8f3a7e', '#5b46c6', '#1d5fc4', '#0b7480']) assert.ok(kontrast('#ffffff', f) >= 3, f);
});

test('Gesperrte Knöpfe bleiben lesbar statt durchsichtig', () => {
  assert.doesNotMatch(html, /button:disabled\{opacity:\.4\}/);
  const [mH, mD] = paar('mute'), [cH, cD] = paar('ctl');
  assert.ok(kontrast(mH, cH) >= 4.5 && kontrast(mD, cD) >= 4.5);
});

test('Drücken und Seitenwechsel geben Rückmeldung, aber nur ohne „weniger Bewegung“', () => {
  const m = html.match(/@media\(prefers-reduced-motion:no-preference\)\{(.*)\}\n/)[1];
  assert.match(m, /button:active\{transform:scale/);
  assert.match(m, /#app\.neu\{animation:ein/);
  assert.match(m, /\.msg:not\(:empty\)\{animation:ein/);
  assert.match(app, /if\(!vorGezeigt\)\{const a=\$\('app'\);a\.classList\.remove\('neu'\)/);
});

test('Die vier Schriftgrößen stehen in rem, Zahlen sind gleich breit', () => {
  assert.match(html, /--f1:1\.75rem;--f2:1\.25rem;--f3:1rem;--f4:\.875rem/);
  assert.match(html, /body\{[^}]*font-variant-numeric:tabular-nums/);
});

test('Aus der Adresse wird nur eine eigene Seite aufgerufen, nie eine geerbte Methode', () => {
  assert.match(app, /const kennt=n=>Object\.hasOwn\(V,n\);/);
  assert.equal(app.match(/\(kennt\(cur\)\?V\[cur\]:V\.heute\)\(\)/g).length, 2);
  assert.doesNotMatch(app, /V\[cur\]\(\)/);
  assert.doesNotMatch(app, /if\(!?V\[n\]/);
  const kennt = n => Object.hasOwn({ heute() {} }, n);
  assert.equal(kennt('heute'), true);
  for (const n of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) assert.equal(kennt(n), false, n);
});
