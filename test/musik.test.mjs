import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto, createHash } from 'node:crypto';
import vm from 'node:vm';

// Ein nachgebautes Spotify. Es prüft PKCE, einmal gültige Schlüssel und merkt sich alle Befehle
const lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const QUELLE = lies('musik.js').replace(/const ID = '[^']*'/, "const ID = 'test-id'");
const HANDY = { id: 'handy', type: 'Smartphone', is_active: false }, LISTE = { uri: 'spotify:playlist:abc', name: 'Sport', n: 1 };
const pause = (ms = 20) => new Promise(r => setTimeout(r, ms));
function spotify() { return { geraete: [HANDY], player: null, befehle: [], koerper: [], frisch: 'f0', token: 't0', nr: 0, netz: true, warte: 0, ablehnen: null }; }
function app(sp, { suche = '', speicher = new Map(), ich = 'eins' } = {}) {
  const antwort = (st, b) => ({ ok: st < 400, status: st, json: async () => { if (b === undefined) throw new Error('leer'); return b; } });
  const w = { localStorage: { getItem: k => speicher.get(k) ?? null, setItem: (k, v) => void speicher.set(k, v), removeItem: k => void speicher.delete(k) },
    location: { origin: 'https://app.example', search: suche, hash: '', assign: u => { w.ziel = new URL(u); } }, history: { replaceState: (_, __, u) => { w.adresse = u; } },
    navigator: {}, crypto: webcrypto, AbortSignal, URLSearchParams, URL, TextEncoder, Uint8Array, btoa, Date, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 5)), Konto: { ich: () => ({ id: ich }) },
    fetch: async (u, o) => {
      await pause(sp.warte);
      if (!sp.netz) throw new TypeError('Failed to fetch');
      const url = new URL(u);
      if (url.pathname === '/api/token') {
        const f = new URLSearchParams(o.body); assert.equal(f.get('client_id'), 'test-id'); assert.equal(f.has('client_secret'), false);
        if (f.get('grant_type') === 'refresh_token' && f.get('refresh_token') !== sp.frisch) return antwort(400, { error: 'invalid_grant' });
        if (f.get('code_verifier')) sp.pruef = createHash('sha256').update(f.get('code_verifier')).digest('base64url');
        sp.nr++; return antwort(200, { access_token: sp.token = 't' + sp.nr, refresh_token: sp.frisch = 'f' + sp.nr, expires_in: 3600 });
      }
      if (o.headers.authorization !== 'Bearer ' + sp.token) return antwort(401, { error: {} });
      const weg = url.pathname.slice(3);
      if (weg === '/me/player') return sp.player ? antwort(200, sp.player) : antwort(204);
      if (weg === '/me/player/devices') return antwort(200, { devices: sp.geraete });
      if (sp.ablehnen) return antwort(sp.ablehnen[0], { error: { reason: sp.ablehnen[1] } });
      sp.befehle.push(weg.split('/').pop()); sp.koerper.push(o.body ? JSON.parse(o.body) : null); return antwort(204);
    } };
  w.window = w; vm.runInNewContext(QUELLE, w); w.speicher = speicher; return w;
}
function verbunden(sp, mehr = {}) {
  const w = app(sp); w.speicher.set('unslip-musik', JSON.stringify({ ich: 'eins', token: 't0', frisch: 'f0', bis: Date.now() + 1e6, an: true, liste: LISTE, ...mehr })); return w;
}

test('Anmelden mit PKCE: Adresse stimmt, Code verschwindet, fremde Rückkehr zählt nicht', async () => {
  const sp = spotify(), a = app(sp); await a.Musik.verbinde();
  const f = a.ziel.searchParams; assert.equal(f.get('redirect_uri'), 'https://app.example/'); assert.equal(f.get('code_challenge_method'), 'S256');
  const b = app(sp, { suche: `?code=c&state=${f.get('state')}`, speicher: new Map(a.speicher) });
  assert.equal(b.adresse, '/'); assert.equal(await b.Musik.fertig(), true); assert.equal(b.Musik.verbunden(), true); assert.equal(sp.pruef, f.get('code_challenge'));
  assert.equal(await b.Musik.fertig(), null);
  assert.equal(await app(sp, { suche: '?code=c&state=falsch', speicher: new Map(a.speicher) }).Musik.fertig(), false);
  assert.equal(await app(sp, { suche: `?code=c&state=${f.get('state')}`, speicher: new Map(a.speicher), ich: 'zwei' }).Musik.fertig(), false, 'andere Person');
  assert.equal(await app(sp, { suche: `?error=access_denied&state=${f.get('state')}`, speicher: new Map(a.speicher) }).Musik.fertig(), false);
});
test('Verbindung gehört nur der Person, die sie eingerichtet hat', () => {
  const sp = spotify(), w = verbunden(sp); assert.equal(w.Musik.an(), true);
  assert.equal(app(sp, { speicher: w.speicher, ich: 'zwei' }).Musik.verbunden(), false);
});
test('Start, Pause, weiter', async () => {
  const sp = spotify(), w = verbunden(sp); await w.Musik.soll(true);
  assert.equal(sp.koerper[0].context_uri, LISTE.uri); sp.player = { device: { id: 'handy' }, is_playing: false, context: { uri: LISTE.uri } };
  await w.Musik.soll(false); await w.Musik.soll(true); await w.Musik.soll(true);
  assert.deepEqual(sp.befehle, ['play', 'pause', 'play']); assert.equal(sp.koerper[2], null, 'macht dort weiter, wo es war');
});
test('Schnell beendet: Am Ende ist die Musik aus', async () => {
  const sp = spotify(), w = verbunden(sp); sp.warte = 5; w.Musik.soll(true); await pause(8); w.Musik.soll(false); await pause(120);
  assert.equal(sp.befehle.at(-1), 'pause');
});
test('Ohne Start wird nichts angehalten, was jemand selbst hört', async () => {
  const sp = spotify(), w = verbunden(sp); await w.Musik.soll(false); assert.deepEqual(sp.befehle, []);
});
test('Handy geht vor, gesperrte Geräte nie', () => {
  const { waehle } = app(spotify()).Musik, tv = { id: 'tv', type: 'TV', is_active: true };
  assert.equal(waehle([tv, HANDY]).id, 'handy'); assert.equal(waehle([tv]).id, 'tv'); assert.equal(waehle([{ ...HANDY, is_restricted: true }]), null); assert.equal(waehle([]), null);
});
test('Fehler werden gemeldet und sperren nichts', async () => {
  const sp = spotify(), w = verbunden(sp), m = []; sp.geraete = []; await w.Musik.soll(true, a => m.push(a));
  sp.geraete = [HANDY]; sp.ablehnen = [403, 'PREMIUM_REQUIRED']; await w.Musik.soll(true); sp.ablehnen = [403]; await w.Musik.soll(true);
  sp.netz = false; await w.Musik.soll(true); await pause(60);
  assert.deepEqual(m, ['geraet', 'premium', 'gesperrt', 'netz']); for (const a of m) assert.ok(w.Musik.TEXT[a]);
  sp.netz = true; sp.ablehnen = null; await w.Musik.soll(true); assert.equal(sp.befehle.at(-1), 'play');
});
test('Abgelaufen: erneuert von selbst, widerrufen: trennt', async () => {
  const sp = spotify(), w = verbunden(sp, { bis: 0 }); await w.Musik.soll(true);
  assert.equal(sp.befehle[0], 'play'); assert.equal(JSON.parse(w.speicher.get('unslip-musik')).frisch, 'f1');
  const x = verbunden(sp, { bis: 0, frisch: 'alt' }), m = []; await x.Musik.soll(true, a => m.push(a)); assert.deepEqual(m, ['neu']); assert.equal(x.Musik.verbunden(), false);
});
test('Client-Secret steht nirgends, Browser darf Spotify erreichen', () => {
  assert.doesNotMatch(lies('musik.js'), /client_secret/); assert.match(lies('_headers'), /connect-src 'self' https:\/\/accounts\.spotify\.com https:\/\/api\.spotify\.com/);
  assert.match(lies('sw.js'), /'\/musik\.js'/); assert.match(lies('store.js'), /'unslip-musik'/);
});
