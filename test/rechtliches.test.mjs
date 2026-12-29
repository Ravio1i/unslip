import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { angaben, fertig } from '../deploy/rechtliches.mjs';

const wurzel = join(import.meta.dirname, '..');
const lies = name => readFileSync(join(wurzel, name), 'utf8');
// Erfundene Angaben, niemand heißt oder wohnt so
const ERFUNDEN = 'Test Person\nBeispielweg 1\n00000 Musterort\npost@example.com';

test('Impressum und Datenschutz stehen im Repo nur mit Platzhaltern für Name, Anschrift und Adresse', () => {
  const i = lies('public/impressum/index.html'), d = lies('public/datenschutz/index.html');
  for (const feld of ['NAME', 'STRASSE', 'ORT', 'MAIL']) for (const s of [i, d]) assert.ok(s.includes(`{{${feld}}}`), feld);
  for (const s of [i, d]) {
    assert.doesNotMatch(s, /mailto:(?!\{\{MAIL\}\})|[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'keine echte Adresse im Repo');
    assert.doesNotMatch(s, /<script|style=|\son[a-z]+=/, 'ohne Skript und ohne Stil im Text, sonst sperrt die CSP');
    assert.doesNotMatch(s, /[–—]/);
  }
  assert.match(i, /§ 5 DDG/);
});

test('die Datenschutzerklärung nennt jeden Dienst, den der Code anspricht, und die Fristen aus dem Code', async () => {
  const d = lies('public/datenschutz/index.html'), quellen = [...readdirSync(join(wurzel, 'src')).map(n => `src/${n}`), 'public/musik.js', 'wrangler.jsonc', 'public/_headers'];
  const fremd = new Set(quellen.flatMap(n => [...lies(n).matchAll(/https:\/\/([a-z0-9.-]+)/g)].map(m => m[1])));
  // Ganze Namen, nicht nur ihr Ende: Ein neuer Host fällt hier auf und muss zugeordnet werden
  const BEKANNT = { 'api.scaleway.com': 'Scaleway', 'accounts.google.com': 'Google', 'oauth2.googleapis.com': 'Google', 'www.googleapis.com': 'Google', 'appleid.apple.com': 'Apple', 'accounts.spotify.com': 'Spotify', 'api.spotify.com': 'Spotify', 'open.spotify.com': 'Spotify', 'app.sympti.de': 'Symptide', 'dev.sympti.de': 'Symptide', 'app.symptide.workers.dev': 'Symptide' };
  const dienste = [...new Set([...fremd].map(h => BEKANNT[h] ?? h))];
  assert.deepEqual(dienste.sort(), ['Apple', 'Google', 'Scaleway', 'Spotify', 'Symptide'], 'Ein neuer Dienst im Code gehört in public/datenschutz/index.html und in diese Liste');
  for (const name of [...dienste, 'Cloudflare', 'Mozilla', 'Microsoft', 'mailbox.org', 'KI-Modell']) assert.ok(d.includes(name), name);
  const { CODE_MINUTEN } = await import('../src/anmeldung.js'), w = lies('src/worker.js');
  assert.ok(d.includes(`bis zu ${w.match(/SITZUNG = (\d+) \* TAG/)[1]} Tage angemeldet`)); assert.ok(d.includes(`Der Code gilt ${CODE_MINUTEN} Minuten`));
  assert.match(w, /DELETE FROM meldungen WHERE ms<\?'\)\.bind\(ms - 3 \* TAG\)/); assert.match(d, /Texte der Mitteilungen, etwa drei Tage lang, und die Zustelladresse deines Geräts, bis du/);
  assert.match(d, /Art\. 9 Abs\. 2 lit\. a DSGVO/); assert.match(d, /mindestens 16 Jahre/); assert.match(d, /höchstens 30 Tagen/);
  for (const t of ['Alle meine Daten löschen', 'Konto löschen', 'Daten und Datenschutz']) { assert.ok(d.includes(`„${t}“`), t); assert.ok(lies('public/app.js').includes(t), t); }
});

test('Anmeldeseite, Einwilligung und Profil führen zu Impressum und Datenschutz, und dort springt nie die App ein', () => {
  const js = lies('public/app.js');
  assert.match(js, /const RECHT='<p class="recht"><a href="\/impressum\/">Impressum<\/a><a href="\/datenschutz\/">Datenschutz<\/a><\/p>'/);
  assert.ok(js.includes('id="tuer"></form>${RECHT}</div>')); assert.ok(js.includes('data-raus>Abmelden</button></details>${RECHT}`}')); assert.ok(js.includes('data-kontoweg>Konto löschen</button>${RECHT}`,'));
  for (const seite of ['impressum', 'datenschutz']) for (const ziel of ['/', '/impressum/', '/datenschutz/']) assert.ok(lies(`public/${seite}/index.html`).includes(`href="${ziel}"`), seite + ziel);
  const recht = new RegExp(lies('public/sw.js').match(/RECHT = \/(.*?)\/; /)[1]);
  for (const [p, ja] of [['/impressum/', true], ['/datenschutz', true], ['/', false], ['/datenschutzig', false]]) assert.equal(recht.test(p), ja, p);
  assert.match(lies('public/sw.js'), /mode === 'navigate' && !RECHT\.test\(u\.pathname\)/);
});

test('der Deploy setzt die Angaben ein, maskiert sie und bricht ab, wenn etwas fehlt', () => {
  const ordner = mkdtempSync(join(tmpdir(), 'recht-'));
  cpSync(join(wurzel, 'public'), ordner, { recursive: true });
  fertig(ordner, ERFUNDEN);
  for (const seite of ['impressum', 'datenschutz']) {
    const s = readFileSync(join(ordner, seite, 'index.html'), 'utf8');
    assert.ok(!s.includes('{{'));
    assert.ok(s.includes('Test Person') && s.includes('Beispielweg 1') && s.includes('00000 Musterort') && s.includes('mailto:post@example.com'));
  }
  assert.equal(readFileSync(join(ordner, 'index.html'), 'utf8'), lies('public/index.html'), 'die App selbst bleibt unberührt');
  assert.equal(angaben('A & B <Test>\nBeispielweg 1\n00000 Musterort\npost@example.com').NAME, 'A &#38; B &#60;Test&#62;');
  for (const kaputt of [undefined, '', 'Test Person\nBeispielweg 1\n00000 Musterort', 'Test\nBeispielweg 1\n00000 Musterort\npost@example.com', 'Test Person\nBeispielweg 1\nMusterort\npost@example.com', 'Test Person\nBeispielweg 1\n00000 Musterort\nkeine Adresse']) {
    assert.throws(() => angaben(kaputt), e => !/Musterort|Beispielweg|example\.com/.test(e.message), 'die Meldung nennt keinen Wert');
  }
  const leer = mkdtempSync(join(tmpdir(), 'recht-'));
  writeFileSync(join(leer, 'index.html'), '<p>nichts</p>');
  assert.throws(() => fertig(leer, ERFUNDEN), /nicht gefunden/);
  writeFileSync(join(ordner, 'impressum', 'index.html'), '{{NAME}} {{FALSCH}}');
  assert.throws(() => fertig(ordner, ERFUNDEN), /Unbekannter Platzhalter/);
});

test('der Deploy füllt die Seiten nach den Tests aus, bekommt das Secret gereicht und prüft die laufende Fassung', () => {
  const wf = n => lies(`.github/workflows/${n}`);
  const d = wf('_deploy.yml');
  assert.ok(d.indexOf('run: npm test') < d.indexOf('node deploy/rechtliches.mjs public') && d.indexOf('node deploy/rechtliches.mjs public') < d.indexOf('wrangler deploy --env'));
  assert.match(d, /name: Impressum und Datenschutz ausfüllen\n        env:\n          IMPRESSUM: \$\{\{ secrets\.IMPRESSUM \}\}/);
  // Eine Version von vor diesen Seiten lässt sich weiter deployen, fehlt nur das Skript, bricht es ab
  assert.ok(d.includes('if [ ! -e deploy/rechtliches.mjs ] && [ ! -e public/impressum ] && [ ! -e public/datenschutz ]; then'));
  // Von Hand geht es denselben Weg, aber in einer Kopie
  const h = lies('deploy/von-hand.sh'); assert.equal(JSON.parse(lies('package.json')).scripts.deploy, 'deploy/von-hand.sh');
  const stellen = ['mktemp -d', 'node deploy/rechtliches.mjs "$kopie/public"', '--assets "$kopie/public"'].map(t => h.indexOf(t));
  assert.ok(stellen[0] >= 0 && stellen[0] < stellen[1] && stellen[1] < stellen[2], String(stellen));
  for (const n of ['deploy.yml', 'release.yml']) assert.match(wf(n), /^      IMPRESSUM: \$\{\{ secrets\.IMPRESSUM \}\}$/m, n);
  assert.match(lies('deploy/smoke-test.sh'), /for check in start stand recht daten;/);
});
