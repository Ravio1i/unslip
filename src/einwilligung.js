// Die ausdrückliche Einwilligung in Gesundheitsdaten (ADR-0013). Ohne sie nimmt der Server keine Einträge an und gibt keine weiter.
// Die Fassung steigt, wenn sich ändert, wozu jemand Ja sagt. Dann fragt die App neu (FASSUNG in public/store.js)
export const FASSUNG = 1;
export const TABELLE = 'CREATE TABLE IF NOT EXISTS einwilligungen(nutzer TEXT PRIMARY KEY, fassung INTEGER NOT NULL, t INTEGER NOT NULL)';
// Bedingung für SQL, wer ist die Spalte oder der Platzhalter mit der Person
export const gilt = wer => `EXISTS(SELECT 1 FROM einwilligungen WHERE nutzer=${wer} AND fassung=${FASSUNG})`;
export const eingewilligt = async (db, ich) => !!await db.prepare(`SELECT ${gilt('?1')} da`).bind(ich).first('da');
// Gilt nur mit der Anmeldung, aus der das Ja kommt. Wird gleichzeitig alles gelöscht, ist sie weg, und das Ja darf den Widerruf nicht aufheben.
// Liefert false, wenn nichts gespeichert wurde
export const willigeEin = async (db, ich, sitzung, jetzt = Date.now()) => (await db.prepare('INSERT OR REPLACE INTO einwilligungen SELECT p.id, ?2, ?3 FROM personen p JOIN sitzungen s ON s.nutzer=p.id WHERE p.id=?1 AND s.id=?4 AND s.bis>?3').bind(ich, FASSUNG, jetzt, sitzung).run()).meta.changes > 0;
