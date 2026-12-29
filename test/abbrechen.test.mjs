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

// Issue 34: „Verwerfen“ lag ganz unten, wo der Daumen ruht, und sah aus wie die anderen Knöpfe
test('Einheit beenden: Verwerfen ist der leise Knopf und liegt nie ganz unten',()=>{
  const f=frage('beenden','locker');
  assert.match(f.innerHTML,/Einheit beenden\?.*data-pr="weiter".*class="rand" data-pr="weg".*data-pr="ende">Beenden und eintragen<\/button>$/);
  // Ohne gemachte Übung und im Test gibt es nichts einzutragen: Dann liegt „Weitermachen“ unten
  assert.match(frage('beenden','test').innerHTML,/Einheit beenden\?<\/b><button class="rand" data-pr="weg">Verwerfen<\/button><button data-pr="weiter">Weitermachen<\/button>$/);
  assert.ok(app.includes(`(o.querySelector('[data-pr="weiter"]')||o.querySelector('button')).focus()`),'der Fokus liegt auf Weitermachen');
  assert.match(readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),/#pfr button\.rand\{background:none;color:#fff;border:2px solid #fff9\}/);
});

test('Kein Knopf bricht mehr mit einem einzigen Tipp ab, ein Ja speichert den Abbruch',()=>{
  assert.ok(app.includes("b.id=='pl2')abbrechen()"));
  assert.ok(app.includes("D.pr=='halt')fertigRunde(Q[qi].id)"));
  assert.ok(app.includes("'gstop'in D){if(sicher(b,'Wirklich aufhören? Nochmal tippen'))gFertig("));
});
