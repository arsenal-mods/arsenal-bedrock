// choix de la langue, changement en cours de monde, et passage d'un monde d'une ancienne version à la nouvelle
import fs from 'fs';import {world,system,S,Player,log,run,FO,MI,BA,EQ,CF} from './tete.mjs';
const im_=n=>import('./src/'+n+'.js');let mal=0;const v=(t,ok,d='')=>{log(ok?'ok ':'NON',t,d);if(!ok)mal++};const net=s=>String(s).replace(/§./g,'');
const L=await import('./src/langue.js').catch(()=>null);const [quoi]=process.argv.slice(2);
const p=new Player('Tom',{x:.5,y:S.ground(0,0),z:.5});p.mode='Creative';p.commandPermissionLevel=2;const jeuEn=(j,l)=>Object.defineProperty(j,'clientSystemInfo',{value:{...j.clientSystemInfo,locale:l}});jeuEn(p,process.env.LOCALE??'fr_FR');
if(quoi==='sauve'){ // joué avec les scripts de l'ancienne version : une base et une batterie, puis on enregistre le monde
  S.connect(p);await run(80);const b=S.dim.getBlock({x:30,y:S.ground(30,0),z:0});b.setType('arsenal:lanceur');world.afterEvents.playerPlaceBlock.emit({player:p,block:b});await run(100);
  await FO.construire?.(p);await run(400);const o={};for(const k of world.getDynamicPropertyIds())o[k]=world.getDynamicProperty(k);delete o['arsenal:langue'];fs.writeFileSync(process.env.MONDE,JSON.stringify(o));log('monde enregistré',Object.keys(o).join(' '),'batteries',MI.bases.length);process.exit(0)}
const en=!/^fr/.test(p.clientSystemInfo.locale);const vieux=!!process.env.MONDE;
p.script=[en?'English':'Français'];S.connect(p);
if(vieux){S.early=false;for(const b of JSON.parse(JSON.parse(fs.readFileSync(process.env.MONDE,'utf8'))['arsenal:batteries']))S.dim.getBlock(b).setType('arsenal:lanceur');S.early=true}
await run(200);
v('question posée',p.vus.some(f=>net(f.t)==='Français / English'));v('langue enregistrée',world.getDynamicProperty('arsenal:langue')===(en?'en':'fr'),world.getDynamicProperty('arsenal:langue'));v('langue en service',L.EN===en);v('message d\'accueil',p.msgs.some(m=>(en?/Arsenal Manual/:/Manuel de l'Arsenal/).test(net(m))),net(p.msgs.at(-1)??'').slice(0,70));
v('version notée',world.getDynamicProperty('arsenal:mod')===L.VERSION);const maj=p.msgs.find(m=>/Mis à jour|Updated to|dernièrement|last played|a été joué/.test(net(m)));v(vieux?'mise à jour annoncée':'pas d\'annonce sur un monde neuf',!!maj===vieux,maj?net(maj):'');if(vieux)v('batteries gardées',MI.bases.length===Number(process.env.BAT??1),MI.bases.length);
// un écran, puis on change de langue
const e=S.dim.spawnEntity('arsenal:etat_vif',{x:5,y:S.ground(5,5),z:5});await run(5);v('écran dans la bonne langue',e.getProperty('arsenal:lg')===(en?1:0));
const nom=MI.MISSILES[1].n;S.cmds['arsenal:langue']({sourceEntity:p});p.script=[en?'Français':'English'];await run(60);v('changement',L.EN===!en&&MI.MISSILES[1].n!==nom,nom+' -> '+MI.MISSILES[1].n);v('écran changé',e.getProperty('arsenal:lg')===(en?0:1));
const base=await im_('forts');base.tousForts().push({id:'x',t:'tour',n:'?',d:'minecraft:overworld',x:9000,y:60,z:0,o:'z'});L.parler(!L.EN);L.parler(!L.EN);{const F=base.tousForts().find(f=>f.id==='x');v('nom de base traduit',F?.n===(L.EN?'Twelve-floor base':'Base de douze étages'),F?.n);if(F)base.tousForts().splice(base.tousForts().indexOf(F),1)}
// refusé pendant une partie
EQ.jeu.b={fausse:true,eq:[]};const av=L.EN;S.cmds['arsenal:langue']({sourceEntity:p});await run(10);v('refusé pendant une partie',L.EN===av&&/match|partie/.test(p.hud??''),net(p.hud??''));EQ.jeu.b=undefined;
// deuxième joueur : aucune question
const q=new Player('Ami',{x:3,y:S.ground(3,0),z:.5});jeuEn(q,'en_US');S.connect(q);await run(200);v('pas de question au suivant',!q.vus.some(f=>net(f.t)==='Français / English'));
for(const[t,c]of S.bads){v('anomalie',/undefined'\)|ZZ/.test(t),c+' × '+t.slice(0,200))}
log('BILAN',mal?'à voir '+mal:'tout est bon');process.exit(mal?1:0)