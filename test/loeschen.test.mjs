import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
// app.js braucht einen Browser, deshalb werden nur diese Funktionen herausgelöst und mit erfundenen Einträgen geprüft
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const quelle=app.match(/const SCHARF=5000;let geloescht=null;[\s\S]*?\nconst ohneNetz=.*/)[0];
const store=readFileSync(new URL('../public/store.js',import.meta.url),'utf8');
function welt(docs,phase,online=true,voll=false){
  const gesagt=[],db={loesche:p=>{delete docs[p];lies()},setze:(p,d)=>{docs[p]=d;lies();return!voll}},meta={},navigator={onLine:online};let rows=[];
  const lies=()=>{rows.length=0;for(const[p,d]of Object.entries(docs))if(p.startsWith('log/'))rows.push({...d,id:p.slice(4)});meta.phase=docs['meta/phase']};
  if(phase)docs['meta/phase']=phase;lies();
  const Phase={stand:(r,davor)=>({rueck:r.some(x=>x.rueckfall)})},PI={ruhe:{n:'Ruhe'}};
  const document={querySelector:()=>null};
  const f=new Function('rows','meta','db','say','Phase','PI','navigator','document',quelle+';return{loescheEintrag,holZurueck,standText,ging}')(rows,meta,db,(...a)=>gesagt.push(a),Phase,PI,navigator,document);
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
test('Rückgängig überschreibt keine Phase, die inzwischen neu gewählt wurde, und sagt, wenn der Speicher voll ist',()=>{
  const phase={p:'akut',wie:'rueckfall',davor:{p:'ruhe',seit:'2026-11-01'}};
  const w=welt({'log/a':{t:'2026-12-01T08:00:00Z',kind:'pain',rueckfall:true}},phase);
  w.loescheEintrag('a');
  // Ein zweites Fenster wählt inzwischen eine andere Phase
  w.docs['meta/phase']={p:'aufbau',wie:'selbst',seit:'2026-12-03'};w.holZurueck();
  assert.ok(w.docs['log/a']);assert.deepEqual(w.docs['meta/phase'],{p:'aufbau',wie:'selbst',seit:'2026-12-03'});
  assert.deepEqual(w.gesagt.at(-1),['Wieder da. Deine Phase bleibt, wie du sie inzwischen gewählt hast.']);
  const v=welt({'log/a':{t:'2026-12-01T08:00:00Z',kind:'pain'}},null,true,true);
  v.loescheEintrag('a');v.holZurueck();
  assert.deepEqual(v.gesagt.at(-1),['Wieder da. Der Speicher auf dem Handy ist voll. Lass die App mit Netz offen, bis der Eintrag gesendet ist.']);
});
test('Jede Aktion sagt den Stand: kein Netz, ein Fehler vom Server und keine Antwort sind drei Fälle',()=>{
  const netz=new TypeError('Failed to fetch'),nein=Object.assign(new Error('server'),{status:500});
  assert.equal(welt({},null,false).ging('Nichts gelöscht.')(netz),'Nichts gelöscht. Prüf dein Netz und versuch es nochmal.');
  assert.equal(welt({},null,true).ging('Nichts gelöscht.')(nein),'Nichts gelöscht. Unslip meldet einen Fehler. Deine Einträge sind sicher, versuch es gleich nochmal.');
  // Ohne Antwort kann die Änderung angekommen sein: Dann verspricht der Text den alten Stand nicht
  assert.equal(welt({},null,true).ging('Nichts gelöscht.')(netz),'Unslip antwortet gerade nicht. Ob das noch ankam, ist nicht sicher: Schau gleich nach, bevor du es nochmal versuchst.');
  assert.equal(welt({},null,true).ging('Es wurde keine Sicherung gespeichert.',true)(netz),'Es wurde keine Sicherung gespeichert. Unslip antwortet gerade nicht. Deine Einträge sind sicher, versuch es gleich nochmal.');
  assert.doesNotMatch(app,/Ging nicht\. Bitte nochmal\./);
  const saetze=[...app.matchAll(/ging\('([^']+)'/g)].map(m=>m[1]);
  assert.equal(new Set(saetze).size,8);assert.equal(saetze.length,8);
  // Fest ist nur, was auf dem Server nichts ändert
  assert.deepEqual([...app.matchAll(/ging\('([^']+)',true\)/g)].map(m=>m[1]).sort(),['Erinnerungen sind noch aus.','Es wurde keine Sicherung gespeichert.','Spotify ist noch nicht verbunden.']);
  assert.match(app,/ohneNetz\(\)\?'<div class="ein"><h1>Kein Netz<\/h1>[^\n]*<h1>Unslip antwortet gerade nicht<\/h1>/);
  assert.match(app,/setTimeout\(\(\)=>\{if\(b\.isConnected&&b\.dataset\.sure&&!b\.disabled\)\{delete b\.dataset\.sure;/); // „Löschen?“ bleibt nicht scharf
});
test('Teilerfolge werden nicht als Fehlschlag gemeldet',()=>{
  // Scheitert nur die Test-Nachricht, sind die Erinnerungen trotzdem an
  assert.match(store,/try \{ return \(await ruf\('POST', '\/push\/test', \{\}\)\)\.n; \} catch \(_\) \{ return 0; \}/);
  // Andere Geräte abmelden: Das Neuanmelden der Erinnerungen hat seinen eigenen Fang
  assert.match(app,/await db\.andereAbmelden\(\);let t='Alle anderen Geräte sind abgemeldet[^\n]*\n[^\n]*\n\s*if\(push=='an'\)try\{await db\.pushMelden\(\)\}catch\(_\)\{push='aus';/);
  // Alles löschen: Sind die Erinnerungen schon aus, sagt die Fehlermeldung das dazu
  assert.match(app,/try\{await db\.pushAus\(\);push='aus'\}catch\(_\)\{\}await db\.allesLoeschen\(\)/);
  assert.match(app,/war=='an'&&push=='aus'\?' Die Erinnerungen sind jetzt aus\.':''/);
  // Das Profil zeigt den neuen Stand, sobald die Warteschlange sich ändert
  assert.match(app,/live\(\);zeigStand\(\);/);
});
