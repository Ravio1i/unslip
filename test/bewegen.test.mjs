import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
// app.js braucht einen Browser, deshalb wird nur die Zeile „Kurz bewegen“ herausgelöst und mit erfundenen Werten gerechnet
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const quelle=app.match(/function bewegBox\(\)\{[\s\S]*?<\/section>`\}/)[0];
const JETZT=Date.parse('2026-01-05T12:00:00Z');
const box=(vorMin,ziel=3)=>{const mv=vorMin.map((m,i)=>({id:'t'+i,ms:JETZT-m*6e4}));
  return new Function('kind','today','ziel','now','T','E','sym',quelle+';return bewegBox()')(()=>mv,()=>true,()=>ziel,()=>JETZT,r=>r.ms,x=>x,()=>'')};

test('„Kurz bewegen“ zählt bis zum Ziel und hat immer den Plus-Knopf',()=>{
  assert.match(box([]),/0 von 3 heute/);
  assert.match(box([60,120]),/2 von 3 heute/);
  assert.match(box([60,120,180]),/3 Mal heute, geschafft/);
  for(const v of [[],[60],[1,2,3,4]])assert.match(box(v),/<button class="plus" data-mv /);
});

test('Rückgängig gibt es nur 10 Minuten lang, für die letzte Pause',()=>{
  assert.match(box([2,60]),/data-mvx="t0"/);
  assert.doesNotMatch(box([11]),/data-mvx/);
  assert.doesNotMatch(box([]),/data-mvx/);
});

// Seit Issue 31 steht es als ruhige Zeile unter dem Start-Knopf und unter dem letzten Eintrag, nicht mehr darüber
test('Auf „Heute“ steht es unter dem Vorschlag und nicht in „Dein Tag“, eine Warnung geht vor',()=>{
  assert.ok(app.includes("${jetztBox(l,z)}${nichtUeben()?'':bewegBox()}${b&&!ok&&!nichtUeben()?`<details class=\"ezl\">"));
  assert.ok(app.includes("(nichtUeben()?nervBox():'')+h+(nichtUeben()?'':bewegBox()))+(nichtUeben()?bewegBox():'')+deinTag()"));
  assert.doesNotMatch(app.match(/function deinTag\(\)\{[\s\S]*?<\/div>`\}/)[0],/data-mv/);
});
