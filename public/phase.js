// In welcher Phase ist die Person gerade? Reine Funktionen ohne Browser, damit alles testbar bleibt.
// Gespeichert wird nur meta/phase = {p, seit, wie, frage}. Hoch geht es nur mit Bestätigung, zurück von selbst.
// Die Phasen lehnen sich an Klinikprotokolle an (Mass General Brigham, VanGelder 2013). Die Schwellen in Tagen
// und die Zuordnung einzelner Übungen sind eine vorsichtige eigene Festlegung, kein geprüfter Standard.
globalThis.Phase = (() => {
  const IDS = ['beruhigen', 'erholen', 'aufbauen', 'stabil'], TAG = 864e5;
  const INFO = {
    beruhigen: { nr: 1, n: 'Beruhigen', en: 'Inflammation', d: 'Reiz senken, in Bewegung bleiben', ziel: 'Der Schmerz soll nachlassen und sich aus dem Bein Richtung Rücken zurückziehen.', tun: 'Gehen, sanfte Rückbeuge, oft die Haltung wechseln. Nicht steigern, nichts erzwingen.' },
    erholen: { nr: 2, n: 'Erholen', en: 'Recovery', d: 'Beweglich werden, erste Kraft', ziel: 'Alltag und Sitzen gehen wieder leichter, das Bein bleibt ruhig.', tun: 'Hüfte und Nerv bewegen, Bauch und Po ohne Gewicht kräftigen. Erst länger oder öfter. Im Gym nur sehr leichtes Gewicht, angelehnt im Sitzen.' },
    aufbauen: { nr: 3, n: 'Aufbauen', en: 'Build', d: 'Kraft und Belastung steigern', ziel: 'Rücken, Po und Rumpf halten mehr aus.', tun: 'Schwerere Übungen und langsam Gewicht dazu, immer nur eine Sache auf einmal.' },
    stabil: { nr: 4, n: 'Stabil bleiben', en: 'Maintain', d: 'Kraft halten, Rückfall vorbeugen', ziel: 'Alles machen, was du magst, und dranbleiben.', tun: 'Regelmäßig kräftigen, auch wenn nichts wehtut. Bei langen Fahrten Pausen einplanen.' },
  };
  // Ab welcher Phase eine Übung oder Einheit vorgeschlagen wird
  const UEBUNG = { gehen: 1, spazieren: 1, bein: 1, bauch: 1, stuetz: 1, cobra: 1, rueck: 1, schwing: 1, tief: 1, muschel: 1,
    katze: 2, po: 2, nerv: 2, knie: 2, bruecke: 2, vier: 2, bug: 2, seit: 2, aussen: 2,
    twist: 3, neunzig: 3, baer: 3, plank: 3, seitstuetz: 3, copen: 3, liege: 3, taube: 3, frosch: 3,
    sitzauf: 1, sitzpo: 1, fuesse: 1, entlasten: 1, aufstehen: 2, sitzmarsch: 2,
    becken: 1, huefte: 1, atmen: 1, knierollen: 2, child: 2, puppy: 2,
    bauchkissen: 1, fersen: 1, armheben: 1, knieauf: 1,
    oeffnen: 2, hueftbeuger: 2, quadri: 2, vierinnen: 2, wandsitz: 2, stufe: 2, wandstuetz: 2, vierstand: 2, tandem: 2,
    hinge: 3, ausfall: 3, bruecke1: 3, einbein: 3, schwimmer: 3, wade: 3,
    standwaage: 4, seitbein: 4, cossack: 4, baergang: 4, drehaus: 4,
    stufenlage: 1, posatz: 1,
    marsch: 2, donkey: 2, beinhoch: 2, rueckenw: 2, kniehoch: 2, beinseit: 2, schwingseit: 2, kreis: 2, marschstand: 2,
    hueftcar: 3, rueckenbrust: 3, beuge: 3, seitschritt: 3, bruckmarsch: 3, plankknie: 3, seitknie: 3, curl: 3, hamstring: 3,
    superman: 4, neunzigfrei: 4, fallbeuge: 4, pogo: 4, sprung: 4,
    testrueck: 1, testrechts: 1, testlinks: 1, testbeide: 2, testvor: 2, jefferson: 3 };
  const RUNDE = { ruhig: 1, locker: 1, spazieren: 1, unterwegs: 1, buero: 1, sitzen: 1, abend: 1, bett: 1, gut: 1, beweglich: 2, kraft: 2, rumpf: 3,
    sanft: 1, dehnen: 2, stehen: 2, beine: 3, mobil: 3, ganz: 4, kurz: 4,
    entspannen: 1, ruecken: 2, hueftpo: 2, hueftmobil: 3, halten: 3, beine2: 3, springen: 4,
    // Lange Einheiten zum Selbstwählen, nicht im Wechsel auf „Heute“: Dort macht der Regler sie länger
    sanftlang: 1, beweglang: 2, rundlang: 2, kraftlang: 3, mobillang: 3, ganzlang: 4 };
  // Einheiten mit demselben Zweck wechseln sich auf „Heute“ ab, je nach Phase. Bei Kraft höchstens drei, damit jede Übung
  // oft genug drankommt und die Steigerung nicht wegen langer Pause zurückgeht. Eigene Festlegung
  const ABWECHSELN = { locker: { 1: ['locker', 'sanft'] }, beweglich: { 2: ['beweglich', 'dehnen'], 3: ['beweglich', 'dehnen', 'mobil', 'hueftmobil'] },
    kraft: { 2: ['kraft', 'stehen', 'ruecken'], 3: ['kraft', 'rumpf', 'beine'], 4: ['rumpf', 'beine', 'ganz'] } };
  const KRAFTRUNDEN = ['kraft', 'rumpf', 'stehen', 'beine', 'ganz', 'kurz', 'ruecken', 'hueftpo', 'halten', 'beine2', 'springen', 'rundlang', 'kraftlang', 'ganzlang'];
  const familie = k => [...new Set([k, ...Object.values(ABWECHSELN).map(s => Object.values(s).flat()).filter(l => l.includes(k)).flat()])];
  /* Welche Einheit ist im Wechsel dran? Die, deren letztes Mal am längsten her ist. Was in den letzten Stunden war (frisch), zählt
     nicht mit, sonst käme direkt danach schon die nächste. Zieht es weiter ins Bein, bleibt es bei der bekannten Einheit */
  function wechsel(k, { rows, p, zug = 0, ms = Date.now(), frisch = 0, geht = () => true }) {
    const s = ABWECHSELN[k], n = IDS.indexOf(p) + 1; if (!s || zug >= (k === 'locker' ? 3 : 2)) return k;
    const l = (s[Object.keys(s).filter(x => x <= n).pop()] || []).filter(geht);
    const zuletzt = x => Math.max(0, ...rows.filter(r => r.kind === 'session' && r.r === x).map(r => Date.parse(r.t)).filter(t => t <= ms - frisch));
    return l.length ? l.reduce((a, b) => zuletzt(b) < zuletzt(a) ? b : a) : k;
  }
  const STEIGERN = { beruhigen: 'nein', erholen: 'dauer', aufbauen: 'last', stabil: 'last' };
  // Was in den Einträgen stehen muss, bevor die App den nächsten Schritt anbietet
  const HOCH = {
    beruhigen: { mind: 0, fenster: 4, tage: 3, max: 2, ausn: 0, zug: 2, runden: 0, selbst: ['Liegen, Umdrehen und Stehen gehen mit wenig Beschwerden.', 'Unterhalb vom Knie tut nichts mehr weh.'] },
    erholen: { mind: 14, fenster: 14, tage: 10, max: 1, ausn: 2, zug: 1, runden: 4, selbst: ['Ich kann 20 Minuten sitzen, mit wenig oder ohne Beschwerden.', 'Ich kann mich vorbeugen, ohne dass es ins Bein zieht.'] },
    aufbauen: { mind: 28, fenster: 28, tage: 18, max: 1, ausn: 2, zug: 1, runden: 8, selbst: ['30 Minuten sitzen und 30 Minuten gehen sind kein Problem.', 'Ich halte Unterarmstütz und Seitstütz je 40 Sekunden sauber.', 'Beim Vorbeugen zieht nichts ins Bein.'] },
  };
  // Eigene Einheiten und solche mit gewählter Dauer (dauer.js) zählen auch, aber nur mit Übungen, die sonst in diesen Einheiten vorkommen
  const ZAEHLT = ['beweglich', 'dehnen', 'mobil', 'hueftmobil', 'beweglang', 'mobillang', ...KRAFTRUNDEN, 'gym'], ZU_SANFT = ['aufstehen', 'sitzmarsch', 'knierollen', 'child', 'puppy', 'kreis', 'schwingseit', 'marschstand'], eigen = r => String(r.r).startsWith('e-') || !!r.dauer;
  const LV = { keine: 0, leicht: 1, mittel: 2, stark: 3 }, RE = ['ruecken', 'po', 'ober', 'wade', 'fuss'];
  const ORT = { ruecken: 0, huefte: 1, po: 1, leiste: 1, ohinten: 2, wade: 3, fuss: 4 };
  const anfang = ms => new Date(ms).setHours(0, 0, 0, 0);
  const vorTagen = (ms, n) => { const d = new Date(anfang(ms)); d.setDate(d.getDate() - n); return +d; };

  // Jeder Eintrag wird zu Messpunkten {t, l Stärke 0-3, z Zug 0-4, raus}
  // Kribbeln kommt vom selben Nerv und zählt wie ein Zug ins Bein, auch wenn nichts wehtut
  const mitKrib = (r, z) => Math.max(z, RE.indexOf(r.krib));
  function punkte(rows) {
    const aus = [];
    for (const r of rows) {
      if (r.kind === 'pain') {
        const l = r.level ? LV[r.level] : r.num != null ? (r.num > 6.6 ? 3 : r.num > 3.3 ? 2 : r.num > 0 ? 1 : 0) : null;
        const z = r.reach ? RE.indexOf(r.reach) : r.places?.length ? Math.max(...r.places.map(p => ORT[p] ?? 0)) : 0;
        if (l != null) aus.push({ t: Date.parse(r.t), l, z: mitKrib(r, l ? z : 0) });
      } else if (r.kind === 'night') { if (r.level in LV) aus.push({ t: Date.parse(r.t), l: LV[r.level], z: mitKrib(r, LV[r.level] && r.reach ? RE.indexOf(r.reach) : 0) }); }
      // „Weiß nicht“ zählt nur, wenn Stärke oder Stelle für sich schon ein Warnsignal sind, nie als gutes Zeichen
      else if (r.kind === 'session') for (const a of [r.after, r.later]) if (a && a.lv in LV && !(a.dir === 'weissnicht' && LV[a.lv] < 2 && !(RE.indexOf(a.reach) > 1))) aus.push({ t: Date.parse(a.t || r.t), l: LV[a.lv], z: mitKrib(a, LV[a.lv] && a.reach ? RE.indexOf(a.reach) : 0), raus: a.dir === 'raus' });
      // Der Knopf „Zieht ins Bein“ zählt immer, auch ohne oder trotz der Antwort danach
      if (r.kind === 'session' && r.stop) aus.push({ t: Date.parse(r.t), l: 0, z: 0, raus: true });
    }
    return aus;
  }
  // Alarm: stark, bis Wade oder Fuß, oder nach einer Einheit weiter ins Bein
  const alarm = p => p.l === 3 || p.z >= 3 || !!p.raus;
  function tage(rows, ab, ms) {
    const m = new Map();
    for (const p of punkte(rows)) {
      if (!(p.t >= ab && p.t <= ms + 6e4)) continue;
      const k = anfang(p.t), d = m.get(k) || { t: k, l: 0, z: 0, alarm: false };
      d.l = Math.max(d.l, p.l); d.z = Math.max(d.z, p.z); d.alarm ||= alarm(p); m.set(k, d);
    }
    return [...m.values()];
  }
  function zurueck(rows, g, ms) {
    if (g.p === 'beruhigen') return null;
    const seit = Date.parse(g.seit), d = n => tage(rows, Math.max(seit, vorTagen(ms, n - 1)), ms);
    if (d(3).filter(x => x.alarm).length >= 2) return { p: 'beruhigen', grund: 'An zwei von drei Tagen war es stark, zog weit ins Bein oder wurde bei einer Übung schlechter.' };
    if (g.p !== 'erholen' && d(5).filter(x => x.l >= 2 || x.z >= 2).length >= 3) return { p: 'erholen', grund: 'An drei von fünf Tagen war es mittel oder zog ins Bein.' };
    return null;
  }
  function hoch(rows, g, ms) {
    const h = HOCH[g.p]; if (!h) return null;
    const seit = Date.parse(g.seit), ab = Math.max(seit, vorTagen(ms, h.fenster - 1)), d = tage(rows, ab, ms), offen = [];
    const schlecht = d.some(x => x.alarm || x.z > h.zug) || d.filter(x => x.l > h.max).length > h.ausn;
    const da = d.length, warte = Math.ceil(h.mind - (anfang(ms) - anfang(seit)) / TAG);
    // Wurde es nach einer Einheit schlechter, zählt sie nicht, und der Aufstieg wartet heute und morgen
    const mies = r => r.kind === 'session' && [r.after, r.later].some(a => a && a.dir === 'schlechter');
    // Nur echte Einheiten mit gemachten Übungen, höchstens eine pro Tag
    const n = new Set(rows.filter(r => r.kind === 'session' && (ZAEHLT.includes(r.r) || eigen(r)) && r.after && !r.stop && (r.later?.dir ?? r.after.dir) !== 'weissnicht' && !mies(r) && Date.parse(r.t) >= ab
      && (r.dosis && r.r !== 'gym' ? Object.keys(r.dosis) : r.done || []).some(x => (UEBUNG[x] ?? 2) >= 2 && !(eigen(r) && ZU_SANFT.includes(x)))).map(r => anfang(Date.parse(r.t)))).size;
    if (schlecht) offen.push(g.p === 'beruhigen' ? 'ein paar Tage ohne starken Schmerz und ohne Zug bis Wade oder Fuß' : 'höchstens leichter Schmerz und kein Zug ins Bein');
    if (rows.some(r => mies(r) && Date.parse(r.t) >= vorTagen(ms, 1))) offen.push('zwei Tage, an denen es nach keiner Einheit schlechter wird');
    if (warte > 0) offen.push(warte === 1 ? 'noch 1 Tag Zeit' : `noch ${warte} Tage Zeit`);
    if (da < h.tage) offen.push(`Einträge an ${h.tage} von ${h.fenster} Tagen (bisher ${da})`);
    if (n < h.runden) offen.push(`an ${h.runden} Tagen eine Einheit für Beweglichkeit, Kraft oder Gym (bisher ${n})`);
    return { p: IDS[IDS.indexOf(g.p) + 1], ok: !offen.length, offen, selbst: h.selbst };
  }
  // Der NHS rät zur Praxis, wenn es nach einigen Wochen nicht besser wird. Vier Wochen sind eine eigene Festlegung
  function stillstand(rows, g, ms) {
    if (g && IDS.indexOf(g.p) > 1 || ms - (Date.parse(g?.still) || 0) < 14 * TAG) return false;
    const erster = Math.min(...rows.map(r => Date.parse(r.t))), seit = Math.max(Date.parse(g?.seit) || 0, erster);
    return ms - seit >= 28 * TAG && tage(rows, vorTagen(ms, 6), ms).filter(x => x.l > 0).length >= 3;
  }
  /* Liefert den Stand einer Person:
     p       gültige Phase (Rückfall schon eingerechnet)
     heute   Phase, nach der heute vorgeschlagen und gesteigert wird. Ein Alarm setzt sie für 24 Stunden auf "beruhigen"
     schub   true, wenn in den letzten 24 Stunden so ein Alarm eingetragen wurde
     still   true, wenn es seit Wochen nicht vorangeht und trotzdem noch wehtut
     gewaehlt false, solange die Person noch keine Phase bestätigt hat (dann gilt vorsichtig "beruhigen")
     tipp    Vorschlag für die erste Auswahl oder null
     rueck   {p, grund}, wenn gerade zurückgestuft wurde und das noch gespeichert werden muss
     hoch    {p, ok, offen, selbst} für den nächsten Schritt oder null */
  function stand(rows, gespeichert, ms = Date.now()) {
    const gewaehlt = !!gespeichert && IDS.includes(gespeichert.p) && !isNaN(Date.parse(gespeichert.seit));
    const schub = tage(rows, ms - TAG, ms).some(x => x.alarm), still = stillstand(rows, gespeichert, ms);
    if (!gewaehlt) {
      const d = tage(rows, vorTagen(ms, 2), ms);
      return { p: 'beruhigen', heute: 'beruhigen', schub, still, gewaehlt, seit: null, rueck: null, hoch: null, tipp: !d.length ? null : d.some(x => x.alarm) ? 'beruhigen' : 'erholen' };
    }
    const rueck = zurueck(rows, gespeichert, ms), p = rueck ? rueck.p : gespeichert.p;
    const frage = Date.parse(gespeichert.frage) || 0;
    const h = rueck || schub ? null : hoch(rows, gespeichert, ms);
    return { p, heute: schub ? 'beruhigen' : p, schub, still, gewaehlt, seit: gespeichert.seit, rueck, tipp: null, hoch: h && { ...h, fragen: h.ok && ms - frage > 3 * TAG } };
  }
  const nr = p => IDS.indexOf(p) + 1;
  return { IDS, INFO, UEBUNG, RUNDE, KRAFTRUNDEN, familie, wechsel, stand, nr,
    // passt etwas, das ab Phase n vorgesehen ist, zur Phase p?
    passt: (p, ab) => nr(p) >= ab,
    // 'nein', 'dauer' (länger oder öfter) oder 'last' (auch Gewicht)
    steigern: s => STEIGERN[s.heute] };
})();
