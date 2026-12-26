// Baut public/koerper.bin aus dem Grundnetz von MakeHuman (CC0, github.com/makehumancommunity/makehuman).
// Aufruf: node werkzeug/koerper.mjs /pfad/zu/makehuman
// Durchschnitt aus allen Vorlagen für junge Erwachsene, dadurch eine neutrale Figur ohne Geschlecht und Herkunft.
// Aufbau: Uint32 Punkte, Uint32 Ecken, dann Int16 x,y,z in Zehntelmillimetern, dann Uint16 Dreiecke. y=0 ist der Boden, +z ist vorn, +x ist links.
import { readFileSync, writeFileSync } from 'node:fs';
const D = process.argv[2] + '/makehuman/data/', v = [], teile = {};
let g = '';
for (const z of readFileSync(D + '3dobjs/base.obj', 'utf8').split('\n')) {
  const [a, ...r] = z.trim().split(/\s+/);
  if (a === 'v') v.push(r.map(Number)); else if (a === 'g') g = r[0]; else if (a === 'f') (teile[g] ??= []).push(r.map(x => parseInt(x) - 1));
}
const ziel = (n, w) => { for (const z of readFileSync(`${D}targets/macrodetails/${n}.target`, 'utf8').split('\n')) { const [i, x, y, h] = z.trim().split(/\s+/); if (/^\d+$/.test(i)) { v[i][0] += x * w; v[i][1] += y * w; v[i][2] += h * w; } } };
for (const s of ['female', 'male']) { for (const h of ['african', 'asian', 'caucasian']) ziel(`${h}-${s}-young`, 1 / 6); ziel(`universal-${s}-young-averagemuscle-averageweight`, 1 / 2); }
// Brust glätten, damit die Figur eine schlichte Puppe bleibt
const nb = new Map(); for (const f of teile.body) f.forEach((a, i) => { const b = f[(i + 1) % f.length]; (nb.get(a) || nb.set(a, new Set()).get(a)).add(b); (nb.get(b) || nb.set(b, new Set()).get(b)).add(a); });
const mitte = [...nb.keys()].filter(i => v[i][1] > 2 && v[i][1] < 5 && Math.abs(v[i][0]) < 1.6).reduce((a, i) => v[i][2] > v[a][2] ? i : a, [...nb.keys()].find(i => v[i][1] > 2 && v[i][1] < 5)), sp = v[mitte].slice();
const brust = [...nb.keys()].filter(i => Math.hypot(Math.abs(v[i][0]) - Math.abs(sp[0]), v[i][1] - sp[1], v[i][2] - sp[2]) < .75);
for (let n = 0; n < 3000; n++) { const m = brust.map(i => [0, 1, 2].map(k => [...nb.get(i)].reduce((s, j) => s + v[j][k], 0) / nb.get(i).size)); brust.forEach((i, j) => { v[i] = m[j]; }); }
const fl = [...teile.body, ...teile['helper-l-eye'], ...teile['helper-r-eye']], nr = new Map(), p = [], ix = [];
const boden = Math.min(...teile.body.flat().map(i => v[i][1])), hoch = Math.max(...teile.body.flat().map(i => v[i][1])) - boden, M = 17500 / hoch; // 1,75 m
const nimm = i => { if (!nr.has(i)) { nr.set(i, nr.size); p.push(Math.round(v[i][0] * M), Math.round((v[i][1] - boden) * M), Math.round(v[i][2] * M)); } return nr.get(i); };
for (const f of fl) { const q = f.map(nimm); for (let i = 2; i < q.length; i++) ix.push(q[0], q[i - 1], q[i]); }
writeFileSync(new URL('../public/koerper.bin', import.meta.url), Buffer.concat([Buffer.from(new Uint32Array([nr.size, ix.length]).buffer), Buffer.from(new Int16Array(p).buffer), Buffer.from(new Uint16Array(ix).buffer)]));
console.log(nr.size, 'Punkte', ix.length / 3, 'Dreiecke');
