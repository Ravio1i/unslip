import { DatabaseSync } from 'node:sqlite';

// Kleiner Ersatz für D1 im Speicher, mit den Methoden, die der Server nutzt
export function d1() {
  const s = new DatabaseSync(':memory:');
  const satz = (sql, w = []) => ({
    bind: (...x) => satz(sql, x),
    lauf() { const p = s.prepare(sql); return /^\s*SELECT/i.test(sql) ? { results: p.all(...w), meta: {} } : { results: [], meta: { changes: Number(p.run(...w).changes) } }; },
    async all() { return this.lauf(); }, async run() { return this.lauf(); },
    async first(k) { const z = this.lauf().results[0]; return z ? k ? z[k] : z : null; },
  });
  return { roh: s, prepare: sql => satz(sql), async batch(l) { s.exec('BEGIN'); try { const r = l.map(x => x.lauf()); s.exec('COMMIT'); return r; } catch (e) { s.exec('ROLLBACK'); throw e; } } };
}
