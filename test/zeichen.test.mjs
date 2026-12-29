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

// Issue 34: Die Adresse nannte nur die Seite. Neuladen auf #uebung zeigte eine andere Übung, und „Zurück“ baute einen Kreis im Verlauf
test('Adressen nennen Übung und Einheit, Zurück geht im Verlauf zurück', () => {
  const H = globalThis.Heute;
  assert.deepEqual(H.ort('#uebung/cobra'), { n: 'uebung', id: 'cobra' });
  assert.deepEqual(H.ort('#einheit/e-my8b7uv1sfop'), { n: 'einheit', id: 'e-my8b7uv1sfop' });
  assert.deepEqual(H.ort('#heute'), { n: 'heute', id: '' });
  assert.deepEqual(H.ort('verlauf'), { n: 'verlauf', id: '' });
  for (const h of ['', '#', '#uebung/', '#uebung/a/b', '#uebung/a b', '#uebung/<img>', '#Uebung/x', '#uebung/' + 'a'.repeat(41), null, undefined, 7]) assert.deepEqual(H.ort(h), { n: '', id: '' }, String(h));
  assert.equal(H.adresse('uebung', { ex: 'cobra' }), 'uebung/cobra');
  assert.equal(H.adresse('gymex', { ex: 'beinpresse' }), 'gymex/beinpresse');
  assert.equal(H.adresse('auswahl', { r: 'locker', ex: 'cobra' }), 'auswahl/locker');
  assert.equal(H.adresse('einheit', { e: 'e-abc1' }), 'einheit/e-abc1');
  assert.equal(H.adresse('heute', { ex: 'cobra', r: 'locker' }), 'heute', 'andere Seiten tragen nichts');
  assert.equal(H.adresse('auswahl', { r: '' }), 'auswahl'); assert.equal(H.adresse('uebung', { ex: 'a b' }), 'uebung'); assert.equal(H.adresse('uebung', null), 'uebung');
  assert.equal(H.adresse('constructor', { ex: 'cobra' }), 'constructor', 'kein geerbter Name zählt als Seite mit Teil');
  for (const [n, z] of [['uebung', { ex: 'cobra' }], ['auswahl', { r: 'kraft' }], ['einheit', { e: 'e-1' }]]) { const o = H.ort('#' + H.adresse(n, z)); assert.equal(o.n, n); assert.equal(o.id, z[H.ORT_TEIL[n]]); }
  // Der Weg: vorwärts hängt an, Zurück nimmt weg, Ersetzen tauscht den letzten Schritt, dieselbe Adresse zählt nicht doppelt
  let w = ['heute'];
  w = H.schritt(w, 'uebungen'); w = H.schritt(w, 'auswahl/locker'); w = H.schritt(w, 'uebung/bein');
  assert.deepEqual(w, ['heute', 'uebungen', 'auswahl/locker', 'uebung/bein']);
  assert.equal(H.gehtZurueck(w, 'auswahl/locker'), true); assert.equal(H.gehtZurueck(w, 'uebungen'), false); assert.equal(H.gehtZurueck(['heute'], 'heute'), false);
  w = H.schritt(w, 'auswahl/locker'); assert.deepEqual(w, ['heute', 'uebungen', 'auswahl/locker']);
  assert.deepEqual(H.schritt(w, 'auswahl/locker'), w);
  assert.deepEqual(H.schritt(w, 'danach', true), ['heute', 'uebungen', 'danach']);
  assert.deepEqual(H.schritt([], 'heute'), ['heute']);
  assert.ok(H.schritt(Array.from({ length: 80 }, (_, i) => 's' + i), 'neu').length <= 31, 'der Weg wächst nicht ohne Ende');
  // In app.js: die Adresse kommt aus Heute.adresse, nur bekannte Übungen und Einheiten werden gewählt, nie geerbte Namen
  assert.ok(app.includes("const a=Heute.adresse(n,S);if(location.hash.slice(1)==a)return;"));
  assert.ok(app.includes("else if(Heute.gehtZurueck(weg,a)){history.back();"));
  assert.ok(app.includes("if(!k||!o.id||S[k]==o.id||!Object.hasOwn(k=='ex'?X:R,o.id))return false;S[k]=o.id;return true"));
  assert.ok(app.includes("weg=Heute.schritt(weg,location.hash.slice(1)||'heute',ersetzt);ersetzt=false;"));
  assert.ok(app.includes("const neu=kennt(n)&&ortSetz(o);if(!kennt(n)||n==cur&&!neu&&$('pl').hidden)return;"));
  // Beim Start: eine unbekannte Kennung bleibt nicht in der Adresse stehen
  assert.ok(app.includes("daten();ortSetz(wo);if(wo.id&&cur==n&&location.hash.slice(1)!=Heute.adresse(n,S))history.replaceState(null,'','#'+Heute.adresse(n,S));"));
});

// Ein doppelt vergebener Name hielt die ganze App an, und kein Test merkte es: app.js muss sich wenigstens lesen lassen
test('app.js lässt sich lesen', () => { assert.doesNotThrow(() => new Function(app)); });

// Issue 34: Am großen Bildschirm war alles eine Handyspalte
test('Ab 900 px zwei Spalten auf Heute und im Verlauf, am Handy bleibt alles, wie es war', () => {
  const H = globalThis.Heute, M = H.SPALTE;
  assert.equal(H.spalten(`<h1>a</h1>${M}<h2>b</h2>`), '<div class="sp"><h1>a</h1></div><div class="sp"><h2>b</h2></div>');
  assert.equal(H.spalten('<h1>a</h1>'), '<h1>a</h1>', 'ohne Marke bleibt die Seite');
  assert.equal(H.spalten(`<h1>a</h1>${M}`), '<h1>a</h1>', 'eine leere Hälfte teilt nicht');
  assert.equal(H.spalten(`${M}<h1>a</h1>`), '<h1>a</h1>');
  assert.equal(H.spalten(`a${M}b${M}c`), 'abc', 'zwei Marken teilen nicht, und keine bleibt stehen');
  // Die Marke steht vor dem letzten Eintrag auf „Heute“ und vor dem Schmerzverlauf, show() teilt jede Seite daran
  assert.ok(app.includes('${Heute.SPALTE}${jetztBox(l,z)}')); assert.ok(app.includes('${Heute.SPALTE}${schmerzVerlauf()}'));
  assert.equal(app.split('Heute.SPALTE').length, 3);
  assert.ok(app.includes("+Heute.spalten((kennt(cur)?V[cur]:V.heute)());fuss();"));
  // Am Handy sind die Hälften unsichtbar, erst ab 900 px stehen sie nebeneinander
  assert.match(html, /\.sp\{display:contents\}@media\(min-width:900px\)\{#app:has\(>\.sp\)\{max-width:1040px;display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\);/);
  // Der Abstand über „Schmerz im Verlauf“ steht im Stylesheet, sonst bliebe er oben in der rechten Spalte stehen
  assert.ok(app.includes('<h2 class="sv">Schmerz im Verlauf</h2>')); assert.ok(html.includes('.sv{margin-top:34px}')); assert.ok(html.includes('#app>.sp+.sp>:first-child{margin-top:0;border-top:0}'));
  assert.match(html, /#app>\.sp\{display:block\}/); assert.match(html, /#app:has\(>\.sp\)>:not\(\.sp\)\{grid-column:1\/-1\}/);
});

// Issue 30: Vor dem ersten Benutzen stand eine Textwand von fast zwei Bildschirmen mit einem Knopf für alles
test('Der Anfang hat zwei Schritte: erst Grenzen und Warnzeichen, dann die Einträge in vier Zeilen', () => {
  const eins = app.slice(app.indexOf('start:()=>S.st2?V.einwilligung():'), app.indexOf('\n', app.indexOf('start:()=>S.st2?'))), zwei = app.slice(app.indexOf('\neinwilligung(){'), app.indexOf('\nprivat:'));
  // Schritt 1: die festen Texte unverändert, kein Wort zum Datenschutz, ein Knopf, der nur weiterführt
  assert.ok(eins.includes('Die Übungen sind ein allgemeiner Vorschlag bei Rückenschmerzen, die ins Bein ziehen. Sie sind nicht auf dich abgestimmt. Hat dir deine Praxis oder Physio etwas anderes gesagt, gilt das.'));
  assert.ok(eins.includes('<h2>Hör auf, wenn</h2><p>der Schmerz weiter ins Bein zieht oder stärker wird.</p>${notBox()}<button class="go" data-weiter2>Verstanden</button>'));
  assert.ok(!eins.includes('PRIV') && !eins.includes('data-los'));
  // Schritt 2: vier kurze Zeilen, der ganze Text bleibt darunter, erst dieser Knopf merkt den Anfang
  assert.ok(zwei.includes('PRIV_KURZ().map') && zwei.includes('<details><summary>Alles genau</summary><p>${PRIV()}</p>') && zwei.includes('<button class="go" data-los>Einverstanden</button>'));
  assert.ok(!zwei.includes('notBox'));
  const kurz = app.match(/const PRIV_KURZ=\(\)=>\[(.*)\];/)[1];
  assert.equal(kurz.split(/['`],[`']/).length, 4);
  for (const w of ['Datenbank in der EU', 'Kopie auf diesem Gerät', 'siehst nur du sie', 'technisch einsehen', 'KI schreibt Empfehlungen nur, wenn du sie', 'Löschen kannst du alles im Profil']) assert.ok(kurz.includes(w), w);
  assert.ok(app.includes("else if('weiter2'in D){if(!fehltJa())return losgeht();S.st2=true;show();scrollTo(0,0);$('app').querySelector('h1')?.focus()}"));
  assert.ok(app.includes("else if('los'in D){if($('ja').reportValidity())await tu(async()=>{await db.einwilligen();losgeht()}"));
  assert.ok(app.includes("function losgeht(){S.st2=false;const neu=neuling();if(neu){put('meta/start',{t:new Date().toISOString()});"));
  assert.equal(app.split("put('meta/start'").length, 2, 'nur der zweite Knopf merkt, dass der Anfang gelesen ist');
});
