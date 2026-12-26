// Was der Person guttut: selbst markierte Übungen. Reine Funktionen ohne Browser.
// Gespeichert wird meta/gut = {Kennung: Zeitpunkt}. Eine Markierung geht vor die Phase. Von sich aus schlägt die App
// trotzdem nichts davon vor bei starkem Schmerz, nach einer schlechten Einheit oder wenn es zuletzt nicht guttat. Selbst starten geht immer. Welche Übung wann
// trotz Markierung wegbleibt, ist eine vorsichtige eigene Festlegung, kein geprüfter Standard.
globalThis.Gut = (() => {
  const BEUGT = ['child', 'knie'], MAX = 2, FRUEH = globalThis.Erkunden.FRUEH; // höchstens so viele kommen zu einer Einheit dazu
  // Was noch gilt, neueste zuerst. Zog die Übung danach ins Bein und wurde abgebrochen, zählt die Markierung nicht mehr
  const gilt = (rows, g) => Object.entries(g || {}).filter(([id, t]) => globalThis.Phase.UEBUNG[id] && Date.parse(t) && !rows.some(r => r.kind === 'session' && r.stop === id && r.t > t))
    .sort((a, b) => a[1] < b[1] ? 1 : -1).map(([id]) => id);
  /* Welche davon passen jetzt? nr: Phase von heute, level und zug (0 Rücken bis 4 Fuß) vom letzten Eintrag,
     schlecht: eine Einheit hat in den letzten 24 Stunden nicht gutgetan, zu: Übungen, die zuletzt nicht guttaten, kraft: Kraftübungen (haben eigene Einheiten) */
  function jetzt(ids, { nr, level, zug = 0, schlecht = false, zu = [], kraft = [], stunde }) {
    if (schlecht || level === 'stark') return [];
    const ab = globalThis.Phase.UEBUNG, weit = zug >= 3, sanft = id => ab[id] === 1 || globalThis.Erkunden.GRUPPE.hinten.includes(id);
    return ids.filter(id => !zu.includes(id) && !kraft.includes(id) && ab[id] <= Math.max(nr, 2)
      && !(BEUGT.includes(id) && (weit || stunde < FRUEH)) && (!weit || sanft(id)));
  }
  return { BEUGT, MAX, gilt, jetzt };
})();
