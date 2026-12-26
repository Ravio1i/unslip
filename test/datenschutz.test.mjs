// Die Beispiele sind zusammengesetzt, damit die Prüfung nicht an ihrem eigenen Test hängen bleibt
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pruefe, pruefeDiff, namensliste } from '../.github/scripts/datenschutz.mjs';

const HASH = 'a'.repeat(42) + 'B', person = n => `"x": { "name": "${n}", "co` + `de": "${HASH}" }`;

test('erkennt Codes, Adressen und Nummern', () => {
  for (const z of [person('Erika'), `INSERT INTO personen VALUES('x', 'Erika', '${HASH}')`, 'Code: ABCD2345' + 'EFGH', 'mail an erika.muster' + '@web.de', 'Tel. 0171 ' + '2345678', 'DE12 3456 ' + '7890 1234 5678 90'])
    assert.equal(pruefe(z).length, 1, z);
});

test('lässt Erfundenes und normalen Code durch', () => {
  for (const z of [person('Test'), 'a@b.de', 'x@example.com', 'Co-Authored-By: Claude <noreply@anthropic.com>', 'const ZEICHEN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";', '"database_id": "77df59a4-5f13-4825-9450-61a56ad98165"', 'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1'])
    assert.deepEqual(pruefe(z), [], z);
});

test('Namen kommen aus der privaten Liste, ganze Wörter, egal wie geschrieben', () => {
  const l = namensliste({ PRIVATE_NAMEN: 'Lisa\nJörg, X' }, '/gibt/es/nicht');
  assert.deepEqual(l, ['Lisa', 'Jörg']);
  for (const z of ['für Lisa', 'lisa: {', 'Lisas Zugang', 'JÖRG']) assert.equal(pruefe(z, l).length, 1, z);
  assert.deepEqual(pruefe('Elisabeth und Lisabon', l), []);
});

test('nennt Datei und Zeile, nie den Wert', () => {
  const d = `diff --git a/w.jsonc b/w.jsonc\n--- a/w.jsonc\n+++ b/w.jsonc\n@@ -3,0 +4,2 @@\n+ok\n+${person('Erika')}\ndiff --git a/.dev.vars b/.dev.vars\n--- /dev/null\n+++ b/.dev.vars\n@@ -0,0 +1 @@\n+A=1\n`;
  assert.deepEqual(pruefeDiff(d), [['w.jsonc:5', 'Zugangscode einer Person (Hash)'], ['.dev.vars', 'Datei gehört nicht ins Repo']]);
});

test('stoppt den Push, auch wenn ein späterer Commit es wieder entfernt', () => {
  const d = mkdtempSync(join(tmpdir(), 'ds-')), hier = join(d, 'repo'), wurzel = fileURLToPath(new URL('..', import.meta.url));
  const env = { ...process.env, HOME: d, PRIVATE_NAMEN: 'Lisa', GIT_CONFIG_GLOBAL: '/dev/null', GITHUB_ACTIONS: '' };
  for (const k of Object.keys(env)) if (/^GIT_(DIR|INDEX_FILE|WORK_TREE|PREFIX)$/.test(k)) delete env[k];
  const g = (...a) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', ...a], { cwd: hier, env, stdio: 'pipe' });
  execFileSync('git', ['init', '-q', '--bare', join(d, 'fern')], { env });
  mkdirSync(join(hier, '.githooks'), { recursive: true }); mkdirSync(join(hier, '.github/scripts'), { recursive: true });
  g('init', '-q', '-b', 'main'); g('remote', 'add', 'origin', join(d, 'fern'));
  copyFileSync(join(wurzel, '.githooks/pre-push'), join(hier, '.githooks/pre-push'));
  copyFileSync(join(wurzel, '.github/scripts/datenschutz.mjs'), join(hier, '.github/scripts/datenschutz.mjs'));
  g('config', 'core.hooksPath', '.githooks');
  const push = () => spawnSync('git', ['push', '-q', 'origin', 'main'], { cwd: hier, env, encoding: 'utf8' });
  writeFileSync(join(hier, 'a.txt'), 'gut\n'); g('add', '.'); g('commit', '-qm', 'eins');
  assert.equal(push().status, 0);
  writeFileSync(join(hier, 'a.txt'), 'von Lisa\n'); g('commit', '-qam', 'zwei');
  writeFileSync(join(hier, 'a.txt'), 'gut\n'); g('commit', '-qam', 'drei');
  const p = push();
  assert.notEqual(p.status, 0); assert.match(p.stderr, /a\.txt:1: Name aus der privaten Liste/); assert.doesNotMatch(p.stderr, /Lisa/);
});
