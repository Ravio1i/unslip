import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
// app.js braucht einen Browser, deshalb werden nur die Rückfragen herausgelöst und mit einem erfundenen Kasten geprüft
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const quelle=app.match(/function frageAuf\([\s\S]*?\nfunction abbrechen\(\)\{.*\}/)[0];
function frage(was,r){const kasten={hidden:true,innerHTML:'',setAttribute(k,v){this[k]=v},querySelector:()=>({focus(){}})};
  const run=new Function('$','S','ppZeig','musik','uhrNeu','rausJetzt',`let run=true;${quelle};${was}();return run`)(()=>kasten,{run:{r,getan:['katze']}},()=>{},()=>{},()=>{},()=>false);
  return{...kasten,run}}

test('Übung abbrechen fragt erst nach, die Uhr steht so lange',()=>{
  const f=frage('abbrechen','locker');
  assert.equal(f.hidden,false);assert.equal(f.run,false);
  assert.equal(f['aria-label'],'Übung wirklich abbrechen?');
  assert.match(f.innerHTML,/7 Tage lang nicht vor.*data-pr="halt".*data-pr="weiter"/);
});

test('Beim Bewegungstest heißt es Test, ohne den Satz zur Übung',()=>{
  const f=frage('abbrechen','test');
  assert.match(f.innerHTML,/Test wirklich abbrechen\?/);assert.doesNotMatch(f.innerHTML,/7 Tage/);
});

test('Einheit beenden fragt weiter wie bisher',()=>{
  assert.match(frage('beenden','locker').innerHTML,/Einheit beenden\?.*data-pr="weiter".*data-pr="ende".*data-pr="weg"/);
});

test('Kein Knopf bricht mehr mit einem einzigen Tipp ab, ein Ja speichert den Abbruch',()=>{
  assert.ok(app.includes("b.id=='pl2')abbrechen()"));
  assert.ok(app.includes("D.pr=='halt')fertigRunde(Q[qi].id)"));
  assert.ok(app.includes("'gstop'in D){if(sicher(b,'Wirklich aufhören? Nochmal tippen'))gFertig("));
});
