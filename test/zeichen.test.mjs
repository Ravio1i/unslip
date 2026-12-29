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

// Issue 34: Der Player hatte keine Tasten
test('Player: Leertaste hält an, Pfeile wechseln die Übung, Escape fragt nach dem Beenden', async () => {
  await import('../public/heute.js');
  const t = (key, o = {}, e = {}) => globalThis.Heute.taste({ key, ...e }, { frage: false, aufKnopf: false, ...o });
  assert.deepEqual([' ', 'ArrowRight', 'ArrowLeft', 'Escape'].map(k => t(k)), ['pp', 'pw', 'pv', 'px']);
  for (const k of ['Enter', 'a', 'ArrowUp', 'ArrowDown', 'Tab']) assert.equal(t(k), null, k);
  // Die Leertaste auf einem Knopf drückt diesen Knopf, nicht noch einmal Pause
  assert.equal(t(' ', { aufKnopf: true }), null);
  assert.equal(t('ArrowRight', { aufKnopf: true }), 'pw');
  // Ist die Frage offen, steht alles still: Nur Escape gilt, und es macht weiter
  assert.equal(t('Escape', { frage: true }), 'weiter');
  for (const k of [' ', 'ArrowRight', 'ArrowLeft']) assert.equal(t(k, { frage: true }), null, k);
  // Gehaltene Tasten und Kürzel des Browsers zählen nicht
  for (const m of ['repeat', 'altKey', 'ctrlKey', 'metaKey', 'shiftKey']) assert.equal(t('ArrowLeft', {}, { [m]: true }), null, m);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if\(\$\('pl'\)\.hidden\|\|e\.defaultPrevented\)return;const k=Heute\.taste\(e,/);
  assert.match(app, /if\(!b\|\|b\.disabled\|\|b\.hidden\)return;e\.preventDefault\(\);b\.click\(\)/);
});

test('Profil aus jedem Bereich, Zurück führt dorthin, die Version steht im Profil (Issue 34)', async () => {
  const { readFileSync } = await import('node:fs');
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const H = globalThis.Heute;
  // Der Knopf steht im Kopf von Heute, Einheiten, Verlauf und Wissen
  assert.match(app, /data-bau="" aria-label="Eigene Einheit erstellen">[^\n]*<\/button>\$\{profil\(\)\}<\/span><\/div>/);
  assert.match(app, /<div class="oben"><h1>Verlauf<\/h1>\$\{profil\(\)\}<\/div>/);
  assert.match(app, /<div class="oben"><h1>Gut zu wissen<\/h1>\$\{profil\(\)\}<\/div>/);
  assert.match(app, /if\(D\.go=='mehr'&&!PROF\.includes\(cur\)\)S\.pvon=cur;/);
  for (const b of ['heute', 'uebungen', 'verlauf', 'wissen']) assert.equal(H.profilZurueck(b), b);
  for (const b of [undefined, '', 'konto', 'constructor', 'mehr']) assert.equal(H.profilZurueck(b), 'heute');
  // Auf Heute führt ein leiser Link zu „Gerade schlimm“
  assert.match(app, /deinTag\(\)\+'<button class="ruhig" data-go="akut">Gerade schlimm\?<\/button>'/);
  // Version: die erste gelesene ist der Stand, eine spätere andere ist neu, Unsinn zählt nicht
  assert.deepEqual(H.versStand('', '0.7.0'), { vers: '0.7.0', neu: '' });
  assert.deepEqual(H.versStand('0.7.0', '0.7.0'), { vers: '0.7.0', neu: '' });
  assert.deepEqual(H.versStand('0.7.0', '0.8.0'), { vers: '0.7.0', neu: '0.8.0' });
  for (const x of [null, undefined, 7, '', '<b>x</b>', 'a'.repeat(41)]) assert.deepEqual(H.versStand('0.7.0', x), { vers: '0.7.0', neu: '' });
  assert.deepEqual(H.versStand('', null), { vers: '', neu: '' });
  assert.match(app, /else if\('neuladen'in D\)location\.reload\(\);/);
});
