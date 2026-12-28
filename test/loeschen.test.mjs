import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
// app.js braucht einen Browser, deshalb werden nur diese Funktionen herausgelöst und mit erfundenen Einträgen geprüft
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const quelle=app.match(/const SCHARF=5000;let geloescht=null;[\s\S]*?\nconst ohneNetz=.*/)[0];
function welt(docs,phase,online=true){
  const gesagt=[],db={loesche:p=>{delete docs[p];lies()},setze:(p,d)=>{docs[p]=d;lies()}},meta={},navigator={onLine:online};let rows=[];
  const lies=()=>{rows.length=0;for(const[p,d]of Object.entries(docs))if(p.startsWith('log/'))rows.push({...d,id:p.slice(4)});meta.phase=docs['meta/phase']};
  if(phase)docs['meta/phase']=phase;lies();
  const Phase={stand:(r,davor)=>({rueck:r.some(x=>x.rueckfall)})},PI={ruhe:{n:'Ruhe'}};
  const f=new Function('rows','meta','db','say','Phase','PI','navigator',quelle+';return{loescheEintrag,holZurueck,standText,ging}')(rows,meta,db,(...a)=>gesagt.push(a),Phase,PI,navigator);
  return{...f,docs,gesagt}}

test('Löschen zeigt „Gelöscht.“ mit Rückgängig, und Rückgängig bringt den Eintrag unverändert zurück',()=>{
  const w=welt({'log/a':{t:'2026-12-01T08:00:00Z',kind:'pain',level:'leicht'},'log/b':{t:'2026-12-02T08:00:00Z',kind:'move'}});
  w.loescheEintrag('a');
  assert.equal(w.docs['log/a'],undefined);assert.deepEqual(w.gesagt.at(-1),['Gelöscht.',null,true]);
  w.holZurueck();
  assert.deepEqual(w.docs['log/a'],{t:'2026-12-01T08:00:00Z',kind:'pain',level:'leicht'});assert.deepEqual(w.gesagt.at(-1),['Wieder da.']);
  w.holZurueck();assert.deepEqual(w.gesagt.at(-1),['Das geht nicht mehr zurück.']); // nur einmal
});
test('Stellt das Löschen die Phase zurück, holt Rückgängig auch sie wieder',()=>{
  const phase={p:'akut',wie:'rueckfall',davor:{p:'ruhe',seit:'2026-11-01'}};
  const w=welt({'log/a':{t:'2026-12-01T08:00:00Z',kind:'pain',rueckfall:true}},phase);
  w.loescheEintrag('a');
  assert.equal(w.docs['meta/phase'].wie,'selbst');assert.equal(w.gesagt.at(-1)[0],'Gelöscht. Ohne den Eintrag gilt wieder „Ruhe“.');
  w.holZurueck();
  assert.deepEqual(w.docs['meta/phase'],phase);assert.ok(w.docs['log/a']);
});
test('Das Profil sagt, wie viele Einträge noch auf Netz warten',()=>{
  const{standText}=welt({});
  assert.equal(standText(0),'Alles gespeichert');assert.equal(standText(1),'1 Eintrag wartet auf Netz');assert.equal(standText(3),'3 Einträge warten auf Netz');
  assert.match(app,/<p class="mute stand" role="status">\$\{standText\(db\.offen\(\)\)\}<\/p>/);
});
test('Jede Aktion sagt den Stand, und „kein Netz“ ist etwas anderes als ein stummer Server',()=>{
  assert.equal(welt({},null,false).ging('Nichts gelöscht.')(),'Nichts gelöscht. Prüf dein Netz und versuch es nochmal.');
  assert.equal(welt({},null,true).ging('Nichts gelöscht.')(),'Nichts gelöscht. Unslip antwortet gerade nicht. Deine Einträge sind sicher, versuch es gleich nochmal.');
  assert.doesNotMatch(app,/Ging nicht\. Bitte nochmal\./);
  const saetze=[...app.matchAll(/ging\('([^']+)'\)/g)].map(m=>m[1]);
  assert.equal(new Set(saetze).size,8);assert.equal(saetze.length,8);
  assert.match(app,/ohneNetz\(\)\?'<div class="ein"><h1>Kein Netz<\/h1>[^\n]*<h1>Unslip antwortet gerade nicht<\/h1>/);
  assert.match(app,/setTimeout\(\(\)=>\{if\(b\.isConnected&&b\.dataset\.sure&&!b\.disabled\)\{delete b\.dataset\.sure;/); // „Löschen?“ bleibt nicht scharf
});
