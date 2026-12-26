// Taubheit und Schwäche sind etwas anderes als Schmerz. Hier steht, wann die App danach fragt und wann sie warnt.
// Reine Funktionen ohne Browser. Antworten liegen als {kind: 'nerv', was: [taub, schwach], neu: true|false, zug, lv, ende}.
// Kribbeln gehört oft zum ausstrahlenden Schmerz (S2k-Leitlinie 033-048, NHS) und zählt deshalb wie ein Zug ins Bein.
// Die Fristen (7 Tage, 4 Stunden) sind eine vorsichtige eigene Festlegung, kein geprüfter Standard.
globalThis.Nerv = (() => {
  const TAG = 864e5, FRIST = 7 * TAG, NERV = ['taub', 'schwach'];
  const LV = { keine: 0, leicht: 1, mittel: 2, stark: 3 }, RE = ['ruecken', 'po', 'ober', 'wade', 'fuss'];
  const mies = d => d === 'raus' || d === 'schlechter';
  // Alles, was jemand über das Befinden eingetragen hat, neueste zuerst. Berichtigtes (korr) zählt ab der Berichtigung,
  // sonst bliebe neu nachgetragene Taubheit hinter einer älteren Antwort unbemerkt
  function angaben(rows) {
    return rows.flatMap(r => r.kind === 'session' ? [r.after, r.later].filter(Boolean).map(a => ({ ...a, level: a.lv, t: a.t || r.t })) : r.kind === 'pain' || r.kind === 'night' ? [r] : []).map(a => {
      const st = Array.isArray(a.stellen) ? a.stellen : [], n = st.filter(s => s && NERV.includes(s.a));
      return { t: Date.parse(a.korr || a.t), was: NERV.filter(w => n.some(s => s.a === w)), tief: n.length ? globalThis.Koerper.weit(n.map(s => ({ p: s.p }))) : 0, beide: globalThis.Koerper.beideBeine(globalThis.Koerper.lies(a)),
        lv: LV[a.level] ?? 0, zug: Math.max(0, RE.indexOf(a.reach), RE.indexOf(a.krib)), dir: a.dir };
    }).sort((a, b) => b.t - a.t);
  }
  /* art  'warn'  neu oder stärker, noch nicht untersucht
          'neu'   taub oder schwach angegeben, aber unklar, ob das neu ist
          'beide' beide Beine betroffen
          'frage' nur Schmerz angegeben, aber stark, weit ins Bein oder schlechter: einmal ruhig nachfragen
          ''      nichts zu sagen
     ruf  true: den Anruf direkt anbieten. Bei 'warn' und 'beide' unabhängig von der Schmerzstärke,
          sonst nur, wenn der letzte Eintrag stark, bis ins Bein und taub oder schwach ist */
  function stand(rows, ms = Date.now()) {
    const L = angaben(rows).filter(a => a.t <= ms + 6e4), A = rows.filter(r => r.kind === 'nerv').map(r => ({ ...r, was: r.was || [], ms: Date.parse(r.t) })).sort((a, b) => b.ms - a.ms), a = A[0], l = L[0];
    // Taub oder schwach steht im Eintrag selbst oder in der Antwort auf die Nachfrage dazu. Nach „Wurde untersucht“ oder „Ist wieder weg“ ist es erledigt
    const danach = !!l && !!a && a.ms >= l.t, heftig = !!l && ms - l.t <= TAG / 6 && l.lv === 3 && l.zug >= 2 && !(danach && a.ende) && (l.was.length > 0 || danach && a.was.length > 0);
    const mit = o => ({ lv: l ? l.lv : 0, zug: l ? l.zug : 0, tief: 0, was: [], ...o, ruf: o.art === 'warn' || o.art === 'beide' || heftig });
    if (a && a.neu === true && !a.ende) return mit({ art: 'warn', was: a.was, tief: a.tief || 0 });
    if (a && a.was.length && a.neu == null && !a.ende && ms - a.ms < FRIST) return mit({ art: 'neu', was: a.was, id: a.id, tief: a.tief || 0 });
    // Bekanntes nicht jedes Mal neu fragen, außer es ist wieder weg gewesen, kommt etwas dazu oder reicht tiefer
    const weg = A.findIndex(x => x.ende === 'weg'), gueltig = weg < 0 ? A : A.slice(0, weg), kennt = s => gueltig.some(x => x.neu === false && s.was.every(w => x.was.includes(w)) && s.tief <= (x.tief || 0) && s.t - x.ms < FRIST);
    const offen = L.filter(s => s.was.length && ms - s.t < FRIST && (!a || s.t > a.ms) && !kennt(s));
    if (offen.length) return mit({ art: 'neu', was: NERV.filter(w => offen.some(s => s.was.includes(w))), tief: Math.max(...offen.map(s => s.tief)) });
    if (!l || ms - l.t > TAG / 6) return mit({ art: '' });
    if (l.beide) return mit({ art: 'beide' });
    const anlass = l.zug >= 3 || l.lv === 3 || mies(l.dir), schon = a && ms - a.ms < FRIST && (a.ms >= l.t || a.zug >= l.zug && a.lv >= l.lv && !mies(l.dir));
    return mit({ art: anlass && !schon ? 'frage' : '' });
  }
  return { stand };
})();
