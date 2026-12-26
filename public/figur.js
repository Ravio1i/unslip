// 3D-Figur: jede Pose nennt Ziele für Becken, Rumpf, Kopf, Hände und Füße; Knie und Ellbogen rechnet zwei-Knochen-IK aus.
// Achsen: x entlang der Matte, y nach oben, z zur Kamera. Index 0 = kameranahe Seite.
window.Figur=(()=>{
const T=THREE,V=(a)=>new T.Vector3(a[0],a[1],a[2]||0);
const D={hx:[0,0,1],sx:[0,0,1],k:[[0,1,0],[0,1,0]],t:[[1,0,0],[1,0,0]],e:[[0,0,1],[0,0,-1]]};
const two=(x,y,z)=>[[x,y,z],[x,y,-z]];
const prone={pel:[0,.12],mid:[.22,.13],ch:[.46,.13],hd:[.71,.12],f:two(-.84,.07,.1),t:two(-1,-.15,0),k:two(0,-1,0),h:two(.66,.03,.34),e:two(0,0,1)};
const sup={pel:[0,.12],mid:[-.22,.13],ch:[-.46,.13],hd:[-.72,.13],f:two(.43,.07,.1),h:two(.0,.04,.3),e:two(0,0,1)};
const quad={pel:[.22,.51],mid:[-.02,.55],ch:[-.26,.55],hd:[-.5,.55],f:two(.63,.05,.1),k:two(-.25,-1,0),t:two(1,-.2,0),h:two(-.27,.03,.19),e:two(1,0,.2)};
const st={pel:[0,.93],mid:[0,1.16],ch:[0,1.4],hd:[.03,1.67],f:two(0,.08,.1),k:two(1,0,0),h:two(.05,.88,.26),e:two(-1,0,.3)};
const seit={pel:[0,.16],mid:[-.23,.16],ch:[-.47,.22],hd:[-.72,.24],hx:[0,1,0],sx:[0,1,0],h:[[-.2,.04,.3],[-.64,.06,.48]],e:[[0,1,1],[-1,.3,0]],f:[[.55,.19,-.02],[.55,.06,-.02]],k:[[0,0,1],[0,0,1]],t:[[.5,0,1],[.5,0,1]]};
const p=(a,b)=>({...D,...a,...b}),two2=(a,b)=>[a,b];
const P={
gehen:{y:-.5,s:1,p:[p(st,{f:[[.27,.08,.1],[-.25,.13,-.1]],t:[[1,.15,0],[1,-.5,0]],h:[[-.2,.93,.25],[.26,.97,-.25]]}),p(st,{f:[[-.25,.13,.1],[.27,.08,-.1]],t:[[1,-.5,0],[1,.15,0]],h:[[.26,.97,.25],[-.2,.93,-.25]]})]},
bein:{y:-.95,s:1,wall:1,p:[p(st,{h:[[.02,.88,.26],[.12,1.12,-.5]]}),p(st,{f:[[.2,.52,.42],[0,.08,-.1]],k:[[.7,.4,1],[1,0,0]],t:[[.7,-.3,.7],[1,0,0]],h:[[.02,.9,.3],[.12,1.12,-.5]]})]},
rueck:{y:-.25,s:1,p:[p(st,{h:two(-.12,.98,.13),e:two(-.6,0,1)}),p(st,{pel:[.09,.92],mid:[.08,1.15],ch:[-.06,1.36],hd:[-.2,1.57],h:two(-.05,1.0,.13),e:two(-1,0,.8)})]},
schwing:{y:-.45,s:1,wall:1,loop:1,p:[p(st,{f:[[-.42,.2,.1],[0,.08,-.1]],t:[[.8,-.6,0],[1,0,0]],h:[[.02,.88,.28],[.1,1.12,-.5]]}),p(st,{f:[[.52,.26,.1],[0,.08,-.1]],t:[[1,.7,0],[1,0,0]],h:[[.02,.88,.28],[.1,1.12,-.5]]})]},
bauch:{p:[prone,prone].map(a=>p(a))},
stuetz:{p:[p(prone),p(prone,{mid:[.2,.17],ch:[.41,.33],hd:[.55,.55],h:two(.67,.04,.17),e:two(0,-1,0)})]},
cobra:{p:[p(prone,{h:two(.5,.03,.3),e:two(-1,.25,.6)}),p(prone,{pel:[0,.13],mid:[.2,.23],ch:[.35,.5],hd:[.45,.75],h:two(.5,.03,.21),e:two(-1,0,.3)})]},
katze:{fl:1,p:[p(quad),p(quad,{pel:[.22,.53],mid:[-.02,.46],ch:[-.26,.56],hd:[-.47,.69]})]},
vier:{fl:1,p:[p(quad),p(quad,{h:[[-.8,.62,.19],[-.27,.03,-.19]],e:[[0,-1,0],[1,0,-.2]],f:[[.63,.05,.1],[1.05,.56,-.1]],k:[[-.25,-1,0],[0,-1,0]]})]},
aussen:{fl:1,y:.35,p:[p(quad),p(quad,{f:[[.58,.42,.5],[.63,.05,-.1]],k:[[-.2,.1,1],[-.25,-1,0]],t:[[1,0,.2],[1,-.2,0]]})]},
baer:{fl:1,p:[p(quad),p(quad,{pel:[.22,.53],f:two(.56,.14,.1),k:two(-.6,-1,0),t:two(-.35,-1,0)})]},
frosch:{fl:1,y:.55,p:[p(quad,{pel:[.1,.3],ch:[-.34,.34],mid:[-.12,.35],hd:[-.58,.36],f:two(.5,.06,.55),k:two(-.4,-.2,1),h:two(-.6,.04,.18),e:two(0,-1,0)}),p(quad,{pel:[.36,.29],ch:[-.08,.32],mid:[.14,.34],hd:[-.32,.33],f:two(.5,.06,.55),k:two(-.6,-.2,1),h:two(-.5,.04,.18),e:two(0,-1,0)})]},
taube:{fl:1,y:.3,p:[p(quad,{pel:[.1,.17],mid:[-.08,.3],ch:[-.24,.5],hd:[-.4,.7],f:[[-.12,.07,-.22],[.92,.07,-.1]],k:[[-1,0,.7],[0,-.3,0]],t:[[-.3,0,-1],[1,-.2,0]],h:two(-.5,.03,.24)}),p(quad,{pel:[.1,.17],mid:[-.1,.26],ch:[-.32,.3],hd:[-.55,.3],sx:[0,.6,.8],f:[[-.12,.07,-.22],[.92,.07,-.1]],k:[[-1,0,.7],[0,-.3,0]],t:[[-.3,0,-1],[1,-.2,0]],h:[[-.72,.03,.25],[-.3,.05,.35]],e:[[0,0,1],[0,-.2,1]]})]},
knie:{p:[p(sup,{f:[[.43,.07,.1],[.85,.07,-.1]]}),p(sup,{f:[[.2,.42,.1],[.85,.07,-.1]],k:[[-1,1,0],[0,1,0]],h:[[-.1,.46,.17],[-.1,.46,.03]],e:[[0,0,1],[0,0,-1]],hd:[-.72,.15]})]},
po:{y:.35,p:[p(sup),p(sup,{f:[[.13,.47,-.12],[.42,.5,-.1]],k:[[-.2,.7,1],[-.4,1,0]],t:[[.3,.6,-.6],[1,.3,0]],h:[[.02,.42,.02],[.04,.4,-.2]],hd:[-.71,.16]})]},
nerv:{p:[p(sup,{f:[[.5,.5,.1],[.85,.07,-.1]],k:[[-.4,1,0],[0,1,0]],t:[[.6,1,0],[1,.6,0]],h:[[.02,.42,.19],[.02,.42,.03]]}),p(sup,{f:[[.38,.86,.1],[.85,.07,-.1]],k:[[-.4,1,0],[0,1,0]],t:[[-.4,1,0],[1,.6,0]],h:[[.02,.42,.19],[.02,.42,.03]]})]},
tief:{p:[p(sup,{mid:[-.22,.17],h:two(-.13,.27,.08)}),p(sup,{mid:[-.22,.115],h:two(-.13,.22,.08)})]},
bruecke:{p:[p(sup),p(sup,{pel:[0,.44],mid:[-.19,.33],ch:[-.42,.16],hd:[-.68,.12],h:two(-.0,.04,.27)})]},
bug:{p:[p(sup,{h:two(-.46,.67,.18),e:two(0,0,1),f:two(.43,.53,.1),k:two(-.4,1,0),t:two(.5,1,0)}),p(sup,{h:[[-.99,.2,.18],[-.46,.67,-.18]],e:[[0,1,0],[0,0,-1]],f:[[.43,.53,.1],[.83,.24,-.1]],k:[[-.4,1,0],[0,1,0]],t:[[.5,1,0],[.5,1,0]]})]},
twist:{y:.4,p:[p(sup,{h:two(-.46,.05,.72),e:two(0,1,0)}),p(sup,{hx:[0,-.75,.66],h:two(-.46,.05,.72),e:two(0,1,0),f:[[.4,.07,.22],[.4,.2,.12]],k:[[0,-.1,1],[0,.5,1]],t:[[1,0,.4],[1,0,.4]]})]},
muschel:{fl:1,y:.25,p:[p(seit),p(seit,{k:[[0,1,.45],[0,0,1]]})]},
seit:{fl:1,y:.2,p:[p(seit,{f:[[.84,.18,0],[.84,.06,0]]}),p(seit,{f:[[.75,.56,0],[.84,.06,0]]})]},
copen:{fl:1,y:.25,bank:1,p:[p(seit,{pel:[.0,.32],mid:[-.22,.4],ch:[-.44,.5],hd:[-.68,.58],f:[[.84,.56,0],[.8,.07,.05]],h:[[-.1,.5,.12],[-.44,.04,.27]],e:[[0,.6,1],[0,-1,-.1]]}),p(seit,{pel:[.0,.5],mid:[-.22,.5],ch:[-.45,.5],hd:[-.7,.52],f:[[.84,.6,0],[.82,.34,0]],h:[[-.02,.62,.1],[-.45,.04,.27]],e:[[0,.6,1],[0,-1,-.1]]})]},
seitstuetz:{fl:1,y:.25,p:[p(seit,{pel:[.0,.17],mid:[-.22,.25],ch:[-.44,.4],hd:[-.68,.5],f:[[.83,.17,0],[.83,.06,0]],h:[[-.02,.36,.1],[-.45,.04,.27]],e:[[0,.6,1],[0,-1,-.1]]}),p(seit,{pel:[.0,.34],mid:[-.22,.4],ch:[-.45,.47],hd:[-.7,.54],f:[[.81,.19,0],[.82,.07,0]],h:[[-.02,.5,.1],[-.45,.04,.27]],e:[[0,.6,1],[0,-1,-.1]]})]},
plank:{fl:1,p:[p(quad,{pel:[0,.2],mid:[-.24,.24],ch:[-.47,.34],hd:[-.72,.4],f:two(.82,.09,.1),k:two(0,-1,0),t:two(-.3,-1,0),h:two(-.72,.04,.17),e:two(0,-1,0)}),p(quad,{pel:[0,.32],mid:[-.24,.35],ch:[-.47,.36],hd:[-.72,.4],f:two(.83,.13,.1),k:two(0,-1,0),t:two(-.3,-1,0),h:two(-.72,.04,.17),e:two(0,-1,0)})]},
liege:{fl:1,p:[p(quad,{pel:[.02,.2],mid:[-.22,.21],ch:[-.46,.22],hd:[-.7,.25],f:two(.86,.13,.1),k:two(0,-1,0),t:two(-.3,-1,0),h:two(-.42,.03,.3),e:two(1,.6,.7)}),p(quad,{pel:[.04,.4],mid:[-.19,.48],ch:[-.42,.55],hd:[-.65,.62],f:two(.83,.13,.1),k:two(0,-1,0),t:two(-.3,-1,0),h:two(-.42,.03,.24),e:two(1,0,.3)})]},
neunzig:{fl:1,y:0,p:[1,-1].map(m=>({...D,pel:[0,.13,0],mid:[.02*m,.36,-.02],ch:[.03*m,.6,0],hd:[.04*m,.87,.03],hx:[1,0,0],sx:[1,0,-.25*m],f:m>0?[[.1,.07,.5],[-.62,.07,-.18]]:[[.62,.07,-.18],[-.1,.07,.5]],k:m>0?[[1,0,.1],[-.3,0,1]]:[[.3,0,1],[-1,0,.1]],t:m>0?[[-1,0,.2],[-.6,0,-1]]:[[.6,0,-1],[1,0,.2]],h:[[.34,.04,-.3],[-.34,.04,-.3]],e:[[1,0,-.4],[-1,0,-.4]]}))}};
Object.assign(P,{
child:{fl:1,p:[p(quad),p(quad,{pel:[.6,.23],mid:[.4,.32],ch:[.15,.23],hd:[-.08,.13],k:two(-1,-.3,0),h:two(-.38,.03,.17),e:two(0,.3,1)})]},
puppy:{fl:1,p:[p(quad),p(quad,{pel:[.24,.51],mid:[.05,.38],ch:[-.15,.24],hd:[-.38,.13],h:two(-.66,.03,.18),e:two(0,.3,1)})]}});
P.testrueck=P.rueck;
for(const[id,m]of[['testrechts',1],['testlinks',-1]])P[id]={y:-1.35,s:1,p:[p(st,{pel:[0,.93,0],mid:[0,1.16,0],ch:[0,1.4,0],hd:[.03,1.67,0],h:two(0,.88,.27),e:two(-.4,0,1)}),p(st,{pel:[0,.93,-.03*m],mid:[0,1.15,0],ch:[0,1.36,.13*m],hd:[.03,1.58,.27*m],sx:[0,-.42*m,1],h:m>0?[[0,.66,.3],[0,1.0,-.22]]:[[0,1.0,.22],[0,.66,-.3]],e:two(-.4,0,1)})]};
P.testbeide={p:[p(sup),p(sup,{f:two(.2,.42,.1),k:two(-1,1,0),h:two(-.1,.46,.17),hd:[-.72,.15]})]};
P.testvor={y:-.25,s:1,p:[p(st),p(st,{pel:[-.14,.88],mid:[.03,1.07],ch:[.25,1.13],hd:[.48,1.06],h:two(.17,.64,.15),e:two(-.3,0,1)})]};
P.jefferson={y:-.25,s:1,p:[p(st),p(st,{pel:[-.1,.93],mid:[.08,1.1],ch:[.27,.97],hd:[.33,.72],h:two(.24,.44,.13),e:two(-.3,0,1)})]};
// Gym und Sitzen: r = Rollen/Kästen [x,y,z,Breite,Höhe,Tiefe,Drehung], h = Last an den Händen, kab = Kabel von Punkt zu Hand oder Fuß, pl = Platte folgt den Füßen
const sitz={pel:[-.1,.52],mid:[-.12,.75],ch:[-.1,.99],hd:[-.06,1.26],f:two(.34,.08,.14),k:two(1,1,0),h:two(.12,.97,.25),e:two(-.3,-.2,1)},lehne=[[-.04,.38,0,.46,.07,.36],[-.27,.84,0,.07,.66,.34],[-.06,.18,0,.09,.34,.09]];
const b45={pel:[0,.75],mid:[.16,.91],ch:[.33,1.08],hd:[.51,1.26],f:two(-.58,.17,.1),k:two(-1,1,0),t:two(.6,-.7,0),h:[[.4,1.0,-.07],[.42,1.03,.07]],e:[[.4,-1,.7],[.4,-1,-.7]]},g45=[[.06,.6,0,.42,.08,.4,Math.PI/4],[-.62,.07,0,.4,.05,.44],[.16,.27,0,.07,.55,.07],[.0,.02,0,.9,.04,.3]];
Object.assign(P,{
spazieren:{y:-.5,s:1,loop:1,p:P.gehen.p},
laufband:{y:-.5,s:1,loop:1,r:[[0,.01,0,1.35,.05,.5],[.62,.55,0,.05,1.1,.4],[.58,1.1,0,.1,.18,.44]],p:P.gehen.p},
cross:{y:-.5,s:1,loop:1,r:[[0,.03,0,1.3,.05,.3],[.6,.6,0,.07,1.15,.1]],p:[p(st,{pel:[0,1.02],mid:[.01,1.25],ch:[.02,1.49],hd:[.05,1.76],f:[[.27,.24,.12],[-.27,.24,-.12]],h:[[.18,1.2,.24],[.42,1.24,-.24]]}),p(st,{pel:[0,1.02],mid:[.01,1.25],ch:[.02,1.49],hd:[.05,1.76],f:[[-.27,.24,.12],[.27,.24,-.12]],t:[[1,-.4,0],[1,0,0]],h:[[.42,1.24,.24],[.18,1.2,-.24]]})]},
rad:{y:-.4,s:1,loop:1,r:[[-.17,.82,0,.26,.06,.2],[-.12,.45,0,.06,.72,.06],[.1,.32,0,.5,.06,.06],[.45,.6,0,.06,1.0,.06],[.42,1.08,0,.06,.05,.5],[.15,.02,0,1,.04,.3]],p:[p(st,{pel:[-.16,.95],mid:[-.12,1.18],ch:[-.03,1.41],hd:[.04,1.67],f:[[.15,.48,.12],[.15,.18,-.12]],h:two(.4,1.12,.2),e:two(-.3,-1,.3)}),p(st,{pel:[-.16,.95],mid:[-.12,1.18],ch:[-.03,1.41],hd:[.04,1.67],f:[[.15,.18,.12],[.15,.48,-.12]],h:two(.4,1.12,.2),e:two(-.3,-1,.3)})]},
brust:{y:-.45,s:1,r:lehne,h:'griff',p:[p(st,sitz),p(st,{...sitz,h:two(.4,.99,.2)})]},
latzug:{y:-.5,s:1,r:[lehne[0],lehne[2],[.2,.68,0,.12,.09,.42]],h:'stange',kab:[.08,1.95,0],p:[p(st,{...sitz,h:two(.06,1.47,.36),e:two(-.2,-1,.4)}),p(st,{...sitz,mid:[-.13,.75],ch:[-.13,.99],hd:[-.12,1.26],h:two(.06,1.1,.36),e:two(-.4,-1,.3)})]},
ruder:{y:-.4,s:1,r:[lehne[0],lehne[2],[.12,.86,0,.09,.34,.26],[.2,.42,0,.06,.6,.06]],h:'griff',p:[p(st,{...sitz,pel:[-.12,.52],ch:[-.06,.99],hd:[0,1.26],h:two(.46,.93,.22),e:two(-1,-.3,.4)}),p(st,{...sitz,pel:[-.12,.52],ch:[-.06,.99],hd:[0,1.26],h:two(.13,.88,.28),e:two(-1,-.2,.4)})]},
waden:{y:-.7,s:1,wall:1,p:[p(st,{h:[[.02,.88,.26],[.12,1.12,-.5]]}),p(st,{pel:[0,1.01],mid:[0,1.24],ch:[0,1.48],hd:[.03,1.75],f:two(-.03,.16,.1),t:two(.75,-.75,0),h:[[.02,.96,.26],[.12,1.16,-.5]]})]},
pallof:{y:-.75,s:1,r:[[.12,.95,-.85,.2,1.9,.08]],kab:[.12,1.2,-.8],p:[p(st,{pel:[-.03,.9],f:two(0,.08,.16),h:[[.19,1.19,.02],[.19,1.19,-.02]],e:two(-.2,-1,.8)}),p(st,{pel:[-.03,.9],f:two(0,.08,.16),h:[[.5,1.23,.02],[.5,1.23,-.02]],e:two(-.2,-1,.8)})]},
kabelrudern:{y:-.35,s:1,r:[[.86,.95,0,.08,1.9,.2]],kab:[.84,1.12,.12],kh:0,p:[p(st,{pel:[-.13,.88],mid:[-.12,1.11],ch:[-.1,1.35],hd:[-.06,1.62],f:[[-.25,.1,.1],[.08,.08,-.1]],h:[[.4,1.16,.15],[-.08,.93,-.24]],e:[[-1,-.6,.2],[-1,.2,-.6]]}),p(st,{pel:[-.13,.88],mid:[-.12,1.11],ch:[-.1,1.35],hd:[-.06,1.62],f:[[-.25,.1,.1],[.08,.08,-.1]],h:[[.02,1.12,.22],[-.08,.93,-.24]],e:[[-1,-.2,.2],[-1,.2,-.6]]})]},
thrust:{r:[[-.52,.18,0,.3,.36,.8]],p:[p(sup,{pel:[-.03,.2],mid:[-.2,.31],ch:[-.4,.46],hd:[-.58,.65],h:two(-.06,.34,.2)}),p(sup,{pel:[0,.47],mid:[-.21,.49],ch:[-.44,.49],hd:[-.68,.58],h:two(-.02,.6,.2)})]},
halten45:{y:-.3,s:1,r:g45,p:[p(b45,{mid:[.19,.86],ch:[.4,.98],hd:[.6,1.12],h:[[.45,.89,-.07],[.47,.92,.07]]}),p(b45)]},
heben45:{y:-.3,s:1,r:g45,p:[p(b45,{mid:[.23,.78],ch:[.46,.79],hd:[.71,.8],h:[[.46,.67,-.07],[.49,.67,.07]],e:[[-.2,-1,.7],[-.2,-1,-.7]]}),p(b45)]},
goblet:{y:-.5,s:1,r:[[-.42,.2,0,.34,.38,.5]],h:'eine',p:[p(st,{f:two(0,.08,.15),h:two(.19,1.24,.05),e:two(0,-1,.4)}),p(st,{pel:[-.3,.5],mid:[-.21,.71],ch:[-.08,.92],hd:[.03,1.16],f:two(0,.08,.15),k:two(1,.2,.25),h:two(.13,.84,.05),e:two(0,-1,.4)})]},
tragen:{y:-.5,s:1,loop:1,h:'zwei',p:P.gehen.p.map(a=>({...a,h:two(.02,.87,.3),e:two(-1,0,.3)}))},
kdruecken:{h:'zwei',c:.5,r:[[-.42,.34,0,1.0,.08,.32],[-.75,.15,0,.06,.3,.3],[-.05,.15,0,.06,.3,.3]],p:[p(sup,{pel:[0,.5],mid:[-.22,.5],ch:[-.46,.5],hd:[-.72,.5],f:two(.36,.08,.16),k:two(1,1,.1),h:two(-.4,.66,.36),e:two(.2,-1,1)}),p(sup,{pel:[0,.5],mid:[-.22,.5],ch:[-.46,.5],hd:[-.72,.5],f:two(.36,.08,.16),k:two(1,1,.1),h:two(-.46,1.01,.2),e:two(.2,-.4,1)})]},
klimmzug:{y:-.6,s:1,r:[[0,1.84,0,.05,.05,1.1],[0,.92,-.54,.07,1.84,.07]],p:[0,.3].map(d=>p(st,{pel:[0,.8+d],mid:[0,1.03+d],ch:[0,1.27+d],hd:[.03+d*.05,1.53+d],f:two(-.36,.32+d,.08),k:two(1,-.4,0),t:two(-.4,-1,0),h:two(0,1.77,.27),e:two(d?-.2:-.6,-.6,.8)}))},
kabelbein:{y:-1.15,s:1,r:[[.05,.95,-.75,.2,1.9,.08]],kab:[.05,.1,-.7],kf:1,p:[p(st,{f:[[.1,.1,.08],[0,.08,-.1]],h:[[.02,.98,.2],[.1,1.12,-.6]],e:[[-1,0,.6],[-1,0,.3]]}),p(st,{f:[[.1,.22,.5],[0,.08,-.1]],t:[[1,0,.2],[1,0,0]],h:[[.02,.98,.2],[.1,1.12,-.6]],e:[[-1,0,.6],[-1,0,.3]]})]},
beinpresse:{y:.2,c:.55,pl:1,r:[[-.24,.27,0,.42,.08,.4,.15],[-.6,.6,0,.08,.75,.36,.62],[-.05,.02,0,1.3,.04,.4]],p:[p(sup,{pel:[-.2,.41],mid:[-.35,.55],ch:[-.5,.73],hd:[-.62,.96],f:two(.27,.7,.12),k:two(-.6,1,0),t:two(-.5,.85,0),h:two(-.12,.36,.27),e:two(-.6,0,.6)}),p(sup,{pel:[-.2,.41],mid:[-.35,.55],ch:[-.5,.73],hd:[-.62,.96],f:two(.46,.85,.12),k:two(-.6,1,0),t:two(-.5,.85,0),h:two(-.12,.36,.27),e:two(-.6,0,.6)})]},
beuger:{c:.5,ro:1,r:[[.15,.34,0,1.15,.08,.36],[-.3,.15,0,.06,.3,.3],[.6,.15,0,.06,.3,.3]],p:[p(prone,{pel:[0,.5],mid:[.22,.5],ch:[.46,.5],hd:[.71,.53],f:two(-.83,.48,.1),k:two(0,-1,0),h:two(.6,.22,.24),e:two(.6,0,1)}),p(prone,{pel:[0,.5],mid:[.22,.5],ch:[.46,.5],hd:[.71,.53],f:two(-.5,.88,.1),k:two(-1,-.5,0),t:two(.4,1,0),h:two(.6,.22,.24),e:two(.6,0,1)})]},
split:{y:-.4,s:1,h:'zwei',r:[[-.62,.21,-.05,.34,.4,.5]],p:[p(st,{pel:[0,.88],mid:[.01,1.11],ch:[.03,1.35],hd:[.07,1.62],f:[[.24,.08,.1],[-.5,.5,-.1]],k:[[1,0,0],[.6,-1,0]],t:[[1,0,0],[-1,-.3,0]],h:two(.03,.82,.29)}),p(st,{pel:[-.03,.6],mid:[.01,.83],ch:[.06,1.06],hd:[.12,1.32],f:[[.24,.08,.1],[-.5,.5,-.1]],k:[[1,.3,0],[.3,-1,0]],t:[[1,0,0],[-1,-.3,0]],h:two(.06,.53,.29)})]},
rdl:{y:-.3,s:1,h:'zwei',p:[p(st,{h:two(.1,.88,.22)}),p(st,{pel:[-.2,.86],mid:[-.01,1.0],ch:[.19,1.12],hd:[.42,1.24],h:two(.17,.6,.22),e:two(-1,0,.2)})]},
kniebeuge:{y:-.55,s:1,h:'lang',p:[p(st,{f:two(0,.08,.17),h:two(-.08,1.45,.36),e:two(-.3,-1,.2)}),p(st,{pel:[-.28,.56],mid:[-.15,.76],ch:[.01,.95],hd:[.12,1.19],f:two(0,.08,.17),k:two(1,.2,.25),h:two(-.07,1.0,.36),e:two(-.5,-1,.2)})]},
schulter:{y:-.7,s:1,h:'zwei',hoch:1,p:[p(st,{h:two(.04,1.48,.33),e:two(.2,-1,.3)}),p(st,{h:two(.0,1.9,.21),e:two(.2,-.3,1)})]},
});
// Sitzen: Stuhl ohne Lehne, damit der Rücken zu sehen ist
const stuhl=[lehne[0],lehne[2]],sz={...sitz,h:two(.16,.62,.17),e:two(-.6,0,.8)},hoch=(a,d)=>({...a,pel:[a.pel[0],a.pel[1]+d],mid:[a.mid[0],a.mid[1]+d],ch:[a.ch[0],a.ch[1]+d],hd:[a.hd[0],a.hd[1]+d]});
const stz={...sz,h:two(-.04,.47,.24),e:two(-1,0,.3)};
Object.assign(P,{
sitzauf:{y:-.4,s:1,r:stuhl,p:[p(st,sz),p(st,{...sz,mid:[-.05,.76],ch:[-.09,1.01],hd:[-.07,1.29]})]},
sitzpo:{y:-.4,s:1,r:stuhl,p:[p(st,sz),p(st,hoch(sz,.025))]},
fuesse:{y:-.4,s:1,r:stuhl,p:[p(st,{...sz,t:two(1,.55,0)}),p(st,{...sz,f:two(.31,.17,.14),t:two(.7,-.75,0)})]},
entlasten:{y:-.4,s:1,r:stuhl,p:[p(st,stz),p(st,hoch(stz,.05))]},
sitzmarsch:{y:-.4,s:1,r:stuhl,p:[p(st,stz),p(st,{...stz,f:[[.31,.24,.14],[.34,.08,-.14]]})]},
aufstehen:{y:-.4,s:1,r:stuhl,p:[p(st,{...sz,pel:[-.02,.52],mid:[.02,.75],ch:[.1,.98],hd:[.18,1.24],f:two(.26,.08,.14),h:two(.46,.9,.12),e:two(0,-1,.4)}),p(st,{pel:[.22,.93],mid:[.22,1.16],ch:[.22,1.4],hd:[.25,1.67],f:two(.26,.08,.14),h:two(.5,1.2,.12),e:two(0,-1,.4)})]},
});
// Abends und im Bett: Kästen sind Kissen
const kn=[[.36,.13,0,.26,.24,.5]],lr={...sup,f:two(.74,.07,.1),k:two(0,1,0)};
Object.assign(P,{
becken:{p:[p(sup,{h:two(-.13,.25,.08)}),p(sup,{mid:[-.2,.19],h:two(-.13,.28,.08)})]},
huefte:{y:.55,p:[-1,1].map(m=>p(sup,{hx:[.75*m,0,1],h:two(-.13,.25,.08)}))},
knierollen:{y:.4,p:[p(sup,{h:two(-.46,.05,.72),e:two(0,1,0)}),p(sup,{hx:[0,-.4,.9],h:two(-.46,.05,.72),e:two(0,1,0),f:[[.42,.07,.16],[.42,.12,.02]],k:[[0,.6,.9],[0,.8,.7]],t:[[1,0,.2],[1,0,.2]]})]},
atmen:{r:kn,p:[p(lr,{mid:[-.22,.165],h:two(-.13,.3,.08)}),p(lr,{mid:[-.22,.125],h:two(-.13,.25,.08)})]},
lageruecken:{r:kn,p:[p(lr),p(lr)]},
lagestufe:{r:[[.42,.22,0,.56,.46,.6]],p:[0,1].map(()=>p(sup,{f:two(.52,.5,.1),k:two(-.6,1,0),t:two(.15,1,0)}))},
lageseite:{fl:1,y:.25,r:[[-.76,.08,0,.24,.13,.44],[.36,.2,.2,.42,.12,.26]],p:[0,1].map(()=>p(seit,{hd:[-.72,.26],f:[[.55,.32,-.02],[.55,.06,-.02]],h:[[-.32,.06,.42],[-.6,.06,.46]]}))},
lagebauch:{r:[[.06,.05,0,.34,.1,.5]],p:[0,1].map(()=>p(prone,{pel:[0,.2],mid:[.22,.18],ch:[.46,.14]}))},
});
// Mehr Abwechslung je Phase
const box=(x,y,z,b,h,t)=>[x,y,z,b,h,t],hueft=(x,y)=>two(x-.12,y+.05,.13),huE=two(-.6,0,1);
const knieend={pel:[-.05,.51],mid:[-.05,.74],ch:[-.04,.98],hd:[-.01,1.25],f:[[-.47,.06,.1],[.37,.08,-.1]],k:[[.2,-1,0],[.6,1,0]],t:[[-1,-.25,0],[1,0,0]],h:hueft(-.05,.51),e:huE};
const schritt={pel:[-.05,.87],mid:[-.05,1.1],ch:[-.04,1.34],hd:[-.01,1.61],f:[[.3,.08,.1],[-.42,.13,-.1]],k:[[1,.2,0],[1,-.6,0]],t:[[1,0,0],[.75,-.7,0]],h:hueft(-.05,.87),e:huE},tief2={...schritt,pel:[-.05,.56],mid:[-.04,.79],ch:[-.02,1.03],hd:[.01,1.3],h:hueft(-.05,.56)};
const vorn={pel:[-.2,.87],mid:[-.01,1.0],ch:[.19,1.12],hd:[.42,1.24],h:two(-.24,.98,.14),e:two(-.3,.6,1)};
const wandL={pel:[-.08,.92],mid:[0,1.14],ch:[.09,1.37],hd:[.19,1.61],f:two(-.28,.09,.1),t:two(1,-.1,0),h:two(.6,1.34,.2),e:two(-.2,-1,.6)};
const tisch={pel:[-.2,.88],mid:[-.04,1.04],ch:[.13,1.2],hd:[.31,1.37],f:two(-.26,.08,.1),h:two(.5,.92,.19),e:two(-1,-.3,.2)};
const seitan=p(seit,{f:[[.42,.19,.18],[.42,.06,.18]],h:[[-.45,.2,.52],[-.5,.05,.5]],e:[[0,1,0],[0,-.2,1]]});
const seitB=P.seitstuetz.p[1],bp=P.baer.p[1];
Object.assign(P,{
fersen:{p:[p(sup),p(sup,{f:[[.83,.07,.1],[.43,.07,-.1]],k:[[0,1,0],[0,1,0]]})]},
armheben:{p:[1,0].map(i=>p(sup,{h:i?[[-.99,.2,.18],[-.46,.67,-.18]]:[[-.46,.67,.18],[-.99,.2,-.18]],e:i?[[0,1,0],[0,0,-1]]:[[0,0,1],[0,1,0]]}))},
knieauf:{y:.5,p:[p(sup,{f:two(.4,.07,.05),h:two(-.13,.25,.08)}),p(sup,{f:two(.4,.07,.05),k:two(-.1,.55,1),h:two(-.13,.25,.08)})]},
bauchkissen:{r:P.lagebauch.r,p:P.lagebauch.p},
hueftbeuger:{y:-.35,s:1,p:[p(st,knieend),p(st,{...knieend,pel:[.1,.47],mid:[.09,.7],ch:[.09,.94],hd:[.12,1.21],k:[[.2,-1,0],[1,.6,0]],h:hueft(.1,.47)})]},
quadri:{y:-.45,s:1,wall:1,p:[p(st,{h:[[.02,.88,.26],[.12,1.12,-.5]]}),p(st,{f:[[-.17,.78,.12],[0,.08,-.1]],k:[[.3,-1,0],[1,0,0]],t:[[-.4,1,0],[1,0,0]],h:[[-.2,.86,.15],[.12,1.12,-.5]],e:[[-1,0,.3],[-1,0,.3]]})]},
wandsitz:{y:-.45,s:1,r:[box(-.27,.9,0,.05,1.8,.8)],p:[p(st,{pel:[-.12,.9],mid:[-.12,1.13],ch:[-.12,1.37],hd:[-.1,1.64],f:two(.16,.08,.12),h:two(-.04,.86,.26)}),p(st,{pel:[-.12,.66],mid:[-.12,.89],ch:[-.12,1.13],hd:[-.1,1.4],f:two(.24,.08,.12),k:two(1,.4,0),h:two(.06,.72,.2),e:two(-1,0,.5)})]},
stufe:{y:-.45,s:1,hoch:1,r:[box(.3,.1,0,.36,.2,.55)],p:[p(st,{pel:[.03,.91],mid:[.05,1.14],ch:[.08,1.38],hd:[.13,1.65],f:[[.26,.28,.1],[-.05,.08,-.1]],k:[[1,.4,0],[1,0,0]],h:two(.08,.86,.26)}),p(st,{pel:[.25,1.12],mid:[.25,1.35],ch:[.25,1.59],hd:[.28,1.85],f:[[.26,.28,.1],[.27,.28,-.1]],h:two(.28,1.07,.26)})]},
wandstuetz:{y:-.4,s:1,r:[box(.69,.9,0,.05,1.8,.9)],p:[p(st,wandL),p(st,{...wandL,pel:[.05,.9],mid:[.18,1.1],ch:[.31,1.3],hd:[.45,1.51],h:two(.6,1.34,.24),e:two(-.6,-1,.7)})]},
tandem:{y:-.7,s:1,wall:1,p:[p(st,{h:[[.05,.88,.27],[.12,1.12,-.5]]}),p(st,{f:[[.17,.08,-.01],[-.13,.08,.0]],h:[[.1,1.02,.5],[.12,1.16,-.42]],e:[[-1,-.4,0],[-1,-.4,0]]})]},
vierstand:{y:-.4,s:1,r:[box(.62,.87,0,.42,.05,.7),box(.76,.43,.28,.05,.84,.05),box(.76,.43,-.28,.05,.84,.05)],p:[p(st,tisch),p(st,{...tisch,f:[[-.26,.08,.1],[-.93,.42,-.1]],k:[[1,0,0],[0,-1,0]],t:[[1,0,0],[.2,-1,0]],h:[[.55,1.52,.19],[.5,.92,-.19]],e:[[0,-1,0],[-1,-.3,-.2]]})]},
oeffnen:{fl:1,y:.35,p:[seitan,p(seitan,{sx:[0,.35,-.94],h:[[-.55,.13,-.7],[-.5,.05,.5]],e:[[0,1,0],[0,-.2,1]],hd:[-.72,.2]})]},
vierinnen:{fl:1,y:.85,p:[p(quad),p(quad,{f:[[.5,.24,.42],[.63,.05,-.1]],k:[[-.3,-1,-.35],[-.25,-1,0]],t:[[.9,.2,.5],[1,-.2,0]]})]},
ausfall:{y:-.4,s:1,p:[p(st,schritt),p(st,tief2)]},
hinge:{y:-.35,s:1,p:[p(st,{h:hueft(0,.93),e:huE}),p(st,vorn)]},
bruecke1:{p:[p(sup,{f:[[.43,.07,.1],[.85,.07,-.1]]}),p(sup,{pel:[0,.42],mid:[-.19,.32],ch:[-.42,.16],hd:[-.68,.12],f:[[.43,.07,.1],[.74,.79,-.1]],t:[[1,0,0],[.5,1,0]],h:two(0,.04,.27)})]},
einbein:{y:-.55,s:1,p:[p(st),p(st,{f:[[0,.08,.06],[.02,.42,-.1]],k:[[1,0,0],[1,.3,0]],t:[[1,0,0],[1,-.4,0]],h:[[.08,1.02,.5],[.08,1.02,-.5]],e:[[-1,-.4,0],[-1,-.4,0]]})]},
schwimmer:{y:.5,p:[p(prone,{f:[[-.38,.08,.42],[-.84,.07,-.1]],k:[[.6,0,1],[0,-1,0]],t:[[-1,-.1,.1],[-1,-.15,0]],h:two(.98,.04,.2)}),p(prone,{f:[[-.38,.08,.42],[-.84,.07,-.1]],k:[[.6,0,1],[0,-1,0]],t:[[-1,-.1,.1],[-1,-.15,0]],mid:[.21,.17,0],ch:[.44,.25,0],hd:[.68,.27,.03],sx:[0,.6,.8],h:[[.3,.05,.42],[.9,.04,-.25]],e:[[-.2,1,.2],[0,0,-1]]})]},
wade:{y:-.4,s:1,r:[box(.69,.9,0,.05,1.8,.9)],p:[p(st,{...wandL,pel:[-.02,.9],mid:[.03,1.13],ch:[.08,1.36],hd:[.14,1.62],f:[[-.33,.08,.1],[.2,.08,-.1]],t:two(1,0,0)}),p(st,{...wandL,pel:[.09,.84],mid:[.16,1.06],ch:[.23,1.29],hd:[.31,1.54],f:[[-.4,.08,.1],[.24,.08,-.1]],k:[[0,1,0],[1,0,0]],t:two(1,0,0)})]},
standwaage:{y:-.3,s:1,p:[p(st,{h:two(.05,.88,.24)}),p(st,{pel:[-.05,.9],mid:[.16,.99],ch:[.39,1.05],hd:[.64,1.12],f:[[.02,.08,.03],[-.86,.86,-.1]],k:[[1,0,0],[0,-1,0]],t:[[1,0,0],[-.2,-1,0]],h:two(.42,.55,.22),e:two(-1,0,.2)})]},
cossack:{y:-1.2,s:1,p:[p(st,{pel:[0,.8,0],mid:[0,1.03,0],ch:[.02,1.27,0],hd:[.05,1.54,0],f:two(0,.08,.42),t:two(1,0,.3),h:two(.36,1.2,.06),e:two(0,-1,.6)}),p(st,{pel:[-.12,.5,.2],mid:[-.04,.72,.2],ch:[.07,.94,.2],hd:[.16,1.2,.2],f:[[.05,.08,.42],[0,.08,-.52]],k:[[1,.4,.6],[.3,1,0]],t:[[1,0,.4],[.8,.5,-.3]],h:[[.42,.95,.27],[.42,.95,.13]],e:[[0,-1,.6],[0,-1,-.6]]})]},
seitbein:{fl:1,y:.25,p:[P.seitstuetz.p[1],p(seitB,{f:[[.74,.6,0],[.82,.07,0]]})]},
baergang:{fl:1,loop:1,p:[1,0].map(i=>p(bp,{h:i?[[-.42,.03,.19],[-.16,.1,-.19]]:[[-.16,.1,.19],[-.42,.03,-.19]],f:i?[[.62,.14,.1],[.46,.18,-.1]]:[[.46,.18,.1],[.62,.14,-.1]]}))},
drehaus:{y:-.5,s:1,p:[p(st,{...tief2,h:two(.36,1.02,.05),e:two(0,-1,.4)}),p(st,{...tief2,sx:[-.75,0,.66],hx:[-.12,0,1],h:[[.22,1.02,.33],[.31,1.02,.25]],e:[[-.3,-1,.3],[.3,-1,-.2]]})]},
});
// Mehr Arten: Halten, Hüfte in alle Richtungen, Sprünge. p darf mehr als zwei Haltungen haben, dann läuft f durch alle hindurch.
// lg rechnet Fuß und Knie aus der Richtung von Oberschenkel (K) und Unterschenkel (S) aus. sp = Sprung mit eigener Zeit (sprung), loop = Tempo
const ein=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},lg=(pel,m,K,S)=>{const a=ein(K),b=ein(S);return[[pel[0]+.43*a[0]+.42*b[0],pel[1]+.43*a[1]+.42*b[1],(pel[2]||0)+.092*m+.43*a[2]+.42*b[2]],K]};
const vierB=(K,S,t)=>{const[f,k]=lg(quad.pel,1,K,S);return p(quad,{f:[f,[.63,.05,-.1]],k:[k,[-.25,-1,0]],t:[t,[1,-.2,0]]})};
const beide=(a,r,l,x={})=>p(a,{f:[r[0],l[0]],k:[r[1],l[1]],...x}),hi=[-.3,1,0],lieg=[[.43,.07,.1],[0,1,0]],liegL=[[.43,.07,-.1],[0,1,0]];
const br={pel:[0,.44],mid:[-.19,.33],ch:[-.42,.16],hd:[-.68,.12],h:two(0,.04,.27)},hebt=(q,m)=>lg(q,m,[.1,1,0],[1,-.05,0]);
const kreisum=n=>Array.from({length:9},(_,i)=>{const a=i*Math.PI/4,x=n*Math.sin(a),z=n*Math.cos(a);return{pel:[x,.92,z],mid:[x*.6,1.15,z*.6],h:[[x-.12,.97,z+.13],[x-.12,.97,z-.13]]}});
const hocke={pel:[-.28,.56],mid:[-.15,.76],ch:[.01,.95],hd:[.12,1.19],f:two(0,.08,.17),k:two(1,.2,.25)},steh=p(st,{f:two(0,.08,.17)});
const luft=(d,x)=>({pel:[0,.93+d],mid:[0,1.16+d],ch:[0,1.4+d],hd:[.03,1.67+d],f:two(0,.1+d,.12),t:two(.5,-1,0),...x});
const knieseit=(y,x)=>{const q=[0,y,0],K=[.93,-.24,.12],S=[.3,-.03,-.95],b=[1,-1].map(m=>{const[a,k]=lg([0,y+.092*m,-.092*m],m,K,S);return[[a[0],Math.max(a[1],.06),a[2]],k]});return p(seit,{pel:q,f:[b[0][0],b[1][0]],k:[b[0][1],b[1][1]],t:two2([0,-.1,-1],[0,-.1,-1]),...x})};
Object.assign(P,{
stufenlage:P.lagestufe,
posatz:{p:[p(lr,{h:two(-.05,.04,.27)}),p(lr,{pel:[0,.135],h:two(-.05,.04,.27)})]},
marsch:{p:[beide(sup,hebt([0,.12],1),liegL,{h:two(-.13,.25,.08)}),p(sup,{h:two(-.13,.25,.08)}),beide(sup,lieg,hebt([0,.12],-1),{h:two(-.13,.25,.08)})]},
donkey:{fl:1,p:[p(quad),vierB([1,-.08,0],[.12,1,0],[1,.15,0])]},
beinhoch:{p:[p(prone),p(prone,{f:[[-.8,.27,.1],[-.84,.07,-.1]],t:[[-1,.15,0],[-1,-.15,0]]})]},
rueckenw:{y:.45,p:[p(prone,{h:two(.62,.03,.36),e:two(-1,.1,.7)}),p(prone,{h:two(.6,.21,.36),e:two(-1,.35,.5)})]},
rueckenbrust:{y:.45,p:[p(prone,{h:two(.62,.03,.36),e:two(-1,.1,.7)}),p(prone,{mid:[.22,.15],ch:[.45,.23],hd:[.69,.31],h:two(.6,.33,.37),e:two(-1,.3,.5)})]},
kniehoch:{y:-.45,s:1,wall:1,p:[p(st,{h:[[.02,.88,.26],[.12,1.12,-.5]]}),beide(st,lg([0,.93],1,[1,0,0],[0,-1,0]),[[0,.08,-.1],[1,0,0]],{h:[[.02,.88,.28],[.12,1.12,-.5]]})]},
beinseit:{y:-1.1,s:1,wall:1,p:[p(st,{h:[[.02,.98,.2],[.12,1.12,-.5]],e:[[-1,0,.6],[-1,0,.3]]}),p(st,{f:[[-.02,.21,.52],[0,.08,-.1]],h:[[.02,.98,.2],[.12,1.12,-.5]],e:[[-1,0,.6],[-1,0,.3]]})]},
schwingseit:{y:-1.1,s:1,wall:1,loop:1,p:[[.24,.17,-.2],[.12,.25,.5]].map(a=>p(st,{f:[a,[0,.08,-.1]],h:[[.02,.98,.2],[.12,1.12,-.5]],e:[[-1,0,.6],[-1,0,.3]]}))},
kreis:{y:-.7,s:1,rund:1,p:kreisum(.1).map(a=>p(st,{...a,f:two(0,.08,.16),e:huE}))},
marschstand:{y:-.5,s:1,loop:1,p:[beide(st,lg([0,.93],1,[1,-.35,0],[-.1,-1,0]),[[0,.08,-.1],[1,0,0]],{h:[[-.15,.95,.25],[.27,1.05,-.22]]}),p(st),beide(st,[[0,.08,.1],[1,0,0]],lg([0,.93],-1,[1,-.35,0],[-.1,-1,0]),{h:[[.27,1.05,.22],[-.15,.95,-.25]]})]},
hueftcar:{fl:1,y:.35,rund:1,p:[p(quad),vierB([1,-.55,.05],[.7,.5,0],[1,.2,0]),vierB([1,-.08,.25],[.35,.9,.2],[1,.3,.1]),vierB([.5,-.02,1],[1,.25,.15],[1,0,.2]),vierB([-.35,-.15,1],[1,-.1,.15],[1,0,.2]),vierB([-.9,-.45,.5],[1,-.25,.15],[1,-.2,.1]),p(quad)]},
neunzigfrei:{...P.neunzig,p:P.neunzig.p.map(a=>({...a,h:[[.13,.56,.44],[-.13,.56,.44]],e:[[1,-1,0],[-1,-1,0]]}))},
beuge:{y:-.55,s:1,p:[p(steh,{h:two(.1,.88,.25)}),p(st,{...hocke,h:two(.5,.98,.16),e:two(0,-1,.4)})]},
seitschritt:{y:-1.2,s:1,p:[p(st,{pel:[-.1,.8,0],mid:[-.05,1.02,0],ch:[.04,1.24,0],hd:[.1,1.5,0],h:two(.24,1.02,.06),e:two(0,-1,.8)}),p(st,{pel:[-.12,.75,.2],mid:[-.07,.97,.2],ch:[.03,1.19,.2],hd:[.09,1.45,.2],f:[[0,.08,.5],[0,.08,-.1]],k:[[1,0,.4],[1,0,-.4]],h:[[.23,.97,.26],[.23,.97,.14]],e:[[0,-1,.8],[0,-1,-.8]]})]},
bruckmarsch:{p:[beide(sup,hebt([0,.42],1),liegL,br),p(sup,br),beide(sup,lieg,hebt([0,.42],-1),br)]},
plankknie:{fl:1,p:[[[0,.13],[-.23,.2],[.95,-.1,0]],[[0,.21],[-.23,.29],[.95,-.31,0]]].map(([q,m,K],i)=>beide(quad,lg(q,1,K,[.75,.6,0]),lg(q,-1,K,[.75,.6,0]),{pel:q,mid:m,ch:[-.46,i?.37:.34],hd:[-.71,i?.42:.4],t:two(.8,.6,0),h:two(-.72,.04,.17),e:two(0,-1,0)}))},
seitknie:{fl:1,y:.35,p:[knieseit(.16,{mid:[-.22,.24],ch:[-.44,.39],hd:[-.68,.49],h:[[-.02,.36,.1],[-.45,.04,.27]],e:[[0,.6,1],[0,-1,-.1]]}),knieseit(.28,{mid:[-.22,.36],ch:[-.45,.45],hd:[-.7,.53],h:[[-.02,.46,.1],[-.45,.04,.27]],e:[[0,.6,1],[0,-1,-.1]]})]},
curl:{p:[0,1].map(i=>p(sup,{f:[[.43,.07,.1],[.85,.07,-.1]],h:two(-.16,.05,.16),e:two(-.2,0,1),...(i?{ch:[-.45,.17],hd:[-.69,.26]}:{})}))},
hamstring:{p:[P.nerv.p[0],p(sup,{f:[[.4,.84,.1],[.85,.07,-.1]],k:[[-.4,1,0],[0,1,0]],t:[[-.3,1,0],[1,.6,0]],h:[[.04,.4,.19],[.04,.4,.03]]})]},
superman:{y:.4,p:[p(prone,{h:two(.98,.04,.2)}),p(prone,{mid:[.22,.15],ch:[.45,.22],hd:[.69,.3],h:two(.96,.33,.2),f:two(-.84,.21,.1),t:two(-1,.1,0)})]},
fallbeuge:{y:-.55,s:1,hoch:1,p:[p(st,{...luft(.05),f:two(0,.13,.17),t:two(.75,-.7,0),h:two(.3,1.75,.2),e:two(1,0,.4)}),p(st,{...hocke,h:two(-.38,.78,.2),e:two(-.6,.6,.6)})]},
pogo:{y:-.5,s:1,hoch:1,loop:3,p:[p(st,{pel:[-.05,.87],mid:[-.04,1.1],ch:[-.01,1.34],hd:[.04,1.6],t:two(1,-.2,0),h:two(.14,.98,.24)}),p(st,{...luft(.13),h:two(.16,1.13,.25)})]},
sprung:{y:-.55,s:1,hoch:1,sp:1,p:[p(steh,{h:two(.05,.88,.25)}),p(st,{...hocke,h:two(-.38,.78,.2),e:two(-.6,.6,.6)}),p(st,{...luft(.2),h:two(.24,1.5,.24),e:two(.4,-1,.4)})]},
});
const mix=(a,b,f)=>Array.isArray(a)?a.map((v,i)=>mix(v??0,b[i]??0,f)):a+(b-a)*f;
const std=(c,o)=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.72,metalness:0,...o});
const lathe=(r,m)=>new T.Mesh(new T.LatheGeometry(r.map((v,i)=>new T.Vector2(v,i/(r.length-1))),22),m);
function make(canvas,opt={}){
 const rd=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:!!opt.keep});rd.outputEncoding=T.sRGBEncoding;rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,30);
 sc.add(new T.HemisphereLight(0xffffff,0x4a5c9a,.62));const L=new T.DirectionalLight(0xfff1e2,.95);L.position.set(-1.6,3.6,2.6);L.castShadow=true;L.shadow.mapSize.set(1024,1024);Object.assign(L.shadow.camera,{left:-1.6,right:1.6,top:1.9,bottom:-1.2});L.shadow.radius=5;L.shadow.bias=-.0008;L.shadow.normalBias=.02;sc.add(L);const L2=new T.DirectionalLight(0xa9c3ff,.35);L2.position.set(2,1.5,-2);sc.add(L2);
 const skin=std(0xd99f7e),shirt=std(0xff8f4f),shorts=std(0x3b5fc9),shoe=std(0xf4f6ff),hair=std(0x2a2430),matM=std(0x5f7fd6,{roughness:.95});
 const root=new T.Group(),g=new T.Group();sc.add(root);root.add(g);
 const add=m=>{m.castShadow=true;m.receiveShadow=true;g.add(m);return m},ball=(r,m)=>add(new T.Mesh(new T.SphereGeometry(r,22,16),m));
 const pair=f=>[f(),f()];
 const th=pair(()=>add(lathe([.074,.08,.079,.073,.066,.058,.052],skin))),sh=pair(()=>add(lathe([.05,.055,.058,.055,.047,.038,.034],skin))),ho=pair(()=>add(lathe([.088,.093,.092,.088,.086],shorts))),
 ua=pair(()=>add(lathe([.046,.047,.045,.041,.037],skin))),fa=pair(()=>add(lathe([.037,.039,.036,.03,.025],skin))),sl=pair(()=>add(lathe([.058,.058,.056,.055],shirt))),
 kn=pair(()=>ball(.053,skin)),el=pair(()=>ball(.038,skin)),so=pair(()=>ball(.06,shirt)),hp=pair(()=>ball(.093,shorts)),ha=pair(()=>ball(.04,skin)),an=pair(()=>ball(.036,skin)),fo=pair(()=>ball(.05,shoe));
 const neck=add(lathe([.05,.045,.045,.048],skin)),head=ball(.1,skin),hr=ball(.104,hair),nose=ball(.016,skin);
 const N=30,S=26,geo=new T.BufferGeometry(),pos=new Float32Array((N+1)*(S+1)*3),col=new Float32Array(pos.length),ix=[];
 for(let i=0;i<N;i++)for(let j=0;j<S;j++){const a=i*(S+1)+j,b=a+S+1;ix.push(a,b,a+1,b,b+1,a+1)}
 geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setIndex(ix);
 const cs=shorts.color,ct=shirt.color;for(let i=0;i<=N;i++)for(let j=0;j<=S;j++){const c=i/N<.27?cs:ct;col.set([c.r,c.g,c.b],(i*(S+1)+j)*3)}
 add(new T.Mesh(geo,std(0xffffff,{vertexColors:true,side:T.DoubleSide}))).frustumCulled=false;
 const mat=new T.Mesh(new T.BoxGeometry(2.05,.025,.82),matM);mat.position.y=-.014;mat.receiveShadow=true;root.add(mat);
 const disc=new T.Mesh(new T.CylinderGeometry(.62,.62,.02,48),matM);disc.position.y=-.012;disc.receiveShadow=true;root.add(disc);
 const wall=new T.Mesh(new T.BoxGeometry(1.1,1.75,.03),std(0x6f8ad0,{transparent:true,opacity:.45}));wall.position.set(.05,.87,-.56);g.add(wall);
 const bank=new T.Mesh(new T.BoxGeometry(.5,.07,.34),std(0xc9d6f7));bank.position.set(.62,.49,0);bank.castShadow=bank.receiveShadow=true;g.add(bank);
 // Gym-Geräte entstehen erst, wenn eine Übung sie braucht
 const eisen=std(0x8fa3d6),dunkel=std(0x25335f,{roughness:.5}),kasten=[],teil={};
 const zeig=(k,f)=>{const m=teil[k]||(teil[k]=add(f()));m.visible=true;return m},scheibe=(r,b)=>()=>new T.Mesh(new T.CylinderGeometry(r,r,b,24),dunkel),stab=r=>()=>new T.Mesh(new T.CylinderGeometry(r,r,1,12).translate(0,.5,0),eisen);
 function geraet(e,h,f){kasten.forEach((m,i)=>m.visible=i<(e.r||[]).length);Object.values(teil).forEach(m=>m.visible=false);
  (e.r||[]).forEach((q,i)=>{const m=kasten[i]||(kasten[i]=add(new T.Mesh(new T.BoxGeometry(1,1,1),std(0xc9d6f7))));m.position.set(q[0],q[1],q[2]);m.scale.set(q[3],q[4],q[5]);m.rotation.z=q[6]||0});
  const linie=(k,a,b,r)=>bone(zeig(k,stab(r)),a,b),mitte=h[0].clone().lerp(h[1],.5),quer=new T.Vector3(1,0,0),z=new T.Vector3(0,0,1);
  if(e.h=='zwei')for(const i of[0,1]){linie('hg'+i,h[i].clone().addScaledVector(quer,-.11),h[i].clone().addScaledVector(quer,.11),.014);for(const v of[-1,1]){const m=zeig('hs'+i+v,scheibe(.058,.06));m.position.copy(h[i]).addScaledVector(quer,v*.1);m.quaternion.setFromUnitVectors(Y,quer)}}
  if(e.h=='eine'){linie('eg',mitte.clone().add(new T.Vector3(0,-.1,0)),mitte.clone().add(new T.Vector3(0,.1,0)),.016);for(const v of[-1,1]){const m=zeig('es'+v,scheibe(.075,.07));m.position.copy(mitte);m.position.y+=v*.09;m.quaternion.identity()}}
  if(e.h=='griff')for(const i of[0,1])linie('gr'+i,h[i].clone().add(new T.Vector3(0,-.08,0)),h[i].clone().add(new T.Vector3(0,.08,0)),.018);
  if(e.h=='stange')linie('st',h[0].clone().addScaledVector(z,.12),h[1].clone().addScaledVector(z,-.12),.015);
  if(e.h=='lang'){linie('la',h[0].clone().addScaledVector(z,.3),h[1].clone().addScaledVector(z,-.3),.014);for(const v of[0,1]){const m=zeig('ls'+v,scheibe(.16,.05));m.position.copy(h[v]).addScaledVector(z,v?-.24:.24);m.quaternion.setFromUnitVectors(Y,z)}}
  if(e.kab)linie('ka',V(e.kab),e.kf?f[0]:e.kh===0?h[0]:mitte,.008);
  if(e.ro){const m=zeig('ro',scheibe(.05,.4));m.position.copy(f[0]).lerp(f[1],.5).add(new T.Vector3(f[0].y>.6?-.09:.02,f[0].y>.6?.0:.09,0));m.quaternion.setFromUnitVectors(Y,z)}
  if(e.pl){const m=zeig('pl',()=>new T.Mesh(new T.BoxGeometry(.05,.5,.5),eisen));m.position.copy(f[0]).lerp(f[1],.5).add(new T.Vector3(.08,.1,0));m.rotation.set(0,0,.53)}}
 const Y=new T.Vector3(0,1,0),bone=(m,a,b,s=1)=>{const d=b.clone().sub(a);m.position.copy(a);m.scale.set(1,d.length()*s,1);m.quaternion.setFromUnitVectors(Y,d.normalize())};
 const ik=(a,b,l1,l2,hint)=>{const d=b.clone().sub(a),n=Math.min(d.length(),(l1+l2)*.999);d.normalize();const e=a.clone().addScaledVector(d,n),x=(l1*l1-l2*l2+n*n)/(2*n),h=Math.sqrt(Math.max(0,l1*l1-x*x)),q=hint.addScaledVector(d,-hint.dot(d));if(q.lengthSq()<1e-6)q.set(0,1,0).addScaledVector(d,-d.y);q.normalize();return[a.clone().addScaledVector(d,x).addScaledVector(q,h),e]};
 const R=[[0,.05,.04],[.03,.12,.085],[.1,.15,.108],[.22,.15,.108],[.42,.128,.092],[.62,.148,.105],[.8,.165,.108],[.9,.15,.09],[.96,.1,.066],[1,.045,.045]],rad=t=>{let i=1;while(R[i][0]<t)i++;const a=R[i-1],b=R[i];let u=(t-a[0])/(b[0]-a[0]);u=u*u*(3-2*u);return[a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]};
 let W=0,H=0;
 function pose(id,f,left){const e=P[id],n=e.p.length-1,i=Math.min(n-1,Math.floor(f*n)),A=e.p[i],B=e.p[i+1],o={};for(const k in A)o[k]=mix(A[k],B[k],f*n-i);
  const pel=V(o.pel),mid=V(o.mid),ch=V(o.ch),hd=V(o.hd).sub(ch).multiplyScalar(.9).add(ch),hx=V(o.hx).normalize(),sx=V(o.sx).normalize();
  const ext=pel.clone().sub(mid).normalize(),up=ch.clone().sub(mid).normalize();
  const cv=new T.CatmullRomCurve3([pel.clone().addScaledVector(ext,.09),pel,mid,ch,ch.clone().addScaledVector(up,.06)]);
  for(let i=0;i<=N;i++){const t=i/N,c=cv.getPoint(t),tg=cv.getTangent(t),s=hx.clone().lerp(sx,Math.min(1,Math.max(0,(t-.2)/.6)));s.addScaledVector(tg,-s.dot(tg)).normalize();const d=tg.clone().cross(s),r=rad(t);for(let j=0;j<=S;j++){const a=j/S*Math.PI*2,x=Math.cos(a)*r[0],y=Math.sin(a)*r[1];pos.set([c.x+s.x*x+d.x*y,c.y+s.y*x+d.y*y,c.z+s.z*x+d.z*y],(i*(S+1)+j)*3)}}
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
  {const n=geo.attributes.normal;for(let i=0;i<=N;i++){const a=i*(S+1),b=a+S,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}}
  for(const i of[0,1]){const m=i?-1:1,a=pel.clone().addScaledVector(hx,.092*m),[k,f0]=ik(a,V(o.f[i]),.43,.42,V(o.k[i]));bone(th[i],a,k);bone(ho[i],a,k,.5);bone(sh[i],k,f0);kn[i].position.copy(k);hp[i].position.copy(a);an[i].position.copy(f0);
   const td=V(o.t[i]).normalize();fo[i].position.copy(f0).addScaledVector(td,.062).add(new T.Vector3(0,td.y>-.5&&f0.y<.2?-.025:0,0));fo[i].quaternion.setFromUnitVectors(Y,td);fo[i].scale.set(.86,2.35,.86);
   const s=ch.clone().addScaledVector(sx,.165*m),[b,w]=ik(s,V(o.h[i]),.29,.26,V(o.e[i]));bone(ua[i],s,b);bone(sl[i],s,b,.45);bone(fa[i],b,w);el[i].position.copy(b);so[i].position.copy(s);
   const hdv=w.clone().sub(b).normalize();if(w.y<.09)hdv.y=0;hdv.normalize();ha[i].position.copy(w).addScaledVector(hdv,.045);ha[i].quaternion.setFromUnitVectors(Y,hdv);ha[i].scale.set(.95,1.75,w.y<.09?.95:.7);if(w.y<.09)ha[i].scale.set(.95,1.75,.95)}
  const nk=ch.clone().addScaledVector(up,.03),hv=hd.clone().sub(nk).normalize();bone(neck,nk,hd);head.position.copy(hd);head.quaternion.setFromUnitVectors(Y,hv);head.scale.set(.86,1.16,.86);
  // Blickrichtung: quer zur Schulterachse, bei Rückenlage nach oben, bei Bauchlage nach unten
  const fc=sx.clone().cross(hv).multiplyScalar(e.fl?1:-1).normalize();hr.position.copy(hd).addScaledVector(fc,-.018).addScaledVector(hv,.018);hr.quaternion.copy(head.quaternion);hr.scale.set(.88,1.08,.88);nose.position.copy(hd).addScaledVector(fc,.088).addScaledVector(hv,-.005);
  geraet(e,[ha[0].position,ha[1].position],[an[0].position,an[1].position]);
  wall.visible=!!e.wall;bank.visible=!!e.bank;mat.visible=!e.s;disc.visible=!!e.s;
  g.scale.x=(!!e.fl!==!!left)?-1:1;root.rotation.y=(e.y??.28)*(g.scale.x);
  const w=canvas.clientWidth||opt.w||400,h=canvas.clientHeight||opt.h||300;if(w!=W||h!=H){W=w;H=h;rd.setPixelRatio(opt.pr||Math.min(2,devicePixelRatio||1));rd.setSize(w,h,false);cam.aspect=w/h}
  const vh=2*Math.tan(12*Math.PI/180),need=e.s?Math.max((e.hoch?2.25:2.0)/vh,1.45/(vh*cam.aspect)):Math.max((e.c?1.4:1.15)/vh,2.35/(vh*cam.aspect)),cy=e.hoch?1.02:e.s?.93:e.c||.36,el0=e.s?.1:.27;
  cam.position.set(0,cy+Math.sin(el0)*need,Math.cos(el0)*need);cam.lookAt(0,cy,0);cam.updateProjectionMatrix();rd.render(sc,cam)}
 return{pose,dispose(){rd.dispose();rd.forceContextLoss&&rd.forceContextLoss()}}}
return{make,has:id=>!!P[id],ids:Object.keys(P),loop:id=>P[id].loop||(id=='gehen'?1:0),rund:id=>!!P[id].rund,
// Sprung: t Sekunden seit dem Start. In die Hocke, abspringen, weich landen, kurz halten, aufrichten
sprung:(id,t)=>!P[id].sp?null:t<.5?t:t<.75?.5+(t-.5)*2:t<1?1-(t-.75)*2:t<2?.5:Math.max(0,2.5-t)}})();
