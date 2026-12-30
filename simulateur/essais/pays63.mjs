// Grades, permissions, accès par case, argent, taxes, adhésion, points, soutien d'alliés, historique, commandes, fiche de la carte.
const {world,system,S,Player,ItemStack,log,run}=await import('./tete.mjs');const im=n=>import('./src/'+n+'.js');const F_=await im('factions'),PA=await im('pays'),PM=await im('pays_menu'),DI=await im('diplomatie'),DM=await im('diplomatie_menu'),TE=await im('territoire'),AS=await im('assaut_pays'),CA=await im('carte_pays'),BQ=await im('banque'),NI=await im('niveau'),GE=await im('gestion'),CO=await im('commandes');
const EN=process.env.LANGUE==='en',T=(fr,en)=>EN?en:fr;let mal=0,nb=0;const v=(t,ok,d='')=>{nb++;log(ok?'ok ':'NON',t,ok?'':d);if(!ok)mal++},net=t=>String(t??'').replace(/§./g,'');
const nouveau=(n,x)=>{const p=new Player(n,{x:x+.5,y:S.ground(x,8)+1,z:8.5});S.connect(p);return p};
const a=nouveau('Alex',8),b=nouveau('Bea',12),s=nouveau('Sacha',200),z=nouveau('Zoe',210),c=nouveau('Carl',10),d=nouveau('Dora',11);await run(60);for(const p of[a,b,s,z,c,d])p.mode='Survival';
const L=F_.creer(a,'Loups',1);F_.inviter(L,b.id);F_.rejoindre(L,b);const P=PA.fonder(L,'Nordland',0),Q=PA.fonder(F_.creer(s,'Ours',2),'Sudland',1),R=PA.fonder(F_.creer(z,'Aigles',3),'Estland',2);
for(let x=0;x<3;x++)for(let k=0;k<3;k++)TE.prendre(P,x,k);TE.prendre(Q,12,0);TE.prendre(Q,13,0);TE.prendre(R,15,0);
const cmd=async(p,...m)=>{S.cmds['arsenal:f']({sourceEntity:p},...m);await run(14)},dit=p=>net(p.msgs.at(-1)),bloc=(x,k)=>({x,y:S.ground(x,k)-1,z:k});
// adhésion
await cmd(c,'join','Nordland');v('pays fermé : entrée refusée',!PA.paysDe(c.id)&&/invitation/.test(dit(c)),dit(c));
P.ou=true;await cmd(c,'join','nord');v('pays ouvert : entré comme recrue',PA.paysDe(c.id)===P&&PA.rang(P,c.id)===0&&F_.factionDe(c.id)===L);P.ou=false;
await cmd(b,'invite','Dora');v('Bea, membre, ne peut pas inviter',!PA.paysDe(d.id)&&!P.ij?.includes(d.id),dit(b));await cmd(a,'invite','Dora');d.script=[T('Rejoindre Nordland','Join Nordland')];PM.paysMenu(d);await run(30);v('invitée depuis la commande, entrée par le menu',PA.paysDe(d.id)===P&&PA.rang(P,d.id)===1,JSON.stringify(P));
// grades et accès
v('recrue : ne casse pas ; membre : si',!c.casse(bloc(4,4))&&b.casse(bloc(5,4)));await cmd(a,'promote','Bea');v('Bea officier',PA.rang(P,b.id)===2&&PA.peut(P,b.id,'claim'));await cmd(b,'promote','Carl');v('un officier ne nomme personne',PA.rang(P,c.id)===0);
a.script=[0+0];b.script=[];GE.accesMenu(b,P,0,0);await run(6);v('menu d\'accès : pays, recrue et étrangers',(b.vus.at(-1)?.b??[]).map(net).filter(q=>/Sudland|Estland|Carl|Sacha/.test(q)).length===4,JSON.stringify(b.vus.at(-1)?.b));
a.script=['Carl'];GE.accesMenu(a,P,0,0);await run(20);v('accès donné sur une seule case',c.casse(bloc(4,4))&&!c.casse(bloc(20,4)));PA.changerAcces(P,'0,0','p',R.i);v('accès donné à un pays entier',z.casse(bloc(6,4))&&!z.casse(bloc(21,4))&&!s.casse(bloc(7,4)));
TE.rendre(P,0,0);TE.prendre(P,0,0);v('case rendue : accès oubliés',!PA.accesDe(P,'0,0'));
a.script=[{[T('Construire et casser','Build and break')]:2}];GE.droitsMenu(a,P,()=>{});await run(20);v('construire réservé aux officiers',!d.casse(bloc(8,4))&&b.casse(bloc(8,4)));PA.reglerDroit(P,'batir',1);
// argent
const inv=p=>p.getComponent('minecraft:inventory').container;for(const p of[a,b])inv(p).clearAll();inv(a).setItem(0,new ItemStack('minecraft:diamond',10));const rare=new ItemStack('minecraft:diamond',5);rare.nameTag='Coeur';inv(a).setItem(1,rare);
a.script=[T('Trésor','Treasury'),T('Banque','Bank'),T('Vendre','Sell'),0,{[T('Quantité','Quantity')]:8}];PM.paysMenu(a);await run(50);v('huit diamants vendus 640',BQ.solde(a.id)===640&&BQ.possede(a,'minecraft:diamond')===2&&inv(a).getItem(1)?.amount===5,BQ.solde(a.id));
v('plus que possédé : refusé',BQ.vendre(a,'minecraft:diamond',3)===0);a.mode='Creative';v('créatif : rien ne se vend',BQ.vendre(a,'minecraft:diamond',1)===0);a.mode='Survival';
v('achat au double',BQ.acheter(a,'minecraft:iron_ingot',5)&&BQ.solde(a.id)===580&&BQ.possede(a,'minecraft:iron_ingot')===5);v('achat trop cher : refusé',!BQ.acheter(a,'minecraft:netherite_ingot',1)&&BQ.solde(a.id)===580);
P.or=0;if(P.ob)P.ob.l=[];await cmd(a,'deposit','400');v('versé au pays',BQ.banque(P)===400&&BQ.solde(a.id)===180);await cmd(d,'withdraw','50');v('membre : retrait refusé',BQ.banque(P)===400);await cmd(b,'withdraw','50');v('officier : retrait noté',BQ.banque(P)===350&&BQ.solde(b.id)===50&&P.jo[0][1]==='retire');
await cmd(b,'withdraw','-20');await cmd(b,'withdraw','9999');await cmd(b,'withdraw','abc');v('montants absurdes refusés',BQ.banque(P)===350&&BQ.solde(b.id)===50);
BQ.reglerPaie(P,'tx',[0,10,30,0,0]);BQ.reglerPaie(P,'sa',[0,0,0,0,100]);BQ.regler(b);v('premier jour offert',BQ.solde(b.id)===50);BQ.regler(b,true);v('taxe prélevée',BQ.solde(b.id)===20&&BQ.banque(P)===380);BQ.regler(b,true);v('taxe : jamais de dette',BQ.solde(b.id)===0&&BQ.banque(P)===400);BQ.regler(a,true);v('salaire versé',BQ.solde(a.id)===280&&BQ.banque(P)===300);
v('payer un pays',BQ.payerPays(P,Q,100)&&BQ.banque(Q)===100&&BQ.banque(P)===200);
// niveau, points
v('niveau croissant',NI.niveau(P)>NI.niveau(R)&&NI.note(P)===NI.detail(P).reduce((t,q)=>t+q[2],0),NI.niveau(P)+' '+NI.niveau(R));
a.teleport({x:20.5,y:S.ground(20,20)+1,z:20.5});await run(20);await cmd(a,'setwarp','Port','Nord');await cmd(a,'sethome');v('point et capitale posés',P.wa?.[0]?.n==='Port Nord'&&!!P.ca);await cmd(d,'setwarp','Mine');v('membre : pas de point',P.wa.length===1);
d.teleport({x:100.5,y:S.ground(100,100)+1,z:100.5});await run(20);await cmd(d,'warp','port','nord');await run(120);v('voyage au point',Math.hypot(d.location.x-20.5,d.location.z-20.5)<1,JSON.stringify(d.location));
// messages et plaques
s.msgs.length=z.msgs.length=b.msgs.length=0;DI.demander(P.i,R.i,'allie');DI.accepter(DI.demandes(R.i)[0]);S.cmds['arsenal:ff']({sourceEntity:a},'salut','le','pays');await run(10);v('/ff : le pays seulement',b.msgs.some(m=>/salut le pays/.test(m))&&!z.msgs.some(m=>/salut/.test(m)));S.cmds['arsenal:fa']({sourceEntity:a},'aux','armes');await run(10);v('/fa : les alliés aussi, pas les autres',z.msgs.some(m=>/aux armes/.test(m))&&!s.msgs.some(m=>/aux armes/.test(m)));
await run(50);v('pays devant le nom',/Nordland .*Alex/.test(net(a.nameTag)),a.nameTag);
// missiles
PA.tir.suite(a.id,1,'minecraft:overworld',200,8);v('missile inscrit des deux côtés',P.mi?.[0]?.[1]===1&&P.mi[0][3]==='Sudland'&&Q.mi?.[0]?.[1]===0&&Q.mi[0][3]==='Nordland');
// assaut avec soutien
DI.declarer(P.i,Q.i,0);const A=AS.lancerAssaut(P.i,Q.i,0);v('allié prévenu',z.msgs.some(m=>/Nordland/.test(m)&&/assaut|assault/.test(m)));v('Estland ne peut pas soutenir l\'ennemi',AS.refusSoutien(A,1,R.i)==='ami');
z.script=[T('Soutenir','Support')];DM.diplomatieMenu(z,R);await run(20);v('demande envoyée, pas encore dedans',A.q.length===1&&AS.camp(A,R.i)===-1);b.script=[T('Accepter le soutien','Accept the support')];DM.diplomatieMenu(b,P);await run(20);v('soutien accepté',AS.camp(A,R.i)===0);
await run(61*20);v('le soutien combat chez l\'ennemi, ses terres restent fermées',z.casse(bloc(195,4))&&!s.casse(bloc(245,4))&&s.casse(bloc(9,4)));
s.teleport({x:260.5,y:S.ground(260,8)+1,z:8.5});await run(5);A.pt[1]=0;z.teleport({x:A.z.x+.5,y:S.ground(A.z.x,A.z.z)+1,z:A.z.z+.5});await run(20*20);v('le soutien marque pour son camp',A.pt[0]>=4&&A.pt[1]===0,A.pt.join());A.pt[0]=85;v('au-delà de 80 points : trop tard',(()=>{A.s[0]=[];const r=AS.refusSoutien(A,0,R.i);A.s[0]=[R.i];return r})()==='tard');
const oq=BQ.banque(Q),op=BQ.banque(P);await run(20*62);v('premier à 100 : fini avant la deuxième zone',!AS.assautDe(P.i)&&A.pt[0]===100&&A.ph===1,A.pt.join()+' '+A.ph);
v('MMR et réparations',DI.palmares(P.i).m===25&&DI.palmares(R.i).m===5&&DI.palmares(Q.i).m===0&&BQ.banque(P)===op+Math.floor(oq*.1)&&BQ.banque(Q)===oq-Math.floor(oq*.1));v('historique des deux pays',P.ha?.[0]?.[4]===1&&P.ha[0][6]==='Estland'&&Q.ha?.[0]?.[4]===0,JSON.stringify(P.ha));
a.script=[T('Membres','Members'),T('Historique','History'),T('Assauts','Assaults')];PM.paysMenu(a);await run(30);v('historique lisible',/100 - 0.*Sudland/.test(net(a.vus.at(-1).x)),a.vus.at(-1).x);
// fiche de la carte
a.teleport({x:24.5,y:S.ground(24,24)+1,z:24.5});await run(20);a.vus.length=0;a.script=[T('Agrandir autour','Extend around')];CA.carteMenu(a);await run(30);const n0=TE.claims(P.i);a.btn.Jump=true;await run(3);a.btn.Jump=false;await run(30);v('saut bref : la fiche, puis le carré 5 x 5',/Nordland/.test(a.vus[0]?.t??'')&&TE.claims(P.i)>=n0+16,TE.claims(P.i)+' '+n0);
const e=[...S.ents.values()].find(q=>q.typeId==='arsenal:ecran_carte');v('la carte est toujours là',!!e);a.script=[T('Vue','View'),'relations'];a.btn.Jump=true;await run(3);a.btn.Jump=false;await run(60);v('vue des relations gardée',a.getDynamicProperty('arsenal:vue')===2);
const n1=e.getProperty('arsenal:sel');a.script=[T('Trouver un pays','Find a country'),'Estland'];a.btn.Jump=true;await run(3);a.btn.Jump=false;await run(30);a.vus.length=0;a.script=[];a.btn.Jump=true;await run(3);a.btn.Jump=false;await run(20);v('la carte montre Estland',/Estland/.test(net(a.vus[0]?.t)),a.vus[0]?.t);
a.isSneaking=true;await run(6);a.isSneaking=false;await run(20);v('carte fermée, commandes rendues',a.perm.LateralMovement!==false&&![...S.ents.values()].some(q=>q.typeId==='arsenal:ecran_carte'));
// toutes les commandes répondent
for(const k of CO.ACTIONS.filter(q=>!/leave|join|create|map|demote/.test(q))){a.script=[];await cmd(a,k)}await cmd(a,'inconnu');await cmd(d,'leave');v('quitter',!PA.paysDe(d.id));await cmd(d,'create','Ouest','Libre');v('fonder par commande',PA.paysDe(d.id)?.n==='Ouest Libre');
await run(80);const m=await im('memoire');v('comptes et pays enregistrés',JSON.parse(m.lireMonde('arsenal:comptes'))[a.id].s===BQ.solde(a.id)&&JSON.parse(m.lireMonde('arsenal:pays')).length===4);
const err=[...S.errs].filter(q=>!/Unloaded|zone absente|not valid JSON|InvalidEntity/.test(q[0]));v('aucune erreur',!err.length&&!S.bads.size,JSON.stringify([...err,...S.bads]).slice(0,900));
log('BILAN',(nb-mal)+'/'+nb);process.exit(0);
