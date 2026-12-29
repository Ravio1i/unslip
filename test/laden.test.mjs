// three.js und die Figur laden erst bei der ersten 3D-Ansicht. app.js braucht einen Browser, deshalb werden nur diese Zeilen herausgelöst
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), app = lies('app.js');
const teil = app.slice(app.indexOf('let da3=null'), app.indexOf('// Körper zum Bemalen'));
const warte = () => new Promise(r => setTimeout(r));

function seite() {
  const geladen = [], gezeichnet = [], window = {};
  const document = { createElement: art => ({ art }), head: { append: s => { geladen.push(s); } } };
  const figur = new Function('window', 'document', 'loop', 'Figur', teil + ';return figur;')(window, document, () => gezeichnet.push('loop'), { make: () => ({}) });
  // Wie im Browser: innerHTML ersetzt den Inhalt, appendChild hängt an, replaceChildren tauscht aus
  const kasten = () => ({ isConnected: true, inhalt: [], set innerHTML(h) { this.inhalt = [h]; }, set textContent(_) { this.inhalt = []; }, appendChild(c) { c.parentNode = this; this.inhalt.push(c); }, replaceChildren(c) { c.parentNode = this; this.inhalt = [c]; } });
  const da = async () => { for (let i = 0; i < geladen.length; i++) { if (geladen[i].src === '/three.min.js') window.THREE = {}; else window.Figur = {}; geladen[i].onload(); await warte(); } };
  return { figur, geladen, gezeichnet, kasten, da };
}

test('Beim Öffnen lädt weder three.js noch die Figur, ohne Netz liegen beide bereit', () => {
  for (const f of ['three.min.js', 'figur.js']) { assert.ok(!lies('index.html').includes(f), f); assert.ok(lies('sw.js').includes(`'/${f}'`), f); }
  assert.match(app, /KB\[a\]\?\?=drei\(\)\.then\(\(\)=>Koerper\.make\(/);
});
test('Erst steht das Bild da, dann kommt die Figur in den zuletzt gewünschten Kasten', async () => {
  const s = seite(), a = s.kasten(), b = s.kasten();
  s.figur(a, 'bruecke'); await warte(); assert.match(a.inhalt[0], /fig\/bruecke\.webp/); assert.deepEqual(s.geladen.map(x => x.src), ['/three.min.js']);
  a.isConnected = false; s.figur(b, 'plank'); await s.da();
  assert.deepEqual(s.geladen.map(x => x.src), ['/three.min.js', '/figur.js']);
  assert.ok(!a.inhalt.some(x => x.art)); assert.deepEqual(b.inhalt.map(x => x.art), ['canvas']); assert.ok(s.gezeichnet.length);
});
test('Scheitert das Laden, bleibt das Bild und der nächste Aufruf versucht es wieder', async () => {
  const s = seite(), a = s.kasten();
  s.figur(a, 'bruecke'); await warte(); s.geladen[0].onerror(new Error('Netz')); await warte(); await warte();
  assert.match(a.inhalt[0], /bruecke/); s.figur(a, 'bruecke'); await warte(); assert.equal(s.geladen.length, 2);
});
