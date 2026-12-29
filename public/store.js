// Einträge liegen auf dem Server und als Kopie auf dem Gerät. Ohne Netz wird
// hier gesammelt und später nachgereicht, damit keine Einheit verloren geht.
window.Konto = (() => {
  // Jede wartende Änderung hat ihren eigenen Schlüssel, damit sich App und Browser-Tab nichts überschreiben
  const KOPIE = 'disk-kopie', ALT = 'disk-wartet', W = 'disk-w-', ICH = 'disk-ich', ZU = 'disk-zu', RUNDE = 'disk-runde', EIGENE = ['unslip-gym', 'unslip-runde', 'unslip-musik', 'unslip-musik-neu'], hoerer = new Set();
  const FASSUNG = 1; // der Text der Einwilligung, wie in src/einwilligung.js
  const lies = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const merke = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const weg = k => { try { localStorage.removeItem(k); } catch (_) {} };
  const schluessel = () => Object.keys(localStorage).filter(k => k.startsWith(W)).sort();
  let docs = lies(KOPIE, {}), ich = lies(ICH, null), nurHier = [], laeuft = null, raus = () => {}, frisch = false, nr = 0, geleert = 0;
  // Ändert sich mit jedem Leeren, auch aus einem anderen Fenster. Antworten auf ältere Anfragen gelten dann nicht mehr
  const runde = () => geleert + '|' + lies(RUNDE, 0);
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

  async function ruf(m, pfad, body, ms = 15000) {
    const kopf = body ? { 'content-type': 'application/json' } : {};
    if (ich?.id) kopf['x-ich'] = ich.id; // Der Server lehnt ab, wenn inzwischen jemand anderes angemeldet ist
    const r = await fetch('/api' + pfad, { method: m, headers: kopf, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) });
    const o = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(o.fehler || 'server'), { status: r.status });
    return o;
  }
  // Nur die genannten Felder ändern, null löscht. Genauso rechnet json_patch auf dem Server
  const istO = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const mische = (a, b) => { if (!istO(b)) return b; const o = istO(a) ? { ...a } : {}; for (const k in b) if (b[k] === null) delete o[k]; else o[k] = mische(o[k], b[k]); return o; };
  const mit = (d, w) => { const o = { ...d }; if (w.teil) o[w.path] = mische(o[w.path], w.teil); else if (w.data) o[w.path] = w.data; else delete o[w.path]; return o; };
  const setze = w => { docs = mit(docs, w); };
  const wartet = () => [...schluessel().map(k => ({ k, ...lies(k, {}) })), ...nurHier].filter(w => w.path && (!w.ich || !ich || w.ich === ich.id));
  // Die alte gemeinsame Liste einmal in einzelne Schlüssel umziehen
  const alt = lies(ALT, []); if (alt.every((w, i) => merke(W + '0-' + String(i).padStart(5, '0'), { ...w, ich: ich?.id }))) weg(ALT);
  wartet().forEach(setze);

  const melde = () => { merke(KOPIE, docs); hoerer.forEach(f => f()); };
  async function abgleich() {
    const entferne = w => { if (w.k) weg(w.k); else nurHier = nurHier.filter(n => n !== w); };
    let ohneJa = false; const start = runde();
    for (let w; (w = wartet().find(n => !ohneJa || !(n.data || n.teil)));) {
      const { k, ich: _, ...x } = w;
      try { await (w.data || w.teil ? ruf('PUT', '/doc', x) : ruf('DELETE', '/doc', x)); }
      catch (e) {
        // Ohne Einwilligung warten Einträge hier, nur Löschungen gehen noch hinaus. /all sagt der App gleich, dass sie fragen muss
        if (e.message === 'einwilligung' && (w.data || w.teil)) { ohneJa = true; continue; }
        if (e.status !== 400) throw e; // ungültiges würde sonst alles Weitere aufhalten
      }
      // Was vor einer Löschung zum selben Eintrag liegen blieb, würde ihn nach dem Ja sonst zurückholen
      if (ohneJa) for (const n of wartet()) { if (k ? n.k === k : n === w) break; if (n.path === w.path) entferne(n); }
      entferne(w);
    }
    const neu = await ruf('GET', '/all');
    if (start !== runde()) return; // Inzwischen ist hier alles gelöscht oder jemand anderes angemeldet, diese Antwort gilt nicht mehr
    ich = neu.ich; merke(ICH, ich); weg(ZU); docs = neu.docs; wartet().forEach(setze); frisch = true; melde();
  }
  // Immer nur ein Abgleich gleichzeitig, auch über mehrere Fenster
  const einzeln = f => navigator.locks ? navigator.locks.request('unslip-abgleich', f) : f();
  // Abgemeldet: Die Kopie verschwindet, Ungesendetes bleibt verdeckt liegen, bis dieselbe Person wieder da ist
  const sperre = () => { docs = {}; frisch = false; weg(KOPIE); merke(ZU, 1); };
  const zufall = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function versuch() {
    if (laeuft) return laeuft;
    const start = runde(), p = einzeln(abgleich).catch(e => { if (start === runde()) throw e; }).finally(() => { if (laeuft === p) laeuft = null; });
    return laeuft = p;
  }
  const zu = e => e.status === 401 || e.status === 409;
  const sync = () => versuch().then(() => true, e => { if (zu(e)) { sperre(); raus(); } return false; });
  let spaeter = 0;
  function aendere(w, warte = 0) {
    setze(w);
    const x = { ...w, ich: ich?.id }, k = W + Date.now().toString(36).padStart(9, '0') + '-' + String(nr++).padStart(5, '0') + '-' + Math.random().toString(36).slice(2, 6);
    let ok = merke(k, x);
    if (!ok) { weg(KOPIE); ok = merke(k, x); } // Ungesendetes ist wichtiger als die Kopie
    if (!ok) nurHier.push(x);
    melde();
    clearTimeout(spaeter); spaeter = setTimeout(() => (laeuft || Promise.resolve()).then(sync, sync), warte);
    return ok;
  }
  const leere = () => { geleert++; laeuft = null; docs = {}; nurHier = []; ich = null; frisch = false; [KOPIE, ALT, ICH, ZU, ...EIGENE, ...schluessel()].forEach(weg); merke(RUNDE, zufall()); };
  const loesche = async pfad => { const r = await ruf('POST', pfad, { sicher: 'ja' }); leere(); return !!r.symptideOffen; };
  // Meldet sich auf dem Gerät jemand anderes an, darf nichts von vorher übrig bleiben
  const drin = r => { const anders = !!ich && ich.id !== r.ich; if (anders) leere(); weg(ZU); return anders; };
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  // Wurde in einem anderen Fenster gelöscht oder abgemeldet, fängt dieses neu an und behält nichts im Speicher
  addEventListener('storage', e => { if (e.key === RUNDE && e.newValue) return location.reload(); if (e.key?.startsWith(W) && e.newValue) { const w = JSON.parse(e.newValue); if (!w.ich || w.ich === ich?.id) { setze(w); hoerer.forEach(f => f()); } } });

  const abo = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  return {
    sync, setze: (path, data) => aendere({ path, data }), loesche: path => aendere({ path, data: null }),
    // teil enthält nur die geänderten Felder, damit ein altes Gerät nichts Neueres überschreibt
    ergaenze: (path, teil, warte) => aendere({ path, teil }, warte),
    beobachte: f => { hoerer.add(f); f(); },
    sammlung: k => Object.entries(docs).filter(([p]) => p.startsWith(k + '/')).map(([p, d]) => ({ ...d, id: p.slice(k.length + 1) })),
    ich: () => ich || {},
    offen: () => wartet().length,
    // Hat dieses Gerät seit dem Öffnen den Stand vom Server? Erst dann darf die App von selbst etwas ändern
    frisch: () => frisch,
    // true angemeldet, false abgemeldet, null ohne Netz und keine Kopie, die gezeigt werden darf
    async start(beiAbmeldung) {
      raus = beiAbmeldung;
      if (ich && !lies(ZU, 0) && Object.keys(docs).length) { sync(); return true; } // Kopie sofort zeigen, Abgleich läuft daneben
      try { await versuch(); return true; }
      catch (e) { if (zu(e)) { sperre(); return false; } return null; }
    },
    // code und login liefern true, wenn vorher jemand anderes angemeldet war
    code: async code => drin(await ruf('POST', '/code', { code })),
    // Welche Wege es gibt, als { email, google, apple }
    anbieter: () => ruf('GET', '/auth/providers', null, 5000),
    mailStart: email => ruf('POST', '/auth/email/start', { email }),
    mailLogin: async (challenge, code) => drin(await ruf('POST', '/auth/email/verify', { challenge, code })),
    // Zurück von Google oder Apple: übernimmt die Person der neuen Anmeldung, true wie bei code
    async zurueck() { const vorher = ich; ich = null; let r; try { r = await ruf('GET', '/ich'); } finally { ich = vorher; } return drin(r); },
    // Verbundene Wege als { wege: ['google', …], code: gilt der Zugangscode noch }
    wege: () => ruf('GET', '/wege'), trenne: anbieter => ruf('DELETE', '/wege', { anbieter }), codeAus: () => ruf('POST', '/code/aus', {}),
    verbinde: async anbieter => (await ruf('POST', '/wege/verbinden', { anbieter })).url,
    mailVerbinden: (challenge, code) => ruf('POST', '/wege/email', { challenge, code }),
    // Tagebuch Symptide: liefert die Adresse zum Zustimmen. symptideTrennen liefert, ob Symptide davon weiß
    symptideStart: async () => (await ruf('POST', '/symptide/start', {})).url,
    async symptideTrennen() { const wer = ich?.id, r = await ruf('DELETE', '/symptide', {}); if (ich?.id === wer) { ich = { ...ich, symptide: false, symptideSeit: undefined }; merke(ICH, ich); } return r.abgemeldet; },
    async login() {
      const { challenge } = await ruf('POST', '/login/start', {});
      const c = await navigator.credentials.get({ publicKey: { challenge: unb64(challenge), userVerification: 'required', rpId: location.hostname } });
      return drin(await ruf('POST', '/login', { id: c.id, client: b64(c.response.clientDataJSON), auth: b64(c.response.authenticatorData), sig: b64(c.response.signature) }));
    },
    async passkey() {
      const { challenge } = await ruf('POST', '/passkey/start', {});
      const c = await navigator.credentials.create({ publicKey: {
        challenge: unb64(challenge), rp: { name: 'Unslip', id: location.hostname },
        user: { id: new TextEncoder().encode(ich.id), name: ich.name || 'Unslip', displayName: ich.name || 'Unslip' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { residentKey: 'required', userVerification: 'required' } } });
      await ruf('POST', '/passkey', { id: c.id, client: b64(c.response.clientDataJSON), spki: b64(c.response.getPublicKey()), alg: c.response.getPublicKeyAlgorithm() });
    },
    async abmelden() {
      const s = await this.pushStatus().catch(() => null);
      if (s === 'an') await this.pushAus().catch(() => {});
      await ruf('POST', '/logout', {});
      leere();
    },
    // Empfehlungen zu ausgezählten Zeilen als { tipps: [{ zu, text }] }
    empfiehl: zeilen => ruf('POST', '/empfehlungen', { zeilen }, 30000),
    // Ein Abgleich, der schon lief, weiß noch nichts vom Ja und würde es wieder überschreiben. Darum erst sein Ende abwarten
    async einwilligen() { const start = runde(); await ruf('POST', '/einwilligung', { gesundheit: true, alter: true, fassung: FASSUNG }); await laeuft?.catch(() => {}); if (start !== runde()) return; ich = { ...ich, einwilligung: true }; merke(ICH, ich); sync(); },
    andereAbmelden: () => ruf('POST', '/abmelden/andere', {}),
    neuerCode: async () => (await ruf('POST', '/code/neu', {})).code,
    // Beide liefern true, wenn Symptide nichts vom Trennen weiß
    allesLoeschen: () => loesche('/loeschen'), kontoLoeschen: () => loesche('/konto/loeschen'),
    // Mit dem, was noch auf dem Gerät wartet: Ohne Einwilligung kommt es sonst nirgends an
    sicherung: async () => ({ person: ich.id, datum: new Date().toISOString(), docs: wartet().reduce(mit, (await ruf('GET', '/all?alles', null, 60000)).docs) }),
    // In Teilen senden, damit auch eine große Sicherung durchgeht
    async laden(o) {
      if (o.person && o.person !== ich.id) throw new Error('person');
      const e = Object.entries(o.docs || {}); let n = 0;
      if (!e.length) throw new Error('daten');
      try { for (; n < e.length; n += 200) await ruf('POST', '/import', { docs: Object.fromEntries(e.slice(n, n + 200)) }, 60000); }
      catch (f) { throw Object.assign(f, { geladen: n, von: e.length }); }
      await sync(); return e.length;
    },
    async pushStatus() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return 'geht nicht';
      if (Notification.permission === 'denied') return 'blockiert';
      return await abo() ? 'an' : 'aus';
    },
    // Dem Server sagen, dass dieses Gerät Erinnerungen will. Er vergisst es, wenn eine Zustellung scheitert
    async pushMelden() { const s = await abo(); if (s) await ruf('POST', '/push', { endpoint: s.endpoint }); },
    async pushAn() {
      if (await Notification.requestPermission() !== 'granted') throw new Error('blockiert');
      const r = await navigator.serviceWorker.ready, { key } = await ruf('GET', '/push/key');
      // Scheitert das Abo, liegt es am Browser oder seinem Push-Dienst, nicht an unserem Server (art: 'geraet')
      const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64(key) }).catch(e => { throw Object.assign(new Error('abo'), { art: 'geraet', grund: e?.name }); });
      try { await ruf('POST', '/push', { endpoint: s.endpoint }); } catch (e) { await s.unsubscribe().catch(() => {}); throw e; }
      // Eingeschaltet ist es jetzt. Scheitert nur die Test-Nachricht, ist das kein Fehler beim Einschalten
      try { return (await ruf('POST', '/push/test', {})).n; } catch (_) { return 0; }
    },
    async pushAus() {
      const s = await abo();
      // Kennt der Server das Gerät nicht mehr, sind die Erinnerungen aus, auch wenn der Browser sein Abo nicht löst
      if (s) { await ruf('DELETE', '/push', { endpoint: s.endpoint }); await s.unsubscribe().catch(() => {}); }
    },
  };
})();
