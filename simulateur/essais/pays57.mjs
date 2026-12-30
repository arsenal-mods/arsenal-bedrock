// Pays : deux factions réunies, alliées sans partager leurs bases, et un coffre commun qui ne perd ni ne duplique rien.
const {world,system,S,Player,ItemStack,log,run,FO,RA,EQ}=await import('./tete.mjs');const im=n=>import('./src/'+n+'.js');const F_=await im('factions'),PA=await im('pays'),PM=await im('pays_menu'),FM=await im('factions_menu'),CO=await im('coffre');
const EN=process.env.LANGUE==='en',T=(fr,en)=>EN?en:fr;let mal=0,nb=0;const v=(t,ok,d='')=>{nb++;log(ok?'ok ':'NON',t,d);if(!ok)mal++};
const nouveau=(n,x)=>{const p=new Player(n,{x:x+.5,y:S.ground(x,0)+1,z:.5});S.connect(p);return p};
const a=nouveau('Alex',0),b=nouveau('Bea',3),s=nouveau('Sacha',6),z=nouveau('Zoe',9);await run(60);
const inv=p=>p.getComponent('minecraft:inventory').container,vide=p=>{inv(p).clearAll()},compte=(p,t)=>{let n=0;for(let i=0;i<inv(p).size;i++){const q=inv(p).getItem(i);if(q?.typeId===t)n+=q.amount}return n};
const dernier=p=>(p.vus.at(-1)?.b??[]).map(x=>x.replace(/§./g,'').split('\n')[0]);
v('sans faction : pas de pays',PA.paysDe(a.id)===undefined);
const L=F_.creer(a,'Loups',1),O=F_.creer(s,'Ours',2),X=F_.creer(z,'Aigles',3);F_.inviter(L,b.id);F_.rejoindre(L,b);
// fonder et inviter par les menus
const nom=T('Nom (2 à 20 caractères)','Name (2 to 20 characters)');
b.script=[];PM.paysMenu(b);await run(20);v('Bea, simple membre, ne peut pas fonder',!dernier(b).some(x=>/Fonder|Found/.test(x)));
a.script=[T('Fonder un pays','Found a country'),{[nom]:'Nordland',[T('Couleur','Colour')]:0},T('Membres','Members'),T('Gouverner','Govern'),T('Inviter une faction','Invite a faction'),'Ours'];PM.paysMenu(a);await run(80);
const P=PA.paysDe(a.id);v('pays fondé, Alex président',P?.n==='Nordland'&&PA.president(P,a.id)&&!PA.president(P,b.id));v('Ours invités, pas encore dedans',!!P?.inv.includes(O.i)&&!PA.paysDe(s.id));
s.script=[T('Rejoindre','Join')];PM.paysMenu(s);await run(40);v('Ours dans le pays',PA.paysDe(s.id)===P&&P.f.length===2);
v('nom de pays déjà pris',PA.refusNomPays('nordland')==='pris');
// alliés, mais chacun ses bases
v('alliés entre factions',RA.friend(a.id,s.id)&&RA.friend(s.id,b.id)&&!RA.friend(a.id,z.id));v('chacun commande ses bases',EQ.chef(b,a.id)&&!EQ.chef(s,a.id));
// déposer
for(const p of[a,b,s,z])vide(p);
const arme=new ItemStack('arsenal:fusil_assaut',1);arme.setDynamicProperty('uid','u7');arme.setDynamicProperty('mods','x2');arme.setLore(['rare']);if(arme.dur)arme.dur.damage=5;
inv(a).setItem(0,new ItemStack('arsenal:balle_556',40));inv(a).setItem(1,arme);inv(a).setItem(2,new ItemStack('minecraft:diamond',30));inv(a).setItem(3,new ItemStack('minecraft:diamond_chestplate',1));
const casq=T('Trésor','Treasury'),dep=T('Déposer','Deposit');
a.script=[casq,dep,'balle_556','fusil_assaut','diamond} x30','diamond_chestplate'];PM.paysMenu(a);await run(120);
v('trois objets rangés',PA.coffre(P).l.length===3&&compte(a,'arsenal:balle_556')===0&&compte(a,'minecraft:diamond')===0,JSON.stringify(PA.coffre(P).l));
v('armure du jeu refusée et gardée',compte(a,'minecraft:diamond_chestplate')===1);
inv(b).setItem(0,new ItemStack('minecraft:diamond',50));b.script=[casq,dep,'diamond} x50'];PM.paysMenu(b);await run(60);
v('les piles se complètent : 80 diamants en 64 + 16',JSON.stringify(PA.coffre(P).l.filter(c=>c.t==='minecraft:diamond').map(c=>c.a))==='[64,16]');
// retirer, depuis l'autre faction
s.script=[casq,'fusil_assaut'];PM.paysMenu(s);await run(60);const r=inv(s).getItem(0);
v('arme retirée à l\'identique',r?.typeId==='arsenal:fusil_assaut'&&r.getDynamicProperty('uid')==='u7'&&r.getDynamicProperty('mods')==='x2'&&r.getLore()[0]==='rare'&&(!arme.dur||r.dur.damage===5));
s.script=[casq,'balle_556',{[T('Quantité','Quantity')]:15}];PM.paysMenu(s);await run(60);v('retrait partiel : 15, il en reste 25',compte(s,'arsenal:balle_556')===15&&PA.coffre(P).l.find(c=>c.t==='arsenal:balle_556').a===25);
// deux joueurs sur la même pile
const u=PA.coffre(P).l.find(c=>c.a===16).u;vide(a);vide(s);const q=T('Quantité','Quantity');
a.script=[casq,'diamond} x16',{[q]:16}];s.script=[casq,'diamond} x16',{[q]:16}];PM.paysMenu(a);PM.paysMenu(s);await run(60);
v('même pile prise une seule fois',compte(a,'minecraft:diamond')+compte(s,'minecraft:diamond')===16&&!PA.coffre(P).l.some(c=>c.u===u));
// inventaire plein
for(let i=0;i<inv(b).size;i++)inv(b).setItem(i,new ItemStack('minecraft:dirt',64));b.script=[casq,'diamond',{[q]:64}];PM.paysMenu(b);await run(60);v('inventaire plein : rien ne sort',PA.coffre(P).l.some(c=>c.t==='minecraft:diamond'&&c.a===64));vide(b);
// changement d'inventaire pendant le menu
inv(b).setItem(0,new ItemStack('minecraft:emerald',10));b.script=[casq,dep,()=>{inv(b).setItem(0,new ItemStack('minecraft:emerald',3));return 0}];PM.paysMenu(b);await run(60);v('inventaire changé : dépôt refusé',compte(b,'minecraft:emerald')===3&&!PA.coffre(P).l.some(c=>c.t==='minecraft:emerald'));vide(b);
// droits
a.script=[T('Membres','Members'),T('Gouverner','Govern'),T('Coffre : qui peut retirer','Chest: who can take')];PM.paysMenu(a);await run(30);vide(b);b.script=[casq,'diamond'];PM.paysMenu(b);await run(40);v('chefs seulement : Bea ne retire pas, Sacha oui',compte(b,'minecraft:diamond')===0&&PA.peutRetirer(P,s.id)&&!PA.peutRetirer(P,b.id));
v('Zoe n\'a aucun droit',!PA.peutRetirer(P,z.id));
// coffre plein
for(let i=PA.coffre(P).l.length;i<PA.places(P);i++)PA.deposer(P,{t:'arsenal:pistolet',a:1,n:'P'+i},1,'essai');v('54 places, pas une de plus',PA.coffre(P).l.length===54&&PA.deposer(P,{t:'arsenal:pistolet',a:1},1,'essai')===0);
v('historique borné',PA.coffre(P).j.length===30);a.script=[casq,T('Historique','History')];PM.paysMenu(a);await run(40);v('historique lisible',/Alex|essai/.test(a.vus.at(-1).x));
const brut=(await im('memoire')).lireMonde('arsenal:coffre_'+P.i);v('sauvegardé dans le monde',JSON.parse(brut).l.length===54);
// écriture refusée par le jeu : rien ne bouge
{const w=world.setDynamicProperty;const c0=PA.coffre(P).l.find(c=>c.t==='minecraft:diamond');const n0=c0.a;world.setDynamicProperty=()=>{throw Error('plein')};const ok=PA.sortirCase(P,c0.u,1,'essai');world.setDynamicProperty=w;v('sauvegarde refusée : retrait annulé',!ok&&PA.coffre(P).l.find(c=>c.u===c0.u).a===n0);S.errs.clear?.()}
// quitter, dissoudre
s.script=[T('Quitter le pays','Leave the country'),0];PM.paysMenu(s);await run(40);v('Ours partis : plus alliés, plus de coffre',!PA.paysDe(s.id)&&!RA.friend(a.id,s.id)&&!PA.peutRetirer(P,s.id));
a.script=[T('Membres','Members'),T('Gouverner','Govern'),T('Dissoudre','Dissolve')];PM.paysMenu(a);await run(40);v('coffre plein : pays gardé',PA.paysDe(a.id)===P);
a.script=[T('Dissoudre la faction','Disband the faction')];FM.factionMenu(a);await run(40);v('coffre plein : dernière faction gardée',F_.factionDe(a.id)===L);
for(const c of[...PA.coffre(P).l])PA.sortirCase(P,c.u,c.a,'essai');
F_.dissoudre(L);v('faction dissoute, coffre vide : le pays disparaît',PA.tousPays().length===0&&world.getDynamicProperty('arsenal:pays')===undefined&&world.getDynamicProperty('arsenal:coffre_'+P.i)===undefined);
// capitale qui s'en va
const N=PA.fonder(O,'Sud',1);PA.inviterFaction(N,X);PA.entrer(N,X);F_.dissoudre(O);v('capitale dissoute : l\'autre faction prend la suite',PA.paysDe(z.id)===N&&PA.president(N,z.id));
v('objets refusés',!CO.decrire(new ItemStack('minecraft:potion',1))&&!CO.decrire(new ItemStack('minecraft:diamond_helmet',1))&&!!CO.decrire(new ItemStack('minecraft:diamond_sword',1)));
const err=[...S.errs].filter(e=>!/Unloaded|zone absente|not valid JSON|InvalidEntity|plein/.test(e[0]));v('aucune erreur',!err.length&&!S.bads.size,JSON.stringify([...err,...S.bads]).slice(0,800));
log('BILAN',(nb-mal)+'/'+nb);process.exit(0);
