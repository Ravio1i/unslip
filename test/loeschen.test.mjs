import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
// app.js braucht einen Browser, deshalb werden nur diese Funktionen herausgelöst und mit erfundenen Einträgen geprüft
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const quelle=app.match(/const SCHARF=5000;let geloescht=null;[\s\S]*?\nconst ging=.*/)[0];
const store=readFileSync(new URL('../public/store.js',import.meta.url),'utf8');
function welt(docs,phase,online=true,voll=false){let profil=false,wartet=0;
  const gesagt=[],db={loesche:p=>{delete docs[p];lies()},setze:(p,d)=>{docs[p]=d;lies();return!voll}},meta={},navigator={onLine:online};let rows=[];
  const lies=()=>{rows.length=0;for(const[p,d]of Object.entries(docs))if(p.startsWith('log/'))rows.push({...d,id:p.slice(4)});meta.phase=docs['meta/phase']};
  if(phase)docs['meta/phase']=phase;lies();
  const Phase={stand:(r,davor)=>({rueck:r.some(x=>x.rueckfall)})},PI={ruhe:{n:'Ruhe'}};
  const zeile={textContent:''},document={querySelector:q=>q=='.stand'&&profil?zeile:null};db.offen=()=>wartet;
  const f=new Function('rows','meta','db','say','Phase','PI','navigator','document',quelle+';return{loescheEintrag,holZurueck,standText,ging,zeigStand}')(rows,meta,db,(...a)=>gesagt.push(a),Phase,PI,navigator,document);
  return{...f,docs,gesagt,navigator,zeile,profil:(auf,n)=>{profil=auf;wartet=n}}}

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
test('Das offene Profil folgt der Warteschlange: von „1 Eintrag wartet“ zu „Alles gespeichert“',()=>{
  const w=welt({});
  w.profil(true,1);w.zeigStand();assert.equal(w.zeile.textContent,'1 Eintrag wartet auf Netz');
  w.profil(true,0);w.zeigStand();assert.equal(w.zeile.textContent,'Alles gespeichert');
  w.profil(false,2);w.zeigStand();assert.equal(w.zeile.textContent,'Alles gespeichert'); // andere Seite offen: nichts zu tun, kein Fehler
});
test('Jede Aktion sagt den Stand: kein Netz, Fehler vom Server, keine Antwort und Fehler am Gerät sind verschiedene Fälle',()=>{
  const netz=new TypeError('Failed to fetch'),zeit=Object.assign(new Error('zu spät'),{name:'TimeoutError'}),nein=Object.assign(new Error('server'),{status:500}),geraet=Object.assign(new Error('abo'),{name:'NotAllowedError'});
  const an=welt({},null,true),aus=welt({},null,false);
  // Fehlte das Netz schon vorher, ging nichts raus: Der alte Stand ist sicher
  assert.equal(aus.ging('Nichts gelöscht.')(netz,true),'Nichts gelöscht. Prüf dein Netz und versuch es nochmal.');
  assert.equal(an.ging('Nichts gelöscht.')(nein,false),'Nichts gelöscht. Unslip meldet einen Fehler. Deine Einträge sind sicher, versuch es gleich nochmal.');
  // Ohne Antwort kann die Änderung angekommen sein, auch wenn das Netz erst unterwegs wegfiel
  assert.equal(an.ging('Nichts gelöscht.')(netz,false),'Unslip antwortet gerade nicht. Ob das noch ankam, ist nicht sicher: Schau nach, bevor du es nochmal versuchst.');
  assert.equal(an.ging('Nichts gelöscht.')(zeit,false),'Unslip antwortet gerade nicht. Ob das noch ankam, ist nicht sicher: Schau nach, bevor du es nochmal versuchst.');
  assert.equal(aus.ging('Nichts gelöscht.')(netz,false),'Das Netz ist weg. Ob das noch ankam, ist nicht sicher: Schau nach, bevor du es nochmal versuchst.');
  assert.equal(an.ging('Es wurde keine Sicherung gespeichert.',true)(netz,false),'Es wurde keine Sicherung gespeichert. Unslip antwortet gerade nicht. Deine Einträge sind sicher, versuch es gleich nochmal.');
  // Ein Fehler des Browsers (etwa beim Abo für Erinnerungen) ist kein stummer Server
  assert.equal(an.ging('Erinnerungen sind noch aus.',true)(geraet,false),'Erinnerungen sind noch aus. Das hat auf diesem Gerät nicht geklappt. Versuch es nochmal.');
  // Auch ein Abbruch beim Abo (AbortError vom Push-Dienst des Browsers) kommt vom Gerät: store.js kennzeichnet ihn
  assert.equal(an.ging('Erinnerungen sind noch aus.',true)(Object.assign(new Error('abo'),{art:'geraet',name:'AbortError'}),false),'Erinnerungen sind noch aus. Das hat auf diesem Gerät nicht geklappt. Versuch es nochmal.');
  assert.match(store,/pushManager\.subscribe\(\{[^\n]*\}\)\.catch\(e => \{ throw Object\.assign\(new Error\('abo'\), \{ art: 'geraet'/);
  assert.match(app,/const tu=async\(f,x\)=>\{b\.disabled=true;const ohne=ohneNetz\(\);try\{await f\(\)\}catch\(e\)\{say\(typeof x=='function'\?x\(e,ohne\):x\)\}/);
  assert.doesNotMatch(app,/Ging nicht\. Bitte nochmal\./);
  const saetze=[...app.matchAll(/ging\('([^']+)'/g)].map(m=>m[1]);
  assert.equal(new Set(saetze).size,10);assert.equal(saetze.length,10);
  // Fest ist nur, was auf dem Server nichts ändert
  assert.deepEqual([...app.matchAll(/ging\('([^']+)',true\)/g)].map(m=>m[1]).sort(),['Erinnerungen sind noch aus.','Es wurde keine Sicherung gespeichert.','Spotify ist noch nicht verbunden.','Symptide ist noch nicht verbunden.']);
  assert.match(app,/ohneNetz\(\)\?'<div class="ein"><h1>Kein Netz<\/h1>[^\n]*<h1>Unslip antwortet gerade nicht<\/h1>/);
  assert.match(app,/setTimeout\(\(\)=>\{if\(b\.isConnected&&b\.dataset\.sure&&!b\.disabled\)\{delete b\.dataset\.sure;/); // „Löschen?“ bleibt nicht scharf
});
test('Teilerfolge werden nicht als Fehlschlag gemeldet',()=>{
  // Scheitert nur die Test-Nachricht, sind die Erinnerungen trotzdem an
  assert.match(store,/try \{ return \(await ruf\('POST', '\/push\/test', \{\}\)\)\.n; \} catch \(_\) \{ return 0; \}/);
  // Andere Geräte abmelden: Das Neuanmelden der Erinnerungen hat seinen eigenen Fang
  assert.match(app,/await db\.andereAbmelden\(\);let t='Alle anderen Geräte sind abgemeldet[^\n]*\n[^\n]*\n\s*if\(push=='an'\)try\{await db\.pushMelden\(\)\}catch\(_\)\{push='aus';/);
  // Alles löschen: Sind die Erinnerungen schon aus, sagt die Fehlermeldung das dazu
  assert.match(app,/try\{await db\.pushAus\(\);push='aus'\}catch\(_\)\{\}const offen=await f\(\);location\.replace/);assert.match(app,/alleWeg\(\(\)=>db\.allesLoeschen\(\),'Nichts gelöscht\.'\)/);assert.match(app,/alleWeg\(\(\)=>db\.kontoLoeschen\(\),'Dein Konto ist noch da\.'\)/);
  assert.match(app,/war=='an'&&push=='aus'\?' Die Erinnerungen sind jetzt aus\.':''/);
  // Das Profil zeigt den neuen Stand, sobald die Warteschlange sich ändert
  assert.match(app,/live\(\);zeigStand\(\);/);
  // Hat der Server das Gerät vergessen, sind die Erinnerungen aus, auch wenn der Browser sein Abo behält
  assert.match(store,/await ruf\('DELETE', '\/push', \{ endpoint: s\.endpoint \}\); await s\.unsubscribe\(\)\.catch\(\(\) => \{\}\);/);
});
