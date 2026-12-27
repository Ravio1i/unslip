import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ordner = join(import.meta.dirname, '../.github/workflows');
const lies = name => readFileSync(join(ordner, name), 'utf8');

test('Deploys hängen an keiner Repo-Variable: fehlt etwas, wird der Lauf rot statt still übersprungen', () => {
  for (const name of readdirSync(ordner)) assert.doesNotMatch(lies(name), /\bvars\./, name);
  assert.match(lies('release.yml'), /^    if: needs\.release\.outputs\.tag != ''$/m);
  assert.match(lies('_deploy.yml'), /\[ -n "\$TOKEN" \] \|\| stop /);
});

test('Ein Push in einem Fork deployt nicht', () => {
  assert.match(lies('deploy.yml'), /^    if: github\.event_name == 'workflow_dispatch' \|\| !github\.event\.repository\.fork$/m);
});
