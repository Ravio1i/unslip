// Gym-Modus: Geräte, Übungen und ab welcher Phase sie vorgeschlagen werden. Ohne Browser, damit alles testbar bleibt.
// Grundgerüst: Klinikprotokoll von Mass General Brigham. Dort kommen Crosstrainer und erste Kräftigung ab Woche 6,
// Drücken, Zug, Tragen, Anti-Rotation, Kniebeuge und Kreuzheben ab Woche 12. Wo es keine Angabe macht, gilt b: 'praxis'.
globalThis.Gym = (() => {
  const GERAETE = { laufband: 'Laufband', cross: 'Crosstrainer', rad: 'Fahrrad', kabel: 'Kabelzug', bank45: '45-Grad-Bank (Rückenstrecker)', latzug: 'Latzug', brust: 'Brustpresse', ruder: 'Rudermaschine mit Brustpolster', beinpresse: 'Beinpresse', beuger: 'Beinbeuger im Liegen', hanteln: 'Kurzhanteln', bank: 'Hantelbank', stange: 'Klimmzugstange', lang: 'Langhantel' };
  const Q = {
    mgb: ['Mass General Brigham', 'https://www.massgeneralbrigham.org/content/dam/unified-xwalk/pdf/patient-education/english/rehabilitation-protocol-conservative-management-of-lumbar-spine-disc-displacement.pdf'],
    s2k: ['Deutsche S2k-Leitlinie', 'https://eurocom-info.de/wp-content/uploads/2024/09/033-048l_S2k_Konservative-operative_rehabilitative-Versorgung-Bandscheibenvorfall-radikulae_2021-06_01.pdf'],
    wilke: ['Druckmessung in der Bandscheibe', 'https://www.fonar.com/pdf/spine_vol_24.No.8.pdf'],
    rudern: ['Vergleich von Ruderübungen', 'https://lida.sport-iat.de/ta/Record/4025850?lng=en'],
    bank45: ['Vergleich von Rückenstrecker-Übungen (gesunde Trainierte)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8057707'],
    streck: ['Rückenstrecker-Training bei Bandscheibenvorfall (anderes Gerät)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8198576'],
    tos: ['Total Orthopedics', 'https://www.totalorthosportsmed.com/blog/working-out-with-a-herniated-disc-lifts-to-keep-and-drop/'],
    prostaff: ['Pro Staff Physical Therapy (rät allgemein von Drehübungen ab)', 'https://www.prostaffpt.com/2019/11/13/lifting-weights-with-a-herniated-disc/'],
    ortho: ['OrthoIndy', 'https://www.orthoindy.com/wp-content/uploads/Lumbar-Herniated-Disc-Physical-Therapy-Prescription.pdf'],
    spine: ['Spine-health', 'https://www.spine-health.com/blog/exercises-avoid-lumbar-herniation'],
  };
  // g: alle nötigen Geräte, ab: Phase 1 bis 4, saetze x mal oder halt/zeit in Sekunden, kg: Gewicht eintragbar,
  // s: pro Seite, vor: viel Vorbeugen, frei: geht zuerst ohne Gewicht, b: 'beleg' (Reihenfolge steht so in einem Klinikprotokoll, wo: dort ab dieser Woche) oder 'praxis', weg: warum noch nicht
  const UEBUNGEN = {
    laufband: { n: 'Gehen auf dem Laufband', g: ['laufband'], ab: 1, zeit: 600, saetze: 1, b: 'beleg', q: ['mgb'], how: 'Locker und aufrecht gehen, ohne Steigung. Lieber kurz und öfter.' },
    cross: { n: 'Crosstrainer', g: ['cross'], ab: 2, wo: 6, zeit: 600, saetze: 1, b: 'beleg', q: ['mgb'], how: 'Leichter Widerstand, aufrecht bleiben, ruhig atmen.', weg: 'Im Klinikprotokoll erst nach der ersten Beruhigung. Bis dahin ist Gehen die sichere Wahl.' },
    rad: { n: 'Fahrrad', g: ['rad'], ab: 2, zeit: 480, saetze: 1, b: 'praxis', q: ['ortho'], how: 'Aufrecht sitzen, Lenker hoch, leichter Widerstand. Weglassen, wenn Sitzen wehtut.', weg: 'Längeres Sitzen reizt oft noch. Die Quelle erlaubt Radfahren schon früher, wenn es nichts auslöst. Wir sind hier vorsichtiger.' },
    brust: { n: 'Brustpresse im Sitzen', g: ['brust'], ab: 2, saetze: 2, mal: 12, kg: 1, b: 'praxis', q: ['tos'], fr: 1, how: 'Rücken bleibt am Polster, Füße fest am Boden. Ein Gewicht, bei dem du noch gut weiterkönntest.', weg: 'Auch mit angelehntem Rücken erst, wenn das Bein ruhig ist.' },
    latzug: { n: 'Latzug', g: ['latzug'], ab: 2, saetze: 2, mal: 12, kg: 1, b: 'praxis', q: ['tos'], fr: 1, how: 'Aufrecht sitzen, Stange zur oberen Brust ziehen. Nicht nach hinten schwingen.', weg: 'Auch bei leichtem Zug erst, wenn das Bein ruhig ist.' },
    ruder: { n: 'Rudern mit Brustpolster', g: ['ruder'], ab: 2, saetze: 2, mal: 12, kg: 1, b: 'praxis', q: ['tos'], fr: 1, how: 'Brust bleibt am Polster, Schulterblätter zusammenziehen.', weg: 'Auch mit Polster erst, wenn das Bein ruhig ist.' },
    waden: { n: 'Wadenheben', g: [], ab: 2, saetze: 2, mal: 12, steig: { mal: [12, 20] }, b: 'praxis', q: [], how: 'Aufrecht stehen, festhalten, langsam auf die Zehenspitzen und zurück.', weg: 'Erst, wenn das Bein ruhig ist.' },
    pallof: { n: 'Kabel nach vorne drücken (Pallof Press)', g: ['kabel'], ab: 3, wo: 12, saetze: 2, mal: 10, kg: 1, s: 1, b: 'beleg', q: ['mgb', 'prostaff'], how: 'Seitlich zum Kabel stehen, Griff vor der Brust. Arme strecken und zurück, der Rumpf dreht sich nicht mit.', weg: 'Übungen gegen das Verdrehen kommen erst, wenn die einfache Rumpfkraft sitzt.' },
    kabelrudern: { n: 'Kabelrudern im Stehen, ein Arm', g: ['kabel'], ab: 3, saetze: 2, mal: 10, kg: 1, s: 1, b: 'praxis', q: ['rudern'], how: 'Leicht in die Knie, aufrecht bleiben, Griff zur Rippe ziehen. Rumpf bleibt gerade.', weg: 'Der Rumpf muss gegen das Verdrehen halten. Das kommt mit dem Aufbauen.' },
    thrust: { frei: 1, n: 'Hip Thrust', g: ['bank'], ab: 3, saetze: 2, mal: 10, kg: 1, b: 'praxis', q: ['tos'], how: 'Schultern an der Bank, Po anheben bis Rumpf und Oberschenkel eine Linie sind. Kein Hohlkreuz. Erst ohne Gewicht, dann langsam steigern.', weg: 'Vorher übst du die Brücke am Boden. Gewicht auf der Hüfte kommt erst beim Aufbauen.' },
    halten45: { n: '45-Grad-Bank: Halten', g: ['bank45'], ab: 3, mal: 3, halt: 15, steig: { mal: [3, 3], halt: [15, 40], hs: 5 }, b: 'praxis', q: ['bank45', 'streck'], how: 'Polster unter der Hüfte. Körper in einer geraden Linie halten, nicht überstrecken.', weg: 'Der Rücken hält hier den ganzen Oberkörper. Das kommt erst, wenn Plank und Brücke leicht fallen.' },
    goblet: { n: 'Goblet Squat zur Bank', g: ['hanteln', 'bank'], ab: 3, wo: 12, saetze: 2, mal: 10, kg: 1, b: 'beleg', q: ['mgb', 'tos'], how: 'Hantel nah an der Brust, Po zur Bank führen, kurz antippen, hoch. Nur so tief, wie der Rücken gerade bleibt.', weg: 'Kniebeugen mit Gewicht stehen im Klinikprotokoll erst in der dritten Stufe.' },
    tragen: { n: 'Tragen, Hanteln an der Seite', g: ['hanteln'], ab: 3, wo: 12, saetze: 1, mal: 4, einheit: 'Bahnen', kg: 1, steig: { mal: [4, 8], kg: 2 }, b: 'beleg', q: ['mgb'], how: 'In jeder Hand eine Hantel, etwa 10 Schritte pro Bahn, aufrecht und langsam. Zum Aufheben in die Knie, nicht vorbeugen.', weg: 'Tragen mit Gewicht steht im Klinikprotokoll erst in der dritten Stufe.' },
    kdruecken: { n: 'Kurzhantel-Bankdrücken', g: ['hanteln', 'bank'], ab: 3, saetze: 2, mal: 12, kg: 1, b: 'praxis', q: ['mgb'], how: 'Füße fest am Boden, Rücken liegt auf. Hanteln über die Oberschenkel hochnehmen, nicht vom Boden zerren.', weg: 'Heikel ist vor allem das Hinlegen und Aufstehen mit Hanteln in der Hand.' },
    klimmzug: { n: 'Klimmzug', g: ['stange'], ab: 3, saetze: 2, mal: 5, steig: { mal: [5, 9] }, b: 'praxis', q: ['mgb'], how: 'Ruhig hochziehen, nicht schwingen. Zum Absteigen eine Stufe nehmen, nicht springen.', weg: 'Schwingen und Abspringen reizen leicht. Der Latzug ist vorher besser zu dosieren.' },
    kabelbein: { n: 'Bein zur Seite am Kabel', g: ['kabel'], ab: 3, saetze: 2, mal: 12, kg: 1, s: 1, b: 'praxis', q: [], how: 'Festhalten, Bein langsam zur Seite führen, Becken bleibt gerade.', weg: 'Vorher ohne Gewicht im Liegen üben.' },
    beinpresse: { n: 'Beinpresse, kurzer Weg', g: ['beinpresse'], ab: 3, saetze: 2, mal: 12, kg: 1, b: 'praxis', q: ['tos'], how: 'Unterer Rücken und Po bleiben fest am Polster. Knie nur so weit beugen, wie das klappt.', weg: 'Unten rollt der untere Rücken leicht ein, und das unter Last.' },
    beuger: { n: 'Beinbeuger im Liegen', g: ['beuger'], ab: 3, saetze: 2, mal: 12, kg: 1, b: 'praxis', q: [], how: 'Hüfte bleibt am Polster, Fersen langsam zum Po.', weg: 'Die Beinrückseite ist beim gereizten Nerv oft empfindlich.' },
    heben45: { vor: 1, frei: 1, n: '45-Grad-Bank: Heben und Senken', g: ['bank45'], ab: 4, saetze: 2, mal: 10, kg: 1, b: 'praxis', q: ['bank45', 'streck'], how: 'Mit geradem Rücken aus der Hüfte beugen und wieder hoch bis zur geraden Linie. Nicht überstrecken.', weg: 'Erst, wenn du das Halten sauber schaffst. Beim Senken arbeitet der Rücken gegen das ganze Gewicht des Oberkörpers.' },
    split: { frei: 1, n: 'Bulgarian Split Squat', g: ['hanteln', 'bank'], ab: 4, saetze: 2, mal: 8, kg: 1, s: 1, b: 'praxis', q: ['tos'], how: 'Hinterer Fuß auf der Bank, Rumpf aufrecht, langsam senken.', weg: 'Viel Zug an der Hüfte und viel Balance. Vorher Goblet Squat.' },
    rdl: { vor: 1, n: 'Rumänisches Kreuzheben mit Kurzhanteln', g: ['hanteln'], ab: 4, saetze: 2, mal: 10, kg: 1, b: 'praxis', q: ['mgb', 'wilke'], how: 'Hüfte nach hinten schieben, Rücken gerade, Hanteln nah am Bein. Nur so tief, wie der Rücken gerade bleibt.', weg: 'Vorbeugen mit Gewicht drückt stark auf die Bandscheibe. In einer Messung an einer Person war der Druck beim Heben von 20 kg mit rundem Rücken mehr als vier Mal so hoch wie im Stehen.' },
    kniebeuge: { vor: 1, n: 'Langhantel-Kniebeuge', g: ['lang'], ab: 4, saetze: 2, mal: 8, kg: 1, b: 'praxis', q: ['mgb', 'spine'], how: 'Leicht anfangen, nur so tief, wie der Rücken gerade bleibt.', weg: 'Das Gewicht drückt von oben auf die ganze Wirbelsäule. Goblet Squat kommt zuerst.' },
    schulter: { n: 'Schulterdrücken im Stehen', g: ['hanteln'], ab: 4, saetze: 2, mal: 10, kg: 1, b: 'praxis', q: ['mgb', 'tos'], how: 'Bauch und Po fest, kein Hohlkreuz.', weg: 'Gewicht über dem Kopf zieht leicht ins Hohlkreuz und drückt auf den Rücken.' },
  };
  // Kleinster Gewichtssprung: Kabel 2,5 kg, Kurzhanteln 2 kg, Maschinen 5 kg. Bei Hanteln zählt das Gewicht pro Hantel
  for (const e of Object.values(UEBUNGEN)) if (e.kg) {
    e.last = true; delete e.kg;
    e.steig ??= { mal: [8, 12], kg: e.g.includes('kabel') ? 2.5 : e.g.includes('hanteln') ? 2 : e.g.includes('lang') ? 2.5 : 5 };
  }
  // Schlägt die App nie vor
  const NIE = [
    ['Sit-ups und Bauchmaschine', 'Sie beugen den unteren Rücken immer wieder unter Last. Plank und Dead Bug trainieren den Bauch ohne das.', ['ortho', 'spine']],
    ['Maschine zum Rumpfdrehen', 'Drehen unter Last. Stattdessen gegen das Verdrehen halten, mit der Pallof Press.', ['prostaff']],
    ['Vorgebeugtes Rudern mit Langhantel', 'Hatte im Vergleich von drei Ruderübungen die höchste Last auf den unteren Rücken.', ['rudern']],
    ['Good Mornings', 'Vorbeugen mit der Stange auf den Schultern, viel Hebel auf die unteren Bandscheiben.', ['spine']],
  ];
  // Höchstens so viele Kraftübungen auf einmal, damit klar bleibt, was guttut
  const MAX = { 2: 4, 3: 5, 4: 6 };
  const AUSD = ['laufband', 'cross', 'rad'];
  const REIHE = ['halten45', 'heben45', 'thrust', 'pallof', 'goblet', 'kabelrudern', 'ruder', 'latzug', 'brust', 'kdruecken', 'tragen', 'klimmzug', 'rdl', 'split', 'kabelbein', 'beinpresse', 'beuger', 'kniebeuge', 'schulter', 'waden'];
  // Ist der Nachfolger dran, entfällt der Vorgänger im Vorschlag
  const STATT = { heben45: 'halten45' };
  /* nr: Phase von heute (1 bis 4), geraete: Kennungen, zu: Übungen, die heute nicht vorgeschlagen werden. Liefert
     jetzt    Vorschlag für heute in Reihenfolge, Aufwärmen zuerst
     auch     passt heute auch, ist aber nicht im Vorschlag
     spaeter  an diesen Geräten möglich, passt aber eher ab einer späteren Phase. Das ist ein Hinweis, starten geht trotzdem */
  function plan(nr, geraete, zu = []) {
    const da = Object.keys(UEBUNGEN).filter(id => UEBUNGEN[id].g.every(x => geraete.includes(x)));
    const ok = da.filter(id => UEBUNGEN[id].ab <= nr && !zu.includes(id));
    const warm = AUSD.find(id => ok.includes(id)), weg = REIHE.filter(id => ok.includes(id)).map(id => STATT[id]);
    const kraft = nr < 2 ? [] : REIHE.filter(id => ok.includes(id) && !weg.includes(id)).slice(0, MAX[nr]);
    const jetzt = [...(warm ? [warm] : []), ...kraft];
    return { jetzt, auch: ok.filter(id => !jetzt.includes(id)), spaeter: da.filter(id => UEBUNGEN[id].ab > nr).sort((a, b) => UEBUNGEN[a].ab - UEBUNGEN[b].ab) };
  }
  // Welche Stufe gilt heute im Gym? Strenger als die Phase: nach mittlerem Schmerz oder Zug bis zum Oberschenkel nur Gehen,
  // ebenso, wenn die letzte Krafteinheit weniger als 40 Stunden her ist
  function stufe({ nr, schub, level, zug, kraftEben }) {
    if (schub || level === 'stark' || zug >= 3) return { nr: 1, grund: 'In den letzten 24 Stunden war es stark oder zog weit ins Bein. Ich schlage heute nur Gehen vor.' };
    if (nr < 2) return { nr: 1, grund: 'In der Phase „Beruhigen“ schlage ich nur Gehen vor.' };
    if (level === 'mittel' || zug >= 2) return { nr: 1, grund: 'Gerade ist es mittel oder zieht in den Oberschenkel. Ich schlage heute nur lockeres Gehen vor.' };
    if (kraftEben) return { nr: 1, grund: 'Kraft war gestern oder heute schon dran. Ich schlage heute nur lockeres Gehen vor.' };
    return { nr, grund: '' };
  }
  const istKraft = id => !!UEBUNGEN[id] && !AUSD.includes(id);
  // Gewicht aus dem Feld: Komma oder Punkt, höchstens zwei Stellen, 0 bis 300 kg. Unlesbares ändert nichts (null)
  function kgLies(text) {
    const t = String(text ?? '').trim().replace(',', '.');
    if (!/^\d{1,3}(\.\d{0,2})?$/.test(t)) return null;
    return Math.min(300, +(+t).toFixed(2));
  }
  const kgText = kg => String(kg ?? 0).replace('.', ',');
  // Dauer in der Zeile: ab 60 Sekunden in Minuten
  const dauerText = s => s >= 60 ? String(+(s / 60).toFixed(1)).replace('.', ',') + ' Min.' : s + ' s';
  // Die Zeile fürs Gewicht, auf der Seite der Übung und in der laufenden Einheit. Ein Tipp auf die Zahl öffnet das Feld
  function kgZeile(e, offen) {
    const n = e.g.includes('hanteln') ? 'Gewicht pro Hantel' : 'Gewicht', d = (e.steig && e.steig.kg) || 1;
    const mitte = offen ? `<input id="gkg" class="kgfeld" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="${n} in Kilogramm" value="${kgText(e.kg)}">`
      : `<button class="kgzahl" data-gkg aria-label="${n}: ${kgText(e.kg)} Kilogramm, ändern">${kgText(e.kg)} kg</button>`;
    return `<div class="st"><span>${n}</span><button data-gst="kg,-${d}" aria-label="${n} weniger">−</button>${mitte}<button data-gst="kg,${d}" aria-label="${n} mehr">+</button></div>`;
  }
  // In der laufenden Einheit steht die Zeile, solange kein Satz läuft: vor dem Satz, in der Pause und danach
  const zeigtGewicht = (e, g) => !!e.last && !g.lauf;
  return { GERAETE, UEBUNGEN, NIE, Q, plan, stufe, istKraft, kgLies, kgText, dauerText, kgZeile, zeigtGewicht };
})();
