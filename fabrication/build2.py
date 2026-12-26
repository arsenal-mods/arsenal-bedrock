# ================= icônes =================
def ammo(n,f): W['vol_ic_'+n]=Gun(simple=True); f(W['vol_ic_'+n])
def row(k,dx,fn):
    def f(g):
        for i in range(k): fn(g,(i-(k-1)/2)*dx*1.25,(i-(k-1)/2)*dx*.35)
    return f
def brass(g,x,z,r,h,tip,tm,neck=0):
    g.cyl(x,0,z,r,h,'laiton','y').cyl(x,0,z,r*1.08,.35,'laiton','y')
    if neck: g.cyl(x,h,z,r*.8,.7,'laiton','y'); h+=.7
    g.cyl(x,h,z,r*.72,tip*.55,tm,'y').cyl(x,h+tip*.55,z,r*.42,tip*.45,tm,'y')
ammo('balle_9mm',row(3,2.6,lambda g,x,z:brass(g,x,z,1.05,3.6,2.2,'bois'))); ammo('balle_556',row(4,1.9,lambda g,x,z:brass(g,x,z,.8,6.4,2.8,'bois',1)))
ammo('balle_lourde',row(3,2.8,lambda g,x,z:brass(g,x,z,1.15,7.6,3.4,'noir',1))); ammo('balle_sniper',row(2,3.2,lambda g,x,z:brass(g,x,z,1.25,9.4,4,'acier',1)))
ammo('cartouche',row(3,3,lambda g,x,z:g.cyl(x,0,z,1.25,1.5,'laiton','y').cyl(x,1.5,z,1.2,5,'rouge','y').cyl(x,6.5,z,1.05,.3,'noir','y')))
ammo('grenade_40mm',row(2,4.6,lambda g,x,z:g.cyl(x,0,z,2,3.4,'clair','y').cyl(x,3.4,z,2.05,.6,'bande','y').cyl(x,4,z,1.9,2,'olive','y').cyl(x,6,z,1.2,1,'laiton','y')))
ammo('balle_127',row(2,3.6,lambda g,x,z:brass(g,x,z,1.55,10.5,5,'acier',1))); ammo('carburant',lambda g:g.b(0,0,-1.6,6.4,8,3.2,'rouge').b(0,2.4,-1.75,4.6,2.6,.3,'bande').cyl(-1.8,8,0,.8,1.2,'noir','y').b(1.2,8,-.5,3,.7,1,'acier'))
ammo('obus_mortier',lambda g:g.cyl(0,3,0,1.7,4.4,'olive','y').cyl(0,7.4,0,1.3,1.8,'olive','y').cyl(0,9.2,0,.7,1.2,'laiton','y').cyl(0,1.2,0,.8,2,'acier','y').cyl(0,3.6,0,1.76,.5,'bande','y').b(0,0,-1.9,.3,2,3.8,'acier').b(0,0,-.15,3.8,2,.3,'acier'))
ic=lambda n,**k:item(n,**k); pdir=f'{RP}/textures/items/arsenal/'
ICONS={n:ic(n) for n in W if not n.startswith(('vol_','port_','bloc_')) and n!='etabli'}
MS=['explosif','incendiaire','gaz','fragment','bunker','iem','lourd','nucleaire','hypersonique','multiple']
for i_,k_ in enumerate(MS,1): ICONS['m_'+k_]=ic(f'vol_ic_m{i_}',angle=-40)
for k_,s_ in (('avion_attaque','vol_avion'),('avion_bombardier','vol_bombardier'),('drone_kamikaze','vol_drone'),('drone_recon','vol_reco')): ICONS[k_]=ic(s_,vue=(48,34))
ICONS['roquette_sol']=ic('vol_ic_roq',angle=-40); ICONS['nuee_drones']=ic('nuee_drones',vue=(48,34))
W['vol_missile'].simple=False; ICONS['intercepteur']=ic('vol_missile',angle=60); W['vol_missile'].simple=True
for n in ('gilet','gilet_lourd','masque','vision'): ICONS[n]=ic('port_'+n)
for n in('balle_9mm','balle_556','balle_lourde','cartouche','balle_sniper','grenade_40mm','balle_127','carburant','obus_mortier'): ICONS[n]=ic('vol_ic_'+n,angle=0)
for n,s_ in(('roquette','vol_roquette'),('missile','vol_missile')): W[s_].simple=False; ICONS[n]=ic(s_,angle=40); W[s_].simple=True
for n,g_ in(('chargeur_pistolet','pistolet'),('chargeur_smg','smg'),('chargeur_assaut','fusil_assaut'),('caisson_mitrailleuse','mitrailleuse'),('caisson_minigun','minigun'),('chargeur_pompe','pompe_auto'),('chargeur_sniper','sniper'),('chargeur_dmr','dmr'),('chargeur_antimateriel','antimateriel'),('reservoir','lance_flammes'),('batterie','antidrone')):
    box=n.startswith('caisson') or n in('chargeur_pompe','reservoir'); W[g_].simple=box; ICONS[n]=ic(g_,angle=0,only='chargeur'); W[g_].simple=False
for n in('pistolet','smg','assaut','sniper','dmr','antimateriel'): W['chargeur_'+n].simple=True; ICONS['chargeur_'+n]=ic('chargeur_'+n,vue=(-22,58)) # v48 : cartouches visibles
for b_,g_ in (('opt_1','fusil_assaut'),('opt_2','fusil_assaut'),('opt_3','fusil_assaut'),('can_1','fusil_assaut'),('can_2','fusil_assaut'),('can_3','fusil_assaut'),('acc_1','fusil_assaut'),('acc_2','fusil_assaut'),('cha_1','smg')):
    on_=[b_]+({'opt_1':['feu_1'],'opt_2':['feu_2']}.get(b_,[]))+(['chargeur'] if b_=='cha_1' else []); W[g_].simple=True; ICONS['mod_'+b_]=ic(g_,angle=0,only=on_); W[g_].simple=False
W['fusil_assaut'].simple=True; ICONS['mod_cha_2']=ic('fusil_assaut',angle=0,only='chargeur'); W['fusil_assaut'].simple=False
ammo('piece',lambda g:g.cyl(0,0,0,2.6,1.1,'acier','y').cyl(0,.1,0,1.2,1.3,'noir','y').b(0,.1,-3.3,1.1,.9,6.6,'acier').b(0,.1,-3.3,1.1,.9,6.6,'acier',(0,60,0)).b(0,.1,-3.3,1.1,.9,6.6,'acier',(0,120,0)).cyl(3.4,0,-3,.8,3,'laiton','y').b(-3.4,0,2.6,3.4,.7,1.2,'clair',(0,35,0)))
from math import sin
ICONS['piece']=ic('vol_ic_piece',angle=0)
ALLM=lambda b:b not in('lampe_a','lampe_r')
for n_,b_,ok_ in(('radar','vol_antenne',ALLM),('lanceur','vol_rampe',('fixe','mat','fusee','n1','lampe_v')),('dca','vol_tourelle',ALLM),('ciws','vol_ciws',ALLM),('lrm','vol_lrm',ALLM),('centre','vol_centre',ALLM),('camion_zircon','vol_camion_zircon',ALLM),('camion_lourd','vol_camion_lourd',ALLM)):
    g_=W['vol_ic_'+n_]=Gun(simple=True); g_.p=[{**p,'bone':('leve' if p['bone'][0]=='t' and p['bone']!='tour' and n_ in('dca','lrm') else 'corps')} for p in W[b_].p if (ok_(p['bone']) if callable(ok_) else p['bone'] in ok_)]
    for p in g_.p:
        if p['bone']=='leve': p['c']=R(28,0,0)@(p['c']-np.array([0,11.2,0]))+np.array([0,11.2,0]); p['rot']=p['rot'] if p.get('cyl') else (28,0,0)
ICONS['lanceur']=ic('vol_ic_lanceur',vue=(-24,32)); ICONS['dca']=ic('vol_ic_dca',vue=(-24,32)); ICONS['radar']=ic('vol_ic_radar',vue=(-24,32)); ICONS['ciws']=ic('vol_ic_ciws',vue=(-24,32)); ICONS['lrm']=ic('vol_ic_lrm',vue=(-24,32)); ICONS['etabli']=ic('etabli',vue=(-24,32)); ICONS['centre']=ic('vol_ic_centre',vue=(-24,32)); ICONS['camion_zircon']=ic('vol_ic_camion_zircon',vue=(-40,28)); ICONS['silo']=ICONS['lanceur']; ICONS['camion_lourd']=ic('vol_ic_camion_lourd',vue=(-40,28)); ICONS['avion_porteur']=ic('vol_porteur',vue=(48,34)); [ICONS.__setitem__('m_'+k_,ic('vol_'+k_,vue=(52,24))) for k_ in('dague','zircon','noisetier')]; [ICONS.__setitem__(k_,ic(k_,vue=(-24,32))) for k_ in('module_defense','module_attaque','module_mixte','module_ultime')]
for i_,t_,c_ in((1,'noir',1),(2,'feu',1),(3,'rouge',1),(4,'laiton',2)): ammo(f'mun{i_}',row(2,3.4,lambda g,x,z,t_=t_,c_=c_:brass(g,x,z,1.2+.25*(c_-1),7.4,3.8,t_,1))); ICONS[f'mod_mun_{i_}']=ic(f'vol_ic_mun{i_}',angle=0)
for i_,c_ in enumerate(((96,214,84),(64,156,255),(186,92,255),(255,176,40)),1):
    q=np.zeros((64,64,4),np.uint8); yy_,xx_=np.mgrid[0:64,0:64]; d_=np.abs(xx_-31.5)/22+np.abs(yy_-31.5)/29; f_=np.clip(1.25-(yy_/64)*.55+np.where(xx_<32,.12,-.1)+np.where(np.abs(d_-.72)<.05,.35,0),0,1.6); q[...,:3]=np.clip(np.array(c_)*f_[...,None],0,255); q[...,3]=(d_<1)*255; q[(d_>.9)&(d_<1),:3]=(16,16,20); ICONS[f'rarete_{i_}']=Image.fromarray(q)
def pastille(l):
    TEINTE.clear(); TEINTE.update(TEINTES[l]); q=paint_reel('olive',64,64,'n',np.random.default_rng(4)); TEINTE.clear(); q[:4]=q[-4:]=(16,16,20,255); q[:,:4]=q[:,-4:]=(16,16,20,255); return Image.fromarray(q)
for i_,l_ in enumerate(LIVREES): ICONS[f'livree_{i_}']=pastille(l_)
for n,im in ICONS.items(): im.save(path(pdir+n+'.png'))

# ================= objets =================
ITEMS={'dmr':('Fusil semi-automatique 7,62','Marksman Rifle',1,'gun'),'antimateriel':('Fusil antimatériel 12,7','Anti-Materiel Rifle',1,'gun'),'lance_flammes':('Lance-flammes','Flamethrower',1,'gun'),'antidrone':('Fusil anti-drone','Anti-Drone Gun',1,'gun'),'mortier':("Mortier d'appui",'Handheld Mortar',1,'gun'),
 'drone_fpv':('Drone FPV','FPV Drone',8,'use'),'mine':('Mine','Landmine',16,'use'),'grenade_fumigene':('Grenade fumigène','Smoke Grenade',16,'use'),'grenade_incendiaire':('Grenade incendiaire','Thermite Grenade',16,'use'),'trousse':('Trousse de soin','Medkit',8,'use'),'vision':('Lunettes thermiques','Thermal Goggles',1,'arm'),'manuel':("Manuel de l'Arsenal",'Arsenal Manual',1,'use'),
 'camion_zircon':('Camion-lanceur à deux tubes','Twin-Tube Launcher Truck',16,'bloc'),'camion_lourd':('Camion-lanceur géant','Heavy Launcher Truck',16,'bloc'),'silo':('Silo de lancement','Launch Silo',16,'bloc'),'avion_porteur':('Intercepteur porteur','Carrier Interceptor',4,'ammo'),'m_dague':('Missile hypersonique : Dague','Hypersonic Missile: Dagger',4,'ammo'),'m_zircon':('Missile hypersonique : Zircon','Hypersonic Missile: Zircon',4,'ammo'),'m_noisetier':('Missile hypersonique : Noisetier','Hypersonic Missile: Hazel',2,'ammo'),
 'emetteur':('Émetteur de commandement','Command Radio',1,'use'),'camera':('Caméra de surveillance','Security Camera',16,'bloc'),'fusee_camera':('Fusée caméra','Camera Rocket',16,'use'),'drone_camera':('Drone caméra','Camera Drone',8,'use'),'outil':('Outil de réparation','Repair Tool',1,'use'),
 'centre':('Centre de commande','Command Center',16,'bloc'),'cable':('Bobine de câble','Cable Reel',64,'use'),'module_defense':('Module : base de défense','Defense Base Module',1,'use'),'module_attaque':("Module : base d'attaque",'Attack Base Module',1,'use'),'module_mixte':('Module : base complète','Full Base Module',1,'use'),'module_ultime':('Module : forteresse ultime','Ultimate Fortress Module',1,'use'),'module_tour':('Module : base de douze étages','Twelve-Floor Base Module',1,'use'),'guidage':('Antenne de guidage orbital','Orbital Guidance Antenna',4,'use'),
 'ciws':('Tourelle Gatling','Gatling Turret',16,'bloc'),'lrm':('Lance-roquettes multiple','Rocket Artillery',16,'bloc'),'roquette_sol':("Roquette d'artillerie",'Artillery Rocket',16,'ammo'),
 'balle_127':('Munitions 12,7','.50 Ammo',64,'ammo'),'carburant':('Carburant gélifié','Gelled Fuel',64,'ammo'),'obus_mortier':('Obus de mortier','Mortar Shell',16,'ammo'),'chargeur_dmr':('Chargeur 7,62','7.62 Magazine',1,'mag'),'chargeur_antimateriel':('Chargeur 12,7','.50 Magazine',1,'mag'),'reservoir':('Réservoir de lance-flammes','Fuel Tank',1,'mag'),'batterie':('Batterie de brouilleur','Jammer Battery',1,'mag'),
 'pistolet':('Pistolet automatique','Machine Pistol',1,'gun'),'smg':('Pistolet-mitrailleur','SMG',1,'gun'),'fusil_assaut':("Fusil d'assaut",'Assault Rifle',1,'gun'),'mitrailleuse':('Mitrailleuse lourde','Heavy Machine Gun',1,'gun'),
 'minigun':('Minigun','Minigun',1,'gun'),'pompe_auto':('Fusil à pompe automatique','Auto Shotgun',1,'gun'),'sniper':('Fusil de précision','Sniper Rifle',1,'gun'),'lance_roquettes':('Lance-roquettes','Rocket Launcher',1,'gun'),
 'lance_missiles':('Lance-missiles guidé','Guided Missile Launcher',1,'gun'),'lance_grenades':('Lance-grenades','Grenade Launcher',1,'gun'),'grenade':('Grenade à fragmentation','Frag Grenade',16,'use'),'grenade_flash':('Grenade aveuglante','Flashbang',16,'use'),'grenade_lacrymo':('Grenade lacrymogène','Tear Gas Grenade',16,'use'),'grenade_toxique':('Grenade à gaz toxique','Toxic Gas Grenade',16,'use'),'jumelles':('Jumelles','Binoculars',1,'use'),'gilet':('Gilet pare-balles','Bulletproof Vest',1,'arm'),'gilet_lourd':('Gilet balistique lourd','Heavy Ballistic Vest',1,'arm'),'masque':('Masque à gaz','Gas Mask',1,'arm'),'designateur':('Désignateur laser','Laser Designator',1,'use'),**{'m_'+k:(f'Missile {f}',f'{e} Missile',8,'ammo') for k,f,e in zip(MS,('explosif','incendiaire','à gaz toxique','à fragmentation','anti-bunker','IEM','thermobarique','nucléaire','hypersonique','à têtes multiples'),('Explosive','Incendiary','Toxic Gas','Cluster','Bunker Buster','EMP','Thermobaric','Nuclear','Hypersonic','MIRV'))},'tablette':('Tablette radar','Radar Tablet',1,'use'),'enregistreur':('Enregistreur de combat','Combat Recorder',1,'use'),'avion_attaque':("Avion d'attaque",'Attack Aircraft',4,'ammo'),'avion_bombardier':('Bombardier Tu-95','Tu-95 Bomber',4,'ammo'),'drone_kamikaze':('Drone kamikaze','Kamikaze Drone',8,'ammo'),'nuee_drones':('Nuée de drones kamikazes','Kamikaze Drone Swarm',4,'use'),'drone_recon':('Drone de reconnaissance','Recon Drone',4,'ammo'),'leurres':('Lot de leurres','Flare Pack',16,'use'),'brouilleur':('Nacelle de brouillage','Jamming Pod',8,'use'),'intercepteur':('Intercepteur DCA','Interceptor',16,'ammo'),'lanceur':('Batterie de missiles','Missile Battery',16,'bloc'),'dca':('DCA anti-aérienne','Air Defense Battery',16,'bloc'),'radar':('Radar de commandement','Command Radar',16,'bloc'),'etabli':("Établi d'armurier","Gunsmith's Bench",16,'bloc'),'c4':('Charge C4','C4 Charge',16,'use'),'detonateur':('Détonateur','Detonator',1,'use'),
 'piece':("Pièce d'arme",'Weapon Part',64,'ammo'),'balle_9mm':('Munitions 9 mm','9mm Ammo',64,'ammo'),'balle_556':('Munitions 5,56','5.56 Ammo',64,'ammo'),'balle_lourde':('Munitions lourdes','Heavy Ammo',64,'ammo'),'cartouche':('Cartouches','Shotgun Shells',64,'ammo'),'balle_sniper':('Munitions de précision','Sniper Ammo',64,'ammo'),
 'roquette':('Roquette','Rocket',16,'ammo'),'missile':('Missile','Missile',16,'ammo'),'grenade_40mm':('Grenade 40 mm','40mm Grenade',64,'ammo'),
 'chargeur_pistolet':('Chargeur de pistolet','Pistol Magazine',1,'mag'),'chargeur_smg':('Chargeur de PM','SMG Magazine',1,'mag'),'chargeur_assaut':("Chargeur de fusil d'assaut",'Rifle Magazine',1,'mag'),'caisson_mitrailleuse':('Caisson de mitrailleuse','MG Box',1,'mag'),
 'caisson_minigun':('Caisson de minigun','Minigun Box',1,'mag'),'chargeur_pompe':('Chargeur tambour','Shotgun Drum',1,'mag'),'chargeur_sniper':('Chargeur de précision','Sniper Magazine',1,'mag')}
tex={}; fr=['pack.name=Arsenal']; en=['pack.name=Arsenal']
for i,(nf,ne,st,k) in ITEMS.items():
    c={'minecraft:icon':'arsenal_'+i,'minecraft:max_stack_size':st,'minecraft:display_name':{'value':f'item.arsenal:{i}'}}
    if k=='gun': c['minecraft:use_modifiers']={'use_duration':3600,'movement_modifier':{'minigun':.7,'mitrailleuse':.85,'antimateriel':.8,'mortier':.85,'lance_flammes':.85}.get(i,1.0)}
    if k=='bloc': c['minecraft:block_placer']={'block':'arsenal:'+i,'replace_block_item':True}
    if i=='jumelles': c['minecraft:use_modifiers']={'use_duration':3600,'movement_modifier':.6}
    if k=='arm':
        sl,pr,du=dict(gilet=('chest',4,350),gilet_lourd=('chest',7,700),masque=('head',1,240),vision=('head',1,400))[i]; c['minecraft:wearable']={'slot':'slot.armor.'+sl,'protection':pr}; c['minecraft:durability']={'max_durability':du}; c['minecraft:repairable']={'repair_items':[{'items':['minecraft:charcoal' if i=='masque' else 'minecraft:redstone' if i=='vision' else 'arsenal:piece'],'repair_amount':du//4}]}
    if k in('gun','use'): c['minecraft:hand_equipped']=True; c['minecraft:can_destroy_in_creative']=False
    js(f'{BP}/items/{i}.json',{'format_version':'1.21.100','minecraft:item':{'description':{'identifier':'arsenal:'+i,'menu_category':{'category':'equipment'}},'components':c}})
    tex['arsenal_'+i]={'textures':'textures/items/arsenal/'+i}; fr.append(f'item.arsenal:{i}={nf}'); en.append(f'item.arsenal:{i}={ne}')
js(f'{RP}/textures/item_texture.json',{'resource_pack_name':'arsenal','texture_name':'atlas.items','texture_data':tex})
v1=open('/opt/arsenal/fabrication/arsenal/build.py').read(); a=v1.index("I='minecraft:iron_ingot'"); b=v1.index("for i,(pat,key,n) in RECIPES"); exec(v1[a:b])
RECIPES['grenade_flash']=([" I ","GPG"," I "],{'I':I,'P':P,'G':'minecraft:glowstone_dust'},4); Lth='minecraft:leather'; Wo='minecraft:white_wool'; Ch='minecraft:charcoal'; RECIPES['grenade_lacrymo']=([" I ","RPR"," I "],{'I':I,'P':P,'R':'minecraft:red_dye'},3); RECIPES['grenade_toxique']=([" I ","FPF"," I "],{'I':I,'P':P,'F':'minecraft:fermented_spider_eye'},3); RECIPES['lanceur']=(["I I","IRI","BPB"],{'I':I,'R':Rs,'B':Nb,'P':'arsenal:piece'},1); RECIPES['dca']=(["IGI","PRP","BIB"],{'I':I,'R':Rs,'B':Nb,'G':Gl,'P':'arsenal:piece'},1); RECIPES['radar']=(["GGG","IRI","BPB"],{'I':I,'R':Rs,'B':Nb,'G':Gl,'P':'arsenal:piece'},1); RECIPES['tablette']=(["IGI","IRI"," P "],{'I':I,'R':Rs,'G':Gl,'P':'arsenal:piece'},1); RECIPES['emetteur']=(["  I","GPR"," I "],{'I':I,'R':Rs,'G':Gl,'P':'arsenal:piece'},1); RECIPES['camera']=([" I ","GRG"," I "],{'I':I,'R':Rs,'G':Gl},4); RECIPES['outil']=(["II ","IR ","  P"],{'I':I,'R':Rs,'P':'arsenal:piece'},1); RECIPES['enregistreur']=(["IGI","IBI","IRI"],{'I':I,'R':Rs,'G':Gl,'B':'minecraft:book'},1); RECIPES['designateur']=(["G ","IR"," I"],{'I':I,'R':Rs,'G':Gl},1); RECIPES['jumelles']=(["G G","ILI","I I"],{'G':Gl,'I':I,'L':Lth},1); RECIPES['gilet']=(["L L","WIW","LWL"],{'L':Lth,'W':Wo,'I':I},1); RECIPES['gilet_lourd']=(["I I","IVI","IBI"],{'I':I,'V':'arsenal:gilet','B':Nb},1); RECIPES['masque']=(["LLL","GLG"," C "],{'L':Lth,'G':Gl,'C':Ch},1)
RG='minecraft:redstone'; RECIPES.update({'balle_127':(["I","P","I"],{'I':I,'P':P},6),'carburant':(["PCP","CSC","PCP"],{'P':P,'C':'minecraft:charcoal','S':'minecraft:slime_ball'},32),'obus_mortier':([" I ","IPI"," P "],{'I':I,'P':P},3),'chargeur_dmr':(["II","II"],{'I':I},1),'chargeur_antimateriel':(["III","I I"],{'I':I},1),'reservoir':(["III","ICI","III"],{'I':I,'C':Cu},1),'batterie':(["CIC","RRR","CIC"],{'I':I,'C':Cu,'R':Rs},1),'mine':(["IRI","PPP"],{'I':I,'R':Rs,'P':P},3),'grenade_fumigene':([" I ","QPQ"," I "],{'I':I,'P':P,'Q':'minecraft:quartz'},4),'grenade_incendiaire':([" I ","BPB"," I "],{'I':I,'P':P,'B':'minecraft:blaze_powder'},3),'trousse':(["WLW","WAW"],{'W':Wo,'L':Lth,'A':'minecraft:golden_apple'},2),'vision':(["LLL","GRG"],{'L':Lth,'G':Gl,'R':'arsenal:piece'},1),'manuel':(["BP"],{'B':'minecraft:book','P':'arsenal:piece'},1),'drone_fpv':(["C C"," R ","CPC"],{'C':Cu,'R':'arsenal:piece','P':P},1),'roquette_sol':([" I ","IPI","PRP"],{'I':I,'P':P,'R':Rs},3),'ciws':(["IDI","PRP","BIB"],{'I':I,'D':'arsenal:minigun','P':'arsenal:piece','R':Rs,'B':Nb},1),'lrm':(["III","IRI","BPB"],{'I':I,'R':Rs,'B':Nb,'P':'arsenal:piece'},1)})
RECIPES['piece']=(["ICI"," R "],{'I':I,'C':Cu,'R':Rs},4); RECIPES['etabli']=(["III","WTW","W W"],{'I':I,'W':Pl,'T':'minecraft:crafting_table'},1)
fr+=['tile.arsenal:etabli.name=Établi d\'armurier','tile.arsenal:c4_bloc.name=Charge C4','tile.arsenal:lanceur.name=Batterie de missiles','tile.arsenal:dca.name=DCA anti-aérienne','tile.arsenal:centre.name=Centre de commande','tile.arsenal:silo.name=Silo de lancement','tile.arsenal:camion_zircon.name=Camion-lanceur à deux tubes','tile.arsenal:camion_lourd.name=Camion-lanceur géant','tile.arsenal:filet.name=Filet anti-drones','tile.arsenal:borne.name=Borne escamotable','tile.arsenal:calage.name=Trappe','tile.arsenal:ciws.name=Tourelle Gatling','tile.arsenal:lrm.name=Lance-roquettes multiple','tile.arsenal:radar.name=Radar de commandement']; en+=['tile.arsenal:centre.name=Command Center','tile.arsenal:silo.name=Launch Silo','tile.arsenal:camion_zircon.name=Twin-Tube Launcher Truck','tile.arsenal:camion_lourd.name=Heavy Launcher Truck','tile.arsenal:filet.name=Anti-Drone Net','tile.arsenal:borne.name=Retractable Bollard','tile.arsenal:calage.name=Hatch','tile.arsenal:etabli.name=Gunsmith Bench','tile.arsenal:c4_bloc.name=C4 Charge','tile.arsenal:lanceur.name=Missile Battery','tile.arsenal:dca.name=Air Defense Battery','tile.arsenal:ciws.name=Gatling Turret','tile.arsenal:lrm.name=Rocket Artillery','tile.arsenal:radar.name=Command Radar']
for i,(pat,key,n) in RECIPES.items():
    js(f'{BP}/recipes/{i}.json',{'format_version':'1.21.0','minecraft:recipe_shaped':{'description':{'identifier':'arsenal:'+i},'tags':['crafting_table'],'pattern':pat,'key':{k:{'item':v} for k,v in key.items()},'unlock':[{'item':P},{'item':I}],'result':{'item':'arsenal:'+i,'count':n}}})
# ---- données pour l'établi
import collections
def cost(i): pat,key,_=RECIPES[i]; c=collections.Counter(ch for l in pat for ch in l if ch!=' '); return [[key[k],v] for k,v in c.items()]
GCOST={'pistolet':12,'smg':16,'fusil_assaut':22,'mitrailleuse':32,'minigun':48,'pompe_auto':22,'sniper':30,'lance_roquettes':32,'lance_missiles':44,'lance_grenades':30,'dmr':26,'antimateriel':44,'lance_flammes':34,'antidrone':30,'mortier':30}
VN={'slime_ball':'boule de slime','quartz':'quartz','golden_apple':'pomme dorée','book':'livre','blaze_powder':'poudre de Blaze','iron_ingot':'fer','gold_ingot':'or','diamond':'diamant','netherite_scrap':'fragment de netherite','copper_ingot':'cuivre','redstone':'redstone','gunpowder':'poudre','oak_planks':'planche','sand':'sable','clay_ball':'argile','iron_block':'bloc de fer','glass_pane':'vitre','glowstone_dust':'poudre lumineuse','leather':'cuir','white_wool':'laine blanche','charcoal':'charbon de bois','red_dye':'teinture rouge','fermented_spider_eye':'œil d\'araignée fermenté'}
NM={**{'arsenal:'+k:v[0] for k,v in ITEMS.items()},**{'minecraft:'+k:v for k,v in VN.items()}}; NM['arsenal:piece']="pièces d'arme"
ent=lambda i,c=None:{'id':'arsenal:'+i,'n':RECIPES[i][2] if i in RECIPES else 1,'cost':c or cost(i)}
CR={'armes':{'label':'armes','icon':'fusil_assaut','list':[ent(i,[['arsenal:piece',n_]]+([['minecraft:diamond',1]] if i in('sniper','lance_missiles','minigun','antimateriel') else [])) for i,n_ in GCOST.items()]},
 'munitions':{'label':'munitions','icon':'balle_556','list':[ent(i) for i in ('balle_9mm','balle_556','balle_lourde','cartouche','balle_sniper','balle_127','roquette','missile','grenade_40mm','obus_mortier','carburant')]},
 'equipement':{'label':'équipement','icon':'grenade_flash','list':[ent(i) for i in ('piece','manuel','trousse','gilet','gilet_lourd','masque','vision','jumelles','drone_fpv','grenade','grenade_flash','grenade_fumigene','grenade_incendiaire','grenade_lacrymo','grenade_toxique','mine','c4','detonateur','chargeur_pistolet','chargeur_smg','chargeur_assaut','caisson_mitrailleuse','caisson_minigun','chargeur_pompe','chargeur_sniper','chargeur_dmr','chargeur_antimateriel','reservoir','batterie')]}}
NM['arsenal:lanceur']='Batterie de missiles'; NM['arsenal:dca']='DCA anti-aérienne'; NM['arsenal:radar']='Radar de commandement'; PC='arsenal:piece'; GP='minecraft:gunpowder'
VN2={'blaze_powder':'poudre de Blaze','fermented_spider_eye':"œil d'araignée fermenté",'tnt':'TNT','nether_star':'étoile du Nether'}; NM.update({'minecraft:'+k:v for k,v in VN2.items()})
CR['missiles']={'label':'missiles et batteries','icon':'m_explosif','list':[ent('centre',[[PC,40],[Rs,24],[Cu,16]]),{**ent('cable',[[Cu,2],[Rs,1]]),'n':8},ent('module_defense',[[PC,160],[Rs,64],[Nb,12]]),ent('module_attaque',[[PC,190],[Rs,64],[Nb,12]]),ent('module_mixte',[[PC,300],[Rs,96],[Nb,24]]),ent('module_ultime',[[PC,620],[Rs,192],[Nb,48],['minecraft:diamond',16]]),ent('module_tour',[[PC,900],[Rs,256],[Nb,64],['minecraft:diamond',24]]),ent('guidage',[[PC,120],[Rs,64],['minecraft:diamond',8]]),ent('camion_zircon',[[PC,48],[Rs,16],[Nb,6]]),ent('camion_lourd',[[PC,80],[Rs,24],[Nb,10]]),ent('silo',[[PC,90],[Rs,32],[Nb,12]]),ent('avion_porteur',[[PC,24],[Rs,8],['minecraft:diamond',1]]),ent('designateur',[[PC,6],[Rs,2]]),ent('tablette',[[PC,6],[Rs,4]]),ent('enregistreur',[[PC,4],[Rs,4]]),ent('emetteur',[[PC,6],[Rs,6]]),{**ent('camera',[[PC,2],[Rs,2]]),'n':2},{**ent('fusee_camera',[[PC,3],[Rs,2],[GP,2]]),'n':2},ent('drone_camera',[[PC,8],[Rs,6]]),ent('outil',[[PC,8],[Rs,4]]),ent('leurres',[[PC,3],[GP,4],['minecraft:blaze_powder',1]]),ent('brouilleur',[[PC,8],[Rs,8],[Cu,4]]),ent('intercepteur',[[PC,3],[GP,3],[Rs,1]]),ent('drone_recon',[[PC,8],[Rs,4]]),ent('nuee_drones',[[PC,48],[GP,32],[Rs,12]]),ent('drone_kamikaze',[[PC,8],[GP,6],[Rs,2]]),ent('avion_attaque',[[PC,20],[GP,16],[Rs,4]]),ent('avion_bombardier',[[PC,28],['minecraft:tnt',6],[Rs,4]]),
 ent('m_explosif',[[PC,6],[GP,8]]),ent('m_incendiaire',[[PC,6],[GP,4],['minecraft:blaze_powder',3]]),ent('m_gaz',[[PC,6],[GP,3],['minecraft:fermented_spider_eye',4]]),ent('m_fragment',[[PC,12],[GP,16]]),ent('m_bunker',[[PC,14],[GP,12],['minecraft:diamond',1]]),ent('m_iem',[[PC,14],[Rs,16],[Cu,8]]),ent('m_lourd',[[PC,24],['minecraft:tnt',8]]),ent('m_hypersonique',[[PC,30],[GP,20],['minecraft:diamond',2]]),ent('m_multiple',[[PC,36],[GP,24],['minecraft:tnt',4]]),ent('m_dague',[[PC,44],[GP,32],['minecraft:diamond',4]]),ent('m_zircon',[[PC,44],[GP,32],['minecraft:diamond',4]]),ent('m_noisetier',[[PC,96],[GP,64],['minecraft:diamond',8],['minecraft:netherite_scrap',4]]),ent('roquette_sol'),ent('m_nucleaire',[[PC,48],['minecraft:tnt',16],['minecraft:nether_star',1]])]}
SLT={'arsenal:'+n:{'o':[1,2,3] if 'opt' in m else [],'c':[1,2,3] if 'can' in m else [],'a':([1] if 'poi' in m else [])+([2] if 'las' in m else []),'m':([1] if 'cha' in m else [])+[2],'b':[] if n in('lance_flammes','antidrone') else [1,2,4] if n in('lance_roquettes','lance_missiles','lance_grenades','mortier') else [1,2,3,4]} for n,m in MODS.items()}
SLT['arsenal:lance_grenades']['m']=[2]; NM['minecraft:redstone']='redstone'; NM['arsenal:ciws']='Tourelle Gatling'; NM['arsenal:lrm']='Lance-roquettes multiple'
DATA='// Généré automatiquement\n'+'\n'.join(f'export const {k} = {json.dumps(v,ensure_ascii=False)};' for k,v in (('RECHARGE',{'arsenal:'+n:{'t':RELOAD[n],'chute':round(RELOAD[n]*.31),'e':[list(e) for e in reload_events(n)]} for n in RELOAD}),('SLOTS',SLT),('CRAFTS',CR),('NAMES',NM),('EXPO',{'arsenal:'+n:i for i,n in enumerate(GUNL)})))+'\n'; open(ROOT+'/src/donnees.js','w').write(DATA); import plans; open(ROOT+'/src/plans.js','w').write('// Généré automatiquement\n/** @type {Record<string, any>} */\nexport const PLANS = '+json.dumps(plans.donnees(),ensure_ascii=False,separators=(',',':'))+';\n')
# ---- lunettes plein écran (3:1)
def lens(kind,H=512):
    Wd=H*3; y,x=np.mgrid[0:H,0:Wd]; cx,cy=Wd/2-.5,H/2-.5; r_=np.hypot(x-cx,y-cy)/(H/2); im=np.zeros((H,Wd,4),float); im[...,3]=np.clip((r_-.9)/.018,0,1)*255
    sh=np.clip((r_-.66)/.24,0,1)**2.2*190; im[...,3]=np.maximum(im[...,3],sh); rim=(r_>.905)&(r_<.945); im[rim,:3]=np.clip(58-np.abs(r_[rim]-.922)*2200,8,70)[:,None]; im[rim,3]=255
    ax,ay=np.abs(x-cx),np.abs(y-cy); inn=r_<.9; ink=np.zeros((H,Wd),bool)
    if kind=='sniper':
        ink|=((ay<.9)&(ax>7))|((ax<.9)&(ay>7)); ink|=((ay<3.4)&(ax>H*.2))|((ax<3.4)&(ay>H*.2))
        for k in range(1,6): ink|=(np.abs(ax-k*16)<.9)&(ay<4.5); ink|=(np.abs((y-cy)-k*16)<.9)&(ax<(9 if k%2 else 5))
    else:
        ink|=((ay<1.6)&(ax>26)&(ax<H*.34))|((ax<1.6)&((y-cy)>26)&(ay<H*.34)); ink|=(np.abs(np.hypot(x-cx,y-cy)-24)<1.3)&~((y-cy>0)&(ax<9)); 
        for k in range(1,5): ink|=(np.abs((y-cy)-26-k*20)<1.)&(ax<15-k*2)
    im[ink&inn]=(6,7,8,245); dot=np.hypot(x-cx,y-cy)<(2.2 if kind=='sniper' else 3.4); im[dot]=(255,46,30,255); g_=(r_<.9)&~ink&~dot; im[g_,3]=np.maximum(im[g_,3],10); return Image.fromarray(np.clip(im,0,255).astype(np.uint8))
def mask(kind,H=512):
    Wd=H*3; y,x=np.mgrid[0:H,0:Wd]; X=(x-Wd/2+.5)/(H/2); Y=(y-H/2+.5)/(H/2)
    if kind=='masque': r_=np.minimum((np.abs((np.abs(X)-.86)/.80)**3.2+np.abs(Y/.86)**3.2)**(1/3.2),np.where(np.abs(X)<.9,(np.abs(Y+.1)/.42+np.abs(X)*.12),9))
    else: r_=np.hypot(np.abs(X)-.52,Y)/.86
    im=np.zeros((H,Wd,4)); im[...,3]=np.clip((r_-.985)/.02,0,1)*255; sh=np.clip((r_-.62)/.38,0,1)**2.4*(150 if kind=='masque' else 200); im[...,3]=np.maximum(im[...,3],sh); rim=(r_>.99)&(r_<1.06); im[rim,:3]=46; 
    if kind=='masque':
        rg=np.random.default_rng(2); g_=r_<.985; im[g_,1]=np.maximum(im[g_,1],22); im[g_,3]=np.maximum(im[g_,3],16)
        for _ in range(26):
            a,b_=rg.uniform(-1.5,1.5),rg.uniform(-.75,.75); d_=np.hypot(X-a,Y-b_); q=(d_<rg.uniform(.004,.012))&g_; im[q]=(200,215,215,60)
    else:
        q=((np.abs(Y)<.004)&(np.abs(X)<.3)&(np.abs(X)>.03))|((np.abs(X)<.004)&(np.abs(Y)<.22)&(np.abs(Y)>.03))
        for k in range(1,5): q|=(np.abs(np.abs(X)-k*.07)<.003)&(np.abs(Y)<.018)
        im[q]=(10,12,10,230)
    return Image.fromarray(np.clip(im,0,255).astype(np.uint8))
os.makedirs(f'{RP}/textures/ui/arsenal',exist_ok=True); mask('masque').save(f'{RP}/textures/ui/arsenal/masque.png'); mask('jumelles').save(f'{RP}/textures/ui/arsenal/jumelles.png'); lens('sniper').save(f'{RP}/textures/ui/arsenal/lunette_sniper.png'); lens('x4').save(f'{RP}/textures/ui/arsenal/lunette_x4.png')
def fpv_im(H=512):
    Wd=H*3; q=Image.new('RGBA',(Wd,H),(0,0,0,0)); a=np.zeros((H,Wd,4)); y,x=np.mgrid[0:H,0:Wd]; X=(x-Wd/2)/(H/2); Y=(y-H/2)/(H/2); a[...,3]=np.clip((np.hypot(X*.62,Y)-.86)/.5,0,1)*210; a[(y%4)<1,3]=np.maximum(a[(y%4)<1,3],16)
    q=Image.fromarray(a.astype(np.uint8)); d=ImageDraw.Draw(q); cx,cy=Wd//2,H//2; w=(235,245,240,215); r=(255,70,50,230); gx=int(H*.62)
    for sx in(-1,1):
        for sy in(-1,1): px,py=cx+sx*gx,cy+sy*int(H*.4); d.line([px,py,px-sx*44,py],fill=w,width=4); d.line([px,py,px,py-sy*44],fill=w,width=4)
        d.line([cx+sx*24,cy,cx+sx*70,cy],fill=w,width=3); d.line([cx+sx*110,cy-60,cx+sx*110,cy+60],fill=(235,245,240,120),width=2)
        for k in range(-3,4): d.line([cx+sx*110,cy+k*20,cx+sx*(110+(14 if k%3 else 24)),cy+k*20],fill=(235,245,240,150),width=2)
    d.line([cx,cy+20,cx,cy+44],fill=w,width=3); d.ellipse([cx-4,cy-4,cx+4,cy+4],fill=r); d.ellipse([cx-gx+18,cy-int(H*.4)+18,cx-gx+36,cy-int(H*.4)+36],fill=r); return q
def vision_im(H=512):
    Wd=H*3; y,x=np.mgrid[0:H,0:Wd]; X=(x-Wd/2)/(H/2); Y=(y-H/2)/(H/2); r_=np.hypot(np.abs(X)-.5,Y*1.02)/.94; im=np.zeros((H,Wd,4)); im[...,:3]=(18,60,40); im[...,3]=26+np.where((y%3)<1,14,0); o=np.clip((r_-.94)/.1,0,1); im[...,3]=im[...,3]*(1-o)+250*o; im[...,:3]*=(1-o)[...,None]; return Image.fromarray(im.astype(np.uint8))
def camera_im(H=512):   # caméra : coins, croix fine, trames ; tourelle : réticule à cercles
    Wd=H*3; a=np.zeros((H,Wd,4)); y,x=np.mgrid[0:H,0:Wd]; X=(x-Wd/2)/(H/2); Y=(y-H/2)/(H/2); a[...,3]=np.clip((np.hypot(X*.56,Y)-.98)/.5,0,1)*170; a[(y%4)<1,3]=np.maximum(a[(y%4)<1,3],20); q=Image.fromarray(a.astype(np.uint8)); d=ImageDraw.Draw(q); cx,cy=Wd//2,H//2; w=(160,255,200,220); gx=int(H*.76)
    for sx in(-1,1):
        for sy in(-1,1): px,py=cx+sx*gx,cy+sy*int(H*.43); d.line([px,py,px-sx*56,py],fill=w,width=5); d.line([px,py,px,py-sy*56],fill=w,width=5)
        d.line([cx+sx*10,cy,cx+sx*34,cy],fill=w,width=2); d.line([cx,cy+sx*10,cx,cy+sx*34],fill=w,width=2)
    d.ellipse([cx+gx-40,cy-int(H*.43)+16,cx+gx-20,cy-int(H*.43)+36],fill=(255,60,46,235)); return q
def tourelle_im(H=512):
    Wd=H*3; a=np.zeros((H,Wd,4)); y,x=np.mgrid[0:H,0:Wd]; X=(x-Wd/2)/(H/2); Y=(y-H/2)/(H/2); a[...,3]=np.clip((np.hypot(X*.58,Y)-.95)/.5,0,1)*190; q=Image.fromarray(a.astype(np.uint8)); d=ImageDraw.Draw(q); cx,cy=Wd//2,H//2; w=(255,190,80,225)
    for r in(26,92): d.ellipse([cx-r,cy-r,cx+r,cy+r],outline=w,width=3)
    for sx in(-1,1): d.line([cx+sx*92,cy,cx+sx*150,cy],fill=w,width=3); d.line([cx,cy+sx*92,cx,cy+sx*122],fill=w,width=3); [d.line([cx+sx*(26+k*22),cy-5,cx+sx*(26+k*22),cy+5],fill=w,width=2) for k in(1,2)]
    d.ellipse([cx-3,cy-3,cx+3,cy+3],fill=(255,70,50,240)); return q
camera_im().save(f'{RP}/textures/ui/arsenal/camera.png'); tourelle_im().save(f'{RP}/textures/ui/arsenal/tourelle.png'); fpv_im().save(f'{RP}/textures/ui/arsenal/fpv.png'); vision_im().save(f'{RP}/textures/ui/arsenal/vision.png')
def overlay(tx,key): return {'type':'image','texture':'textures/ui/arsenal/'+tx,'size':['300%y','100%'],'anchor_from':'center','anchor_to':'center','layer':1,'bindings':[{'binding_name':'#hud_title_text_string'},{'binding_type':'view','source_property_name':f"(not ((#hud_title_text_string - '{key}') = #hud_title_text_string))",'target_property_name':'#visible'}]}
js(f'{RP}/ui/hud_screen.json',{'namespace':'hud','arsenal_lunette_sniper':overlay('lunette_sniper','\uE4F0'),'arsenal_lunette_x4':overlay('lunette_x4','\uE4F1'),'arsenal_masque':overlay('masque','\uE4F2'),'arsenal_jumelles':overlay('jumelles','\uE4F3'),'arsenal_fpv':overlay('fpv','\uE4F4'),'arsenal_vision':overlay('vision','\uE4F5'),'arsenal_camera':overlay('camera','\uE4F6'),'arsenal_tourelle':overlay('tourelle','\uE4F7'),'root_panel':{'modifications':[{'array_name':'controls','operation':'insert_front','value':[{'arsenal_lunette_sniper@hud.arsenal_lunette_sniper':{}},{'arsenal_lunette_x4@hud.arsenal_lunette_x4':{}},{'arsenal_masque@hud.arsenal_masque':{}},{'arsenal_jumelles@hud.arsenal_jumelles':{}},{'arsenal_fpv@hud.arsenal_fpv':{}},{'arsenal_vision@hud.arsenal_vision':{}},{'arsenal_camera@hud.arsenal_camera':{}},{'arsenal_tourelle@hud.arsenal_tourelle':{}}]}]}})
# ================= écran radar (police glyph_E5) =================
rq=np.zeros((13*32,13*32,3)); yy,xx=np.mgrid[0:416,0:416]-207.5; rr=np.hypot(xx,yy)/32; rq[:]=(6,24,14); rq[rr<6.5]=(9,40,22)
for k_ in(2.1,4.2,6.4): rq[np.abs(rr-k_)<.045]=(36,120,66)
rq[(rr<6.4)&((np.abs(xx)<1.1)|(np.abs(yy)<1.1))]=(24,84,48); rq[(rr>6.5)]=(12,16,16)
sw=(np.degrees(np.arctan2(xx,-yy))%360); rq[rr<6.4]+=np.clip(1-((40-sw[rr<6.4])%360)/70,0,1)[:,None]*np.array((10,60,30))
pg=Image.new('RGBA',(512,512)); RADAR_FOND=Image.fromarray(np.clip(rq,0,255).astype(np.uint8)).convert('RGBA')
def tile(i,im): pg.paste(im,(i%16*32,i//16*32))
for i in range(169): tile(i,RADAR_FOND.crop((i%13*32,i//13*32,i%13*32+32,i//13*32+32)))
def blip(i,fn):
    q=Image.new('RGBA',(128,128),(9,40,22,255)); fn(ImageDraw.Draw(q)); tile(i,q.resize((32,32),Image.LANCZOS))
RG,WH,YE,OR,BL,GN,CY,VI=(255,64,48,255),(236,240,244,255),(255,216,64,255),(255,140,30,255),(70,150,255,255),(90,230,110,255),(70,230,240,255),(214,96,255,255)
blip(169,lambda d:d.polygon([(64,10),(104,112),(64,88),(24,112)],fill=WH)); blip(170,lambda d:(d.ellipse([14,14,114,114],outline=RG,width=8),d.ellipse([38,38,90,90],fill=RG))); blip(171,lambda d:(d.ellipse([14,14,114,114],outline=WH,width=8),d.ellipse([40,40,88,88],fill=WH)))
blip(172,lambda d:d.polygon([(64,8),(76,50),(118,76),(76,78),(84,112),(64,102),(44,112),(52,78),(10,76),(52,50)],fill=YE)); blip(173,lambda d:(d.line([18,18,110,110],fill=OR,width=18),d.line([110,18,18,110],fill=OR,width=18)))
blip(174,lambda d:d.polygon([(64,10),(88,48),(88,112),(40,112),(40,48)],fill=BL)); blip(175,lambda d:d.polygon([(64,12),(112,32),(104,84),(64,118),(24,84),(16,32)],fill=GN)); blip(176,lambda d:(d.pieslice([10,14,118,122],200,340,fill=CY),d.rectangle([56,64,72,116],fill=CY)))
blip(177,lambda d:(d.rectangle([22,22,106,106],outline=VI,width=14),d.rectangle([50,50,78,78],fill=VI))); blip(178,lambda d:d.line([(28,110),(28,18),(100,110),(100,18)],fill=WH,width=18)); blip(179,lambda d:d.ellipse([34,34,94,94],fill=YE))
# ================= HUD =================
gl=Image.new('RGBA',(512,512)); d=ImageDraw.Draw(gl)
for k,n in enumerate(['balle_9mm','balle_556','balle_lourde','cartouche','balle_sniper','roquette','missile','grenade_40mm','chargeur_assaut']): gl.paste(ICONS[n].resize((32,32),Image.BOX),(k%16*32,0))
x=9*32; d.ellipse([x+4,2,x+27,23],fill=(240,240,240)); d.rectangle([x+9,20,x+22,29],fill=(240,240,240)); d.ellipse([x+8,9,x+14,16],fill=(30,30,34)); d.ellipse([x+17,9,x+23,16],fill=(30,30,34)); d.polygon([(x+15,17),(x+17,17),(x+16,14)],fill=(30,30,34)); [d.line([x+q,24,x+q,29],fill=(30,30,34),width=1) for q in(12,15,19)]
x=10*32; d.ellipse([x+4,4,x+27,27],outline=(255,255,255),width=3); [d.rectangle(r_,fill=(255,255,255)) for r_ in((x+15,0,x+17,10),(x+15,21,x+17,31),(x,15,x+10,17),(x+21,15,x+31,17))]
gl.paste(ICONS['c4'].resize((32,32),Image.BOX),(11*32,0)); [gl.paste(ICONS[n].resize((32,32),Image.BOX),((12+k)*32,0)) for k,n in enumerate(('balle_127','carburant','batterie','obus_mortier'))]; gl.resize((256,256),Image.LANCZOS).save(path(f'{RP}/font/glyph_E4.png'))  # le jeu ne lit les polices que dans font/, en cases de 16 pixels

# ================= textures de particules =================
def fbm(n,seed,tile=1):
    r=np.random.default_rng(seed); return sum(noise(n,n,c,r)*a for c,a in((n/3,1),(n/6,.6),(n/12,.35),(n/24,.2)))
S=64; yy,xx=np.mgrid[0:S,0:S]; rr=np.hypot(xx-31.5,yy-31.5)/32
edge=np.clip((1-rr)*5,0,1); fire=np.zeros((S,S*16,4),np.uint8); smoke=np.zeros((S,S*8,4),np.uint8); n1,n2,n3=fbm(S,1),fbm(S,2),fbm(S,3)
ramp=np.array([(60,40,34),(140,42,14),(226,88,18),(255,164,44),(255,232,130),(255,255,236)],float)
for k in range(16):
    t=k/15; nn=n1*(1-t)+n2*t; q=(1.12-.1*t)-rr*(1.15-.25*t)+nn*(.45+.5*t)-t*.62; heat=np.clip(q*1.7*(1-t*.55),0,1)*5; i=np.clip(heat.astype(int),0,4); col=ramp[i]+(ramp[i+1]-ramp[i])*(heat-i)[...,None]
    al=np.clip(q*4.2,0,1)*(1-t**3)*edge; fire[:,k*S:(k+1)*S]=np.dstack([col,al*255]).astype(np.uint8)
for k in range(8):
    t=k/7; q=(1-rr)+(n2*(1-t)+n3*t)*.75-t*.45; lum=np.clip(205+n1*120+(31-yy)*.9,120,255); smoke[:,k*S:(k+1)*S]=np.dstack([lum]*3+[np.clip(q*1.5,0,.82)*edge*255]).astype(np.uint8)
Image.fromarray(fire).save(path(f'{RP}/textures/particle/arsenal_feu.png')); Image.fromarray(smoke).save(f'{RP}/textures/particle/arsenal_fumee.png')
at_=np.zeros((128,256,4),np.uint8)       # cellules 32 px : 8 colonnes x 4 lignes
def cell(c,r,rgb,al): at_[r*32:r*32+32,c*32:c*32+32]=np.dstack([np.broadcast_to(np.array(rgb,float),(32,32,3)) if np.ndim(rgb)<3 else rgb,np.clip(al,0,1)*255]).astype(np.uint8)
y,x=np.mgrid[0:32,0:32]; r=np.hypot(x-15.5,y-15.5)/16; ns=fbm(32,7)
cell(0,0,(255,255,255),np.clip(1-r,0,1)**1.6)                                   # halo
cell(1,0,(255,255,255),np.clip(1-np.abs(y-15.5)/15,0,1)**.8*np.clip(1-((31-x)/31)**1.4,0,1)*np.clip((31-x)/2,0,1)) # trait
cell(2,0,(255,255,255),np.clip(1-np.abs(r-.82)/.14,0,1)*(.75+ns*.5))              # onde
cell(3,0,np.clip(200+ns*160,90,255)[...,None].repeat(3,2),((np.abs(x-15.5)+np.abs(y-15.5)*1.2+ns*14)<13)*1.) # éclat
hole=np.zeros((32,32,3)); hole[:]=(26,25,24); ring=(r>.3)&(r<.62); hole[ring]=(70,67,63); hole[(r>.55)]=(120,116,110)
cell(4,0,hole,np.where(r<.3,1,np.where(r<.42+ns*.25,.85,np.where(r<.75+ns*.6,.32,0))))         # trou
cs=np.zeros((32,32,3)); cs[:]=(222,176,72); cs[:,11:14]=(255,226,140); cs[:,19:21]=(150,108,38); cs[25:27]=(130,94,34); cell(5,0,cs,((x>9)&(x<22)&(y>3)&(y<30))*1.)
ch=cs.copy(); ch[:22]=(186,44,36); ch[:22,11:14]=(230,92,80); ch[:22,19:21]=(120,24,20); cell(6,0,ch,((x>7)&(x<24)&(y>2)&(y<30))*1.)
cell(7,0,(255,255,255),((r<.55+ns*.5))*1.)                                       # goutte
b_=np.minimum(np.minimum(x,31-x),np.minimum(y,31-y)); cell(0,1,(255,255,255),((b_<3)&((np.minimum(x,31-x)<10)&(np.minimum(y,31-y)<10)))*1.) # viseur
Image.fromarray(at_).save(f'{RP}/textures/particle/arsenal.png')

# ================= particules =================
def part(name,n,life,size,cellxy=None,strip=None,speed=0,mat='particles_blend',accel=(0,0,0),drag=0.,shape=None,face='rotate_xyz',color=None,rot=None,spin=None,coll=None,direction=None,lit=False,emit=None):
    c={'minecraft:emitter_rate_instant':{'num_particles':n},'minecraft:emitter_lifetime_once':{'active_time':.05}}
    if emit: c['minecraft:emitter_rate_steady']={'spawn_rate':emit[0],'max_particles':200}; c.pop('minecraft:emitter_rate_instant'); c['minecraft:emitter_lifetime_once']={'active_time':emit[1]}
    sh=shape or ('point',{}); c['minecraft:emitter_shape_'+sh[0]]={**sh[1],**({'direction':direction} if direction else {})}
    c['minecraft:particle_initial_speed']=speed; c['minecraft:particle_lifetime_expression']={'max_lifetime':life}
    if coll is None or True: c['minecraft:particle_motion_dynamic']={'linear_acceleration':list(accel),'linear_drag_coefficient':drag,**({'rotation_drag_coefficient':.4} if spin else {})}
    if rot or spin: c['minecraft:particle_initial_spin']={'rotation':rot or 'math.random(0,360)',**({'rotation_rate':spin} if spin else {})}
    if coll: c['minecraft:particle_motion_collision']={'collision_drag':coll[1],'coefficient_of_restitution':coll[0],'collision_radius':coll[2]}
    if strip: tx,tw,frames,fps=strip; uv={'texture_width':S*frames,'texture_height':S,'flipbook':{'base_UV':[0,0],'size_UV':[S,S],'step_UV':[S,0],'frames_per_second':16,'max_frame':frames,'stretch_to_lifetime':True,'loop':False}}; tx='textures/particle/'+tx
    else: tx='textures/particle/arsenal'; uv={'texture_width':256,'texture_height':128,'uv':[cellxy[0]*32,cellxy[1]*32],'uv_size':[32,32]}
    bb={'size':size if isinstance(size,list) else [size,size],'facing_camera_mode':face,'uv':uv}
    if face in('lookat_direction','direction_y'): bb['direction']={'mode':'derive_from_velocity','min_speed_threshold':.01}
    c['minecraft:particle_appearance_billboard']=bb
    if color: c['minecraft:particle_appearance_tinting']={'color':color}
    if lit: c['minecraft:particle_appearance_lighting']={}
    js(f'{RP}/particles/{name}.json',{'format_version':'1.10.0','particle_effect':{'description':{'identifier':'arsenal:'+name,'basic_render_parameters':{'material':mat,'texture':tx}},'components':c}})
D=['variable.direction.x','variable.direction.y','variable.direction.z']; J=lambda k:[f'{a}+math.random(-{k},{k})' for a in D]
AD='particles_add'; age='variable.particle_age/variable.particle_lifetime'; fade=lambda a:f'{a}*(1.0-{age})'
grad=lambda *k:{'interpolant':age,'gradient':{str(t):col for t,col in k}}
FE=('arsenal_feu',0,16,0); FU=('arsenal_fumee',0,8,0); z='variable.taille'
part('tracante',1,'variable.duree',[1.5,.022],(1,0),speed='variable.vitesse',direction=D,face='lookat_direction',mat=AD,color=[1,.78,.36,1])
part('impact',9,'math.random(0.35,0.8)',f'(0.05+variable.particle_random_1*0.11)*(1.0+{age}*1.6)',strip=FU,speed='math.random(0.6,3.2)',direction=J(.55),accel=(0,-3.2,0),drag=2.4,color=['variable.couleur.x','variable.couleur.y','variable.couleur.z',fade('.95')],spin='math.random(-60,60)',lit=True)
part('etincelles',9,'math.random(0.12,0.4)',['0.09+variable.particle_random_1*0.12','0.012+variable.particle_random_2*0.01'],(1,0),speed='math.random(3,9)',direction=J(.8),accel=(0,-15,0),drag=1.,face='lookat_direction',mat=AD,color=grad((0,'#FFFFF4C0'),(.5,'#FFFFB040'),(1,'#00FF4A10')),coll=(.35,3,.02))
for ax,tr in(('x','emitter_transform_yz'),('y','emitter_transform_xz'),('z','emitter_transform_xy')): part('trou_'+ax,1,9,.075,(4,0),face=tr,rot='math.random(0,360)',color=[1,1,1,f'math.clamp((1.0-{age})*5.0,0.0,1.0)'],lit=True)
part('sang',12,'math.random(0.25,0.6)','0.018+variable.particle_random_1*0.04',(7,0),speed='math.random(0.8,3.4)',direction=J(.75),accel=(0,-11,0),drag=.6,mat='particles_alpha',color=['0.42+variable.particle_random_2*0.2',.03,.03,1],coll=(.05,8,.02),lit=True)
BR=Image.new('RGBA',(320,64))   # douilles et chargeurs qui restent au sol
def brass_(g,r,h,m): g.cyl(0,0,0,r*1.12,.6,'laiton','y').cyl(0,.6,0,r,h,m,'y').cyl(0,h+.6,0,r*.82,.1,'noir','y')
for i_,(r_,h_,m_) in enumerate(((1.5,4,'laiton'),(1.2,7,'laiton'),(1.5,9.5,'laiton'),(2,6.5,'rouge'),(2.6,4.4,'clair'))): g_=W[f'vol_ic_d{i_+1}']=Gun(simple=True); brass_(g_,r_,h_,m_); BR.paste(ic(f'vol_ic_d{i_+1}',angle=0),(i_*64,0))
BR.save(path(f'{RP}/textures/particle/arsenal_douilles.png'))
def au_sol(nm,sz,tx,i_,sp,acc,spin,coll,life,dg):
    part(nm,1,life,sz,(0,0),speed=sp,direction=J(.14),accel=(0,acc,0),drag=.2,mat='particles_alpha',spin=spin,coll=coll,lit=True)
    q_=json.load(open(f'{RP}/particles/{nm}.json')); c_=q_['particle_effect']; c_['description']['basic_render_parameters']['texture']='textures/particle/'+tx; c_['components']['minecraft:particle_appearance_billboard']['uv']={'texture_width':320,'texture_height':64,'uv':[i_*64,0],'uv_size':[64,64]}; c_['components']['minecraft:particle_motion_dynamic']['rotation_drag_coefficient']=dg; js(f'{RP}/particles/{nm}.json',q_)
for i_,(nm,sz) in enumerate((('douille_petite',.045),('douille',.06),('douille_grosse',.085),('douille_cartouche',.08),('douille_40',.1))): au_sol(nm,sz,'arsenal_douilles',i_,'math.random(2.0,3.1)',-11,'math.random(-1100,1100)',(.42,3.2,.04),'math.random(14.0,20.0)',1.7)
part('vapeur',1,'math.random(1.4,2.6)',f'0.16+{age}*0.75',strip=FU,speed='math.random(0.4,1.1)',direction=J(.3),accel=(.1,.5,.05),drag=.8,color=[.95,.96,.98,fade('.42')],spin='math.random(-40,40)',lit=True)
part('onde_sol',2,'math.random(1.2,2.4)',f'0.7+{age}*2.6',strip=FU,speed='math.random(6,11)',direction=J(.1),drag=2.6,color=[.86,.85,.82,fade('.8')],spin='math.random(-40,40)',lit=True)
part('opercule',5,'math.random(1.2,2.2)','0.05+variable.particle_random_1*0.05',(5,0),speed='math.random(4,9)',direction=J(.5),accel=(0,-11,0),drag=.3,mat='particles_alpha',color=[.75,.16,.12,1.0],spin='math.random(-900,900)',coll=(.3,3,.03),lit=True)
part('maillon',1,'math.random(9.0,13.0)',.035,(5,0),speed='math.random(1.4,2.4)',direction=J(.2),accel=(0,-11,0),drag=.2,mat='particles_alpha',color=[.3,.31,.34,1.0],spin='math.random(-900,900)',coll=(.3,3.2,.03),lit=True)
CH=Image.new('RGBA',(320,64)); [CH.paste(ICONS[n_],(i_*64,0)) for i_,n_ in enumerate(('chargeur_pistolet','chargeur_smg','chargeur_assaut','caisson_mitrailleuse','chargeur_sniper'))]; CH.save(f'{RP}/textures/particle/arsenal_chargeurs.png')
for i_,(nm,sz) in enumerate((('pistolet',.13),('smg',.15),('assaut',.17),('lourd',.24),('sniper',.15))): au_sol('chargeur_'+nm,sz,'arsenal_chargeurs',i_,.5,-10,'math.random(-160,160)',(.18,4.,.09),'math.random(16.0,20.0)',1.6)
part('leurre_feu',1,'math.random(2.6,3.8)','0.42+variable.particle_random_1*0.2',(2,0),speed='math.random(5,9)',direction=J(.35),accel=(0,-7,0),drag=.9,mat=AD,color=[1,.86,.62,fade('1.0')])
part('leurre_fumee',1,'math.random(5.0,8.0)',f'0.25+{age}*1.3',strip=FU,speed='math.random(0.1,0.5)',direction='outwards',shape=('sphere',{'radius':.1}),accel=(.03,.05,.02),drag=.7,color=[.96,.95,.93,fade('.65')],spin='math.random(-20,20)',lit=True)
part('fumee_canon',2,'math.random(0.5,1.1)',f'0.05+{age}*0.32',strip=FU,speed='math.random(0.3,1.4)',direction=J(.25),accel=(0,.5,0),drag=2.6,color=[.8,.8,.82,fade('.3')],spin='math.random(-40,40)')
part('souffle',10,'math.random(0.5,1.3)',f'0.16+{age}*0.9',strip=FU,speed='math.random(3,9)',direction=J(.45),accel=(0,.4,0),drag=3.4,color=[.82,.8,.77,fade('.6')],spin='math.random(-60,60)',lit=True)
part('flamme',4,'math.random(0.08,0.2)','0.14+variable.particle_random_1*0.14',strip=FE,speed='math.random(1,5)',direction=J(.2),mat=AD)
part('trainee',1,'math.random(1.2,2.6)',f'0.13+{age}*0.75',strip=FU,speed='math.random(0.05,0.35)',shape=('sphere',{'radius':.05}),direction='outwards',accel=(0,.25,0),drag=1.,color=[.86,.85,.83,fade('.6')],spin='math.random(-40,40)',lit=True)
part('trainee_fine',1,.6,f'0.04+{age}*0.08',strip=FU,color=[.8,.8,.8,fade('.35')])
part('eclaboussure',16,'math.random(0.3,0.7)','0.02+variable.particle_random_1*0.04',(7,0),speed='math.random(1.5,5)',shape=('point',{}),direction=['math.random(-0.4,0.4)',1,'math.random(-0.4,0.4)'],accel=(0,-12,0),color=[.72,.86,1,fade('.9')])
part('cible',1,.2,.62,(0,1),color=[1,'variable.pret>0.5?0.12:0.72','variable.pret>0.5?0.08:0.15',1],mat=AD,rot='variable.pret>0.5?0.0:variable.emitter_age*0.0+45.0')
part('voyant',1,.45,f'0.16*(1.0-{age}*0.4)',(0,0),mat=AD,color=[1,.12,.08,fade('1.0')])
part('point_laser',1,.11,'0.035+math.random(0.0,0.015)',(0,0),mat=AD,color=[1,.1,.06,1])
part('aura',34,'math.random(0.6,1.3)','0.05+variable.particle_random_1*0.09',(0,0),speed='math.random(0.6,2.6)',shape=('sphere',{'radius':.35}),direction='outwards',accel=(0,1.1,0),drag=2.,mat=AD,color=['variable.couleur.x','variable.couleur.y','variable.couleur.z',fade('1.0')])
part('gaz',1,'math.random(2.6,4.4)',f'(0.9+variable.particle_random_1*0.7)*(0.6+{age}*1.3)',strip=FU,speed='math.random(0.05,0.35)',shape=('sphere',{'radius':.3}),direction='outwards',accel=(0,.02,0),drag=.8,color=['variable.couleur.x','variable.couleur.y','variable.couleur.z',f'math.min({age}*6.0,1.0)*(1.0-{age})*0.62'],spin='math.random(-14,14)',lit=True)
part('jet_gaz',5,'math.random(0.4,0.9)',f'0.1+{age}*0.7',strip=FU,speed='math.random(2,5)',direction=['math.random(-0.4,0.4)',1,'math.random(-0.4,0.4)'],drag=3.,color=['variable.couleur.x','variable.couleur.y','variable.couleur.z',fade('0.7')],lit=True)
part('flamme_missile',5,'math.random(0.12,0.3)','0.7+variable.particle_random_1*0.7',strip=FE,speed='math.random(2,9)',direction=J(.16),mat=AD)
SOFT_=lambda a:f'{a}*math.min(1.0,{age}*14.0)*(1.0-math.pow({age},2.2))'
part('sillage_noir',1,'math.random(13.0,19.0)',f'{z}*(0.75+variable.particle_random_1*0.45)*(1.0+math.sqrt({age})*3.1)',strip=FU,speed='math.random(0.05,0.5)',shape=('sphere',{'radius':.25}),direction='outwards',accel=(.03,.05,.02),drag=.6,color=grad((0,'#FF3A241A'),(.03,'#F4201E1D'),(.4,'#D0302E2C'),(.75,'#784A4846'),(1,'#00686460')),spin='math.random(-14,14)')
part('sillage_feu',3,'math.random(0.35,0.8)',f'{z}*(0.7+variable.particle_random_1*0.7)*(1.0-{age}*0.5)',strip=FE,speed='math.random(1,5)',direction=J(.3),drag=1.5,mat=AD,spin='math.random(-90,90)')
part('sillage_blanc',1,'math.random(12.0,17.0)',f'(0.75+variable.particle_random_1*0.3)*(1.0+math.sqrt({age})*3.4)',strip=FU,speed='math.random(0.05,0.4)',shape=('sphere',{'radius':.15}),direction='outwards',accel=(.03,.04,.02),drag=.7,color=[.93,.92,.9,SOFT_('.72')],spin='math.random(-14,14)',lit=True)
part('sillage_sam',1,'math.random(6.0,9.0)',f'(0.32+variable.particle_random_1*0.16)*(1.0+math.sqrt({age})*3.2)',strip=FU,speed='math.random(0.05,0.3)',shape=('sphere',{'radius':.08}),direction='outwards',accel=(.03,.05,.02),drag=.7,color=[.9,.89,.87,SOFT_('.7')],spin='math.random(-20,20)',lit=True)
part('condensation',1,'math.random(7.0,10.0)',f'0.22+{age}*1.0',strip=FU,color=[.95,.96,.98,SOFT_('.4')],spin='math.random(-10,10)',lit=True)
part('epave_fumee',1,'math.random(9.0,14.0)',f'{z}*(0.9+variable.particle_random_1*0.7)*(1.0+{age}*2.8)',strip=FU,speed='math.random(0.3,0.9)',shape=('sphere',{'radius':.4}),direction=[0,1,0],accel=(.05,.42,.03),drag=.45,color=grad((0,'#E03A2A20'),(.06,'#F0211F1E'),(.5,'#B8343230'),(1,'#00605C58')),spin='math.random(-18,18)')
part('epave_feu',4,'math.random(0.5,1.1)',f'{z}*(0.45+variable.particle_random_1*0.5)*(1.0-{age}*0.6)',strip=FE,speed='math.random(0.6,1.8)',shape=('sphere',{'radius':.7}),direction=[0,1,0],accel=(0,1.6,0),drag=.6,mat=AD,spin='math.random(-60,60)')
part('trainee_missile',1,'math.random(3.5,6.0)',f'0.7+{age}*2.6',strip=FU,speed='math.random(0.1,0.7)',shape=('sphere',{'radius':.2}),direction='outwards',accel=(0,.12,0),drag=1.,color=[.9,.89,.87,fade('.7')],spin='math.random(-25,25)',lit=True)
part('iem_onde',1,.9,f'1.0+{age}*34.0',(2,0),face='emitter_transform_xz',mat=AD,color=[.35,.75,1,fade('.9')])
part('etincelles_iem',7,'math.random(0.15,0.5)',['0.12+variable.particle_random_1*0.16','0.014'],(1,0),speed='math.random(2,8)',direction=J(.95),drag=2.,face='lookat_direction',mat=AD,color=[.45,.8,1,fade('1.0')])
part('nuke_colonne',2,'math.random(5.0,8.0)',f'(2.6+variable.particle_random_1*2.2)*(1.0+{age}*0.8)',strip=FU,speed='math.random(0.3,1.4)',shape=('sphere',{'radius':1.6}),direction='outwards',accel=(0,.5,0),drag=.8,color=grad((0,'#FFFF9A3C'),(.12,'#F08A4424'),(.35,'#E0463C36'),(1,'#00685F58')),spin='math.random(-18,18)')
part('nuke_chapeau',2,'math.random(5.5,9.0)',f'(4.2+variable.particle_random_1*3.2)*(1.0+{age}*0.7)',strip=FU,speed='math.random(0.5,2.2)',shape=('sphere',{'radius':2.5}),direction='outwards',accel=(0,.25,0),drag=.9,color=grad((0,'#FFFFB454'),(.14,'#F4B0561F'),(.4,'#E24C4038'),(1,'#00706860')),spin='math.random(-16,16)')
part('nuke_souffle',2,'math.random(1.4,2.8)',f'1.6+{age}*3.4',strip=FU,speed='math.random(10,20)',direction=J(.12),drag=2.2,color=[.74,.67,.57,fade('.65')],spin='math.random(-30,30)',lit=True)
part('radiation',1,'math.random(3,6)','0.05+variable.particle_random_1*0.07',(0,0),speed='math.random(0.1,0.5)',shape=('sphere',{'radius':1.5}),direction=[0,-1,0],drag=.2,mat=AD,color=[.62,1,.25,fade('.8')])
sph=lambda rad:('sphere',{'radius':rad})
part('exp_flash',1,.14,f'{z}*(2.6+{age}*2.6)',(0,0),mat=AD,color=[1,.93,.74,fade('1.0')])
part('exp_boule',26,'math.random(0.35,0.75)',f'{z}*(0.45+variable.particle_random_1*0.75)*(1.0+{age}*0.7)',strip=FE,speed=f'{z}*math.random(1.5,7.5)',shape=sph(f'{z}*0.35'),direction='outwards',accel=(0,2.2,0),drag=3.6,spin='math.random(-90,90)')
part('exp_onde',1,.32,f'{z}*(0.6+{age}*6.2)',(2,0),face='emitter_transform_xz',color=[1,.96,.88,fade('.55')])
part('exp_etincelles',46,'math.random(0.35,1.1)',['0.14+variable.particle_random_1*0.26','0.02+variable.particle_random_2*0.015'],(1,0),speed=f'{z}*math.random(6,20)',shape=sph(.1),direction='outwards',accel=(0,-14,0),drag=1.1,face='lookat_direction',mat=AD,color=grad((0,'#FFFFF6D0'),(.35,'#FFFFB648'),(1,'#00FF3A08')),coll=(.35,2,.03))
part('exp_debris',30,'math.random(1.2,2.6)','0.03+variable.particle_random_1*0.1',(3,0),speed=f'{z}*math.random(4,12)',shape=sph(.2),direction=['math.random(-0.7,0.7)','math.random(0.3,1)','math.random(-0.7,0.7)'],accel=(0,-16,0),drag=.35,mat='particles_alpha',color=['0.3+variable.particle_random_2*0.16','0.27+variable.particle_random_2*0.14','0.24+variable.particle_random_2*0.12',1],spin='math.random(-500,500)',coll=(.25,3,.05),lit=True)
part('exp_poussiere',26,'math.random(0.9,2.0)',f'{z}*(0.4+variable.particle_random_1*0.5)*(1.0+{age}*1.5)',strip=FU,speed=f'{z}*math.random(4,9)',shape=('disc',{'radius':f'{z}*0.4','plane_normal':'y'}),direction='outwards',accel=(0,.35,0),drag=3.,color=[.62,.57,.5,fade('.62')],spin='math.random(-40,40)',lit=True)
part('exp_fumee',24,'math.random(2.2,4.8)',f'{z}*(0.55+variable.particle_random_1*0.75)*(1.0+{age}*1.3)',strip=FU,speed=f'{z}*math.random(0.8,3.6)',shape=sph(f'{z}*0.6'),direction='outwards',accel=(0,1.15,0),drag=1.5,color=grad((0,'#F05A4636'),(.12,'#E62A2726'),(.6,'#A0403D3B'),(1,'#00605C58')),spin='math.random(-30,30)')

# --- V19 : grandes explosions en plusieurs temps, départs de missile, tuyères
part('exp_gerbe',16,'math.random(1.1,2.3)',f'{z}*(0.35+variable.particle_random_1*0.4)*(1.0+{age}*2.2)',strip=FU,speed=f'{z}*math.random(7,17)',shape=sph(f'{z}*0.3'),direction=['math.random(-0.42,0.42)',1,'math.random(-0.42,0.42)'],accel=(0,-9.5,0),drag=1.5,color=grad((0,'#FF4A3828'),(.35,'#E8554636'),(1,'#00746757')),spin='math.random(-80,80)',lit=True)
part('exp_braises',22,'math.random(1.6,4.2)','0.025+variable.particle_random_1*0.045',(0,0),speed=f'{z}*math.random(4,13)',shape=sph(.3),direction=['math.random(-0.8,0.8)','math.random(0.35,1)','math.random(-0.8,0.8)'],accel=(.4,-5.5,.2),drag=.9,mat=AD,color=grad((0,'#FFFFF2B0'),(.3,'#FFFFA030'),(.75,'#C8FF4A10'),(1,'#00A01800')),coll=(.3,2.5,.03))
part('exp_colonne',3,'math.random(5.0,8.5)',f'{z}*(0.8+variable.particle_random_1*0.7)*(1.0+math.sqrt({age})*1.6)',strip=FU,speed='math.random(1.2,3.4)',shape=sph(f'{z}*0.45'),direction=['math.random(-0.25,0.25)',1,'math.random(-0.25,0.25)'],accel=(.12,.55,.06),drag=.55,color=grad((0,'#F2703A1C'),(.07,'#F02E2826'),(.45,'#C8393633'),(1,'#005E5A56')),spin='math.random(-22,22)')
part('exp_dome',1,.24,f'{z}*(1.0+math.sqrt({age})*7.5)',(2,0),mat=AD,color=[.9,.86,.78,fade('.34')])
part('exp_eclair',7,'math.random(0.10,0.22)',[f'{z}*(0.9+variable.particle_random_1*1.7)',f'{z}*0.09'],(1,0),speed=f'{z}*math.random(6,14)',shape=sph(.1),direction='outwards',face='lookat_direction',mat=AD,color=[1,.9,.62,fade('1.0')])
part('comete',1,'math.random(0.5,0.9)','0.16+variable.particle_random_1*0.12',strip=FE,mat=AD,spin='math.random(-120,120)')
part('lueur',1,.1,f'{z}*(0.9+math.random(0.0,0.35))',(0,0),mat=AD,color=[1,.72,.38,'0.85'])
part('lancement',2,'math.random(4.5,8.0)',f'(0.9+variable.particle_random_1*0.6)*(1.0+math.sqrt({age})*2.6)',strip=FU,speed='math.random(7,15)',direction=J(.16),accel=(0,.45,0),drag=1.9,color=grad((0,'#FFFFC890'),(.05,'#F6E6DACB'),(.5,'#B8D2CDC6'),(1,'#00C4C0BB')),spin='math.random(-24,24)',lit=True)
part('gerbe_feu',4,'math.random(0.25,0.5)',f'(0.5+variable.particle_random_1*0.6)*(1.0-{age}*0.4)',strip=FE,speed='math.random(7,13)',direction=J(.18),drag=2.2,mat=AD,spin='math.random(-90,90)')
part('purge',2,'math.random(0.7,1.5)',f'0.08+{age}*0.95',strip=FU,speed='math.random(4,8)',direction=J(.14),accel=(0,.5,0),drag=2.8,color=[.94,.95,.97,fade('.6')],spin='math.random(-60,60)',lit=True)
part('jet_flammes',5,'math.random(0.35,0.62)',f'(0.12+variable.particle_random_1*0.1)*(1.0+{age}*7.5)',strip=FE,speed='math.random(17,25)',direction=J(.085),accel=(0,1.5,0),drag=1.5,mat=AD,spin='math.random(-160,160)')
part('jet_fumee',1,'math.random(0.9,1.7)',f'0.35+{age}*1.7',strip=FU,speed='math.random(9,14)',direction=J(.12),accel=(0,3.2,0),drag=1.7,color=[.16,.14,.13,SOFT_('.5')],spin='math.random(-50,50)')
part('nappe',2,'math.random(0.6,1.3)','(0.4+variable.particle_random_1*0.5)'+f'*(1.0-{age}*0.5)',strip=FE,speed='math.random(0.5,2.2)',shape=('sphere',{'radius':.6}),direction=[0,1,0],accel=(0,2.4,0),drag=.8,mat=AD,spin='math.random(-70,70)')
part('onde_brouillage',1,.42,f'0.12+{age}*1.9',(2,0),speed=34,direction=D,mat=AD,color=[.25,.85,1,fade('.55')])
part('ecran_fumee',1,'math.random(6.0,9.5)',f'(1.5+variable.particle_random_1*1.1)*(0.5+math.sqrt({age})*1.5)',strip=FU,speed='math.random(0.1,0.7)',shape=('sphere',{'radius':.7}),direction='outwards',accel=(.03,.06,.02),drag=.7,color=['variable.couleur.x','variable.couleur.y','variable.couleur.z',f'math.min({age}*9.0,1.0)*(1.0-math.pow({age},3.0))*0.95'],spin='math.random(-12,12)',lit=True)
part('thermite',7,'math.random(0.3,0.9)',['0.16+variable.particle_random_1*0.2','0.03'],(1,0),speed='math.random(4,11)',direction=['math.random(-0.7,0.7)','math.random(0.5,1)','math.random(-0.7,0.7)'],accel=(0,-13,0),drag=.8,face='lookat_direction',mat=AD,color=grad((0,'#FFFFFFF0'),(.4,'#FFFFD070'),(1,'#00FF5A10')),coll=(.3,3,.02))
part('chaleur',1,.17,.34,(0,1),mat=AD,color=['variable.couleur.x','variable.couleur.y','variable.couleur.z',1])
part('avance',1,.12,.3,(2,0),mat=AD,color=[.3,1,.45,1])
part('fibre',1,9.,'0.012',(7,0),mat='particles_blend',color=[.92,.96,1,.7])
part('eclat_air',12,'math.random(0.15,0.4)',['0.1+variable.particle_random_1*0.14','0.014'],(1,0),speed='math.random(5,13)',shape=sph(.1),direction='outwards',drag=2.,face='lookat_direction',mat=AD,color=[1,.86,.5,fade('1.0')])
part('soin',8,'math.random(0.6,1.1)','0.05+variable.particle_random_1*0.05',(0,0),speed='math.random(0.4,1.2)',shape=('sphere',{'radius':.6}),direction=[0,1,0],accel=(0,.8,0),mat=AD,color=[.35,1,.5,fade('1.0')])

part('plasma',5,'math.random(0.08,0.2)',f'(0.35+variable.particle_random_1*0.6)*(1.0-{age}*0.6)',strip=FE,speed='math.random(2,8)',shape=('sphere',{'radius':.5}),direction=D,mat=AD,color=[.45,.7,1,fade('0.8')],spin='math.random(-90,90)')
part('halo',1,.1,f'{z}*(0.9+math.random(0.0,0.3))',(0,0),mat=AD,color=[.55,.75,1,'0.7'])
part('ogive_feu',3,'math.random(0.25,0.6)',f'(0.5+variable.particle_random_1*0.5)*(1.0-{age}*0.7)',strip=FE,speed='math.random(0,1.5)',shape=('sphere',{'radius':.25}),direction='outwards',mat=AD,color=[1,.55,.25,fade('0.9')])
# ================= sons =================
shutil.copytree(ROOT+'/sons',RP+'/sounds/arsenal'); man=json.load(open(ROOT+'/sons.json')); defs={}
for n,v in man.items():
    far_=n.endswith('_loin') or n.startswith(('explosion','crash','dechirure','raclage','deploiement','chargement_missile','recharge_dca','mat_ouvert','ciws','lrm','sirene','fin_alerte','corne','alarme_combat','passage','vol_missile','interception','missile_depart','dca_tir','klaxon','mortier','antimat','roquette_sol','fpv_choc','hs_')); defs['arsenal.'+n]={'category':'player','max_distance':340 if far_ else 64,'min_distance':8 if far_ else 2,'sounds':[{'name':f'sounds/arsenal/{n}_{i}','load_on_low_memory':True} for i in range(len(v))]}
js(f'{RP}/sounds/sound_definitions.json',{'format_version':'1.14.0','sound_definitions':defs})
# ================= inventaire créatif : groupes dépliables =================
_c=lambda k:[x['id'][8:] for x in CR[k]['list']]
_mag=[i for i,v in ITEMS.items() if v[3]=='mag']; _bat=['centre','cable','module_defense','module_attaque','module_mixte','module_ultime','module_tour','guidage','radar','lanceur','camion_zircon','camion_lourd','silo','dca','ciws','lrm','etabli']; _air=['tablette','enregistreur','emetteur','camera','fusee_camera','drone_camera','outil','designateur','leurres','brouilleur','drone_recon','drone_kamikaze','nuee_drones','avion_attaque','avion_bombardier','avion_porteur']
_mis=[i for i in _c('missiles') if i.startswith('m_')]
GROUPES=[('armes','Arsenal : armes','Arsenal: Guns','fusil_assaut',_c('armes')),('munitions','Arsenal : munitions et chargeurs','Arsenal: Ammo','balle_556',_c('munitions')+_mag),('equipement','Arsenal : équipement et grenades','Arsenal: Gear','grenade',[i for i in _c('equipement') if i not in _mag]),('batteries','Arsenal : batteries et établi','Arsenal: Batteries','dca',_bat),('missiles','Arsenal : missiles','Arsenal: Missiles','m_explosif',_mis+['intercepteur','roquette_sol']),('air','Arsenal : avions, drones et commande','Arsenal: Aircraft','avion_attaque',_air)]
_v=[i for g in GROUPES for i in g[4]]; print('hors groupe',set(ITEMS)-set(_v),'inconnus',set(_v)-set(ITEMS),'doublons',len(_v)-len(set(_v)))
js(f'{BP}/item_catalog/crafting_item_catalog.json',{'format_version':'1.21.60','minecraft:crafting_items_catalog':{'categories':[{'category_name':'equipment','groups':[{'group_identifier':{'icon':'arsenal:'+ic,'name':'arsenal:itemGroup.name.'+k},'items':['arsenal:'+i for i in l]} for k,_f,_e,ic,l in GROUPES]}]}})
exec(open(ROOT+'/particules24.py').read())
for k,f_,e_,_i,_l in GROUPES: fr.append(f'arsenal:itemGroup.name.{k}={f_}'); en.append(f'arsenal:itemGroup.name.{k}={e_}')
# ================= textes, script, manifestes =================
for n_,l_ in NOMS_DECO.items(): fr.append(f'tile.arsenal:{n_}.name={l_}'); en.append(f'tile.arsenal:{n_}.name={l_}')
for n in ENT: fr.append(f'entity.arsenal:{n}.name={n}'); en.append(f'entity.arsenal:{n}.name={n}')
for d_ in(RP,BP):
    for l_,L_ in(('fr_FR',fr),('en_US',en)): open(path(f'{d_}/texts/{l_}.lang'),'w').write('\n'.join(L_)+'\n')
    js(f'{d_}/texts/languages.json',['en_US','fr_FR'])
os.makedirs(BP+'/scripts'); shutil.copy(ROOT+'/src/main.js',BP+'/scripts/main.js'); shutil.copy(ROOT+'/src/donnees.js',BP+'/scripts/donnees.js'); shutil.copy(ROOT+'/src/missiles.js',BP+'/scripts/missiles.js'); shutil.copy(ROOT+'/src/radar.js',BP+'/scripts/radar.js'); shutil.copy(ROOT+'/src/epaves.js',BP+'/scripts/epaves.js'); shutil.copy(ROOT+'/src/machines.js',BP+'/scripts/machines.js'); [shutil.copy(ROOT+f'/src/{f_}.js',BP+f'/scripts/{f_}.js') for f_ in('plus','fpv','appui','reglages','trajet','alarmes','confort','cibles','reseau','centre','forts','plans','hyper','bastion','console','journal','ecran','equipes','corps','cameras','mur','postes','reacteur','soutien','bataille','etages','quota','trainee','canon','orbite','assaut','terrain','equipage','etat','cartes','vagues')]
import glob
for f_ in glob.glob(ROOT+'/src/*.js'): # tous les modules, sans exception : un oubli empêcherait tout le mod de démarrer
    if not os.path.exists(BP+'/scripts/'+os.path.basename(f_)): shutil.copy(f_,BP+'/scripts/'+os.path.basename(f_))
import re as re_
for f_ in glob.glob(BP+'/scripts/*.js'):
    for m_ in re_.findall(r'from "\./([a-z0-9_]+\.js)"|import "\./([a-z0-9_]+\.js)"',open(f_).read()): assert os.path.exists(BP+'/scripts/'+(m_[0] or m_[1])),('module manquant',f_,m_)
open(RP+'/CREDITS.txt','w').write("""ARSENAL - sources audio (CC0, sauf mention CC BY 4.0)
Tirs et manipulations : The Free Firearm Sound Library, Ben Jaszczak et al. - CC0 1.0 - https://github.com/buddingmonkey/FreeFirearmsSFXLibrary
Explosions : unfa - CC0 1.0 - https://freesound.org/people/unfa/sounds/352143/
Depart de roquette : qubodup - CC0 1.0 (via le projet Capture the Flag pour Luanti)
Lance-grenades : LeMudCrab - CC0 1.0 - https://freesound.org/people/LeMudCrab/sounds/163458/
Impacts sur cible : mateusboga - CC0 1.0 - https://freesound.org/people/mateusboga/sounds/426065/
Roquettes : qubodup (182794), morganpurkis (391847), northern87 (88532) - CC0 1.0 - freesound.org ; CGEffex (100772) - CC BY 4.0 - https://freesound.org/people/CGEffex/sounds/100772/ (modifie)
Grosses explosions : unfa (189779), j1987 (140727) - CC0 1.0 - freesound.org
Impacts de piano ralentis : felixblume (169462) - CC0 1.0 - freesound.org
Presse hydraulique : chainsaw_dinner_party (403075) - CC0 1.0 - freesound.org ; tonnerre : chromakei (398287) - CC0 1.0
Porte de coffre : DoctorBoomstick, Cataclysm DDA CC-Sounds - CC BY 4.0 - https://creativecommons.org/licenses/by/4.0/ (modifie)
Mixage, autres sons, modeles, textures et code : originaux.
""")
hero=fp('fusil_assaut',0,size=(256,256),flash=True); hero.save(RP+'/pack_icon.png'); hero.save(BP+'/pack_icon.png')
V=[27,0,0]
def manifest(d_,name,desc,mods,deps): js(d_+'/manifest.json',{'format_version':2,'header':{'name':name,'description':desc,'uuid':uid(name),'version':V,'min_engine_version':[1,26,30]},'modules':mods,'dependencies':deps})
manifest(RP,'Arsenal (ressources)','Modèles, textures, sons et effets - v27',[{'type':'resources','uuid':uid('rm'),'version':V}],[{'uuid':uid('Arsenal (comportements)'),'version':V}])
manifest(BP,'Arsenal (comportements)','Armes automatiques, roquettes, missiles, grenades et C4 - v27',[{'type':'data','uuid':uid('dm'),'version':V},{'type':'script','language':'javascript','entry':'scripts/main.js','uuid':uid('sm'),'version':V}],[{'uuid':uid('Arsenal (ressources)'),'version':V},{'module_name':'@minecraft/server','version':'2.8.0'},{'module_name':'@minecraft/server-ui','version':'2.0.0'}])
# un corps de machine ne porte jamais le nom d'un objet tenu en main : le jeu les confond et n'affiche plus la machine
for a_,b_ in (('camion_zircon','porte_zircon'),('camion_lourd','porte_lourd'),('centre','centre_tour'),('guidage','guidage_pose')):
    q=json.load(open(f'{RP}/entity/{a_}.entity.json')); q['minecraft:client_entity']['description']['identifier']='arsenal:'+b_; js(f'{RP}/entity/{b_}.entity.json',q); os.remove(f'{RP}/entity/{a_}.entity.json')
    q=json.load(open(f'{BP}/entities/{a_}.json')); q['minecraft:entity']['description']['identifier']='arsenal:'+b_; js(f'{BP}/entities/{b_}.json',q); os.remove(f'{BP}/entities/{a_}.json')
    for f_ in glob.glob(f'{RP}/texts/*.lang'): t_=open(f_).read(); open(f_,'w').write(t_.replace(f'entity.arsenal:{a_}.name',f'entity.arsenal:{b_}.name'))
ids_=lambda d,k:{json.load(open(f_))[k]['description']['identifier'] for f_ in glob.glob(d)}
assert not ids_(RP+'/entity/*.json','minecraft:client_entity')&ids_(RP+'/attachables/*.json','minecraft:attachable'),'nom partagé entre une machine et un objet'
with zipfile.ZipFile(ROOT+'/Arsenal_v28.mcaddon','w',zipfile.ZIP_DEFLATED) as zf:
    for base,_,files in os.walk(OUT):
        for f in files: zf.write(os.path.join(base,f),os.path.relpath(os.path.join(base,f),OUT))
sheet([ICONS[n].resize((128,128),0) for n in [*ITEMS,*[k for k in ICONS if k.startswith(('mod_','rarete'))]]],10).save(ROOT+'/items.png')
fv=Image.new('RGB',(1024,192),(110,140,170)); 
for im_,y_ in((fire,0),(smoke,64)): i_=Image.fromarray(im_); fv.paste(i_,(0,y_),i_)
i_=Image.fromarray(at_); fv.paste(i_,(0,128),i_); fv.save(ROOT+'/fx.png'); print('construit',os.path.getsize(ROOT+'/Arsenal_v28.mcaddon')//1024,'Ko')
