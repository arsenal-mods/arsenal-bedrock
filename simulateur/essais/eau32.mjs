let sd=5;Math.random=()=>{sd=(sd*1103515245+12345)%2147483648;return sd/2147483648};
const {world,system,S,Player,log,run,FO,PL,MI}=await import('./tete.mjs');const {eau}=await import('./flot.mjs');const T=process.argv[2]??'tour';
const p=new Player('Alex',{x:.5,y:S.ground(0,0),z:.5});p.mode='Creative';p.commandPermissionLevel=2;S.connect(p);await run(80);const E=eau(S,world);const y0=S.ground(0,40)-1,dim=world.getDimension('minecraft:overworld');
if(process.argv[3]==='nappe')for(let x=-30;x<=30;x++)for(let z=10;z<=70;z++)for(let y=y0-26;y<=y0-18;y++)if(S.loaded(x,z))S.set(x,y,z,'minecraft:water');
const F=FO.begin(p,{t:T,th:0,r:1,d:'minecraft:overworld',x:0,y:y0,z:40},undefined);const C=FO.plansDe(T);const ET=await import('./src/etages.js');const PLN=(await import('./src/plans.js')).PLANS;const EAU=await import('./src/eau.js');
const compte=()=>{const r={};let murs=0;for(const [x,y,z,q] of C){const l=FO.at(F,x,y,z),v=E.niv(l.x,l.y,l.z);if(v<0)continue;if(q!=='A'&&q!=='D'){murs++;continue}const j=T==='tour'?ET.etageDe(F,y)+1:1,e=T==='tour'?PLN[T].et[j-1].s:-19,k=`é${j} c${y-e}`;(r[k]??=[0,0])[v?1:0]++}return JSON.stringify(r)+(murs?' MURS '+murs:'')};
let k=0,mx=0;for(;k<4000&&!F.ok;k++){await run(1);E.pas();if(k%200===0){const c=compte();if(c!=='{}'){mx++;if(mx<5)log('chantier',k,c)}}}log('fini',k,compte(),'erreurs',S.bads?.length??'');
p.teleport(FO.pt(F,3,T==='tour'?-19.5:-17.9,-9));const L=FO.vie(F);const i=T==='tour'?2:1;
for(let a=0;a<200;a++){await run(1);E.pas()}
EAU.crever(F,i);log('fuite',JSON.stringify(F.fui));
for(let s=0;s<110;s+=5){for(let a=0;a<100;a++){await run(1);E.pas()}log(' ',s+5,'s niveau',(F.ino?.[i]??0).toFixed(0),compte(),'fuite',F.fui?.[i]?.t??'-',p.hud?.replace(/§./g,'').slice(0,60))}
log('fin',compte(),JSON.stringify(F.ino));
F.ino[i]=95;for(let s=0;s<30;s+=6){for(let a=0;a<120;a++){F.ino[i]=95;await run(1);E.pas()}log('  forcé à 95',compte(),JSON.stringify(F.ino))}
let q=0;while(q<3000&&(compte()!=='{}')){for(let a=0;a<20;a++){await run(1);E.pas()}q+=20}log('sec après',q/20,'s',JSON.stringify(F.ino),compte());
p.teleport(FO.pt(F,1,T==='tour'?-84:-17.9,T==='tour'?4:-9));F.hp=0;const FU=await import('./src/fusion.js');FU.rompre(F,'Test');for(let s=0;s<60;s+=3){for(let a=0;a<60;a++){await run(1);E.pas()}log('  noyage',s+3,'s',compte(),'cuves',F.cu.map(v=>v|0),'fus',JSON.stringify(F.fus),'cas',F.cas,(F.ino?.[T==='tour'?11:1]??0).toFixed(0));if(!F.fus&&s>30)break}
process.exit(0)
