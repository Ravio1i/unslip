// Übernimmt Einheiten und Schmerzangaben einer Person in ihr Tagebuch Symptide, nur in diese Richtung.
// Wer per Knopf verbunden ist (src/verbindung.js), hat einen eigenen Schlüssel. Daneben gilt bis zur Umstellung die Verbindung von früher:
// eine Person mit symptide = 1 in personen, Ziel SYMPTIDE_URL in wrangler.jsonc, Schlüssel ist das Secret SYMPTIDE_KEY.
// Jede Änderung kommt erst in die Tabelle „symptide_wartet“ und dann auf den Weg. Klappt das nicht, versucht es der Cron später nochmal.
import { geht, oeffne, zieheUm } from './verbindung.js';
import { gilt } from './einwilligung.js';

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
  const db = env.DB, neu = ja(geht(env)), alt = ja(altDa(env));
  if (alt) await db.batch(zieheUm(db));
  // Ohne Einwilligung geht nur noch raus, dass ein Eintrag gelöscht ist.
  // Höchstens 8 je Lauf: Jeder braucht drei Abfragen, der Gratis-Tarif erlaubt 50 je Aufruf
  const { results } = await db.prepare(`SELECT w.nutzer, w.path FROM symptide_wartet w JOIN personen p ON p.id=w.nutzer LEFT JOIN symptide_verbindung v ON v.nutzer=w.nutzer
    WHERE w.ab<=?1 AND (?2 AND v.schluessel IS NOT NULL OR ?3 AND p.symptide=1)
    AND (${gilt('w.nutzer')} OR NOT EXISTS(SELECT 1 FROM eintraege e WHERE e.nutzer=w.nutzer AND e.path=w.path)) ORDER BY w.ab LIMIT 8`).bind(ms, neu, alt).all();
  for (const { nutzer, path } of results) for (let i = 0; i < 3; i++) {
    if (!(await db.prepare('UPDATE symptide_wartet SET ab=? WHERE nutzer=? AND path=? AND ab<=?').bind(ms + RUHE, nutzer, path, ms).run()).meta.changes) break;
    // Wohin es geht, wird für jeden Eintrag und jede Fassung neu gelesen: Die Person kann sich inzwischen verbunden oder getrennt haben
    const z = await db.prepare(`SELECT w.ver, w.n, e.data, CASE WHEN ?3 THEN v.schluessel END eigen, p.symptide FROM symptide_wartet w JOIN personen p ON p.id=w.nutzer
      LEFT JOIN symptide_verbindung v ON v.nutzer=w.nutzer LEFT JOIN eintraege e ON e.nutzer=w.nutzer AND e.path=w.path WHERE w.nutzer=?1 AND w.path=?2`).bind(nutzer, path, neu).first();
    if (!z || !z.eigen && !(alt && z.symptide)) break;
    let status = 0;
    try {
      const url = z.eigen ? env.SYMPTIDE_APP + '/api/unslip' : env.SYMPTIDE_URL, key = z.eigen ? await oeffne(env, nutzer, z.eigen) : env.SYMPTIDE_KEY;
      status = (await fetch(url, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify({ id: path.slice(4), data: z.data ? wandle(JSON.parse(z.data)) : null }) })).status;
    } catch (_) {}
    if (status !== 200) console.log('Symptide', status); // nie den Inhalt ins Protokoll
    // In Symptide getrennt: Verbindung und Wartendes zusammen weg. Hat sich die Person inzwischen neu verbunden, gilt das nur dem alten Schlüssel
    if (status === 401 && z.eigen) {
      await db.batch([
        db.prepare('DELETE FROM symptide_wartet WHERE nutzer=?1 AND EXISTS(SELECT 1 FROM symptide_verbindung WHERE nutzer=?1 AND schluessel=?2)').bind(nutzer, z.eigen),
        db.prepare('DELETE FROM symptide_verbindung WHERE nutzer=? AND schluessel=?').bind(nutzer, z.eigen),
      ]);
      break;
    }
    if (status !== 200 && status !== 400) { // später nochmal, immer seltener bis einmal pro Stunde
      await db.prepare('UPDATE symptide_wartet SET ab=?, n=n+1 WHERE nutzer=? AND path=?').bind(ms + Math.min(2 ** z.n, 60) * 6e4, nutzer, path).run();
      break;
    }
    if ((await db.prepare('DELETE FROM symptide_wartet WHERE nutzer=? AND path=? AND ver=?').bind(nutzer, path, z.ver).run()).meta.changes) break;
    await db.prepare('UPDATE symptide_wartet SET ab=0 WHERE nutzer=? AND path=?').bind(nutzer, path).run(); // inzwischen geändert oder neu verbunden: gleich nochmal
  }
}
