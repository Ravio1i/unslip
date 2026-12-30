import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/heute.js';
const { Heute } = globalThis;
const lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const app = lies('app.js'), html = lies('index.html');
const MIN = 6e4, SANFTE = ['gehen', 'bauchlage'], basis = { alter: 40 * MIN, lv: 'leicht', weit: 1, stellen: [], ids: ['gehen', 'bruecke'], sanfte: SANFTE };

test('„Wie um …: Starten“ gibt es nur für einen älteren, vollständigen Eintrag', () => {
  assert.equal(Heute.wieEben(basis), true);
  assert.equal(Heute.wieEben({ ...basis, alter: 14 * MIN }), false, 'ein frischer Eintrag startet ohnehin ohne Frage');
  assert.equal(Heute.wieEben({ ...basis, lv: '' }), false);
  assert.equal(Heute.wieEben({ ...basis, weit: null }), false, 'ohne „wie weit“ fehlt etwas');
  assert.equal(Heute.wieEben({ ...basis, lv: 'keine', weit: null }), true, 'kein Schmerz braucht kein „wie weit“');
});

test('Die Abkürzung überspringt nie eine Prüfung', () => {
  assert.equal(Heute.wieEben({ ...basis, lv: 'stark' }), false, 'stark: die sanfte Prüfung fragt');
  assert.equal(Heute.wieEben({ ...basis, weit: 3 }), false, 'bis zur Wade: die sanfte Prüfung fragt');
  assert.equal(Heute.wieEben({ ...basis, lv: 'stark', ids: ['gehen'] }), true, 'nur Sanftes: dort gibt es nichts zu fragen');
  for (const a of ['taub', 'schwach']) assert.equal(Heute.wieEben({ ...basis, stellen: [{ a, p: [0, 0, 0] }] }), false, a);
  assert.equal(Heute.wieEben({ ...basis, stellen: [{ a: 'kribbeln', p: [0, 0, 0] }] }), true);
});

test('Die sanfte Prüfung ist dieselbe Regel wie vor einer Einheit', () => {
  assert.equal(Heute.sanft('stark', 0, ['bruecke'], SANFTE), true);
  assert.equal(Heute.sanft('mittel', 3, ['bruecke'], SANFTE), true);
  assert.equal(Heute.sanft('mittel', 2, ['bruecke'], SANFTE), false);
  assert.equal(Heute.sanft('keine', 4, ['bruecke'], SANFTE), false);
  assert.equal(Heute.sanft('stark', 4, ['gehen', 'bauchlage'], SANFTE), false);
  assert.match(app, /sanft=ok&&Heute\.sanft\(f\.lv,RE\.indexOf\(fWeit\(f\)\),v\.ids,SANFT\)/);
  assert.match(app, /const FRISCH=Heute\.FRISCH/);
});

test('Der neue Eintrag übernimmt die Werte, aber nicht Notiz, Uhrzeit oder Fremdes', () => {
  const alt = { kind: 'pain', t: 'alt', level: 'leicht', reach: 'po', places: ['po'], stellen: [{ lv: 'leicht', p: [0, 0, 0] }], krib: 'wade', note: 'Test', q: ['x'], after: {} };
  assert.deepEqual(Heute.kopie(alt, 'leicht', 'po', 'neu'), { kind: 'pain', t: 'neu', level: 'leicht', reach: 'po', places: ['po'], stellen: alt.stellen, krib: 'wade' });
  assert.deepEqual(Heute.kopie({ level: 'keine', reach: 'ruecken', places: ['po'] }, 'keine', 'po', 'neu'), { kind: 'pain', t: 'neu', level: 'keine', reach: 'ruecken', places: [] });
});

test('Unter „Speichern“ steht, was fehlt, und es passt zur Sperre des Knopfs', () => {
  assert.deepEqual(Heute.fehlt({}, false), ['Wie stark']);
  assert.deepEqual(Heute.fehlt({ lv: 'leicht' }, true), ['Seit dem letzten Mal', 'Wie anstrengend']);
  assert.deepEqual(Heute.fehlt({ lv: 'keine' }, false), []);
  assert.deepEqual(Heute.fehlt({ lv: 'mittel', dir: 'gleich', last: 'leicht' }, true), []);
  // dieselbe Bedingung wie fertig() in app.js
  const fertig = (f, s) => !!((!s || f.last) && f.lv && (f.lv == 'keine' || f.dir));
  for (const lv of ['', 'keine', 'leicht']) for (const dir of ['', 'gleich']) for (const last of ['', 'leicht']) for (const s of [false, true])
    assert.equal(Heute.fehlt({ lv, dir, last }, s).length == 0, fertig({ lv, dir, last }, s), JSON.stringify({ lv, dir, last, s }));
  assert.match(app, /const fertig=\(f,s\)=>\(!s\|\|f\.last\)&&f\.lv&&\(f\.lv=='keine'\|\|f\.dir\)/);
  assert.match(app, /data-fsave \$\{fertig\(S\.fb,lauf\(\)\)\?'':'disabled'\} aria-describedby="fehlt">Speichern<\/button>\$\{fehltText\(S\.fb,lauf\(\)\)\}/);
});

test('Nach dem Speichern geht es nur dann gleich auf „Heute“, wenn nichts zu lesen wäre', () => {
  const ruhig = { schlecht: false, test: false, unklar: false, leise: false, nerv: false };
  assert.equal(Heute.direkt(ruhig), true);
  for (const k of Object.keys(ruhig)) assert.equal(Heute.direkt({ ...ruhig, [k]: true }), false, k);
  assert.match(app, /if\(Heute\.direkt\(\{schlecht:rows\.some\(bad\)\|\|S\.ruhig,test:g\.r=='test',unklar:S\.unklar,leise:S\.leise,nerv:!!nervBox\(\)\}\)\)\{go\('heute',true\);say\(/);
  assert.match(app, /\}else go\('ende',true\)\}/);
});

test('„Heute“ mit Eintrag: erst der Start, darunter ruhige Zeilen', () => {
  const z = app.split('\n').find(l => l.includes('if(l&&!S.neu){const o=ortJetzt()')) + app.split('\n')[app.split('\n').findIndex(l => l.includes('if(l&&!S.neu){const o=ortJetzt()')) + 1] + app.split('\n')[app.split('\n').findIndex(l => l.includes('if(l&&!S.neu){const o=ortJetzt()')) + 2];
  const i = n => { const k = z.indexOf(n); assert.ok(k >= 0, n); return k; };
  assert.ok(i('data-dt="s"') < i('${jetztBox(l,z)}'), 'der Start steht über dem letzten Eintrag');
  assert.ok(i('${jetztBox(l,z)}') < i('bewegBox()}'));
  // „Anpassen“ gehört zum Vorschlag und steht deshalb direkt unter ihm
  assert.ok(i('data-dt="s"') < i('<details class="ezl"') && i('<details class="ezl"') < i('${Heute.SPALTE}'));
  assert.ok(i('<details class="ezl"') < i('${dRegler()}'), 'Regler, Übungen und „Andere Einheit“ liegen hinter „Anpassen“');
  assert.ok(i('${dRegler()}') < i('b.ids.map(x=>umZeile(x))')); assert.match(z, /\?dUm\(dHeute\(k\)\):null/);
  assert.match(z, /data-go="uebungen">Andere Einheit<\/button><\/details>/);
  assert.match(z, /\$\{wie\?` data-wie="\$\{E\(Heute\.marke\(l,lvl\(l\),RE\[z\?\?0\]\)\)\}"`:''\}>\$\{wie\?`Wie um \$\{hm\(l\.t\)\}: \$\{jetztText\(l,z\)\}\. `:''\}Starten, /);
  assert.match(z, /<button class="w" data-play="\$\{k\}" data-dauer>Es ist jetzt anders<\/button>/);
});

test('Der Tipp auf „Wie um …“ prüft neu, speichert und startet erst dann', () => {
  const h = app.slice(app.indexOf("else if(D.play&&'wie'in D)"), app.indexOf("else if(D.play&&'dauer'in D)nichtUeben()"));
  assert.match(h, /if\(!l\|\|Heute\.marke\(l,lvl\(l\),RE\[reach\(l\)\?\?0\]\)!=D\.wie\|\|nichtUeben\(\)\)\{show\(\);return say\(/, 'ein anderer Eintrag oder eine Warnung: nichts speichern, nichts starten');
  assert.ok(h.indexOf('nichtUeben()') < h.indexOf('await put('));
  assert.match(h, /if\(!Heute\.wieEben\(\{alter:now\(\)-T\(l\),lv:lvl\(l\),weit:l\.erbt\?null:reach\(l\)/, 'gilt die Bedingung nicht mehr, läuft der gewohnte Weg mit Frage');
  assert.match(h, /bb=dUm\(dHeute\(D\.play\)\);/, 'mit den eigenen Änderungen'); assert.ok(app.includes("'dauer'in D)nichtUeben()?show():dStart(D.play,dUm(dHeute(D.play)))"), 'mit Warnung startet nichts'); assert.ok(app.includes('b.ids.length&&!nichtUeben()?dStart(o,b):show()'));
  assert.match(h, /return dStart\(D\.play,bb\)/);
  assert.match(h, /if\(!await put\('log\/'\+nid\(\),Heute\.kopie\(l,lvl\(l\),RE\[reach\(l\)\?\?0\],t\),'Gespeichert\.',1\)\)\{b\.disabled=false;return\}/);
  assert.match(h, /if\(nichtUeben\(\)\)return show\(\);dLos\(D\.play,bb\)\}/, 'auch nach dem Speichern: mit Warnung startet nichts');
});

test('Ohne Eintrag: nur „Wie stark“, der Körper erst danach', () => {
  assert.match(app, /\$\{fragt\(\)\|\|S\.alt\?wieStark\(f,'q',weitFrage\(f,'kweit'\)\):lv\(f\.lv,'q'\)\}/);
  assert.match(app, /Danach schlage ich dir die passende Einheit vor\./);
  assert.match(app, /Lieber selbst eine Einheit wählen<\/span><button class="lnk" data-go="uebungen">Einheiten<\/button>/);
});

test('Nach der Einheit: der Körper liegt hinter „Stelle zeigen“', () => {
  assert.match(app, /\$\{S\.fb\.st\?wieStark\(S\.fb,'fl'\):lv\(S\.fb\.lv,'fl'\)\}/);
  assert.match(app, /\$\{S\.fb\.st\|\|S\.fb\.lv=='keine'\?'':'<button class="zeig" data-kz>Stelle zeigen<\/button>'\}/);
});

test('heute.js wird geladen und liegt im Cache für offline', () => {
  const h = html.indexOf('<script src="heute.js"></script>'), a = html.indexOf('<script src="app.js"');
  assert.ok(h >= 0, 'heute.js fehlt in index.html');
  assert.ok(a >= 0, 'app.js fehlt in index.html');
  assert.ok(h < a);
  assert.match(lies('sw.js'), /'\/heute\.js'/);
});

test('Ein „wie weit“, das nur vom Eintrag davor stammt, reicht nicht für „Wie um …“', () => {
  assert.match(app, /a\.reach\?\{reach:a\.reach,places:\[\]\}:\{erbt:1\}/);
  assert.match(app, /wie=!!b&&Heute\.wieEben\(\{alter:now\(\)-T\(l\),lv:lvl\(l\),weit:l\.erbt\?null:z,/);
  assert.equal(Heute.wieEben({ ...basis, weit: null }), false);
  assert.ok(!('erbt' in Heute.kopie({ level: 'leicht', reach: 'po', erbt: 1 }, 'leicht', 'po', 'neu')));
});

test('Der Fuß mit dem Hinweis verdeckt das Ende der Seite nicht', () => {
  assert.match(html, /#app:has\(\.fuss \.fehlt\)\{padding-bottom:calc\(140px \+ env\(safe-area-inset-bottom,0px\)\)\}/);
  assert.match(app, /\$\('app'\)\.style\.paddingBottom='';if\(an\)/, 'ohne Fuß gilt wieder der übliche Abstand');
  assert.match(app, /if\(f\)\{d\.append\(f\);\$\('app'\)\.style\.paddingBottom=d\.offsetHeight\+24\+'px'\}/, 'der Abstand folgt der wirklichen Höhe des Fußes');
});

test('Der Knopf erkennt seinen Eintrag an Uhrzeit und allem, was kopiert würde, auch nach einer Berichtigung', () => {
  const e = { t: '2026-01-01T08:13:00.000Z', level: 'leicht', reach: 'po', places: ['po'] }, m = Heute.marke(e, 'leicht', 'po');
  assert.equal(m, Heute.marke({ ...e, note: 'Test', id: 'x' }, 'leicht', 'po'), 'was nicht kopiert wird, zählt nicht');
  assert.notEqual(m, Heute.marke({ ...e, t: '2026-01-01T09:00:00.000Z' }, 'leicht', 'po'), 'ein neuerer Eintrag');
  assert.notEqual(m, Heute.marke(e, 'mittel', 'po'), 'berichtigt: andere Stärke, gleiche Uhrzeit');
  assert.notEqual(m, Heute.marke(e, 'leicht', 'ober'), 'berichtigt: anderes „wie weit“, gleiche Uhrzeit');
  assert.notEqual(m, Heute.marke({ ...e, stellen: [{ a: 'kribbeln', p: [0, 0, 0] }], krib: 'wade' }, 'leicht', 'po'), 'berichtigt: Kribbeln kam dazu');
  assert.notEqual(m, Heute.marke({ ...e, places: ['po', 'wade'] }, 'leicht', 'po'), 'berichtigt: andere Stelle');
  assert.ok(m.length < 60);
});

// „Als App installieren“ (Issue 41)
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1', IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', ANDROID = 'Mozilla/5.0 (Linux; Android 15) Chrome/131.0 Mobile';

test('der Weg zum Installieren: Dialog des Browsers, zwei Schritte am iPhone, sonst keiner', () => {
  assert.equal(Heute.einbauWeg(true, ANDROID, 5), 'frage');
  assert.equal(Heute.einbauWeg(false, IPHONE, 5), 'iphone');
  assert.equal(Heute.einbauWeg(false, IPAD, 5), 'iphone', 'ein iPad meldet sich als Mac mit Fingern');
  assert.equal(Heute.einbauWeg(false, IPAD, 0), '', 'ein Mac ohne Finger ist kein iPad');
  assert.equal(Heute.einbauWeg(false, ANDROID, 5), '');
  assert.equal(Heute.einbauWeg(false, undefined, 0), '');
});

test('die Karte zum Installieren kommt erst nach der ersten fertigen Einheit und bleibt zu', () => {
  assert.equal(Heute.einbauZeigen('frage', false, false, 0), false, 'vor dem ersten Erfolg nichts');
  assert.equal(Heute.einbauZeigen('frage', false, false, 1), true);
  assert.equal(Heute.einbauZeigen('iphone', false, false, 3), true);
  assert.equal(Heute.einbauZeigen('frage', false, true, 5), false, 'nach „Jetzt nicht“ bleibt sie zu');
  assert.equal(Heute.einbauZeigen('frage', true, false, 5), false, 'nicht in der installierten App');
  assert.equal(Heute.einbauZeigen('', false, false, 5), false, 'ohne Weg keine Karte');
});

test('die Tür zeigt keinen Hinweis zum Installieren, das Profil erklärt die zwei Schritte am iPhone', () => {
  const box = app.slice(app.indexOf('const instBox='), app.indexOf('zeigInst=()=>'));
  assert.match(box, /da&&cur=='heute'&&Heute\.einbauZeigen\(/, 'die Karte gibt es nur angemeldet auf „Heute“');
  assert.doesNotMatch(box, /:inst&&!alsApp\(\)/, 'kein Knopf mehr ohne Anmeldung oder vor dem ersten Erfolg');
  assert.match(box, /weg=='iphone'\?IPHONE_WEG/);
  assert.match(app, /'instweg'in D\)\{instZu=true;zuMerk\('einbau',false\);zeigInst\(\)\}/, '„Jetzt nicht“ wird gemerkt und die Karte neu gezeichnet');
  assert.match(box, /Heute\.einbauZeigen\(weg,alsApp\(\),instZu\|\|zuLies\(\)\.includes\('einbau'\),Heute\.einbauErfolge\(rows\)\)/, 'die Karte zählt die Erfolge über heute.js');
  assert.match(box, /instZu\|\|zuLies\(\)\.includes\('einbau'\)/, 'die Karte geht auch zu, wenn der Browser nichts speichern lässt');
  const tuer = app.slice(app.indexOf('function tuer('), app.indexOf('async function los('));
  assert.doesNotMatch(tuer, /instBox|data-inst/);
});

test('das Manifest nennt drei Kurzwege zu Seiten, die es gibt', () => {
  const m = JSON.parse(lies('manifest.webmanifest'));
  assert.deepEqual(m.shortcuts.map(s => s.url), ['/#heute', '/#uebungen', '/#akut']);
  for (const s of m.shortcuts) {
    assert.ok(s.name && s.icons.length, s.url);
    assert.match(app, new RegExp('\\n' + s.url.slice(2) + '(\\(\\)\\{|:)'), 'die Seite ' + s.url + ' gibt es');
  }
});

test('eine wegen Schmerz abgebrochene Einheit ist kein erster Erfolg', () => {
  const fertig = { kind: 'session', done: ['gehen'] }, abgebrochen = { kind: 'session', done: ['gehen'], stop: 'gehen' };
  assert.equal(Heute.einbauErfolge([abgebrochen, { kind: 'pain' }]), 0);
  assert.equal(Heute.einbauZeigen('frage', false, false, Heute.einbauErfolge([abgebrochen])), false, 'die Karte bleibt weg');
  assert.equal(Heute.einbauZeigen('frage', false, false, Heute.einbauErfolge([abgebrochen, fertig])), true, 'eine fertige Einheit reicht');
  assert.equal(Heute.einbauErfolge(undefined), 0);
});
