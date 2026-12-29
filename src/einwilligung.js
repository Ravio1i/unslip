// Die ausdrückliche Einwilligung in Gesundheitsdaten (ADR-0013). Ohne sie nimmt der Server keine Einträge an und gibt keine weiter.
// Die Fassung steigt, wenn sich ändert, wozu jemand Ja sagt. Dann fragt die App neu (FASSUNG in public/store.js)
export const FASSUNG = 1;
export const TABELLE = 'CREATE TABLE IF NOT EXISTS einwilligungen(nutzer TEXT PRIMARY KEY, fassung INTEGER NOT NULL, t INTEGER NOT NULL)';
// Bedingung für SQL, wer ist die Spalte oder der Platzhalter mit der Person
export const gilt = wer => `EXISTS(SELECT 1 FROM einwilligungen WHERE nutzer=${wer} AND fassung=${FASSUNG})`;
export const eingewilligt = async (db, ich) => !!await db.prepare(`SELECT ${gilt('?1')} da`).bind(ich).first('da');
export const willigeEin = (db, ich, jetzt = Date.now()) => db.prepare('INSERT OR REPLACE INTO einwilligungen SELECT id, ?2, ?3 FROM personen WHERE id=?1').bind(ich, FASSUNG, jetzt).run();
