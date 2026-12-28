// Übernimmt Einheiten und Schmerzangaben einer Person in ihr Tagebuch Symptide, nur in diese Richtung.
// Wer per Knopf verbunden ist (src/verbindung.js), hat einen eigenen Schlüssel. Daneben gilt bis zur Umstellung die Verbindung von früher:
// eine Person mit symptide = 1 in personen, Ziel SYMPTIDE_URL in wrangler.jsonc, Schlüssel ist das Secret SYMPTIDE_KEY.
// Jede Änderung kommt erst in die Tabelle „symptide_wartet“ und dann auf den Weg. Klappt das nicht, versucht es der Cron später nochmal.
import { geht, oeffne, zieheUm } from './verbindung.js';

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

export const TABELLEN = [
  // Die Warteschlange von früher, ohne Person. sende leert sie in die neue
  'CREATE TABLE IF NOT EXISTS symptide(path TEXT PRIMARY KEY, ver TEXT NOT NULL, ab INTEGER NOT NULL, n INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS symptide_wartet(nutzer TEXT NOT NULL, path TEXT NOT NULL, ver TEXT NOT NULL, ab INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(nutzer, path))',
];
export const altDa = env => !!env.SYMPTIDE_KEY && !!env.SYMPTIDE_URL;
export const an = env => altDa(env) || geht(env);
const ja = x => x ? 1 : 0;
// Vormerken, zusammen mit dem Eintrag selbst zu speichern. ab bleibt stehen, damit nie zwei Fassungen gleichzeitig unterwegs sind
export const merkeVor = (env, ich, path, data) => an(env) && /^log\//.test(path) && (data === null || wandle(data))
  ? [env.DB.prepare(`INSERT INTO symptide_wartet SELECT ?1,?2,?3,0,0 WHERE ?4 AND EXISTS(SELECT 1 FROM symptide_verbindung WHERE nutzer=?1) OR ?5 AND EXISTS(SELECT 1 FROM personen WHERE id=?1 AND symptide=1)
    ON CONFLICT(nutzer, path) DO UPDATE SET ver=?3`).bind(ich, path, crypto.randomUUID(), ja(geht(env)), ja(altDa(env)))] : [];

const RUHE = 6e4; // so lange gehört ein Eintrag dem Lauf, der ihn gerade sendet
export async function sende(env, ms = Date.now()) {
  if (!an(env)) return;
  const db = env.DB, getrennt = new Set();
  if (altDa(env)) await db.batch(zieheUm(db));
  // Höchstens 8 je Lauf: Jeder braucht vier Abfragen, der Gratis-Tarif erlaubt 50 je Aufruf
  const { results } = await db.prepare(`SELECT w.nutzer, w.path, CASE WHEN ?2 THEN v.schluessel END eigen FROM symptide_wartet w JOIN personen p ON p.id=w.nutzer LEFT JOIN symptide_verbindung v ON v.nutzer=w.nutzer
    WHERE w.ab<=?1 AND (?2 AND v.schluessel IS NOT NULL OR ?3 AND p.symptide=1) ORDER BY w.ab LIMIT 8`).bind(ms, ja(geht(env)), ja(altDa(env))).all();
  for (const { nutzer, path, eigen } of results) for (let i = 0; i < 3 && !getrennt.has(nutzer); i++) {
    if (!(await db.prepare('UPDATE symptide_wartet SET ab=? WHERE nutzer=? AND path=? AND ab<=?').bind(ms + RUHE, nutzer, path, ms).run()).meta.changes) break;
    const z = await db.prepare('SELECT ver, n FROM symptide_wartet WHERE nutzer=? AND path=?').bind(nutzer, path).first();
    if (!z) break; // gerade getrennt
    const roh = await db.prepare('SELECT data FROM eintraege WHERE nutzer=? AND path=?').bind(nutzer, path).first('data');
    let status = 0;
    try {
      const url = eigen ? env.SYMPTIDE_APP + '/api/unslip' : env.SYMPTIDE_URL, key = eigen ? await oeffne(env, nutzer, eigen) : env.SYMPTIDE_KEY;
      status = (await fetch(url, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify({ id: path.slice(4), data: roh ? wandle(JSON.parse(roh)) : null }) })).status;
    } catch (_) {}
    if (status !== 200) console.log('Symptide', status); // nie den Inhalt ins Protokoll
    // In Symptide getrennt. Hat sich die Person inzwischen neu verbunden, gilt das nur dem alten Schlüssel, und der Eintrag geht später mit dem neuen
    if (status === 401 && eigen) {
      getrennt.add(nutzer);
      if ((await db.prepare('DELETE FROM symptide_verbindung WHERE nutzer=? AND schluessel=?').bind(nutzer, eigen).run()).meta.changes) await db.prepare('DELETE FROM symptide_wartet WHERE nutzer=?').bind(nutzer).run();
      break;
    }
    if (status !== 200 && status !== 400) { // später nochmal, immer seltener bis einmal pro Stunde
      await db.prepare('UPDATE symptide_wartet SET ab=?, n=n+1 WHERE nutzer=? AND path=?').bind(ms + Math.min(2 ** z.n, 60) * 6e4, nutzer, path).run();
      break;
    }
    if ((await db.prepare('DELETE FROM symptide_wartet WHERE nutzer=? AND path=? AND ver=?').bind(nutzer, path, z.ver).run()).meta.changes) break;
    await db.prepare('UPDATE symptide_wartet SET ab=0 WHERE nutzer=? AND path=?').bind(nutzer, path).run(); // inzwischen geändert: gleich die neue Fassung
  }
}
