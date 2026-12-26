// Übernimmt Einheiten und Schmerzangaben einer Person in ihr Tagebuch Symptide, nur in diese Richtung.
// Wer steht in der Tabelle personen (symptide = 1), wohin in wrangler.jsonc (SYMPTIDE_URL), der Schlüssel ist das Secret SYMPTIDE_KEY. Fehlt er, passiert nichts.
// Jede Änderung kommt erst in die Tabelle „symptide“ und dann auf den Weg. Klappt das nicht, versucht es der Cron später nochmal.
const REICHT = { po: 'bis Po oder Hüfte', ober: 'bis Oberschenkel', wade: 'bis Wade', fuss: 'bis Knöchel oder Fuß' };
const WIE = { besser: 'besser', gleich: 'gleich', schlechter: 'schlechter', raus: 'weiter ins Bein', rein: 'Richtung Po oder Rücken' };
const STARK = { leicht: 1, mittel: 2, stark: 3 }, ART = { kribbeln: 'Kribbeln', taub: 'taub', schwach: 'schwach' };
// Für Einträge von vor dem 25.12.2026, sie haben noch keinen Namen dabei
const NAMEN = { locker: 'Locker', beweglich: 'Beweglich', kraft: 'Kraft', rumpf: 'Rumpf', unterwegs: 'Unterwegs', buero: 'Büro', sitzen: 'Nur sitzen', abend: 'Vor dem Schlafen', bett: 'Im Bett', ruhig: 'Ruhig', gut: 'Tut gut', katalog: 'Mein Katalog', gym: 'Gym' };
const eins = (o, k) => typeof k === 'string' && Object.hasOwn(o, k) ? o[k] : null;
const arten = a => [...new Set((Array.isArray(a?.stellen) ? a.stellen : []).map(s => eins(ART, s?.a)).filter(Boolean))];

// Macht aus einem Eintrag den für Symptide, null heißt: gehört dort nicht hin. Notizen bleiben hier
export function wandle(d) {
  if (!d || typeof d.t !== 'string' || isNaN(Date.parse(d.t))) return null;
  const mit = (o, tags) => ({ ...o, t: d.t, ...(tags.length && { tags }) });
  if (d.kind === 'pain' || d.kind === 'night') {
    const nacht = d.kind === 'night', level = eins(STARK, d.level);
    if (!level && d.level !== 'keine') return null;
    if (!level) return mit({ kind: 'unslip', name: nacht ? 'Nacht ohne Rückenschmerzen' : 'Keine Rückenschmerzen' }, arten(d));
    return mit({ kind: 'symptom', name: 'Rückenschmerzen', level }, [nacht && 'Nacht', eins(REICHT, d.reach), ...arten(d)].filter(Boolean));
  }
  if (d.kind !== 'session') return null;
  const danach = (a, wann) => a ? [eins(WIE, a.dir) && `${wann} ${WIE[a.dir]}`, a.lv === 'keine' ? `${wann} kein Schmerz` : eins(STARK, a.lv) && `${wann} Schmerz ${a.lv}`, ...arten(a).map(x => `${wann} ${x}`)].filter(Boolean) : [];
  const name = typeof d.titel === 'string' && d.titel.trim() ? d.titel.trim().slice(0, 60) : d.r === 'test' ? 'Bewegungstest' : ['Einheit', eins(NAMEN, d.r) || (typeof d.rn === 'string' ? d.rn.trim().slice(0, 40) : '')].filter(Boolean).join(' ');
  return mit({ kind: 'unslip', name }, [d.min > 0 && `etwa ${Math.round(d.min)} Min.`, d.stop && 'abgebrochen', ...danach(d.after, 'danach'), ...danach(d.later, 'später')].filter(Boolean).slice(0, 8));
}

export const TABELLE = 'CREATE TABLE IF NOT EXISTS symptide(path TEXT PRIMARY KEY, ver TEXT NOT NULL, ab INTEGER NOT NULL, n INTEGER NOT NULL)';
export const an = env => !!env.SYMPTIDE_KEY && !!env.SYMPTIDE_URL;
// Vormerken, zusammen mit dem Eintrag selbst zu speichern. ab bleibt stehen, damit nie zwei Fassungen gleichzeitig unterwegs sind
export const merkeVor = (env, ich, path, data) => an(env) && /^log\//.test(path) && (data === null || wandle(data))
  ? [env.DB.prepare('INSERT INTO symptide SELECT ?1,?2,0,0 FROM personen WHERE id=?3 AND symptide=1 ON CONFLICT(path) DO UPDATE SET ver=?2').bind(path, crypto.randomUUID(), ich)] : [];

const RUHE = 6e4; // so lange gehört ein Eintrag dem Lauf, der ihn gerade sendet
export async function sende(env, ms = Date.now()) {
  if (!an(env)) return;
  const db = env.DB, url = env.SYMPTIDE_URL;
  // Höchstens 8 je Lauf: Jeder braucht vier Abfragen, der Gratis-Tarif erlaubt 50 je Aufruf
  const { results } = await db.prepare('SELECT path FROM symptide WHERE ab<=? ORDER BY ab LIMIT 8').bind(ms).all();
  for (const { path } of results) for (let i = 0; i < 3; i++) {
    if (!(await db.prepare('UPDATE symptide SET ab=? WHERE path=? AND ab<=?').bind(ms + RUHE, path, ms).run()).meta.changes) break;
    const z = await db.prepare('SELECT ver, n FROM symptide WHERE path=?').bind(path).first();
    const roh = await db.prepare('SELECT data FROM eintraege WHERE nutzer=(SELECT id FROM personen WHERE symptide=1) AND path=?').bind(path).first('data');
    let status = 0;
    try { status = (await fetch(url, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.SYMPTIDE_KEY }, body: JSON.stringify({ id: path.slice(4), data: roh ? wandle(JSON.parse(roh)) : null }) })).status; } catch (_) {}
    if (status !== 200) console.log('Symptide', status); // nie den Inhalt ins Protokoll
    if (status !== 200 && status !== 400) { // später nochmal, immer seltener bis einmal pro Stunde
      await db.prepare('UPDATE symptide SET ab=?, n=n+1 WHERE path=?').bind(ms + Math.min(2 ** z.n, 60) * 6e4, path).run();
      break;
    }
    if ((await db.prepare('DELETE FROM symptide WHERE path=? AND ver=?').bind(path, z.ver).run()).meta.changes) break;
    await db.prepare('UPDATE symptide SET ab=0 WHERE path=?').bind(path).run(); // inzwischen geändert: gleich die neue Fassung
  }
}
