// Quitter le monde et y revenir : depuis chaque vue, pendant un chantier, une bataille, une pause. Et sauvegardes énormes, anciennes ou abîmées.
let sd=5;Math.random=()=>{sd=(sd*1103515245+12345)%2147483648;return sd/2147483648};
const {world,system,S,Player,log,run,FO,MI,EQ,CA,PO,FP,BA,PL}=await import('./tete.mjs');const im=n=>import('./src/'+n+'.js');
const CS=await im('console'),HY=await im('hyper'),CO=await im('corps'),MM=await im('main'),ME=await im('memoire'),AS=await im('assaut'),OP=await im('operateur'),RS=await im('reseau'),TR=await im('depart'),TJ=await im('trajet'),DG=await im('diagnostic');
let mal=0,nb=0;const v=(t,ok,d='')=>{nb++;log(ok?'ok ':'NON',t,d);if(!ok)mal++};
// ---- sauvegardes
S.early=false;const gros=JSON.stringify(Array.from({length:3000},(_,i)=>({n:'Forêt éclairée été '+i,x:i})));
v('grosse sauvegarde',ME.garderMonde('arsenal:t',gros)&&ME.lireMonde('arsenal:t')===gros,gros.length+' caractères');ME.garderMonde('arsenal:t','court');v('raccourcie, sans reste',ME.lireMonde('arsenal:t')==='court'&&world.getDynamicPropertyIds().filter(k=>k.startsWith('arsenal:t')&&/t(\d|#|_n|$)/.test(k)).length===1);
ME.garderMonde('arsenal:t',undefined);v('effacée',ME.lireMonde('arsenal:t')===undefined);world.setDynamicProperty('arsenal:u','abc');world.setDynamicProperty('arsenal:u1','def');world.setDynamicProperty('arsenal:u_n',2);v('format de la 54 relu',ME.lireMonde('arsenal:u')==='abcdef');ME.garderMonde('arsenal:u','z');v('format de la 54 nettoyé',world.getDynamicProperty('arsenal:u1')===undefined&&ME.lireMonde('arsenal:u')==='z');
world.setDynamicProperty('arsenal:w','x');world.setDynamicProperty('arsenal:w_n',3);v('morceau perdu : pas de plantage',ME.lireMonde('arsenal:w')===undefined);S.early=true;
// ---- partie à deux
const {partie}=await import('./lance.mjs');const {P,Fs,B}=await partie(['Alex','Sacha'],{'Distance entre les bases':1},{});let [p,q]=P;await run(4000,()=>B.phase!=='combat');B.opts.ev=false;B.opts.cartes=false;const F=Fs[0];
/** Même joueur, nouvelle connexion : seul ce que Minecraft enregistre est gardé */
const revient=async(a,n=60)=>{S.quitte(a);await run(n);const b=new Player(a.name,{...a.pos});S.ents.delete(b.id);b.id=a.id;S.ents.set(b.id,b);b.mode=a.mode;b.perm={...a.perm};if(b.dyn&&a.dyn)b.dyn={...a.dyn};b.hp=a.hp;b.commandPermissionLevel=a.commandPermissionLevel;if(a.inv&&b.inv)b.inv.s=a.inv.s;S.connect(b);await run(120);return b};
const net=b=>({mode:b.mode,cam:!!b.cam,perm:Object.entries(b.perm).filter(e=>!e[1]).map(e=>e[0]).join(),corps:!!CO.absent(b),cle:b.dyn?.['arsenal:corps']});
const vue=async(nom,f,ok)=>{MM.state(p).menu=0;p.btn={};p.isSneaking=false;await run(30);const w={...p.pos},m=p.mode;await f();await run(40);const o=ok?ok():CO.occupe(p)||!!CO.absent(p)||!!p.cam;if(!o){v(nom+' : ouverte',false,p.huds.slice(-2).join(' ¦ '));return}p=await revient(p);const r=net(p),d=Math.hypot(p.pos.x-w.x,p.pos.y-w.y,p.pos.z-w.z);v(nom,r.mode===m&&!r.cam&&!r.perm&&!r.corps&&d<12&&MM.state(p).menu<system.currentTick+200,`${JSON.stringify(r)} à ${d.toFixed(1)} blocs, menu ${MM.state(p).menu-system.currentTick}`)};
const cams=()=>CA.camsDe(p.id,p.dimension.id);
await vue('caméra de la base',()=>{CA.regarder(p,cams()[0])});
await vue('console radar',()=>{const h=MI.bases.find(b=>b.o===F.o&&/radar|hub|cc/.test(b.k))??MI.bases.find(b=>b.o===F.o);CS.openConsole(p,h)});
await vue('tourelle',()=>{const b=MI.bases.filter(b=>b.o===F.o).find(b=>{try{PO.tenir(p,b);return CO.occupe(p)}catch{return false}})});
p.pos={x:F.x+90.5,y:S.ground(F.x+90,F.z+90)+1,z:F.z+90.5};await run(40);await vue('drone FPV',()=>FP.pilot(p,{from:{x:p.pos.x,y:p.pos.y+30,z:p.pos.z},libre:true}));
await vue('caméra de missile',()=>{const b=MI.bases.find(b=>b.o===F.o&&b.k==='lm');const m={v:1,M:MI.MISSILES[1],dim:p.dimension,owner:p,oid:p.id,to:{x:p.pos.x+300,y:70,z:p.pos.z},from:{...p.pos},pos:{...p.pos},vel:{x:0,y:1,z:0},dir:{x:0,y:1,z:0},phase:'montee',age:0,dist:300,speed:1,k:1,chased:{},known:{},blank:true};TR.profil?.(m,{g:'silo'});TJ.plan(m,1);MI.addFlying(m);HY.ride(p,m)},()=>!!p.cam);
p.pos={x:F.x+.5,y:F.y-8,z:F.z-6.5};await run(20);await vue('intercepteur piloté',()=>AS.piloter(p,F));
// ---- pause de l'arbitre, partie finie pendant l'absence
p.script=['Pause'];MM.state(p).menu=0;B.pause=1;OP.tenirPause(B);await run(10);v('pause : immobile',Object.values(p.perm).includes(false));S.quitte(p);await run(40);B.pause=undefined;OP.degeler();{const b=new Player(p.name,{...p.pos});S.ents.delete(b.id);b.id=p.id;S.ents.set(b.id,b);b.mode=p.mode;b.perm={...p.perm};b.dyn={...p.dyn};S.connect(b);p=b;await run(120)}v('revenu après la pause',!Object.values(p.perm).includes(false),JSON.stringify(p.perm));
v('toujours dans son équipe',!!EQ.equipeDe(p.id)&&EQ.jeu.b===B&&B.phase==='combat');
// ---- partie finie pendant l'absence : le joueur revient et retrouve son mode de jeu
{const a=p;S.quitte(a);await run(20);BA.finir?.(B.eq[1],'essai');await run(1400);const b=new Player(a.name,{...a.pos});S.ents.delete(b.id);b.id=a.id;S.ents.set(b.id,b);b.mode=a.mode;b.perm={...a.perm};b.dyn={...a.dyn};S.connect(b);p=b;await run(200);v('partie finie sans lui',!EQ.jeu.b&&p.mode==='Creative'&&!p.cam&&!Object.values(p.perm).includes(false),`partie ${!!EQ.jeu.b} mode ${p.mode}`)}
// ---- parti en plein chantier filmé : la base se termine, et rien ne reste accroché
{const X=2000,Z=2000;p.pos={x:X-30.5,y:S.ground(X-30,Z),z:Z+.5};p.mode='Creative';await run(60);FO.begin(p,{t:'tour',th:0,r:0,d:'minecraft:overworld',x:X,y:S.ground(X,Z)-1,z:Z},undefined,true,true);await run(300);v('caméra du chantier',!!p.cam);p=await revient(p,100);v('revenu pendant le chantier',!p.cam&&!Object.values(p.perm).includes(false),p.mode);let t=0;const N=FO.tousForts().find(f=>f.x===X);while(!N?.ok&&t++<200)await run(20);v('base terminée malgré le départ',!!N?.ok,t+' s');await run(60);v('aucune pièce de chantier oubliée',![...S.ents.values()].some(e=>/plateforme|module_pose/.test(e.typeId)))}
// ---- diagnostic
p.vus.length=0;S.cmds['arsenal:diagnostic']({sourceEntity:p});await run(20);{const t=p.vus.at(-1)?.f?.find(x=>x.t==='text')?.v??'';v('diagnostic affiché',/^Arsenal v\d+ /.test(t),t.slice(0,400));v('diagnostic : une erreur est vue',/morceau 1 absent/.test(t))}
// ---- 400 câbles et 300 batteries
{const l=Array.from({length:300},(_,i)=>({d:'minecraft:overworld',x:-1000-i%20,y:64,z:-1000-Math.floor(i/20)*2,k:'lm',o:p.id,n:0}));MI.bases.push(...l);for(let i=0;i<299;i++)RS.plug(l[i],l[i+1]);const t=ME.lireMonde('arsenal:cables');v('300 câbles enregistrés',JSON.parse(t).length>=299,t.length+' caractères')}
log('BILAN',(nb-mal)+'/'+nb);process.exit(0);
