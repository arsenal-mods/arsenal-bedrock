// La cinématique de l'ascenseur : caméra dans la cabine, jamais dans un bloc, affichage et vue rendus à la fin
const {world,system,S,Player,log,run,FO}=await import('./tete.mjs');const PL=await import('./src/plans.js'),FS=await import('./src/forts.js'),ET=await import('./src/etages.js');
let ko=0;const ok=(c,t)=>{log(c?'ok   ':'ÉCHEC',t);if(!c)ko++};
const a=new Player('Alex',{x:.5,y:S.ground(0,0)+1,z:.5});S.connect(a);await run(60);
a.mode='Creative';FO.begin(a,{t:'tour',th:0,r:0,d:'minecraft:overworld',x:0,y:S.ground(0,60)-1,z:60},undefined,true,true);await run(200);const F=FO.tousForts()[0];let n=0;while(!F.ok&&n++<600)await run(20);await run(60);
const P=PL.PLANS.tour;
for(const [de,vers] of [[0,4],[4,1],[1,-1]]){
  const b=de<0?[-20,1,3]:P.et[de].b,A=FS.pt(F,b[0],b[1],b[2]);a.teleport(A);await run(10);a.cam=undefined;
  ET.passer(a,F,vers);let vus=0,dedans=0,loin=0,mal=0;
  for(let t=0;t<130;t++){await run(1);const c=a.cam?.o?.location;if(!c)continue;vus++;const q=S.get(Math.floor(c.x),Math.floor(c.y),Math.floor(c.z));if(!/air|porte|barriere/.test(q)){dedans++;mal||=q+' t'+t}const l=a.location;if(Math.hypot(c.x-l.x,c.z-l.z)>2.2||c.y-l.y>3)loin++}
  ok(vus>30,`${de} vers ${vers} : caméra pilotée (${vus} images)`);ok(!dedans,`caméra jamais dans un bloc ${mal||''}`);ok(loin<=4,`caméra près du joueur (${loin})`);ok(!a.cam,'vue rendue à la fin');await run(10);ok(!a.cache,'affichage revenu');
}
log(ko?`ÉCHEC ${ko}`:'tout est bon');process.exit(ko?1:0);
