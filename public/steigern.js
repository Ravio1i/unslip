// Wann wird eine Übung schwerer, wann wieder leichter? Nur Rechnen, kein Bildschirm, damit es testbar bleibt.
// Eine Dosis ist {halt, mal} oder bei Gewichten {kg, mal, saetze}. Erst mehr Wiederholungen, dann
// länger halten oder mehr Gewicht und dafür wieder weniger Wiederholungen.
globalThis.Steigern = (() => {
  const TAG = 864e5;
  // Grenzen: mal und halt je [Start, Ende], hs = Sekunden pro Stufe, kg = kleinster Gewichtssprung.
  // 10 Mal 10 Sekunden und 40 Sekunden Plank sind die Aufstiegsziele im Protokoll von Mass General Brigham.
  const halten = { mal: [8, 10], halt: [6, 10], hs: 2 }, zaehlen = { mal: [8, 14] };
  const ZIEL = {
    tief: halten, bruecke: halten, vier: halten, muschel: halten,
    baer: { mal: [6, 10], halt: [5, 10], hs: 1 }, copen: { mal: [5, 9], halt: [5, 10], hs: 1 },
    plank: { mal: [3, 3], halt: [15, 40], hs: 5 }, seitstuetz: { mal: [3, 3], halt: [10, 40], hs: 5 },
    bug: zaehlen, seit: zaehlen, liege: zaehlen,
    vierstand: halten, stufe: zaehlen, hinge: zaehlen, ausfall: zaehlen, wandstuetz: { mal: [10, 16] },
    wandsitz: { mal: [8, 10], halt: [5, 10], hs: 1 }, bruecke1: { mal: [6, 10], halt: [5, 10], hs: 1 }, einbein: { mal: [3, 3], halt: [15, 30], hs: 5 },
    standwaage: { mal: [6, 10] }, seitbein: { mal: [6, 10] }, cossack: { mal: [6, 10] }, drehaus: { mal: [6, 10] },
    rueckenw: { mal: [8, 10], halt: [5, 10], hs: 1 }, rueckenbrust: { mal: [8, 10], halt: [3, 8], hs: 1 }, beinhoch: zaehlen, kniehoch: zaehlen, donkey: { mal: [10, 16] }, beinseit: { mal: [10, 16] }, beuge: { mal: [10, 16] }, seitschritt: { mal: [10, 16] },
    marsch: { mal: [10, 16] }, bruckmarsch: { mal: [6, 10] }, plankknie: { mal: [6, 8], halt: [8, 10], hs: 1 }, seitknie: { mal: [5, 7], halt: [8, 10], hs: 1 }, curl: { mal: [3, 5], halt: [8, 10], hs: 1 }, superman: { mal: [6, 10], halt: [3, 6], hs: 1 },
    // Sprünge steigert die App absichtlich nicht von selbst
  };
  const REGEL = { gut: 3, abstand: 7, zwischen: 2, ruhe: 7, frisch: 7, pause: 14, lang: 28 };
  const LV = { keine: 0, leicht: 1, mittel: 2, stark: 3 }, RE = ['ruecken', 'po', 'ober', 'wade', 'fuss'];
  const PM = { ruecken: 0, huefte: 1, po: 1, leiste: 1, ohinten: 2, wade: 3, fuss: 4 };
  const T = r => Date.parse(r.t), tag = t => tagT(t);
  const FELD = ['halt', 'mal', 'kg', 'saetze'];
  const dosis = e => Object.fromEntries(FELD.filter(k => e[k] != null).map(k => [k, e[k]]));
  const gleich = (a, b) => !!a && !!b && FELD.every(k => a[k] == b[k]);

  // Ist der kleinste Sprung mehr als 10 Prozent, erst noch 3 Wiederholungen mehr sammeln
  const oben = (d, z) => z.mal[1] + (z.kg && d.kg > 0 && z.kg / d.kg > .1 ? 3 : 0);
  function hoch(d, z) {
    if (z.kg && !(d.kg > 0)) return null; // Startgewicht trägt man selbst ein
    if (d.mal < oben(d, z)) return { ...d, mal: Math.min(oben(d, z), d.mal + (z.kg ? 1 : 2)) };
    if (z.kg) return { ...d, kg: +(d.kg + z.kg).toFixed(2), mal: z.mal[0] };
    if (z.halt && d.halt < z.halt[1]) return { ...d, halt: Math.min(z.halt[1], d.halt + z.hs), mal: z.mal[0] };
    return null;
  }
  function runter(d, z) {
    if (z.kg) {
      if (d.kg > z.kg) return { ...d, kg: +(d.kg - z.kg).toFixed(2), mal: Math.min(d.mal, z.mal[0]) };
      return d.mal > z.mal[0] ? { ...d, mal: z.mal[0] } : null;
    }
    if (d.mal > z.mal[0]) return { ...d, mal: Math.max(z.mal[0], d.mal - 2) };
    if (z.halt && d.halt > z.halt[0]) return { ...d, halt: Math.max(z.halt[0], d.halt - z.hs), mal: z.mal[1] };
    return null;
  }
  function anfang(d, z) {
    const n = { ...d, mal: Math.min(d.mal, z.mal[0]) };
    if (z.halt) n.halt = Math.min(d.halt, z.halt[0]);
    if (z.kg && d.kg > 0) n.kg = Math.max(Math.min(d.kg, z.kg), Math.floor(d.kg / 2 / z.kg) * z.kg);
    return gleich(n, d) ? null : n;
  }

  // Alle Angaben zum Befinden als [Zeit, Stärke, Reichweite], älteste zuerst
  const stufe = r => r.level ? LV[r.level] : r.num > 6.6 ? 3 : r.num > 3.3 ? 2 : r.num > 0 ? 1 : r.num == null ? null : 0;
  const weit = r => { const z = zug(r); return r.krib ? Math.max(z ?? 0, RE.indexOf(r.krib)) : z; };
  const zug = r => r.reach ? RE.indexOf(r.reach) : r.places?.length ? Math.max(...r.places.map(p => PM[p] ?? 0)) : null;
  // Einmal je Datenstand rechnen: Bei vielen Einträgen wird die Seite sonst zäh
  const merk = new WeakMap(), T0 = new Map();
  const tagT = t => { let x = T0.get(t); if (!x) { if (T0.size > 2e4) T0.clear(); T0.set(t, x = new Date(t).toDateString()); } return x; };
  function lage(rows) {
    let o = merk.get(rows);
    if (!o || o.n !== rows.length) {
      const W = rechne(rows), je = new Map();
      for (const w of W) { const k = tagT(w[0]); (je.get(k) || je.set(k, []).get(k)).push(w); }
      o = { n: rows.length, W, je, nacht: rows.filter(r => r.kind == 'night' && r.level == 'stark').map(T) };
      merk.set(rows, o);
    }
    return o;
  }
  const werte = rows => lage(rows).W;
  const rechne = rows => rows.flatMap(r => r.kind == 'pain' ? [[T(r), stufe(r), weit(r)]]
    : r.kind == 'session' ? [r.after, r.later].filter(a => a && !(a.dir == 'weissnicht' && !(LV[a.lv] > 1))).map(a => [Date.parse(a.t), LV[a.lv] ?? null, null]) : [])
    .filter(w => w[1] != null || w[2] != null).sort((a, b) => a[0] - b[0]);
  const schlecht = r => !!r.stop || [r.after, r.later].some(a => a && (a.dir == 'raus' || a.dir == 'schlechter' || a.lv == 'stark'));
  // Die letzte Antwort war „Weiß nicht“: kein guter Tag, aber auch kein schlechter
  const unklar = r => (r.later?.dir ?? r.after?.dir) == 'weissnicht';
  const mehr = (a, b) => a[1] != null && b[1] != null && a[1] > b[1] || a[2] != null && b[2] != null && a[2] > b[2];

  // true = am Folgetag nicht schlimmer, false = schlimmer, null = noch keine Angabe
  function folgetag(r, W, rows) {
    const t = T(r), { je, nacht } = lage(rows), folge = [1, 2].map(n => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return je.get(tag(+d)) || []; });
    const da = folge.flat().find(w => w[0] < t + 2 * TAG);
    if (nacht.some(n => n > t && n < t + 1.5 * TAG)) return false;
    if (!da) return null;
    // Morgens tut es oft mehr weh als abends, darum Tagesbeginn mit Tagesbeginn vergleichen
    const vorher = (je.get(tag(t)) || []).find(w => w[0] <= t);
    return vorher ? !mehr(da, vorher) : da[1] == null || da[1] <= 1;
  }
  const imLauf = (r, id) => r.kind == 'session' && (r.done || []).includes(id);

  // Darf gerade überhaupt etwas schwerer werden? Liefert den Grund, wenn nicht.
  function sperre(rows, jetzt) {
    const W = werte(rows).filter(w => w[0] > jetzt - REGEL.ruhe * TAG), letzt = W[W.length - 1];
    if (W.some(w => w[2] >= 3)) return 'In den letzten 7 Tagen zog es bis unter das Knie.';
    if (W.some(w => w[1] == 3)) return 'In den letzten 7 Tagen war es stark.';
    if (lage(rows).nacht.some(t => t > jetzt - REGEL.ruhe * TAG)) return 'In den letzten 7 Tagen war eine Nacht stark.';
    if (rows.some(r => r.kind == 'session' && T(r) > jetzt - REGEL.ruhe * TAG && schlecht(r))) return 'In den letzten 7 Tagen hat eine Einheit nicht gutgetan.';
    if (!letzt || letzt[1] == null) return 'Es fehlt eine aktuelle Angabe, wie es dir geht.';
    if (letzt[1] > 1) return 'Zuletzt war es mehr als leicht.';
    if (letzt[2] >= 2) return 'Zuletzt zog es bis in den Oberschenkel.';
    return '';
  }

  // Stand einer Übung. st = gemerkter Stand aller Übungen {id: {t, hoch, nein}}.
  // erlaubt kommt von der Phase: {hoch, gewicht, grund, rueckfall}. rueckfall = seit wann zurückgestuft
  // Eigene Übungen (Gym) bringen ihre Grenzen selbst mit: steig: {mal: [8, 12], kg: 2.5}
  function stand(id, e, { rows, st = {}, jetzt = Date.now(), erlaubt = {}, z = ZIEL[id] || e.steig }) {
    if (!z) return null;
    const d = dosis(e), m = st[id] || {}, W = werte(rows), ab = Date.parse(m.t) || 0;
    const L = rows.filter(r => imLauf(r, id)).sort((a, b) => T(b) - T(a)), letzte = L[0];
    const neu = hoch(d, z), aus = { art: '', dosis: d, neu, gut: 0, noetig: REGEL.gut, grund: '' };

    // Zurück: Übung abgebrochen, oder sie wurde gerade erst schwerer und danach ging es schlechter
    const frisch = m.hoch && jetzt - Date.parse(m.hoch) < (REGEL.frisch + 2) * TAG;
    const anlass = L.find(r => T(r) > ab && (r.stop == id || frisch && (schlecht(r) || folgetag(r, W, rows) === false)));
    if (anlass) {
      const n = runter(d, z);
      if (n) return { ...aus, art: 'runter', neu: n, grund: anlass.stop == id ? 'Du hast die Übung abgebrochen.' : 'Nach der letzten Steigerung ging es dir schlechter.' };
    }
    const her = letzte ? jetzt - Math.max(T(letzte), ab) : 0;
    if (her > REGEL.pause * TAG) {
      const n = her > REGEL.lang * TAG ? anfang(d, z) : runter(d, z);
      if (n) return { ...aus, art: 'runter', neu: n, grund: `Die letzte Einheit damit ist ${Math.floor((jetzt - T(letzte)) / TAG)} Tage her.` };
    }

    const rf = Date.parse(erlaubt.rueckfall) || 0;
    if (letzte && rf > ab && rf > T(letzte)) {
      const n = runter(d, z);
      if (n) return { ...aus, art: 'runter', neu: n, grund: 'Es ging dir zuletzt schlechter.' };
    }

    // Gute Tage am Stück mit genau dieser Dosis
    const tage = new Set();
    for (const r of L) {
      if (T(r) < jetzt - 6 * 7 * TAG || r.dosis && !r.dosis[id] || r.offen && !r.stop) continue; // übersprungen oder ohne Antwort zählt nicht, schadet aber auch nicht
      if (!r.dosis || !gleich(r.dosis[id], d)) break;
      const f = folgetag(r, W, rows), a = r.after || {}, last = r.last?.[id] ?? a.last; // im Gym wird die Anstrengung pro Übung gefragt
      if (schlecht(r) || f === false || last == 'schwer' || z.kg && last != 'leicht') break;
      if (unklar(r)) continue;
      const davor = (lage(rows).je.get(tag(T(r))) || []).filter(w => w[0] < T(r)).pop();
      // Ein eigener Eintrag nach der Einheit zählt wie die Antwort auf „Wie ist es jetzt?“
      const nach = Date.parse(a.t) + 6e5, selbst = r.later ? null : rows.filter(p => p.kind == 'pain' && T(p) >= nach && T(p) < nach + 4 * 36e5).sort((x, y) => T(x) - T(y))[0];
      if ([a, r.later, selbst && { lv: selbst.level }].some(x => x && davor && davor[1] != null && LV[x.lv] > davor[1])) break;
      if (f) tage.add(tag(T(r)));
    }
    aus.gut = Math.min(tage.size, REGEL.gut);
    if (!neu) return { ...aus, art: 'ziel' };
    const zu = z.kg && erlaubt.gewicht === false || erlaubt.hoch === false ? erlaubt.grund || 'In deiner Phase wird noch nichts schwerer.' : sperre(rows, jetzt);
    if (zu) return { ...aus, art: 'sperre', grund: zu };
    if (aus.gut < REGEL.gut) return aus;
    const seit = k => jetzt - (Date.parse(k) || 0);
    if (seit(m.hoch) < REGEL.abstand * TAG || seit(m.nein) < REGEL.abstand * TAG) return aus;
    if (Object.values(st).some(o => o && seit(o.hoch) < REGEL.zwischen * TAG)) return aus;
    return { ...aus, art: 'hoch', grund: `${REGEL.gut} gute Tage damit, auch am Tag danach nicht schlimmer.` };
  }
  const text = d => [d.kg != null && String(d.kg).replace('.', ',') + ' kg', d.saetze && d.saetze + ' Sätze', d.halt > 3 && d.halt + ' Sek. halten', d.mal + ' Mal'].filter(Boolean).join(', ');
  return { ZIEL, REGEL, dosis, hoch, runter, anfang, sperre, stand, text };
})();
