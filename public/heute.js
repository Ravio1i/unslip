// „Heute“ und das Ende einer Einheit (Issue 31): Regeln, die nur Tipparbeit sparen. Reine Funktionen ohne Browser.
// Keine Frage fällt weg: Der Knopf „Wie um 08:13 …“ speichert nach einem ausdrücklichen Tipp einen neuen Eintrag mit
// denselben Werten. Angeboten wird er nur, wenn nichts dagegen spricht (siehe wieEben). Welche Einheit passt, entscheidet
// weiter app.js aus den festen Regeln (ADR-0007).
globalThis.Heute = (() => {
  // So lange gilt ein Eintrag als frisch: Dann startet die Einheit ohne neue Frage (wie bisher)
  const FRISCH = 15 * 6e4, NERV = ['taub', 'schwach'];
  // Die sanfte Prüfung vor einer Einheit: stark, oder es zieht bis Wade oder Fuß (weit >= 3), und die Einheit ist nicht nur Sanftes
  const sanft = (lv, weit, ids, sanfte) => (lv == 'stark' || lv != 'keine' && weit >= 3) && !ids.every(x => sanfte.includes(x));
  // Darf „Wie um …: … Starten“ angeboten werden? Nur für einen älteren Eintrag mit vollständigen Werten, ohne Taubheit oder
  // Schwäche (die fragt die App eigens nach) und nur, wenn die sanfte Prüfung nichts zu sagen hätte. Sonst bleibt die Frage.
  const wieEben = ({ alter, lv, weit, stellen = [], ids, sanfte }) => alter >= FRISCH && !!lv && (lv == 'keine' || weit != null)
    && !stellen.some(s => NERV.includes(s.a)) && !sanft(lv, weit ?? 0, ids, sanfte);
  // Der neue Eintrag mit denselben Werten. Notiz und Uhrzeit des alten bleiben beim alten
  const kopie = (l, lv, reach, t) => ({ kind: 'pain', t, level: lv, reach: lv == 'keine' ? 'ruecken' : reach, places: lv == 'keine' ? [] : l.places || [],
    ...(l.stellen ? { stellen: l.stellen } : {}), ...(l.krib ? { krib: l.krib } : {}) });
  // Was nach der Einheit noch fehlt, in den Worten der Überschriften. Leer heißt: Speichern geht
  const fehlt = (f, mitLast) => [!f.lv && 'Wie stark', f.lv && f.lv != 'keine' && !f.dir && 'Seit dem letzten Mal', mitLast && !f.last && 'Wie anstrengend'].filter(Boolean);
  // Geht es nach dem Speichern ohne die Seite „Gut gemacht“ zurück auf „Heute“? Nur, wenn dort nichts stünde, was man lesen muss
  const direkt = ({ schlecht, test, unklar, leise, nerv }) => !(schlecht || test || unklar || leise || nerv);
  // Woran der Knopf „Wie um …“ seinen Eintrag wiedererkennt: Uhrzeit und alles, was der Tipp kopieren würde (Stärke, wie weit,
  // Stellen, Kribbeln). Eine Berichtigung behält die Uhrzeit, ändert aber die Werte. Kurz gehalten als Prüfsumme
  const marke = (l, lv, reach) => { const { t, ...w } = kopie(l, lv, reach, ''); let h = 5381; for (const c of JSON.stringify(w)) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return l.t + '|' + h.toString(36); };
  // Der Titel des Fensters nennt die Seite (Issue 33): „Verlauf · Unslip“, ohne Überschrift nur „Unslip“
  const titel = h => { const t = (h || '').replace(/\s+/g, ' ').trim(); return t && t != 'Unslip' ? t + ' · Unslip' : 'Unslip'; };
  // Zurück aus dem Profil: in den Bereich, aus dem man kam. Unbekanntes führt zu Heute
  const profilZurueck = von => ['heute', 'uebungen', 'verlauf', 'wissen'].includes(von) ? von : 'heute';
  // Die erste gelesene Version gilt als Stand der offenen App. Liefert der Server später eine andere, ist eine neue da
  const versStand = (vers, gelesen) => {
    const v = typeof gelesen == 'string' && /^[\w.+-]{1,40}$/.test(gelesen) ? gelesen : '';
    return !v ? { vers, neu: '' } : !vers ? { vers: v, neu: '' } : { vers, neu: v == vers ? '' : v };
  };
  // „Verwerfen“ mit Rückgängig (Issue 34): Der gemerkte Stand der Einheit bleibt so lange im Speicher der Seite, wie die
  // Meldung steht. Zurückgeholt liegt die Einheit wieder als unterbrochen auf „Heute“. Ein Test hat keinen Stand und kein Zurück
  const HOLBAR = 10e3;
  const verworfen = (roh, jetzt) => typeof roh == 'string' && roh ? { roh, t: jetzt } : null;
  const holbar = (v, jetzt) => !!v && jetzt - v.t >= 0 && jetzt - v.t < HOLBAR;
  // Adressen, die ein Neuladen überstehen (Issue 34): #uebung/<id>, #auswahl/<einheit>, #einheit/<eigene Einheit>.
  // ORT_TEIL sagt, welches Feld des Zustands zur Seite gehört. Alles andere ist nur der Name der Seite
  const ORT_TEIL = { uebung: 'ex', gymex: 'ex', auswahl: 'r', einheit: 'e' }, KENNUNG = /^[A-Za-z0-9_-]{1,40}$/;
  const ort = hash => { const m = /^#?([a-z]+)(?:\/([A-Za-z0-9_-]{1,40}))?$/.exec(typeof hash == 'string' ? hash : ''); return m ? { n: m[1], id: m[2] || '' } : { n: '', id: '' }; };
  const adresse = (n, zustand) => { const k = Object.hasOwn(ORT_TEIL, n) ? ORT_TEIL[n] : '', id = k && zustand ? zustand[k] : ''; return typeof id == 'string' && KENNUNG.test(id) ? n + '/' + id : n; };
  // Der Weg durch die App als Liste von Adressen: Zurück im Browser nimmt den letzten Schritt weg, alles andere hängt einen an.
  // Führt ein Knopf dorthin, wo man gerade herkam, geht er im Verlauf zurück, statt einen Kreis zu bauen
  const schritt = (weg, a, ersetzt) => { const w = weg.slice(-30); if (w.at(-1) === a) return w; if (ersetzt && w.length) return [...w.slice(0, -1), a]; return w.length > 1 && w.at(-2) === a ? w.slice(0, -1) : [...w, a]; };
  const gehtZurueck = (weg, a) => weg.length > 1 && weg.at(-2) === a;
  // Zwei Spalten am großen Bildschirm (Issue 34): Eine Seite setzt SPALTE an die Stelle, an der die rechte Spalte beginnt.
  // Genau eine Marke teilt, sonst bleibt die Seite, wie sie ist. Am Handy sind die beiden Hälften unsichtbar (display:contents)
  const SPALTE = '<!--spalte-->';
  const spalten = html => { const t = String(html).split(SPALTE); return t.length == 2 && t[0].trim() && t[1].trim() ? `<div class="sp">${t[0]}</div><div class="sp">${t[1]}</div>` : t.join(''); };
  // Tasten im Player (Issue 34). Gibt den Knopf zurück, den die Taste drückt: pp Pause und Weiter, pw und pv nächste und
  // vorige Übung, px „Einheit beenden?“. Ist die Frage offen, gilt nur Escape, und es macht weiter. Die Leertaste auf einem
  // Knopf gehört dem Knopf, gehaltene Tasten und Kürzel des Browsers zählen nicht
  const taste = (e, { frage, aufKnopf }) => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return null;
    if (frage) return e.key == 'Escape' ? 'weiter' : null;
    return e.key == ' ' ? (aufKnopf ? null : 'pp') : { ArrowRight: 'pw', ArrowLeft: 'pv', Escape: 'px' }[e.key] || null;
  };
  // „Als App installieren“ (Issue 41): nie an der Tür, einmal nach der ersten fertigen Einheit, immer im Profil.
  // Der Weg: 'frage', wenn der Browser den Dialog selbst anbietet, 'iphone' für die zwei Schritte über „Teilen“
  // (ein iPad meldet sich als Mac mit Fingern), sonst ''.
  const einbauWeg = (hatFrage, ua, finger) => hatFrage ? 'frage' : /iPhone|iPad|iPod/.test(ua || '') || /Macintosh/.test(ua || '') && finger > 1 ? 'iphone' : '';
  // Die Karte auf „Heute“: nur mit einem Weg, nicht in der installierten App, nicht nach „Jetzt nicht“ und erst,
  // wenn eine Einheit fertig ist.
  const einbauZeigen = (weg, installiert, zu, einheiten) => !!weg && !installiert && !zu && einheiten > 0;
  // Der erste Erfolg: fertige Einheiten. Eine wegen Schmerz abgebrochene (stop) zählt nicht, dann passt die Karte nicht.
  const einbauErfolge = rows => (rows || []).filter(r => r.kind == 'session' && !r.stop).length;
  return { einbauWeg, einbauZeigen, einbauErfolge, FRISCH, sanft, wieEben, kopie, fehlt, direkt, marke, titel, taste, profilZurueck, versStand, verworfen, holbar, ORT_TEIL, ort, adresse, schritt, gehtZurueck, SPALTE, spalten };
})();
