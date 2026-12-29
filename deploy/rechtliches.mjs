// Setzt Name, Anschrift und Adresse in Impressum und Datenschutz ein: node deploy/rechtliches.mjs [Ordner]
// Das Repo ist öffentlich, darum stehen dort nur Platzhalter. Die Werte kommen aus dem Secret IMPRESSUM,
// vier Zeilen: Name, Straße mit Hausnummer, Postleitzahl mit Ort, E-Mail-Adresse.
// Fehlt etwas, bricht der Deploy ab. Meldungen nennen nie einen Wert, denn das Protokoll ist öffentlich.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FELDER = [['NAME', /\S+ \S+/], ['STRASSE', /\S+.*\d/], ['ORT', /^\d{5} \S+/], ['MAIL', /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i]];
const maske = t => t.replace(/[&<>"]/g, z => `&#${z.charCodeAt(0)};`);

export function angaben(roh = '') {
  const zeilen = roh.trim().split(/\r?\n/).map(z => z.trim());
  if (zeilen.length !== FELDER.length) throw new Error('Das Secret IMPRESSUM fehlt oder hat nicht genau vier Zeilen (README, Abschnitt One-time setup)');
  return Object.fromEntries(FELDER.map(([feld, form], i) => {
    if (!form.test(zeilen[i])) throw new Error(`Im Secret IMPRESSUM passt Zeile ${i + 1} nicht (${feld})`);
    return [feld, maske(zeilen[i])];
  }));
}

export function fertig(ordner, roh) {
  const werte = angaben(roh);
  let seiten = 0;
  for (const name of readdirSync(ordner, { recursive: true }).filter(n => n.endsWith('.html'))) {
    const datei = join(ordner, name), vorher = readFileSync(datei, 'utf8');
    const text = vorher.replace(/\{\{(\w+)\}\}/g, (ganz, feld) => werte[feld] ?? ganz);
    if (text.includes('{{')) throw new Error(`Unbekannter Platzhalter in ${name}`);
    if (text !== vorher) { writeFileSync(datei, text); seiten++; }
  }
  if (seiten < 2) throw new Error('Impressum und Datenschutz nicht gefunden');
}

if (process.argv[1]?.endsWith('rechtliches.mjs')) {
  try { fertig(process.argv[2] || 'public', process.env.IMPRESSUM); }
  catch (e) { console.error(`::error::${e.message}`); process.exit(1); }
}
