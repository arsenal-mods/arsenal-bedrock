import {world,system,S,Player,log,run,perf,EQ,FO,PL} from './tete.mjs';import {composer} from './src/pupitre.js';import {partir} from './src/operateur.js';import {SCENARIOS} from './src/scenarios.js';
export async function partie(noms,o={},compo={},opts={}){const P=noms.map((n,i)=>new Player(n,{x:i*2+.5,y:S.ground(i*2,0),z:.5}));P[0].mode='Creative';P.forEach(p=>{p.commandPermissionLevel=p===P[0]?2:0;S.connect(p)});await run(80);const p=P[0];
 const n=(o['Équipes']??0)+2,C=composer(p,SCENARIOS[0],n);C.q=Array.from({length:n},()=>[]);noms.forEach((x,i)=>C.q[compo[x]!==undefined?compo[x]%n:i%n].push(x));C.o.prep=o['Préparation (minutes)']??1;C.o.dist=o['Distance entre les bases']??C.o.dist;partir(p,C.q,C.o);
 await run(60);await run(2400,()=>EQ.jeu.b?.phase==='pose');log('phase',EQ.jeu.b?.phase,'au tick',system.currentTick);
 const Fs=(EQ.jeu.b?.eq??[]).map(e=>FO.tousForts().find(f=>f.id===e.fort));return{P,p,Fs,B:EQ.jeu.b}}
