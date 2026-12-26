// Musik über Spotify: Unslip steuert die Spotify-App auf dem Handy (Web API, Anmeldung mit PKCE, ohne Client-Secret).
// Alles liegt nur auf diesem Gerät. An Spotify geht nur, welche Playlist startet und wann sie pausiert.
// Klappt etwas nicht, meldet sich das hier, die Einheit läuft trotzdem weiter.
window.Musik = (() => {
  // Client-ID aus dem Spotify-Dashboard. Sie ist öffentlich, das Client-Secret gehört nicht hierher. Leer = Musik ist ausgeblendet
  const ID = 'ac9ca4259a1d4e6b85832d7b6b27f59f';
  const K = 'unslip-musik', P = 'unslip-musik-neu', KONTO = 'https://accounts.spotify.com', API = 'https://api.spotify.com/v1';
  const RECHTE = 'user-read-playback-state user-modify-playback-state playlist-read-private playlist-read-collaborative';
  const TEXT = {
    geraet: 'Öffne kurz Spotify, dann startet die Musik.', premium: 'Musik starten geht nur mit Spotify Premium.', gesperrt: 'Spotify lässt das gerade nicht zu. Ist dein Konto für Unslip freigeschaltet?',
    neu: 'Verbinde Spotify im Profil neu.', netz: 'Die Musik startet gerade nicht.',
  };
  const lies = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  const schreib = (k, o) => { try { o ? localStorage.setItem(k, JSON.stringify(o)) : localStorage.removeItem(k); return true; } catch (_) { return false; } };
  const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const zufall = n => b64(crypto.getRandomValues(new Uint8Array(n)));
  const ziel = () => location.origin + '/', id = () => window.Konto.ich().id;
  // Nur die Verbindung der angemeldeten Person zählt
  const stand = () => { const o = lies(K); return o && o.ich === id() ? o : null; };
  const merke = teil => { const o = stand(); if (o) schreib(K, { ...o, ...teil }); };
  const fehler = (art, status) => Object.assign(new Error(art), { art, status });

  async function anSpotify(url, o = {}) {
    try { return await fetch(url, { ...o, signal: AbortSignal.timeout(8000) }); } catch (_) { throw fehler('netz'); }
  }
  async function hol(felder) {
    const r = await anSpotify(KONTO + '/api/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: ID, ...felder }).toString() });
    const o = await r.json().catch(() => ({}));
    if (!r.ok) throw fehler(o.error === 'invalid_grant' ? 'neu' : 'netz', r.status);
    return { token: o.access_token, bis: Date.now() + (o.expires_in - 60) * 1000, ...(o.refresh_token ? { frisch: o.refresh_token } : {}) };
  }
  // Der Schlüssel zum Erneuern gilt nur einmal, darum immer nur ein Fenster gleichzeitig
  let kette = Promise.resolve();
  const einzeln = f => navigator.locks ? navigator.locks.request('unslip-musik', f) : kette = kette.then(f, f);
  const token = alt => einzeln(async () => {
    const o = stand();
    if (!o) throw fehler('neu');
    if (o.token !== alt && o.bis > Date.now()) return o.token;
    try { const n = await hol({ grant_type: 'refresh_token', refresh_token: o.frisch }); merke(n); return n.token; }
    catch (e) { if (e.art === 'neu') schreib(K, null); throw e; }
  });
  async function ruf(m, pfad, body, ende) {
    let t = await token();
    for (let i = 0; ; i++) {
      const r = await anSpotify(API + pfad, { method: m, headers: { authorization: 'Bearer ' + t, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), ...(ende ? { keepalive: true } : {}) });
      if (r.status === 401 && !i) { t = await token(t); continue; }
      const o = await r.json().catch(() => null);
      if (r.ok) return o;
      const grund = o?.error?.reason;
      throw fehler(r.status === 401 ? 'neu' : r.status === 404 ? 'geraet' : grund === 'PREMIUM_REQUIRED' ? 'premium' : r.status === 403 ? 'gesperrt' : 'netz', r.status);
    }
  }

  // Das Handy geht vor, auch wenn Spotify zuletzt woanders lief
  const waehle = l => { const g = (l || []).filter(d => d.id && !d.is_restricted), h = g.filter(d => d.type === 'Smartphone'); return h.find(d => d.is_active) || h[0] || g.find(d => d.is_active) || null; };
  let geraet = null;
  async function starte() {
    const { liste } = stand() || {};
    if (!liste) return;
    const [jetzt, alle] = await Promise.all([ruf('GET', '/me/player'), ruf('GET', '/me/player/devices')]), g = waehle(alle?.devices);
    if (!g) throw fehler('geraet');
    geraet = g.id;
    const da = jetzt?.device?.id === g.id && jetzt.context?.uri === liste.uri, weg = '/me/player/play?device_id=' + encodeURIComponent(g.id);
    if (da && jetzt.is_playing) return;
    if (da) return ruf('PUT', weg); // dort weiter, wo die Playlist zuletzt war
    // Sonst an einer zufälligen Stelle einsteigen, damit nicht jede Einheit mit demselben Lied beginnt
    const pos = Math.floor(Math.random() * (liste.n || 1));
    try { await ruf('PUT', weg, { context_uri: liste.uri, offset: { position: pos } }); }
    catch (e) { if (!pos || ![400, 404, 502].includes(e.status)) throw e; await ruf('PUT', weg, { context_uri: liste.uri }); }
  }
  // Wer das Lied selbst schon angehalten hat, bekommt von Spotify ein Nein. Das ist in Ordnung
  const halte = () => ruf('PUT', '/me/player/pause' + (geraet ? '?device_id=' + encodeURIComponent(geraet) : ''), null, true).catch(e => { if (![403, 404].includes(e.status)) throw e; });

  // soll = was die Einheit will, ist = was zuletzt gelungen ist. Befehle laufen nacheinander, der letzte Wunsch gewinnt
  let soll = false, ist = false, laeuft = null, melde = () => {};
  async function gleiche() {
    for (let versuche = 0; soll !== ist;) {
      const w = soll;
      try { await (w ? starte() : halte()); ist = w; versuche = 0; }
      catch (e) {
        if (w) { if (soll) { soll = false; melde(e.art || 'netz'); } if (!['netz'].includes(e.art)) return; ist = true; } // unklar, ob der Start ankam: sicherheitshalber anhalten
        else if (++versuche > 2 || e.art !== 'netz') { ist = false; return; }
        else await new Promise(f => setTimeout(f, 1500));
      }
    }
  }
  const setze = an => { soll = an; laeuft ??= gleiche().finally(() => { laeuft = null; if (soll !== ist) setze(soll); }); return laeuft; };

  // Rückkehr von Spotify: Code sofort aus der Adresse nehmen
  let zurueck = null;
  const q = new URLSearchParams(location.search);
  if (q.has('state') && (q.has('code') || q.has('error'))) { zurueck = { code: q.get('code'), state: q.get('state') }; history.replaceState(null, '', '/' + location.hash); }

  return {
    TEXT, waehle,
    gibt: () => !!ID,
    verbunden: () => !!stand(),
    an: () => !!ID && !!stand()?.an && !!stand().liste,
    schalter: () => !!stand()?.an, liste: () => stand()?.liste || null,
    schalte: an => merke({ an }),
    waehleListe: ({ uri, name, n }) => merke({ liste: { uri, name, n }, an: true }),
    link: () => { const u = stand()?.liste?.uri; return u ? 'https://open.spotify.com/' + u.split(':').slice(1).join('/') : 'https://open.spotify.com/'; },
    trenne() { schreib(K, null); schreib(P, null); },
    async verbinde() {
      const v = zufall(48), state = zufall(16);
      if (!schreib(P, { v, state, ich: id(), t: Date.now() })) throw fehler('netz');
      const c = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))));
      location.assign(KONTO + '/authorize?' + new URLSearchParams({ client_id: ID, response_type: 'code', redirect_uri: ziel(), state, scope: RECHTE, code_challenge_method: 'S256', code_challenge: c }));
    },
    // null: keine Rückkehr von Spotify, true: verbunden, false: abgelehnt oder nicht unsere Anfrage
    async fertig() {
      if (!zurueck) return null;
      const z = zurueck, o = lies(P); zurueck = null; schreib(P, null);
      if (!z.code || !o || o.state !== z.state || o.ich !== id() || Date.now() - o.t > 6e5) return false;
      try { return schreib(K, { ich: id(), an: true, ...await hol({ grant_type: 'authorization_code', code: z.code, redirect_uri: ziel(), code_verifier: o.v }) }); } catch (_) { return false; }
    },
    async listen() {
      const l = [];
      for (let ab = 0; ab < 200; ab += 50) { const o = await ruf('GET', `/me/playlists?limit=50&offset=${ab}`); l.push(...(o?.items || [])); if (!o?.next) break; }
      return l.filter(p => p && p.uri).map(p => ({ uri: p.uri, name: p.name || 'Ohne Namen', n: (p.items || p.tracks)?.total || 0 }));
    },
    // Die Einheit sagt nur, ob gerade Musik laufen soll
    soll: (an, f) => { if (f) melde = f; return an === soll ? laeuft || Promise.resolve() : setze(an); },
  };
})();
