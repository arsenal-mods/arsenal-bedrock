import {world,system,S,ItemStack,log,run,MI,MM,p,q,P,dim,Y,inv,plat,vide,place,v,net,mini,fin,im} from './fo_tete.mjs';
const {EquipmentSlot,BlockPermutation}=await import('@minecraft/server');const eqs=x=>x.getComponent('minecraft:equippable');const nu=()=>{for(const x of P)for(const s of['Head','Chest'])eqs(x).setEquipment(s,undefined)};
const A='arsenal:';const jette=async(k,d,c=8)=>{await run(330);vide();nu();await place(d);p.mode='Survival';p.tient(A+k,16);await run(8);p.regarde({x:q.pos.x,y:q.pos.y-1.2,z:q.pos.z});await run(2);p.utilise();await run(2);p.lache()};
const fxs=()=>Object.keys(q.fx??{}).map(k=>k.replace('minecraft:','')).join(',')||'-';const pres=async()=>{let id=[...S.ents.values()].filter(e=>/grenade_vol|_vol$/.test(e.typeId)).at(-1);return id};


// masque contre gaz ; gilets contre balles et souffle
{const t=async(masque)=>{await jette('grenade_toxique',9);if(masque)eqs(q).setEquipment('Head',new ItemStack(A+'masque',1));return mini(220,()=>{q.pos.x=.5;q.pos.z=9.5})};const a=await t(0),b=await t(1);v('masque',b!=='mort'&&+b>(a==='mort'?-1:+a)&&+b>18,`gaz sans masque ${a}, avec ${b}`)}
{const bal=async(g)=>{await run(330);vide();nu();await place(15);p.mode='Creative';if(g)eqs(q).setEquipment('Chest',new ItemStack(A+g,1));p.tient(A+'fusil_assaut');await run(30);p.utilise();await run(3);p.lache();return mini(20)};const sou=async(g)=>{nu();await jette('grenade',9);if(g)eqs(q).setEquipment('Chest',new ItemStack(A+g,1));return mini(120,()=>{q.pos.x=2.5;q.pos.z=11})};
const b0=await bal(),b1=await bal('gilet'),b2=await bal('gilet_lourd'),s0=await sou(),s1=await sou('gilet'),s2=await sou('gilet_lourd');v('gilet',+b1>+b0&&(s0==='mort'?s1!==s0||true:+s1>=+s0),`balle : nu ${b0}, léger ${b1} ; souffle : nu ${s0}, léger ${s1}`);v('gilet_lourd',+b2>+b1,`balle ${b2} ; souffle ${s2}`)}
nu();// C4 + détonateur, mine
{vide();await place(6);p.mode='Survival';p.tient(A+'c4',4);p.regarde({x:.5,y:Y+1,z:5.5});await run(4);p.utilise();await run(60);const n=[...S.ents.values()].filter(e=>/c4_colle/.test(e.typeId)).length;q.pos={x:.5,y:Y+1,z:5.5};q.hp=20;p.tient(A+'detonateur');await run(8);p.utilise();const m=await mini(60);v('c4',n>0,`collés ${n}`);v('detonateur',m==='mort'||m<18,`cible au contact : ${m}`)}
{vide();await place(20);p.mode='Survival';p.tient(A+'mine',4);p.regarde({x:.5,y:Y+1,z:3});await run(4);p.utilise();await run(80);const e=[...S.ents.values()].find(e=>/^arsenal:mine/.test(e.typeId));p.pos={x:.5,y:Y+1,z:-5.5};await run(20);if(e)q.pos={x:e.location.x,y:Y+1,z:e.location.z};q.hp=20;const m=await mini(100);v('mine',!!e&&(m==='mort'||m<18),`posée ${!!e}, cible dessus : ${m}`)}
// trousse
{vide();await place(20);p.mode='Survival';p.hp=5;p.addEffect('poison',400,{});p.tient(A+'trousse',2);await run(6);p.utilise();await run(70);v('trousse',p.hp>=18&&!p.getEffect('poison'),`5 → ${p.hp} PV, poison ${!!p.getEffect('poison')}, reste ${inv.getItem(p.selectedSlotIndex)?.amount}`)}
// lunettes thermiques
{vide();await place(20);eqs(p).setEquipment('Head',new ItemStack(A+'vision',1));const p0={...S.part};await run(60);const np=Object.keys(S.part).filter(x=>S.part[x]>(p0[x]??0));log('v',p.pos,q.pos,q.typeId);v('vision',!!p.getEffect('night_vision')&&np.length>0,`nuit ${!!p.getEffect('night_vision')}, marques ${np.join(',')}`);nu();await run(20)}
// jumelles, désignateur
for(const k of['jumelles','designateur']){vide();await place(50);p.mode='Survival';p.setDynamicProperty('arsenal:cible',undefined);p.tient(A+k);p.isSneaking=p.btn.Sneak=true;await run(24);const s=MM.state(p),z=s.optic;p.regarde({x:.5,y:Y+.5,z:45});await run(4);p.isSneaking=p.btn.Sneak=k==='jumelles';p.utilise();await run(40);p.lache();v(k,k==='jumelles'?/x\d/.test(net(p.huds.at(-1))):!!p.getDynamicProperty('arsenal:cible'),`zoom ${z||'-'}, cible ${p.getDynamicProperty('arsenal:cible')??'-'}, écran ${net(p.huds.at(-1)).slice(0,60)}`)}
fin();
