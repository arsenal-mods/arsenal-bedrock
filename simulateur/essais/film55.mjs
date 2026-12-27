// Ce que voit vraiment le joueur : cinématiques sans barre d'objets, titres jamais vides, caméra de missile hors de terre, coordonnées oubliées.
const {world,system,S,Player,log,run,FO,MI}=await import('./tete.mjs');const im=n=>import('./src/'+n+'.js');const CI=await im('cibles'),MM=await im('main'),OR=await im('orbite');
let mal=0,nb=0;const v=(t,ok,d='')=>{nb++;log(ok?'ok ':'NON',t,d);if(!ok)mal++};
const p=new Player('Alex',{x:-30.5,y:S.ground(-30,40),z:40.5});p.mode='Creative';S.connect(p);await run(60);
const D=p.onScreenDisplay;let cache=0,montre=0;D.setHudVisibility=(m,l)=>{if(!l?.length||l.some(x=>x===undefined))throw Error('élément inconnu');cache++};D.resetHudElementsVisibility=()=>{montre++;cache=0};
const T=[],ti=D.setTitle.bind(D);D.setTitle=(a,o)=>{T.push([a,o?.subtitle??'']);return ti(a,o)};
FO.begin(p,{t:'tour',th:0,r:0,d:'minecraft:overworld',x:0,y:S.ground(0,40)-1,z:40},undefined,true,true);await run(200);v('chantier : affichage caché',!!p.cam&&cache>0);
const F=FO.tousForts()[0];let n=0;while((!F.ok||p.cam)&&n++<400)await run(20);await run(40);v('chantier fini : affichage revenu',F.ok&&!cache&&montre>0);
// silo : la caméra du missile ne doit jamais être dans un bloc
const b=MI.bases.find(b=>b.o===F.o&&b.g==='silo')??MI.bases.find(b=>b.o===F.o&&b.k==='lm');Object.assign(b,{m:14,cx:900,cz:40,exact:true,eye:true});p.pos={x:30.5,y:S.ground(30,40)+1,z:40.5};MM.state(p).menu=0;MI.launch(b,p,60);await run(60);log('silo',b.k,b.g,b.busy,p.huds.slice(-3).join(' | '),MI.flying.length);
let dans=0,vues=0,l=new Set(),haut=-999;await run(900,()=>{if(!p.cam?.o?.location)return !vues;const c=p.cam.o.location;vues++;const g=S.get(Math.floor(c.x),Math.floor(c.y),Math.floor(c.z));if(!/air|light_block/.test(g)){dans++;l.add(g)}haut=Math.max(haut,c.y);return true});await run(60);v('caméra de missile hors des murs',vues>60&&!dans,`${vues} images, ${dans} dans un bloc ${[...l].join(' ')}, plus haut ${haut.toFixed(0)}`);v('caméra de missile : affichage revenu',!cache&&!p.cam);
// coordonnées
const dit=[],sm=p.sendMessage.bind(p);p.sendMessage=m=>{dit.push(String(m));return sm(m)};const UI=await import('@minecraft/server-ui');const montrer=UI.ModalFormData.prototype.show;const saisir=async f=>{UI.ModalFormData.prototype.show=async()=>({canceled:false,formValues:f});try{return await CI.askCoords(p)}finally{UI.ModalFormData.prototype.show=montrer}};
v('X seul : Z prend ma position',(await saisir(['-620','','','']))?.cz===Math.floor(p.pos.z));dit.length=0;v('rien : refusé avec une phrase',(await saisir(['','','','']))===undefined&&dit.length===1,dit[0]);dit.length=0;v('faux : refusé avec une phrase',(await saisir(['abc','','12','']))===undefined&&dit.length===1,dit[0]);
// frappe orbitale : le corps ne touche pas la caméra
p.pos={x:50.5,y:S.ground(50,40)+1,z:40.5};await run(60);MM.state(p).menu=0;OR.cinema(F,undefined,undefined,{c:{x:50,z:40},phase:'x',fin(){}});let pres=99,im_=0,ch=0;await run(700,()=>{if(!p.cam?.o?.location)return im_<200;im_++;if(cache)ch++;const c=p.cam.o.location;if(im_>12)pres=Math.min(pres,Math.hypot(c.x-p.pos.x,c.y-p.pos.y-1.6,c.z-p.pos.z));return true});await run(60);v('frappe orbitale : corps loin de la caméra',im_>=200&&pres>1.5,`${im_} images, au plus près ${pres.toFixed(1)}`);v('frappe orbitale : affichage caché puis revenu',ch>150&&!cache);
// une grosse alerte : les titres s'affichent
const DE=await im('defcon');DE.choisirDefcon(F,2);await run(200);
v('aucun titre vide',T.length>0&&!T.some(([a])=>!String(a).replace(/§./g,'').trim()&&String(a).length),T.length+' titres : '+[...new Set(T.map(t=>t.join(' / ')))].slice(0,6).join(' | '));
log('BILAN',(nb-mal)+'/'+nb);process.exit(0);
