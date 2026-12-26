const {world,system,S,Player,log,run,FO,BA,EQ,MI,PL}=await import('./tete.mjs');const im=n=>import('./src/'+n+'.js');const CA=await im('campagne'),MM=await im('main'),PR=await im('prise'),ET=await im('etages');
const p=new Player('Alex',{x:.5,y:S.ground(0,0),z:.5});p.mode='Creative';p.commandPermissionLevel=2;S.connect(p);await run(60);
const menu=async(f,l,t=60)=>{MM.state(p).menu=0;p.menuOuvert=false;p.script=[...l];p.vus.length=0;f().catch(e=>log('EXC',e.stack));await run(t)};
const et=()=>'forts '+FO.tousForts().map(F=>F.t+' '+F.x+','+F.z+' hp'+Math.round(F.hp)).join(' | ')+' phase '+EQ.jeu.b?.phase+' zones '+world.tickingAreaManager.getAllTickingAreas().map(z=>z.identifier).join(' ')+' menus '+p.vus.map(v=>v.t+':'+String(v.d??v.body?.call?'':'').replace(/§./g,'').replace(/\n/g,' ').slice(0,90)+'='+(v.b??[]).map(b=>b.replace(/§./g,'').split('\n')[0]).join('/')).join(' >> ');
await menu(()=>CA.campagneMenu(p),['Normal','LANCER LA MISSION']);while(EQ.jeu.b&&EQ.jeu.b.phase!=='combat')await run(20);log('campagne',et());
await menu(()=>CA.campagneMenu(p),['Tout le reste','Abandonner','Abandonner'],1000);log('abandon',et());
const c0=JSON.stringify(CA.campagne());
await menu(()=>PR.priseMenu(p),['Vies','Vies','LANCER']);let n=0;while(EQ.jeu.b&&EQ.jeu.b.phase!=='combat'&&n++<200)await run(20);log('prise',et());await run(100);
log('vies',EQ.jeu.b?.camp.vies,'pos',JSON.stringify(p.location));
await menu(()=>BA.batailleMenu?.(p)??CA.campagneMenu(p),['Je suis perdu'],40);log('menu',et());
for(let k=0;k<4;k++){world.afterEvents.entityDie.emit({deadEntity:p,damageSource:{cause:'fall'}});await run(80)}log('mort',et());for(let i=0;i<10;i++){await run(400);log(i,et().slice(0,160),p.vus.at(-1)?.t,FO.tousForts().map(F=>FO.working(F)+' '+F.puits).join())};log('après',et(),'mode',p.mode);log('campagne intacte',JSON.stringify(CA.campagne())===c0);
for(const[q,c]of [...S.errs].sort((a,b)=>b[1]-a[1]).filter(e=>!/Unloaded|InvalidEntity|zone absente|OutOfWorld/.test(e[0])).slice(0,8))log('E '+c+' × '+q.slice(0,200));for(const[q,c]of S.bads)log('! '+c+' × '+q.slice(0,200));process.exit(0)
