// Rückblick: zählt aus, was in den Einträgen auffällt. Reine Funktionen ohne Browser, ganz ohne KI.
// Nur die fertigen Zeilen gehen an die KI, und nur, wenn die Person es eingeschaltet hat (src/ki.js).
// Die Schwellen (3 Tage, 2 Nächte, 3 Einträge) sind eine eigene Festlegung gegen Zufallsfunde, kein geprüfter Standard.
globalThis.Rueckblick = (() => {
  const TAG = 864e5, AB = 3, RE = ['ruecken', 'po', 'ober', 'wade', 'fuss'], LY = { keine: 0, leicht: 1, mittel: 2, stark: 3 };
  const tagNr = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / TAG); };
  const ZEITEN = [['Nachts', h => h < 5, 'Nacht', 0, 5], ['Morgens', h => h >= 5 && h < 11, 'Morgen', 5, 11], ['Tagsüber', h => h >= 11 && h < 17, 'Tag', 11, 17], ['Abends', h => h >= 17, 'Abend', 17, 24]];
  const an = n => n === 1 ? 'an 1 Tag' : `an ${n} Tagen`;
  // N: Texte der App { NP, runde, lvl, zug }, tage: 7 oder 30
  function rueck(rows, tage, N, ms = Date.now()) {
    const heute = tagNr(ms), mit = rows.map(r => ({ r, alt: heute - tagNr(r.t), h: new Date(r.t).getHours() })), jetzt = mit.filter(x => x.alt >= 0 && x.alt < tage), davor = mit.filter(x => x.alt >= tage && x.alt < 2 * tage);
    const schlimm = l => LY[l] >= 2, tageMit = (L, f) => new Set(L.filter(f).map(x => x.alt)).size;
    // Jede Angabe zur Stärke, auch nach Einheiten
    const werte = L => L.flatMap(x => x.r.kind === 'session' ? [x.r.after, x.r.later].filter(a => a && a.lv in LY).map(a => ({ alt: x.alt, h: a.t ? new Date(a.t).getHours() : x.h, lv: a.lv, z: N.zug(a) }))
      : ['pain', 'night'].includes(x.r.kind) && N.lvl(x.r) in LY ? [{ alt: x.alt, h: x.h, nacht: x.r.kind === 'night', lv: N.lvl(x.r), z: N.zug(x.r) }] : []);
    const W = werte(jetzt), aktiv = tageMit(jetzt, () => true), zeilen = [], ki = [];
    // Die KI bekommt nur Zeilen, aus denen klar etwas folgt. Im Test riet sie sonst zu „Kraft“, obwohl es danach schlechter war, oder zu weniger Bewegung
    const auch = z => { zeilen.push(z); ki.push(z); };
    if (aktiv < AB) return { aktiv, zeilen, ki, wenig: true };
    const nS = tageMit(W, w => schlimm(w.lv)), nW = tageMit(W, () => true), V = werte(davor), vS = tageMit(V, w => schlimm(w.lv));
    if (nW >= AB) zeilen.push(`Mittel oder stark: ${an(nS)} von ${nW}` + (tageMit(V, () => true) >= AB ? `, davor ${an(vS)} von ${tageMit(V, () => true)}` : ''));
    const weit = tageMit(W, w => w.z >= 3); if (weit) zeilen.push(`Zog bis in Wade oder Fuß: ${an(weit)} von ${nW}`);
    const zeit = ZEITEN.map(([n, f]) => { const L = W.filter(w => !w.nacht && f(w.h)); return { n, g: L.length, s: L.filter(w => schlimm(w.lv)).length }; }).filter(z => z.g >= 3 && z.s * 2 >= z.g).sort((a, b) => b.s / b.g - a.s / a.g)[0];
    if (zeit) auch(`${zeit.n}: ${zeit.s} von ${zeit.g} Einträgen mittel oder stark`);
    const nacht = jetzt.filter(x => x.r.kind === 'night' && x.r.level in LY), gut = nacht.filter(x => !schlimm(x.r.level)).length;
    if (nacht.length >= 2) zeilen.push(`Nächte: ${gut} von ${nacht.length} mit wenig oder keinem Schmerz`);
    // Lagen, bei denen sich etwas wiederholt: die beste und die schlechteste, höchstens je eine
    const lage = Object.keys(N.NP).map(p => { const L = nacht.filter(x => (x.r.pos || []).includes(p)); return { p, g: L.length, a: L.length ? L.filter(x => !schlimm(x.r.level)).length / L.length : 0 }; }).filter(l => l.g >= 2).sort((a, b) => b.a - a.a || b.g - a.g);
    const zl = l => `Nächte mit „${N.NP[l.p]}“: ${Math.round(l.a * l.g)} von ${l.g} mit wenig oder keinem Schmerz`;
    if (lage.length && lage[0].a >= .5) (lage[0].a >= .7 ? auch : z => zeilen.push(z))(zl(lage[0]));
    const schlecht = lage[lage.length - 1]; if (schlecht && schlecht.a < .5) auch(zl(schlecht));
    const R = new Map(); for (const { r } of jetzt) if (r.kind === 'session' && r.r && r.r !== 'test' && r.rn !== 'Gemischt') { const d = [r.later, r.after].map(a => a && a.dir).find(d => ['besser', 'gleich', 'schlechter', 'raus'].includes(d)) || (r.stop ? 'raus' : ''); if (d) R.set(r.r, [...(R.get(r.r) || []), d]); }
    for (const [k, l] of [...R].sort((a, b) => b[1].length - a[1].length).slice(0, 3)) { const b = l.filter(d => d === 'besser').length, s = l.filter(d => d === 'schlechter' || d === 'raus').length;
      if (l.length >= 2 && (b || s)) zeilen.push(`Einheit „${N.runde(k)}“: danach ${[b && `${b} Mal besser`, s && `${s} Mal schlechter`].filter(Boolean).join(', ')}, bei ${l.length} Einheiten`); }
    const nB = tageMit(jetzt, x => ['move', 'session'].includes(x.r.kind)); (nB * 2 < tage ? auch : z => zeilen.push(z))(`Bewegt oder geübt: ${an(nB)} von ${tage}`);
    // Dasselbe für die Anzeige: Kacheln, Punkte je Lage (neueste Nacht zuerst) und Einheiten
    const bild = { von: nW, schlimm: nS, davor: tageMit(V, () => true) >= AB ? { schlimm: vS, von: tageMit(V, () => true) } : null, weit, bewegt: nB, zeit: zeit || null,
      lagen: Object.keys(N.NP).map(p => ({ p, l: nacht.filter(x => (x.r.pos || []).includes(p)).sort((a, b) => a.r.t < b.r.t ? 1 : -1).map(x => x.r.level) })).filter(l => l.l.length).sort((a, b) => b.l.filter(x => !schlimm(x)).length / b.l.length - a.l.filter(x => !schlimm(x)).length / a.l.length || b.l.length - a.l.length),
      runden: [...R].map(([r, l]) => ({ r, n: l.length, besser: l.filter(d => d === 'besser').length, schlechter: l.filter(d => d === 'schlechter' || d === 'raus').length })) };
    // Die Einheit, die klar geholfen hat: mindestens 2 Mal und meistens besser, nie schlechter
    bild.gut = bild.runden.filter(r => r.besser >= 2 && !r.schlechter && r.besser * 2 > r.n).sort((a, b) => b.besser - a.besser)[0] || null;
    return { aktiv, zeilen, ki, wenig: false, bild };
  }
  // Jede Angabe zur Stärke für „Verlauf“, auch nach Einheiten. Ohne Schmerz zieht es nirgends hin
  const angaben = (rows, N) => rows.flatMap(r => r.kind === 'session' ? [r.after, r.later].filter(Boolean).map(a => ({ id: r.id, t: a.t || r.t, lv: a.lv, weit: N.reach(a) }))
    : r.kind === 'night' || r.kind === 'pain' && (r.level || r.num != null) ? [{ id: r.id, t: r.t, lv: N.lvl(r), weit: N.reach(r), nacht: r.kind === 'night' }] : [])
    .filter(a => a.lv in LY).map(a => ({ ...a, weit: a.lv === 'keine' ? 0 : a.weit != null && a.weit >= 0 ? a.weit : null }));
  const schnitt = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const letzte = (d, n) => Array.from({ length: n }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - (n - 1 - i)));
  // Tageszeit über 4 Wochen: je Tageszeit eine Reihe von 28 Tagen, ältester zuerst, mit dem stärksten Schmerz (0 kein bis 3 stark).
  // Ein Tag ohne Eintrag ist null, damit er nie wie schmerzfrei aussieht.
  // Eine Aussage gibt es erst ab 10 Tagen und nur für Tageszeiten mit 5 Tagen, wenn sie sich im Schnitt um eine halbe Stufe unterscheiden.
  // Was höchstens 0,2 Stufen auseinanderliegt, gilt als gleich. Eigene Festlegung gegen Zufallsfunde, kein geprüfter Standard
  const TAGE_AB = 10, ZEIT_AB = 5;
  function tageszeit(rows, N, ms = Date.now()) {
    const heute = tagNr(ms), jetzt = new Date(ms), n = 28, je = ZEITEN.map(() => Array(n).fill(null)), alle = new Set();
    for (const a of angaben(rows, N)) { const i = n - 1 - (heute - tagNr(a.t)); if (i < 0 || i >= n) continue;
      // Der Eintrag „Nacht“ kommt oft erst morgens und zählt trotzdem zur Nacht
      const reihe = je[a.nacht ? 0 : ZEITEN.findIndex(z => z[1](new Date(a.t).getHours()))]; reihe[i] = Math.max(reihe[i] ?? 0, LY[a.lv]); alle.add(i); }
    const zeiten = je.map(reihe => { const l = reihe.filter(x => x != null); return { reihe, schnitt: schnitt(l), genug: l.length >= ZEIT_AB }; }), tage = letzte(jetzt, n);
    const g = zeiten.map((z, i) => ({ i, s: z.schnitt, ok: z.genug })).filter(z => z.ok), wenig = alle.size < TAGE_AB || g.length < 2;
    if (wenig) return { tage, zeiten, wenig, schlimm: [], gut: [] };
    const hoch = Math.max(...g.map(z => z.s)), tief = Math.min(...g.map(z => z.s)), klar = hoch - tief >= .5, nah = (w, l) => klar ? l.filter(z => Math.abs(z.s - w) <= .2).map(z => z.i) : [];
    return { tage, zeiten, wenig, schlimm: nah(hoch, g), gut: nah(tief, g) };
  }
  // Besserung über 4 Wochen, ältester Tag zuerst: je Tag der Schnitt aller Angaben, dazu der Schnitt der letzten 7 Tage als Linie.
  // Linie erst ab 10 Tagen mit Angaben und nur, wo 4 der 7 Tage welche haben. Eigene Festlegung gegen Zufallsfunde, kein geprüfter Standard
  const LINIE_AB = 10, FENSTER_AB = 4;
  function trend(rows, N, ms = Date.now()) {
    const heute = tagNr(ms), jetzt = new Date(ms), n = 28, je = Array.from({ length: n }, () => []);
    for (const a of angaben(rows, N)) { const i = n - 1 - (heute - tagNr(a.t)); if (je[i]) je[i].push(a); }
    const reihe = f => { const w = je.map(l => l.map(f).filter(x => x != null)), v = w.map(schnitt), genug = v.filter(x => x != null).length >= LINIE_AB;
      return v.map((x, i) => { const F = v.slice(Math.max(0, i - 6), i + 1).filter(y => y != null); return { v: x, n: w[i].length, linie: genug && F.length >= FENSTER_AB ? schnitt(F) : null }; }); };
    const woche = (a, b) => { const T = je.slice(a, b).filter(l => l.length); return { von: T.length, schlimm: T.filter(l => l.some(x => LY[x.lv] >= 2)).length }; };
    return { tage: letzte(jetzt, n), stark: reihe(a => LY[a.lv]), weit: reihe(a => a.weit), woche: woche(21, 28), davor: woche(14, 21), wenig: je.filter(l => l.length).length < LINIE_AB };
  }
  return { AB, ZEITEN, rueck, tageszeit, trend };
})();
