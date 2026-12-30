// Grenades et C4 lancés contre un mur, dans un coin, au ras d'une paroi : jamais dans un bloc.
const {world,system,S,Player,ItemStack,log,run}=await import('./tete.mjs');
let mal=0,nb=0;const v=(t,ok,d='')=>{nb++;log(ok?'ok ':'NON',t,ok?'':d);if(!ok)mal++};
const g=S.ground(0,0)-1,Y=g+1;for(let y=Y;y<Y+6;y++)for(let k=-4;k<=4;k++){S.set(4,y,k,'minecraft:stone');S.set(k,y,4,'minecraft:stone')} // un coin
const a=new Player('Alex',{x:3.65,y:Y,z:.5});S.connect(a);await run(60);a.mode='Survival';const inv=a.getComponent('minecraft:inventory').container;a.selectedSlotIndex=0;
const solide=l=>{const t=S.get(Math.floor(l.x),Math.floor(l.y),Math.floor(l.z));return t&&!/air|grass$|flower|fern|dandelion|poppy/.test(t)||t==='minecraft:grass_block'};
const suivre=async(type,n)=>{let pire=0;const vus=new Set();for(let i=0;i<n;i++){await run(1);for(const e of S.ents.values())if(e.typeId===type){vus.add(e.id);if(solide(e.location))pire++}}return[vus.size,pire]};
for(const [nom,yaw,x,z]of[['face au mur',-90,3.65,.5],['dans le coin',-45,3.65,3.65],['le long du mur',0,3.7,-3],['mur, vers le bas',-90,3.65,2]])for(const pitch of[0,50,-30]){
 a.teleport({x,y:Y,z},{rotation:{x:pitch,y:yaw}});await run(20);
 inv.setItem(0,new ItemStack('arsenal:grenade',5));a.utilise();const[n1,p1]=await suivre('arsenal:grenade_vol',75);v('grenade '+nom+' '+pitch,n1>0&&!p1,n1+' vues, '+p1+' ticks dans un bloc');
 inv.setItem(0,new ItemStack('arsenal:c4',5));a.utilise();const[n2,p2]=await suivre('arsenal:c4_colle',40);v('C4 '+nom+' '+pitch,n2>0&&p2<=10&&![...S.ents.values()].some(e=>e.typeId==='arsenal:c4_colle'&&solide(e.location)),n2+' vues, '+p2+' ticks dans un bloc');
 for(const e of[...S.ents.values()])if(e.typeId==='minecraft:item')e.remove();
}
// plafond bas et tranchée d'un bloc de large
{const x0=-20,h=S.ground(x0,0);for(let k=-6;k<=6;k++){for(let y=h;y<h+2;y++){S.set(x0-1,y,k,'minecraft:stone');S.set(x0+1,y,k,'minecraft:stone')}S.set(x0,h+2,k,'minecraft:stone')}
for(const pitch of[-60,0,40]){a.teleport({x:x0+.5,y:h,z:.5},{rotation:{x:pitch,y:20}});await run(20);inv.setItem(0,new ItemStack('arsenal:grenade',5));a.utilise();const[n1,p1]=await suivre('arsenal:grenade_vol',75);v('grenade en couloir '+pitch,n1>0&&!p1,n1+' vues, '+p1);inv.setItem(0,new ItemStack('arsenal:c4',5));a.utilise();await run(40);v('C4 en couloir '+pitch,![...S.ents.values()].some(e=>e.typeId==='arsenal:c4_colle'&&solide(e.location)))}for(const e of[...S.ents.values()])if(e.typeId==='minecraft:item')e.remove()}
const c4=()=>[...S.ents.values()].filter(e=>e.typeId==='arsenal:c4_colle').length,n0=c4();
// support détruit, puis bloc posé sur une charge
const e=[...S.ents.values()].find(q=>q.typeId==='arsenal:c4_colle'&&q.location.x>3.6&&q.location.y>Y+.4);v('une charge est collée au mur',!!e);
if(e){const y0=e.location.y,id=e.id;for(let y=Y;y<Y+6;y++)for(let k=-4;k<=3;k++)S.set(4,y,k,'minecraft:air');await run(60);v('mur détruit : aucune charge ne flotte',![...S.ents.values()].some(q=>q.typeId==='arsenal:c4_colle'&&q.location.x>3.6&&q.location.z<3.5&&q.location.y>Y+.5));v('et aucune ne se perd',c4()===n0,c4()+'/'+n0)}
const err=[...S.errs].filter(e=>!/Unloaded|zone absente|not valid JSON|InvalidEntity/.test(e[0]));v('aucune erreur',!err.length&&!S.bads.size,JSON.stringify([...err,...S.bads]).slice(0,700));
log('BILAN',(nb-mal)+'/'+nb);process.exit(0);
