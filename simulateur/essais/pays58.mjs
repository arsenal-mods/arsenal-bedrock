// Territoires, protection, puissance, diplomatie, guerre, assauts, recherche, colonies, carte.
const {world,system,S,Player,ItemStack,log,run,FO,RA,M}=await import('./tete.mjs');const im=n=>import('./src/'+n+'.js');const F_=await im('factions'),PA=await im('pays'),PM=await im('pays_menu'),DI=await im('diplomatie'),DM=await im('diplomatie_menu'),TE=await im('territoire'),AS=await im('assaut_pays'),CA=await im('carte_pays'),RM=await im('recherche_menu'),FR=await im('frontieres');
const EN=process.env.LANGUE==='en',T=(fr,en)=>EN?en:fr;let mal=0,nb=0;const v=(t,ok,d='')=>{nb++;log(ok?'ok ':'NON',t,ok?'':d);if(!ok)mal++};
const nouveau=(n,x)=>{const p=new Player(n,{x:x+.5,y:S.ground(x,8)+1,z:8.5});S.connect(p);return p};
const a=nouveau('Alex',8),b=nouveau('Bea',12),s=nouveau('Sacha',200),z=nouveau('Zoe',210);await run(60);for(const p of[a,b,s,z])p.mode='Survival';
const L=F_.creer(a,'Loups',1),O=F_.creer(s,'Ours',2);F_.inviter(L,b.id);F_.rejoindre(L,b);const P=PA.fonder(L,'Nordland',0),Q=PA.fonder(O,'Sudland',1);
// carte et claims
const X=F_.creer(z,'Aigles',3),R=PA.fonder(X,'Estland',2);
TE.prendre(P,0,0);TE.prendre(P,1,0);TE.prendre(P,6,0);v('deux claims voisins, le troisième trop loin',TE.claims(P.i)===2&&TE.proprio(8,8)===P&&TE.proprio(20,8)===P&&!TE.proprio(100,8),TE.claimsDe(P.i).join(' '));
PA.nommerOfficier(P,b.id,true);v('officier : oui',PA.cadre(P,b.id));
v('case prise refusée au voisin',TE.refusClaim(Q,0,0)==='pris');
// protection
const y=S.ground(4,4);const bloc=(x,z_)=>({x,y:S.ground(x,z_)-1,z:z_}),pris=l=>S.get(l.x,l.y,l.z)==='minecraft:air';
let l=bloc(4,4);v('étranger : casse refusée',!s.casse(l)&&!pris(l));await run(5);v('message',/Nordland/.test(s.hud??''),s.hud);l=bloc(5,4);v('membre : casse permise',a.casse(l)&&pris(l));
const clic=(p,l,it,face='Up',bl)=>{const e={player:p,block:bl??world.getDimension('minecraft:overworld').getBlock(l),blockFace:face,itemStack:it?new ItemStack(it,1):undefined,isFirstEvent:true,cancel:false};world.beforeEvents.playerInteractWithBlock.emit(e);return !e.cancel};
const faux=(id,l)=>({typeId:id,location:l,dimension:{id:'minecraft:overworld'}});
l=bloc(6,4);v('étranger : ni pose, ni seau',!clic(s,l,'minecraft:dirt')&&!clic(s,l,'minecraft:lava_bucket'));v('étranger : mine et rampe refusées, fusil et minigun libres',!clic(s,l,'arsenal:mine')&&!clic(s,l,'arsenal:lanceur')&&clic(s,l,'arsenal:fusil_assaut')&&clic(s,l,'arsenal:minigun'));
v('coffre fermé, porte fermée',!clic(s,l,undefined,'Up',faux('minecraft:chest',l))&&!clic(s,l,undefined,'Up',faux('minecraft:oak_door',l))&&clic(b,l,undefined,'Up',faux('minecraft:chest',l)));
v('portes du mod : leurs propres règles',clic(s,l,undefined,'Up',faux('arsenal:porte',l)));
{const w=bloc(-1,4);v('pose depuis le bord : refusée',!clic(s,w,'minecraft:dirt','East')&&clic(s,w,'minecraft:dirt','Up'))}
{const w=bloc(-20,4);v('terre libre : tout est permis',clic(s,w,'minecraft:dirt')&&s.casse(w))}
// explosions
const dim=world.getDimension('minecraft:overworld'),trou=(x,z_)=>{let n=0;for(let i=-4;i<=4;i++)for(let k=-4;k<=4;k++)if(S.get(x+i,S.y0??y,z_+k)==='minecraft:air')n++;return n};
const boum=(x,z_,src)=>{const e0=[...Array(9).keys()].flatMap(i=>[...Array(9).keys()].map(k=>[x-4+i,z_-4+k])),yy=S.ground(x,z_)-1,av=e0.filter(([i,k])=>S.get(i,yy,k)!=='minecraft:air').length;dim.createExplosion({x,y:yy+1,z:z_},4,{breaksBlocks:true,source:src});return av-e0.filter(([i,k])=>S.get(i,yy,k)!=='minecraft:air').length};
v('explosion étrangère : le sol tient',boum(24,8,s)===0&&boum(24,8)===0);v('explosion d\'un membre : elle creuse',boum(24,8,a)>0);
// base étrangère
v('base refusée sur une terre étrangère',/Nordland/.test(FO.refuse(s,{t:'tour',th:0,r:0,d:'minecraft:overworld',x:30,y,z:8})??''));
// puissance
const p0=TE.puissanceDe(a.id);world.afterEvents.entityDie.emit({deadEntity:a,damageSource:{cause:'fall'}});v('mort : -3',Math.abs(p0-3-TE.puissanceDe(a.id))<.01);await run(1300);v('temps de jeu : +0,2 par minute',TE.puissanceDe(a.id)>p0-3,TE.puissanceDe(a.id));
let n=2;while(!TE.prendre(P,n,0))n++;v('arrêt à la limite de puissance',TE.refusClaim(P,n,0)==='puissance'&&TE.claims(P.i)<=TE.puissance(P)&&TE.claims(P.i)>50,TE.claims(P.i)+'/'+TE.puissance(P));
v('Sud s\'installe au bord',TE.prendre(Q,n,0)===''&&TE.refusClaim(Q,n-1,0)==='pris');
for(let i=0;i<3;i++)TE.bouger(a.id,-3);v('Nord affaibli : son bord se prend',TE.faible(P)&&TE.refusClaim(Q,n-1,0)===''&&TE.prendre(Q,n-1,0)===''&&TE.proprioCase(n-1,0)===Q);
TE.reglerMonde('illim',true);v('règle illimitée',!TE.faible(P)&&TE.refusClaim(P,n-2,1)==='');TE.reglerMonde('illim',false);for(let i=0;i<9;i++)TE.bouger(a.id,9);
// alliance
v('neutres au départ',!RA.friend(a.id,s.id));
a.script=['Sudland',T('Proposer une alliance','Offer an alliance')];DM.diplomatieMenu(a,P);await run(40);s.script=[T('Accepter','Accept')];DM.diplomatieMenu(s,Q);await run(40);
v('alliance : les défenses ne se visent plus',DI.lien(P.i,Q.i)?.t==='allie'&&RA.friend(a.id,s.id)&&RA.friend(s.id,b.id));
l=bloc(7,4);v('allié : portes oui, coffres non',clic(s,l,undefined,'Up',faux('minecraft:oak_door',l))&&!clic(s,l,undefined,'Up',faux('minecraft:chest',l))&&!s.casse(l));P.al=3;v('droit de construire donné',s.casse(l));P.al=1;
v('pas de guerre contre un allié',DI.declarer(P.i,Q.i,0)===undefined);DI.rompre(P.i,Q.i);
// colonie et guerre
DI.demander(Q.i,R.i,'colonie');const pu=TE.puissance(Q);DI.accepter(DI.demandes(R.i)[0]);v('colonie : +5 à l\'empire, amis',DI.empireDe(R.i)===Q.i&&TE.puissance(Q)===pu+5&&RA.friend(s.id,z.id));
const g=DI.declarer(P.i,R.i,1);v('guerre à une colonie : l\'empire entre en guerre',g?.length===2&&DI.enGuerreP(P.i,Q.i)&&DI.enGuerreP(P.i,R.i)&&!RA.friend(a.id,s.id));
v('en guerre sans assaut : terres encore protégées',!s.casse(bloc(3,3)));
a.script=['Sudland',T('Lancer un assaut','Launch an assault'),T('Court','Short')];DM.diplomatieMenu(a,P);await run(40);const A=AS.assautDe(P.i);v('assaut lancé, en préparation',A?.ph===0&&A.a===P.i&&!s.casse(bloc(3,3)));v('un seul à la fois',AS.refusAssaut(Q.i,P.i)==='encours');
await run(61*20);v('combat : zone chez Sudland',A.ph===1&&TE.proprio(A.z.x,A.z.z)===Q,JSON.stringify(A));v('protections tombées entre eux',s.casse(bloc(3,3)));v('pas pour un tiers',!z.casse(bloc(2,3)));
a.teleport({x:A.z.x+.5,y:S.ground(A.z.x,A.z.z)+1,z:A.z.z+.5});await run(20*40);v('tenir la zone rapporte',A.pt[0]>=9&&A.pt[1]===0,A.pt.join());v('affichage du score',/Nordland/.test((a.hud??'').replace(/§./g,'')),a.hud);
s.teleport({x:A.z.x+2.5,y:S.ground(A.z.x,A.z.z)+1,z:A.z.z+.5});await run(30);const d0=A.pt[0];await run(100);v('zone disputée : rien',A.pt[0]===d0);
world.afterEvents.entityDie.emit({deadEntity:s,damageSource:{cause:'entityAttack',damagingEntity:a}});v('élimination : +5',A.pt[0]===d0+5&&DI.palmares(P.i).k===1);
s.teleport({x:600.5,y:S.ground(600,0)+1,z:.5});const c0=TE.claims(P.i),q0=TE.claims(Q.i),f0=TE.puissanceDe(s.id);await run(20*760);
v('assaut gagné : claims pris, perdant affaibli',!AS.assautDe(P.i)&&TE.claims(P.i)===c0+Math.min(3,q0)&&TE.claims(Q.i)===q0-Math.min(3,q0)&&TE.puissanceDe(s.id)<f0&&DI.palmares(P.i).v===1,[c0,TE.claims(P.i),q0,TE.claims(Q.i),f0,TE.puissanceDe(s.id)].join());
v('protections revenues',!s.casse(bloc(2,2)));
// paix
s.script=['Nordland',T('Capituler','Surrender')];DM.diplomatieMenu(s,Q);await run(40);v('Sud, empire, ne peut pas se soumettre',!DI.demandes(P.i).length);S.bads.clear();
DI.demander(Q.i,P.i,'paix0');a.script=[T('Accepter','Accept')];DM.diplomatieMenu(a,P);await run(40);v('paix : trêve',DI.lien(P.i,Q.i)?.t==='treve'&&DI.declarer(Q.i,P.i,0)===undefined);
v('Estland se libère',DI.declarer(R.i,Q.i,0)?.length===1&&!DI.empireDe(R.i));
// recherche
PA.deposer(P,{t:'minecraft:iron_ingot',a:64},64,'x');const ch=()=>{a.script=[T('Logistique','Logistics'),0];RM.rechercheMenu(a,P)};ch();await run(40);v('recherche refusée sans or',!PA.recherche(P,'log')&&PA.compter(P,'minecraft:iron_ingot')===64);
PA.deposer(P,{t:'minecraft:gold_ingot',a:20},64,'x');ch();await run(40);v('recherche payée : 63 places',PA.recherche(P,'log')===1&&PA.places(P)===63&&PA.compter(P,'minecraft:iron_ingot')===0&&PA.compter(P,'minecraft:gold_ingot')===4);
PA.deposer(P,{t:'minecraft:iron_ingot',a:64,n:'Rare'},64,'x');v('un objet nommé ne sert jamais à payer',PA.compter(P,'minecraft:iron_ingot')===0);
// capitale, classement, frontières
a.teleport({x:8.5,y:S.ground(8,8)+1,z:8.5});await run(20);a.script=[T('Voyages','Travel'),T('Placer la capitale','Set the capital')];PM.paysMenu(a);await run(40);v('capitale placée',!!P.ca);
a.teleport({x:60.5,y:S.ground(60,60)+1,z:60.5});await run(20);a.script=[T('Voyages','Travel'),T('Capitale','Capital')];PM.paysMenu(a);await run(130);v('voyage à la capitale',Math.hypot(a.location.x-P.ca.x,a.location.z-P.ca.z)<1,JSON.stringify(a.location));
a.script=[T('Diplomatie','Diplomacy'),T('Classement','Rankings'),T('Classement mondial','World rankings')];PM.paysMenu(a);await run(20);v('classement',/1\. .*Nordland/.test(a.vus.at(-1).x.replace(/§./g,'')),a.vus.at(-1).x);
CA.frontieres(a,2);await run(60);FR.marcheurs.add(a.id);a.teleport({x:8.5,y:S.ground(8,-8)+1,z:-8.5});await run(20);v('revendiquer en marchant',TE.proprioCase(0,-1)===P);
// sauvegarde et dissolution
await run(5);v('claims enregistrés',Object.values(JSON.parse((await im('memoire')).lireMonde('arsenal:claims')))[0].length===TE.claims(P.i));
F_.dissoudre(X);v('pays disparu : ses liens aussi',!DI.lien(Q.i,R.i)&&!PA.paysNo(R.i));
// le registre : un pays en une étape, accroupi la carte
const w=nouveau('Will',30);await run(40);w.mode='Survival';w.getComponent('minecraft:inventory').container.setItem(0,new ItemStack('arsenal:registre_pays',1));w.selectedSlotIndex=0;
w.script=[T('Fonder un pays','Found a country'),{[T('Nom (2 à 20 caractères)','Name (2 to 20 characters)')]:'Loups',[T('Couleur','Colour')]:3}];w.utilise();await run(60);v('registre : pays fondé en une étape, faction sans doublon',PA.paysDe(w.id)?.n==='Loups'&&F_.factionDe(w.id)?.n==='Loups 2'&&PA.president(PA.paysDe(w.id),w.id),JSON.stringify(F_.factionDe(w.id)));
await run(20);w.isSneaking=true;w.script=[];w.vus.length=0;w.utilise();await run(20);v('accroupi : la carte',[...S.ents.values()].some(e=>e.typeId==='arsenal:ecran_carte'));w.isSneaking=false;await run(30);w.isSneaking=true;await run(20);v('accroupi : elle se ferme',![...S.ents.values()].some(e=>e.typeId==='arsenal:ecran_carte'));await run(20);
w.isSneaking=false;const app=async(n,e)=>{for(let i=0;i<n;i++){world.afterEvents.playerButtonInput.emit({player:w,button:'Sneak',newButtonState:'Pressed'});await run(e)}};
w.vus.length=0;await app(2,5);await run(40);v('deux appuis : rien',!w.vus.length);await app(3,15);await run(30);v('trois appuis lents : rien',!w.vus.length);await app(3,5);await run(10);v('trois appuis rapides : le menu du pays',/Loups/.test(w.vus[0]?.t??''),w.vus[0]?.t);
const y2=nouveau('Yan',36);await run(200);v('à l\'arrivée : message et registre',y2.msgs.some(m=>/\/pays/.test(m))&&[0,1,2,3].some(i=>y2.inv.getItem(i)?.typeId==='arsenal:registre_pays'),y2.msgs.join('|'));
const err=[...S.errs].filter(e=>!/Unloaded|zone absente|not valid JSON|InvalidEntity/.test(e[0]));v('aucune erreur',!err.length&&!S.bads.size,JSON.stringify([...err,...S.bads]).slice(0,900));
log('BILAN',(nb-mal)+'/'+nb);process.exit(0);
