// Erkundung: eine Bewegungsrichtung testen, Schmerz davor, danach und 10 Minuten später vergleichen.
// Reine Funktionen ohne Browser. Gespeichert wird ein Test als session mit r "test" und test {ri, von {lv, reach}}.
// Angelehnt an wiederholte Bewegungstests aus der Physio (bis zu 10 Mal, Vergleich davor und danach). Abstände
// und die Reihenfolge beim Vorbeugen sind eine vorsichtige eigene Festlegung, kein geprüfter Standard. Sie steuern nur,
// was die App von sich aus vorschlägt, und geben sonst einen Hinweis. Gesperrt wird nichts: Die Person entscheidet selbst.
globalThis.Erkunden = (() => {
  const TAG = 864e5, WARTE = 10; // Minuten bis zur zweiten Frage
  // gr: Diese Richtungen zählen zusammen. nach: besser erst, wenn die Vorstufe so oft vertragen wurde
  const RI = {
    hinten: { id: 'testrueck', n: 'Nach hinten', gr: 'hinten' },
    rechts: { id: 'testrechts', n: 'Zur rechten Seite', gr: 'rechts' },
    links: { id: 'testlinks', n: 'Zur linken Seite', gr: 'links' },
    beide: { id: 'testbeide', n: 'Nach vorne, im Liegen', gr: 'vorne' },
    vorne: { id: 'testvor', n: 'Nach vorne, im Stehen', gr: 'vorne', nach: ['beide', 1] },
    jefferson: { id: 'jefferson', n: 'Jefferson Curl ohne Gewicht', gr: 'vorne', nach: ['vorne', 2] },
  };
  // Übungen, die in dieselbe Richtung gehen wie ein Test
  const GRUPPE = { hinten: ['bauch', 'bauchkissen', 'stuetz', 'cobra', 'rueck', 'katze', 'sitzauf', 'becken', 'puppy', 'rueckenw', 'rueckenbrust', 'beinhoch', 'superman'], vorne: ['knie', 'child', 'hinge', 'standwaage'], drehen: ['knierollen', 'twist', 'oeffnen', 'schwimmer', 'drehaus'] };
  const ABSTAND = { beruhigen: 2, erholen: 2, aufbauen: 5, stabil: 14 }; // Tage zwischen zwei Vorschlägen
  const RUHE = { stopp: 7, schlechter: 3 }, FRUEH = 10; // so viele Tage kein Vorschlag, Vorbeugen erst ab 10 Uhr
  const LV = { keine: 0, leicht: 1, mittel: 2, stark: 3 }, RE = ['ruecken', 'po', 'ober', 'wade', 'fuss'];
  const T = r => Date.parse(r.t), anfang = ms => new Date(ms).setHours(0, 0, 0, 0);
  const tage = (a, b) => Math.round((anfang(b) - anfang(a)) / TAG);
  const weit = a => a.lv === 'keine' ? 0 : Math.max(0, RE.indexOf(a.reach));
  const richtung = (von, a) => { const d = weit(a) - weit(von); return d > 0 ? 'raus' : d < 0 ? 'rein' : 'gleich'; };
  const zuStark = a => a.lv === 'stark' || weit(a) >= 3;
  const tests = rows => rows.filter(r => r.kind === 'session' && r.r === 'test' && r.after && RI[r.test?.ri] && r.test.von).sort((a, b) => T(b) - T(a));

  // Die Frage „Wie ist es jetzt?“ nach einer Einheit ist auch beantwortet, wenn man inzwischen selbst etwas eingetragen hat.
  // Erst ab der Wartezeit, vorher sagt es noch nichts über später. src/plan.js rechnet für die Erinnerung genauso
  const schmerz = (r, rows) => { const ab = Date.parse(r.after.t) + WARTE * 6e4; return rows.filter(p => p.kind === 'pain' && T(p) >= ab && T(p) < ab + 4 * 36e5).sort((a, b) => T(a) - T(b))[0]; };
  const beantwortet = (r, rows) => !!r.later || !!schmerz(r, rows) || r.r !== 'test' && rows.some(x => x !== r && x.kind === 'session' && [x.after, x.later].some(a => a && Date.parse(a.t) >= Date.parse(r.after.t) + WARTE * 6e4));
  // Bei einem Test zählt so ein Eintrag als zweite Antwort, denn die Richtung ergibt sich aus der Reichweite
  const mitSpaeter = (r, rows) => { const p = !r.later && r.after && schmerz(r, rows); if (!p || !(p.level in LV)) return r; const a = { lv: p.level, reach: p.reach, t: p.t }; return { ...r, later: { ...a, dir: richtung(r.test.von, a) } }; };

  // stopp (zog weiter ins Bein oder wurde stark), schlechter, gut, gleich, offen (zweite Antwort fehlt noch)
  function ergebnis(r, ms = Date.now()) {
    const { von } = r.test, a = r.after, l = r.later;
    if (r.stop || [a, l].some(x => x && (x.dir === 'raus' || x.lv === 'stark'))) return 'stopp';
    if (!l && ms - Date.parse(a.t) < 4 * 36e5) return 'offen';
    const e = l || a;
    if (LV[e.lv] > LV[von.lv]) return 'schlechter';
    // Ohne zweite Antwort ist nicht klar, ob die Besserung geblieben ist
    return l && (LV[l.lv] < LV[von.lv] || weit(l) < weit(von)) ? 'gut' : 'gleich';
  }
  const datum = ms => new Date(ms).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
  /* Was die App gerade nicht vorschlägt: {Kennung: {bis, grund}}. Eine Übung, die ins Bein zog, 7 Tage lang,
     mit ihr alle Übungen derselben Richtung. Ein schlechter Test wirkt genauso, 3 oder 7 Tage. */
  function pausen(rows, ms = Date.now()) {
    const aus = {}, setze = (id, bis, grund) => { if (bis > ms && !(aus[id]?.bis >= bis)) aus[id] = { bis, grund }; };
    for (const r of rows) {
      if (r.kind !== 'session' || ms - T(r) > RUHE.stopp * TAG) continue;
      const test = r.r === 'test' && RI[r.test?.ri], e = test && r.after ? ergebnis(mitSpaeter(r, rows), ms) : r.stop ? 'stopp' : '';
      if (!RUHE[e]) continue;
      const bis = T(r) + RUHE[e] * TAG, gr = test ? test.gr : Object.keys(GRUPPE).find(g => GRUPPE[g].includes(r.stop));
      const grund = test ? `Der Test „${test.n}“ hat nicht gutgetan.` : 'Eine Übung in diese Richtung zog ins Bein.';
      for (const id of GRUPPE[gr] || []) setze(id, bis, grund);
      if (!test) setze(r.stop, bis, 'Sie zog zuletzt ins Bein.');
      if (gr) setze('gr:' + gr, bis, grund);
    }
    return aus;
  }
  // Hat ein Test nach vorne zuletzt nicht gutgetan? Gilt auch für den Jefferson Curl
  const vorneMeiden = (rows, ph, ms = Date.now()) => !!pausen(rows, ms)['gr:vorne'] || stand(rows, ph, ms).liste.some(x => x.gr === 'vorne' && x.urteil === 'meiden');
  /* ph ist Phase.stand(...). Liefert
     hin       Hinweis, warum ein Test gerade weniger passt, oder null
     liste     je Richtung {ri, id, n, hin (Hinweis oder null), kurz (derselbe für die Liste), erg [neueste zuerst], urteil}
     vorschlag Richtung, die jetzt eingestreut wird, oder null */
  function stand(rows, ph, ms = Date.now()) {
    const alle = tests(rows), juengste = alle.filter(r => ms - T(r) < 28 * TAG).map(r => ({ r, ri: r.test.ri, gr: RI[r.test.ri].gr, e: ergebnis(mitSpaeter(r, rows), ms) }));
    const runden = rows.filter(r => r.kind === 'session' && r.after), halt = pausen(rows, ms);
    const hin = ph.schub ? 'In den letzten 24 Stunden war es stark oder hat weit ins Bein gezogen. Etwas Sanftes passt gerade besser als ein Test.'
      : alle.some(r => anfang(T(r)) === anfang(ms)) ? 'Heute hast du schon getestet. Nach einem zweiten Test ist schwerer zu sagen, was gewirkt hat.'
      : runden.some(r => ms - T(r) < 36e5) ? 'Du hast gerade geübt. Mit etwa einer Stunde Abstand ist das Ergebnis klarer.' : null;
    const liste = Object.entries(RI).map(([ri, x]) => {
      const gruppe = juengste.filter(t => t.gr === x.gr), eigene = juengste.filter(t => t.ri === ri), s = gruppe.map(t => RUHE[t.e] ? T(t.r) + RUHE[t.e] * TAG : 0);
      const bis = Math.max(0, ...s, halt['gr:' + x.gr]?.bis || 0), schlecht = gruppe.findIndex(t => RUHE[t.e]), seither = schlecht < 0 ? gruppe : gruppe.slice(0, schlecht);
      const ok = r => seither.filter(t => t.ri === r && ['gut', 'gleich'].includes(t.e)).length, ab = globalThis.Phase.UEBUNG[x.id];
      const grund = bis > ms ? `Wurde zuletzt schlechter. Bis ${datum(bis)} schlage ich die Richtung nicht vor.`
        : !globalThis.Phase.passt(ph.p, ab) ? `Passt eher ab der Phase „${globalThis.Phase.INFO[globalThis.Phase.IDS[ab - 1]].n}“.`
        : x.nach && ok(x.nach[0]) < x.nach[1] ? `Besser erst, wenn „${RI[x.nach[0]].n}“ ${x.nach[1] === 1 ? 'einmal' : x.nach[1] + ' Mal'} gut ging.`
        : x.gr === 'vorne' && new Date(ms).getHours() < FRUEH ? `Vorbeugen lieber erst ab ${FRUEH} Uhr.` : null;
      const erg = eigene.filter(t => t.e !== 'offen').map(t => t.e), drei = erg.slice(0, 3), gut = drei.filter(e => e === 'gut').length;
      const urteil = !erg.length ? 'offen' : RUHE[erg[0]] ? 'meiden' : gut >= 2 && !drei.some(e => RUHE[e]) ? 'gut' : gut ? 'vielleicht' : 'gleich';
      return { ri, id: x.id, n: x.n, gr: x.gr, hin: grund, kurz: bis > ms ? 'Wurde zuletzt schlechter.' : grund, erg, urteil };
    });
    let vorschlag = null;
    if (!hin && (!alle.length || tage(T(alle[0]), ms) >= ABSTAND[ph.heute])) {
      const zuletzt = ri => { const r = alle.find(x => x.test.ri === ri); return r ? T(r) : 0; };
      vorschlag = liste.filter(x => !x.hin).sort((a, b) => zuletzt(a.ri) - zuletzt(b.ri))[0]?.ri || null;
    }
    return { hin, liste, vorschlag };
  }
  return { RI, WARTE, beantwortet, mitSpaeter, RUHE, FRUEH, GRUPPE, datum, pausen, vorneMeiden, stand, ergebnis, richtung, zuStark, tests };
})();
