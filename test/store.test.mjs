import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Ein "Fenster" mit store.js. Mehrere Fenster teilen sich Speicher und Server
const QUELLE = readFileSync(new URL('../public/store.js', import.meta.url), 'utf8');
function geraet() { const m = new Map(); return new Proxy({}, { ownKeys: () => [...m.keys()], getOwnPropertyDescriptor: (_, k) => m.has(k) ? { value: m.get(k), enumerable: true, configurable: true } : undefined, get: (_, k) => ({ getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: k => void m.delete(k) })[k] ?? m.get(k) }); }
const server = () => ({ ich: 'eins', docs: {}, netz: true, status: 0 });
function fenster(sp, sv) {
  const w = { localStorage: sp, addEventListener: (art, f) => (sv.hoert ??= []).push([art, f]), document: { addEventListener() {}, hidden: false }, location: { hostname: 'x', reload: () => { sv.neu = (sv.neu || 0) + 1; } }, navigator: {}, AbortSignal, setTimeout, clearTimeout, TextEncoder, URL, console, btoa, atob, Date, Math,
    fetch: async (u, o) => {
      if (!sv.netz) throw new TypeError('Failed to fetch');
      const antwort = (st, b) => ({ ok: st < 400, status: st, json: async () => b });
      if (sv.status) return antwort(sv.status, {});
      if (u === '/api/symptide') { await sv.warte; return antwort(200, { abgemeldet: true }); }
      const b = o.body && JSON.parse(o.body);
      if (u === '/api/code') { sv.ich = b.code; return antwort(200, { ich: sv.ich }); }
      if (u === '/api/einwilligung') { sv.ohneJa = !(b.gesundheit && b.alter && b.fassung); return antwort(200, {}); }
      if (o.method === 'PUT' && sv.ohneJa) return antwort(403, { fehler: 'einwilligung' });
      if (o.method === 'PUT') sv.docs[b.path] = b.data || { ...sv.docs[b.path], ...b.teil };
      if (o.method === 'DELETE') delete sv.docs[b.path];
      if (u === '/api/all' && sv.halt) { const alt = !sv.ohneJa; await sv.halt; return antwort(200, { ich: { id: sv.ich, einwilligung: alt }, docs: {} }); }
      return antwort(200, { ich: { id: sv.ich, name: 'A', symptide: true, einwilligung: !sv.ohneJa }, docs: { ...sv.docs } });
    } };
  w.window = w; vm.runInNewContext(QUELLE, w); return w.Konto;
}
const kurz = (ms = 30) => new Promise(r => setTimeout(r, ms)), n = k => k.sammlung('log').length;

test('Zwei offene Fenster ohne Netz: kein Eintrag geht verloren', async () => {
  const sp = geraet(), sv = server(), a = fenster(sp, sv); await a.start(() => {}); const b = fenster(sp, sv); await b.start(() => {});
  sv.netz = false; a.setze('log/a', { t: '1' }); b.setze('log/b', { t: '2' }); await kurz();
  sv.netz = true; await a.sync();
  assert.deepEqual(Object.keys(sv.docs).sort(), ['log/a', 'log/b']); assert.equal(a.offen(), 0);
});
test('Ohne Netz startet die App mit der Kopie und reicht nach', async () => {
  const sp = geraet(), sv = server(); sv.docs['log/x'] = { t: '1' }; await fenster(sp, sv).start(() => {});
  sv.netz = false; const k = fenster(sp, sv);
  assert.equal(await k.start(() => {}), true); assert.equal(n(k), 1); assert.equal(k.frisch(), false);
  k.setze('log/y', { t: '2' }); await kurz(); assert.equal(k.offen(), 1);
  const neu = fenster(sp, sv); await neu.start(() => {}); assert.equal(n(neu), 2, 'Eintrag übersteht den Neustart');
});
test('Abgemeldet: Kopie weg, Ungesendetes kommt nach neuer Anmeldung an', async () => {
  const sp = geraet(), sv = server(); sv.docs['log/x'] = { t: '1' }; const k = fenster(sp, sv); let raus = 0; await k.start(() => raus++);
  sv.status = 401; k.setze('log/y', { t: '2' }); await kurz(); assert.equal(raus, 1); assert.equal(n(k), 0);
  assert.equal(await fenster(sp, sv).start(() => {}), false);
  sv.status = 0; await k.code('eins'); await k.sync(); assert.ok(sv.docs['log/y']);
});
test('Andere Person auf demselben Gerät: nichts bleibt übrig', async () => {
  const sp = geraet(), sv = server(); sv.docs['log/x'] = { t: '1' }; const k = fenster(sp, sv); await k.start(() => {});
  sv.netz = false; k.setze('log/y', { t: '2' }); await kurz(); sv.netz = true; sv.docs = {};
  assert.equal(await k.code('zwei'), true); await k.sync();
  assert.deepEqual(sv.docs, {}); assert.equal(n(k), 0);
});
test('Feldweise Änderungen mischen sich auf dem Server', async () => {
  const sp = geraet(), sv = server(), k = fenster(sp, sv); await k.start(() => {});
  k.ergaenze('meta/zeiten', { bug: { mal: 9 } }); k.ergaenze('meta/zeiten', { baer: { mal: 6 } }); await kurz();
  assert.deepEqual(sv.docs['meta/zeiten'], { bug: { mal: 9 }, baer: { mal: 6 } });
});
test('Symptide trennen ändert nur die Anzeige der Person, die getrennt hat', async () => {
  const sp = geraet(), sv = server(), k = fenster(sp, sv); await k.start(() => {});
  assert.equal(await k.symptideTrennen(), true); assert.equal(k.ich().symptide, false); await k.sync();
  let weiter; sv.warte = new Promise(f => { weiter = f; }); const offen = k.symptideTrennen(); await kurz();
  await k.code('zwei'); await k.sync(); weiter(); await offen; assert.deepEqual([k.ich().id, k.ich().symptide], ['zwei', true]);
});
test('Eine Sicherung einer anderen Person wird abgelehnt', async () => {
  const k = fenster(geraet(), server()); await k.start(() => {});
  await assert.rejects(k.laden({ person: 'zwei', docs: { 'log/a': {} } }), /person/);
  await assert.rejects(k.laden({ docs: {} }), /daten/);
});
test('Ohne Einwilligung bleibt Ungesendetes auf dem Gerät und geht nach dem Ja hinaus', async () => {
  const sp = geraet(), sv = server(); sv.ohneJa = true; const k = fenster(sp, sv); await k.start(() => {});
  k.setze('log/a', { t: '1' }); k.loesche('log/b'); await kurz();
  assert.equal(await k.sync(), true); assert.deepEqual([k.ich().einwilligung, k.offen(), n(k), Object.keys(sv.docs).length], [false, 1, 1, 0]);
  await k.einwilligen(); assert.equal(k.ich().einwilligung, true); await kurz();
  assert.deepEqual([k.offen(), Object.keys(sv.docs)], [0, ['log/a']]);
});

test('Ohne Einwilligung kommen Löschungen trotzdem an und werden vom Ja nicht zurückgeholt', async () => {
  const sp = geraet(), sv = server(); sv.ohneJa = true; sv.docs = { 'log/alt': { t: '0' }, 'log/c': { t: '0' } }; const k = fenster(sp, sv); await k.start(() => {});
  k.setze('log/a', { t: '1' }); k.setze('log/c', { t: '2' }); k.loesche('log/alt'); k.loesche('log/c'); k.setze('log/d', { t: '3' }); await kurz(); await k.sync();
  assert.deepEqual([Object.keys(sv.docs), k.offen(), n(k)], [[], 2, 2]);
  await k.einwilligen(); await kurz(); assert.deepEqual([k.offen(), Object.keys(sv.docs).sort()], [0, ['log/a', 'log/d']]);
});
test('Ein Abgleich, der beim Ja schon lief, nimmt es nicht zurück', async () => {
  const sp = geraet(), sv = server(); sv.ohneJa = true; const k = fenster(sp, sv); await k.start(() => {});
  let los; sv.halt = new Promise(r => { los = r; }); const alt = k.sync(); await kurz(5);
  const ja = k.einwilligen(); await kurz(5); sv.halt = null; los(); await Promise.all([alt, ja]); await kurz();
  assert.equal(k.ich().einwilligung, true);
});
test('Die Sicherung enthält auch, was ohne Einwilligung auf dem Gerät wartet', async () => {
  const sp = geraet(), sv = server(); sv.docs = { 'log/x': { t: '0' }, 'meta/m': { a: 1, b: 2 } }; const k = fenster(sp, sv); await k.start(() => {});
  sv.ohneJa = true; k.setze('log/a', { t: '1' }); k.ergaenze('meta/m', { a: null, c: 3 }); await kurz();
  assert.deepEqual(JSON.parse(JSON.stringify((await k.sicherung()).docs)), { 'log/x': { t: '0' }, 'meta/m': { b: 2, c: 3 }, 'log/a': { t: '1' } });
  assert.equal(k.offen(), 2, 'die Sicherung sendet nichts');
});
test('Ein Abgleich, der beim Löschen noch lief, bringt nichts zurück', async () => {
  for (const weg of ['kontoLoeschen', 'allesLoeschen']) {
    const sp = geraet(), sv = server(); sv.docs['log/x'] = { t: '0' }; const k = fenster(sp, sv); await k.start(() => {});
    let los; sv.halt = new Promise(r => { los = r; }); const alt = k.sync(); await kurz(5);
    await k[weg](); los(); await alt; await kurz();
    assert.deepEqual([n(k), k.ich().id, sp.getItem('disk-ich'), sp.getItem('disk-kopie')], [0, undefined, null, null], weg);
  }
});
test('Löschen in einem Fenster gilt auch für einen Abgleich im anderen, und das andere fängt neu an', async () => {
  for (const weg of ['kontoLoeschen', 'allesLoeschen']) {
    const sp = geraet(), sv = server(); sv.docs['log/x'] = { t: '0' }; const a = fenster(sp, sv); await a.start(() => {}); sv.hoert = []; const b = fenster(sp, sv); await b.start(() => {}); await kurz();
    let los; sv.halt = new Promise(r => { los = r; }); const alt = b.sync(); await kurz(5);
    await a[weg](); los(); await alt; await kurz();
    assert.deepEqual([sp.getItem('disk-ich'), sp.getItem('disk-kopie')], [null, null], weg);
    for (const [art, f] of sv.hoert) if (art === 'storage') f({ key: 'disk-runde', newValue: sp.getItem('disk-runde') });
    assert.equal(sv.neu, 1);
  }
});
