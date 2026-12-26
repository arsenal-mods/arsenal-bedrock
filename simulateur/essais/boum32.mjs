let sd=5;Math.random=()=>{sd=(sd*1103515245+12345)%2147483648;return sd/2147483648};
import fs from 'fs';
const {world,system,S,Player,log,run,FO,PL,MI}=await import('./tete.mjs');const T=process.argv[2]??'tour';
const p=new Player('Alex',{x:.5,y:S.ground(0,0),z:.5});p.mode='Creative';p.commandPermissionLevel=2;S.connect(p);await run(80);const y0=S.ground(0,40)-1,dim=world.getDimension('minecraft:overworld');
const q=new Player('Bob',{x:3.5,y:S.ground(3,0),z:.5});S.connect(q);await run(40);
const F=FO.begin(p,{t:T,th:0,r:0,d:'minecraft:overworld',x:0,y:y0,z:40},undefined);const ET=await import('./src/etages.js');const RE=await import('./src/reacteur.js');
for(let k=0;k<4000&&!F.ok;k++)await run(1);await run(120);log('base prête');
const dans=T==='tour'?FO.pt(F,0,-85.9,4):FO.pt(F,2,-17.9,-9);q.teleport(dans);await run(30);
const L=FO.vie(F);const ents=()=>{const r={};for(const e of dim.getEntities({}))if(/gyro|defla|reacteur/.test(e.typeId))r[e.typeId.slice(8)]=(r[e.typeId.slice(8)]??0)+1;return JSON.stringify(r)};
RE.blesser(F,5000,undefined,'Test');await run(3);log('rompu',JSON.stringify(F.fus),ents(),JSON.stringify(L.p?.coeur));
F.noy=0;for(let s=0;s<58;s++){await run(20);if(s%12===0)log(' ',s,'fus',F.fus?.t,JSON.stringify(L.p?.coeur),ents(),'hud Bob',q.hud?.replace(/§./g,'').slice(0,70))}
const feu=()=>{const r=[];for(const [i,o] of Object.entries(F.feu??{}))r.push(`${+i+1}:${o.v|0}/${L.flam?.[i]?.length??0}`);return r.join(' ')};
const FX=[];const o_=dim.spawnParticle.bind(dim);let t0=system.currentTick;const P=Object.getPrototypeOf(dim);const old=P.spawnParticle;P.spawnParticle=function(n,l,v){FX.push([system.currentTick-t0,n,l.x,l.y,l.z,v?.v]);return old.call(this,n,l,v)};
while(F.fus)await run(1);t0=system.currentTick;FX.length=0;log('EXPLOSION',ents(),JSON.stringify(L.p?.coeur),'cam',!!p.cam?.k,'Bob vie',q.getComponent('minecraft:health')?.currentValue);
const tm=[];for(let k=0;k<330;k++){const a=performance.now();await run(1);tm.push(performance.now()-a);if([1,20,27,40,60,100,130,200,260,320].includes(k))log('  t',k,ents(),JSON.stringify(L.p?.coeur),'cam',p.cam?.o?.location?JSON.stringify(Object.values(p.cam.o.location).map(v=>v|0)):'-','feux',feu(),'Bob',q.getComponent('minecraft:health')?.currentValue?.toFixed(0),'part',FX.length)}
log('ms max',Math.max(...tm).toFixed(1),'moy',(tm.reduce((a,b)=>a+b)/tm.length).toFixed(2));fs.writeFileSync('/tmp/fx33.json',JSON.stringify({c:RE.coeur(F),F:{x:F.x,y:F.y,z:F.z},fx:FX}));P.spawnParticle=old;
if(T==='tour'){p.teleport(FO.pt(F,2,-55,2));}
for(let m=0;m<8;m++){await run(1200);log('min',m+1,'feux',feu()||'aucun','étages en panne',ET.enPanne(F),'hp',F.hp,'ruine',F.ruine,'bat',F.bat|0)}
process.exit(0)
