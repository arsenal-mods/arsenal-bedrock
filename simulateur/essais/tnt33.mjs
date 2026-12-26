// TNT Wars : partie complète. arguments : graine, équipes, niveau de l'ordinateur, mode (joue | passif | ia), écart
let sd=Number(process.argv[2]??1);Math.random=()=>{sd=(sd*1103515245+12345)%2147483648;return sd/2147483648};
const {world,system,S,Player,log,run,perf,EQ}=await import('./tete.mjs');const OP=await import('./src/operateur.js'),TW=await import('./src/tntwars.js'),MA=await import('./src/main.js'),PL=await import('./src/tntplan.js');
const n=Number(process.argv[3]??2),ia=Number(process.argv[4]??1),mode=process.argv[5]??'joue',ec=Number(process.argv[6]??1);const p=new Player('Alex',{x:.5,y:S.ground(0,0),z:.5});p.mode='Survival';p.commandPermissionLevel=2;S.connect(p);await run(80);
const {ItemStack}=await import('@minecraft/server');p.inv.setItem(3,new ItemStack('minecraft:diamond',17));p.inv.setItem(30,new ItemStack('minecraft:bread',5));p.eq.Head=new ItemStack('minecraft:iron_helmet');
const huds=(k=1)=>p.huds.slice(-k).join(' ¦ ').replace(/§./g,'');const T=()=>EQ.jeu.t;const sol0=S.get(5,S.ground(5,5)-1,5),pose0=S.pose??0;
p.script=['TNT Wars',n===3?'1 contre 1 contre 1':'1 contre 1',{'Préparation (minutes)':0,"Niveau de l'ordinateur":ia,'Écart':ec,'Vent qui dévie les obus':false},];OP.operateurMenu(p);await run(40);log('phase',T()?.ph,huds());const t0=system.currentTick;await run(4000,()=>T()?.ph==='pose');log('construit en',((system.currentTick-t0)/20).toFixed(1)+' s','Y',T()?.Y,'phase',T()?.ph,'blocs posés',(S.pose??0)-pose0,'Alex',JSON.stringify(p.pos),p.mode,'diamants',p.inv.s.some(q=>q?.typeId==='minecraft:diamond'));
if(!T()){log(p.msgs.slice(-3));process.exit(0)}
const e=T().eq[0],G=T().eq[1];log('équipes',T().eq.map(q=>q.noms.join()+' '+q.x+','+q.z+' r'+q.r).join(' | '),'inventaire',p.inv.s.filter(Boolean).map(q=>q.typeId.replace(/.*:/,'')+'x'+q.a).join(' '));
await run(260,()=>T().ph!=='combat');log('combat',T().ph,huds());
// commande de tir près du canon 0
const at=(q,a)=>{const f=[[0,1],[-1,0],[0,-1],[1,0]][q.r];return{x:q.x+f[0]*a[2]-f[1]*a[0]+.5,y:T().Y+a[1],z:q.z+f[1]*a[2]+f[0]*a[0]+.5}};
const tir=q=>p.tient?.(q);if(mode==='ia'){e.ia=true}
const reste=()=>T()?.eq.map(q=>q.gen.join('')+(q.out?'X':'')+' canons '+q.canons.map(c=>c.hs?'-':'o').join('')).join(' | ');
if(mode==='joue'){const w=at(e,[-7,6,2.5]);p.teleport(w);tir('arsenal:boutefeu');const b=at(G,[-9,2,-4]);await run(6);
 let best=[1e9];for(let s=-10;s<72;s+=1){const cap=Math.atan2(-(b.x-w.x),b.z-w.z)*57.2958;p.r={x:-s,y:cap};}
 log('en main :',huds());for(let k=0;k<3;k++){p.isSneaking=true;MA.state(p).menu=0;p.utilise();p.isSneaking=false;await run(12);log('obus :',huds())}
 let sit=20;for(let k=0;k<14&&T()?.ph==='combat';k++){const c=Math.atan2(-(b.x-w.x),b.z-w.z)*57.2958;p.teleport(w);p.r={x:-sit,y:c};await run(8);const n0=S.booms;p.utilise();await run(75);if(k<4)log('tir',k,'site',sit,'explosions',S.booms-n0,reste(),huds());sit+=2}
 const M0=T()?.eq[0].mis;await run(420);if(T()){p.teleport(at(e,[0,6,-2]));const d=at(G,[0,8,-3]),h=p.getHeadLocation();p.r={x:-Math.atan2(d.y-h.y,Math.hypot(d.x-h.x,d.z-h.z))*57.3,y:Math.atan2(-(d.x-h.x),d.z-h.z)*57.3};await run(4);log('missile :',huds());p.utilise();await run(3);log(huds(),'engins',[...S.ents.values()].filter(q=>/missile_tw/.test(q.typeId)).length);await run(140);log('après missile',reste())}}
perf('début');for(let m=1;m<=40&&T()&&T().ph!=='fin';m++){await run(1200,()=>T()&&T().ph!=='fin');if(p.hp>0&&mode!=='ia')p.hp=20;log(m+' min',reste(),'Alex y',Math.round(p.pos.y-(T()?.Y??0)),'morts',p.morts??0,p.mode,huds())}
perf('partie');log(p.msgs.filter(x=>/TNT|CAISSE/.test(x)).slice(-7).map(x=>x.replace(/§./g,'').slice(0,240)));p.script=['Terminer'];await run(900);log('fini',!T(),'Alex',JSON.stringify(p.pos),p.mode,'diamants',p.inv.s.map((q,i)=>q&&i+':'+q.typeId+'x'+q.a).filter(Boolean).join(' '),'casque',p.eq.Head?.typeId,'règles',JSON.stringify(world.gameRules));
let r=0;for(let x=-90;x<=90;x++)for(let z=-90;z<=90;z++)for(let y=110;y<270;y++)if(S.get(x,y,z)!=='minecraft:air')r++;log('blocs restants dans le ciel',r,'sol intact',S.get(5,S.ground(5,5)-1,5)===sol0,'entités',[...S.ents.values()].filter(q=>/canon_tnt|obus|missile_tw|largage|item/.test(q.typeId)).length,'zones',S.areas.size);
log('erreurs');for(const[k,c]of [...S.errs].sort((a,b)=>b[1]-a[1]).slice(0,14))log('  '+c+' × '+k);for(const[k,c]of S.bads)log('  ! '+c+' × '+k);process.exit(0);
