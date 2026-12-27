// Rückblick: zählt aus, was in den Einträgen auffällt. Reine Funktionen ohne Browser, ganz ohne KI.
// Nur die fertigen Zeilen gehen an die KI, und nur, wenn die Person es eingeschaltet hat (src/ki.js).
// Die Schwellen (3 Tage, 2 Nächte, 3 Einträge) sind eine eigene Festlegung gegen Zufallsfunde, kein geprüfter Standard.
globalThis.Rueckblick = (() => {
  const TAG = 864e5, AB = 3, RE = ['ruecken', 'po', 'ober', 'wade', 'fuss'], LY = { keine: 0, leicht: 1, mittel: 2, stark: 3 };
  const tagNr = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / TAG); };
  const ZEITEN = [['Nachts', h => h < 5, 'Nacht', '0–5'], ['Morgens', h => h >= 5 && h < 11, 'Morgen', '5–11'], ['Tagsüber', h => h >= 11 && h < 17, 'Tag', '11–17'], ['Abends', h => h >= 17, 'Abend', '17–24']];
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
  // Raster für den Verlauf: die letzten 7 Tage, heute zuerst, je Tag vier Tageszeiten. Ein Feld nennt den stärksten Schmerz und wie weit es höchstens zieht,
  // ids sind die Einträge dahinter. Ein Feld ohne Eintrag ist null, damit es nie wie schmerzfrei aussieht. N: { lvl, reach }, reach darf null sein
  function raster(rows, N, ms = Date.now()) {
    const heute = tagNr(ms), jetzt = new Date(ms), tage = Array.from({ length: 7 }, (_, i) => ({ d: new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() - i), felder: ZEITEN.map(() => null) }));
    const dazu = (id, t, lv, weit, nacht) => { const tag = tage[heute - tagNr(t)]; if (!tag || !(lv in LY)) return;
      // Der Eintrag „Nacht“ kommt oft erst morgens und zählt trotzdem zur Nacht
      const z = nacht ? 0 : ZEITEN.findIndex(x => x[1](new Date(t).getHours())), f = tag.felder[z] || (tag.felder[z] = { lv, weit: null, ids: [] });
      if (LY[lv] > LY[f.lv]) f.lv = lv; if (weit != null && weit >= 0) f.weit = Math.max(f.weit ?? 0, weit); if (!f.ids.includes(id)) f.ids.push(id); };
    for (const r of rows) {
      if (r.kind === 'session') { for (const a of [r.after, r.later]) if (a) dazu(r.id, a.t || r.t, a.lv, a.lv === 'keine' ? 0 : N.reach(a)); }
      else if (r.kind === 'night' || r.kind === 'pain' && (r.level || r.num != null)) dazu(r.id, r.t, N.lvl(r), N.reach(r), r.kind === 'night');
    }
    return tage;
  }
  return { AB, ZEITEN, rueck, raster };
})();
