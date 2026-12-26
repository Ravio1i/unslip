// Wo ist die Person gerade? Danach richtet sich, welche Übungen vorgeschlagen werden. Ohne Browser, damit alles testbar bleibt.
// Gespeichert wird meta/ort = {o, bis}. Die Auswahl läuft von selbst ab, damit sie nicht tagelang aktiv bleibt.
globalThis.Ort = (() => {
  // std: so viele Stunden gilt die Auswahl, x: Einheit, ruhig: Einheit bei starkem Schmerz oder nach einer schlechten Einheit, auch: geht dort außerdem
  const ORTE = {
    buero: { n: 'Büro', std: 8, titel: 'Das geht im Büro', d: 'Im Stehen und Gehen, ohne Hinlegen', x: ['gehen', 'rueck', 'bein', 'aufstehen'], ruhig: ['gehen', 'bein'], auch: ['schwing', 'sitzauf', 'sitzpo', 'fuesse', 'entlasten', 'sitzmarsch', 'wandsitz', 'wandstuetz', 'vierstand', 'tandem', 'hinge', 'kniehoch', 'beinseit', 'kreis', 'marschstand', 'beuge'] },
    unterwegs: { n: 'Unterwegs', std: 12, titel: 'Das geht unterwegs', d: 'Im Stehen, zum Beispiel am Flughafen, Bahnhof oder an der Raststätte. Im fahrenden Zug nimm lieber „Nur sitzen“', x: ['rueck', 'schwing'], ruhig: ['gehen'], auch: ['gehen', 'bein', 'aufstehen', 'fuesse', 'entlasten', 'wandsitz', 'wandstuetz', 'tandem', 'kniehoch', 'beinseit', 'kreis', 'marschstand'] },
    sitzen: { n: 'Nur sitzen', std: 3, titel: 'Das geht im Sitzen', d: 'Unauffällig auf dem Platz, für Zug, Flugzeug oder Besprechung', x: ['sitzauf', 'fuesse', 'sitzpo', 'entlasten', 'sitzmarsch'], ruhig: ['fuesse', 'entlasten'], auch: [] },
    bett: { n: 'Im Bett', std: 10, titel: 'Das geht im Bett', d: 'Im Liegen auf der Matratze: abends, nachts oder morgens vor dem Aufstehen', x: ['becken', 'huefte', 'knierollen', 'atmen'], ruhig: ['atmen'], auch: ['posatz', 'marsch', 'fersen', 'armheben', 'knieauf', 'oeffnen', 'bauch', 'bauchkissen', 'stuetz', 'cobra', 'tief', 'muschel', 'knie', 'po', 'nerv', 'child', 'puppy'] },
  };
  const waehle = (o, ms = Date.now()) => ORTE[o] ? { o, bis: new Date(ms + ORTE[o].std * 36e5).toISOString() } : { o: '' };
  const aktiv = (g, ms = Date.now()) => g && Object.hasOwn(ORTE, g.o) && Date.parse(g.bis) > ms ? g.o : '';
  /* nr: Phase von heute (1 bis 4), ab: Kennung -> ab welcher Phase, zug: 0 Rücken bis 4 Fuß,
     schlecht: es zog nach einer Einheit ins Bein oder war stark, zu: Übungen, die gerade nicht vorgeschlagen werden. Tagesform geht vor Phase.
     sonst: ginge hier auch, passt gerade aber weniger. Das zeigt die App mit Hinweis, starten kann man es trotzdem.
     Bei Zug bis Wade oder Fuß bleiben wie zuhause die sanften Übungen der ersten Phase, auch die Rückbeuge. */
  function plan(o, { nr, ab, level, zug = 0, schlecht = false, zu = [] }) {
    const e = ORTE[o], ruhig = schlecht || level === 'stark', st = level === 'mittel' || zug >= 3 ? 1 : nr, frei = id => !zu.includes(id);
    const oder = l => l.length || o === 'sitzen' ? l : [o === 'bett' ? 'atmen' : 'gehen'].filter(frei); // im Stehen bleibt fast immer Gehen, im Bett Atmen
    const mit = p => ({ ...p, sonst: [...new Set([...e.x, ...e.auch])].filter(id => !p.jetzt.includes(id) && !p.auch.includes(id)) });
    if (ruhig) return mit({ ruhig, jetzt: oder(e.ruhig.filter(frei)), auch: [] });
    const ok = id => (ab[id] ?? 4) <= st && frei(id), jetzt = oder(e.x.filter(ok));
    return mit({ ruhig, jetzt, auch: e.auch.filter(id => ok(id) && !jetzt.includes(id)) });
  }
  return { ORTE, waehle, aktiv, plan };
})();
