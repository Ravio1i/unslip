import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/koerper.js';
import '../public/nerv.js';
import '../public/phase.js';
const { stand } = globalThis.Nerv, MS = Date.parse('2026-12-23T18:00:00Z'), H = 36e5, vor = h => new Date(MS - h * H).toISOString();
const WADE = [-170, 350, -50], FUSS = [-200, 40, 100], LINKS = [170, 350, -50];
const pain = (h, level, reach, stellen) => ({ kind: 'pain', t: vor(h), level, reach, ...(stellen ? { stellen } : {}) });
const nerv = (h, o) => ({ id: 'n' + h, kind: 'nerv', t: vor(h), was: [], zug: 0, lv: 0, ...o });
const taub = p => ({ a: 'taub', r: 26, p }), weh = p => ({ lv: 'leicht', r: 26, p }), art = (...r) => stand(r, MS).art;

test('Nur Schmerz warnt nie, bei Wade oder stark kommt eine ruhige Frage', () => {
  assert.equal(art(), ''); assert.equal(art(pain(1, 'leicht', 'po')), '');
  assert.equal(art(pain(1, 'leicht', 'wade')), 'frage'); assert.equal(art(pain(1, 'stark', 'ruecken')), 'frage');
  assert.equal(art({ kind: 'session', t: vor(1), after: { lv: 'leicht', dir: 'schlechter', t: vor(1) } }), 'frage');
});
test('Nach „Nein“ kommt die Frage erst bei Verschlechterung oder nach 7 Tagen wieder', () => {
  const nein = nerv(20, { neu: false, zug: 3, lv: 1 });
  assert.equal(art(pain(1, 'leicht', 'wade'), nein), '');
  assert.equal(art(pain(1, 'leicht', 'fuss'), nein), 'frage'); assert.equal(art(pain(1, 'mittel', 'wade'), nein), 'frage');
  assert.equal(art(pain(1, 'leicht', 'wade'), nerv(8 * 24, { neu: false, zug: 3, lv: 1 })), 'frage');
});
test('Markierte Taubheit fragt, ob sie neu ist. Neu warnt, bis es untersucht oder weg ist', () => {
  const p = pain(2, 'keine', 'ruecken', [taub(WADE)]);
  assert.deepEqual([stand([p], MS).art, stand([p], MS).was], ['neu', ['taub']]);
  const ja = nerv(1, { was: ['taub'], neu: true });
  assert.equal(art(p, ja), 'warn'); assert.equal(art(pain(0, 'keine', 'ruecken'), nerv(24 * 20, { was: ['taub'], neu: true })), 'warn');
  assert.equal(art(p, ja, nerv(.5, { was: ['taub'], neu: false, ende: 'arzt', tief: 3 })), '');
  assert.equal(art(nerv(1, { was: ['schwach'] })), 'neu');
});
test('Bekanntes fragt nicht jedes Mal, Tieferes, Neues oder Wiedergekommenes schon', () => {
  const k = nerv(24, { was: ['taub'], neu: false, tief: 3 }), p = st => pain(1, 'leicht', 'po', st);
  assert.equal(art(p([taub(WADE)]), k), ''); assert.equal(art(p([taub(FUSS)]), k), 'neu');
  assert.equal(art(p([{ a: 'schwach', r: 26, p: WADE }]), k), 'neu');
  assert.equal(art(p([taub(WADE)]), k, nerv(10, { was: ['taub'], neu: false, ende: 'weg', tief: 3 })), 'neu');
});
test('Beide Beine bleiben ein Warnzeichen, auch bei Schmerz und Kribbeln, auch nach „Nein“', () => {
  assert.equal(art(pain(1, 'leicht', 'wade', [weh(WADE), weh(LINKS)]), nerv(.5, { neu: false, zug: 3, lv: 1 })), 'beide');
  assert.equal(art(pain(1, 'keine', 'ruecken', [{ a: 'kribbeln', r: 26, p: [...WADE] }, { a: 'kribbeln', r: 26, p: LINKS }])), 'beide');
});
test('Kribbeln zählt als Zug ins Bein, aber nicht als Schmerz', () => {
  const l = [{ a: 'kribbeln', r: 26, p: WADE }, weh([-90, 900, -120])], K = globalThis.Koerper;
  assert.equal(K.weit(l), 1); assert.equal(K.weit(l, 'kribbeln'), 3); assert.equal(K.staerkste(l), 'leicht'); assert.deepEqual(K.orte(l), ['po']);
  assert.equal(K.lies({ stellen: l }).length, 2); assert.equal(K.mitArt(l[0]).startsWith('Kribbeln: '), true); assert.equal(K.lies({ stellen: [{ a: 'x', r: 26, p: WADE }] }).length, 0);
  const g = { p: 'erholen', seit: vor(100) };
  assert.equal(globalThis.Phase.stand([{ kind: 'pain', t: vor(1), level: 'leicht', reach: 'po', krib: 'wade' }], g, MS).schub, true);
  assert.equal(globalThis.Phase.stand([{ kind: 'pain', t: vor(1), level: 'leicht', reach: 'po' }], g, MS).schub, false);
});
test('Anruf nur bei stark, Bein und taub zusammen oder bei echten Warnzeichen', () => {
  const ruf = (...r) => stand(r, MS).ruf, T = [taub(WADE)];
  assert.equal(ruf(), false); assert.equal(ruf(pain(1, 'stark', 'fuss')), false);
  assert.equal(ruf(pain(1, 'mittel', 'wade', T)), false); assert.equal(ruf(pain(1, 'stark', 'ruecken', [taub([0, 900, -100])])), false);
  assert.equal(ruf(pain(1, 'stark', 'wade', T)), true); assert.equal(ruf(pain(6, 'stark', 'wade', T)), false);
  assert.equal(ruf(pain(1, 'stark', 'wade'), nerv(.5, { was: ['taub'] })), true);
  const bekannt = nerv(24, { was: ['taub'], neu: false, tief: 3 });
  assert.equal(ruf(pain(1, 'stark', 'wade', T), bekannt), true); assert.notEqual(art(pain(1, 'stark', 'wade', T), bekannt), 'neu');
  assert.equal(ruf(pain(1, 'stark', 'wade', T), nerv(.5, { was: ['taub'], neu: false, ende: 'arzt', tief: 3 })), false);
  // Ohne starken Schmerz, aber neu oder beidseitig
  assert.equal(ruf(pain(2, 'keine', 'ruecken', T), nerv(1, { was: ['taub'], neu: true })), true);
  assert.equal(ruf(pain(1, 'leicht', 'wade', [weh(WADE), weh(LINKS)])), true);
});
test('Nachträglich ergänzte Taubheit wird trotz früherem „Nein“ nachgefragt', () => {
  const nein = nerv(1, { neu: false, zug: 3, lv: 3 }), p = pain(2, 'stark', 'wade', [taub(WADE)]);
  assert.equal(art({ ...p, korr: vor(.5) }, nein), 'neu');
  assert.equal(art({ ...pain(2, 'mittel', 'wade'), korr: vor(.5) }, nein), '');
});
