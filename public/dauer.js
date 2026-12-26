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
  return { STUFEN, VOR, KRAFT_AB, GEMISCHT, AEHNLICH, stufe, text, bau };
})();
