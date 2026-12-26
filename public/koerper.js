// Körper zum Drehen und Bemalen. Eine Stelle ist {lv, r, p}: Stärke des Schmerzes, Radius in mm und Punkte [x,y,z, x,y,z, ...] in mm.
// Kribbeln, taub und schwach sind kein Schmerz: Dort steht statt lv die Art in a.
// y=0 ist der Boden, +z vorn, +x die linke Körperseite. Netz: koerper.bin aus MakeHuman (CC0), gebaut mit werkzeug/koerper.mjs.
// Der obere Teil sind reine Funktionen ohne Browser: welcher Körperteil ist das, und wie weit zieht es damit ins Bein?
globalThis.Koerper = (() => {
  const STAERKE = ['leicht', 'mittel', 'stark'], ARTEN = { kribbeln: 'Kribbeln', taub: 'Taub', schwach: 'Schwach' }, MAX = 96, PUNKT = 26, PINSEL = 36;
  // Dieselben Stufen wie überall: 0 Rücken, 1 Po und Hüfte, 2 Oberschenkel, 3 Wade, 4 Fuß. Alles unter dem Kniegelenk zählt als Wade
  const ZUG = { huefte: 1, po: 1, leiste: 1, ohinten: 2, knie: 2, wade: 3, fuss: 4 };
  const NAME = { kopf: 'Kopf', nacken: 'Hals und Nacken', schulter: 'Schulter', arm: 'Arm', brust: 'Brust', bauch: 'Bauch', ruecken: 'Oberer Rücken', kreuz: 'Unterer Rücken', huefte: 'Hüfte', po: 'Po', leiste: 'Leiste', ohinten: 'Oberschenkel', knie: 'Knie', wade: 'Unterschenkel', fuss: 'Fuß' };
  const zwischen = (a, b, y) => { const f = (a[1] - y) / (a[1] - b[1]); return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f]; };
  const H = [107, 913, 5], K = [150, 501, 39], F = [190, 73, 24]; // Hüft-, Knie- und Sprunggelenk
  // Ein Punkt wird zu {t Körperteil, s Seite, w vorn/hinten/außen/innen}
  function teil(x, y, z) {
    const a = Math.abs(x), s = a < 25 ? '' : x < 0 ? 'rechts' : 'links';
    if (y > 1520) return { t: 'kopf', s: '' };
    if (y > 850 && (a > 300 || a > Math.max(190, 114 + (1392 - y) * .895))) return { t: y > 1310 ? 'schulter' : 'arm', s };
    if (y > 1430 && a < 100) return { t: 'nacken', s };
    if (y > 1330 && a > 120) return { t: 'schulter', s };
    const vorn = z > -5, seitlich = a > 125 && Math.abs(z + 5) < 75;
    if (y > 1050) return { t: vorn ? y > 1180 ? 'brust' : 'bauch' : y > 1180 ? 'ruecken' : 'kreuz', s };
    if (y > 830 && seitlich) return { t: 'huefte', s };
    if (vorn ? y > 960 : y > 1000) return { t: vorn ? 'bauch' : 'kreuz', s };
    if (y > (vorn ? 830 : 800)) return { t: vorn ? 'leiste' : 'po', s };
    if (y < 100) return { t: 'fuss', s };
    const [mx, mz] = y > K[1] ? zwischen(H, K, y) : zwischen(K, F, y), dx = a - mx, dz = z - mz;
    return { t: y > 560 ? 'ohinten' : y > 475 ? 'knie' : 'wade', s: x < 0 ? 'rechts' : 'links', w: Math.abs(dz) > Math.abs(dx) ? dz > 0 ? 'vorn' : 'hinten' : dx > 0 ? 'außen' : 'innen' };
  }
  const punkte = st => { const o = []; for (let i = 0; i + 2 < st.p.length; i += 3) o.push(teil(st.p[i], st.p[i + 1], st.p[i + 2])); return o; };
  const alle = l => l.flatMap(punkte);
  const schmerz = l => l.filter(s => !s.a), farbe = s => s.a ? 3 + Object.keys(ARTEN).indexOf(s.a) : STAERKE.indexOf(s.lv);
  // Ohne Art zählt nur der Schmerz
  const weit = (l, a = '') => Math.max(0, ...alle(l.filter(s => (s.a || '') === a)).map(o => ZUG[o.t] || 0));
  // „ruecken“ steht in den Einträgen für den ganzen Rücken, so wie bei der Auswahl aus der Liste
  const orte = l => [...new Set(alle(schmerz(l)).map(o => o.t === 'kreuz' ? 'ruecken' : o.t))];
  const staerkste = l => STAERKE[Math.max(-1, ...schmerz(l).map(s => STAERKE.indexOf(s.lv)))] || '';
  const beideBeine = l => new Set(alle(l).filter(o => ZUG[o.t] > 1).map(o => o.s)).size > 1;
  const und = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0] || '';
  function name(st) {
    const m = new Map();
    for (const o of punkte(st)) { const e = m.get(o.t) || m.set(o.t, { s: new Set(), w: new Set() }).get(o.t); if (o.s) e.s.add(o.s); if (o.w) e.w.add(o.w); }
    return [...m].map(([t, e]) => [NAME[t], e.s.size === 1 ? [...e.s][0] : e.s.size ? 'beidseitig' : '', e.w.size > 2 ? 'rundum' : und([...e.w])].filter(Boolean).join(' ')).join(', ');
  }
  const mitArt = st => (st.a ? ARTEN[st.a] + ': ' : '') + name(st);
  // Aus Einträgen nur übernehmen, was wirklich eine Stelle ist
  const lies = r => (Array.isArray(r?.stellen) ? r.stellen : []).filter(s => s && (s.a ? Object.hasOwn(ARTEN, s.a) : STAERKE.includes(s.lv)) && Array.isArray(s.p) && s.p.length > 2 && s.p.length % 3 === 0 && s.p.every(Number.isFinite)).map(s => ({ ...(s.a ? { a: s.a } : { lv: s.lv }), r: s.r === PUNKT ? PUNKT : PINSEL, p: s.p }));
  const frei = l => MAX - l.reduce((n, s) => n + s.p.length / 3, 0);

  // Gesamtansicht über mehrere Tage. tage = je Tag eine Liste von Stellen. Gezählt werden Tage, nicht Einträge,
  // sonst zählt ein Tag mit vielen Nachfragen mehrfach. Je Tag gilt die stärkste Stelle, insgesamt die häufigste Stärke, bei Gleichstand die stärkere
  const meist = w => w.reduce((b, v, i) => v > 0 && v >= w[b] ? i : b, 0);
  // Je Netzpunkt (xyz in mm) Stärke 0 bis 2 und Deckkraft 0 bis 1: öfter = kräftiger
  // Selten bleibt bei 0,7, darunter sieht Orange wie blasses Rot aus
  function haeufig(tage, xyz) {
    const n = xyz.length / 3, w = new Float32Array(n * 3), rand = new Float32Array(n), a = new Float32Array(n), l = new Uint8Array(n), lv = new Uint8Array(n);
    for (const tag of tage) {
      a.fill(0); l.fill(0);
      for (const { p, r: r0, lv: k } of tag) {
        const r = Math.max(r0, 32), g = Math.max(0, STAERKE.indexOf(k)), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; p.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v - r); hi[i % 3] = Math.max(hi[i % 3], v + r); });
        for (let i = 0; i < n; i++) {
          const x = xyz[i * 3], y = xyz[i * 3 + 1], z = xyz[i * 3 + 2]; if (x < lo[0] || x > hi[0] || y < lo[1] || y > hi[1] || z < lo[2] || z > hi[2]) continue;
          let d = 1e9;
          for (let j = 0; j + 2 < p.length; j += 3) {
            if (p[j + 1] < 800 && p[j] * x < 0) continue; // nie auf das andere Bein
            let X = p[j], Y = p[j + 1], Z = p[j + 2];
            if (j) { const vx = p[j - 3], vy = p[j - 2], vz = p[j - 1], qx = X - vx, qy = Y - vy, qz = Z - vz, q = qx * qx + qy * qy + qz * qz; if (q > 0 && q < 8100) { const f = Math.min(1, Math.max(0, ((x - vx) * qx + (y - vy) * qy + (z - vz) * qz) / q)); X = vx + qx * f; Y = vy + qy * f; Z = vz + qz * f; } }
            d = Math.min(d, Math.hypot(x - X, y - Y, z - Z));
          }
          const s = Math.min(1, Math.max(0, (1 - d / r) / .3)); if (!s) continue;
          a[i] = Math.max(a[i], s); l[i] = Math.max(l[i], g);
        }
      }
      for (let i = 0; i < n; i++) if (a[i]) { w[i * 3 + l[i]] += a[i]; rand[i] = Math.max(rand[i], a[i]); }
    }
    let m = 1; for (let i = 0; i < n; i++) m = Math.max(m, w[i * 3] + w[i * 3 + 1] + w[i * 3 + 2]);
    for (let i = 0; i < n; i++) { const v = [w[i * 3], w[i * 3 + 1], w[i * 3 + 2]]; lv[i] = meist(v); a[i] = rand[i] * (.7 + .3 * (v[0] + v[1] + v[2]) / m); }
    return { lv, a };
  }
  // Teilt alle Kanten, die länger als max sind, bis keine mehr übrig ist. Sonst fransen Flecken auf den großen Dreiecken aus
  function feiner(pos, nor, idx, max) {
    const P = [...pos], N = [...nor]; let I = [...idx];
    for (let runde = 0; runde < 6; runde++) {
      const m = new Map(), neu = [], mitte = (a, b) => {
        const k = a < b ? a * 1e6 + b : b * 1e6 + a; let i = m.get(k); if (i !== undefined) return i;
        const p = [0, 1, 2].map(j => (P[a * 3 + j] + P[b * 3 + j]) / 2); i = -1;
        if (Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) > max) { i = P.length / 3; const n = [0, 1, 2].map(j => N[a * 3 + j] + N[b * 3 + j]), l = Math.hypot(...n) || 1; P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); }
        m.set(k, i); return i;
      };
      for (let t = 0; t < I.length; t += 3) {
        let e = [I[t], I[t + 1], I[t + 2]], q = [mitte(e[0], e[1]), mitte(e[1], e[2]), mitte(e[2], e[0])]; const n = q.filter(i => i >= 0).length;
        if (!n) { neu.push(...e); continue; }
        if (n === 3) { neu.push(e[0], q[0], q[2], q[0], e[1], q[1], q[2], q[1], e[2], q[0], q[1], q[2]); continue; }
        while (n === 1 ? q[0] < 0 : q[2] >= 0) { e = [e[1], e[2], e[0]]; q = [q[1], q[2], q[0]]; }
        if (n === 1) neu.push(e[0], q[0], e[2], q[0], e[1], e[2]); else neu.push(q[0], e[1], q[1], e[0], q[0], q[1], e[0], q[1], e[2]);
      }
      if (neu.length === I.length) break; I = neu;
    }
    return { pos: P, nor: N, idx: I };
  }
  // Dieselbe Zählung als Liste, häufigste Stelle zuerst
  function uebersicht(tage) {
    const m = new Map();
    for (const tag of tage) {
      const h = new Map();
      for (const s of tag) for (const o of punkte(s)) { const k = NAME[o.t] + (o.s ? ' ' + o.s : ''); h.set(k, Math.max(h.get(k) ?? 0, STAERKE.indexOf(s.lv))); }
      for (const [k, g] of h) { const e = m.get(k) || m.set(k, [0, 0, 0]).get(k); e[g]++; }
    }
    return [...m].map(([name, w]) => ({ name, tage: w[0] + w[1] + w[2], lv: STAERKE[meist(w)] })).sort((x, y) => y.tage - x.tage || STAERKE.indexOf(y.lv) - STAERKE.indexOf(x.lv));
  }

  // Ab hier Browser
  let netz = null;
  const lade = () => netz ??= fetch('/koerper.bin').then(r => { if (!r.ok) throw new Error('netz'); return r.arrayBuffer(); }).then(b => {
    const [n, m] = new Uint32Array(b, 0, 2), q = new Int16Array(b, 8, n * 3), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(q, v => v / 1e4), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, 8 + n * 6, m), 1)); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }).catch(e => { netz = null; throw e; });
  const SICHT = { ganz: [.875, 1.9], ruecken: [1.0, .85], beine: [.47, 1.08] }, WINKEL = { hinten: Math.PI, rechts: -Math.PI / 2, vorn: 0, links: Math.PI / 2 };
  // Leicht, mittel, stark, dann Kribbeln, taub, schwach. Passt zu den Farben in index.html
  const FARBEN = [0xffd93b, 0xf58a1f, 0xe23b35, 0x12b8c9, 0x7a3fd0, 0x3a4256];
  const lin = c => new THREE.Color(c).convertSRGBToLinear();

  // neu(stelle) meldet einen fertigen Punkt oder Bereich, darf(ok) fragt vorher, ob gerade gemalt werden kann, und liefert {lv} oder {a}
  // bereit() sagt ohne Meldung, ob eine Stärke gewählt ist. Vorher dreht oder scrollt Wischen auch auf dem Körper
  async function make({ neu, darf, bereit }) {
    const T = THREE, geo = await lade(), cv = document.createElement('canvas'), rd = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
    // aF trägt die Gesamtansicht: Farbe mal Deckkraft, Deckkraft. Das feinere Netz dafür entsteht erst, wenn sie gebraucht wird
    let fein = null; const uG = { value: 0 };
    rd.outputEncoding = T.sRGBEncoding; cv.setAttribute('role', 'img');
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, .1, 30), uD = { value: Array.from({ length: MAX }, () => new T.Vector4()) }, uN = { value: 0 }, uA = { value: 1 };
    sc.add(new T.HemisphereLight(0xffffff, 0x4a5c9a, .7));
    const L = new T.DirectionalLight(0xfff4e8, .7), L2 = new T.DirectionalLight(0xa9c3ff, .35); sc.add(L, L2);
    const mat = new T.MeshStandardMaterial({ color: lin(0xb9c5e6), roughness: .8, metalness: 0 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uD, uN, uG, uA, uC: { value: FARBEN.map(lin) } });
      s.vertexShader = 'varying vec3 vP;attribute vec4 aF;varying vec4 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vF=aF;');
      // Jeder Punkt färbt eine Kugel ein, negatives w verbindet ihn mit dem davor. Unterhalb des Schritts nie auf das andere Bein
      s.fragmentShader = `varying vec3 vP;varying vec4 vF;uniform float uG;uniform float uA;uniform vec4 uD[${MAX}];uniform int uN;uniform vec3 uC[6];\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec4 fleck=uG>.5&&vF.a>.004?vec4(vF.rgb/vF.a,vF.a):vec4(0.);
        for(int i=0;i<${MAX};i++){if(i>=uN)break;vec4 d=uD[i];if(d.y<.8&&d.x*vP.x<0.)continue;
          float w=abs(d.w),st=floor(w),r=w-st;vec3 n=d.xyz;if(d.w<0.){vec3 v=uD[i-1].xyz,q=d.xyz-v;n=v+q*clamp(dot(vP-v,q)/dot(q,q),0.,1.);}
          float e=distance(vP,n)/r;if(e>1.)continue;
          vec3 c=st<.5?uC[0]:st<1.5?uC[1]:st<2.5?uC[2]:st<3.5?uC[3]:st<4.5?uC[4]:uC[5];
          if(r<.03)c=mix(c,vec3(1.),smoothstep(.72,.78,e));
          float a=1.-smoothstep(r<.03?.93:.82,1.,e);fleck=vec4(mix(fleck.rgb,c,a),max(fleck.a,a));}
        fleck.a*=uA;diffuseColor.rgb=mix(diffuseColor.rgb,fleck.rgb,fleck.a);`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=fleck.rgb*fleck.a*.22;');
    };
    const k = new T.Mesh(geo, mat); sc.add(k);
    const z = { w: Math.PI, y: SICHT.ganz[0], h: SICHT.ganz[1] }; let ziele = {}, liste = [], strich = null, zw = 0, za = 0, B = 0, H0 = 0;
    const male = () => {
      const l = strich ? [...liste, strich] : liste; let n = 0;
      for (const s of l) for (let i = 0; i + 2 < s.p.length && n < MAX; i += 3) { const p = s.p, nah = i && Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2], p[i + 2] - p[i - 1]), w = farbe(s) + s.r / 1e3; uD.value[n++].set(p[i] / 1e3, p[i + 1] / 1e3, p[i + 2] / 1e3, nah && nah < 90 ? -w : w); }
      uN.value = n; zeichne();
    };
    const stell = () => {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
      if (w !== B || h !== H0) { B = w; H0 = h; rd.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rd.setSize(w, h, false); cam.aspect = w / h; }
      const d = z.h / 2 / Math.tan(Math.PI / 18);
      cam.position.set(Math.sin(z.w) * d, z.y, Math.cos(z.w) * d); cam.lookAt(0, z.y, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      L.position.set(Math.sin(z.w - .6) * 3, 3.2, Math.cos(z.w - .6) * 3); L2.position.set(Math.sin(z.w + 1.9) * 3, 1.5, Math.cos(z.w + 1.9) * 3);
      return true;
    };
    const zeichne = () => { cancelAnimationFrame(zw); zw = requestAnimationFrame(() => { if (stell()) rd.render(sc, cam); }); };
    // Weich zur gewünschten Ansicht, auf dem kürzeren Weg herum
    function fahr(neuesZiel) {
      cancelAnimationFrame(za); const ziel = ziele = { ...ziele, ...neuesZiel }; const von = { ...z }, t0 = performance.now(); if (ziel.w != null) { const d = (ziel.w - von.w) % (2 * Math.PI); ziel.w = von.w + (d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d); }
      const lauf = t => { let f = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : Math.min(1, Math.max(0, (t - t0) / 320)); const e = f * f * (3 - 2 * f); for (const i in ziel) z[i] = von[i] + (ziel[i] - von[i]) * e; zeichne(); if (f < 1) za = requestAnimationFrame(lauf); else ziele = {}; };
      za = requestAnimationFrame(lauf);
    }
    // Für den Rückblick: Flecken weich gegen die des nächsten Tages tauschen, dabei wiegt sich der Körper leicht hin und her
    let zb = 0, zs = 0; const ruhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches, fest = () => { cancelAnimationFrame(zb); uA.value = 1; };
    function blende(l) {
      cancelAnimationFrame(zb); const a0 = uA.value, t0 = performance.now(); let neuL = false;
      const setz = () => { neuL = true; uG.value = 0; k.geometry = geo; liste = l; cv.setAttribute('aria-label', l.length ? 'Körper mit Markierungen: ' + l.map(mitArt).join('. ') : 'Körper ohne Markierung'); male(); };
      if (ruhig()) { setz(); return fest(); }
      const weg = liste.length ? 160 : 0, lauf = t => { const d = Math.max(0, t - t0); if (d < weg) uA.value = a0 * (1 - d / weg); else { if (!neuL) setz(); uA.value = Math.min(1, (d - weg) / 280); } zeichne(); if (d < weg + 280) zb = requestAnimationFrame(lauf); };
      zb = requestAnimationFrame(lauf);
    }
    function wiege(an) {
      cancelAnimationFrame(zs); if (!an || ruhig()) return; const t0 = performance.now(); let alt = 0;
      const lauf = t => { if (!cv.isConnected) return; const s = Math.sin(Math.max(0, t - t0) / 1100) * .32; if (!finger.size) { z.w += s - alt; zeichne(); } alt = s; zs = requestAnimationFrame(lauf); };
      zs = requestAnimationFrame(lauf);
    }
    const ray = new T.Raycaster(), maus = new T.Vector2();
    const treffer = (x, y) => { const b = cv.getBoundingClientRect(); if (!b.width || !stell()) return null; ray.setFromCamera(maus.set((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam); const t = ray.intersectObject(k)[0]; return t ? t.point.toArray().map(v => Math.round(v * 1e3)) : null; };
    const finger = new Map(); let tipp = false, art = '', start = null, letzt = null, zwei = null;
    const lage = () => { const [a, b] = [...finger.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
    const tupf = q => { const p = strich.p, n = p.length; if (n >= 3 * frei(liste) || n && Math.hypot(p[n - 3] - q[0], p[n - 2] - q[1], p[n - 1] - q[2]) < PINSEL) return; p.push(...q); };
    // Senkrecht wischen neben dem Körper scrollt die Seite. Auf dem Körper oder mit zwei Fingern gehört die Geste dem Modell
    cv.addEventListener('touchstart', e => { if (e.cancelable && (e.touches.length > 1 || neu && bereit() && treffer(e.touches[0].clientX, e.touches[0].clientY))) e.preventDefault(); }, { passive: false });
    cv.addEventListener('pointerdown', e => {
      if (e.button) return; cancelAnimationFrame(za); ziele = {}; finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      if (finger.size === 2) { art = 'zoom'; strich = null; zwei = lage(); return male(); }
      if (finger.size > 2) return;
      start = letzt = { x: e.clientX, y: e.clientY }; const q = neu && treffer(e.clientX, e.clientY);
      tipp = !!q && !bereit(); if (!q || tipp) { art = 'dreh'; return; }
      const was = darf(liste); if (!was) { art = ''; return; }
      art = 'mal'; strich = { ...was, r: PUNKT, p: q }; male();
    });
    cv.addEventListener('pointermove', e => {
      const f = finger.get(e.pointerId); if (!f) return; const vx = e.clientX - f.x; f.x = e.clientX; f.y = e.clientY;
      if (art === 'zoom' && finger.size === 2) { const l = lage(), m = z.h / Math.max(1, cv.clientHeight); z.h = Math.min(1.9, Math.max(.4, z.h * zwei.d / l.d)); z.y = Math.min(1.6, Math.max(.1, z.y + (l.y - zwei.y) * m)); z.w -= (l.x - zwei.x) * .012; zwei = l; zeichne(); }
      else if (art === 'dreh') { z.w -= vx * .012; zeichne(); }
      else if (art === 'mal') {
        if (strich.r === PUNKT && Math.hypot(f.x - start.x, f.y - start.y) < 10) return;
        strich.r = PINSEL; const n = Math.max(1, Math.ceil(Math.hypot(f.x - letzt.x, f.y - letzt.y) / 8));
        for (let i = 1; i <= n; i++) { const q = treffer(letzt.x + (f.x - letzt.x) * i / n, letzt.y + (f.y - letzt.y) * i / n); if (q) tupf(q); }
        letzt = { x: f.x, y: f.y }; male();
      }
    });
    const los = ab => e => { if (!finger.delete(e.pointerId)) return; if (tipp && !ab && art === 'dreh' && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) darf(liste); tipp = false; if (art === 'mal') { const s = strich; strich = null; art = ''; if (ab) male(); else neu(s); } if (!finger.size) art = ''; };
    cv.addEventListener('pointerup', los(false)); cv.addEventListener('pointercancel', los(true));
    cv.addEventListener('webglcontextrestored', () => male());
    new ResizeObserver(zeichne).observe(cv);
    return {
      cv,
      // Viele Tage auf einmal. Danach zeigt zeig() wieder einzelne Stellen
      blende, wiege,
      gesamt(tage, art = '') {
        fest(); wiege(false);
        if (!fein) {
          const g = geo.attributes, f = feiner(g.position.array, g.normal.array, geo.index.array, .011); fein = new T.BufferGeometry();
          fein.setAttribute('position', new T.Float32BufferAttribute(f.pos, 3)); fein.setAttribute('normal', new T.Float32BufferAttribute(f.nor, 3)); fein.setAttribute('aF', new T.BufferAttribute(new Float32Array(f.pos.length / 3 * 4), 4)); fein.setIndex(f.idx); fein.computeBoundingSphere();
        }
        liste = []; uG.value = 1; k.geometry = fein; const aF = fein.attributes.aF, c = (art ? Array(3).fill(FARBEN[farbe({ a: art })]) : FARBEN).map(lin), { lv, a } = haeufig(tage, fein.attributes.position.array.map(v => v * 1e3));
        for (let i = 0; i < a.length; i++) { const f = c[lv[i]]; aF.setXYZW(i, f.r * a[i], f.g * a[i], f.b * a[i], a[i]); } aF.needsUpdate = true;
        cv.setAttribute('aria-label', 'Körper mit allen Stellen: ' + uebersicht(tage).map(o => o.name).join(', ')); male();
      },
      zeig(l) { fest(); wiege(false); uG.value = 0; k.geometry = geo; liste = l; cv.setAttribute('aria-label', l.length ? 'Körper mit Markierungen: ' + l.map(mitArt).join('. ') : 'Körper ohne Markierung'); male(); },
      sicht: s => fahr({ y: SICHT[s][0], h: SICHT[s][1] }), dreh: w => fahr({ w: WINKEL[w] }),
      // Ganzer Körper, von der Seite gesehen, auf der die meisten Punkte liegen
      hin(l) { let x = 0, n = 0, h = 0; for (const s of l) for (let i = 0; i < s.p.length; i += 3) { x += s.p[i]; h += s.p[i + 2] > 5 ? 1 : -1; n++; } z.w = h > 0 ? 0 : Math.PI; if (n) z.w += Math.max(-.5, Math.min(.5, x / n / 200)) * (h > 0 ? 1 : -1); z.y = SICHT.ganz[0]; z.h = SICHT.ganz[1]; zeichne(); },
    };
  }
  return { STAERKE, MAX, PUNKT, PINSEL, teil, weit, orte, staerkste, beideBeine, name, mitArt, ARTEN, lies, frei, haeufig, uebersicht, feiner, make, SICHTEN: { ganz: 'Ganz', ruecken: 'Rücken und Po', beine: 'Beine' }, SEITEN: { hinten: 'Hinten', rechts: 'Rechts', vorn: 'Vorn', links: 'Links' } };
})();
