{
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const TAG=864e5,LV={keine:'Kein Schmerz',leicht:'Leicht',mittel:'Mittel',stark:'Stark'},LY={keine:0,leicht:1,mittel:2,stark:3};
// Wie weit zieht es: 0 Rücken ... 4 Fuß
const RE=['ruecken','po','ober','wade','fuss'],RN={ruecken:'Gar nicht ins Bein',po:'Bis Po oder Hüfte',ober:'Bis Oberschenkel',wade:'Bis Wade',fuss:'Bis Knöchel oder Fuß'};
const PL={ruecken:'Rücken',huefte:'Seitliche Hüfte',po:'Po',leiste:'Leiste',ohinten:'Oberschenkel',wade:'Wade',fuss:'Fuß'},PM={ruecken:0,huefte:1,po:1,leiste:1,ohinten:2,wade:3,fuss:4};
// Antworten auf „Seit dem letzten Mal ist der Schmerz“. „Weiß nicht“ zählt weder als gut noch als schlecht. rein gibt es nur in alten Einträgen und bei Tests
const DW={besser:'Besser geworden',gleich:'Gleich geblieben',schlechter:'Schlechter geworden',raus:'Weiter ins Bein gezogen',weissnicht:'Weiß nicht'},DIR={...DW,rein:'Richtung Po oder Rücken'},mies=d=>d=='raus'||d=='schlechter';
const seitWahl=(v,g)=>`<h2>Seit dem letzten Mal ist der Schmerz</h2>${chips(DW,v,g)}`;
const NP={kissen:'Seite, Kissen zwischen den Knien',seite:'Seite ohne Kissen',ruecken:'Rücken',stufe:'Rücken, Beine hoch',bauch:'Bauch',kind:"Child's Pose",boden:'Auf dem Boden'};
// Gym-Übungen laufen in denselben Listen mit, damit Verlauf, Phase und Steigerung sie kennen
for(const id in Gym.UEBUNGEN){X[id]={...Gym.UEBUNGEN[id],gym:1,art:ARTVON[id]};Phase.UEBUNG[id]=Gym.UEBUNGEN[id].ab}
const db=window.Konto,ALLE=Object.keys(X).filter(id=>!Object.values(Erkunden.RI).some(t=>t.id==id));let rows=[],meta={},cur='heute',shown=10,mt=0;
let S={q:{},neu:false,r:'',ex:'cobra',ton:true,run:null,fb:{},sp:{},na:{pos:[]},txt:{},nz:false};
const now=()=>Date.now(),T=r=>Date.parse(r.t),day=t=>new Date(t).toDateString(),hm=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),today=r=>day(r.t)==day(now());
// weg: Pfad eines neuen Eintrags, den „Rückgängig“ wieder löscht. wieder: „Rückgängig“ holt den zuletzt gelöschten Eintrag zurück, mit 'einheit' die eben verworfene Einheit
let msgT=0;const say=(t,weg,wieder)=>{msgT=Date.now();$('msg').innerHTML=E(t)+(weg?` <button data-undo="${E(weg)}">Rückgängig</button>`:wieder?` <button data-wieder${typeof wieder=='string'?`="${wieder}"`:''}>Rückgängig</button>`:'');clearTimeout(mt);mt=setTimeout(()=>$('msg').textContent='',weg||wieder?7000:4000)};
const nid=()=>now().toString(36)+Math.random().toString(36).slice(2,6);
async function put(path,o,ok,undo){if(!db.setze(path,o))say('Der Speicher auf dem Handy ist voll. Lass die App mit Netz offen, bis der Eintrag gesendet ist.');else if(ok)say(navigator.onLine===false?ok+' Wird gesendet, sobald du Netz hast.':ok,undo&&path);return true}
// Zwischenergebnis merken, solange sich die Einträge nicht ändern. Zeitabhängiges höchstens 20 Sekunden lang
const merk=f=>{let k=[],w;return()=>{const n=[rows,meta.phase,meta.gut,Math.floor(now()/2e4)];if(n.some((x,i)=>x!==k[i])){k=n;w=f()}return w}};
// Warnzeichen kommen immer aus NOT in daten.js
// Erklärungen erst auf Antippen
const wegZ=(d,t)=>`<button class="zl" ${d}><span>${t}</span>${sym('M9 5l7 7-7 7')}</button>`;
const klapp=(t,h,o)=>`<details ${o?'open':''}><summary>${t}</summary>${h}</details>`;
const liste=l=>`<ul class="phl">${l.map(x=>`<li>${x}</li>`).join('')}</ul>`;
const notBox=()=>`<section class="not"><h2>Sofort 112 oder Notaufnahme</h2>${liste(NOT.sofort)}<a class="tel" href="tel:112">112 anrufen</a><h2>Noch heute untersuchen lassen</h2>${liste(NOT.heute)}<p>Außerhalb der Sprechzeiten: <a class="tel2" href="tel:116117">116 117 anrufen</a></p></section>`;
const notBald=()=>`<h2>In den nächsten Tagen zur Praxis</h2>${liste(NOT.bald)}`;
const notKurz=()=>`<p class="phin">Neu taub oder schwach, beide Beine betroffen, taub zwischen den Beinen oder Probleme mit Blase oder Darm? Dann nicht üben. <button class="lnk" data-go="akut">Was jetzt zu tun ist</button></p>`;
// Taubheit und Schwäche: erst fragen, warnen nur, wenn wirklich etwas davon angegeben ist. Regeln in nerv.js
const nerv=merk(()=>Nerv.stand(rows)),NW={taub:'Taubheit',schwach:'Schwäche'},nerven=w=>w.map(x=>NW[x]).join(' und ')||'Taubheit oder Schwäche',HILF='<button class="lnk" data-go="akut">Was jetzt zu tun ist</button>',nichtUeben=()=>['warn','neu','beide'].includes(nerv().art);
// Den Anruf gibt es auf „Heute“ nur, wenn die Einträge es hergeben (ruf in nerv.js), sonst unter „Wissen“
const RUF='<a class="tel" href="tel:112">112 anrufen</a><p>Außerhalb der Sprechzeiten: <a class="tel2" href="tel:116117">116 117 anrufen</a></p>';
function nervBox(){const n=nerv();return n.art=='warn'?`<div class="phin warn" style="margin-bottom:16px"><p><b>${nerven(n.was)}, neu oder stärker: noch heute untersuchen lassen.</b> Auch wenn der Schmerz nachlässt. Bis dahin nicht üben.</p><p>Sofort 112, wenn das Bein deutlich oder immer schwächer wird, es zwischen den Beinen taub ist oder Blase oder Darm Probleme machen. ${HILF}</p>${RUF}<p class="lnks"><button class="lnk" data-ne="arzt">Wurde untersucht</button><button class="lnk" data-ne="weg">Ist wieder weg</button></p></div>`
 :n.art=='neu'?`<div class="auf frage"><b>Ist die ${nerven(n.was)} neu oder stärker als sonst?</b><p>Auch taub zwischen den Beinen oder Probleme mit Blase oder Darm? Dann sofort 112. ${HILF}</p>${n.ruf?RUF:''}<button data-nn="ja">Ja, oder ich bin unsicher</button><button data-nn="nein">Nein, das kenne ich schon</button></div>`
 :n.art=='beide'?`<div class="phin warn" style="margin-bottom:16px"><p><b>Beide Beine sind betroffen.</b> Das ist ein Warnzeichen, also jetzt nicht üben. ${HILF}</p>${RUF}</div>`
 :(n.ruf?`<div class="phin warn" style="margin-bottom:16px"><p><b>Stark, bis ins Bein und dazu taub oder schwach.</b> Ist etwas davon neu oder schlimmer als sonst, lass es noch heute untersuchen. ${HILF}</p>${RUF}</div>`:'')+(n.art=='frage'?`<div class="auf"><b>Ist dabei etwas taub oder schwach?</b><div class="seg eng">${[['nein','Nein'],['taub','Taub'],['schwach','Schwach'],['beides','Beides']].map(([k,t])=>`<button data-nf="${k}">${t}</button>`).join('')}</div></div>`:'')}
// zug: wie weit Schmerz oder Kribbeln ins Bein reicht
const zug=r=>Math.max(reach(r)??0,RE.indexOf(r.krib));
const kind=k=>rows.filter(r=>r.kind==k),reach=r=>r.reach?RE.indexOf(r.reach):r.places&&r.places.length?Math.max(...r.places.map(p=>PM[p]??0)):null;
const WECHSEL=10,dur=id=>{const e=X[id];if(e.gym)return e.zeit||(e.halt?e.halt*e.mal+45*(e.mal-1):e.saetze*40+(e.saetze-1)*90);return(e.zeit||e.halt*e.mal+e.ab*(e.mal-(e.we||e.rk?0:1)))*(e.s?2:1)+(e.s?WECHSEL:0)},rdi=ids=>ids.reduce((a,x)=>a+dur(x)+8,0),rd=r=>rdi(rX(r)),mn=s=>s<60?s+' Sek.':Math.round(s/60)+' Min.';
const plan=e=>e.gym?gPlan(e):e.zeit?mn(e.zeit)+' am Stück':e.rk?`${e.halt} Sek. vor, ${e.ab} Sek. zurück, ${e.mal} Mal${e.s?' pro Seite':''}`:e.we?`Im Wechsel, ${e.halt} Sek. pro Seite, ${e.mal} Mal`:`${e.halt} Sek. halten, ${e.ab} Sek. Pause, ${e.mal} Mal${e.s?' pro Seite':''}`;
// In Listen steht vor dem Ablauf die Art, zum Beispiel „Mobilität: 3 Sek. halten ...“
const planA=x=>`${ART[X[x].art].n}: ${plan(X[x])}`,artZ=x=>`<p class="mute">${ART[X[x].art].n}: ${ART[X[x].art].d}</p>`;
const img=id=>`<img src="fig/${id}.webp" alt="">`;
// Vorschau der vorgeschlagenen Einheit auf „Heute“: seitlich wischen, antippen öffnet die Übung. Stehende Bilder statt 3D, damit es nicht ruckelt
const schau=ids=>`<div class="wisch" id="wisch" data-ids="${ids.join()}" role="group" aria-label="Übungen in dieser Einheit">${ids.map((x,i)=>`<button data-ex="${x}">${img(x)}<b>${X[x].n}</b><small>${ids.length>1?`${i+1} von ${ids.length}, `:''}etwa ${mn(dur(x))}</small></button>`).join('')}</div>`;
// Stärke nie nur als Farbe: das Zeichen füllt sich mit der Stärke (CSS i[data-lv]). Arten (Kribbeln, taub) bleiben Farbe mit Wort daneben
const lz=k=>LV[k]?`data-lv="${k}"`:`style="background:var(--${k||'line'})"`;
const lv=(v,g)=>`<div class="pick">${Object.entries(LV).map(([k,n])=>`<button data-${g}="${k}" aria-pressed="${v==k}"><i ${lz(k)}></i>${n}</button>`).join('')}</div>`;
const notiz=(k,p)=>klapp('Notiz dazu',`<textarea maxlength="2000" data-txt="${k}" aria-label="Notiz" placeholder="${p}">${E(S.txt[k]||'')}</textarea>`,S.txt[k]),text=k=>(S.txt[k]||'').trim(),STEIF='Zum Beispiel: kein Schmerz, aber steif vom Sitzen';
const chips=(o,v,g)=>`<div class="pick wrap" style="display:flex">${Object.entries(o).map(([k,n])=>`<button data-${g}="${k}" aria-pressed="${[].concat(v||[]).includes(k)}">${n}</button>`).join('')}</div>`;
// Vorschlag aus letztem Eintrag, Tageszeit und letzter Krafteinheit
const last=()=>{const p=kind('pain').find(r=>now()-T(r)<4*36e5&&(r.level||r.num!=null)),a=kind('session').flatMap(r=>['after','later'].map(q=>r[q]&&{...r[q],q:[r.id,q]})).filter(a=>a&&LV[a.lv]&&now()-Date.parse(a.t)<4*36e5).sort((x,y)=>x.t<y.t?1:-1)[0];
 if(!a||p&&p.t>=a.t)return p;const{num,...o}=p||{places:[]};return{...o,stellen:a.stellen,krib:a.krib,t:a.t,q:a.q,level:a.lv,...(a.lv=='keine'?{reach:'ruecken',places:[]}:a.reach?{reach:a.reach,places:[]}:{erbt:1})}};
// erbt: Die Antwort nach der Einheit nennt kein „wie weit“, es stammt noch vom Eintrag davor. Für den Vorschlag reicht das, „Wie um …“ bietet es nicht an
// Der letzte Eintrag auf „Heute“ mit allem, was man damit tun kann
const jetztText=(l,z)=>LV[lvl(l)]+(z!=null&&lvl(l)!='keine'?', '+RN[RE[z]][0].toLowerCase()+RN[RE[z]].slice(1):'');
// Seit Issue 31 eine ruhige Zeile unter dem Start-Knopf, kein Kasten mehr darüber
const jetztBox=(l,z)=>`<section class="jetzt" aria-label="Letzter Eintrag"><p><i ${lz(lvl(l))}></i><span><b>${jetztText(l,z)}${auch(l)}</b> <small>${hm(l.t)} Uhr</small></span><button class="lnk" data-neu>Neuer Eintrag</button></p><div><button class="lnk" data-aend>Ändern</button><button class="lnk" data-nz aria-expanded="${!!S.nz}">Notiz</button></div>${S.nz?`<textarea maxlength="2000" data-txt="nz" aria-label="Notiz" placeholder="${STEIF}">${E(S.txt.nz||'')}</textarea><button class="w" data-nzs>Notiz speichern</button>`:''}</section>`;
// Ohne Schmerz gibt es keine Richtung, außer die Übung wurde wegen Zug ins Bein abgebrochen
// Unter einem gesperrten „Speichern“ steht, was noch fehlt (Issue 31)
const fehltText=(f,s)=>{const l=Heute.fehlt(f,s);return`<p class="mute fehlt" id="fehlt" role="status">${l.length?'Es fehlt noch: '+l.join(', '):''}</p>`};
const fertig=(f,s)=>(!s||f.last)&&f.lv&&(f.lv=='keine'||f.dir),antwort=(f,k,t)=>{const o={lv:f.lv,t},n=text(k);if(f.last)o.last=f.last;if(f.dir&&(f.lv!='keine'||f.stop))o.dir=f.dir;if(n)o.note=n;return Object.assign(o,amK(f))};
// Neuer Schmerz-Eintrag aus dem Entwurf f
const schmerz=(f,t)=>{const ohne=f.lv=='keine';return{kind:'pain',t,level:f.lv,reach:ohne?'ruecken':fWeit(f),places:ohne||!f.st?[]:Koerper.orte(f.st),...amK(f)}};
// Den letzten Eintrag berichtigen: Uhrzeit, Notiz und alles andere bleiben. S.alt.q sagt, wo er steht: [id] oder bei der Antwort nach einer Einheit [id,'after'|'later'].
// korr merkt sich den Zeitpunkt, damit die Nachfrage nach Taubheit und Schwäche auch auf Nachgetragenes reagiert (nerv.js)
function berichtigt(f,t){const[id,q]=S.alt.q,r=rows.find(x=>x.id==id);if(!r||q&&!r[q])return null;const{id:_,...o}=r;
 if(!q){const{num,krib,stellen,...x}=o;return{...x,...schmerz(f,r.t),korr:t}}
 const{krib,stellen,...x}=o[q],a={...x,lv:f.lv,reach:f.lv=='keine'?'ruecken':fWeit(f),...amK(f),korr:t};
 if(istTest(r)&&!r.stop)a.dir=Erkunden.richtung(r.test.von,a);else if(a.lv=='keine'&&!r.stop)delete a.dir;
 return{...o,[q]:a}}
const lvl=r=>r.level||(r.num>6.6?'stark':r.num>3.3?'mittel':r.num>0?'leicht':'keine');
const bad=r=>r.kind=='session'&&now()-T(r)<TAG&&(!!r.stop||[r.after,r.later].some(a=>a&&(mies(a.dir)||a.lv=='stark')));
// Grundsatz: Die App schlägt vorsichtig vor, sperrt aber nichts. Was gerade weniger passt, bekommt einen kurzen Hinweis und lässt sich trotzdem starten.
// Einzige Ausnahme sind die Warnzeichen (nichtUeben): Dort rät die App zur Untersuchung
// pausen: was sie eine Weile nicht vorschlägt, weil es oder seine Richtung nicht gutgetan hat. rX ist der Vorschlag, R[r].x die ganze Einheit
const pausen=merk(()=>Erkunden.pausen(rows)),nurSanft=()=>{const l=last();return rows.some(bad)||!!l&&lvl(l)=='stark'},
 // Die Abendeinheit bleibt auch nach einer schlechten Einheit oder bei starkem Schmerz möglich, dann aber nur mit den sanftesten Übungen
 rU=r=>r=='abend'&&nurSanft()?R[r].x.filter(x=>SANFT.includes(x)):R[r].x,rX=r=>rU(r).filter(x=>!pausen()[x]);
const pauseHin=(ids,allein)=>{const p=pausen(),z=ids.filter(x=>p[x]);return z.length?`<p class="phin">${allein?'':z.map(x=>X[x].n).join(', ')+': '}${p[z[0]].grund} Bis ${Erkunden.datum(Math.max(...z.map(x=>p[x].bis)))} schlage ich ${z.length>1?'sie':'das'} nicht von mir aus vor.</p>`:''};
const phase=merk(()=>Phase.stand(rows,meta.phase)),PI=Phase.INFO,ptag=n=>{const k=Phase.IDS[n-1];return`<em class="ptag" style="background:var(--${k})">${n>1?'ab ':''}${PI[k].n}</em>`};
const zuFrueh=n=>{const s=phase();return Phase.passt(s.heute,n)?'':`<p class="phin">Passt eher ab der Phase „${PI[Phase.IDS[n-1]].n}“. ${s.schub?'Nach deinen Einträgen gilt gerade „Beruhigen“.':s.gewaehlt?`Du bist gerade bei „${PI[s.p].n}“.`:'Du hast noch keine Phase ausgewählt.'} Hat deine Physio sie dir empfohlen, gilt das.</p>`};
// Jeder Wechsel wird gespeichert, damit später sichtbar ist, wann welche Phase war
const setzPhase=(p,x)=>{const t=new Date().toISOString();return put('meta/phase',{p,seit:t,verlauf:[...((meta.phase||{}).verlauf||[]),{p,seit:t}].slice(-60),...x})};
const kraftEben=()=>kind('session').some(r=>(Phase.KRAFTRUNDEN.includes(r.r)||r.r=='gym'&&(r.done||[]).some(Gym.istKraft)||Eigen.ist(r.r)&&(r.done||[]).some(x=>KRAFT.includes(x)||Gym.istKraft(x))||r.dauer&&(r.done||[]).filter(x=>KRAFT.includes(x)).length>2)&&now()-T(r)<40*36e5);
// Passt die Übung oder Einheit zum letzten Eintrag? Sonst ein Hinweis, auch wenn man sie selbst aussucht
const SANFT=['gehen','bein','atmen','sitzauf','sitzpo','fuesse','entlasten','stufenlage'],KRAFT=['tief','bruecke','vier','muschel','aussen','bug','baer','seit','copen','plank','seitstuetz','liege','wandsitz','stufe','wandstuetz','vierstand','hinge','ausfall','bruecke1','standwaage','seitbein','cossack','baergang','drehaus','marsch','donkey','beinhoch','rueckenw','rueckenbrust','kniehoch','beinseit','beuge','seitschritt','bruckmarsch','plankknie','seitknie','curl','superman','fallbeuge','pogo','sprung'];
// Selbst markiert mit „Tut mir gut“: gut.js sagt, was davon jetzt passt. Das nimmt dauer.js zuerst zu den vorgeschlagenen Einheiten dazu
const gutIds=merk(()=>Gut.gilt(rows,meta.gut)),gutJetzt=()=>{const l=last(),b=l&&lvl(l);return Gut.jetzt(gutIds(),{nr:Phase.nr(phase().heute),level:b,zug:l?zug(l):0,schlecht:rows.some(bad),zu:Object.keys(pausen()),kraft:KRAFT,stunde:new Date().getHours()})};
const beugHin=ids=>frueh()&&ids.some(x=>Gut.BEUGT.includes(x))?`<p class="phin">Vorbeugen lieber erst ab ${Erkunden.FRUEH} Uhr, morgens ist der Rücken dafür empfindlicher.</p>`:'';
function tagHin(ids){const l=last(),v=l&&lvl(l),z=l?zug(l):0,k=ids.some(x=>KRAFT.includes(x)),spaet=k||ids.some(x=>Phase.UEBUNG[x]>=2&&!gutJetzt().includes(x));if(ids.every(x=>SANFT.includes(x)))return'';
 const g=rows.some(bad)?'Zuletzt hat eine Einheit nicht gutgetan. Heute passt „<button class="lnk" data-r="ruhig">Ruhig</button>“ besser.':v=='stark'?'Gerade ist es stark. Heute passt „<button class="lnk" data-r="ruhig">Ruhig</button>“ besser.':spaet&&z>=3?'Es zieht gerade weit ins Bein. „<button class="lnk" data-r="locker">Locker</button>“ passt besser.':spaet&&v=='mittel'?'Gerade ist es mittel. „<button class="lnk" data-r="locker">Locker</button>“ passt besser.':k&&z>=2?'Es zieht gerade bis in den Oberschenkel. Kraft lieber erst, wenn das Bein ruhig ist.':k&&kraftEben()?'Kraft war gestern oder heute schon dran. Gönn dir eine Pause.':'';
 return g?`<p class="phin">${g} Hör auf, wenn es wehtut.</p>`:''}
// Ab 21 Uhr kommt statt Kraft oder Dehnen die ruhige Abendeinheit. Die Uhrzeit ist eine eigene Festlegung
const spaetAbend=()=>{const h=new Date().getHours();return h>=21||h<4};
// Nur der Grund, der wirklich zutrifft
const warum=r=>{const a=[r.later,r.after].filter(Boolean);return'In den letzten 24 Stunden '+(r.stop||a.some(x=>x.dir=='raus')?'zog es bei einer Einheit weiter ins Bein.':a.some(x=>x.dir=='schlechter')?'ging es dir nach einer Einheit schlechter.':'war es nach einer Einheit stark.')};
function basis(p){const l=lvl(p),z=zug(p),h=new Date().getHours(),ph=phase();
 if(rows.some(bad))return['ruhig',warum(rows.find(bad))+' Deshalb nur sanft.'];
 if(l=='stark')return['ruhig','Weil es gerade stark ist. Nur so viel, wie angenehm ist. Hör auf, wenn es wehtut.'];
 if(z>=3)return['locker',`Weil es bis ${z==4?'zum Fuß':'zur Wade'} zieht. Ziel: Der Schmerz wandert Richtung Rücken. Hör auf, wenn es wehtut oder weiter ins Bein zieht.`];
 if(spaetAbend())return['abend',l=='mittel'?'Es ist spät und gerade mittel. Deshalb nur sanft, bevor du dich hinlegst.':'Es ist spät. Ein paar ruhige Bewegungen, bevor du dich hinlegst.'];
 if(l=='mittel')return['locker','Weil es gerade mittel ist. Erst lockern, Kraft kommt später.'];
 if(h<11)return['locker','Morgens erst locker werden.'];
 if(ph.heute=='beruhigen')return['locker',ph.schub?'In den letzten 24 Stunden war etwas Stärkeres dabei. Deshalb bleibt es noch sanft.':ph.gewaehlt?'Du bist in der Phase „Beruhigen“. Erst lockern, Kraft kommt mit der nächsten Phase.':'Erst mal sanft, bis du oben deine Phase ausgewählt hast.'];
 if(h<17)return['beweglich','Es ist ruhig genug für Hüfte, Rücken und Nerv.'];
 if(z>=2)return['beweglich','Weil es bis zum Oberschenkel zieht. Kraft kommt wieder, wenn das Bein ruhig ist.'];
 if(kraftEben())return['locker','Kraft war gestern oder heute schon dran.'];
 return['kraft','Es ist ruhig genug für Kraft.']}
// Eine gerade gemachte Einheit schlägt „Heute“ 3 Stunden lang nicht nochmal vor: bei wenig Schmerz folgt eine andere, sonst Pause
const ABSTAND=3*36e5;
// Eine eigene Einheit zählt wie die fertige, wenn sie mindestens die Hälfte davon enthielt
const wie=(r,x)=>r.r==x||(Eigen.ist(r.r)||r.dauer)&&rX(x).length>0&&rX(x).filter(i=>(r.done||[]).includes(i)).length*2>=rX(x).length;
// Eigene Einheiten: eigen.js sagt, was heute weniger passt. Starten kann man trotzdem alles
const rName=(r,alt)=>alt==Dauer.GEMISCHT?alt:r&&Object.hasOwn(R,r)?R[r].n:alt||'',eigene=()=>Object.keys(R).filter(Eigen.ist);
const ePruef=ids=>{const l=last(),s=phase(),g=gymHeute(),p=pausen();return Eigen.pruefe(ids,{ab:Phase.UEBUNG,phasen:Phase.IDS.map(k=>PI[k].n),nr:Phase.nr(s.heute),level:l&&lvl(l),zug:l?zug(l):0,schlecht:rows.some(bad),
 zu:Object.fromEntries(Object.keys(p).map(x=>[x,p[x].grund.replace(/\.$/,'')])),gut:gutJetzt(),sanft:[...SANFT,'laufband'],kraft:KRAFT,kraftEben:kraftEben(),beugt:Gut.BEUGT,frueh:frueh(),
 gym:{ids:Object.keys(Gym.UEBUNGEN),nr:g.nr,grund:g.nr<Phase.nr(s.heute)||g.nr<2?'Gerade eher kein Krafttraining':'',zu:gVorne(),warum:vorneZu()?'Vorbeugen hat zuletzt nicht gutgetan':'Vorbeugen lieber erst ab 10 Uhr'}})};
// Ein Hinweis für die ganze Einheit, nach Grund gebündelt
const passtHin=ids=>{const h=ePruef(ids).hin,m={};for(const x of ids)if(h[x])(m[h[x]]=m[h[x]]||[]).push(X[x].n);const l=Object.entries(m);return l.length?`<div class="phin">${l.map(([g,n])=>`<p><b>${g}:</b> ${n.join(', ')}</p>`).join('')}<p>Hör auf, wenn es wehtut oder weiter ins Bein zieht.</p></div>`:''};
// Die fertigen Einheiten auf der Seite „Einheiten“, je mit dem Bild einer typischen Übung
const BILD={locker:'cobra',spazieren:'spazieren',sanft:'fersen',entspannen:'stufenlage',unterwegs:'schwing',abend:'atmen',beweglich:'katze',dehnen:'hueftbeuger',kraft:'bruecke',stehen:'wandsitz',ruecken:'rueckenw',hueftpo:'donkey',rumpf:'plank',halten:'plankknie',beine:'ausfall',beine2:'beuge',mobil:'schwimmer',hueftmobil:'hueftcar',ganz:'standwaage',kurz:'seitstuetz',springen:'sprung',sanftlang:'becken',beweglang:'nerv',rundlang:'vier',kraftlang:'beuge',mobillang:'neunzig',ganzlang:'cossack'};
// Die offenen Abschnitte klappen über ihre Überschrift zu. Was zu ist, bleibt auf diesem Gerät gemerkt, auch über Neuladen hinweg
const ZUK='unslip-zu',zuLies=()=>{try{const l=JSON.parse(localStorage.getItem(ZUK));return Array.isArray(l)?l:[]}catch(_){return[]}};
const zuMerk=(k,auf)=>{const l=zuLies().filter(x=>x!=k);if(!auf)l.push(k);try{l.length?localStorage.setItem(ZUK,JSON.stringify(l)):localStorage.removeItem(ZUK)}catch(_){}};
const abschnitt=(k,t,h)=>`<details class="absn" data-absn="${k}" ${zuLies().includes(k)?'':'open'}><summary><h2>${t}</h2>${sym('M9 5l7 7-7 7')}</summary>${h}</details>`;
// Offen sind die eigene Phase und das Sanfte, das immer geht. Die anderen Phasen klappen auf, damit die Liste ruhig bleibt
const phListe=()=>{const n=Phase.nr(phase().p),li=k=>`<button class="li" data-r="${k}">${img(BILD[k])}<span>${R[k].n}<small>${zahlU(rU(k).length)}, etwa ${mn(rdi(rU(k)))}</small></span></button>`,je=i=>Object.keys(BILD).filter(k=>Phase.RUNDE[k]==i).map(li).join(''),name=i=>PI[Phase.IDS[i-1]].n;
 return[n,1].filter((i,j,a)=>a.indexOf(i)==j).map(i=>abschnitt(Phase.IDS[i-1],name(i),je(i))).join('')+`<h2>${n>1?'Andere Phasen':'Spätere Phasen'}</h2><div class="grp phn">${[2,3,4].filter(i=>i!=n).map(i=>klapp(`<span>${name(i)}</span>${sym('M9 5l7 7-7 7')}`,je(i))).join('')}</div>`};
const eLi=r=>`<button class="li" data-eauf="${E(r)}">${img(R[r].x[0])}<span>${E(R[r].n)}<small>${zahlU(R[r].x.length)}, etwa ${mn(rdi(R[r].x))}</small></span></button>`,zahlU=n=>n==1?'1 Übung':n+' Übungen';
const eEin=id=>klapp('Zu einer eigenen Einheit hinzufügen',`${eigene().length?chips(Object.fromEntries(eigene().map(r=>[r,E(R[r].n)])),eigene().filter(r=>R[r].x.includes(id)),'ein'):''}<button class="w" data-bau="" data-mitx="${id}" style="margin:0 0 14px">Neue Einheit mit dieser Übung</button>`),zur=d=>S.von=='zeit'?'zeit':S.von=='auswahl'&&R[S.r]?'auswahl':S.von=='einheit'&&R[S.e]?'einheit':S.von=='heute'?'heute':d;
function vor(p){const te=!rows.some(bad)&&rows.find(r=>istTest(r)&&r.after&&!r.later&&now()-Date.parse(r.after.t)<Erkunden.WARTE*6e4);
 if(te)return['pause',`Dein Bewegungstest wirkt noch nach. Um ${hm(Date.parse(te.after.t)+Erkunden.WARTE*6e4)} Uhr frage ich nochmal.`];
 const[k0,w0]=basis(p),dran=x=>Phase.wechsel(x,{rows,p:phase().heute,zug:zug(p),ms:now(),frisch:ABSTAND,geht:y=>rX(y).length>0}),k=dran(k0),w=k==k0?w0:w0+' Im Wechsel, damit es nicht immer dasselbe ist.',leer=!rX(k).length,neu=rows.filter(r=>r.kind=='session'&&(R[r.r]||Eigen.ist(r.r))&&now()-T(r)<ABSTAND),gleich=(r,x)=>Phase.familie(x).some(y=>wie(r,y)),war=x=>neu.some(r=>gleich(r,x)),da=neu.find(r=>gleich(r,k)),dn=da?rName(da.r,da.rn):'';
 if(!war(k)&&!leer)return[k,w];
 if(k=='abend'&&!leer)return['pause','Die Abendeinheit hast du gemacht, das reicht für heute. Jetzt kommt es darauf an, gut zu liegen.'];
 const l=lvl(p),ruhig=!spaetAbend()&&!rows.some(bad)&&zug(p)<3&&l!='stark',kraft=kraftEben();
 const x0=ruhig&&neu.length<2&&(l=='mittel'?['unterwegs']:['beweglich','kraft','locker','unterwegs']).find(x=>!war(x)&&rX(dran(x)).length&&!(x=='kraft'&&(kraft||zug(p)>=2))&&Phase.passt(phase().heute,Phase.RUNDE[x])),x=x0&&dran(x0);
 if(leer&&!x)return['pause','Die Übungen, die jetzt passen würden, haben zuletzt nicht gutgetan. Geh ein paar Schritte, wenn es angenehm ist.'];
 return x?[x,leer?`„${R[k].n}“ hat zuletzt nicht gutgetan. Vielleicht passt das hier besser.`:`„${dn}“ hast du gerade gemacht. Deshalb jetzt etwas anderes, wenn du noch magst.`]:['pause',`„${dn}“ hast du gerade gemacht, das reicht erst mal. Geh ein paar Schritte, wenn es angenehm ist. Ab ${hm(Math.max(...neu.filter(r=>gleich(r,k)).map(T))+ABSTAND)} Uhr schlage ich wieder eine Einheit vor.`]}
// Ort: ort.js entscheidet, was dort geht. Gleiche Pause wie sonst, aber nur 1 Stunde, weil langes Sitzen oft unterbrochen werden soll
const ortJetzt=()=>Ort.aktiv(meta.ort),ortPlan=()=>{const l=last(),s=phase(),g=gutJetzt(),p=Ort.plan(ortJetzt(),{nr:Phase.nr(s.heute),ab:{...Phase.UEBUNG,...Object.fromEntries(g.map(x=>[x,1]))},level:l&&lvl(l),zug:l?zug(l):0,schlecht:rows.some(bad),zu:[...Object.keys(pausen()),...bettFrueh()]}),m=p.auch.filter(x=>g.includes(x)).slice(0,Gut.MAX);return{...p,jetzt:[...p.jetzt,...m],auch:p.auch.filter(x=>!m.includes(x))}};
// Frühmorgens wenig beugen, siehe „Vor dem Schlafen und im Bett“ in daten.js
const bettFrueh=()=>ortJetzt()=='bett'&&new Date().getHours()<Erkunden.FRUEH?Gut.BEUGT:[];
const liegenKnopf='<button class="w" data-go="liegen" style="margin:0 0 14px">Gut liegen, umdrehen und aufstehen</button>';
// Eine ruhige Zeile, erst Antippen zeigt die Orte. Nach der Wahl klappt sie wieder zu
const ortName=()=>[['','Zuhause'],...Object.entries(Ort.ORTE).map(([k,e])=>[k,e.n])];
// Eine Zeile oben auf „Heute“: Phase, Ort, Profil
const kopfZeile=()=>{const o=ortJetzt(),L=ortName(),s=phase(),i=PI[s.p];return`<div class="nk"><button data-go="phase"${s.gewaehlt?` aria-label="Phase ${i.nr}: ${i.n}"`:''}>${s.gewaehlt?phStriche(i.nr)+i.n:'Phase wählen'}</button><button class="nort" data-ortauf aria-expanded="${!!S.ow}" aria-label="Wo bist du? ${L.find(x=>x[0]==o)[1]}">${sym('M12 21c5-6 7-8 7-11a7 7 0 0 0-14 0c0 3 2 5 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z')}${L.find(x=>x[0]==o)[1]}</button>${profil()}</div>${S.ow?`<p class="mute" style="margin:0">Wo bist du?</p><div class="ort" role="group" aria-label="Wo bist du?">${L.map(([k,n])=>`<button data-ort="${k}" aria-pressed="${o==k}">${n}</button>`).join('')}</div>${o?`<p class="mute"><small>Gilt bis ${hm(meta.ort.bis)} Uhr. Hier ist der Ton aus.</small></p>`:''}`:''}`};
const AUF='<p class="phin"><b>Übungen im Sitzen sind nur ein Ersatz.</b> Sobald es geht, steh auf und geh ein paar Schritte.</p><button class="w" data-ort="unterwegs" style="margin:0 0 14px">Ich kann kurz aufstehen</button>';
function ortKarte(){const o=ortJetzt(),e=Ort.ORTE[o],p=ortPlan(),war=kind('session').find(r=>r.r==o&&now()-T(r)<36e5),l=last(),b=dOrt();
 const w=p.ruhig?'Weil es stark ist oder eine Einheit nicht gutgetan hat: nur ganz sanft. Hör auf, wenn es wehtut.':zug(l)>=3?'Weil es weit ins Bein zieht, nur sanfte Übungen. Hör auf, wenn es wehtut oder weiter ins Bein zieht.':lvl(l)=='mittel'?'Weil es gerade mittel ist, nur die leichten Übungen.':e.d+'.';
 if(!p.jetzt.length)return['Jetzt ist Pause',o=='bett'?'<p>Die Übungen für hier haben zuletzt nicht gutgetan. Such dir die Lage, die am besten geht.</p>':'<p>Die Übungen für hier haben zuletzt nicht gutgetan. Wechsle oft die Haltung und geh ein paar Schritte, sobald es geht.</p>'];
 return[war?'Jetzt ist Pause':e.titel,war?`<section class="card">${img('gehen')}<div><p>Die Einheit hast du gerade gemacht. ${o=='sitzen'?'Wechsle zwischendurch die Haltung.':o=='bett'?'Such dir jetzt die Lage, die am besten geht.':'Geh zwischendurch ein paar Schritte, wenn es angenehm ist.'} Ab ${hm(T(war)+36e5)} Uhr schlage ich sie wieder vor.</p></div></section>`:`<section class="card"><div data-dt="v" class="dv">${schau(b.ids)}</div><div><p>${w}</p>${dRegler()}${dHin(b)}<button class="go" data-dt="s" data-oplay="dauer">Starten, ${mn(b.sek)}</button></div></section>`]}
// Dauer der Einheit auf „Heute“: dauer.js stellt zusammen, hier steht, was gerade infrage kommt. S.dz gilt, solange der Regler gezogen wird
const dMin=()=>S.dz||Dauer.stufe((meta.dauer||{}).m),lageVon=id=>['Seitenlage|Seitstütz','Vierfüßler|Unterarmstütz','Bauchlage|Bauch legen|Flach liegen','Rückenlage|auf dem Rücken'].findIndex(t=>new RegExp(t,'i').test(X[id].how));
const zuletztG=merk(()=>{const m={};for(const r of kind('session'))for(const x of r.done||[])m[x]=Math.max(m[x]||0,T(r));return m});
// Zuhause alles, was laut ePruef gerade passt. Nicht: Tests, Gym, Sitzübungen, in den letzten 3 Stunden Gemachtes und morgens Vorbeugen
const nurKat=()=>db.ich().betreiber?[]:R.katalog.x.filter(x=>!Object.keys(R).some(k=>k!='katalog'&&!Eigen.ist(k)&&R[k].x.includes(x)));
function dVorrat(r){const nk=nurKat(),B=Ort.ORTE.bett,p1=Phase.nr(phase().heute)<2;
 const l=(r=='abend'?[...gutJetzt(),...B.x,...B.auch]:ALLE.filter(x=>!X[x].gym&&!X[x].raus&&!Ort.ORTE.sitzen.x.includes(x))).filter(x=>!nk.includes(x)&&now()-(zuletztG()[x]||0)>ABSTAND&&!((r=='abend'||p1)&&KRAFT.includes(x))&&!((frueh()||vorneZu())&&Erkunden.GRUPPE.vorne.includes(x)));
 return ePruef(l).gehen}
const dBau=(kern,vorrat,kraft,rest)=>Dauer.bau({kern,vorrat,rest,m:dMin(),kraft,sek:x=>dur(x)+8,art:x=>X[x].art,lage:lageVon,zuletzt:x=>zuletztG()[x]||0,gern:gutJetzt().slice(0,Gut.MAX),last:KRAFT});
const dHeute=r=>{const b=dBau(rX(r),dVorrat(r),Phase.KRAFTRUNDEN.includes(r));return['ruhig','abend'].includes(r)?{...b,r,gemischt:false,rein:true}:{...b,r}},dOrt=()=>{const p=ortPlan();return dBau(p.jetzt,p.auch,false)};
const dLos=(r,b)=>play(r,b.ids,{n:0,dauer:dMin(),...(b.gemischt&&!Ort.ORTE[r]?{rn:Dauer.GEMISCHT}:{})}),dStart=(r,b)=>frag(b.ids,()=>dLos(r,b));
// Seite „Nach Zeit“: S.zt = {p: gewählte Phase} oder {r: Einheit}. Hier wählt die Person selbst, deshalb füllt die gewählte Phase, auch wenn eine
// andere gilt, und ohne Blick auf den letzten Eintrag. Was gerade weniger passt, steht als Hinweis da. Nur Übungen, die zuletzt nicht guttaten, nimmt die App nicht von sich aus
function dFrei(zt){const z=zt||S.zt,n=z.r?Phase.RUNDE[z.r]||1:Phase.nr(z.p),nk=nurKat(),geht=x=>X[x].art!='plyometrie'&&!pausen()[x],
 l=ALLE.filter(x=>!X[x].gym&&!X[x].raus&&!Ort.ORTE.sitzen.x.includes(x)&&geht(x)&&!nk.includes(x)&&Phase.UEBUNG[x]<=n&&!(n<2&&KRAFT.includes(x))&&!((frueh()||vorneZu())&&Erkunden.GRUPPE.vorne.includes(x))),
 war=k=>Math.max(0,...kind('session').filter(x=>x.r==k).map(T)),E1=Object.keys(BILD).filter(k=>Phase.RUNDE[k]==n&&!['abend','unterwegs'].includes(k)&&R[k].x.length<10&&R[k].x.some(geht)&&!R[k].x.some(x=>X[x].art=='plyometrie'||X[x].raus)),
 r=z.r||E1.reduce((a,b)=>war(b)<war(a)?b:a,E1[0]||'locker'),k=rX(r).filter(geht);
 return{r,n,...dBau(k.length?k:l.slice(0,1),l.filter(x=>Phase.UEBUNG[x]==n),true,l)}}
// Vor dem Start einzelne Übungen herausnehmen, tauschen oder verschieben, nur für dieses Mal. S.um = {k, weg, statt, nein, folge} gilt für genau diese Übersicht,
// dauer.js rechnet. Auf „Heute“ gilt sie nur bis zum nächsten Eintrag, denn dann ist auch der Vorschlag neu. Gespeichert wird nichts, eigene Einheiten bleiben, wie sie sind
const heuteK=()=>vor(last())[0],umK=()=>[cur,cur=='heute'&&last()?(l=>[heuteK(),Heute.marke(l,lvl(l),RE[reach(l)??0])])(last()):'',{auswahl:S.r,einheit:S.e,zeit:S.zt&&(S.zt.r||S.zt.p)}[cur]??ortJetzt(),new Date().toDateString()].join(),umJetzt=()=>S.um&&S.um.k==umK()?S.um:null;
const umIds=ids=>Dauer.geaendert(ids,umJetzt()),dUm=b=>{if(!umJetzt())return b;const ids=umIds(b.ids),sek=rdi(ids);if(ids.length==b.ids.length&&ids.every(x=>b.ids.includes(x)))return{...b,ids};return{...b,ids,sek,knapp:false,laenger:false,ueber:sek>dMin()*60,gemischt:!b.rein&&rdi(ids.filter(x=>!(b.r&&R[b.r].x.includes(x))&&(!b.ids.includes(x)||b.dazu.includes(x))))>sek/2}};
const umBasis=()=>cur=='heute'?dHeute(heuteK()).ids:cur=='zeit'?dFrei().ids:cur=='auswahl'?rU(S.r):cur=='einheit'?R[S.e].x:dOrt().ids;
// Was als Ersatz in Frage kommt: nie eine spätere Phase, nichts Pausiertes, keine Sprünge. Zuerst nur, was laut ePruef gerade passt. Passt die alte
// Übung selbst gerade weniger, darf es auch eine andere sein, für die derselbe Hinweis gilt, außer es ist stark oder eine Einheit tat nicht gut
function umVorrat(x){const nr=Phase.nr(phase().heute),n=cur=='zeit'&&!S.zt.r?Math.min(nr,Phase.nr(S.zt.p)):cur=='auswahl'?Math.min(nr,Math.max(Phase.RUNDE[S.r]||1,Phase.UEBUNG[x]||1)):nr,l=last(),nk=nurKat(),ruhig=cur=='auswahl'&&['ruhig','abend'].includes(S.r),gym=!!X[x].gym;
 // Auf „Heute“ derselbe Vorrat, aus dem auch der Vorschlag kommt
 if(cur=='heute'){const r=heuteK();return[dVorrat(r).filter(y=>X[y].art!='plyometrie'&&!pausen()[y]&&Phase.UEBUNG[y]<=nr&&(r!='ruhig'||SANFT.includes(y))),[]]}
 if(cur=='uebungen'){const p=ortPlan();return[[...p.jetzt,...p.auch],[]]}
 const alle=(gym?Object.keys(Gym.UEBUNGEN):ALLE.filter(y=>!X[y].gym&&!X[y].raus&&!Ort.ORTE.sitzen.x.includes(y)&&!nk.includes(y)&&Phase.UEBUNG[y]<=n&&!(n<2&&KRAFT.includes(y))&&!((frueh()||vorneZu())&&Erkunden.GRUPPE.vorne.includes(y)))).filter(y=>X[y].art!='plyometrie'&&!pausen()[y]&&(!ruhig||SANFT.includes(y)));
 const{gehen,hin}=ePruef(alle),grund=ePruef([x]).hin[x];return[gehen,gym||!grund||rows.some(bad)||l&&lvl(l)=='stark'?[]:alle.filter(y=>hin[y]==grund)]}
function umErsatz(x,ids){const[gut,sonst]=umVorrat(x),o={ids,x,nein:(umJetzt()||{}).nein,sek:y=>dur(y)+8,art:y=>X[y].art,zuletzt:y=>zuletztG()[y]||0,gern:gutJetzt(),max:['heute','zeit','uebungen'].includes(cur)?dMin()*60:Infinity};
 return Dauer.ersatz({...o,vorrat:gut})||Dauer.ersatz({...o,vorrat:sonst})}
// Eine Zeile der Übersicht. Wischen schiebt sie zur Seite, der Knopf mit den drei Punkten macht dasselbe für Tastatur und Vorlesehilfe
const umZeile=(x,mehr='')=>{const li=`<button class="li" data-${X[x].gym?'gex':'ex'}="${x}">${img(x)}<span>${X[x].n}<small>${planA(x)}</small>${mehr}</span></button>`;
 return nichtUeben()||X[x].raus?li:`<div class="wz"><div class="wzv">${li}<button class="wzm" data-wzm aria-expanded="false" aria-label="${X[x].n}: entfernen, tauschen oder verschieben">${sym('M5 12h.01M12 12h.01M19 12h.01')}</button></div><div class="wzk"><div><button data-umhoch="${x}" aria-label="Nach oben: ${X[x].n}">${sym('M6 15l6-6 6 6')}</button><button data-umrunter="${x}" aria-label="Nach unten: ${X[x].n}">${sym('M6 9l6 6 6-6')}</button></div><button data-umweg="${x}" aria-label="Entfernen: ${X[x].n}">Entfernen</button><button data-umneu="${x}" aria-label="Andere vorschlagen: ${X[x].n}">Andere vorschlagen</button></div></div>`};
// auf: 0 zu, -1 nach links geschoben, 1 nach rechts. Es ist immer nur eine Zeile offen
function wzAuf(w,auf){for(const o of $('app').querySelectorAll('.wz')){const a=o==w?auf:0;o.dataset.auf=a||'';o.classList.remove('zieh');o.querySelector('.wzv').style.transform='';o.querySelector('.wzm').setAttribute('aria-expanded',!!a)}}
function umTu(x,neu){const basis=umBasis(),ids=umIds(basis),i=ids.indexOf(x);if(i<0)return show();if(!neu&&ids.length<2)return say('Das ist die einzige Übung in der Einheit.');
 const y=neu?umErsatz(x,ids):'';if(neu&&!y){wzAuf();return say('Gerade passt keine andere Übung an diese Stelle.')}
 S.umVor=S.um;S.um={...Dauer.aendere(umJetzt(),basis,x,y),k:umK()};const oben=scrollY;show();scrollTo(0,oben);
 const k=$('app').querySelectorAll('.wzm');(k[Math.min(i,k.length-1)]||$('app')).focus({preventScroll:true});say(y?`„${X[y].n}“ statt „${X[x].n}“, nur für dieses Mal.`:`„${X[x].n}“ ist für dieses Mal raus.`,0,'liste')}
function umOrdne(x,ziel,nach){const ids=umIds(umBasis());if(!ids.includes(x)||!ids.includes(ziel))return show();
 S.umVor=S.um;S.um={...Dauer.verschiebe(umJetzt(),ids,x,ziel,nach),k:umK()};const oben=scrollY;show();scrollTo(0,oben);say(`„${X[x].n}“ ist jetzt an Stelle ${umIds(umBasis()).indexOf(x)+1}, nur für dieses Mal.`,0,'liste')}
// Derselbe Weg ohne Halten und Ziehen. Die Zeile bleibt offen, damit man gleich weiterschieben kann
function umSchritt(x,d){const ids=umIds(umBasis()),ziel=ids[ids.indexOf(x)+d];if(!ziel)return say(d<0?'Steht schon ganz oben.':'Steht schon ganz unten.');
 umOrdne(x,ziel,d>0);const k=$('app').querySelector(`[data-${d<0?'umhoch':'umrunter'}="${x}"]`);if(k){const w=k.closest('.wz');wzAuf(w,-1);w.scrollIntoView({block:'nearest'});k.focus({preventScroll:true})}}
// Der Regler. Beim Ziehen tauscht dZeig() nur die Teile mit data-dt aus, damit er unter dem Finger bleibt
const dRegler=()=>{const m=dMin();return`<div class="dau"><label for="dau"><span>Wie lange?</span><b data-dt="m">${Dauer.text(m)}</b></label><input type="range" id="dau" min="0" max="${Dauer.STUFEN.length-1}" step="1" value="${Dauer.STUFEN.indexOf(m)}" aria-valuetext="${Dauer.text(m)}"><div class="dst" aria-hidden="true">${Dauer.STUFEN.map(x=>`<span>${x}</span>`).join('')}</div></div>`};
const dHin=b=>`<div data-dt="h">${b.ueber?'<p>Mit deiner Änderung dauert es etwas länger.</p>':b.laenger?'<p>Kürzer geht es gerade nicht.</p>':b.knapp&&(S.dz||meta.dauer)?`<p>Mehr passt gerade nicht gut, deshalb nur ${mn(b.sek)}</p>`:''}</div>`;
function dZeig(){const n=document.createElement('div');n.innerHTML=(kennt(cur)?V[cur]:V.heute)();for(const o of $('app').querySelectorAll('[data-dt]')){const x=n.querySelector(`[data-dt="${o.dataset.dt}"]`),auf=o.querySelector('details[open]'),d=x&&x.querySelector('details');if(auf&&d)d.open=true;if(x)o.replaceWith(x)}$('dau').setAttribute('aria-valuetext',Dauer.text(dMin()))}
// Steigerung: steigern.js rechnet, hier wird gefragt und gespeichert. Leichter wird es von selbst, schwerer nur nach einem Ja
const LAST={leicht:'Leicht, da ging noch mehr',passt:'Genau richtig',schwer:'Schwer'};
const steigbar=id=>!!X[id]&&!!(Steigern.ZIEL[id]||X[id].steig),lauf=()=>!!S.run&&S.run.r!='gym'&&!S.fb.stop&&S.run.ids.some(id=>S.run.voll[id]&&steigbar(id));
function stand(id){const s=phase(),k=Phase.steigern(s),ab=Phase.UEBUNG[id]||1;
 return Steigern.stand(id,X[id],{rows,st:meta.steigern||{},erlaubt:{hoch:k!='nein'&&Phase.passt(s.heute,ab),gewicht:k=='last',rueckfall:(meta.phase||{}).wie=='rueckfall'?s.seit:null,grund:`In der Phase „${Phase.INFO[s.heute].n}“ ist es ${k=='dauer'&&Phase.passt(s.heute,ab)?'für mehr Gewicht':'dafür'} meist noch früh.`}})}
const merkeDosis=(neu,m,warte)=>{db.ergaenze('meta/steigern',m,warte);db.ergaenze('meta/zeiten',neu,warte)};
// Von Hand schwerer zählt wie eine Steigerung: Geht es danach schlechter, geht es von selbst zurück
const vonHand=(id,k,v,mehr)=>{X[id][k]=v;const t=new Date().toISOString();if(steigbar(id))merkeDosis({[id]:{[k]:v}},{[id]:{t,...(mehr?{hoch:t}:{})}},700);else db.ergaenze('meta/zeiten',{[id]:{[k]:v}},700)};
function leichter(){if(!db.frisch())return;const t=new Date().toISOString(),neu={},m={},info=[...((meta.steigern||{}).info||[])];
 for(const id in X){if(!steigbar(id))continue;const s=stand(id);if(s.art!='runter')continue;neu[id]=s.neu;m[id]={t};info.push({id,neu:s.neu,grund:s.grund})}
 if(Object.keys(neu).length)merkeDosis(neu,{...m,info})}
function steigBox(){const i=((meta.steigern||{}).info||[]).filter(x=>X[x.id]);
 if(i.length)return`<div class="auf"><b>Wieder etwas leichter</b>${i.map(x=>`<p>${X[x.id].n}: jetzt ${Steigern.text(x.neu)}. ${E(x.grund)}</p>`).join('')}<button data-infook>Verstanden</button></div>`;
 const id=Object.keys(X).find(x=>steigbar(x)&&stand(x).art=='hoch');return id?hochBox(id,stand(id)):''}
const hochBox=(id,s)=>`<div class="auf"><b>${X[id].n}: bereit für mehr?</b><p>Bisher ${Steigern.text(s.dosis)}.<br>Neu ${Steigern.text(s.neu)}.</p><p class="mute">${s.grund}</p><div><button data-hoch="${id}">Ja, steigern</button><button data-hochnein="${id}">Noch nicht</button></div></div>`;
function stufeText(id){if(!steigbar(id))return'';const s=stand(id),n=s.noetig-s.gut;if(s.art=='hoch')return hochBox(id,s);
 const t=s.art=='ziel'?'Höchste Stufe erreicht. Schwerer wird es ab hier mit einer anderen Übung, am besten mit deiner Physio.':s.art=='sperre'?'Mehr schlage ich gerade nicht vor. '+s.grund+' Du kannst es trotzdem selbst ändern.':s.art=='runter'?'':!s.neu?'':`Nächste Stufe: ${Steigern.text(s.neu)}. ${n>0?`Dafür brauchst du noch ${n==1?'einen guten Tag':n+' gute Tage'} damit: ${X[id].last?'„Leicht, da ging noch mehr“':'nicht zu schwer'}, und am Tag danach nicht schlimmer.`:'Der Vorschlag kommt in den nächsten Tagen.'}`;
 return t?`<p class="mute">${t}</p>`:''}
// Erkundung: erkunden.js entscheidet, was gerade getestet werden darf, hier wird gefragt und gespeichert
const zst=a=>LV[a.lv]+(a.lv=='keine'||!a.reach?'':', '+RN[a.reach][0].toLowerCase()+RN[a.reach].slice(1)),testLage=()=>Erkunden.stand(rows,phase());
const URT={gut:['Tut dir gut','keine'],vielleicht:['Könnte dir guttun, noch einmal testen','leicht'],gleich:['Ändert nichts, geht aber','mute'],meiden:['Gerade nicht gut','stark'],offen:['Noch nicht getestet','line']};
const ERG={stopp:['Das war nicht gut','Ich schlage die Richtung 7 Tage lang nicht vor. Bei neuer Taubheit oder Schwäche im Bein noch heute untersuchen lassen.'],schlechter:['Etwas schlechter','Ich schlage die Richtung 3 Tage lang nicht vor.'],gut:['Das hat geholfen','Der Schmerz ist weniger oder zieht weniger weit ins Bein. Ein Test ist noch kein Beweis, ich frage die Richtung später nochmal ab.'],gleich:['Kein Unterschied','Die Richtung ändert gerade nichts, du verträgst sie aber.']};
function testBox(){const l=last(),v=testLage().vorschlag;return!v||!l||due()||spaetAbend()||lvl(l)=='stark'||zug(l)>=3?'':tz('','',`Kurzer Test: ${Erkunden.RI[v].n}`,`data-test="${v}"`)}
// Zustand vor dem Test: ein Eintrag der letzten 20 Minuten reicht, sonst wird neu gefragt
function testVon(){const s=S.te;if(s.lv)return fWeit(s)?{lv:s.lv,reach:fWeit(s)}:null;const l=s.neu?null:last();return l&&now()-T(l)<20*6e4&&reach(l)!=null?{lv:lvl(l),reach:lvl(l)=='keine'?'ruecken':RE[reach(l)],alt:true}:null}
const testAntwort=(f,k,t,von)=>{const a={lv:f.lv,reach:f.lv=='keine'?'ruecken':fWeit(f),t,...amK(f)},n=text(k);a.dir=f.stop?'raus':Erkunden.richtung(von,a);if(n)a.note=n;return a};
// Schmale Leiste vom Rücken bis zum Fuß. ab = so weit reicht es mindestens, kürzer geht dann nicht
const WK=['Gar nicht','Po, Hüfte','Schenkel','Wade','Fuß'],weitWahl=(g,v,ab=0)=>`<div class="zug">${RE.map((r,i)=>`<button data-${g}="${r}" aria-label="${RN[r]}" aria-pressed="${v==r}" class="${v&&i<=RE.indexOf(v)?'an':''}" ${i<ab?'disabled':''}><i></i>${WK[i]}</button>`).join('')}</div>`;
const weitFrage=(f,g,h='Wie weit zieht es ins Bein?')=>f.lv&&f.lv!='keine'?`<h2>${h}</h2>${weitWahl(g,fWeit(f),fMind(f))}`:' ';
const testFrage=(k,h,p)=>{const f=S[k];return`<h1>${h}</h1><p>${p}</p>${wieStark(f,k=='fb'?'fl':'sl',weitFrage(f,`tk="${k}" data-tw`,'Wie weit zieht es jetzt?'))}${notiz(k,STEIF)}<button class="go" data-${k=='fb'?'fsave':'ssave'} ${f.lv&&(f.lv=='keine'||fWeit(f))?'':'disabled'}>Speichern</button>`};
function ortListe(){const o=ortJetzt(),e=Ort.ORTE[o],p=ortPlan(),b=dUm(dOrt()),auch=[...p.jetzt,...p.auch].filter(x=>!b.ids.includes(x)),li=x=>`<button class="li" data-ex="${x}">${img(x)}<span>${X[x].n}<small>${planA(x)}</small></span></button>`;
 return`<h1>${e.titel}</h1><p class="mute">${e.d}. Gilt bis ${hm(meta.ort.bis)} Uhr.</p>${p.ruhig?'<p>Mein Vorschlag ist gerade ganz sanft, weil es stark ist oder eine Einheit nicht gutgetan hat.</p>':''}${o=='sitzen'?AUF:o=='bett'?liegenKnopf:''}${b.ids.length?`${dRegler()}${dHin(b)}<div data-dt="v">${b.ids.map(x=>umZeile(x)).join('')}</div><button class="go" data-dt="s" data-oplay="dauer" style="margin-top:10px">Starten, ${mn(b.sek)}</button>`:''}${p.sonst.length?klapp('Alles andere für hier',passtHin(p.sonst)+p.sonst.map(li).join('')+(e.x.some(x=>p.sonst.includes(x))?`<button class="w" data-oplay="ganz">Ganze Einheit starten, etwa ${mn(rdi(e.x))}</button>`:'')):''}<div data-dt="a">${auch.length?`<h2>Geht hier auch</h2>${auch.map(li).join('')}`:''}</div>${(m=>m.length?`<h2>Deine Einheiten für hier</h2>${m.map(eLi).join('')}`:'')(eigene().filter(r=>R[r].x.every(x=>[...e.x,...e.auch].includes(x))))}<button class="w" data-ort="">Alle Einheiten zeigen</button>`}
const anrede=()=>db.ich().name?', '+E(db.ich().name):'';
const istTest=r=>!!r&&r.r=='test'&&!!r.test,wartet=r=>istTest(r)?Erkunden.WARTE:15;
const fragbar=r=>r.kind=='session'&&r.after&&!r.offen&&!r.leise&&now()-Date.parse(r.after.t)<4*36e5&&!Erkunden.beantwortet(r,rows),due=()=>rows.find(r=>fragbar(r)&&now()-Date.parse(r.after.t)>=wartet(r)*6e4)||null,pend=()=>due()||rows.find(fragbar);
// Eine Einheit wird gespeichert, sobald sie endet. Die Antwort danach kommt in denselben Eintrag
const RK='unslip-runde',offene=()=>rows.find(r=>r.kind=='session'&&r.offen&&now()-T(r)<4*36e5);
function sichere(halt){const g=S.run,t=new Date().toISOString(),done=g.ids.filter(i=>g.getan.includes(i)||i==halt);rMerk(true);if(!done.length){S.run=null;return false}
 g.id=nid();g.ids=done;const o={kind:'session',t,r:g.r,done,dosis:g.voll,offen:true,titel:rTitel(g.r,g.rn,done)};if(!['gym','test'].includes(g.r))o.min=Math.max(1,Math.round((rdi(done)-(g.fehlt||0))/60));if(g.rn)o.rn=g.rn;if(g.dauer)o.dauer=g.dauer;if(g.r=='abend'||ortJetzt()=='bett')o.leise=true;if(g.last)o.last=g.last;if(g.te)o.test={ri:g.te.ri,von:g.te.von};if(halt){o.stop=halt;o.after={dir:'raus',t}}
 S.fb=halt?{dir:'raus',stop:halt}:{};S.txt.fb='';put('log/'+g.id,o);return true}
// Name und Dauer stehen im Eintrag, weil der Server die Übungen nicht kennt (src/symptide.js)
const rTitel=(r,rn,ids)=>r=='gym'?'Einheit Gym':r=='test'?'Bewegungstest':rName(r,rn)?'Einheit '+rName(r,rn):ids.length==1&&X[ids[0]]?'Übung '+X[ids[0]].n:'Einheit';
const holOffene=()=>{const r=offene();if(!r)return false;S.run={id:r.id,r:r.r,ids:r.done,getan:r.done,voll:r.dosis||{},last:r.last,te:r.test};S.fb=r.stop?{dir:'raus',stop:r.stop}:{};S.txt.fb='';return true};
// Die laufende Einheit liegt auf dem Gerät, damit sie Neuladen und Zurück übersteht
const rMerk=weg=>{try{const g=S.run;if(weg||!g||g.r=='test')localStorage.removeItem(RK);else localStorage.setItem(RK,JSON.stringify({ich:db.ich().id,t:now(),r:g.r,rn:g.rn,ids:g.ids,getan:g.getan,voll:g.voll,sprung:g.sprung,dauer:g.dauer,n:Q[qi]?Q[qi].n:0,...(rausJetzt()?uhrBis?{bis:uhrBis}:{rest:left}:{})}))}catch(_){}};
const rLauf=()=>{try{const o=JSON.parse(localStorage.getItem(RK));return o&&o.ich==db.ich().id&&now()-o.t<3*36e5&&o.ids.every(i=>X[i])?o:null}catch(_){return null}};
// Verwerfen löscht den gemerkten Stand, hält ihn aber für „Rückgängig“ kurz fest
let rWeg=null;
const rVerwirf=()=>{let roh=null;try{roh=localStorage.getItem(RK)}catch(_){}rWeg=Heute.verworfen(roh,now());rMerk(true);say('Einheit verworfen.',0,rWeg&&'einheit')};
const rZurueck=()=>{const v=rWeg;rWeg=null;if(!Heute.holbar(v,now()))return say('Das geht nicht mehr.');try{localStorage.setItem(RK,v.roh);say('Die Einheit ist wieder da.')}catch(_){say('Das ging nicht, der Speicher ist voll.')}};
const rWeiter=o=>play(o.r,o.ids,{rn:o.rn,dauer:o.dauer,getan:o.getan,voll:o.voll,sprung:o.sprung||{},n:o.n,...(o.bis?{bis:o.bis}:{}),...(o.rest!=null?{rest:o.rest}:{})});
function rBox(){const o=rLauf(),l=last();if(!o)return'';const rest=o.ids.slice(o.n),nein=!rest.every(x=>SANFT.includes(x))&&(rows.some(bad)||l&&lvl(l)=='stark')||rest.some(x=>pausen()[x]);
 return`<div class="auf frage"><b>Deine Einheit „${E(rName(o.r,o.rn)||X[o.ids[0]].n)}“ ist unterbrochen.</b>${nein?'<p>Nach deinen letzten Einträgen passt eher etwas Sanftes.</p>':''}<button data-rl="weiter">Weitermachen</button>${o.getan.length?'<button data-rl="ende">Beenden und eintragen</button>':''}<button data-rl="weg">Verwerfen</button></div>`}
// Unten auf „Heute“: zählen, eintragen und Hilfe sehen verschieden aus, weil sie Verschiedenes tun
const ziel=()=>Math.min(12,Math.max(1,Math.round(+(meta.plan||{}).ziel)||3)),sym=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
// „Dein Tag“: was heute war, darunter was noch kommt. farbe leer = offener Kreis
const tz=(t,farbe,n,attr,re=sym(PFEIL))=>`<${attr?'button':'div'} class="tz" ${attr||''}><time>${t}</time><i ${farbe?`style="background:var(--${farbe});border-color:transparent"`:''}></i><span>${n}</span>${re}</${attr?'button':'div'}>`;
const tagText=r=>r.kind=='pain'?LV[lvl(r)]+(reach(r)!=null&&lvl(r)!='keine'?', '+RN[RE[reach(r)]][0].toLowerCase()+RN[RE[reach(r)]].slice(1):'')+auch(r):r.kind=='note'?'Notiz: '+E(r.note||''):r.kind=='nerv'?nervText(r):(istTest(r)?'Bewegungstest':r.r=='gym'?'Gym':E(rName(r.r,r.rn))||((r.done||[]).length==1&&X[r.done[0]]?X[r.done[0]].n:'Einheit'))+(r.min?`, ${r.min} Min.`:'');
const TAGMAX=4;
// „Kurz bewegen“ steht oben auf „Heute“, damit das Zählen ohne Scrollen geht. Bei einer Warnung rückt es darunter
function bewegBox(){const mv=kind('move').filter(today),n=mv.length,Z=ziel(),z=mv[0];
 return`<section class="mvb" aria-label="Kurz bewegen"><span><b>Kurz bewegen</b><small>${n<Z?`${n} von ${Z} heute`:`${n} Mal heute, geschafft`}</small></span>${z&&now()-T(z)<10*6e4?`<button class="lnk" data-mvx="${E(z.id)}">Rückgängig</button>`:''}<button class="plus" data-mv aria-label="Eine Bewegungspause dazuzählen">${sym('M12 5v14M5 12h14')}</button></section>`}
function deinTag(){const H=rows.filter(today).reverse(),N=H.filter(r=>r.kind=='night'),W=H.filter(r=>!['night','move'].includes(r.kind)),ab=S.tagAuf?0:Math.max(0,W.length-TAGMAX),o=ortJetzt(),h=new Date().getHours(),spaet=spaetAbend();
 return`<h2>Dein Tag</h2><div class="tag">${N.length?N.map(r=>tz('Nacht',r.level,LV[r.level]+((r.pos||[]).length?', '+r.pos.map(p=>NP[p]||E(p)).join(', '):''),`data-nacht="${E(r.id)}"`,'<em>Ergänzen</em>')).join(''):tz('Nacht','','Wie war sie?','data-go="nacht"','<em>Eintragen</em>')}${ab>1?tz('','',`<em>${ab} frühere zeigen</em>`,'data-tagauf',''):''}${W.slice(ab>1?ab:0).map(r=>tz(hm(r.t),r.kind=='session'?'act':r.kind=='pain'?lvl(r):'rand',tagText(r),`data-tagzu="${E(r.id)}"`)).join('')}<div class="tj">Jetzt</div>
 ${o||!last()||nichtUeben()?'':testBox()}${h>=18&&h<21&&!o?tz('Abend','','Einheit vor dem Schlafengehen','data-go="abend"'):''}${last()&&(o=='bett'||spaet&&!o)&&!nichtUeben()?'':tz(h>=18&&h<21&&!o?'':'Abend','','Gut liegen','data-go="liegen"')}</div>`}
const profil=()=>`<button class="hilfe profil" data-go="mehr" aria-label="Profil und Einstellungen">${sym('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0')}</button>`;
function serie(){const c={};for(const r of rows){const o=c[day(r.t)]||(c[day(r.t)]={s:0,m:0});if(r.kind=='session')o.s++;if(r.kind=='move')o.m++}
 const ok=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);const o=c[d.toDateString()];return!!o&&(o.s>0||o.m>=ZIEL)},ZIEL=ziel(),T=[6,5,4,3,2,1,0],n=T.filter(ok).length;
 // Keine Serie, die bei einem Ruhetag auf null fällt: gezählt werden die bewegten Tage der letzten sieben, bei null steht keine Zahl da
 return`<div class="ser">${T.map(x=>`<i class="${ok(x)?'on':''}"></i>`).join('')}${n?`<span>An ${n==1?'einem':n} der letzten 7 Tage bewegt</span>`:''}</div>`}
// Kurzfassung für den Anfang (Issue 30). Sie sagt nichts, was PRIV nicht sagt, und PRIV steht aufklappbar darunter
const PRIV_KURZ=()=>['Sie liegen in einer Datenbank in der EU und als Kopie auf diesem Gerät.',`In der App siehst nur du sie. ${db.ich().betreiber?'Du betreibst die App und kannst die Daten aller Personen technisch einsehen.':'Wer die App betreibt, könnte sie technisch einsehen.'}`,'Eine KI schreibt Empfehlungen nur, wenn du sie im Rückblick einschaltest.','Löschen kannst du alles im Profil.'];
const PRIV=()=>`Deine Einträge liegen in einer Datenbank in der EU (Anbieter Cloudflare) und als Kopie auf diesem Gerät. In der App siehst nur du sie. ${db.ich().betreiber?'Du betreibst die App und kannst die Daten aller Personen technisch einsehen.':'Wer die App betreibt, könnte sie technisch einsehen. Trag nur ein, womit du dich wohlfühlst.'} Empfehlungen im Rückblick schreibt eine KI bei Cloudflare nur, wenn du sie dort einschaltest.${db.ich().symptide?' Einheiten und Schmerzangaben gehen auch in dein Symptide, Notizen nicht.':''} Erinnerungen laufen über den Push-Dienst deines Browsers, bei Chrome ist das Google, aber ohne Inhalt. Löschen kannst du alles im Profil. Aus den Sicherungen der Datenbank ist es nach spätestens 30 Tagen weg.`;
// Profil: kurze Übersicht, alles Weitere auf vier Unterseiten. Karte .grp, Zeile pzeile() mit Symbol, Stand und Pfeil, Schalter sch()
const PFEIL='M9 5l7 7-7 7',ik=d=>`<i class="ik">${sym(d)}</i>`;
const pzeile=(d,n,stand,attr,pfeil=true)=>`<button class="zl" ${attr}>${ik(d)}<span><b>${n}</b>${stand?`<small>${stand}</small>`:''}</span>${pfeil?sym(PFEIL):''}</button>`;
const sch=(d,an,n,s)=>`<div class="sw"><span>${n}${s?`<small>${s}</small>`:''}</span><button class="schalt" role="switch" ${d} aria-checked="${an}" aria-label="${n}"></button></div>`;
// Verbundene Wege des Kontos (S.wege, geladen beim Öffnen). Was es hier nicht gibt und auch nicht verbunden ist, steht nicht da
const wegListe=()=>{const w=S.wege?S.wege.wege:[],l=S.wege?['google','apple','email'].filter(n=>S.anb[n]||w.includes(n)):[];return l.length?`<div class="grp">${l.map(n=>pzeile(PSYM[n],Anmelden.NAMEN[n],w.includes(n)?'Verbunden, zum Trennen antippen':'Verbinden',`data-anbieter="${n}"`,!w.includes(n))).join('')}</div>`:''};
async function ladeWege(){try{const[w,a]=await Promise.all([db.wege(),Anmelden.anbieter()]);S.wege=w;S.anb=a||{}}catch(_){return}if(da&&cur=='konto'&&!$('app').querySelector('[data-sure]')){const y=scrollY;show();scrollTo(0,y)}}
// Version: /version.json schreibt der Deploy. Die erste Antwort ist der Stand dieser offenen App, eine spätere andere heißt: neu laden.
let vers='',versNeu='';
const versBox=()=>vers?`<p class="mute vers">Version ${E(vers)}</p>${versNeu?`<div class="phin" role="status"><p>Version ${E(versNeu)} ist da.</p><button class="w" data-neuladen>Neu laden</button></div>`:''}`:'';
const versHol=()=>fetch('/version.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{const n=Heute.versStand(vers,j&&j.version);if(n.vers==vers&&n.neu==versNeu)return;vers=n.vers;versNeu=n.neu;if(da&&cur=='mehr')show()}).catch(()=>{});
const unter=n=>`<button data-go="mehr">Zurück</button><h1 style="margin-top:16px">${n}</h1>`;
const PSYM={google:'M20 12h-8M20 12a8 8 0 1 1-2.4-5.7',apple:'M12 8c-1.500-1.200-3-1.200-4.300-.4C5.500 9 5.300 12.500 6.800 15.800 8 18.500 9.500 20 12 19c2.500 1 4 -.5 5.200-3.200-2-1-2.700-4.300-.2-6.300C15.700 7 13.500 6.800 12 8zM12 8c0-2 1-3.700 3-4.500',email:'M4 6.500h16v11H4zM4 7l8 6 8-6',ziel:'M13 3L5 14h6l-1 7 8-11h-6z',glocke:'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4',musik:'M9 18V6l11-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',tagebuch:'M7 3.5h11v17H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2zM5 18.500a2 2 0 0 1 2-2h11M9 8h5',hell:'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M18.4 5.6l-1.1 1.1M6.7 17.3l-1.1 1.1',konto:'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 18h2',schild:'M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6zM9 12l2.2 2.2L15.3 10',app:'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14',laden:'M12 16V5M7.5 9.5L12 5l4.5 4.5M5 20h14',finger:'M7 19c1-2 1.5-4 1.5-7a3.5 3.5 0 0 1 7 0c0 3-.3 5.5-1.300 8M12 12c0 4-.8 6.5-2 8.5M4.5 15c.4-1 .5-2 .5-3a7 7 0 0 1 14 0c0 2 0 3.5-.4 5',code:'M14.5 13a4.5 4.5 0 1 0-4.200-3L4 16.300V20h3.700v-2.5h2.5V15l1.5-1.5c.8.4 1.800.5 2.800-.5zM15.5 8.5h.01',raus:'M10 4H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 20h4M15 8l4 4-4 4M19 12H9'};
const undListe=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' und '+l.at(-1);
// Was die Zeile „Erinnerungen“ als Stand zeigt
const pushText=P=>push=='blockiert'?'Vom Handy gesperrt':push=='geht nicht'?'Geht in diesem Browser nicht':push!='an'?'Aus':P.runden?P.slots.length>3?P.slots.length+' Einheiten am Tag':undListe(P.slots.map(x=>uTxt(uMin(x))))+' Uhr':P.bewegen?'Jede Stunde kurz bewegen':'An';
// „Kurz bewegen“ ist zu Beginn aus: Ein Tipp auf „Erinnerungen“ soll nicht jede Stunde eine Mitteilung einschalten
// Sagt vor dem Einschalten, welche Mitteilungen kommen
const kommt=P=>{const l=[];if(P.runden&&P.slots.length)l.push(`Erinnerungen an deine Einheiten um ${undListe(P.slots.map(x=>uTxt(uMin(x))))} Uhr`);if(P.bewegen)l.push(`jede Stunde von ${+P.von||0} bis ${+P.bis||0} Uhr „Kurz bewegen“`);if(P.frage)l.push('eine Frage nach der Einheit');return l.length?`Das kommt: ${undListe(l)}. Alles lässt sich danach einzeln ausschalten.${P.bewegen?'':' „Kurz bewegen“ zu jeder Stunde kannst du dazuschalten.'}`:'Im Moment ist keine Erinnerung gewählt.'};
const PLAN={runden:true,slots:['7:30','13:00','20:30'],bewegen:false,von:9,bis:20,frage:true};let push='aus',inst=null,instZu=false;
// Zähler mit Minus und Plus. Eine neue Uhrzeit kommt in die größte Lücke zwischen 7:30 und 21 Uhr
const zahl=(k,n,v,min,max)=>`<div class="st"><span>${n}</span><button data-zahl="${k},-1" aria-label="${n} weniger" ${v>min?'':'disabled'}>−</button><b aria-live="polite">${v}</b><button data-zahl="${k},1" aria-label="${n} mehr" ${v<max?'':'disabled'}>+</button></div>`;
const RMAX=8,uMin=s=>{const[h,m]=s.split(':');return+h*60+ +m},uTxt=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
// Eigene Auswahl, weil der Uhrzeit-Dialog von Android bei großer Schrift den Knopf zum Festlegen abschneidet
function uhren(slots){const i=S.uhr,m=slots[i]&&uMin(slots[i]),g=(art,n,schritt,an,name)=>`<div class="uhrg" role="group" aria-label="${name}">${Array.from({length:n},(_,x)=>x*schritt).map(x=>`<button data-uhr="${art},${x}" aria-pressed="${x==an}">${art=='m'?String(x).padStart(2,'0'):x}</button>`).join('')}</div>`;
 return`<div class="uhrz">${slots.map((s,n)=>`<button data-slot="${n}" aria-expanded="${n===i}" aria-label="Einheit ${n+1}, ${uTxt(uMin(s))} Uhr ändern">${uTxt(uMin(s))}</button>`).join('')}</div>${m==null?'':`<div class="auf"><b>${uTxt(m)} Uhr</b><p class="mute"><small>Stunde</small></p>${g('h',24,1,Math.floor(m/60),'Stunde')}<p class="mute"><small>Minute</small></p>${g('m',12,5,m%60,'Minute')}<button data-uhrok>Fertig</button></div>`}`}
function mehrZeit(slots){const m=slots.map(uMin).sort((x,y)=>x-y),g=[450,...m.filter(x=>x>450&&x<1260),1260];let b=0;for(let i=1;i<g.length-1;i++)if(g[i+1]-g[i]>g[b+1]-g[b])b=i;return[...m,Math.round((g[b]+g[b+1])/30)*15].sort((x,y)=>x-y).map(uTxt)}

const alsApp=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone===true,einbauWeg=()=>Heute.einbauWeg(!!inst,navigator.userAgent,navigator.maxTouchPoints),IPHONE_WEG='Tippe im Browser auf Teilen, dann auf „Zum Home-Bildschirm“.';
// Als App installieren (Issue 41): im Profil immer eine Zeile, auf „Heute“ einmal eine Karte nach der ersten fertigen Einheit
const instBox=()=>{const weg=einbauWeg();return`<div id="inst">${da&&cur=='mehr'?alsApp()?'':`<div class="grp">${weg=='frage'?pzeile(PSYM.app,'Als App installieren','','data-inst',false):`<details><summary>${ik(PSYM.app)}<span>Als App installieren</span>${sym(PFEIL)}</summary><p>${weg=='iphone'?IPHONE_WEG:'Im Browser-Menü „Zum Startbildschirm hinzufügen“ oder „App installieren“ wählen.'}</p></details>`}</div>`:da&&cur=='heute'&&Heute.einbauZeigen(weg,alsApp(),instZu||zuLies().includes('einbau'),Heute.einbauErfolge(rows))?`<div class="grp einb" role="group" aria-label="Als App installieren"><p><b>Leg Unslip auf den Startbildschirm.</b> ${weg=='iphone'?IPHONE_WEG:'Dann ist es einen Tipp entfernt.'}</p><div class="einbk">${weg=='frage'?'<button class="go" data-inst>Installieren</button>':''}<button data-instweg>${weg=='frage'?'Jetzt nicht':'Verstanden'}</button></div></div>`:''}</div>`},zeigInst=()=>{const o=$('inst');if(o)o.outerHTML=instBox()};
// Leiste auf „Heute“: aktuelle Phase, dazu eine offene Frage oder die Info nach einem Rückfall
const phStriche=nr=>`<span class="phs">${Phase.IDS.map((k,n)=>`<i class="${n<nr?'on':''}"></i>`).join('')}</span>`;
function phBand(){const s=phase(),i=PI[s.p],g=meta.phase||{};if(!s.gewaehlt)return'';
 return(s.schub&&s.p!='beruhigen'?'<p class="mute">Gerade gilt „Beruhigen“, weil es stärker war.</p>':'')
 +(g.wie=='rueckfall'&&!g.gesehen?`<div class="auf frage"><b>Zurück auf „${i.n}“</b><p>${E(g.grund||'')} Das kommt bei Bandscheiben oft vor. Neue Taubheit oder Schwäche im Bein noch heute untersuchen lassen.</p><button data-go="akut">Warnzeichen ansehen</button><button data-phok>Verstanden</button></div>`:'')
 +(s.hoch&&s.hoch.fragen&&!nichtUeben()?`<div class="auf frage"><b>Bereit für „${PI[s.hoch.p].n}“?</b><p>Deine Einträge sehen gut aus.</p><button data-go="phase">Kurz prüfen</button></div>`:'')
 +(s.still?`<div class="auf frage"><b>Seit Wochen tut es noch weh</b><p>Wenn es nach ein paar Wochen nicht besser wird, lass deine Praxis draufschauen. Dein Verlauf hilft dabei.</p><button data-still>Verstanden</button></div>`:'')}
// Vor jedem höheren Schritt: Ist der Nerv in Ordnung? Weniger Schmerz allein reicht nicht
function phPruef(){const k=S.pw.p,al=Phase.stand(rows,null).tipp=='beruhigen';return`<button data-phx>Zurück</button><h1 style="margin-top:16px">${PI[k].n}: kurz prüfen</h1>
 ${S.pw.ja?`<p><b>Dann bleibt deine Phase erst mal, wie sie ist.</b> Neue oder zunehmende Taubheit oder Schwäche ist ein Warnzeichen, auch wenn der Schmerz nachlässt.</p>${notBox()}`:`${al?'<p class="phin warn"><b>In den letzten 3 Tagen war es stark oder zog weit ins Bein.</b> Dazu passt eher „Beruhigen“.</p>':''}
 <h2>Ist ein Bein oder Fuß neu oder stärker taub oder schwach?</h2><p class="mute">Zum Vergleich, mit einer Hand an der Wand: Geht der Stand auf den Zehen und auf den Fersen auf beiden Seiten gleich gut?</p><button class="w" data-nv="nein">${al?'Nein, trotzdem':'Nein, weiter'} zu „${PI[k].n}“</button><button class="w" data-nv="ja">Ja, oder ich bin unsicher</button>`}`}
// Sobald jemand etwas einträgt, steht auf „Heute“ nur noch die Frage
const fragt=()=>cur=='heute'&&(S.neu||!last()&&!!(S.q.lv||S.q.bm||S.q.ba||(S.q.st||[]).length));
// Auf diesen Seiten liegt der Hauptknopf fest unten und ersetzt die Leiste
const FUSS=['zeit','auswahl','einheit','uebung','gymex','bau','test','danach','spaeter','nacht','vorher'];
function fuss(){const g=[...$('app').querySelectorAll('.go')].pop(),an=!!g&&!g.hidden&&!g.closest('.card')&&(FUSS.includes(cur)||fragt());document.documentElement.classList.toggle('mitfuss',an);$('app').style.paddingBottom='';if(an){const d=document.createElement('div');d.className='fuss';$('app').append(d);d.append(g);const f=$('fehlt');
 // Mit dem Hinweis ist der Fuß höher und bricht bei großer Schrift um: Die Seite lässt so viel Platz, wie er wirklich braucht
 if(f){d.append(f);$('app').style.paddingBottom=d.offsetHeight+24+'px'}}}
const RECHT='<p class="recht"><a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a></p>';
const V={
phase(){const s=phase(),i=PI[s.p],h=s.hoch;if(S.pw)return phPruef();return`<button data-go="${S.phVon||'heute'}">Zurück</button><h1 style="margin-top:16px">${s.gewaehlt?'Deine Phase':'In welcher Phase bist du?'}</h1>
 ${s.gewaehlt?`<section class="card" style="padding:18px 18px 6px"><h2>${i.nr}. ${i.n} <small>(${i.en})</small></h2><p>Seit ${new Date(s.seit).toLocaleDateString('de-DE',{day:'numeric',month:'long'})}</p><p><b>Ziel:</b> ${i.ziel}</p><p><b>Das passt:</b> ${i.tun}</p></section>
 ${s.schub?'<p>In den letzten 24 Stunden war es stark oder zog weiter ins Bein. Gerade gilt deshalb „Beruhigen“. Kommt das an zwei von drei Tagen vor, stelle ich ganz zurück.</p>':''}
 ${h?`<h2>Nächster Schritt: ${PI[h.p].n}</h2>${h.ok?`<p>Deine Einträge passen. Stimmt auch das?</p><ul class="phl">${h.selbst.map(x=>`<li>${x}</li>`).join('')}</ul><button class="go" data-phja="${h.p}">Ja, weiter zu „${PI[h.p].n}“</button><button class="w" data-phnein>Noch nicht</button>`:`<p>Dafür fehlt noch:</p><ul class="phl">${h.offen.map(x=>`<li>${x}</li>`).join('')}</ul>`}`:''}`:`<p>Nimm, was am besten passt. Du kannst es jederzeit ändern.${s.tipp?` Nach deinen letzten Einträgen passt „${PI[s.tipp].n}“.`:''}</p>`}
 ${(l=>s.gewaehlt?klapp('Andere Phase wählen',l):l)(Phase.IDS.map(k=>{const j=PI[k],da=s.gewaehlt&&k==s.p;return`<div class="phk" style="border-color:var(--${k})"><b><em class="ptag" style="background:var(--${k})">${j.nr}</em> ${j.n} <small class="mute">(${j.en})</small></b><p>${WANN[k]}</p>${da?'<small class="mute">Hier bist du gerade</small>':`<button class="w" data-phw="${k}" style="margin-top:0">Das passt zu mir</button>`}</div>`}).join(''))}
 ${klapp('Woher kommt das?','<p>Die Phasen sind eine Orientierung, keine Diagnose. „Inflammation“ heißt hier nur: gereizt. Ob wirklich etwas entzündet ist, kann die App nicht messen. <button class="lnk" data-go="wissen">Mehr unter Wissen</button></p>')}`},
start:()=>S.st2?V.einwilligung():`<h1>Hallo ${E(db.ich().name)}</h1><p>Bevor du loslegst:</p><p>Die Übungen sind ein allgemeiner Vorschlag bei Rückenschmerzen, die ins Bein ziehen. Sie sind nicht auf dich abgestimmt. Hat dir deine Praxis oder Physio etwas anderes gesagt, gilt das.</p><h2>Hör auf, wenn</h2><p>der Schmerz weiter ins Bein zieht oder stärker wird.</p>${notBox()}<button class="go" data-weiter2>Verstanden</button>`,
mehr(){const P={...PLAN,...(meta.plan||{})},n=db.ich().name||'Profil',f=phase(),i=PI[f.p];
 return`<button data-go="${Heute.profilZurueck(S.pvon)}">Zurück</button><section class="pk"><div class="pkn"><span aria-hidden="true">${E([...n][0].toUpperCase())}</span><h1>${E(n)}</h1></div><button data-go="phase">${f.gewaehlt?`<span class="phs">${Phase.IDS.map((k,x)=>`<i class="${x<i.nr?'on':''}"></i>`).join('')}</span><b>Phase ${i.nr}: ${i.n}</b><small>Seit ${new Date(f.seit).toLocaleDateString('de-DE',{day:'numeric',month:'long'})}</small>`:'<b>In welcher Phase bist du?</b>'}${sym(PFEIL)}</button></section>
 <div class="grp"><div class="zl">${ik(PSYM.ziel)}<span><b>Kurz bewegen</b><small>Ziel pro Tag</small></span>${zahl('ziel','Pausen pro Tag',ziel(),1,12)}</div>${pzeile(PSYM.glocke,'Erinnerungen',pushText(P),'data-go="erinnern"')}${Musik.gibt()?pzeile(PSYM.musik,'Musik',Musik.verbunden()?Musik.liste()?Musik.schalter()?E(Musik.liste().name):'Aus':'Noch keine Playlist':'Nicht verbunden','data-go="musik"'):''}${db.ich().symptideKnopf?pzeile(PSYM.tagebuch,'Symptide',db.ich().symptide?'Verbunden':'Nicht verbunden','data-go="symptide"'):''}</div>
 <div class="grp"><div class="zl">${ik(PSYM.hell)}<span><b>Aussehen</b></span></div><div class="wahl" role="group" aria-label="Aussehen">${Object.entries(Hell.ARTEN).map(([k,n])=>`<button data-hell="${k}" aria-pressed="${Hell.art()==k}">${n}</button>`).join('')}</div></div>
 <div class="grp">${pzeile(PSYM.konto,'Anmeldung und Geräte','','data-go="konto"')}${pzeile(PSYM.schild,'Daten und Datenschutz','','data-go="privat"')}</div>
 ${instBox()}${versBox()}<p class="mute stand" role="status">${standText(db.offen())}</p><button class="ruhig" data-raus>Abmelden</button>`},
erinnern(){const P={...PLAN,...(meta.plan||{})},sw=(k,n,s)=>sch(`data-plan="${k}"`,!!P[k],n,s);
 return unter('Erinnerungen')+(push=='blockiert'?'<p class="phin">Mitteilungen sind für diese App gesperrt. Erlaube sie in den Einstellungen deines Handys und öffne die App neu.</p>':push=='geht nicht'?'<p class="phin">Dieser Browser kann keine Mitteilungen. Installiere die App auf deinem Handy.</p>':`<div class="grp">${sch('data-push',push=='an','Auf diesem Gerät')}</div>${push=='an'?'':`<p class="phin">${kommt(P)}</p>`}${push=='an'?`<div class="grp">${sw('runden','Übungseinheiten','')}${P.runden?`${zahl('runden','Einheiten pro Tag',P.slots.length,1,RMAX)}${uhren(P.slots)}`:''}</div><div class="grp">${sw('bewegen','Kurz bewegen',`Jede Stunde von ${+P.von||0} bis ${+P.bis||0} Uhr`)}${sw('frage','Frage nach der Einheit','')}</div>`:''}`)},
// S.ml = geladene Playlists, solange die Auswahl offen ist
musik(){const l=Musik.liste();return unter('Musik')+(!Musik.gibt()?'<p>Musik gibt es hier gerade nicht.</p>':!Musik.verbunden()?'<p>Spielt deine Playlist, solange du übst.</p><button class="go" data-mverb>Mit Spotify verbinden</button><p class="mute" style="margin-top:12px"><small>Braucht Spotify Premium. Spotify erfährt nur, wann Musik startet und pausiert, nichts über deinen Rücken.</small></p>':
 `<div class="grp">${l?sch('data-man',Musik.schalter(),'Spotify bei Übungseinheiten','Nicht bei der Abendeinheit, im Büro, unterwegs oder im Bett'):''}<button class="zl" data-mliste aria-expanded="${!!S.ml}">${ik(PSYM.musik)}<span><b>${l?E(l.name):'Playlist auswählen'}</b>${l?'<small>Playlist ändern</small>':''}</span>${sym(PFEIL)}</button>${S.ml?S.ml.length?`<div class="mli">${S.ml.map((p,i)=>`<button data-mw="${i}" aria-pressed="${(l||{}).uri==p.uri}">${E(p.name)}</button>`).join('')}</div>`:'<p>Du hast in Spotify noch keine Playlist.</p>':''}</div><button class="ruhig" data-mtrenn>Verbindung trennen</button>`)},
// Verbinden mit dem Tagebuch Symptide (src/verbindung.js). symptide ohne symptideSeit ist die Verbindung von früher
symptide(){const{symptide:an,symptideSeit:seit,symptideKnopf:geht}=db.ich(),was='<h2>Das geht an Symptide</h2><ul class="phl"><li>Schmerz und Nächte: wie stark, wie weit ins Bein, ob es kribbelt, taub oder schwach ist</li><li>Einheiten: Name, Dauer und wie es danach war</li></ul><p>Notizen bleiben hier. Lesen kann Unslip in Symptide nichts.</p>';
 return unter('Symptide')+(!geht?'<p>Das Verbinden mit Symptide gibt es hier gerade nicht.</p>':seit?`<p>Verbunden seit ${new Date(seit).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}.</p>${was}<p class="mute">Trennst du die Verbindung, bleibt in Symptide, was schon dort steht.</p><button class="w" data-sytrenn>Verbindung trennen</button>`:
 `${an?'<p class="phin">Deine Einträge gehen schon über die bisherige Verbindung an Symptide. Verbinde dich einmal neu, dann kannst du sie hier selbst trennen.</p>':'<p>Symptide ist ein Tagebuch für Beschwerden. Nach dem Verbinden trägt Unslip Schmerz und Einheiten dort von selbst ein.</p>'}${was}${an?'':'<p class="mute">Ältere Einträge gehen nur mit, wenn du sie änderst.</p>'}<button class="go" data-syverb>Mit Symptide verbinden</button><p class="mute" style="margin-top:12px"><small>Du brauchst ein Konto bei Symptide und stimmst dort zu. Trennen geht jederzeit, hier oder dort.</small></p>`)},
konto(){const w=S.wege,name=db.ich().name;return unter('Anmeldung und Geräte')+`${name?`<p class="mute">Angemeldet als ${E(name)}</p>`:''}${wegListe()}<div class="grp">${pzeile(PSYM.finger,'Passkey einrichten','','data-pass',false)}${pzeile(PSYM.code,w&&!w.code?'Zugangscode erstellen':'Neuen Zugangscode erstellen','','data-code-neu',false)}${w&&w.code&&w.wege.length>1?pzeile(PSYM.code,'Zugangscode abschalten','Du hast genug andere Wege','data-codeaus',false):''}${pzeile(PSYM.raus,'Alle anderen Geräte abmelden','','data-andere',false)}</div>${S.code?`<div class="auf" id="neucode"><b>Dein neuer Code</b><p class="cod">${S.code.match(/.{5}/g).join('-')}</p><p>Der alte gilt nicht mehr. Speichere ihn jetzt, zum Beispiel im Passwort-Manager. Er wird nur dieses eine Mal gezeigt.</p></div>`:''}<h2>Handy verloren?</h2><ol class="phl">${w&&!w.code?'':'<li>Neuen Zugangscode erstellen</li>'}<li>Alle anderen Geräte abmelden</li><li>Passkey neu einrichten</li></ol>`},
mail:()=>`<button data-go="konto">Zurück</button><h1 style="margin-top:16px">E-Mail verbinden</h1><p>Danach kannst du dich mit einem Code anmelden, den wir dir schicken. Verschickt wird er über Scaleway in Paris. Gespeichert wird von der Adresse nur ein Prüfwert.</p><form class="anm" id="mailform"></form>`,
// Zweiter Schritt am Anfang, und für alle, deren Ja fehlt oder zu einer älteren Fassung gehört (ADR-0013). Lesen und Löschen gehen auch ohne
einwilligung(){const schon=[...(meta.ki||{}).tipps?['Empfehlungen einer KI']:[],...db.ich().symptide?['Verbindung mit Symptide']:[]];
 return`<h1 tabindex="-1">Deine Einträge</h1><p>Was du über deinen Rücken einträgst, sind Gesundheitsdaten. Dafür braucht Unslip dein Ja.</p><ul class="phl">${PRIV_KURZ().map(x=>`<li>${x}</li>`).join('')}</ul><details><summary>Alles genau</summary><p>${PRIV()}</p><p><a href="/datenschutz/">Zur Datenschutzerklärung</a></p></details>
 <form id="ja" class="ja"><label><input type="checkbox" required><span>Ich willige ein, dass Unslip meine Gesundheitsdaten speichert und auswertet, um mir Übungen vorzuschlagen und meinen Verlauf zu zeigen.${schon.length?` Mein Ja gilt auch für das, was ich schon eingeschaltet habe: ${schon.join(' und ')}.`:''}</span></label><label><input type="checkbox" required><span>Ich bin mindestens 16 Jahre alt.</span></label></form>
 <p class="mute">Du kannst das jederzeit widerrufen: Lösch dafür im Profil deine Daten oder dein Konto.</p><button class="go" data-los>Einverstanden</button>
 <details><summary>Nicht einverstanden?</summary><p>Dann speichert Unslip nichts Neues von dir. Was schon da ist, kannst du mitnehmen oder löschen.</p><button class="w" data-sichern>Sicherung herunterladen</button><button class="w rot" data-kontoweg>Konto löschen</button><button class="ruhig" data-raus>Abmelden</button></details>${RECHT}`},
privat:()=>unter('Daten und Datenschutz')+`<div class="grp">${pzeile(PSYM.app,'Sicherung herunterladen','','data-sichern',false)}${pzeile(PSYM.laden,'Sicherung laden','','data-laden',false)}</div><input type="file" id="datei" accept=".json,application/json" hidden><h2>Datenschutz</h2><p>${PRIV()}</p><h2>Alles löschen</h2><p>Löscht alle deine Einträge und Einstellungen und widerruft deine Einwilligung. Dein Konto bleibt. Das geht nicht zurück.</p><button class="w rot" data-alles>Alle meine Daten löschen</button><h2>Konto löschen</h2><p>Löscht zusätzlich dein Konto mit Namen und allen Anmeldewegen. Mit ihnen kommst du dann nicht mehr hinein. Das geht nicht zurück.</p><button class="w rot" data-kontoweg>Konto löschen</button>${RECHT}`,
heute(){if(!S.neu&&S.alt){S.alt=null;S.q={}}const p=due(),l=last();let h=fragt()?'':(offene()?`<div class="auf frage"><b>${offene().stop?'Du hast eine Übung abgebrochen.':'Deine letzte Einheit ist gespeichert.'} Wie fühlt es sich an?</b><button data-offen>Antworten</button></div>`:rBox())+(p?`<div class="auf frage"><b>${istTest(p)?'Dein Bewegungstest':'Deine Einheit'} ist ${Math.round((now()-Date.parse(p.after.t))/6e4)} Min. her. Wie ist es jetzt?</b><button data-go="spaeter">Antworten</button></div>`:'');
 if(l&&!S.neu){const o=ortJetzt(),ok=o&&ortKarte(),[k,w]=vor(l),z=reach(l),b=!o&&k!='pause'&&!nichtUeben()?dUm(dHeute(k)):null,g=b?b.ids.filter(x=>gutJetzt().includes(x)&&!R[k].x.includes(x)):[],
  // „Wie um 08:13 …“: derselbe Eintrag nochmal, nach einem Tipp. Nur, wenn nichts dagegen spricht (heute.js)
  wie=!!b&&Heute.wieEben({alter:now()-T(l),lv:lvl(l),weit:l.erbt?null:z,stellen:Koerper.lies(l),ids:b.ids,sanfte:SANFT});h+=`<h1 data-dt="t">${nerv().art=='neu'?'Kurz nachgefragt':nichtUeben()?'Jetzt nicht üben':ok?ok[0]:k=='pause'?'Jetzt ist Pause':k=='abend'?'Vor dem Schlafengehen':b.gemischt?'Gemischt passt jetzt':R[k].n+' passt jetzt'}</h1><!--nerv-->${nichtUeben()?'':`${pauseHin(o?Ort.ORTE[o].x:R[k]?R[k].x:[])}${ok?ok[1]+(o=='sitzen'?AUF:o=='bett'?liegenKnopf:''):`<section class="card">${k=='pause'?img('gehen'):`<div data-dt="v" class="dv">${schau(b.ids)}</div>`}<div><p>${w}</p>${k=='pause'?'':`<button class="go" data-dt="s" data-play="${k}" data-dauer${wie?` data-wie="${E(Heute.marke(l,lvl(l),RE[z??0]))}"`:''}>${wie?`Wie um ${hm(l.t)}: ${jetztText(l,z)}. `:''}Starten, ${mn(b.sek)}</button>${wie?`<button class="w" data-play="${k}" data-dauer>Es ist jetzt anders</button>`:''}`}</div></section>${spaetAbend()?liegenKnopf:''}`}${b&&!nichtUeben()?`<details class="ezl" data-kl="ezl"><summary><span data-dt="z"><b>${zahlU(b.ids.length)}</b> <small>${mn(b.sek)}</small></span><u>Anpassen</u></summary>${dRegler()}${dHin(b)}<div data-dt="u">${b.ids.map(x=>umZeile(x)).join('')}</div><div data-dt="g">${g.length?`<p class="mute"><small>Dazu, weil es dir guttut: ${g.map(x=>X[x].n).join(' und ')}</small></p>`:''}</div><button class="w" data-dt="s2" data-play="${k}" data-dauer>Starten, ${mn(b.sek)}</button><button class="w" data-go="uebungen">Andere Einheit</button></details>`:''}${lvl(l)=='stark'?'<button class="w" data-go="akut" style="margin:0 0 6px">Was jetzt noch hilft</button>':''}${o||k=='pause'?`<button class="w" data-go="uebungen" style="margin-top:0">${o?'Einzelne Übungen für hier':'Andere Einheit'}</button>`:''}`}${Heute.SPALTE}${jetztBox(l,z)}${nichtUeben()?'':bewegBox()}${nichtUeben()||o?'':steigBox()}`}
 else{const f=S.q;h+=`<h1 id="kf">${S.alt?`Eintrag von ${hm(S.alt.t)} Uhr ändern`:'Wie ist es jetzt?'}</h1>${fragt()||S.alt?wieStark(f,'q',weitFrage(f,'kweit')):lv(f.lv,'q')}<button class="go" data-ksave ${f.lv&&(f.lv=='keine'||fWeit(f))?'':'disabled'} ${fragt()?'':'hidden'}>Speichern</button>${fragt()||S.alt||nichtUeben()?'':'<p class="mute">Danach schlage ich dir die passende Einheit vor.</p><section class="jetzt"><p><span>Lieber selbst eine Einheit wählen</span><button class="lnk" data-go="uebungen">Einheiten</button></p></section>'}`}
 if(fragt())return`<button data-nab>Zurück</button><div style="height:16px"></div>`+(nichtUeben()?nervBox():'')+h;
 return instBox()+kopfZeile()+phBand()+(l&&!S.neu?h.replace('<!--nerv-->',nervBox()):(nichtUeben()?nervBox():'')+h+(nichtUeben()?'':bewegBox()))+(nichtUeben()?bewegBox():'')+deinTag()+'<button class="ruhig" data-go="akut">Gerade schlimm?</button>'},
uebungen(){if(ortJetzt())return ortListe();const b=dFrei({p:phase().p}),li=x=>`<button class="li" data-ex="${x}">${img(x)}<span>${X[x].n}<small>${planA(x)}</small></span></button>`;
 // Drei Wege statt einer langen Liste: Oben steht die Einheit, die zur Dauer passt. Alles andere liegt eine Seite tiefer
 return`<div class="oben"><h1>Einheiten</h1><span class="okn"><button class="hilfe profil" data-bau="" aria-label="Eigene Einheit erstellen">${sym('M12 5v14M5 12h14')}</button>${profil()}</span></div>${dRegler()}${dHin(b)}<div data-dt="v">${tagHin(b.ids)||zuFrueh(b.n)}${klapp(zahlU(b.ids.length)+' ansehen',b.ids.map(li).join(''))}</div>${nichtUeben()||!b.ids.length?'':`<button class="go" data-dt="s" data-zlos="hier" style="margin-top:10px">Starten, ${mn(b.sek)}</button>`}${eigene().length?`<h2>Deine Einheiten</h2>${eigene().map(eLi).join('')}`:''}
 <h2>Mehr</h2><div class="grp phn">${wegZ('data-go="alle"','Alle Einheiten')}${wegZ('data-go="gym"','Gym')}${db.ich().betreiber?wegZ('data-r="katalog"','Mein Katalog'):''}${wegZ('data-go="erkunden"','Testen, welche Richtung guttut')}</div>`},
alle(){return`<button data-go="uebungen">Zurück</button><h1 style="margin-top:16px">Alle Einheiten</h1><button class="li" data-zeit>${img('gehen')}<span>Nach Zeit<small>Phase und Dauer wählen</small></span></button>${phListe()}
 <h2>Außerdem</h2><div class="grp phn">${wegZ('data-r="gut"',R.gut.n)}</div>`},
zeit(){const z=S.zt||(S.zt={p:phase().p}),b=dUm(dFrei());
 return`<button data-go="${z.r?'auswahl':'alle'}">Zurück</button><h1 style="margin-top:16px">${z.r?R[z.r].n:'Nach Zeit'}</h1>${z.r?'':`<div class="seg zp" role="group" aria-label="Phase">${Phase.IDS.map(k=>`<button data-zp="${k}" aria-pressed="${k==z.p}">${PI[k].n}</button>`).join('')}</div>`}${dRegler()}${dHin(b)}<div data-dt="v">${tagHin(b.ids)||zuFrueh(b.n)}<h2>${zahlU(b.ids.length)}</h2>${b.ids.map(x=>umZeile(x)).join('')}</div>${nichtUeben()?nervBox():b.ids.length?`<button class="go" data-dt="s" data-zlos>Starten, ${mn(b.sek)}</button>`:''}`},
auswahl(){const r=S.r,e=R[r];if(!e||Eigen.ist(r))return V.uebungen();const ganz=rU(r),u=umIds(ganz),neu=!!umJetzt(),start=r!='katalog'&&e.x.length,probe=r=='gut'?['child','puppy'].filter(x=>!e.x.includes(x)&&!u.includes(x)):[];
 return`<button data-go="${S.av||'uebungen'}">Zurück</button><h1 style="margin-top:16px">${e.n}</h1><p class="mute">${e.d}${start?', etwa '+mn(rdi(u)):'.'}</p>${r=='katalog'?'':(r=='abend'&&nurSanft()?'<p class="phin">Mein Vorschlag ist gerade ganz sanft, weil es stark ist oder eine Einheit nicht gutgetan hat. Hör auf, wenn es wehtut.</p>':tagHin(neu?u:e.x)||zuFrueh(Phase.RUNDE[r]))+(r=='gut'?beugHin(neu?u:e.x):'')+pauseHin(u)}${[...u,...probe].map(x=>{const m=(gutIds().includes(x)||Phase.passt(phase().heute,Phase.UEBUNG[x])?'':ptag(Phase.UEBUNG[x]))+(pausen()[x]?'<em class="ptag" style="background:#7a4a00">Tat zuletzt nicht gut</em>':'');return start&&u.includes(x)?umZeile(x,m):`${x==probe[0]?`<h2>Zum Ausprobieren</h2>`:''}<button class="li" data-ex="${x}">${img(x)}<span>${X[x].n}<small>${planA(x)}</small>${m}</span></button>`}).join('')}${start?`<button class="go" data-play="${r}" style="margin-top:10px">Starten, ${mn(rdi(u))}</button>${!neu&&rX(r).length&&rX(r).length<u.length?`<button class="w" data-play="${r}" data-nur>Ohne die markierten starten</button>`:''}${ganz.length<e.x.length?`<button class="w" data-play="${r}" data-ganz>Ganze Einheit starten, etwa ${mn(rdi(e.x))}</button>`:''}`:''}${start&&!['ruhig','abend','gut','spazieren'].includes(r)&&!Ort.ORTE[r]&&!e.x.some(x=>X[x].art=='plyometrie')?`<button class="w" data-zeit="${r}">Dauer wählen</button>`:''}${e.x.length?`<button class="w" data-bau="${r}">Anpassen</button>`:''}`},
einheit(){const r=S.e,e=R[r];if(!e||!Eigen.ist(r))return V.uebungen();const ex=umIds(e.x),ids=ePruef(ex).gehen,war=kind('session').find(x=>x.r==r&&now()-T(x)<ABSTAND);
 return`<button data-go="uebungen">Zurück</button><h1 style="margin-top:16px">${E(e.n)}</h1><p class="mute">${zahlU(ex.length)}, etwa ${mn(rdi(ex))}</p>${war?`<p class="phin">Hast du um ${hm(war.t)} Uhr gemacht. Ich würde bis ${hm(T(war)+ABSTAND)} Uhr warten.</p>`:''}${passtHin(ex)}
 ${ex.map(x=>umZeile(x)).join('')}
 ${nichtUeben()?'':`<button class="go" data-eplay style="margin-top:10px">Starten, ${mn(rdi(ex))}</button>${ids.length&&ids.length<ex.length?`<button class="w" data-eplay="nur">Nur das Passende starten, ${zahlU(ids.length)}</button>`:''}`}<button class="w" data-bau="${E(r)}">Einheit ändern</button>`},
bau(){const b=S.bau;if(!b)return V.uebungen();const kn=(d,l,s,aus)=>`<button class="muell" ${d} aria-label="${l}" ${aus?'disabled':''}>${sym(s)}</button>`;
 return`<button data-bzu>Zurück</button><h1 style="margin-top:16px">${b.id?'Einheit ändern':'Neue Einheit'}</h1><input id="bn" maxlength="${Eigen.LANG}" value="${E(b.n)}" aria-label="Name" placeholder="Name, zum Beispiel Morgens" autocomplete="off">
 <h2>Übungen</h2>${b.x.length?`<ul class="log bau">${b.x.map((x,i)=>`<li><div>${X[x].n}</div>${kn(`data-bh="${i},-1"`,X[x].n+' nach oben','M6 15l6-6 6 6',!i)}${kn(`data-bh="${i},1"`,X[x].n+' nach unten','M6 9l6 6 6-6',i==b.x.length-1)}${kn(`data-bw="${i}"`,X[x].n+' entfernen','M6 6l12 12M18 6L6 18')}</li>`).join('')}</ul>`:'<p class="mute">Such dir unten Übungen aus.</p>'}
 <h2>Hinzufügen</h2>${Eigen.gruppen({R,orte:Ort.ORTE,gym:Object.keys(Gym.UEBUNGEN),gut:gutIds(),katalog:!!db.ich().betreiber}).map(([n,l])=>klapp(n,l.map(x=>`<button class="li" data-bx="${x}" aria-pressed="${b.x.includes(x)}">${img(x)}<span>${X[x].n}<small>${planA(x)}</small>${Phase.passt(phase().heute,Phase.UEBUNG[x])||gutIds().includes(x)?'':ptag(Phase.UEBUNG[x])}</span>${sym(b.x.includes(x)?'M5 12l5 5 9-10':'M12 5v14M5 12h14')}</button>`).join(''))).join('')}
 <button class="go" data-bsave ${b.x.length?'':'disabled'}>Speichern</button>${b.id?'<button class="w" data-bdel>Einheit löschen</button>':''}`},
erkunden(){const s=testLage(),neu=Erkunden.tests(rows)[0],e=neu&&today(neu)?ERG[Erkunden.ergebnis(Erkunden.mitSpaeter(neu,rows))]:null;
 return`<button data-go="uebungen">Zurück</button><h1 style="margin-top:16px">Welche Richtung tut gut?</h1>${e?`<div class="auf"><b>${Erkunden.RI[neu.test.ri].n}: ${e[0]}</b><p>${e[1]}</p></div>`:''}
 <p>Gut ist, wenn der Schmerz weniger wird oder aus dem Bein Richtung Rücken wandert.</p>${s.hin?`<p class="phin">${s.hin}</p>`:''}
 ${s.liste.map(x=>{const[u,f]=URT[x.urteil],i=`${img(x.id)}<span>${x.n}<small><i class="pkt" style="background:var(--${f})"></i>${u}${x.erg.length>1?` (${x.erg.length} Tests)`:''}</small>${x.kurz?`<small>${x.kurz}</small>`:''}</span>`;return`<button class="li" data-test="${x.ri}">${i}</button>`}).join('')}
 ${klapp('So funktioniert der Test','<p>Du bewegst dich langsam in eine Richtung und sagst davor, danach und nach 10 Minuten, wie es ist.</p><p>Hier stehen die Ergebnisse der letzten 4 Wochen. Schmerzmittel und langes Sitzen können sie verfälschen. Zeig sie am besten deiner Physio. <button class="lnk" data-go="wissen">Mehr unter Wissen</button></p>')}`},
test(){if(!S.te)return V.erkunden();const x=Erkunden.RI[S.te.ri],e=X[x.id],v=testVon(),s=testLage(),st=v&&Erkunden.zuStark(v),hin=st?'Wenn es stark ist oder bis Wade oder Fuß zieht, passt eine sanfte Einheit besser.':s.liste.find(y=>y.ri==S.te.ri).hin||s.hin;
 return`<button data-go="erkunden">Zurück</button><div class="live" id="live"></div><h1>${x.n}</h1><p>${e.how}</p><p class="mute">${e.mal} Mal, zusammen etwa ${mn(dur(x.id))}</p><p class="phin warn">Zieht es weiter ins Bein oder wird es stärker, sofort aufhören.</p>${notKurz()}
 <h2>Wie ist es gerade?</h2>${v&&v.alt?`<p>${zst(v)} <button class="lnk" data-tneu>Ändern</button></p>`:wieStark(S.te,'tl',weitFrage(S.te,'tr'))}${hin?`<p class="phin">${hin}</p>`:''}<button class="go" data-tstart ${v?'':'disabled'}>Test starten</button>${st?`<button class="w" ${v.alt?'data-go="heute"':'data-tsave'}>Lieber zur passenden Einheit</button>`:''}`},
uebung(){const e=X[S.ex];if(e.gym)return V.gymex();const row=(k,n,s,u)=>`<div class="st"><span>${n}</span><button data-st="${k},-${s}" aria-label="${n} weniger">−</button><b>${u==' Min.'?e[k]/60:e[k]}${u}</b><button data-st="${k},${s}" aria-label="${n} mehr">+</button></div>`;
 return`<button data-go="${zur('uebungen')}">Zurück</button><div class="live" id="live"></div><h1>${e.n}</h1>${artZ(S.ex)}<p>${e.how}</p><ul class="tips">${tipps(S.ex).map(t=>`<li>${t}</li>`).join('')}</ul>${pauseHin([S.ex],1)||tagHin([S.ex])||(gutIds().includes(S.ex)?'':zuFrueh(Phase.UEBUNG[S.ex]))||beugHin([S.ex])}${e.raus?row('zeit','Dauer',300,' Min.'):e.zeit?row('zeit','Dauer',15,' s'):row('halt',e.rk?'Eine Richtung':'Halten',e.halt>=10?5:1,' s')+row('ab',e.rk?'Andere Richtung':e.we?'Andere Seite':'Pause',e.ab>=10?5:1,' s')+row('mal',e.s?'Mal pro Seite':'Wie oft',1,'×')}${stufeText(S.ex)}<div class="sw"><span>Tut mir gut<small>${KRAFT.includes(S.ex)?'Steht dann unter „Tut gut“':'Kommt dann öfter in deine Einheiten'}</small></span><button class="schalt" role="switch" data-gut="${S.ex}" aria-checked="${gutIds().includes(S.ex)}" aria-label="Tut mir gut"></button></div><button class="go" data-one="${S.ex}">Starten, ${mn(dur(S.ex))}</button>${eEin(S.ex)}${e.note?klapp('Woher kommt das?',`<p>${e.note}.</p>`):''}`},
koerper(){const kopf=`<button data-go="verlauf">Zurück</button><h1 style="margin-top:16px">Schmerz am Körper</h1>${mitStellen().length?`<div class="seg eng">${[['7','7 Tage'],['30','30 Tage'],['','Einzeln']].map(([k,n])=>`<button data-zr="${k}" aria-pressed="${(S.km||'')==k}">${n}</button>`).join('')}</div>`:''}`;if(S.km&&mitStellen().length)return kopf+gesamtAnsicht();const L=mitStellen(),i=Math.max(0,L.findIndex(r=>r.id==S.kk)),r=L[i];return`${kopf}${!r?'<p>Noch nichts markiert. Auf „Heute“ kannst du deinen Schmerz am Körper zeigen.</p>':`<div class="kopf"><button data-kk="${L[i+1]?E(L[i+1].id):''}" aria-label="Älterer Eintrag" ${L[i+1]?'':'disabled'}>‹</button><h2 aria-live="polite">${new Date(r.t).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'long'})}, ${hm(r.t)}${r.art?`<br><small class="mute">${r.art}</small>`:''}</h2><button data-kk="${i?E(L[i-1].id):''}" aria-label="Neuerer Eintrag" ${i?'':'disabled'}>›</button></div>${koerperBox('')}<ul class="log">${Koerper.lies(r).map(s=>`<li>${pkt(s)}<div>${Koerper.mitArt(s)}${s.a?'':`<br><span class="mute">${LV[s.lv]}</span>`}</div></li>`).join('')}</ul><p style="margin-top:12px">${reach(r)!=null?RN[RE[reach(r)]]+'.':''} ${r.note?E(r.note):''}</p>`}`},
liegen:()=>`<button data-go="heute">Zurück</button><h1 style="margin-top:16px">Gut liegen</h1><p>Die eine richtige Lage gibt es nicht. Bleib bei der, in der es am wenigsten wehtut und nicht weiter ins Bein zieht.</p>${LAGE.map(([id,n,t])=>`<section class="lage">${img(id)}<div><h2>${n}</h2><p>${t}</p></div></section>`).join('')}<h2>Wenn keine Lage hilft</h2><ol class="phl"><li>Nicht lange durchprobieren. Steh auf und geh ein paar Minuten langsam, wenn es angenehm ist.</li><li>Leg dich danach eine Weile mit hochgelegten Beinen hin oder in die Lage, die noch am besten ging.</li><li>Weckt dich der Schmerz mehrere Nächte, sprich mit deiner Praxis. Dort oder in der Apotheke kannst du auch fragen, was du nachts gegen Schmerzen nehmen darfst.</li></ol><h2>Umdrehen</h2><ol class="phl"><li>Beide Knie anwinkeln.</li><li>Bauch leicht anspannen und weiteratmen.</li><li>Schultern, Becken und Knie zusammen drehen, nicht nacheinander.</li></ol><h2>Aufstehen</h2><ol class="phl"><li>An die Bettkante rücken und auf die Seite drehen, das Gesicht zur Kante.</li><li>Mit den Armen hochdrücken und dabei die Beine aus dem Bett sinken lassen. Der Rücken bleibt gerade.</li><li>Kurz sitzen, dann aufstehen und ein paar Schritte gehen.</li></ol><p>Hinlegen geht genauso, nur rückwärts.</p>${notKurz()}${ortJetzt()=='bett'?'':'<button class="w" data-ort="bett" data-heim>Übungen fürs Bett zeigen</button>'}<button class="w" data-go="wissen">Woher kommt das?</button>`,
nacht:()=>`<button data-go="heute">Zurück</button><h1 style="margin-top:16px">Wie war die Nacht?</h1><h2>Wie hast du gelegen?</h2>${chips(NP,S.na.pos,'np')}<h2>Schmerz in der Nacht</h2>${wieStark(S.na,'nl')}${notiz('na','Zum Beispiel: um 4 Uhr aufgewacht')}<button class="go" data-nsave ${S.na.lv?'':'disabled'}>Speichern</button>${liegenKnopf}`,
akut:()=>`<h1>Gerade schlimm</h1><p><b>Ist eines davon neu? Dann keine Übung.</b></p>${notBox()}<h2>Nichts davon? Das kann jetzt helfen</h2><ul class="phl"><li>${ortJetzt()=='sitzen'?'Aufstehen, sobald es irgendwie geht, und ein paar Schritte gehen':'Ein paar Minuten langsam gehen'}</li><li>${ortJetzt()&&ortJetzt()!='bett'?'Oft die Haltung wechseln. Wo du dich hinlegen kannst: ':'Gehen klappt kaum? Kurz ausruhen: '}Rückenlage, Unterschenkel auf Stuhl oder Bett, Hüfte und Knie etwa im rechten Winkel</li><li>Danach wieder in Bewegung bleiben statt lange liegen</li></ul><button class="go" ${ortJetzt()?'data-oplay="ruhig"':'data-play="ruhig"'} style="margin-top:14px">Ruhige Einheit starten</button><p class="mute" style="margin-top:10px">Hör auf, wenn es wehtut oder weiter ins Bein zieht. Fragen zu Schmerzmitteln beantwortet deine Apotheke oder Praxis.</p>${notBald()}`,
wissen:()=>`<div class="oben"><h1>Gut zu wissen</h1>${profil()}</div><button class="w" data-go="akut" style="margin:4px 0 14px">Gerade schlimm? Das hilft jetzt</button>${WI.map(w=>`<details><summary>${w[0]}</summary>${w[1]=='!'?notBox()+notBald():`<p>${w[1]}</p>`}<p class="qu">${w[2].map(q=>`<a href="${q[1]}">${q[0]}</a>`).join(', ')}</p></details>`).join('')}<p class="mute" style="margin-top:16px"><small>Allgemeine Infos, kein Ersatz für Arzt oder Physio. Auswahl und Wiederholungen der Übungen sind ein allgemeiner Vorschlag. Zeig sie am besten deiner Physio.</small></p>`,
danach:()=>!S.run?V.heute():'<button data-go="heute" style="margin-bottom:16px">Später antworten</button>'+(S.run.r=='test'?testFrage('fb',S.fb.stop?'Test abgebrochen':'Test geschafft','Wie fühlt es sich jetzt an?'):`<h1>${S.fb.stop?'Übung abgebrochen':'Einheit geschafft'}</h1>${S.fb.stop?'<p>Der Abbruch ist gespeichert. Ich schlage die Übung 7 Tage lang nicht vor.</p>':''}<p>Wie fühlt es sich jetzt an?</p>${S.fb.st?wieStark(S.fb,'fl'):lv(S.fb.lv,'fl')}${S.fb.lv=='keine'?'':`${seitWahl(S.fb.dir,'fd')}`}${lauf()?`<h2>Wie anstrengend war es?</h2>${chips(LAST,S.fb.last,'fa')}`:''}${S.fb.st||S.fb.lv=='keine'?'':'<button class="zeig" data-kz>Stelle zeigen</button>'}${notiz('fb',STEIF)}<button class="go" data-fsave ${fertig(S.fb,lauf())?'':'disabled'} aria-describedby="fehlt">Speichern</button>${fehltText(S.fb,lauf())}`),
vorher(){const v=S.vst,f=S.vs;if(!v)return V.heute();const ok=f.lv&&(f.lv=='keine'||fWeit(f)),sanft=ok&&Heute.sanft(f.lv,RE.indexOf(fWeit(f)),v.ids,SANFT);
 return`<div class="oben"><button data-vor="zu">Zurück</button><button data-vor="skip">Überspringen</button></div><h1 id="kf">Wie ist es gerade?</h1>${wieStark(f,'vl',weitFrage(f,'kweit'))}${sanft?'<p class="phin">Gerade passt eher etwas Sanftes.</p>':''}<button class="go" data-vor="start" ${ok?'':'disabled'}>Speichern und starten</button>${sanft?'<button class="w" data-vor="heute">Lieber zur passenden Einheit</button>':''}`},
spaeter:()=>'<button data-go="heute" style="margin-bottom:16px">Zurück</button>'+(istTest(pend())?testFrage('sp','Wie ist es jetzt?',`Test „${Erkunden.RI[pend().test.ri].n}“. Vorher: ${zst(pend().test.von)}.`):`<h1>Wie ist es jetzt?</h1>${wieStark(S.sp,'sl')}${S.sp.lv=='keine'?'':`${seitWahl(S.sp.dir,'sd')}`}${notiz('sp',STEIF)}<button class="go" data-ssave ${fertig(S.sp)?'':'disabled'}>Speichern</button>`),
ende(){const b=rows.some(bad)||S.ruhig,te=S.war=='test',mi=te?Erkunden.WARTE:15;return`<section class="card">${img('gehen')}<div><h2>${b?'Gut, dass du es sagst':'Gut gemacht'+anrede()}</h2><p>${b?'In den nächsten 24 Stunden schlage ich nur Ruhiges vor. Alles andere kannst du trotzdem selbst starten.':te?'Ob dir die Richtung guttut, zeigt die Antwort in 10 Minuten. Bis dahin am besten normal weitermachen und nicht üben.':S.unklar?'Danke für die Antwort. Beobachte in Ruhe, wie es sich entwickelt.':'So kann es weitergehen.'}</p></div></section>${S.leise?liegenKnopf:''}${b?(te?'<p>Diese Richtung schlage ich 7 Tage lang nicht vor, auch nicht in den Einheiten.</p>':''):''}${nervBox()}<p>${S.leise?'Ich frage dazu nicht nochmal nach, damit dich nichts weckt. Wie die Nacht war, kannst du morgens auf „Heute“ eintragen.':push=='an'?`In ${mi} Minuten frage ich dich nochmal.`:`In ${mi} Minuten steht die nächste Frage auf „Heute“. Öffne die App dann nochmal.`}</p><button class="go" data-go="heute">Zu Heute</button>`},
rueck(){const d=rueckDaten(),t=S.rt||7;return`<button data-go="verlauf">Zurück</button><h1 style="margin-top:16px">Rückblick</h1><div class="seg eng">${[7,30].map(n=>`<button data-rt="${n}" aria-pressed="${t==n}">${n} Tage</button>`).join('')}</div>${nichtUeben()?nervBox():''}${film()}${d.wenig?`<p>Bisher gibt es Einträge an ${d.aktiv==1?'einem Tag':d.aktiv?d.aktiv+' Tagen':'keinem Tag'}. Ab ${Rueckblick.AB} Tagen steht hier mehr.</p>`:rueckBild(d)+tippBox(d.ki)+klapp('Alles in Worten',punkte(d.zeilen))}`},
verlauf(){const L=rows.filter(r=>r.kind!='move'),M=meta.muster||{},N=kind('night'),ps={};N.forEach(n=>(n.pos||[]).forEach(p=>(ps[p]=ps[p]||[]).push(n.level)));
 return`<div class="oben"><h1>Verlauf</h1>${profil()}</div>${kalender()}${serie()}<button class="w" data-go="rueck">Rückblick und Empfehlungen</button>${mitStellen().length?'<button class="w" data-zr="7">Schmerz am Körper ansehen</button>':''}${Heute.SPALTE}${schmerzVerlauf()}
 ${Object.keys(ps).length?`<h2>Deine Nächte</h2><ul class="log">${Object.entries(ps).map(([p,a])=>`<li><div>${NP[p]||E(p)}<small>${a.length==1?'1 Nacht':a.length+' Nächte'}</small></div>${a.slice(0,7).map(x=>`<i ${lz(x)} title="${LV[x]||''}"></i>`).join('')}</li>`).join('')}</ul>`:''}
 ${[['Tut dir gut',[...gutIds().map(x=>X[x].n),...(M.better||[])]],['Macht es schlimmer',M.worse]].filter(x=>x[1]&&x[1].length).map(([h,l])=>`<h2>${h}</h2><ul style="padding-left:20px;margin:0">${l.map(s=>`<li>${E(s)}</li>`).join('')}</ul>`).join('')}
 <div style="height:26px"></div>${klapp('Alle Einträge',`<ul class="log">${L.slice(0,shown).map(zeile).join('')||'<li>Noch keine Einträge.</li>'}</ul>${L.length>shown?'<button class="w" data-more>Mehr zeigen</button>':''}`)}${rows.length>=2000?'<p class="mute">Hier stehen die neuesten 2000 Einträge. Alle älteren sind in der Sicherung im Profil.</p>':''}`}};
// Rückblick: rueckblick.js zählt auf dem Gerät. Zur KI gehen nur diese Zeilen, und nur, wenn es eingeschaltet ist
const tippSp=new Map(),rueckDaten=()=>Rueckblick.rueck(rows,S.rt||7,{NP,lvl,zug,runde:r=>r=='gym'?'Gym':rName(r,(rows.find(x=>x.r==r&&x.rn)||{}).rn)||(Eigen.ist(r)?'Eigene Einheit':'Einzelne Übung')}),punkte=l=>`<ul class="phl">${l.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`;
const KIT='Eine KI von Mistral bei Cloudflare schreibt sie. Dafür gehen nur die ausgezählten Zeilen dorthin, ohne deinen Namen und ohne Notizen.';
function tippBox(z){if(nichtUeben()||!z.length)return'';const was=klapp('Was gesendet wird',punkte(z)),k=z.join('\n'),t=tippSp.get(k);
 if(!(meta.ki||{}).tipps)return`<div class="auf frage"><b>Empfehlungen dazu?</b><p>${KIT} Ausschalten geht jederzeit.</p><button data-tipps="1">Einschalten</button></div>${was}`;
 return`<h2>Empfehlungen</h2>${S.rs=='laeuft'?'<p role="status">Einen Moment …</p>':S.rs=='fehler'?'<p role="status">Das klappt gerade nicht. Der Rückblick oben gilt trotzdem.</p>':t&&t.length?t.map(x=>`<div class="auf"><p>${E(x.text)}</p><p class="mute" style="margin:0"><small>Weil: ${E(z[x.zu])}</small></p></div>`).join(''):'<p role="status">Dazu ist gerade keine passende Empfehlung entstanden.</p>'}<p class="mute"><small>Von einer KI geschrieben. Kein Ersatz für Praxis oder Physio.</small></p>${S.rs=='laeuft'?'':'<p class="lnks"><button class="lnk" data-tippneu>Neue Empfehlungen</button><button class="lnk" data-tipps="0">Ausschalten</button></p>'}${was}`}
// Oben im Rückblick: der Schmerz Tag für Tag am Körper, darunter ein Balken je Tag. Am Körper steht der stärkste markierte Eintrag des Tages
const filmTage=merk(()=>{const h=new Date();h.setHours(12,0,0,0);return Array.from({length:30},(_,i)=>{const d=new Date(h);d.setDate(d.getDate()-29+i);const k=d.toDateString(),m=mitStellen().filter(r=>day(r.t)==k).sort((x,y)=>LY[r2(y)]-LY[r2(x)])[0];return{d,lv:tagInfo(rows.filter(r=>day(r.t)==k)).lv||'',st:m?Koerper.lies(m):[],ml:m?r2(m):''}})}),r2=r=>r.level||r.lv||'keine',fTage=()=>filmTage().slice(-(S.rt||7));
const fIdx=()=>{const T=fTage();if(S.fi!=null&&T[S.fi])return S.fi;const i=T.findLastIndex(x=>x.st.length);return i<0?T.length-1:i};
const fText=x=>[x.d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'}),x.lv?LV[x.lv]:'Kein Eintrag',x.st.length?(x.ml!=x.lv&&LV[x.ml]?`Am Körper markiert, ${LV[x.ml].toLowerCase()}: `:'')+[...new Set(x.st.map(Koerper.mitArt))].join(', '):x.lv&&x.lv!='keine'?'Nicht am Körper markiert':''];
const fSym=()=>S.fl?'M8 5v14M16 5v14':'M8 5l11 7-11 7z';
function film(){const T=fTage();if(!T.some(x=>x.lv))return'';const i=fIdx(),x=T[i],[a,b,c]=fText(x),H={keine:14,leicht:36,mittel:66,stark:100};
 return`<section class="film">${T.some(x=>x.st.length)?'<div class="kb" id="kb"></div>':''}<div class="fk"><button class="fp" data-film aria-label="${S.fl?'Anhalten':'Abspielen'}">${sym(fSym())}</button><div><b id="fa">${a}</b><span id="fb">${E(b)}</span><small id="fc">${E(c)}</small></div></div>
 <div class="fb${T.length>7?' eng':''}">${T.map((x,n)=>`<i class="${n==i?'an':''}"><b style="${x.lv?`height:${H[x.lv]}%;background:var(--${x.lv})`:''}"></b></i>`).join('')}<input type="range" id="fr" min="0" max="${T.length-1}" value="${i}" aria-label="Tag" aria-valuetext="${E(a+', '+b)}"></div>
 <div class="ft">${T.length>7?`<span>${T[0].d.toLocaleDateString('de-DE',{day:'numeric',month:'numeric'})}</span><span>Heute</span>`:T.map((x,n)=>`<span>${n==6?'Heute':x.d.toLocaleDateString('de-DE',{weekday:'short'}).slice(0,2)}</span>`).join('')}</div></section>`}
// Nur die Teile austauschen, die sich ändern. Ein Neuaufbau der Seite würde den Körper ruckeln lassen
async function filmTag(i){const T=fTage(),x=T[i];if(!x||!$('fr'))return;S.fi=i;const[a,b,c]=fText(x);$('fa').textContent=a;$('fb').textContent=b;$('fc').textContent=c;$('fr').value=i;$('fr').setAttribute('aria-valuetext',a+', '+b);document.querySelectorAll('.fb>i').forEach((o,n)=>o.classList.toggle('an',n==i));if($('kb')&&KB.an){const k=await KB.an.catch(()=>0);k&&k.blende(x.st)}}
let fz=0;function filmHalt(){clearTimeout(fz);S.fl=false;if(KB.an)KB.an.then(k=>k.wiege(false),()=>{});const b=document.querySelector('[data-film]');if(b){b.setAttribute('aria-label','Abspielen');b.innerHTML=sym(fSym())}}
function filmLos(){const T=fTage(),mit=T.map((x,i)=>x.lv?i:-1).filter(i=>i>=0);if(mit.length<2)return;let n=Math.max(0,mit.indexOf(fIdx()));if(n>=mit.length-1)n=0;S.fl=true;const b=document.querySelector('[data-film]');b.setAttribute('aria-label','Anhalten');b.innerHTML=sym(fSym());if($('kb')&&KB.an)KB.an.then(k=>S.fl&&k.wiege(true),()=>{});
 const lauf=()=>{if(cur!='rueck'||document.hidden||!S.fl)return filmHalt();filmTag(mit[n]);if(++n<mit.length)fz=setTimeout(lauf,T.length>7?800:1300);else fz=setTimeout(filmHalt,1300)};clearTimeout(fz);lauf()}
// Die Einheit, die gutgetan hat, macht die Übungsfigur vor. Was zuletzt nicht guttat, fehlt
const gutRunde=()=>{if(nichtUeben())return null;const d=rueckDaten(),g=d.bild&&d.bild.gut;return g&&Object.hasOwn(R,g.r)&&rX(g.r).length?{...g,ids:rX(g.r)}:null},gutId=()=>S.gu?S.gu[Math.floor(now()/5000)%S.gu.length]:'gehen';
function rueckBild(d){const b=d.bild,t=S.rt||7,g=gutRunde(),k=(n,v,x,z)=>`<div><b>${n}<small> von ${v}</small></b><span>${x}</span>${z?`<small>${z}</small>`:''}</div>`;S.gu=g&&g.ids;
 return`<div class="fkz">${b.von?k(b.schlimm,b.von,'Tagen mittel oder stark',b.davor?`davor ${b.davor.schlimm} von ${b.davor.von}`:''):''}${b.von?k(b.weit,b.von,'Tagen bis Wade oder Fuß'):''}${k(b.bewegt,t,'Tagen bewegt')}</div>
 ${b.zeit?`<p>${b.zeit.n} war es am häufigsten mittel oder stark: ${b.zeit.s} von ${b.zeit.g} Einträgen.</p>`:''}
 ${g?`<h2>Das tat dir gut</h2><div class="live" id="live"></div><p><b>Einheit „${E(R[g.r].n)}“</b>, danach ${g.besser} von ${g.n} Mal besser.<br><span class="mute" id="ln">${X[gutId()].n}</span></p>`:''}
 ${b.lagen.length?`<h2>Deine Nächte</h2><ul class="log">${b.lagen.map(l=>`<li><div>${NP[l.p]}</div><span class="np" role="img" aria-label="${l.l.map(x=>LV[x]).join(', ')}">${l.l.slice(0,7).map(x=>`<i ${lz(x)}></i>`).join('')}</span></li>`).join('')}</ul><p class="kleg">${Object.entries(LV).map(([l,x])=>`<span><i ${lz(l)}></i>${x}</span>`).join('')}</p>`:''}`}
async function holeTipps(neu){const d=rueckDaten(),z=d.ki,k=z.join('\n');if(d.wenig||!z.length||!(meta.ki||{}).tipps||nichtUeben()||S.rs=='laeuft'||!neu&&tippSp.has(k))return;
 S.rs='laeuft';show();try{if(db.offen())await db.sync();tippSp.set(k,(await db.empfiehl(z)).tipps);S.rs=''}catch(_){S.rs='fehler'}if(cur=='rueck')show()}
// Gym-Modus: gym.js sagt, was passt, hier wird gezeigt und durchgeführt
const GK='unslip-gym',gMeta=()=>meta.gym&&Array.isArray(meta.gym.geraete)?meta.gym:null,qs=q=>q.map(k=>`<a href="${Gym.Q[k][1]}">${Gym.Q[k][0]}</a>`).join(', ');
function gymHeute(){const l=last(),s=phase();return Gym.stufe({nr:Phase.nr(s.heute),schub:s.schub,level:l&&lvl(l),zug:l?zug(l):0,kraftEben:kraftEben()})}
const frueh=()=>new Date().getHours()<Erkunden.FRUEH,vorneZu=()=>Erkunden.vorneMeiden(rows,phase());
const gVorne=()=>frueh()||vorneZu()?Object.keys(Gym.UEBUNGEN).filter(id=>Gym.UEBUNGEN[id].vor):[];
const gPlan=e=>e.zeit?mn(e.zeit):[e.last&&(e.kg>0?String(e.kg).replace('.',',')+' kg':e.frei?'ohne Gewicht':'Gewicht eintragen'),e.halt?`${e.mal} Mal ${e.halt} Sek. halten`:`${e.saetze>1?e.saetze+' Sätze, ':''}${e.mal} ${e.einheit||'Mal'}${e.s?' pro Seite':''}`].filter(Boolean).join(', ');
const gLi=(id,t='')=>`<button class="li" data-gex="${id}">${img(id)}<span>${X[id].n}<small>${gPlan(X[id])}</small>${t}</span></button>`,VORN=()=>vorneZu()?'Vorbeugen hat dir zuletzt nicht gutgetan.':'Vorbeugen lieber erst ab 10 Uhr.';
// Höchstens ein Hinweis je Übung
const gHin=id=>{const h=gymHeute(),e=X[id],g=gVorne().includes(id)?VORN():Phase.passt(phase().p,e.ab)&&e.ab>h.nr?h.grund:'';return g?`<p class="phin">${g} Hör auf, wenn es wehtut oder weiter ins Bein zieht.</p>`:zuFrueh(e.ab)};
const gFrag=ids=>{if(ids.length)frag(ids,()=>gLos(ids))};
const gLos=ids=>{try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume()}catch(_){}if(ids.length){S.gr={ich:db.ich().id,t:now(),ids,i:0,satz:0,bis:0,done:[],voll:{},last:{}};gMerk();go('gymrun')}};
const gRun=()=>{if(S.gr)return S.gr;try{const o=JSON.parse(localStorage.getItem(GK));if(o&&o.ich==db.ich().id&&now()-o.t<3*36e5&&o.ids.every(i=>X[i]))S.gr=o}catch(_){}return S.gr};
const gMerk=()=>{try{S.gr?localStorage.setItem(GK,JSON.stringify(S.gr)):localStorage.removeItem(GK)}catch(_){}};
// Eine Uhr für Pause (bis) und für Halten oder Ausdauer (lauf). Vor dem Halten 5 Sekunden zum Einrichten
const VOR=5;let gt=null,gl=-1;function gUhr(){clearInterval(gt);gl=-1;const f=()=>{const o=$('rast'),g=S.gr,z=g&&(g.lauf||g.bis);if(!o||!z)return clearInterval(gt);
 const n=Math.ceil((z-now())/1000),h=X[g.ids[g.i]].halt,vor=g.lauf&&h&&n>h;
 if(n<=0){clearInterval(gt);beep(880,.5);if(g.lauf){g.lauf=0;gSatz()}else{g.bis=0;gMerk();show()}return}
 const m=vor?n-h:n;if(m==gl)return;if(h&&g.lauf&&n==h)beep(880,.35);else if(m<=3)beep(660,.1);gl=m;$('rtext').textContent=g.lauf?vor?'Gleich geht es los':h?'Halten':'Läuft':'Pause';o.textContent=Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};f();gt=setInterval(f,200)}
function gSatz(){const g=S.gr,id=g.ids[g.i],e=X[id];g.satz++;if(g.satz<gSaetze(e)){g.bis=now()+(e.halt?45:90)*1000;gMerk();show()}else if(e.zeit){g.done.push(id);gWeiter()}else{gMerk();show()}}
// Passt eine angefangene Gym-Einheit noch zum Zustand jetzt? Nur ein Hinweis, weitermachen geht immer
function gHalt(g){const l=last(),s=phase(),h=Gym.stufe({nr:Phase.nr(s.heute),schub:s.schub,level:l&&lvl(l),zug:l?zug(l):0,kraftEben:false}),rest=g.ids.slice(g.i),zu=vorneZu()?gVorne():[];
 return rest.some(i=>X[i].ab>h.nr)?h.grund||'Ein Teil davon passt eher zu einer späteren Phase.':rest.some(i=>zu.includes(i))?VORN():''}
const gSaetze=e=>e.zeit?1:e.halt?e.mal:e.saetze;
Object.assign(V,{
gym(){const g=gMeta();
 if(!g||S.gwahl){const v=S.gwahl||(S.gwahl=g?[...g.geraete]:db.ich().betreiber?['bank45','kabel']:[]);return`<button data-go="${g?'gym':'uebungen'}">Zurück</button><h1 style="margin-top:16px">Was gibt es in deinem Gym?</h1><p class="mute">Tipp alles an, was du nutzen kannst. Du kannst es später ändern.</p>${chips(Gym.GERAETE,v,'ggk')}<button class="go" data-gsave>Speichern</button>`}
 const l=last(),s=phase(),h=gymHeute(),zu=gVorne(),p=Gym.plan(h.nr,g.geraete,zu),nr=Phase.nr(s.p),normal=Gym.plan(nr,g.geraete),spaet=normal.spaeter,kopf=`<button data-go="uebungen">Zurück</button><h1 style="margin-top:16px">Gym</h1>`,lauft=gRun();
 const rest=`${spaet.length?klapp('Passt eher später',spaet.map(id=>gLi(id,`<small>${X[id].weg}</small>${ptag(X[id].ab)}`)).join('')):''}${klapp('Nicht empfohlen',Gym.NIE.map(n=>`<div class="weg"><b>${n[0]}</b><p>${n[1]}</p><small>${qs(n[2])}</small></div>`).join(''))}<button class="w" data-gedit>Geräte ändern</button><p class="mute" style="margin-top:16px"><small>Allgemeiner Vorschlag, kein Ersatz für Arzt oder Physio. Zeig den Plan am besten deiner Physio.</small></p>`;
 if(lauft){const zu=gHalt(lauft);return kopf+`<div class="auf frage"><b>Deine Gym-Einheit läuft noch.</b>${zu?`<p>${zu}</p>`:''}<button data-go="gymrun">Weitermachen</button>${lauft.done.length?'<button data-gfertig>Beenden und eintragen</button>':''}<button data-gende>Verwerfen</button></div>`+rest}
 const nur=h.nr<2,dran=[...p.jetzt,...p.auch],eher=[...normal.jetzt,...normal.auch].filter(id=>!dran.includes(id)),mehr=normal.jetzt.some(id=>!dran.includes(id)),
  tipp=!s.gewaehlt?'Wähl deine Phase, dann passt der Vorschlag besser. <button class="lnk" data-go="phase">Phase wählen</button>':!l?'Trag kurz ein, wie es dir geht, dann passt der Vorschlag besser. <button class="lnk" data-go="heute">Eintragen</button>':'';
 return kopf+(tipp?`<p class="phin">${tipp}</p>`:h.grund?`<p class="phin">${h.grund}</p>`:`<p class="mute">Passend zur Phase „${PI[s.heute].n}“. Gewicht nur, wenn es dabei nicht wehtut.</p>`)
 +(p.jetzt.length?`<h2>Heute</h2>${p.jetzt.map(x=>gLi(x)).join('')}<button class="go" data-gstart style="margin-top:10px">${nur?'Starten':'Gym-Einheit starten'}</button>`:nur?'<p>Für heute passt einfach Gehen, draußen oder auf dem Laufband.</p>':'<p>Mit deinen Geräten habe ich heute keinen Vorschlag. Die Einheit „Kraft“ geht ohne Geräte.</p><button class="go" data-play="kraft">Kraft starten</button>')
 +(p.auch.length?`<h2>Geht heute auch</h2>${p.auch.map(x=>gLi(x)).join('')}`:'')
 +(eher.length?`<h2>Passt heute eher nicht</h2>${eher.map(id=>gLi(id,zu.includes(id)?`<small>${VORN()}</small>`:'')).join('')}${mehr?`<button class="w" data-gstart="normal" style="margin-bottom:14px">Normale Gym-Einheit starten</button>`:''}`:'')+rest},
gymex(){const id=S.ex,e=X[id];if(!e||!e.gym)return V.gym();
 const row=(k,n,d,u)=>`<div class="st"><span>${n}</span><button data-gst="${k},-${d}" aria-label="${n} weniger">−</button><b>${u==' s'?Gym.dauerText(e[k]??0):String(e[k]??0).replace('.',',')+u}</b><button data-gst="${k},${d}" aria-label="${n} mehr">+</button></div>`,st=e.last&&!(e.kg>0)?`<p class="mute">${e.frei?'Fang ohne Gewicht an. Geht das an drei Tagen leicht und tut am Tag danach nichts weh, nimm':'Nimm'} ein Gewicht, bei dem am Ende noch 3 bis 4 Wiederholungen gehen würden, und trag es ein. Dann schlage ich vor, wann es mehr wird.</p>`:stufeText(id);
 return`<button data-go="${zur('gym')}">Zurück</button><div class="live" id="live"></div><h1>${e.n}</h1>${artZ(S.ex)}<p>${e.how}</p>${gHin(id)}${e.zeit?row('zeit','Dauer',60,' s'):(e.last?Gym.kgZeile(e,S.gkg==id):'')+(e.halt?row('halt','Halten',5,' s'):'')+(e.halt||e.saetze==1?'':row('saetze','Sätze',1,''))+row('mal',e.einheit||(e.s?'Mal pro Seite':'Wie oft'),1,'×')}${st}${gRun()?'<button class="go" data-go="gymrun">Zur laufenden Gym-Einheit</button>':`<button class="go" data-gone="${id}">Starten, ${mn(dur(id))}</button>`}${eEin(id)}${klapp('Woher kommt das?',`<p>${e.b=='beleg'?(e.wo?`Die Reihenfolge stammt aus einem Klinikprotokoll, dort ab etwa Woche ${e.wo}. Hier zählt deine Phase, das kann früher sein. Lass es weg, wenn es wehtut.`:'Steht so in einem Klinikprotokoll.'):'Der Zeitpunkt ist übliche Praxis und eine vorsichtige eigene Festlegung, nicht durch Studien belegt.'}${e.fr?' Ein Klinikprotokoll nennt Drücken und Zug im Stehen erst ab Woche 12. Hier sitzt du angelehnt und nimmst wenig Gewicht.':''} ${e.q.length?'Quellen: '+qs(e.q):''}</p>`)}`},
gymrun(){const g=gRun();if(!g)return V.gym();const id=S.ex=g.ids[g.i],e=X[id],n=gSaetze(e),fertigE=g.satz>=n;
 return`<p class="mute">Übung ${g.i+1} von ${g.ids.length}</p><div class="live" id="live"></div><h1>${e.n}</h1><p><b>${gPlan(e)}</b></p><p>${e.how}</p>${Gym.zeigtGewicht(e,g)?Gym.kgZeile(e,S.gkg==id):''}${n>1?`<div class="satz">${Array.from({length:n},(_,i)=>`<i class="${i<g.satz?'on':''}"></i>`).join('')}</div>`:''}
 ${fertigE?(e.zeit?'':`<h2>Wie schwer war es?</h2>${chips(LAST,'','gl')}`):g.lauf||g.bis?`<p id="rtext" style="text-align:center;margin:0"></p><div class="rast" id="rast"></div>${g.lauf?`<button class="go" data-gsatz>${e.zeit?'Schon fertig':'Früher absetzen'}</button>`:'<button class="go" data-gweiter>Pause überspringen</button>'}`:e.halt||e.zeit?`<button class="go" data-glauf>${n>1?`Satz ${g.satz+1} starten`:'Starten'}</button>`:`<button class="go" data-gsatz>${n>1?`Satz ${g.satz+1} fertig`:'Fertig'}</button>`}
 <button class="w" data-gaus>Übung auslassen</button><button class="w" data-gstop>Zieht ins Bein, aufhören</button><button class="w" data-go="gym">Einheit unterbrechen</button>`}});
function gWeiter(){const g=S.gr;g.i++;g.satz=0;g.bis=0;g.lauf=0;if(g.i<g.ids.length){gMerk();show();return scrollTo(0,0)}gFertig()}
function gFertig(stop){const g=S.gr,ids=[...g.done,...(stop?[stop]:[])];S.gr=null;gMerk();if(!ids.length){say('Keine Übung gemacht, nichts gespeichert.');return go('gym')}
 S.run={r:'gym',ids,getan:ids,voll:g.voll,last:g.last};sichere(stop);go('danach')}
function gymKlick(D,b,t){const g=S.gr;
 if(D.ggk){S.gwahl=tog(S.gwahl||[],D.ggk);const y=scrollY;show();scrollTo(0,y)}
 else if('gsave'in D){const w=S.gwahl||[];S.gwahl=null;db.ergaenze('meta/gym',{geraete:w});say('Geräte gespeichert.');show();scrollTo(0,0)}
 else if('gedit'in D){S.gwahl=[...gMeta().geraete];show();scrollTo(0,0)}
 else if(D.gex){S.ex=D.gex;S.von=cur;go('gymex')}
 else if('gkg'in D){S.gkg=S.ex;const y=scrollY;show();scrollTo(0,y);const f=$('gkg');if(f){f.focus();f.select()}}
 else if(D.gst){const id=S.ex,e=X[id],[k,d]=D.gst.split(','),lim={kg:[0,300],mal:[1,30],saetze:[1,5],halt:[5,60],zeit:[60,2400]}[k],v=+Math.min(lim[1],Math.max(lim[0],(e[k]||0)+ +d)).toFixed(2);vonHand(id,k,v,+d>0);const y=scrollY;show();scrollTo(0,y)}
 else if('gstart'in D)gFrag((D.gstart=='normal'?Gym.plan(Phase.nr(phase().p),gMeta().geraete):Gym.plan(gymHeute().nr,gMeta().geraete,gVorne())).jetzt);
 else if(D.gone)gFrag([D.gone]);
 else if('gfertig'in D&&gRun())gFertig();
 else if('gende'in D){S.gr=null;gMerk();show()}
 else if(!g)return false;
 else if('gsatz'in D){if(g.lauf&&X[g.ids[g.i]].halt)g.kurz=g.ids[g.i];g.lauf=0;gSatz()}
 else if('glauf'in D){const e=X[g.ids[g.i]];g.lauf=now()+(e.zeit||e.halt+VOR)*1000;gMerk();show()}
 else if('gweiter'in D){g.bis=0;gMerk();show()}
 else if(D.gl){const id=g.ids[g.i];g.done.push(id);g.last[id]=D.gl;if(g.kurz!=id)g.voll[id]=Steigern.dosis(X[id]);gWeiter()}
 else if('gaus'in D)gWeiter();
 else if('gstop'in D){if(sicher(b,'Wirklich aufhören? Nochmal tippen'))gFertig(g.ids[g.i])}
 else return false;
 return true}
const satz=a=>[LV[a.lv],Koerper.lies(a).map(Koerper.mitArt).join(', '),a.reach?RN[a.reach]:'',a.reach&&!a.stellen?'':DIR[a.dir],a.note].filter(Boolean).join(', ');
// Kalender: Farbe ist der stärkste Schmerz des Tages, Punkte sind Einheiten, Tests und Gym
const werte=r=>(r.kind=='session'?[r.after,r.later].map(a=>a&&a.lv):r.kind=='night'?[r.level]:r.kind=='pain'&&(r.level||r.num!=null)?[lvl(r)]:[]).filter(l=>LV[l]);
function tagInfo(L){const w=L.flatMap(werte).sort((x,y)=>LY[y]-LY[x]);return{lv:w[0],runden:L.filter(r=>r.kind=='session').length,bewegt:L.filter(r=>r.kind=='move').length}}
const farben=()=>`<p class="kleg">${[['keine','Kein Schmerz'],['leicht','Leicht'],['mittel','Mittel'],['stark','Stark']].map(([l,x])=>`<span><i ${lz(l)}></i>${x}</span>`).join('')}</p>`;
function kalender(){const h=new Date(),k=S.kal||(S.kal={m:new Date(h.getFullYear(),h.getMonth(),1),d:h.toDateString()}),m=k.m,je={};for(const r of rows)(je[day(r.t)]=je[day(r.t)]||[]).push(r);
 const alt=rows.length?new Date(rows[rows.length-1].t):h,vor=m>new Date(alt.getFullYear(),alt.getMonth(),1),nach=m<new Date(h.getFullYear(),h.getMonth(),1),n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
 const zelle=i=>{const d=new Date(m.getFullYear(),m.getMonth(),i),id=d.toDateString(),t=tagInfo(je[id]||[]);
  return`<button data-kd="${id}" ${d>h?'disabled':''} class="${id==h.toDateString()?'heute':''}" aria-pressed="${k.d==id}" aria-label="${d.toLocaleDateString('de-DE',{day:'numeric',month:'long'})}${t.lv?', '+LV[t.lv]:''}${t.runden?', '+(t.runden==1?'1 Einheit':t.runden+' Einheiten'):''}"${t.lv?` data-lv="${t.lv}"`:''}>${i}<span>${'<i></i>'.repeat(Math.min(3,t.runden))}</span></button>`};
 const L=[...(je[k.d]||[])].reverse(),t=tagInfo(L),E1=L.filter(r=>r.kind!='move');
 return`<div class="kopf"><button data-km="-1" aria-label="Voriger Monat" ${vor?'':'disabled'}>‹</button><h2 aria-live="polite">${m.toLocaleDateString('de-DE',{month:'long',year:'numeric'})}</h2><button data-km="1" aria-label="Nächster Monat" ${nach?'':'disabled'}>›</button></div>
 <div class="kal">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>`<b>${x}</b>`).join('')}${'<span></span>'.repeat((m.getDay()+6)%7)}${Array.from({length:n},(_,i)=>zelle(i+1)).join('')}</div>
 ${farben()}<p class="mute"><small>Farbe und Strich oben: stärkster Schmerz, auch nachts. Punkt: eine Einheit.</small></p>
 <h2 id="ktag">${new Date(k.d).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}</h2>${t.bewegt?`<p>${t.bewegt} Mal bewegt</p>`:''}${E1.length?`<ul class="log">${E1.map(zeile).join('')}</ul>`:t.bewegt?'':'<p class="mute">Keine Einträge an diesem Tag.</p>'}`}
const nervText=r=>{const w=r.was||[],n=nerven(w);return r.ende?`${n}: ${r.ende=='weg'?'wieder weg':'untersucht'}`:!w.length?'Nicht taub, nicht schwach':n+(r.neu?', neu oder stärker':r.neu===false?', schon bekannt':'')};
function zeile(r){const a=r.kind=='session',l=a?(r.after||{}).lv:r.kind=='note'||r.kind=='nerv'?'':r.kind=='night'?r.level:lvl(r),z=r.reach?RN[r.reach]:'',am=Koerper.lies(r),kk=mitStellen().filter(x=>x.von==r.id);
 const t=r.kind=='nerv'?nervText(r):a?(r.r=='gym'?'Gym: ':rName(r.r,r.rn)?rName(r.r,r.rn)+': ':'')+(r.done||[]).map(d=>(X[d]||{n:d}).n).join(', '):r.kind=='night'?'Nacht'+((r.pos||[]).length?': '+r.pos.map(p=>NP[p]||p).join(', '):', '+LV[l])+am.map(s=>', '+Koerper.mitArt(s)).join(''):[r.num!=null?r.num+'/10':LV[l],z,am.length?am.map(Koerper.mitArt).join(', '):(r.places||[]).map(p=>PL[p]||p).join(', '),r.sit].filter(Boolean).join(', ')||'Notiz';
 const x=a?[istTest(r)&&'davor '+zst(r.test.von),r.after&&'danach '+satz(r.after),r.later&&'später '+satz(r.later),r.stop&&X[r.stop]&&`abgebrochen bei ${X[r.stop].n}`].filter(Boolean).join('. '):r.note;
 return`<li><i ${lz(l)}></i><div><small>${new Date(r.t).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric'})}, ${hm(r.t)} Uhr</small>${E(t)}${x?`<br><span class="mute">${E(x)}</span>`:''}${kk.length?`<br><button class="lnk" data-kk="${E(kk[0].id)}">Am Körper ansehen</button>`:''}</div><button class="muell" data-x="${E(r.id)}" aria-label="Löschen">${sym('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5')}</button></li>`}
// Zwei Ansichten: Linie für „wird es besser“, Farbstriche für „wann am Tag ist es schlimm“
const schmerzVerlauf=()=>`<h2 class="sv">Schmerz im Verlauf</h2><div class="seg eng" role="group" aria-label="Ansicht">${[['trend','Besserung'],['zeit','Tageszeit']].map(([k,n])=>`<button data-va="${k}" aria-pressed="${(S.va||'trend')==k}">${n}</button>`).join('')}</div>${S.va=='zeit'?tageszeit():besserung()}`;
// Oben ist gut. Punkt = ein Tag (leer: nur eine Angabe), Linie = Schnitt aus 7 Tagen. Zu wenige Tage: nur Punkte, kein Trend
function besserung(){const t=Rueckblick.trend(rows,{lvl,reach}),L=62,W=356-L,n=t.tage.length,X=i=>L+(i+.5)*W/n,tx=(x,y,s,a='start')=>`<text x="${x}" y="${y}" text-anchor="${a}">${s}</text>`,
 satz=t.woche.von?`<b>${t.woche.schlimm} von ${t.woche.von} ${t.woche.von==1?'Tag':'Tagen'}</b> mittel oder stark${t.davor.von>=3?`, in der Woche davor ${t.davor.schlimm} von ${t.davor.von}`:' in dieser Woche'}`:'In dieser Woche gibt es keine Einträge.',
 bild=(titel,R,max,namen,h)=>{const Y=v=>12+v/max*(h-24),z=[];R.forEach((p,i)=>{if(p.linie==null)return;if(i&&R[i-1].linie!=null)z[z.length-1].push([X(i),Y(p.linie)]);else z.push([[X(i),Y(p.linie)]])});const e=z.length&&R[n-1].linie!=null?z[z.length-1].slice(-1)[0]:null;
  return`<h3>${titel}</h3><svg viewBox="0 0 356 ${h+24}" role="img" aria-label="${titel}, letzte 4 Wochen, ein Punkt je Tag">${namen.map(([s,w])=>tx(0,Y(w)+4,s)+`<path class="gl" d="M${L} ${Y(w)}H356"/>`).join('')}${R.map((p,i)=>p.v==null?'':`<circle class="${p.n>1?'':'ein'}" cx="${X(i)}" cy="${Y(p.v)}" r="3.5"/>`).join('')}${z.map(l=>`<polyline points="${l.map(q=>q.join()).join(' ')}"/>`).join('')}${e?`<circle class="jz" cx="${e[0]}" cy="${e[1]}" r="6"/>`:''}${[0,7,14].map(i=>tx(L+i*W/n,h+18,t.tage[i].toLocaleDateString('de-DE',{day:'numeric',month:'short'}))).join('')}${tx(356,h+18,'Heute','end')}</svg>`};
 return`<p class="mute">Letzte 4 Wochen. Nach oben ist besser.</p><div class="trd">${bild('Wie stark',t.stark,3,[['Keiner',0],['Leicht',1],['Mittel',2],['Stark',3]],126)}${bild('Wie weit ins Bein',t.weit,4,[['Rücken',0],['Schenkel',2],['Fuß',4]],104)}</div><p style="margin:12px 0 4px">${satz}</p>${t.wenig?'<p class="mute">Für einen Trend sind es noch zu wenige Tage.</p>':'<p class="mute"><small>Punkt: ein Tag. Linie: Schnitt aus 7 Tagen.</small></p>'}`}
// Eine Zeile je Tageszeit, die Tage laufen nach rechts bis heute. Farbe = stärkster Schmerz, kleiner Punkt = kein Eintrag
function tageszeit(){const t=Rueckblick.tageszeit(rows,{lvl,reach}),Z=Rueckblick.ZEITEN,LN=['keine','leicht','mittel','stark'],HO=[8,20,32,44],L=62,n=t.tage.length,W=(356-L)/n,wort=(l,gross)=>{const w=l.map(i=>Z[i][0].toLowerCase()).join(' und ');return gross?w[0].toUpperCase()+w.slice(1):w},S1=t.schlimm.length&&t.schlimm.length<3,G1=t.gut.length&&t.gut.length<3,
 satz=t.wenig?'<b>Noch zu wenige Tage</b> für eine Aussage.':S1?`<b>${wort(t.schlimm,1)} ist es am schlimmsten</b>${G1?`, ${wort(t.gut)} am besten`:''}.`:G1?`<b>${wort(t.gut,1)} ist es am besten.</b>`:'<b>Keine Tageszeit fällt auf.</b>',
 worte=l=>LN.map((k,i)=>{const c=l.filter(x=>x===i).length;return c?`${LV[k]} an ${c==1?'1 Tag':c+' Tagen'}`:''}).filter(Boolean).join(', ')||'kein Eintrag';
 return`<p>${satz}</p><div class="trd"><svg viewBox="0 0 356 224" role="img" aria-label="Letzte 4 Wochen. ${Z.map((z,i)=>`${z[2]}: ${worte(t.zeiten[i].reihe)}`).join('. ')}">${Z.map((z,k)=>{const y=k*50;return`<text class="zn" x="0" y="${y+18}">${z[2]}</text><text x="0" y="${y+36}">${z[3]} bis ${z[4]}</text>${t.zeiten[k].reihe.map((v,i)=>v==null?`<circle class="lr" cx="${L+(i+.5)*W}" cy="${y+22}" r="1.8"/>`:`<rect x="${L+i*W+.75}" y="${y+44-HO[v]}" width="${W-1.5}" height="${HO[v]}" rx="3" fill="var(--${LN[v]})"/>`).join('')}`}).join('')}${[0,7,14].map(i=>`<text x="${L+i*W}" y="218">${t.tage[i].toLocaleDateString('de-DE',{day:'numeric',month:'short'})}</text>`).join('')}<text x="356" y="218" text-anchor="end">Heute</text></svg></div>${farben()}<p class="mute"><small>Stärkster Schmerz je Tag, letzte 4 Wochen. Punkt: kein Eintrag.</small></p>`}
const IC={heute:'M4 11 12 4l8 7v9H4zM10 20v-6h4v6',uebungen:'M3 12h18M6 7v10M18 7v10',verlauf:'M4 20V10M12 20V4M20 20v-7',wissen:'M4 5h6q2 0 2 2v13q0-2-2-2H4zM20 5h-6q-2 0-2 2v13q0-2 2-2h6z'},NN={heute:'Heute',uebungen:'Einheiten',verlauf:'Verlauf',wissen:'Wissen'};
// three.js und die Figur sind fast die halbe App. Sie laden erst, wenn zum ersten Mal etwas in 3D kommt, ohne Netz aus der Kopie von sw.js
let da3=null;const drei=()=>da3??=['/three.min.js','/figur.js'].reduce((p,u)=>p.then(()=>new Promise((ok,nein)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=nein;document.head.append(s)})),Promise.resolve()).catch(e=>{da3=null;throw e});
// Eine gemeinsame 3D-Figur, die zwischen Übungsseite und Vollbild wandert. Bis sie geladen ist, steht das Bild der Übung da
let F=null,cv=null,fuer=null;function figur(box,id){fuer=[box,id];if(!window.Figur)drei().then(()=>{if(!F&&fuer[0].isConnected){figur(...fuer);loop()}},()=>{});try{if(!F&&window.Figur&&window.THREE){cv=document.createElement('canvas');box.replaceChildren(cv);F=Figur.make(cv)}}catch(e){F=null;cv=null}if(F){if(cv.parentNode!=box){box.textContent='';box.appendChild(cv)}}else box.innerHTML=`<img src="fig/${id}.webp" alt="" style="width:100%;height:100%;object-fit:contain">`}
// Körper zum Bemalen und Ansehen, zwei Zeichenflächen, weil nur eine auf Finger zum Malen hört
// Alles mit Markierung, neueste zuerst: Schmerz, Nacht und die Antworten nach einer Einheit
const mitStellen=merk(()=>rows.flatMap(r=>r.kind=='session'?[['after','Direkt nach der Einheit'],['later','Später nach der Einheit']].filter(([k])=>r[k]).map(([k,art])=>({...r[k],id:r.id+'.'+k,von:r.id,t:r[k].t||r.t,art})):[{...r,von:r.id,art:r.kind=='night'?'Nacht':''}]).filter(r=>Koerper.lies(r).length).sort((x,y)=>x.t<y.t?1:-1));
// Alle Stellen der letzten n Kalendertage, je Tag eine Liste
const stellenTage=(n,a='')=>{const ab=new Date();ab.setHours(0,0,0,0);ab.setDate(ab.getDate()-n+1);const m=new Map();for(const r of mitStellen()){const d=new Date(r.t);if(d<ab)break;const k=d.toDateString();const l=Koerper.lies(r).filter(s=>a==null||(s.a||'')==a);if(l.length)m.set(k,[...(m.get(k)||[]),...l])}return[...m.values()]};
// Schmerz, Kribbeln, taub und schwach getrennt. Die Auswahl steht nur da, wenn es mehr als eine Art gibt
const gArten=()=>{const l=stellenTage(+S.km,null).flat();return['',...Object.keys(Koerper.ARTEN)].filter(a=>l.some(s=>(s.a||'')==a))},gArt=()=>{const A=gArten();return A.includes(S.ka||'')?S.ka||'':A[0]||''};
function gesamtAnsicht(){const A=gArten(),ka=gArt(),T=stellenTage(+S.km,ka),u=Koerper.uebersicht(T),z=l=>`<ul class="log">${l.map(o=>`<li><i ${lz(ka||o.lv)}></i><div>${o.name}</div><span class="mute">${o.tage==1?'1 Tag':o.tage+' Tage'}</span></li>`).join('')}</ul>`;return!T.length?`<p>In den letzten ${S.km} Tagen hast du nichts am Körper markiert.</p>`:`${A.length>1?`<div class="seg eng">${A.map(a=>`<button data-ka="${a}" aria-pressed="${a==ka}">${a?`<i style="background:var(--${a})"></i>${Koerper.ARTEN[a]}`:'Schmerz'}</button>`).join('')}</div>`:''}${koerperBox('')}<p class="mute">Je kräftiger, desto öfter.${ka?'':' Die Farbe zeigt, wie stark es dort meistens war.'}</p>${z(u.slice(0,5))}${u.length>5?`<details class="mehr"><summary>Weitere Stellen</summary>${z(u.slice(5))}</details>`:''}`}
// Markieren geht bei jeder Schmerzfrage gleich. Der Entwurf f ist S.q, S.fb, S.sp, S.te oder S.na:
// lv = Stärke (immer die stärkste Stelle), bm = Stärke zum Malen, st = Stellen, reach = selbst gewählte Weite
const entw=()=>({danach:S.fb,spaeter:S.sp,test:S.te,nacht:S.na,vorher:S.vs})[cur]||S.q;
// weh: Ist Schmerz markiert, nicht nur Kribbeln, taub oder schwach?
const weh=f=>!!f.st&&f.st.some(s=>!s.a),fMind=f=>weh(f)?Koerper.weit(f.st):0,fWeit=f=>weh(f)?RE[Math.max(fMind(f),RE.indexOf(f.reach))]:f.reach;
// Was davon in den Eintrag kommt
const amK=f=>f.st&&f.st.length?{...(weh(f)&&f.lv!='keine'?{reach:fWeit(f)}:{}),stellen:f.st,...(f.st.some(s=>s.a=='kribbeln')?{krib:RE[Koerper.weit(f.st,'kribbeln')]}:{})}:{};
const auch=r=>{const a=Object.keys(Koerper.ARTEN).filter(k=>Koerper.lies(r).some(s=>s.a==k)).map(k=>k=='kribbeln'?'Kribbeln':NW[k]);return a.length?', dazu '+a.join(' und '):''},pkt=s=>`<i ${lz(s.a||s.lv)}></i>`;
const koerperKnopf=`<button class="kopt" data-kz><img src="koerper.webp" alt="">Am Körper zeigen</button>`;
// ohne = die Frage nach dem Bein, wenn sie zum Eintrag gehört. Sie steht vor dem Körper, damit man sie nicht übersieht
// Der Körper ist überall gleich offen. Wer ihn schließt oder ihn nicht anzeigen kann, sieht die Liste und den Knopf mit dem Bild
let kbAus=false;const wieStark=(f,g,ohne)=>(!f.st&&!f.zu&&!kbAus&&Object.assign(f,{st:[],bm:f.lv}),f.st)?koerperBlock(f,ohne,1):lv(f.lv,g)+(ohne||'')+(f.lv=='keine'?'':koerperKnopf);
function koerperBlock(p,ohne,vier){const z=RE.indexOf(fWeit(p));return`<div class="farbe${vier?' vier':''}" id="farbe">${[...(vier?['keine']:[]),...Koerper.STAERKE].map(k=>`<button data-bm="${k}" aria-pressed="${p.bm==k}"><i ${lz(k)}></i>${k=='keine'?'Keiner':LV[k]}</button>`).join('')}</div>${ohne||''}${p.bm=='keine'?'<p style="margin-bottom:0">Spürst du etwas anderes?</p>':'<h2>Wo spürst du es?</h2>'}<div class="seg eng" role="group" aria-label="Was spürst du?">${[...(p.bm=='keine'?[]:[['','Schmerz']]),...Object.entries(Koerper.ARTEN)].map(([k,n])=>`<button data-ba="${k}" aria-pressed="${(p.ba||'')==k}">${k?`<i style="background:var(--${k})"></i>`:''}${n}</button>`).join('')}</div>${p.bm=='keine'&&!p.ba?'':`<p>${p.ba?{kribbeln:'Tippe oder male, wo es kribbelt.',taub:'Tippe oder male, wo es taub ist.',schwach:'Tippe oder male, wo es schwach ist.'}[p.ba]:'Tippe auf die Stelle oder male mit dem Finger.'}</p>${S.alt&&p===S.q&&LV[p.bm]&&weh(p)&&!p.ba&&p.st.some(s=>!s.a&&s.lv!=p.bm)?`<button class="w" data-balle style="margin:0 0 12px">Alle Stellen auf „${LV[p.bm]}“ setzen</button>`:''}${koerperBox('')}
 ${p.st.length?`<ul class="log">${p.st.map((s,i)=>`<li>${pkt(s)}<div>${Koerper.mitArt(s)}</div><button data-kweg="${i}">Entfernen</button></li>`).join('')}</ul>${p.lv?'':'<p><b>Wähl noch oben, wie stark der Schmerz ist.</b></p>'}${ohne||!weh(p)?'':p.auf?`<h2>Wie weit zieht es?</h2>${weitWahl('kweit',RE[z],fMind(p))}`:`<p style="margin-top:12px"><b>${RN[RE[z]]}.</b>${z<4?' <button class="lnk" data-kauf>Zieht es weiter?</button>':''}</p>`}`:''}<p class="lnks"><button class="lnk" data-kz="zu">Ohne Körper antworten</button></p><details class="mehr"><summary>So geht es</summary><p>Tippen setzt einen Punkt, wischen malt einen Bereich. Neben dem Körper wischen dreht ihn. Mit zwei Fingern kommst du näher ran.</p></details>`}`}
const koerperBox=h=>`<div class="kb" id="kb"></div><div class="seg eng">${Object.entries(Koerper.SEITEN).map(([k,n])=>`<button data-kd2="${k}">${n}</button>`).join('')}</div><div class="seg eng">${Object.entries(Koerper.SICHTEN).map(([k,n])=>`<button data-ks="${k}">${n}</button>`).join('')}</div>${h}`;
const KB={};let kbVon='';const kbArt=()=>['koerper','rueck'].includes(cur)?'an':'mal';
const kbNeu=s=>{const f=entw();if(!f||!f.st)return;f.st=[...f.st,s];f.lv=Koerper.staerkste(f.st)||f.bm||'';show()},kbDarf=l=>{const f=entw();if(!f.ba&&!f.bm){say('Wähl erst oben, wie stark es ist.');const o=$('farbe');o&&o.scrollIntoView({block:'nearest'});return''}if(Koerper.frei(l)<1){say('Mehr passt nicht drauf. Entferne erst eine Stelle.');return''}return f.ba?{a:f.ba}:{lv:f.bm}};
async function koerperZeigen(){const a=kbArt();try{const k=await(KB[a]??=drei().then(()=>Koerper.make(a=='mal'?{neu:kbNeu,darf:kbDarf,bereit:()=>!!(entw().bm||entw().ba)}:{}))),o=$('kb');if(!o||a!=kbArt())return;if(k.cv.parentNode!=o)o.replaceChildren(k.cv);
  if(a=='an'&&cur=='rueck'){const T=fTage(),v='film'+T.length+T[0].d;if(kbVon!=v){k.zeig(T[fIdx()].st);k.hin(T.flatMap(x=>x.st));kbVon=v}return}
  if(a=='an'&&S.km){const ka=gArt(),T=stellenTage(+S.km,ka),v='km'+S.km+ka;k.gesamt(T,ka);if(kbVon!=v)k.hin(T.flat());kbVon=v;return}
  const L=mitStellen(),l=a=='mal'?entw().st:Koerper.lies(L.find(r=>r.id==S.kk)||L[0]);k.zeig(l);if(a=='an'&&kbVon!=(S.kk||'-'))k.hin(l);kbVon=a=='an'?S.kk||'-':''}
 catch(_){delete KB[a];const o=$('kb');if(!o)return;if(a=='mal'){const f=entw();delete f.st;f.zu=1;kbAus=true;show();say('Der Körper lässt sich hier gerade nicht anzeigen.')}else o.innerHTML='<p>Der Körper lässt sich hier gerade nicht anzeigen.</p>'}}
const liveId=()=>cur=='rueck'?gutId():cur=='test'?Erkunden.RI[S.te.ri].id:S.ex;
// Nach dem Neuaufbau zurück zum selben Knopf, damit Tastatur und Vorlesefunktion die Stelle behalten
const fokus=()=>{const a=document.activeElement;return a&&$('app').contains(a)?[...a.attributes].filter(x=>x.name.startsWith('data-')&&x.name!='data-sure').map(x=>`[${x.name}="${CSS.escape(x.value)}"]`).join(''):''};
const kopf=()=>{const h=$('app').querySelector('h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}};
// Eine ältere Meldung soll auf der nächsten Seite nichts verdecken
const msgWeg=()=>{if(Date.now()-msgT>300)$('msg').textContent=''};
let gezeigt='';const PROF=['mehr','erinnern','musik','symptide','konto','mail','privat'];
let fragte=false;
const mailForm=()=>Anmelden.zeige($('mailform'),{verbinden:true,fertig:()=>{go('konto');say('Verbunden.')}});
// Nur eigene Seiten: „#constructor“ oder „#toString“ aus der Adresse sind keine (V erbt sie von Object)
const kennt=n=>Object.hasOwn(V,n);
// Aufgeklapptes erkennt show() an der Überschrift wieder oder, wenn sie sich ändern kann, an data-kl
const klK=d=>d.dataset.kl||d.firstElementChild.textContent;
// Wer die Übersicht verlässt, findet sie beim nächsten Mal wieder ganz vor. Übung ansehen und die Frage vor dem Start gehören noch dazu
const UMDA=['zeit','auswahl','einheit','uebungen','alle','uebung','gymex','vorher'];
function show(){if(da&&fehltJa()&&cur!='start')cur='einwilligung';else if(cur=='einwilligung')cur='heute';if(cur=='heute'?!umJetzt():!UMDA.includes(cur))S.um=null;const vorGezeigt=gezeigt==cur,fo=fokus(),kl=vorGezeigt?new Map([...$('app').querySelectorAll('details')].map(d=>[klK(d),d.open])):new Map();gezeigt=cur;const wv=$('wisch');if(wv)S.wi=[wv.dataset.ids,wv.scrollLeft];if(da&&cur=='heute')leichter();document.documentElement.dataset.phase=da?phase().heute:'';$('app').innerHTML=(da&&['uebungen','alle','auswahl','uebung','einheit','gym','gymex','erkunden','test'].includes(cur)&&nichtUeben()?nervBox():'')+Heute.spalten((kennt(cur)?V[cur]:V.heute)());fuss();document.title=Heute.titel($('app').querySelector('h1')?.textContent);if(!vorGezeigt){const a=$('app');a.classList.remove('neu');void a.offsetWidth;a.classList.add('neu')}for(const d of $('app').querySelectorAll('details')){const o=kl.get(klK(d));if(o!=null)d.open=o}const wn=$('wisch');if(wn&&S.wi&&S.wi[0]==wn.dataset.ids)wn.scrollLeft=S.wi[1];const m={alle:'uebungen',zeit:'uebungen',uebung:'uebungen',auswahl:'uebungen',koerper:'verlauf',rueck:'verlauf',erkunden:'uebungen',test:'uebungen',gym:'uebungen',gymex:'uebungen',gymrun:'uebungen',einheit:'uebungen',bau:'uebungen'}[cur]||(NN[cur]?cur:PROF.includes(cur)?'':'heute');$('nav').innerHTML=['start','einwilligung'].includes(cur)?'':Object.keys(NN).map(k=>`<button data-go="${k}" ${m==k?'aria-current="page"':''}><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg></span>${NN[k]}</button>`).join('');
 if(cur=='gymrun'&&S.gr)wach(true);else if($('pl').hidden)wach(false);if(fo){const o=$('app').querySelector(fo);o&&o.focus({preventScroll:true})}
 if(cur=='konto'&&!vorGezeigt)ladeWege();if(cur=='mail')mailForm();
 if($('kb'))koerperZeigen();else kbVon='';if($('live')){figur($('live'),liveId());loop()}if($('rast'))gUhr();const fr=fragt();if(fr!=fragte&&cur=='heute')scrollTo(0,0);fragte=fr}
const neuling=()=>!!db.ich().id&&!meta.start;
// Erst ein Nein vom Server zählt. Eine Kopie von früher kennt das Feld noch nicht
const fehltJa=()=>db.ich().einwilligung===false;
function losgeht(){S.st2=false;const neu=neuling();if(neu){put('meta/start',{t:new Date().toISOString()});daten()}go(!neu||phase().gewaehlt?'heute':'phase')}
// Die Adresse nennt auch die Übung oder Einheit (Heute.adresse), damit Neuladen dieselbe Seite zeigt. weg ist der Weg durch die App:
// Ein Knopf, der dorthin führt, wo man herkam, geht im Verlauf zurück. Stimmt die Adresse danach nicht, wird sie ersetzt
let weg=[],ersetzt=false;
const ortSetz=o=>{const k=Object.hasOwn(Heute.ORT_TEIL,o.n)?Heute.ORT_TEIL[o.n]:'';if(!k||!o.id||S[k]==o.id||!Object.hasOwn(k=='ex'?X:R,o.id))return false;S[k]=o.id;return true};
const go=(n,statt)=>{msgWeg();if(n!='phase')S.pw=null;S.ow=false;S.uhr=null;S.ml=null;cur=n;show();scrollTo(0,0);kopf();const a=Heute.adresse(n,S);if(location.hash.slice(1)==a)return;
 if(statt){ersetzt=true;location.replace('#'+a)}else if(Heute.gehtZurueck(weg,a)){history.back();setTimeout(()=>{if(cur==n&&location.hash.slice(1)!=a){ersetzt=true;location.replace('#'+a)}},400)}else location.hash=a};
addEventListener('hashchange',()=>{if(!da)return;const o=Heute.ort(location.hash);let n=o.n||'heute';weg=Heute.schritt(weg,location.hash.slice(1)||'heute',ersetzt);ersetzt=false;if(n=='danach'&&!S.run&&!holOffene())n='heute';if(n=='vorher'&&!S.vst)n='heute';const neu=kennt(n)&&ortSetz(o);if(!kennt(n)||n==cur&&!neu&&$('pl').hidden)return;if(neuling()&&n!='start'){cur='start';return show()}if(!$('pl').hidden)stop();S.pw=null;if(cur!=n)msgWeg();cur=n;show();kopf()});
// Zurück während einer Einheit fragt erst nach
addEventListener('popstate',()=>{if(!$('pl').hidden&&S.hist){S.hist=false;beenden()}});
// Vollbild-Ablauf
let Q=[],qi=0,left=0,end=0,run=false,tick=null,pos=0,target=0,lastS=-1,ac=null,wl=null,raf=0;
// Bildschirm anlassen. Das System löst die Sperre bei jedem App-Wechsel, darum beim Zurückkommen neu holen
const wach=an=>{try{if(!an){wl&&wl.release();wl=null}else if(!wl&&navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>{wl=w;w.addEventListener('release',()=>{if(wl==w)wl=null})},()=>{})}catch(_){}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)versHol();if(!document.hidden&&(!$('pl').hidden?!rausJetzt():cur=='gymrun'&&S.gr))wach(true)});
// Spaziergang (raus): Der Bildschirm darf ausgehen. Android hält die Seite dann an, darum zählt nur die Endzeit. Sie liegt auf dem Gerät,
// falls das System die App beendet, und auf dem Server, der am Ende eine Mitteilung schickt (src/plan.js)
let uhrBis=0;const rausJetzt=()=>{const s=Q[qi];return!!s&&s.k=='up'&&!!X[s.id].raus};
function uhrNeu(){const an=run&&!$('pl').hidden&&rausJetzt(),bis=an?Math.round(end):0;
 // Gleicher Stand, oder das Ende kam bei gesperrtem Handy: Dann nicht absagen, die Mitteilung soll kommen
 if(bis!=uhrBis){const lass=!bis&&document.hidden&&now()>=uhrBis;uhrBis=bis;if(!lass)db.ergaenze('meta/uhr',an?{bis,min:Math.round(Q[qi].s/60)}:{bis:null,min:null})}
 if(rausJetzt()&&S.run)rMerk()}
const rausText=()=>push=='an'?'Du kannst das Handy sperren. Am Ende bekommst du eine Mitteilung.':'Du kannst das Handy sperren, die Zeit läuft weiter. Für ein Signal am Ende schalte im Profil die Erinnerungen ein.';
const still=matchMedia('(prefers-reduced-motion:reduce)');
const tipps=id=>TI[id]||[];
// Gym in einer eigenen Einheit: frei = ohne Uhr, weiter geht es erst mit dem großen Knopf. s ist dann nur ein Richtwert für den Balken
function gBau(e,b){Q.push({...b,k:'prep',s:8,frei:1});if(e.zeit)return Q.push({...b,k:'up',s:e.zeit});const n=gSaetze(e);for(let i=1;i<=n;i++){Q.push(e.halt?{...b,k:'up',s:e.halt,i}:{...b,k:'satz',s:40,i,frei:1});if(i<n)Q.push({...b,k:'rast',s:e.halt?45:90,i})}}
const cueT=s=>{const e=X[s.id];return s.k=='satz'?`Satz ${s.i} von ${e.saetze}`:s.k=='rast'?'Pause':e[s.k]||(e.zeit?'Läuft':'Halten')},kgT=e=>e.last&&e.kg>0?String(e.kg).replace('.',',')+' kg':'';
const subT=s=>{const e=X[s.id];return e.raus?rausText():s.k=='satz'?[e.einheit,e.s&&'pro Seite',kgT(e)].filter(Boolean).join(', '):s.k=='rast'?`Danach Satz ${s.i+1} von ${gSaetze(e)}`:[s.sd,s.i&&`${s.i} von ${e.mal}`].filter(Boolean).join(', ')};
function build(ids){Q=[];ids.forEach((id,n)=>{const e=X[id],b={id,n,of:ids.length};if(e.gym)return gBau(e,b);Q.push({...b,k:'prep',s:8});for(const sd of e.s?['Rechts','Links']:['']){if(sd=='Links')Q.push({...b,k:'sw',s:WECHSEL,sd});if(e.zeit)Q.push({...b,k:'up',s:e.zeit,sd});else for(let i=1;i<=e.mal;i++){Q.push({...b,k:'up',s:e.halt,i,sd});if(i<e.mal||e.we||e.rk)Q.push({...b,k:'dn',s:e.ab,i,sd})}}})}
// Im Büro und unterwegs ist der Ton aus, bis man ihn dort selbst einschaltet
const tonAn=()=>ortJetzt()?!!S.tonOrt:S.ton;
const beep=(f,d)=>{if(!tonAn()||!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.25,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(_){}};
// Stimme getrennt vom Ton: Musik und Töne laufen weiter. Gilt nur für dieses Gerät und bleibt gemerkt
const STK='unslip-stimme';let stimme=true;try{stimme=localStorage.getItem(STK)!='aus'}catch(_){}
const setzStimme=an=>{stimme=an;try{an?localStorage.removeItem(STK):localStorage.setItem(STK,'aus');if(!an)speechSynthesis.cancel()}catch(_){}ton()};
const sag=t=>{if(!tonAn()||!stimme)return;try{const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';speechSynthesis.cancel();speechSynthesis.speak(u)}catch(_){}};
// Musik läuft nur, während die Einheit läuft und der Ton an ist. Nie an Orten ohne Ton, am Abend oder beim Test
const musik=()=>{const an=run&&!$('pl').hidden&&S.ton&&!ortJetzt()&&!!S.run&&!['abend','test'].includes(S.run.r)&&Musik.an();if(an){const o=$('pmu');if(o)o.hidden=true}Musik.soll(an,musikFehlt)};
function musikFehlt(a){const o=$('pmu');if(!o||$('pl').hidden)return;o.innerHTML=`<span>${Musik.TEXT[a]}</span>${a=='geraet'?'<button data-mauf>Spotify öffnen</button>':''}`;o.hidden=false}
// Vor dem Start kurz fragen, wie es ist. Überspringen geht immer, und wer es gerade erst eingetragen hat, wird nicht nochmal gefragt.
// Die Seite verlässt man über die Zurück-Geste des Browsers, damit sie nach der Einheit nicht im Verlauf liegt
const FRISCH=Heute.FRISCH,frag=(ids,f)=>{const l=last();if(l&&now()-T(l)<FRISCH)return f();S.vs={};S.vst={ids,f,von:cur};go('vorher')};
async function vorWeg(f){const v=S.vst;S.vst=null;await new Promise(r=>{addEventListener('hashchange',r,{once:true});setTimeout(r,1500);history.back()});if(cur=='vorher'){cur=v.von;show()}if(f)f()}
const PA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="';
function play(r,ids,ab){if(!ids.length)return;S.um=null;$('msg').textContent='';S.run={r,ids,voll:{},getan:[],sprung:{},...(Eigen.ist(r)?{rn:rName(r)}:{}),...(ab||{})};try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume()}catch(_){}
 try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();p&&p.catch(()=>{})}catch(_){}
 if(!S.hist){history.pushState({runde:1},'');S.hist=true}
 build(ids);const mitten=ab&&(ab.bis||ab.rest!=null);qi=ab?Math.max(0,Q.findIndex(x=>x.n==ab.n&&(!mitten||x.k=='up'))):0;pos=0;$('pl').hidden=false;$('app').inert=$('nav').inert=true;
 $('pl').innerHTML=`<div class="ob"><div class="bar" id="pb">${ids.map(()=>'<i><b style="width:0"></b></i>').join('')}</div><div class="ph"><div><h1 id="pn"></h1><span id="pc"></span></div><button id="pst" role="switch" aria-label="Stimme"></button><button id="pt" role="switch" aria-label="Ton und Musik"></button></div><div id="pmu" role="status" hidden></div><div id="pf"></div><div class="cue" id="pq" aria-live="polite"></div><div class="num" id="ps"></div><div class="sub" id="pr"></div><div class="tip" id="ptip"></div><div id="pnx"></div></div><div class="ctl"><button id="pv" aria-label="Vorige Übung">${PA}M18 5v14L8 12zM5 5h2v14H5z"/></svg></button><button id="pp"></button><button id="px">${PA}M6 6h12v12H6z"/></svg><span>Beenden</span></button><button id="pw" aria-label="Nächste Übung">${PA}M6 5v14l10-7zM17 5h2v14h-2z"/></svg></button></div><button class="leg" id="pl2">Zieht ins Bein, Übung abbrechen</button><div id="pfr" role="alertdialog" hidden></div>`;
 ton();resume();step(!mitten?null:ab.bis?(ab.bis-now())/1000:ab.rest);$('pp').focus({preventScroll:true});clearInterval(tick);tick=setInterval(beat,100);loop()}
const ton=()=>{const a=tonAn(),o=$('pst');o.disabled=!a;o.setAttribute('aria-checked',a&&stimme);$('pt').setAttribute('aria-checked',a);o.innerHTML=PA+'M4 5h16v11h-9l-4 4v-4H4z'+(a&&stimme?'M8 9h8M8 12h5':'M9.5 8l5 5M14.5 8l-5 5')+'" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';$('pt').innerHTML=PA+(tonAn()?'M4 9v6h4l5 4V5L8 9zM16 8q3 4 0 8':'M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6')+'" stroke="currentColor" stroke-width="2"/></svg>'};
// Beenden und Abbrechen fragen nach, damit ein Fehltipp keine Einheit kostet. Solange die Frage offen ist, steht alles still
function frageAuf(titel,rest){if(run){run=false;ppZeig();musik();uhrNeu()}
 const o=$('pfr');o.setAttribute('aria-label',titel);o.innerHTML=`<b>${titel}</b>${rest}`;o.hidden=false;(o.querySelector('[data-pr="weiter"]')||o.querySelector('button')).focus()}
function beenden(){
 // Früher zurück vom Spaziergang: Ab der Hälfte zählt er, mit der Zeit, die es wirklich war
 if(rausJetzt()&&left<Q[qi].s/2){S.run.fehlt=Math.max(0,left);if(!S.run.getan.includes(Q[qi].id))S.run.getan.push(Q[qi].id)}
 // Verwerfen ist der leise Knopf und liegt nie ganz unten, wo der Daumen ruht (Issue 34): Dort steht, was nichts kostet
 const ende=S.run.getan.length&&S.run.r!='test',weg='<button class="rand" data-pr="weg">Verwerfen</button>',w='<button data-pr="weiter">Weitermachen</button>';
 frageAuf('Einheit beenden?',ende?w+weg+'<button data-pr="ende">Beenden und eintragen</button>':weg+w)}
// Weitermachen liegt unten, wo eben noch der Abbrechen-Knopf war: Ein doppelter Tipp bricht so nichts ab
function abbrechen(){const test=S.run.r=='test';frageAuf(`${test?'Test':'Übung'} wirklich abbrechen?`,`${test?'':'<p>Die Einheit endet dann, und ich schlage die Übung 7 Tage lang nicht vor.</p>'}<button data-pr="halt">Ja, abbrechen</button><button data-pr="weiter">Weitermachen</button>`)}
const statt=()=>{const h=S.hist;S.hist=false;return h};
function fertigRunde(halt){stop();if(sichere(halt))return go('danach',statt());say('Keine Übung gemacht, nichts gespeichert.');go('heute',statt())}
// rest: Sekunden, wenn es mitten in einem Spaziergang weitergeht
function step(rest){const s=Q[qi];if(!s)return fertigRunde();if(s.k=='prep'||s.k=='sw')rMerk();const e=X[s.id];left=s.frei?Infinity:rest??s.s;end=now()+left*1000;lastS=-1;target=s.k=='up'?1:0;ppZeig();
 $('pl').className=({prep:'',satz:'up',rast:'dn'})[s.k]??s.k;$('pn').textContent=e.n;$('pc').textContent=`Übung ${s.n+1} von ${s.of}${s.sd?', '+(s.sd=='Links'?'linke':'rechte')+' Seite':''}`;danachBox(s);figur($('pf'),s.id);
 $('pf').classList.remove('neu');if(s.k=='sw'){void $('pf').offsetWidth;$('pf').classList.add('neu')}$('pq').textContent=s.k=='prep'?(s.n?'Als Nächstes':'Mach dich bereit'):s.k=='sw'?'Andere Seite':cueT(s);$('pr').textContent=s.k=='prep'?e.how:s.k=='sw'?'Jetzt links. Lass dir Zeit beim Umlagern.':subT(s);
 const ti=tipps(s.id);$('ptip').hidden=s.k=='prep'||!ti.length;$('ptip').textContent=ti[s.i?(s.i-1)%ti.length:0]||'';
 beep(s.k=='up'||s.k=='satz'?880:s.k=='dn'?520:660,.35);if(s.k=='sw')setTimeout(()=>beep(880,.35),250);sag(s.k=='prep'?(s.n?'Als Nächstes: ':'')+e.n+(e.s&&!e.gym?', rechte Seite':'')+(ti[0]?'. '+ti[0]:''):s.k=='sw'?'Andere Seite. Jetzt links. '+(ti[0]||''):cueT(s)+(s.k=='satz'?`, ${e.mal} ${e.einheit||'Mal'}${e.s?' pro Seite':''}`:''));paint();wach(!rausJetzt());uhrNeu()}
// Vorschau, damit man sich schon auf die nächste Position einstellen kann
let nx='';function danachBox(s){const e=X[s.id],seite=e.s&&!e.gym&&s.sd!='Links',id=seite?s.id:S.run.ids[s.n+1],k=s.n+'/'+s.of+seite;if(k==nx&&$('pnx').firstChild)return;nx=k;$('pnx').hidden=s.of<2&&!(e.s&&!e.gym);$('pnx').classList.toggle('seite',!!seite);$('pnx').innerHTML=id?`${img(id)}<span><small>Danach</small>${seite?'Andere Seite, links':X[id].n}</span>`:'<span>Letzte Übung</span>'}
function paint(){const s=Q[qi];if(!s)return;if(s.frei)$('ps').textContent=s.k=='satz'?X[s.id].mal+'×':'';const n=s.frei?-1:Math.max(0,Math.ceil(left));if(n!=lastS&&!s.frei){lastS=n;if(X[s.id].zeit&&s.k=='up'&&n==Math.floor(s.s/2)&&tipps(s.id)[1])$('ptip').textContent=tipps(s.id)[1];$('ps').textContent=n>=60?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):n;$('ps').classList.toggle('lang',n>=600);if(n<=3&&n>0&&s.s>5&&run)beep(660,.1)}
 const o=Q.filter(x=>x.n==s.n),tot=o.reduce((a,x)=>a+x.s,0),dn=o.slice(0,o.indexOf(s)).reduce((a,x)=>a+x.s,0)+(s.frei?0:s.s-left);[...$('pb').children].forEach((b,i)=>b.firstChild.style.width=(i<s.n?100:i>s.n?0:dn/tot*100)+'%')}
function beat(){if(!run)return;left=(end-now())/1000;if(left<=0)weiter();else paint()}
function weiter(){const s=Q[qi++],g=S.run;if(['up','satz'].includes(s.k)&&!g.getan.includes(s.id))g.getan.push(s.id);if((!Q[qi]||Q[qi].n!=s.n)&&!g.sprung[s.n])g.voll[s.id]=Steigern.dosis(X[s.id]);
 // Endet der Spaziergang in der Tasche, wartet die nächste Übung, bis man wieder da ist
 const wart=X[s.id].raus&&Q[qi]&&document.hidden;if(X[s.id].raus)beep(880,.6);step();if(wart){run=false;ppZeig();musik()}}
const loop=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(anim)};let shownP='';
function anim(){const pl=!$('pl').hidden,s=pl?Q[qi]:null,id=pl?s&&s.id:$('live')?liveId():null;if(!id||!F)return;let l=false;
 if(pl){l=s.sd=='Links';if(s.k=='satz'&&!still.matches){if(run)pos=Math.min(1,Math.max(0,.5-Math.cos(now()/1100)*.9))}else if(s.k=='sw'&&!still.matches){if(run)pos=Math.min(1,Math.max(0,.5-Math.cos((s.s-left)*1.6)*.9))}else if((Figur.rund(id)||Figur.sprung(id,0)!=null)&&['up','dn'].includes(s.k)&&!still.matches){const r=(end-now())/1000,t=s.s-r;if(run)pos=Math.min(1,Math.max(0,Figur.rund(id)?(s.k=='up'?t:r)/s.s:s.k=='up'?Figur.sprung(id,t):0))}else if(Figur.loop(id)&&s.k=='up'&&!still.matches){if(run)pos=(1-Math.cos(now()/420*Figur.loop(id)))/2}else pos=still.matches?(Figur.rund(id)&&s.k!='prep'?.4:target):pos+(target-pos)*(id=='atmen'?.02:.08)}
 else pos=still.matches?(Figur.rund(id)?.4:1):Figur.sprung(id,0)!=null?Figur.sprung(id,now()/1000%3.5):Figur.loop(id)?(1-Math.cos(now()/420*Figur.loop(id)))/2:Math.min(1,Math.max(0,.5-Math.cos(now()/1100)*.9));
 const k=id+pos.toFixed(3)+l+cv.clientWidth+'x'+cv.clientHeight;if(k!=shownP){shownP=k;if(cur=='rueck'&&$('ln')&&$('ln').textContent!=X[id].n)$('ln').textContent=X[id].n;F.pose(id,pos,l)}raf=requestAnimationFrame(anim)}
function stop(){run=false;clearInterval(tick);$('pl').hidden=true;musik();uhrNeu();$('app').inert=$('nav').inert=false;try{speechSynthesis.cancel()}catch(_){}wach(false);try{document.fullscreenElement&&document.exitFullscreen().catch(()=>{})}catch(_){}}
const ppZeig=()=>$('pp').innerHTML=Q[qi]&&Q[qi].frei&&run?PA+`M5 12l5 5 9-10" fill="none" stroke="currentColor" stroke-width="3"/></svg><span>${Q[qi].k=='prep'?'Los':'Fertig'}</span>`:PA+(run?'M6 5h4v14H6zM14 5h4v14h-4z':'M7 4v16l13-8z')+`"/></svg><span>${run?'Pause':'Weiter'}</span>`;
const resume=()=>{run=true;if(S.run)delete S.run.fehlt;ppZeig();musik()};
const jump=d=>{const g=S.run,s=Q[qi];if(d>0){g.sprung[s.n]=1;if(s.k=='up'&&left<s.s/2&&!g.getan.includes(s.id))g.getan.push(s.id)}const f=n=>Q.findIndex(x=>x.n==n),n=Q[qi].n,w=d>0?Q.findIndex((x,i)=>i>qi&&x.n==n&&x.k=='sw'):-1,i=w<0?f(n+d):w;if(d<0&&(i<0||qi>f(n)+1))qi=f(n);else qi=i<0?Q.length:i;if(d<0&&Q[qi])delete g.sprung[Q[qi].n];resume();step()};
const tog=(a,k)=>a.includes(k)?a.filter(x=>x!=k):[...a,k];
// toggle steigt nicht auf, deshalb beim Einfangen
document.addEventListener('toggle',e=>{const k=e.target.dataset?.absn;if(k&&e.target.isConnected)zuMerk(k,e.target.open)},true);
document.addEventListener('input',e=>{if(e.target.id=='dau'){S.dz=Dauer.STUFEN[e.target.value];dZeig()}if(e.target.id=='bn'&&S.bau)S.bau.n=e.target.value;if(e.target.id=='fr'){filmHalt();filmTag(+e.target.value)}if(e.target.dataset.txt)S.txt[e.target.dataset.txt]=e.target.value});
// Wischen auf einer Übung in der Übersicht. Senkrecht scrollt weiter der Browser (touch-action:pan-y), er bricht die Geste dann selbst ab.
// Am Bildschirmrand gehört das Wischen der Zurück-Geste von Android. Die Maus nimmt den Knopf
let wg=null;const RAND=24;
document.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;wg=null;const v=e.target.closest?.('.wzv');if(!v||e.pointerType=='mouse'||e.clientX<RAND||e.clientX>innerWidth-RAND)return;const w=v.parentNode;wg={w,v,id:e.pointerId,x:e.clientX,y:e.clientY,ab:(+w.dataset.auf||0)*(w.clientWidth-56),d:0}});
document.addEventListener('pointermove',e=>{const g=wg;if(!g||e.pointerId!=g.id)return;const x=e.clientX-g.x;if(!g.an){if(Math.abs(x)<10||Math.abs(x)<=Math.abs(e.clientY-g.y))return;g.an=true;g.w.classList.add('zieh')}
 g.d=x;const z=g.ab+x;g.w.dataset.seite=z>0?1:-1;g.v.style.transform=`translateX(${z}px)`});
document.addEventListener('pointerup',e=>{const g=wg;if(!g||e.pointerId!=g.id)return;wg=null;if(!g.an)return;const war=+g.w.dataset.auf||0;wzAuf(g.w,war?(Math.sign(g.d)==-war&&Math.abs(g.d)>40?0:war):Math.abs(g.d)>64?Math.sign(g.d):0)});
document.addEventListener('pointercancel',e=>{const g=wg;if(!g||e.pointerId!=g.id)return;wg=null;if(g.an)wzAuf(g.w,+g.w.dataset.auf||0)});
// Lange halten hebt eine Zeile an, dann lässt sie sich verschieben. Wer vorher scrollt oder wischt, meint etwas anderes. z.r sind die Plätze beim Anheben,
// z.n ist der Platz, an dem die Zeile gerade landen würde. Ist sie angehoben, darf der Browser nicht mehr scrollen: Das geht nur über touchmove
let zg=null,zugZeit=-1e9;const HALT=400;
function zugAus(){const z=zg;zg=null;if(!z)return;clearTimeout(z.t);cancelAnimationFrame(z.raf);if(z.an){for(const o of z.l)o.style.transform='';z.w.classList.remove('heb');z.w.parentNode?.classList.remove('ordnet')}if(z.neu)live()}
function zugAn(){const z=zg;if(!z)return;if(!z.w.isConnected||z.w.dataset.auf||$('app').querySelectorAll('.wz').length<2)return zugAus();
 wg=null;wzAuf();z.an=true;z.l=[...z.w.parentNode.children].filter(o=>o.matches('.wz'));z.r=z.l.map(o=>{const r=o.getBoundingClientRect();return{o:r.top+scrollY,h:r.height}});z.i=z.n=z.l.indexOf(z.w);z.ab=z.y;z.y0=z.y+scrollY;z.w.classList.add('heb');z.w.parentNode.classList.add('ordnet');try{navigator.vibrate?.(10)}catch(_){}zugLauf()}
function zugZeig(){const z=zg,m=z.r[z.i],e=z.r[z.r.length-1],d=Math.max(z.r[0].o-m.o,Math.min(e.o+e.h-m.o-m.h,z.y+scrollY-z.y0));z.n=z.i;
 z.l.forEach((o,k)=>{if(k==z.i)return;const mitte=z.r[k].o+z.r[k].h/2,s=k<z.i&&m.o+d<mitte?1:k>z.i&&m.o+m.h+d>mitte?-1:0;z.n-=s;o.style.transform=s?`translateY(${s*(m.h+8)}px)`:''});z.w.style.transform=`translateY(${d}px)`}
// Am oberen und unteren Rand läuft die Seite mit, sonst käme man in langen Listen nicht weit
function zugLauf(){const z=zg;if(!z||!z.an)return;if(!z.w.isConnected)return zugAus();const u=innerHeight-150,v=z.y<90&&z.y<z.ab-4?(z.y-90)/8:z.y>u&&z.y>z.ab+4?(z.y-u)/8:0;if(v){scrollBy(0,v);zugZeig()}z.raf=requestAnimationFrame(zugLauf)}
document.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;zugAus();const w=e.target.closest?.('.wzv')?.parentNode;if(!w||e.button||nichtUeben())return;zg={w,id:e.pointerId,x:e.clientX,y:e.clientY,t:setTimeout(zugAn,HALT)}});
document.addEventListener('pointermove',e=>{const z=zg;if(!z||e.pointerId!=z.id)return;if(z.an){z.y=e.clientY;zugZeig()}else if(Math.hypot(e.clientX-z.x,e.clientY-z.y)>=10)zugAus()});
document.addEventListener('pointerup',e=>{const z=zg;if(!z||e.pointerId!=z.id)return;const neu=z.neu;z.neu=false;zugAus();if(!z.an)return;zugZeit=performance.now();const id=o=>o.querySelector('[data-umweg]').dataset.umweg;if(z.n!=z.i&&z.w.isConnected)umOrdne(id(z.w),id(z.l[z.n]),z.n>z.i);else if(neu)live()});
document.addEventListener('pointercancel',e=>{if(zg&&e.pointerId==zg.id)zugAus()});
document.addEventListener('touchmove',e=>{if(zg&&zg.an&&e.cancelable)e.preventDefault()},{passive:false});
for(const n of['contextmenu','dragstart'])document.addEventListener(n,e=>{if(zg&&e.target.closest?.('.wzv'))e.preventDefault()});
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&zg&&zg.an)return zugAus();const w=e.key=='Escape'&&$('app').querySelector('.wz[data-auf]:not([data-auf=""])');if(w){wzAuf();w.querySelector('.wzm').focus({preventScroll:true})}});
document.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const D=b.dataset,t=new Date().toISOString(),wz=b.closest('.wz');
 // Das Loslassen nach dem Verschieben ist kein Tippen
 if(wz&&performance.now()-zugZeit<300)return;
 if(wz&&('wzm'in D||wz.dataset.auf&&b.closest('.wzv')))return wzAuf(wz,wz.dataset.auf?0:-1);if(D.umweg||D.umneu)return umTu(D.umweg||D.umneu,!!D.umneu);if(D.umhoch||D.umrunter)return umSchritt(D.umhoch||D.umrunter,D.umhoch?-1:1);
 if(b.id=='pp'){if(run&&Q[qi]&&Q[qi].frei)weiter();else if(run){run=false;ppZeig();musik();uhrNeu()}else{end=now()+left*1000;resume();uhrNeu()}}
 else if(b.id=='pw')jump(1);else if(b.id=='pv')jump(-1);else if(b.id=='px')beenden();
 else if(D.pr){$('pfr').hidden=true;if(D.pr=='weiter'){if(!S.hist){history.pushState({runde:1},'');S.hist=true}end=now()+left*1000;resume();uhrNeu();$('pp').focus({preventScroll:true})}else if(D.pr=='halt')fertigRunde(Q[qi].id);else if(D.pr=='ende')fertigRunde();else{stop();rMerk();rVerwirf();S.run=null;if(statt())history.back();show()}}
 else if(D.rl){const o=rLauf();if(!o)return show();if(D.rl=='weiter')rWeiter(o);else{S.run={...o};if(D.rl=='ende'&&sichere())go('danach');else{S.run=null;rVerwirf();show()}}}
 else if('offen'in D){if(holOffene())go('danach');else show()}
 else if(D.undo){db.loesche(D.undo);say('Rückgängig gemacht.');show()}
 else if(b.id=='pst')setzStimme(!stimme);
 else if(b.id=='pt'){if(ortJetzt())S.tonOrt=!S.tonOrt;else S.ton=!S.ton;if(!tonAn())try{speechSynthesis.cancel()}catch(_){}ton();musik()}
 else if('mauf'in D){if(run){run=false;ppZeig();musik()}$('pmu').hidden=true;window.open(Musik.link(),'_blank','noopener')}
 else if(b.id=='pl2')abbrechen();
 else if(D.go=='abend'){S.um=null;S.neu=false;S.r='abend';S.av=cur;go('auswahl')}else if(D.go){S.neu=false;if(D.go=='phase')S.phVon=cur=='mehr'?'mehr':'heute';if(D.go=='mehr'&&!PROF.includes(cur))S.pvon=cur;if(D.go=='nacht'&&S.na.id){S.na={pos:[]};S.txt.na=''}go(D.go);if(D.go=='rueck'){S.rs='';S.fi=null;holeTipps()}}else if('zeit'in D){S.um=null;S.zt=D.zeit?{r:D.zeit}:{p:phase().p};go('zeit')}else if(D.zp){S.zt={p:D.zp};show()}else if('zlos'in D){const b=D.zlos?dFrei({p:phase().p}):dUm(dFrei());nichtUeben()||!b.ids.length?show():dStart(b.r,b)}
 else if(D.play&&'wie'in D){const l=last(),bb=dUm(dHeute(D.play));
  // Kam inzwischen ein anderer Eintrag oder eine Warnung an (Abgleich, während eine Notiz offen war), zeigt „Heute“ erst den neuen Stand
  if(!l||Heute.marke(l,lvl(l),RE[reach(l)??0])!=D.wie||nichtUeben()){show();return say('Dein letzter Eintrag hat sich geändert. Schau kurz drauf.')}
  if(!Heute.wieEben({alter:now()-T(l),lv:lvl(l),weit:l.erbt?null:reach(l),stellen:Koerper.lies(l),ids:bb.ids,sanfte:SANFT}))return dStart(D.play,bb);
  // Der ausdrückliche Tipp speichert einen neuen Eintrag mit denselben Werten, dann startet die Einheit ohne weitere Frage
  b.disabled=true;if(!await put('log/'+nid(),Heute.kopie(l,lvl(l),RE[reach(l)??0],t),'Gespeichert.',1)){b.disabled=false;return}
  // Kam die Warnung während des Speicherns, zeigt „Heute“ sie statt der Einheit
  if(nichtUeben())return show();dLos(D.play,bb)}
 else if(D.play&&'dauer'in D)nichtUeben()?show():dStart(D.play,dUm(dHeute(D.play)));else if(D.play){const ids='nur'in D?rX(D.play):'ganz'in D?R[D.play].x:umIds(rU(D.play));const u=ids.length?ids:['gehen'],los=()=>play(D.play,u);cur=='akut'?los():frag(u,los)}
 else if('oplay'in D){const o=ortJetzt();if(o&&D.oplay=='dauer'){const b=dUm(dOrt());b.ids.length&&!nichtUeben()?dStart(o,b):show()}else if(o){const u=D.oplay=='ganz'?Ort.ORTE[o].x:D.oplay=='ruhig'?Ort.ORTE[o].ruhig.filter(x=>!pausen()[x]):ortPlan().jetzt;D.oplay=='ruhig'?play(o,u):u.length&&frag(u,()=>play(o,u))}else show()}
 else if(D.eauf){S.um=null;S.e=D.eauf;go('einheit')}
 else if('eplay'in D){const x=R[S.e]&&!nichtUeben()?umIds(R[S.e].x):[],ids=D.eplay=='nur'?ePruef(x).gehen:x;r=S.e;ids.length?frag(ids,()=>play(r,ids)):show()}
 else if('bau'in D){const r=R[D.bau]?D.bau:'',alt=r&&Eigen.ist(r);if(!alt&&eigene().length>=Eigen.MAX)return say(`Mehr als ${Eigen.MAX} eigene Einheiten gehen nicht. Lösch erst eine.`);
  const n=r?alt?R[r].n:Eigen.name(R[r].n+', angepasst'):'',x=r?[...R[r].x].slice(0,Eigen.MAXX):D.mitx?[D.mitx]:[];S.bau={id:alt?r:'',n,x,alt:JSON.stringify([n,x]),zu:cur=='uebung'||cur=='gymex'?cur:alt?'einheit':r?'auswahl':'uebungen'};go('bau')}
 else if('bzu'in D){const o=S.bau;if(!o||JSON.stringify([o.n,o.x])==o.alt||sicher(b,'Ohne Speichern zurück?')){S.bau=null;go(o?o.zu:'uebungen')}}
 else if(D.bx){const o=S.bau,y=b.getBoundingClientRect().top;if(!o.x.includes(D.bx)&&o.x.length>=Eigen.MAXX)return say(`Mehr als ${Eigen.MAXX} Übungen passen nicht in eine Einheit.`);o.x=tog(o.x,D.bx);const i=[...document.querySelectorAll(`[data-bx="${D.bx}"]`)].indexOf(b);show();const n=document.querySelectorAll(`[data-bx="${D.bx}"]`)[i];if(n){scrollBy(0,n.getBoundingClientRect().top-y);n.focus({preventScroll:true})}}
 else if(D.bh){const[i,d]=D.bh.split(',').map(Number),x=S.bau.x,y=scrollY;[x[i],x[i+d]]=[x[i+d],x[i]];show();scrollTo(0,y);const n=document.querySelector(`[data-bh="${i+d},${d}"]`),m=n&&n.disabled?document.querySelector(`[data-bh="${i+d},${-d}"]`):n;m&&m.focus({preventScroll:true})}
 else if(D.bw){const y=scrollY;S.bau.x.splice(+D.bw,1);show();scrollTo(0,y)}
 else if('bsave'in D){const o=S.bau,id=o.id||Eigen.VOR+nid();if(!o.x.length)return;db.ergaenze('meta/einheiten',{[id]:{n:Eigen.name(o.n),x:o.x,...(o.id?{}:{t})}});S.bau=null;S.e=id;go('einheit',true);say('Einheit gespeichert.')}
 else if('bdel'in D){if(sicher(b,'Wirklich löschen? Dein Verlauf bleibt')){db.ergaenze('meta/einheiten',{[S.bau.id]:null});S.bau=null;go('uebungen',true);say('Einheit gelöscht.')}}
 else if(D.ein){const id=S.ex,r=D.ein,x=R[r].x,y=scrollY;if(x.length==1&&x[0]==id)return say('Das ist die einzige Übung darin. Lösch dafür die ganze Einheit.');if(!x.includes(id)&&x.length>=Eigen.MAXX)return say(`Mehr als ${Eigen.MAXX} Übungen passen nicht in eine Einheit.`);db.ergaenze('meta/einheiten',{[r]:{x:tog(x,id)}});say(x.includes(id)?`Aus „${R[r].n}“ entfernt.`:`Zu „${R[r].n}“ hinzugefügt.`);show();scrollTo(0,y)}
 else if('ortauf'in D){S.ow=!S.ow;show()}
 else if('ort'in D){S.tonOrt=S.ow=false;const y=scrollY;await put('meta/ort',Ort.waehle(D.ort));if('heim'in D)return go('heute');show();scrollTo(0,y);const n=document.querySelector('[data-ortauf]');n&&n.focus({preventScroll:true})}
 else if(D.one){const u=[D.one];frag(u,()=>play('',u))}
 else if(D.vor&&S.vst){const f=S.vs,v=S.vst;if(D.vor=='zu')return vorWeg();if(D.vor=='skip')return vorWeg(v.f);
  b.disabled=true;if(!await put('log/'+nid(),schmerz(f,t),'Gespeichert.',1)){b.disabled=false;return}
  // Taub oder schwach neu angegeben: erst die Nachfrage auf „Heute“, sonst starten
  vorWeg(D.vor=='heute'||nichtUeben()?()=>go('heute',statt()):v.f)}
 else if(D.vl){S.vs.lv=D.vl;show()}
 else if(D.gut){const an=gutIds().includes(D.gut),y=scrollY;db.ergaenze('meta/gut',{[D.gut]:an?null:t});show();scrollTo(0,y)}
 else if(D.q){S.q.lv=D.q;show()}
 else if('neu'in D){S.neu=true;S.alt=null;S.q={};go('heute')}
 else if('aend'in D){const l=last();if(!l)return show();const lv=lvl(l),st=Koerper.lies(l);S.neu=true;S.alt={q:l.q||[l.id],t:l.t};S.q={lv,bm:lv,reach:lv=='keine'?'':RE[reach(l)??0],...(st.length?{st}:{})};go('heute')}
 else if('nab'in D){S.neu=false;S.alt=null;S.q={};go('heute')}
 else if('balle'in D){const f=entw();f.st=f.st.map(s=>s.a?s:{...s,lv:f.bm});f.lv=f.bm;show()}
 else if(D.r){S.um=null;S.r=D.r;S.av=cur=='auswahl'?S.av||'uebungen':cur=='alle'?'alle':'uebungen';go('auswahl')}else if(D.ex){S.ex=D.ex;S.von=cur;go('uebung')}
 else if(D.st){const[k,d]=D.st.split(','),e=X[S.ex];vonHand(S.ex,k,Math.max(e.raus?300:k=='zeit'?15:1,Math.min(e.raus?2400:k=='zeit'?600:k=='mal'?20:60,e[k]+ +d)),k!='ab'&&+d>0);const y=scrollY;show();scrollTo(0,y)}
 else if('mv'in D){b.disabled=true;await put('log/'+nid(),{kind:'move',t},'Gezählt.');b.disabled=false}
 else if(D.mvx){db.loesche('log/'+D.mvx);say('Rückgängig gemacht.')}
 else if('kz'in D){const f=entw(),y=scrollY;if(D.kz){delete f.st;delete f.auf;f.zu=1}else{if(f.lv=='keine')f.lv='';f.st=[];f.bm=f.lv}show();const o=$('kf')||$('farbe');D.kz?scrollTo(0,y):o&&o.scrollIntoView()}
 else if(D.bm){const f=entw();f.bm=D.bm;if(D.bm=='keine')f.st=f.st.filter(s=>s.a);else f.ba='';if(!weh(f))f.lv=D.bm;msgWeg();show()}
 else if('ba'in D){const f=entw();f.ba=f.bm=='keine'&&f.ba==D.ba?'':D.ba;msgWeg();show()}
 else if(D.nf){const n=nerv();await put('log/'+nid(),{kind:'nerv',t,was:{nein:[],beides:['taub','schwach']}[D.nf]||[D.nf],...(D.nf=='nein'?{neu:false}:{}),zug:n.zug,lv:n.lv});show()}
 else if(D.nn){const n=nerv();await put('log/'+(n.id||nid()),{kind:'nerv',t,was:n.was,neu:D.nn=='ja',tief:n.tief,zug:n.zug,lv:n.lv},D.nn=='ja'?'':'Gespeichert. Wurde es noch nie untersucht, sprich es in deiner Praxis an.');show()}
 else if(D.ne){const n=nerv();await put('log/'+nid(),{kind:'nerv',t,was:n.was,neu:false,ende:D.ne,tief:n.tief,zug:n.zug,lv:n.lv},'Gespeichert.');show()}
 else if(D.kd2||D.ks){const k=await KB[kbArt()];k&&(D.ks?k.sicht(D.ks):k.dreh(D.kd2))}
 else if(D.kweg){const f=entw();f.st=f.st.filter((_,i)=>i!=D.kweg);f.lv=Koerper.staerkste(f.st)||f.bm||'';show()}else if('kauf'in D){entw().auf=1;show()}else if(D.kweit){entw().reach=D.kweit;show()}
 else if('zr'in D){S.km=D.zr;S.ka='';if(cur=='koerper')show();else go('koerper')}
 else if('ka'in D){S.ka=D.ka;show()}
 else if('kk'in D){S.kk=D.kk;S.km='';if(cur=='koerper')show();else go('koerper')}
 else if('ksave'in D){b.disabled=true;const o=S.alt?berichtigt(S.q,t):schmerz(S.q,t);if(!o){say('Diesen Eintrag gibt es nicht mehr.');b.disabled=false;return}if(await(S.alt?put('log/'+S.alt.q[0],o,'Geändert.'):put('log/'+nid(),o,'Gespeichert.',1))){S.q={};S.alt=null;S.neu=false;go('heute')}else b.disabled=false}
 else if('nz'in D){S.nz=!S.nz;show();const o=document.querySelector('[data-txt=nz]');o&&o.focus()}
 else if('nzs'in D){if(!text('nz'))return say('Schreib erst etwas in das Feld.');await put('log/'+nid(),{kind:'note',t,note:text('nz')},'Notiz gespeichert.');S.txt.nz='';S.nz=false;show()}
 else if(D.np){S.na.pos=tog(S.na.pos,D.np);show()}else if(D.nl){S.na.lv=D.nl;show()}
 else if(D.nacht){const r=rows.find(x=>x.id==D.nacht);if(!r)return show();const st=Koerper.lies(r);S.na={id:r.id,lv:r.level,bm:r.level,pos:[...(r.pos||[])],...(r.reach?{reach:r.reach}:{}),...(st.length?{st}:{})};S.txt.na=r.note||'';go('nacht')}
 else if('tagauf'in D){const y=scrollY;S.tagAuf=true;show();scrollTo(0,y)}
 else if(D.tagzu){S.kal=null;go('verlauf');const o=document.querySelector(`.log [data-x="${D.tagzu}"]`);o&&o.scrollIntoView({block:'center'})}
 else if('nsave'in D){b.disabled=true;const war=S.na.id&&rows.find(r=>r.id==S.na.id);if(war){const{id,stellen,krib,reach:_,note,level,...rest}=war;await put('log/'+id,{...rest,level:S.na.lv,pos:S.na.pos,...amK(S.na),...(text('na')?{note:text('na')}:{}),korr:t},'Geändert.');S.na={pos:[]};S.txt.na='';go('heute')}else if(await put('log/'+nid(),{kind:'night',t,level:S.na.lv,pos:S.na.pos,...amK(S.na),...(text('na')?{note:text('na')}:{})},'Nacht gespeichert.',1)){S.na={pos:[]};S.txt.na='';go('heute')}else b.disabled=false}
 else if(D.fl){S.fb.lv=D.fl;show()}else if(D.fd){S.fb.dir=D.fd;show()}else if(D.fa){S.fb.last=D.fa;show()}
 else if(D.hoch){const id=D.hoch,s=stand(id);if(s.art=='hoch'){merkeDosis({[id]:s.neu},{[id]:{t,hoch:t}});say('Gespeichert. Wenn es nicht guttut, geht es von selbst zurück.')}show()}
 else if(D.hochnein){db.ergaenze('meta/steigern',{[D.hochnein]:{nein:t}});say('Gut, es bleibt so. Ich frage frühestens in einer Woche wieder.');show()}
 else if('infook'in D){db.ergaenze('meta/steigern',{info:null});show()}
 else if(D.test){S.te={ri:D.test};S.txt.fb='';go('test')}
 else if(D.tl){S.te.lv=D.tl;S.te.reach=D.tl=='keine'?'ruecken':'';show()}else if(D.tr){S.te.reach=D.tr;show()}
 else if('tneu'in D){S.te={ri:S.te.ri,neu:true};show()}
 else if('tsave'in D){await put('log/'+nid(),{kind:'pain',t,level:S.te.lv,reach:fWeit(S.te),places:[],...amK(S.te)},'Gespeichert.');S.te=null;go('heute')}
 else if('tstart'in D){const v=testVon();if(!v)return show();S.te.von={lv:v.lv,reach:v.reach};if(!v.alt)await put('log/'+nid(),{kind:'pain',t,level:v.lv,reach:v.reach,places:[],...amK(S.te)});play('test',[Erkunden.RI[S.te.ri].id]);S.run.te=S.te}
 else if(D.tw){S[D.tk].reach=D.tw;show()}
 else if('ssave'in D&&istTest(pend())){b.disabled=true;const{id,...o}=pend(),a=testAntwort(S.sp,'sp',t,o.test.von);await put('log/'+id,{...o,later:a},'Danke, gespeichert.');S.sp={};S.txt.sp='';go('erkunden')}
 else if('fsave'in D){b.disabled=true;const g=S.run,{id,offen,...alt}=rows.find(r=>r.id==g.id)||{kind:'session',t,r:g.r,done:g.ids,dosis:g.voll,...(g.last?{last:g.last}:{}),...(S.fb.stop?{stop:S.fb.stop}:{})};
  const a=g.r=='test'?testAntwort(S.fb,'fb',t,g.te.von):antwort(S.fb,'fb',t);S.ruhig=!!S.fb.stop||mies(a.dir)||a.lv=='stark';S.unklar=a.dir=='weissnicht';S.war=g.r;S.leise=!!alt.leise;S.fb={};S.txt.fb='';S.run=null;await put('log/'+g.id,{...alt,after:a});
  // Steht auf „Gut gemacht“ nichts, was man lesen muss, geht es gleich zu „Heute“ (Issue 31). Jede Warnung behält ihre Seite
  if(Heute.direkt({schlecht:rows.some(bad)||S.ruhig,test:g.r=='test',unklar:S.unklar,leise:S.leise,nerv:!!nervBox()})){go('heute',true);say(`Gut gemacht${anrede()}. ${push=='an'?'In 15 Minuten frage ich dich nochmal.':'In 15 Minuten steht die nächste Frage auf „Heute“.'}`)}else go('ende',true)}
 else if(D.sl){S.sp.lv=D.sl;show()}else if(D.sd){S.sp.dir=D.sd;show()}
 else if('ssave'in D){const p=pend();b.disabled=true;if(!p){go('heute');return}const{id,...o}=p;if(await put('log/'+id,{...o,later:antwort(S.sp,'sp',t)},'Danke, gespeichert.')){S.sp={};S.txt.sp='';go('heute')}else b.disabled=false}
 else if(gymKlick(D,b,t)){}
 else if(D.phw&&Phase.nr(D.phw)<=(phase().gewaehlt?Phase.nr(phase().p):1)){await setzPhase(D.phw,{wie:'selbst'});say('Phase gespeichert.');go('heute')}
 else if(D.phw||D.phja){S.pw={p:D.phw||D.phja,wie:D.phja?'bestaetigt':'selbst'};go('phase')}
 else if('phx'in D){S.pw=null;go('phase')}
 else if(D.nv=='ja'){S.pw.ja=1;put('log/'+nid(),{kind:'note',t,note:'Bein oder Fuß neu oder stärker taub oder schwach, oder unsicher'});go('phase')}
 else if(D.nv){const w=S.pw;await setzPhase(w.p,{wie:w.wie});say('Phase gespeichert.');go('heute')}
 else if('still'in D){db.ergaenze('meta/phase',{still:t});show()}
 else if('phnein'in D){db.ergaenze('meta/phase',{frage:t});say('In Ordnung. Ich frage in ein paar Tagen wieder.');go('heute')}
 else if('phok'in D){db.ergaenze('meta/phase',{gesehen:true});show()}
 else if('film'in D){S.fl?filmHalt():filmLos()}
 else if(D.rt){filmHalt();S.fi=null;S.rt=+D.rt;if(S.rs!='laeuft')S.rs='';show();holeTipps()}
 else if(D.tipps){db.ergaenze('meta/ki',{tipps:D.tipps=='1'});S.rs='';show();holeTipps()}
 else if('tippneu'in D)holeTipps(true);
 else if('more'in D){shown+=30;show()}
 else if(D.va){const y=scrollY;S.va=D.va;show();scrollTo(0,y);const o=document.querySelector(`[data-va="${D.va}"]`);o&&o.focus({preventScroll:true})}
 else if(D.kd||D.km){const k=S.kal,y=scrollY;if(D.kd)k.d=D.kd;else{const h=new Date();k.m=new Date(k.m.getFullYear(),k.m.getMonth()+ +D.km,1);k.d=k.m.getMonth()==h.getMonth()&&k.m.getFullYear()==h.getFullYear()?h.toDateString():(rows.find(r=>{const d=new Date(r.t);return d.getMonth()==k.m.getMonth()&&d.getFullYear()==k.m.getFullYear()})||{t:k.m}).t;k.d=day(k.d)}
  show();scrollTo(0,y);const o=document.querySelector(D.kd?`[data-kd="${D.kd}"]`:`[data-km="${D.km}"]`);o&&!o.disabled&&o.focus({preventScroll:true})}
 else if(D.x){if(!D.sure){const alt=[b.innerHTML,b.getAttribute('aria-label')];b.dataset.sure=1;b.removeAttribute('aria-label');b.textContent='Löschen?';
   // Die Frage bleibt nicht scharf: Nach ein paar Sekunden ist der Knopf wieder der Papierkorb
   setTimeout(()=>{if(b.isConnected&&b.dataset.sure&&!b.disabled){delete b.dataset.sure;b.innerHTML=alt[0];if(alt[1])b.setAttribute('aria-label',alt[1])}},SCHARF)}
  else{b.disabled=true;loescheEintrag(D.x)}}
 else if(D.wieder=='liste'){msgWeg();S.um=S.umVor;const y=scrollY;show();scrollTo(0,y)}
 else if('wieder'in D){if(D.wieder=='einheit'){rZurueck();go('heute')}else{holZurueck();show()}}});
// Löschen mit Rückgängig: Der Eintrag bleibt gemerkt, solange die Meldung steht, samt der Phase, falls das Löschen sie zurückstellt
const SCHARF=5000;let geloescht=null;
function loescheEintrag(id){const r=rows.find(x=>x.id==id);if(!r)return;const{id:_,...data}=r;geloescht={path:'log/'+id,data,phase:null};db.loesche(geloescht.path);let t='Gelöscht.';
 // War der Rückfall nur ein Fehleintrag, gilt wieder die Phase von vorher
 const g=meta.phase||{};if(g.wie=='rueckfall'&&g.davor&&!Phase.stand(rows,g.davor).rueck){const neu={...g,...g.davor,wie:'selbst',davor:undefined,grund:undefined,gesehen:true};geloescht.phase=g;geloescht.danach=gleich(neu);db.setze('meta/phase',neu);t+=` Ohne den Eintrag gilt wieder „${PI[g.davor.p].n}“.`}
 say(t,null,true)}
// Zum Vergleichen: dieselben Felder in fester Reihenfolge, ohne leere
const gleich=o=>JSON.stringify(Object.entries(o||{}).filter(([,v])=>v!==undefined).sort());
function holZurueck(){const g=geloescht;geloescht=null;if(!g)return say('Das geht nicht mehr zurück.');let ok=db.setze(g.path,g.data),t='Wieder da.';
 // Die Phase kommt nur zurück, wenn seit dem Löschen niemand eine andere gewählt hat (etwa in einem zweiten Fenster)
 if(g.phase){if(gleich(meta.phase)==g.danach)ok=db.setze('meta/phase',g.phase)&&ok;else t+=' Deine Phase bleibt, wie du sie inzwischen gewählt hast.'}
 say(ok?t:t+' Der Speicher auf dem Handy ist voll. Lass die App mit Netz offen, bis der Eintrag gesendet ist.')}
// Was noch auf Netz wartet, steht im Profil
const zeigStand=()=>{const z=document.querySelector('.stand');if(z)z.textContent=standText(db.offen())};
const standText=n=>n?(n==1?'1 Eintrag wartet':n+' Einträge warten')+' auf Netz':'Alles gespeichert';
// Fehlertexte sagen den Stand und trennen vier Fälle: schon vorher kein Netz (nichts ging raus), der Server lehnt ab
// (e.status), keine Antwort (Netzfehler oder Zeit abgelaufen) und ein Fehler auf dem Gerät selbst.
// Ohne Antwort kann eine Änderung trotzdem angekommen sein, auch wenn das Netz erst unterwegs wegfiel. Den alten Stand
// verspricht der Text dann nur mit fest (die Aktion liest nur oder ändert nichts auf dem Server).
const ohneNetz=()=>navigator.onLine===false,stumm=e=>!!e&&e.art!='geraet'&&(e instanceof TypeError||e.name=='TimeoutError'||e.name=='AbortError');
const ging=(was,fest)=>(e,vorherOhne)=>vorherOhne?was+' Prüf dein Netz und versuch es nochmal.':e&&e.status?was+' Unslip meldet einen Fehler. Deine Einträge sind sicher, versuch es gleich nochmal.':!stumm(e)?was+' Das hat auf diesem Gerät nicht geklappt. Versuch es nochmal.':fest?was+(ohneNetz()?' Prüf dein Netz und versuch es nochmal.':' Unslip antwortet gerade nicht. Deine Einträge sind sicher, versuch es gleich nochmal.'):(ohneNetz()?'Das Netz ist weg.':'Unslip antwortet gerade nicht.')+' Ob das noch ankam, ist nicht sicher: Schau nach, bevor du es nochmal versuchst.';
// Wer gerade eine Zeile verschiebt, bekommt den neuen Stand nach dem Loslassen, auch eine Warnung
const live=()=>{if(zg&&zg.an){zg.neu=true;return}if($('pl').hidden&&!S.dz&&['heute','verlauf','uebungen'].includes(cur)&&!(cur=='heute'&&(S.q.lv||S.q.st&&S.q.st.length))&&!document.activeElement.matches('textarea'))show()};
let wasDue=false,warOrt='';setInterval(()=>{if(!da)return;const d=!!due(),o=ortJetzt();if(d!=wasDue||o!=warOrt){wasDue=d;const w=o!=warOrt;warOrt=o;if(cur=='heute'||w)live()}},20000);
const daten=()=>{rows=db.sammlung('log').filter(r=>r.t).sort((x,y)=>x.t<y.t?1:-1);const m={};db.sammlung('meta').forEach(({id,...d})=>m[id]=d);meta=m;R.gut.x=gutIds();eigene().forEach(k=>delete R[k]);Eigen.liste(m.einheiten,x=>ALLE.includes(x)).forEach(({id,n,x})=>R[id]={n,d:'',x,v:1});// Nur Zahlen übernehmen, die Werte landen in der Seite
 for(const k in m.zeiten||{})if(Object.hasOwn(X,k))for(const f of['halt','ab','mal','zeit','kg','saetze']){const v=m.zeiten[k]&&m.zeiten[k][f];if(Number.isFinite(v)&&v>=0&&v<=2400)X[k][f]=v}
 const s=phase(),g=meta.phase;if(s.rueck&&db.frisch())setzPhase(s.rueck.p,{wie:'rueckfall',grund:s.rueck.grund,davor:{p:g.p,seit:g.seit}})};
// Installieren: Chrome meldet, wenn es geht; der Knopf löst dann die Nachfrage aus
addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;zeigInst()});
addEventListener('appinstalled',()=>{inst=null;say('Unslip ist installiert.');zeigInst()});
// Anmeldung
let da=false;
function tuer(netz,hinweis=''){S.wege=null;da=false;document.documentElement.classList.remove('mitfuss');if(!$('pl').hidden)stop();$('nav').innerHTML='';$('app').innerHTML=netz?`<div class="ein"><img src="/icon-192.png" alt=""><h1>Unslip</h1><p class="mute">Zurück in Bewegung, Schritt für Schritt.</p><form class="anm" id="tuer"></form>${RECHT}</div>`:(ohneNetz()?'<div class="ein"><h1>Kein Netz</h1><p>Zum Anmelden brauchst du einmal eine Verbindung.</p>':'<div class="ein"><h1>Unslip antwortet gerade nicht</h1><p>Dein Netz ist da, der Server meldet sich nicht. Versuch es gleich nochmal.</p>')+'<button class="go" data-nochmal>Nochmal versuchen</button></div>';
 if(netz)Anmelden.zeige($('tuer'),{hinweis,fertig:async(anders,code)=>{if(anders)return location.reload();await los();if(code&&cur!='start')go('mehr')}})}
async function los(hinweis){const ok=await db.start(()=>da&&tuer(true));if(!ok)return tuer(ok===false,hinweis);da=true;const wo=Heute.ort(location.hash),n=wo.n;if(kennt(n)&&!['danach','ende','spaeter','vorher'].includes(n))cur=n;daten();ortSetz(wo);if(wo.id&&cur==n&&location.hash.slice(1)!=Heute.adresse(n,S))history.replaceState(null,'','#'+Heute.adresse(n,S));weg=[location.hash.slice(1)||'heute'];if(neuling())cur='start';
 const bw=+new URLSearchParams(location.search).get('bewegt');if(bw){history.replaceState(null,'','/'+location.hash);if(Math.abs(now()-bw)<TAG)put('log/'+nid(),{kind:'move',t:new Date(bw).toISOString()},'Gezählt.')}
 Musik.fertig().then(async ok=>{if(ok==null)return;if(ok)S.ml=await Musik.listen().catch(()=>null);if(neuling())return;cur='musik';show();location.replace('#musik');say(ok?'Spotify ist verbunden.':'Spotify wurde nicht verbunden.')});
 show();versHol();if(!los.an){los.an=true;db.beobachte(()=>{if(da){daten();if(neuling()&&db.frisch()&&cur!='start')cur='start',show();else if(!neuling()&&cur=='start'&&!S.neuling)go('heute');else if((fehltJa()&&cur!='start')!=(cur=='einwilligung')&&$('pl').hidden)show();live();zeigStand();if(db.frisch()&&!los.gemeldet){los.gemeldet=true;db.pushMelden().catch(()=>{});bilder()}}})}pushNeu();
 // Hat das System die App beim Spaziergang beendet, geht er mit der richtigen Zeit weiter oder ist geschafft
 const o=rLauf();if(o&&o.bis&&!neuling()&&$('pl').hidden)rWeiter(o)}
// Übungsbilder für unterwegs ohne Netz bereitlegen
const bilder=async()=>{try{const c=await caches.open('disk-1');for(const id of[...Object.keys(X),...LAGE.map(l=>l[0])]){const u=`/fig/${id}.webp`;if(!await c.match(u))await c.add(u).catch(()=>{})}}catch(_){}};
// Erst beim zweiten Tippen ausführen
const sicher=(b,t)=>{if(b.dataset.sure)return true;b.dataset.sure=1;(b.querySelector('b')||b).textContent=t;return false};
const pushNeu=()=>db.pushStatus().then(s=>{if(s!=push){push=s;if(da&&['mehr','erinnern','ende'].includes(cur))show();if(!$('pl').hidden&&rausJetzt())$('pr').textContent=rausText()}},()=>{});
document.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const D=b.dataset,P={...PLAN,...(meta.plan||{})};
 // Die Fehlertexte erfahren, ob das Netz schon vor der Anfrage fehlte: Dann ging sicher nichts raus
 const tu=async(f,x)=>{b.disabled=true;const ohne=ohneNetz();try{await f()}catch(e){say(typeof x=='function'?x(e,ohne):x)}b.disabled=false};
 const alleWeg=(f,nein)=>{const war=push;return tu(async()=>{try{await db.pushAus();push='aus'}catch(_){}const offen=await f();location.replace(offen?'/?symptide=offen':'/')},(e,o)=>ging(nein)(e,o)+(war=='an'&&push=='aus'?' Die Erinnerungen sind jetzt aus.':''))};
 const wegFehler=e=>{if(cur=='konto')show();return e.message=='letzter'?'Das ist dein letzter Weg ins Konto. Verbinde erst einen anderen.':Anmelden.fehlerText(e)};
 if('nochmal'in D)los();
 else if(D.anbieter){const n=D.anbieter;
  if(S.wege.wege.includes(n)){if(sicher(b,Anmelden.NAMEN[n]+' trennen? Nochmal tippen'))await tu(async()=>{S.wege=await db.trenne(n);show();say('Getrennt.')},wegFehler)}
  else if(n=='email')go('mail');
  else await tu(async()=>{location.href=await db.verbinde(n)},wegFehler)}
 else if('codeaus'in D){if(sicher(b,'Wirklich? Der Code gilt dann nicht mehr'))await tu(async()=>{S.wege=await db.codeAus();S.code='';show();say('Der Zugangscode gilt nicht mehr.')},wegFehler)}
 else if('weiter2'in D){if(!fehltJa())return losgeht();S.st2=true;show();scrollTo(0,0);$('app').querySelector('h1')?.focus()}
 else if('los'in D){if($('ja').reportValidity())await tu(async()=>{await db.einwilligen();losgeht()},ging('Dein Ja ist noch nicht gespeichert.'))}
 else if('instweg'in D){instZu=true;zuMerk('einbau',false);zeigInst()}
 else if('inst'in D){const e=inst;inst=null;if(e){e.prompt();await e.userChoice.catch(()=>{});zeigInst()}}
 else if('pass'in D)await tu(async()=>{await db.passkey();Anmelden.merkePasskey?.();say('Passkey eingerichtet. Ab jetzt reicht dein Fingerabdruck, dein Gesicht oder die Sperre dieses Geräts.')},'Nicht eingerichtet. Deine anderen Wege gehen weiterhin.');
 else if('push'in D&&push!='an')await tu(async()=>{const n=await db.pushAn();push='an';show();say(n?'Test-Nachricht ist unterwegs.':'Eingeschaltet, aber der Test ging nicht raus.')},(e,o)=>e.message=='blockiert'?'Bitte Mitteilungen für die App in den Handy-Einstellungen erlauben.':ging('Erinnerungen sind noch aus.',true)(e,o));
 else if('push'in D)await tu(async()=>{await db.pushAus();push='aus';show()},ging('Erinnerungen sind noch an.'));
 else if(D.slot||D.uhr||'uhrok'in D){const y=scrollY,s=[...P.slots],i=S.uhr;if(D.slot)S.uhr=+D.slot===i?null:+D.slot;else if(D.uhr&&s[i]){const[k,x]=D.uhr.split(','),m=uMin(s[i]);s[i]=uTxt(k=='h'?+x*60+m%60:Math.floor(m/60)*60+ +x);db.ergaenze('meta/plan',{slots:s})}
  else{S.uhr=null;db.ergaenze('meta/plan',{slots:s.sort((x,z)=>uMin(x)-uMin(z))})}show();scrollTo(0,y);if('uhrok'in D){const n=document.querySelector(`[data-slot="${i}"]`);n&&n.focus({preventScroll:true})}}
 else if(D.zahl){S.uhr=null;const[k,d]=D.zahl.split(','),y=scrollY;if(k=='ziel')db.ergaenze('meta/plan',{ziel:Math.min(12,Math.max(1,ziel()+ +d))});else{const s=P.slots;if(+d>0?s.length<RMAX:s.length>1)db.ergaenze('meta/plan',{slots:+d>0?mehrZeit(s):s.slice(0,-1)})}
  show();scrollTo(0,y);const n=document.querySelector(`[data-zahl="${D.zahl}"]`);n&&!n.disabled&&n.focus({preventScroll:true})}
 else if('mverb'in D)await tu(()=>Musik.verbinde(),(e,o)=>e.art=='netz'?'Spotify ist noch nicht verbunden. Der Speicher auf dem Handy ist voll.':ging('Spotify ist noch nicht verbunden.',true)(e,o));
 else if('man'in D){Musik.schalte(!Musik.schalter());show()}
 else if('mliste'in D){if(S.ml){S.ml=null;show()}else await tu(async()=>{S.ml=await Musik.listen();show()},e=>{if(e.art=='neu')show();return e.art=='neu'?'Bitte verbinde Spotify neu.':e.art=='gesperrt'?Musik.TEXT.gesperrt:'Keine Verbindung zu Spotify. Bitte nochmal.'})}
 else if(D.mw){const p=(S.ml||[])[D.mw];if(p)Musik.waehleListe(p);S.ml=null;show()}
 else if('mtrenn'in D){Musik.trenne();S.ml=null;show();say('Spotify ist getrennt.')}
 else if('syverb'in D)await tu(async()=>{location.href=await db.symptideStart()},ging('Symptide ist noch nicht verbunden.',true));
 else if('sytrenn'in D){if(sicher(b,'Wirklich trennen? Nochmal tippen'))await tu(async()=>{const weiss=await db.symptideTrennen();show();say(weiss?'Symptide ist getrennt.':'Getrennt. Symptide hat nicht geantwortet, trenne Unslip auch dort unter „Verbindungen“.')},ging('Symptide ist noch verbunden.'))}
 else if('neuladen'in D)location.reload();
 else if('hell'in D){Hell.setze(D.hell);const y=scrollY;show();scrollTo(0,y)}
 else if(D.plan){db.ergaenze('meta/plan',{[D.plan]:!P[D.plan]});show()}
 else if('codeNeu'in D){if(sicher(b,'Wirklich? Der alte Code gilt dann nicht mehr'))await tu(async()=>{S.code=await db.neuerCode();if(S.wege)S.wege.code=true;show();$('neucode')?.scrollIntoView({block:'center'})},ging('Dein alter Code gilt weiter.'))}
 else if('andere'in D){if(sicher(b,'Wirklich alle anderen abmelden?'))await tu(async()=>{await db.andereAbmelden();let t='Alle anderen Geräte sind abgemeldet. Richte den Passkey neu ein.';
  // Das Abmelden nimmt auch die Erinnerungen dieses Geräts mit. Klappt das Neuanmelden nicht, sind sie aus, abgemeldet ist trotzdem
  if(push=='an')try{await db.pushMelden()}catch(_){push='aus';t+=' Die Erinnerungen sind dabei ausgegangen, schalte sie wieder ein.'}show();say(t)},ging('Die anderen Geräte sind noch angemeldet.'))}
 else if('alles'in D){if(sicher(b,'Wirklich alles löschen? Das geht nicht zurück'))await alleWeg(()=>db.allesLoeschen(),'Nichts gelöscht.')}
 else if('kontoweg'in D){if(sicher(b,'Wirklich das Konto löschen? Das geht nicht zurück'))await alleWeg(()=>db.kontoLoeschen(),'Dein Konto ist noch da.')}
 else if('sichern'in D)await tu(async()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(await db.sicherung())],{type:'application/json'})),l=document.createElement('a');l.href=u;l.download='unslip-'+new Date().toLocaleDateString('sv')+'.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),5000)},ging('Es wurde keine Sicherung gespeichert.',true));
 else if('laden'in D)$('datei').click();
 else if('raus'in D)await tu(async()=>{if(db.offen()&&(!await db.sync()||db.offen())){
  // Ohne Einwilligung lassen sie sich nicht senden. Abmelden geht trotzdem, aber erst nach der Warnung
  if(!fehltJa()){say('Erst müssen offene Einträge gesendet werden. Bitte mit Netz nochmal.');return}
  if(!sicher(b,'Nicht gesendete Einträge gehen verloren. Trotzdem abmelden?'))return}
 await db.abmelden();location.replace('/')},ging('Du bist noch angemeldet.'))});
addEventListener('submit',e=>e.preventDefault());
// Gewicht aus dem Feld der Gym-Übung: Lesbares wird übernommen, sonst bleibt der alte Wert
// Ein Tipp auf einen Knopf bei offenem Feld: erst nach dem Klick neu zeichnen, sonst träfe der Klick einen ersetzten Knopf
let kgDruck=false;
const kgZeichne=()=>{const y=scrollY;show();scrollTo(0,y)};
const kgFertig=()=>{const f=$('gkg'),id=S.gkg;if(!f||!id||!X[id])return;S.gkg=null;const v=Gym.kgLies(f.value),alt=X[id].kg||0;if(v==null)say('Bitte eine Zahl bis 300 eintragen, zum Beispiel 12,5.');else if(v!=alt)vonHand(id,'kg',v,v>alt);if(!kgDruck)kgZeichne()};
const kgLos=()=>{if(!kgDruck)return;kgDruck=false;setTimeout(()=>{if(!S.gkg)kgZeichne()},0)};
document.addEventListener('pointerdown',e=>{if(S.gkg&&e.target.closest&&e.target.closest('button'))kgDruck=true},true);
document.addEventListener('pointerup',kgLos);document.addEventListener('pointercancel',kgLos);
document.addEventListener('focusout',e=>{if(e.target.id=='gkg')kgFertig()});
document.addEventListener('keydown',e=>{if(e.target.id=='gkg'&&e.key=='Enter'){e.preventDefault();e.target.blur()}});
// Tasten im Player (Issue 34): Leertaste hält an, die Pfeile wechseln die Übung, Escape fragt nach dem Beenden
document.addEventListener('keydown',e=>{if($('pl').hidden||e.defaultPrevented)return;const k=Heute.taste(e,{frage:!$('pfr').hidden,aufKnopf:!!e.target.closest?.('button,input,textarea,select,a')}),b=k&&(k=='weiter'?$('pfr').querySelector('[data-pr="weiter"]'):$(k));if(!b||b.disabled||b.hidden)return;e.preventDefault();b.click()});
document.addEventListener('change',async e=>{const i=e.target;if(i.id=='dau'){db.setze('meta/dauer',{m:Dauer.STUFEN[i.value]});S.dz=0;return}if(i.id=='datei'&&i.files[0]){try{const n=await db.laden(JSON.parse(await i.files[0].text()));say(n+' Einträge geladen.')}catch(f){say(f.message=='person'?'Diese Sicherung gehört einer anderen Person.':f.geladen?`Nur ${f.geladen} von ${f.von} Einträgen geladen. Bitte mit gutem Netz nochmal.`:'Die Datei passt nicht oder es gibt kein Netz.')}i.value=''}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
// Zurück aus Symptide steht in der Adresse, wie es ausging (rueckruf in src/verbindung.js)
const SYTEXT={ok:'Symptide ist verbunden.',offen:'Alles gelöscht. Symptide hat aber nicht geantwortet, trenne Unslip auch dort unter „Verbindungen“.',abgebrochen:'Abgebrochen. Symptide wurde nicht verbunden.',abgelaufen:'Das hat zu lange gedauert oder wurde woanders angefangen. Versuch es nochmal.',anmelden:'Symptide wurde nicht verbunden, weil du hier nicht angemeldet bist. Melde dich an und versuch es nochmal.',fehler:'Symptide wurde nicht verbunden. Versuch es gleich nochmal.'};
async function vonSymptide(k){history.replaceState(null,'','/');const t=Object.hasOwn(SYTEXT,k)?SYTEXT[k]:SYTEXT.fehler;await los(t);if(!da)return;await db.sync();if(!neuling())go('symptide',true);say(t)}
// Zurück von Google oder Apple steht in der Adresse, wie es ausging
async function anfang(){const grund=new URLSearchParams(location.search).get('login'),sy=new URLSearchParams(location.search).get('symptide');let hinweis='';
 if(sy)return vonSymptide(sy);
 if(grund){history.replaceState(null,'','/'+location.hash);if(grund!='ok')hinweis=Anmelden.meldung(grund)||'';else if(await db.zurueck().catch(()=>false))return location.reload()}
 await los(hinweis);if(hinweis&&da){if(!neuling())go('konto',true);say(hinweis)}}
anfang();
}
