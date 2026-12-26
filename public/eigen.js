// Eigene Einheiten: selbst benannt, aus allen Übungen der App. Reine Funktionen ohne Browser.
// Gespeichert wird meta/einheiten = {Kennung: {n: Name, x: [Übungen], t}}. In einem Eintrag steht die Kennung in r und der Name in rn,
// damit der Verlauf auch nach dem Löschen lesbar bleibt.
globalThis.Eigen = (() => {
  const VOR = 'e-', MAX = 20, MAXX = 15, LANG = 30;
  const ist = r => typeof r === 'string' && r.startsWith(VOR);
  const name = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, LANG) || 'Meine Einheit';
  // kennt: Gibt es die Übung in der App noch?
  const liste = (m, kennt) => Object.entries(m || {}).filter(([id, e]) => ist(id) && e && Array.isArray(e.x))
    .map(([id, e]) => ({ id, n: name(e.n), x: [...new Set(e.x)].filter(x => typeof x === 'string' && kennt(x)).slice(0, MAXX), t: String(e.t || '') }))
    .filter(e => e.x.length).sort((a, b) => a.t < b.t ? -1 : 1);
  // Alle Übungen zum Aussuchen, jede nur einmal. Nur was guttut, steht zusätzlich oben. Der Katalog gehört nur einer Person
  function gruppen({ R, orte, gym, gut = [], katalog = false }) {
    const da = new Set(), neu = l => [...new Set(l)].filter(x => !da.has(x) && da.add(x));
    return [['Tut gut', [...new Set([...gut, 'child', 'puppy'])]],
      ...['locker', 'spazieren', 'sanft', 'entspannen', 'beweglich', 'dehnen', 'mobil', 'hueftmobil', 'kraft', 'stehen', 'ruecken', 'hueftpo', 'rumpf', 'halten', 'beine', 'beine2', 'ganz', 'kurz', 'springen'].map(k => [R[k].n, neu(R[k].x)]),
      ['Abends und im Bett', neu([...R.abend.x, ...orte.bett.x, ...orte.bett.auch].filter(x => !['child', 'puppy'].includes(x)))],
      ['Im Sitzen', neu(orte.sitzen.x)],
      ['Büro und unterwegs', neu(['buero', 'unterwegs'].flatMap(k => [...orte[k].x, ...orte[k].auch]))],
      ...(katalog ? [[R.katalog.n, neu(R.katalog.x)]] : []), ['Gym', neu(gym)]].filter(g => g[1].length);
  }
  /* Was davon passt heute? Liefert {gehen: [...], hin: {Kennung: Hinweis}}. Nur Hinweise: Starten kann man immer alles.
     ab: Kennung -> Phase, nr: Phase von heute, zug: 0 Rücken bis 4 Fuß, zu: Kennung -> Grund, gut: passt laut „Tut mir gut“ trotzdem,
     gym: {ids, nr, grund, zu: [Kennungen], warum} */
  function pruefe(ids, { ab, phasen, nr, level, zug = 0, schlecht = false, zu = {}, gut = [], sanft = [], kraft = [], kraftEben = false, beugt = [], frueh = false, gym }) {
    const hin = {}, spaeter = id => `Passt eher ab der Phase „${phasen[ab[id] - 1]}“`;
    for (const id of ids) {
      const k = kraft.includes(id);
      const h = zu[id] ? zu[id] : sanft.includes(id) ? '' : schlecht || level === 'stark' ? 'Gerade passt eher ganz Sanftes'
        : gym.ids.includes(id) && ab[id] > gym.nr ? gym.grund || spaeter(id) : gym.zu.includes(id) ? gym.warum : gut.includes(id) ? ''
        : ab[id] > nr ? spaeter(id) : ab[id] >= 2 && zug >= 3 ? 'Es zieht gerade weit ins Bein' : k && zug >= 2 ? 'Es zieht gerade bis in den Oberschenkel'
        : (k || ab[id] >= 2) && level === 'mittel' ? 'Gerade ist es mittel' : k && kraftEben ? 'Kraft war gestern oder heute schon dran' : beugt.includes(id) && frueh ? 'Vorbeugen lieber erst ab 10 Uhr' : '';
      if (h) hin[id] = h;
    }
    return { gehen: ids.filter(id => !hin[id]), hin };
  }
  return { VOR, MAX, MAXX, LANG, ist, name, liste, gruppen, pruefe };
})();
