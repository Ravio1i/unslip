import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

// Ohne viewport-fit=cover liefert env(safe-area-inset-*) auf dem iPhone 0: Leiste und Hauptknopf lägen auf dem Balken unten
test('Die Seite reicht bis an den Rand und hält oben und unten Abstand zu Kerbe und Balken', () => {
  assert.match(html, /<meta name="viewport" content="[^"]*viewport-fit=cover[^"]*">/);
  assert.match(html, /#app\{[^}]*padding:calc\(20px \+ env\(safe-area-inset-top,0px\)\) 16px calc\(100px \+ env\(safe-area-inset-bottom,0px\)\)/);
  assert.match(html, /#pl\{[^}]*padding:calc\(14px \+ env\(safe-area-inset-top,0px\)\) 16px calc\(16px \+ env\(safe-area-inset-bottom,0px\)\)/);
  for (const teil of ['nav', '.fuss', '#pfr', '.msg']) assert.match(html, new RegExp(`${teil.replace('.', '\\.')}\\{[^}]*env\\(safe-area-inset-bottom,0px\\)`), teil);
});
