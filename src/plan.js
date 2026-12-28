// Welche Erinnerungen sind gerade fällig? Reine Funktion, damit sie testbar bleibt.
// „Kurz bewegen“ ist zu Beginn aus (wie PLAN in public/app.js): bis zu zwölf Mitteilungen am Tag gibt es nur, wenn jemand sie wählt
export const STANDARD = { runden: true, slots: ['7:30', '13:00', '20:30'], bewegen: false, von: 9, bis: 20, frage: true };
const TZ = 'Europe/Berlin';
export function lokal(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms).map(x => [x.type, x.value]));
  return { tag: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
const alsMin = s => { const [h, m] = String(s).split(':'); return +h * 60 + +(m || 0); };
// Der Plan kommt vom Handy: nur gültige Uhrzeiten und Stunden übernehmen
const stunde = (x, d) => Number.isInteger(x) && x >= 0 && x <= 23 ? x : d;
export function sauber(plan) {
  const p = { ...STANDARD, ...plan };
  const slots = (Array.isArray(p.slots) ? p.slots : STANDARD.slots).filter(s => /^([01]?\d|2[0-3]):[0-5]\d$/.test(s)).slice(0, 8);
  return { ...p, von: stunde(p.von, 9), bis: stunde(p.bis, 20), slots };
}
// Spaziergang: Das Handy meldet in meta/uhr, wann er endet (bis in ms). Bei Pause und Abbruch löscht es bis wieder
const NACHHOLEN = 5 * 6e4;
export const uhrBald = (ms, u) => Number.isFinite(u?.bis) && u.bis > ms - NACHHOLEN && u.bis < ms + 6e4;
export const uhrLaeuft = (ms, u) => Number.isFinite(u?.bis) && u.bis > ms && u.bis < ms + 60 * 6e4;
export const uhrMeldung = u => ({ key: `uhr-${u.bis}`, art: 'uhr', titel: Number.isInteger(u.min) && u.min > 1 ? `${u.min} Minuten sind um` : 'Die Zeit ist um', text: 'Dein Spaziergang ist geschafft. Tipp an und sag kurz, wie es war.' });
// uhr: Wer gerade spazieren geht, muss nicht ans Bewegen erinnert werden
// eintraege: log-Dokumente der letzten Stunden, neueste zuerst
export function faellig(ms, plan, eintraege, uhr) {
  const p = sauber(plan), { tag, min } = lokal(ms), aus = [];
  const trifft = z => min >= z && min < z + 5; // holt einen verpassten Lauf bis zu 5 Minuten nach
  const slots = p.slots.map(alsMin);
  if (p.runden) slots.forEach((z, i) => { if (trifft(z)) aus.push({ key: `${tag}-r${z}`, art: 'runde', titel: 'Zeit für deine Einheit', text: 'Tipp kurz an, wie es ist. Dann kommt die passende Einheit.' }); });
  if (p.bewegen && !uhrLaeuft(ms, uhr)) for (let h = p.von; h <= p.bis; h++) {
    if (!trifft(h * 60) || p.runden && slots.some(z => Math.abs(z - h * 60) < 20)) continue;
    const eben = eintraege.some(e => (e.kind === 'move' || e.kind === 'session') && ms - Date.parse(e.t) < 30 * 6e4);
    if (!eben) aus.push({ key: `${tag}-b${h}`, art: 'bewegen', titel: 'Kurz bewegen', text: 'Steh auf und geh ein paar Schritte.', bewegt: true });
  }
  if (p.frage) for (const e of eintraege) {
    if (e.kind !== 'session' || !e.after || e.offen || e.later || e.leise) continue; // leise: abends und im Bett weckt nichts
    const her = ms - Date.parse(e.after.t);
    const test = e.r === 'test'; // Nach einem Bewegungstest wird schon nach 10 Minuten gefragt
    // Inzwischen selbst etwas eingetragen: Die Frage ist beantwortet, wie in public/erkunden.js (beantwortet)
    const ab = Date.parse(e.after.t) + 6e5, danach = a => !!a && Date.parse(a.t) >= ab;
    if (eintraege.some(x => x.kind === 'pain' && danach(x) || !test && x !== e && x.kind === 'session' && (danach(x.after) || danach(x.later)))) continue;
    if (her >= (test ? 10 : 15) * 6e4 && her < 60 * 6e4) aus.push({ key: `frage-${e.id}`, art: 'frage', titel: 'Wie ist es jetzt?', text: test ? 'Eine kurze Frage zu deinem Bewegungstest.' : 'Eine kurze Frage zu deiner letzten Einheit.' });
  }
  return aus;
}
