// Wie lang darf die Einheit sein? Stellt aus passenden Übungen eine Einheit zusammen, die in die gewählte Zeit passt.
// Reine Funktionen ohne Browser. Gespeichert wird pro Person meta/dauer = {m: Minuten}.
// Was gerade passt, entscheidet app.js (Phase, Schmerz, Ort, Pausen). Hier wird nur ausgewählt, gemischt und sortiert.
// Mischung, Reihenfolge und Grenzen sind eine eigene Festlegung, kein geprüfter Standard.
globalThis.Dauer = (() => {
  const STUFEN = [3, 5, 10, 15, 20, 30], VOR = 10, KRAFT_AB = 15, GEMISCHT = 'Gemischt';
  // Reihenfolge der Arten: warm werden, beweglich, Rumpf, Kraft, Dehnen, zum Schluss Ruhe
  const RANG = { ausdauer: 0, mobilitaet: 1, stabilitaet: 3, isometrie: 4, kraft: 5, balance: 6, dehnung: 7, erholung: 8 };
  // Sehr Ähnliches kommt nur zusammen in eine Einheit, wenn sonst Zeit übrig bliebe
  const AEHNLICH = [['bauch', 'bauchkissen'], ['bruecke', 'bruecke1'], ['vier', 'vierstand'], ['seitstuetz', 'seitbein', 'copen'], ['baer', 'baergang'], ['child', 'puppy'],
    ['twist', 'knierollen'], ['ausfall', 'drehaus'], ['hinge', 'standwaage'], ['tandem', 'einbein'], ['katze', 'becken'], ['liege', 'wandstuetz'], ['aufstehen', 'wandsitz']];
  const stufe = m => STUFEN.includes(m) ? m : VOR, text = m => m === STUFEN[0] ? `unter ${m} Min.` : `bis ${m} Min.`;
  /* kern: vorgeschlagene Einheit in ihrer Reihenfolge, vorrat: was sonst noch passt, rest: kommt erst dazu, wenn der Vorrat nicht reicht, sek: Kennung -> Sekunden samt Vorlauf, Seitenwechsel und Pausen,
     art: Kennung -> Übungsart, lage: Kennung -> Ausgangslage, zuletzt: Kennung -> Zeitpunkt, gern: zuerst dazunehmen (Tut mir gut), last: Kraftübungen, kraft: der Kern selbst ist Kraft.
     Liefert {ids, sek, dazu: [Kennungen], knapp: alles Passende ist dabei und es bleibt viel Zeit übrig, laenger: nichts passt in die Zeit, gemischt: mehr dazu als Kern} */
  function bau({ kern, vorrat = [], rest = [], m, sek, art, lage = () => '', zuletzt = () => 0, gern = [], last = [], kraft = false }) {
    const max = m * 60, wahl = [], summe = l => l.reduce((a, x) => a + sek(x), 0), alt = (a, b) => zuletzt(a) - zuletzt(b), einmal = [...new Set(kern)];
    if (!einmal.length) return { ids: [], sek: 0, dazu: [], knapp: false, laenger: false, gemischt: false };
    const passt = x => summe(wahl) + sek(x) <= max;
    // Erst die vorgeschlagene Einheit. Passt sie nicht ganz, kommt dran, was am längsten her ist
    for (const x of summe(einmal) <= max ? einmal : [...einmal].sort(alt)) if (passt(x)) wahl.push(x);
    const frei = [...new Set([...vorrat, ...rest])].filter(x => !einmal.includes(x) && art(x) !== 'plyometrie' && (kraft || m >= KRAFT_AB || !last.includes(x)));
    const zwilling = x => AEHNLICH.some(l => l.includes(x) && l.some(y => y !== x && wahl.includes(y)));
    // Dann immer die Art, von der bisher am wenigsten Zeit dabei ist. Sprünge kommen nie von selbst dazu, die wählt man selbst
    const spaeter = x => !vorrat.includes(x);
    for (const [streng, nurVorrat] of [[true, true], [true, false], [false, false]]) for (;;) {
      const l = frei.filter(x => !wahl.includes(x) && passt(x) && !(streng && zwilling(x)) && !(nurVorrat && spaeter(x)));
      if (!l.length) break;
      const zeit = a => summe(wahl.filter(x => art(x) === a)), wert = x => gern.includes(x) ? -1 : zeit(art(x));
      wahl.push(l.reduce((a, b) => wert(b) < wert(a) || wert(b) === wert(a) && alt(b, a) < 0 ? b : a));
    }
    const laenger = !wahl.length; if (laenger) wahl.push([...einmal, ...frei].reduce((a, b) => sek(b) < sek(a) ? b : a));
    // Der Kern bleibt in seiner Reihenfolge. Dazugekommenes steht davor oder dahinter, gleiche Lage beieinander, Ruhe am Schluss
    const rang = x => RANG[art(x)] ?? 5, k = einmal.filter(x => wahl.includes(x)), dazu = wahl.filter(x => !einmal.includes(x)), ende = [];
    if (dazu.length) while (k.length > 1 && art(k[k.length - 1]) === 'erholung') ende.unshift(k.pop());
    const mitte = k.length ? k.map(rang).sort((a, b) => a - b)[(k.length - 1) >> 1] : -1, lagen = [];
    const plan = [...dazu].sort((a, b) => rang(a) - rang(b)); for (const x of [...k, ...plan]) if (!lagen.includes(lage(x))) lagen.push(lage(x));
    plan.sort((a, b) => rang(a) - rang(b) || lagen.indexOf(lage(a)) - lagen.indexOf(lage(b)));
    const ids = [...plan.filter(x => rang(x) < mitte), ...k, ...plan.filter(x => rang(x) >= mitte && rang(x) < 8), ...ende, ...plan.filter(x => rang(x) >= 8 && rang(x) >= mitte)];
    const s = summe(ids); return { ids, sek: s, dazu, knapp: !laenger && s < max * .8 && [...einmal, ...frei].every(x => wahl.includes(x)), laenger, gemischt: summe(dazu) > s / 2 };
  }
  // Übersicht vor dem Start: u = {weg: [entfernt], statt: {alt: neu}, nein: [schon abgelehnt], folge: [eigene Reihenfolge]}. Es wird auf die Liste angewendet statt sie zu ersetzen,
  // damit die Änderung bleibt, wenn man danach am Regler zieht. Bleibt so gar nichts übrig, gilt die Liste unverändert
  function geaendert(ids, u) {
    if (!u) return ids;
    const l = [...new Set(ids.map(x => u.statt[x] ?? x))].filter(x => !u.weg.includes(x)); return reihe(l.length ? l : ids, u.folge);
  }
  // Eigene Reihenfolge. Was erst danach dazukam, etwa durch den Regler, bleibt hinter seinem Vorgänger
  function reihe(ids, folge) {
    if (!folge) return ids;
    const l = ids.filter(x => folge.includes(x)).sort((a, b) => folge.indexOf(a) - folge.indexOf(b));
    ids.forEach((x, i) => { if (!folge.includes(x)) l.splice(i ? l.indexOf(ids[i - 1]) + 1 : 0, 0, x); });
    return l;
  }
  // x kommt vor die Übung ziel oder mit nach dahinter. ids: die Liste, wie sie gerade zu sehen ist
  function verschiebe(u, ids, x, ziel, nach) {
    const folge = ids.filter(y => y !== x); folge.splice(folge.indexOf(ziel) + (nach ? 1 : 0), 0, x);
    return { weg: [], statt: {}, nein: [], ...u, folge };
  }
  // ids: die Liste ohne Änderung. Steht x dort selbst und zugleich als Ersatz, zählt beides. War alles entfernt und die Liste deshalb wieder ganz da, gilt sie ab jetzt so
  function aendere(u, ids, x, neu) {
    let { weg = [], statt = {}, nein = [], folge } = u || {};
    if (ids.every(y => weg.includes(statt[y] ?? y))) { weg = weg.filter(y => !ids.includes(y)); statt = Object.fromEntries(Object.entries(statt).filter(([k]) => !ids.includes(k))); }
    const alt = [...Object.keys(statt), ...ids].filter(k => (statt[k] ?? k) === x);
    return { weg: neu ? weg : [...weg, x], statt: neu ? { ...statt, ...Object.fromEntries(alt.map(k => [k, neu])) } : statt, nein: [...nein, x],
      ...(folge ? { folge: neu ? folge.filter(y => y !== neu).map(y => y === x ? neu : y) : folge } : {}) };
  }
  // Gibt es nichts mehr von derselben Art, geht eine verwandte. Welche verwandt ist, ist eine eigene Festlegung
  const NAH = { ausdauer: 'mobilitaet', mobilitaet: 'dehnung', dehnung: 'mobilitaet', erholung: 'mobilitaet', balance: 'stabilitaet', stabilitaet: 'isometrie', isometrie: 'stabilitaet', kraft: 'isometrie' };
  /* Eine andere Übung für die Stelle von x, oder ''. ids: die Liste, nein: schon abgelehnt, max: Sekunden für die ganze Einheit, Rest wie bei bau().
     Zuerst zählt die gewählte Zeit, dann die Art, dann nichts sehr Ähnliches, dann „Tut mir gut“ und was am längsten her ist */
  function ersatz({ ids, x, vorrat, nein = [], sek, art, zuletzt = () => 0, gern = [], max = Infinity }) {
    const rest = ids.filter(y => y !== x), zeit = max - rest.reduce((a, y) => a + sek(y), 0);
    const wert = y => [sek(y) > zeit, art(y) !== art(x), AEHNLICH.some(l => l.includes(y) && l.some(z => rest.includes(z))), !gern.includes(y), zuletzt(y), Math.abs(sek(y) - sek(x))].map(Number);
    const vor = (a, b) => { const i = a.w.findIndex((v, j) => v !== b.w[j]); return i < 0 ? 0 : a.w[i] - b.w[i]; };
    return [...new Set(vorrat)].filter(y => !ids.includes(y) && !nein.includes(y) && [art(x), NAH[art(x)]].includes(art(y))).map(y => ({ y, w: wert(y) })).sort(vor)[0]?.y || '';
  }
  return { geaendert, aendere, verschiebe, ersatz, NAH, STUFEN, VOR, KRAFT_AB, GEMISCHT, AEHNLICH, stufe, text, bau };
})();
