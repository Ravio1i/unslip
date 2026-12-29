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

// Issue 34: „Verwerfen“ war endgültig. Jetzt hält die Meldung „Rückgängig“ bereit, und die Einheit liegt danach wieder als unterbrochen da
await import('../public/heute.js');
test('Verwerfen lässt sich kurz rückgängig machen, ein Test und eine späte Antwort nicht',()=>{
  const H=globalThis.Heute;
  assert.equal(H.verworfen(null,5),null);assert.equal(H.verworfen('',5),null);
  assert.deepEqual(H.verworfen('{"r":"locker"}',5),{roh:'{"r":"locker"}',t:5});
  assert.equal(H.holbar({roh:'x',t:1000},1000),true);assert.equal(H.holbar({roh:'x',t:1000},10999),true);
  assert.equal(H.holbar({roh:'x',t:1000},11000),false);assert.equal(H.holbar({roh:'x',t:1000},999),false);assert.equal(H.holbar(null,0),false);
  // Die beiden Funktionen aus app.js laufen hier wirklich, mit einem erfundenen Speicher
  const quelle=app.match(/let rWeg=null;\nconst rVerwirf=.*\nconst rZurueck=.*\n/)[0];
  const welt=(roh,voll)=>{const lager=new Map(roh?[['unslip-runde',roh]]:[]),gesagt=[];let zeit=1000;
    const localStorage={getItem:k=>lager.get(k)??null,setItem:(k,v)=>{if(voll)throw new Error('voll');lager.set(k,v)},removeItem:k=>lager.delete(k)};
    const f=new Function('Heute','localStorage','RK','now','say','rMerk',quelle+'return{rVerwirf,rZurueck}')(H,localStorage,'unslip-runde',()=>zeit,(...a)=>gesagt.push(a),weg=>{if(weg)lager.delete('unslip-runde')});
    return{...f,lager,gesagt,spaeter:ms=>zeit+=ms}};
  let w=welt('{"r":"locker","n":2}');w.rVerwirf();
  assert.equal(w.lager.has('unslip-runde'),false);assert.deepEqual(w.gesagt.at(-1),['Einheit verworfen.',0,'einheit']);
  w.spaeter(6000);w.rZurueck();
  assert.equal(w.lager.get('unslip-runde'),'{"r":"locker","n":2}','der Stand ist unverändert zurück');assert.equal(w.gesagt.at(-1)[0],'Die Einheit ist wieder da.');
  // Ein zweites Rückgängig holt nichts mehr
  w.lager.clear();w.rZurueck();assert.equal(w.lager.size,0);assert.equal(w.gesagt.at(-1)[0],'Das geht nicht mehr.');
  // Zu spät
  w=welt('{"r":"locker"}');w.rVerwirf();w.spaeter(10000);w.rZurueck();assert.equal(w.lager.size,0);assert.equal(w.gesagt.at(-1)[0],'Das geht nicht mehr.');
  // Ein Test hat keinen gemerkten Stand: Die Meldung kommt ohne Knopf
  w=welt(null);w.rVerwirf();assert.ok(!w.gesagt.at(-1)[2]);
  // Voller Speicher: ehrlich sagen
  w=welt('{"r":"locker"}',true);w.rVerwirf();w.rZurueck();assert.equal(w.lager.size,0);assert.equal(w.gesagt.at(-1)[0],'Das ging nicht, der Speicher ist voll.');
  // Beide Wege zum Verwerfen gehen darüber, der Player merkt vorher den letzten Stand
  assert.ok(app.includes("else{stop();rMerk();rVerwirf();S.run=null;if(statt())history.back();show()}}"));
  assert.ok(app.includes("else{S.run=null;rVerwirf();show()}}}"));
  assert.ok(app.includes("if(D.wieder=='einheit'){rZurueck();go('heute')}else{holZurueck();show()}"));
  assert.ok(app.includes("wieder?` <button data-wieder${typeof wieder=='string'?`=\"${wieder}\"`:''}>Rückgängig</button>`"));
});

// Issue 34: Im Querformat lag die Zahl halb unter den Knöpfen, die Figur war winzig
test('Querformat im Player: Figur links über die ganze Höhe, alles andere rechts',()=>{
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  const quer=html.match(/@media\(orientation:landscape\) and \(max-height:500px\)\{(.*)\}\n/)[1];
  assert.match(quer,/#pl\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\);[^}]*overflow-y:auto;[^}]*env\(safe-area-inset-left,0px\)\)\}/);
  assert.match(quer,/#pl \.ob\{display:contents\}/);
  assert.match(quer,/#pl>\*,#pl \.ob>\*\{[^}]*grid-column:2\}/);
  assert.match(quer,/#pl #pf\{grid-column:1;grid-row:1\/span 12;[^}]*position:sticky;top:0;height:calc\(100dvh[^}]*\}/);
  // Knöpfe bleiben groß genug, die Frage liegt über beide Spalten und bleibt versteckt, solange sie zu ist
  assert.match(quer,/#pl \.ctl button\{min-height:48px\}/);assert.match(quer,/#pl \.leg\{[^}]*min-height:44px\}/);
  assert.match(quer,/#pl #pfr\{grid-column:1\/-1;display:flex;flex-wrap:wrap;/);assert.match(quer,/#pl #pfr\[hidden\]\{display:none\}/);
});
