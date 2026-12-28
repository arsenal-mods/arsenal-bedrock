// Factions : créer, inviter, rejoindre par les menus ; puis qui peut se servir de la base de qui, et quitter.
const {world,system,S,Player,log,run,FO,MI,RA,EQ}=await import('./tete.mjs');const im=n=>import('./src/'+n+'.js');const F_=await im('factions'),FM=await im('factions_menu'),MN=await im('menus');
const EN=process.env.LANGUE==='en',T=(fr,en)=>EN?en:fr;let mal=0,nb=0;const v=(t,ok,d='')=>{nb++;log(ok?'ok ':'NON',t,d);if(!ok)mal++};
const nouveau=(n,x)=>{const p=new Player(n,{x:x+.5,y:S.ground(x,0)+1,z:.5});S.connect(p);return p};
const a=nouveau('Alex',0),s=nouveau('Sacha',3),z=nouveau('Zoe',6);await run(60);
const titres=p=>p.vus.map(f=>f.t.replace(/§./g,''));
// Alex crée, puis invite Sacha
a.script=[T('Créer une faction','Create a faction'),{[T('Nom (2 à 20 caractères)','Name (2 to 20 characters)')]:'Les Loups',[T('Couleur','Colour')]:1},T('Inviter un joueur','Invite a player'),'Sacha'];FM.factionMenu(a);await run(60);
const L=F_.factionDe(a.id);v('faction créée, Alex chef',L?.n==='Les Loups'&&L.chef===a.id&&L.c===1,JSON.stringify(L));v('Sacha invité, pas encore membre',!!L?.inv.includes(s.id)&&!F_.factionDe(s.id));
s.script=[T('Rejoindre','Join')];FM.factionMenu(s);await run(40);v('Sacha a rejoint',F_.factionDe(s.id)===L);v('Zoe dehors',!F_.factionDe(z.id)&&!F_.rejoindre(L,z));
v('nom déjà pris refusé',F_.refusNom('les loups')==='pris'&&F_.creer(z,'LES LOUPS')===undefined);
// Alex pose une base
a.mode='Creative';FO.begin(a,{t:'tour',th:0,r:0,d:'minecraft:overworld',x:0,y:S.ground(0,60)-1,z:60},undefined,true,true);await run(200);let n=0;const F=FO.tousForts()[0];while(!F.ok&&n++<600)await run(20);v('base construite',!!F?.ok&&F.o===a.id);a.mode='Survival';await run(40);
const rampes=()=>MI.bases.filter(b=>b.lot===F.id&&b.k==='lm');
v('Sacha commande la base, pas Zoe',EQ.chef(s,F.o)&&!EQ.chef(z,F.o));
v('rampes : Sacha oui, Zoe non',rampes().length>0&&rampes().every(b=>MI.mayUse(s,b))&&rampes().every(b=>!MI.mayUse(z,b)),rampes().length+' rampes');
v('radar et défense : Sacha ami, Zoe non',RA.friend(a.id,s.id)&&RA.friend(s.id,a.id)&&!RA.friend(a.id,z.id));
v('repli : Alex seul',FO.repliable(a,F)&&!FO.repliable(s,F)&&!FO.repliable(z,F));
for(const q of[s,z])q.teleport({x:F.x+2.5,y:F.y+1,z:F.z+.5});await run(10);
s.vus.length=0;s.script=[];MN.accueil(s);await run(20);const acc=s.vus.at(-1)?.b.map(x=>x.replace(/§./g,'').split('\n')[0])??[];v('menu de Sacha : Ma base et Réparer',acc.includes(T('Ma base','My base'))&&acc.includes(T('RÉPARER','REPAIR')),acc.join(' / '));
s.vus.length=0;s.script=[T('Ma base','My base')];MN.accueil(s);await run(30);const mb=s.vus.at(-1)?.b.map(x=>x.replace(/§./g,'').split('\n')[0])??[];v('Sacha ouvre la base, sans bouton Replier',mb.length>3&&!mb.some(x=>x.includes(T('Replier','Fold'))),mb.join(' / '));
s.script=[];FO.pack(s,F);await run(20);v('repli refusé à Sacha',FO.tousForts().includes(F)&&/Alex/.test(s.hud??''),s.hud);
z.vus.length=0;z.script=[];MN.accueil(z);await run(20);v('Zoe ne voit ni Ma base ni Réparer',!z.vus.at(-1)?.b.some(x=>/Ma base|RÉPARER|My base|REPAIR/.test(x)));
// Sacha tire depuis une rampe d'Alex
const b=rampes()[0];Object.assign(b,{m:1,cx:900,cz:60,exact:true});const av=MI.flying.length;MI.launch(b,s,0);await run(120);v('Sacha tire depuis la rampe d\'Alex',MI.flying.length>av,(s.hud??''));
// Sacha quitte : la base reste à Alex
s.script=[T('Quitter la faction','Leave the faction'),0];FM.factionMenu(s);await run(60);v('Sacha a quitté',!F_.factionDe(s.id)&&!EQ.chef(s,F.o)&&!MI.mayUse(s,rampes()[0])&&!RA.friend(a.id,s.id));
// Sacha pose sa base puis s'en va : elle reste à la faction, au nom d'Alex
F_.inviter(L,s.id);F_.rejoindre(L,s);
s.mode='Creative';s.teleport({x:200.5,y:S.ground(200,0)+1,z:.5});await run(20);FO.begin(s,{t:'tour',th:0,r:0,d:'minecraft:overworld',x:200,y:S.ground(200,60)-1,z:60},undefined,true,true);await run(200);const G=FO.tousForts().find(o=>o.o===s.id);n=0;while(G&&!G.ok&&n++<600)await run(20);s.mode='Survival';await run(20);
s.script=[T('Quitter la faction','Leave the faction'),0];FM.factionMenu(s);await run(60);
v('base de Sacha restée à la faction',!!G&&!F_.factionDe(s.id)&&G.o===a.id&&G.on==='Alex'&&!EQ.chef(s,G.o)&&FO.repliable(a,G)&&!FO.repliable(s,G));
v('ses machines avec elle',!!G&&MI.bases.filter(b=>b.lot===G.id).length>0&&MI.bases.filter(b=>b.lot===G.id).every(b=>b.o===a.id&&MI.mayUse(a,b)&&!MI.mayUse(s,b)));
// le chef s'en va : le suivant dirige ; le dernier parti, la faction disparaît
F_.inviter(L,s.id);F_.rejoindre(L,s);F_.retirer(L,a.id);v('chef parti : Sacha dirige et reçoit les bases',L.chef===s.id&&F.o===s.id&&EQ.chef(s,F.o)&&!EQ.chef(a,F.o));
v('sauvegardé dans le monde',String(world.getDynamicProperty('arsenal:factions')).includes('Les Loups'));
F_.retirer(L,s.id);v('plus personne : faction supprimée',F_.factions().length===0&&world.getDynamicProperty('arsenal:factions')===undefined);
const err=[...S.errs].filter(e=>!/Unloaded|zone absente|not valid JSON|InvalidEntity/.test(e[0]));v('aucune erreur',!err.length&&!S.bads.size,JSON.stringify([...err,...S.bads]).slice(0,600));
log('BILAN',(nb-mal)+'/'+nb);process.exit(0);
