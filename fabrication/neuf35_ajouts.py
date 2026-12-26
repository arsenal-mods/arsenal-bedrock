# ================================================================ v35 : LA LIGNE DE FEU (train, voie, aiguillage, organe vital, gardes), objets posés plus gros
EA=lit(FE); rc_=np.random.default_rng(35); P=Pl(256,256)
grain('coque',(86,94,80),48,48,10); grain('coque2',(66,74,64),48,48,10); grain('acier',(128,134,138),48,48,10); grain('sombre',(46,50,54),48,48,12); grain('noir',(24,26,29),32,32,6); grain('bois',(92,68,46),32,16,12); grain('pierre',(112,108,102),48,48,22); grain('laiton',(190,146,64),24,24,5); grain('rouge',(170,42,32),24,24,8)
for k,c in enumerate(CEQ): P.uni(f'eq{k}',c)
P.uni('phare',(255,244,206)); P.uni('vert_l',(96,255,140)); P.uni('ambre_l',(255,190,70)); P.uni('rouge_l',(255,70,54))
x,y=grain('danger',(218,168,44),48,12)
for a in range(48):
    for b in range(12):
        if ((a+b)//6)%2: P.im.putpixel((x+a,y+b),(28,29,32,255))
P.sauve('ligne35')
pv=P.pave
def essieux(pref,l): return [os0(f'{pref}_e{k}',pref,(0,4,z),[pv('sombre',[-8.6,0.6,z-3.4],[1.4,6.8,6.8]),pv('sombre',[7.2,0.6,z-3.4],[1.4,6.8,6.8]),pv('acier',[-9,2.8,z-1.2],[18,2.4,2.4]),{**pv('sombre',[-8.55,0.6,z-3.4],[1.3,6.8,6.8]),'pivot':[0,4,z],'rotation':[45,0,0]},{**pv('sombre',[7.25,0.6,z-3.4],[1.3,6.8,6.8]),'pivot':[0,4,z],'rotation':[45,0,0]}]) for k,z in enumerate(l)]
def incline(k,o,s,pi,r): return {**pv(k,o,s),'pivot':pi,'rotation':r}
B=[os0('racine',None)]
# --- locomotive : nez blindé en coin, cabine à fentes, tourelle double, bandeau d'équipe
B+=[os0('loco','racine',cubes=[pv('sombre',[-10,6,-31],[20,3,62]),pv('coque',[-11,9,-18],[22,15,20]),pv('coque2',[-11.5,9,2],[23,20,16]),pv('coque',[-11,9,18],[22,13,13]),pv('coque',[-10.8,9,-31],[21.6,3.2,5.2]),pv('coque',[-10.8,9,-26],[21.6,5.2,4.4]),pv('coque',[-10.8,9,-21.8],[21.6,7,4]),incline('acier',[-10.6,16.6,-33],[21.2,2,15.6],[0,18,-18],[22,0,0]),incline('acier',[-11.6,2,-35],[23.2,9,3],[0,6,-32],[28,0,0]),pv('danger',[-11.7,8.4,-31.4],[23.4,2.2,1.2]),
   pv('noir',[-9,21,1.7],[7,3,.6]),pv('noir',[2,21,1.7],[7,3,.6]),pv('noir',[-11.8,21,5],[.6,3,9]),pv('noir',[11.2,21,5],[.6,3,9]),pv('coque',[-10,29,3],[20,1.6,14]),pv('acier',[-11.6,12,-16],[.8,2,17]),pv('acier',[10.8,12,-16],[.8,2,17]),*[pv('sombre',[-11.4,18.4,-16+i*4.4],[22.8,3.4,2.2]) for i in range(4)],pv('sombre',[-6,24,-14],[12,2,12]),pv('acier',[-9.5,22,20],[6,5,8]),pv('acier',[3.5,22,20],[6,5,8]),*[pv('laiton',[-10+i*5,14,31],[3,3,1]) for i in range(4)]]),
   os0('loco_phare','loco',cubes=[pv('phare',[-8.5,12.4,-31.8],[4,3.4,1.2]),pv('phare',[4.5,12.4,-31.8],[4,3.4,1.2]),pv('phare',[-1.6,26,1.6],[3.2,2,.8])]),
   os0('tour','loco',(0,31,10),[*octo('coque2',29.6,6,6.6),pv('sombre',[-4.5,32,-10],[2.6,2.6,16]),pv('sombre',[1.9,32,-10],[2.6,2.6,16]),pv('acier',[-4.9,31.6,-12],[3.4,3.4,3]),pv('acier',[1.5,31.6,-12],[3.4,3.4,3])])]
for b in B: 
    if b['name']=='tour':
        for c in b['cubes'][:4]: pass
B+=essieux('loco',(-22,-9,6,20))
# --- wagon d'artillerie : gros canon sur affût, parapets
B+=[os0('wagon','racine',cubes=[pv('sombre',[-10,6,-29],[20,3,58]),pv('coque',[-11,9,-29],[22,7,58]),pv('coque2',[-11.6,16,-29],[2.4,5,18]),pv('coque2',[9.2,16,-29],[2.4,5,18]),pv('coque2',[-11.6,16,11],[2.4,5,18]),pv('coque2',[9.2,16,11],[2.4,5,18]),pv('danger',[-11.3,14.6,-29.3],[22.6,1.6,.8]),*[pv('laiton',[-7+i*3.6,16,20],[2.6,6,2.6]) for i in range(5)],pv('rouge',[-7,16,-26],[14,5,6])]),
    os0('piece','wagon',(0,20,2),[*octo('acier',16,2,9),pv('coque2',[-8,18,-3],[3,12,13]),pv('coque2',[5,18,-3],[3,12,13]),pv('coque',[-5,20,-6],[10,9,17]),pv('acier',[-3,22,-31],[6,6,26]),pv('sombre',[-4,21,-35],[8,8,5]),pv('noir',[-1.8,23.2,-35.3],[3.6,3.6,.6]),pv('laiton',[-4.4,29,-18],[2,2,20]),pv('laiton',[2.4,29,-18],[2,2,20])])]
B+=essieux('wagon',(-21,-9,9,21))
# --- wagon-citerne blindé, fourgon et passerelle
B+=[os0('caisse','racine',cubes=[pv('sombre',[-10,6,-29],[20,3,58]),pv('coque2',[-11,9,-28],[22,19,56]),pv('coque',[-10,28,-27],[20,2,54]),*[pv('acier',[-11.5,9,-28+i*13.6],[23,19.6,1.6]) for i in range(5)],pv('noir',[-11.4,20,-20],[.6,3,8]),pv('noir',[-11.4,20,8],[.6,3,8]),pv('noir',[10.8,20,-20],[.6,3,8]),pv('noir',[10.8,20,8],[.6,3,8]),pv('sombre',[-4,30,-8],[8,2,10]),pv('acier',[-11.8,10,-4],[.8,15,8]),pv('acier',[11,10,-4],[.8,15,8])])]
B+=essieux('caisse',(-21,-9,9,21))
for k in range(4): B+=[os0(f'eq{k}_l','loco',cubes=[pv(f'eq{k}',[-11.7,24.4,3],[23.4,1.6,14.4])]),os0(f'eq{k}_w','wagon',cubes=[pv(f'eq{k}',[-11.3,12,-28],[22.6,1.4,56])]),os0(f'eq{k}_c','caisse',cubes=[pv(f'eq{k}',[-11.4,25,-27],[22.8,1.4,54])])]
geo_('train',B,256,256,(12,7)); q_=lambda n:f"q.property('arsenal:{n}')"
roues={f'{p}_e{k}':{'rotation':["v.r",0.0,0.0]} for p in('loco','wagon','caisse') for k in range(4)}
entite_('train','train',{'loop':True,'bones':{'racine':{'position':[0.0,f"math.sin(q.life_time*760.0)*0.1*{q_('roule')}",0.0],'rotation':[0.0,0.0,f"math.sin(q.life_time*330.0)*0.35*{q_('roule')}"]},'tour':{'rotation':[0.0,"math.sin(q.life_time*24.0)*32.0",0.0]},'piece':{'rotation':[0.0,"math.sin(q.life_time*11.0)*14.0",0.0]},**roues}},tex='ligne35',scale='2.0',pre=[f"v.r=(v.r??0.0)-q.delta_time*260.0*{q_('roule')};","v.r=v.r<-360.0?v.r+360.0:v.r;"],
 props={'wagon':(0,2,0),'roule':(0,1,0),'eq':(0,4,0)},vis=[{'*':False},{'racine':True},*[{p:f"{qp('wagon')}=={k}"} for k,(p) in enumerate(('loco*','wagon*','caisse*'))],{'tour':f"{qp('wagon')}==0"},{'piece':f"{qp('wagon')}==1"},*[{f'eq{k}_{s}':f"{qp('eq')}=={k}&&{qp('wagon')}=={w}"} for k in range(4) for w,s in enumerate('lwc')]],mats=[{'*':'Material.default'},{'loco_phare':'Material.eclat'},{'eq*':'Material.eclat'}])
j=lit(BP+'entities/train.json'); c=j['minecraft:entity']['components']; c['minecraft:collision_box']={'width':3.,'height':3.2}; c['minecraft:custom_hit_test']={'hitboxes':[{'width':3.4,'height':3.6,'pivot':[0,1.8,z]} for z in(-2.6,0,2.6)]}; c.pop('minecraft:persistent',None); ecrit(BP+'entities/train.json',j)
# --- voie : huit mètres de rails sur un ballast profond, qui épouse la pente
B=[os0('racine',None),os0('corps','racine',(0,0,0),[pv('pierre',[-16,-40,-33],[32,41,66]),pv('pierre',[-13,1,-33],[26,2.4,66]),*[pv('bois',[-13.5,2.6,-31+i*8.9],[27,1.8,4]) for i in range(8)],pv('acier',[-8.8,4.4,-33],[1.8,2.4,66]),pv('acier',[7,4.4,-33],[1.8,2.4,66]),*[pv('sombre',[s,4.3,-30.5+i*8.9],[3.4,.9,3]) for i in range(8) for s in(-9.6,6.2)]])]
geo_('voie',B,256,256,(12,8)); entite_('voie','voie',{'loop':True,'bones':{'corps':{'rotation':[f"-{q_('pente')}",0.0,0.0]}}},tex='ligne35',scale='2.0',props={'pente':(-45,45,0)})
j=lit(BP+'entities/voie.json'); j['minecraft:entity']['components'].pop('minecraft:persistent',None); ecrit(BP+'entities/voie.json',j)
# --- aiguillage : signal à bras et disque de la couleur visée
B=[os0('racine',None),os0('pied','racine',cubes=octo('sombre',0,2,7)+[pv('acier',[-1.4,2,-1.4],[2.8,34,2.8]),pv('coque',[-4,4,-4],[8,9,8]),pv('danger',[-4.2,11.6,-4.2],[8.4,1.6,8.4]),*[pv('acier',[-3,14+i*4,-.6],[6,.8,1.2]) for i in range(5)]]),os0('bras','pied',(0,33,0),[pv('acier',[-1,32,-2.4],[17,2.4,1]),pv('rouge',[12,30.6,-2.6],[5,5,1.2])])]
for k in range(4): B.append(os0(f'eq{k}','pied',(0,40,0),[pv(f'eq{k}',[-5,35.6,-1],[10,10,2]),{**pv(f'eq{k}',[-5,35.6,-.95],[10,10,1.9]),'pivot':[0,40.6,0],'rotation':[0,0,45]}]))
geo_('aiguillage',B,256,256,(4,5)); entite_('aiguillage','aiguillage',{'loop':True,'bones':{'bras':{'rotation':[0.0,0.0,f"{q_('eq')}*18.0-30.0"]}}},tex='ligne35',scale='1.3',props={'eq':(0,4,0)},vis=[{'*':True},*[{f'eq{k}':f"{qp('eq')}=={k}"} for k in range(4)]],mats=[{'*':'Material.default'},{'eq*':'Material.eclat'}])
j=lit(BP+'entities/aiguillage.json'); c=j['minecraft:entity']['components']; c['minecraft:collision_box']={'width':1.2,'height':3.6}; c['minecraft:custom_hit_test']={'hitboxes':[{'width':1.8,'height':4.,'pivot':[0,2.,0]}]}; c['minecraft:damage_sensor']={'triggers':{'cause':'all','deals_damage':'yes'}}; c.pop('minecraft:cannot_be_attacked',None); c.pop('minecraft:persistent',None); ecrit(BP+'entities/aiguillage.json',j)
# --- organe vital : un cylindre vitré pendu au plafond, cœur vert, ambre (leurre) ou éteint
B=[os0('racine',None),os0('fixe','racine',cubes=octo('sombre',-3,3,8)+octo('acier',-18,2,6.4)+octo('danger',-4,1,7)+[pv('acier',[-5.6,-16,-5.6],[1.4,13,1.4]),pv('acier',[4.2,-16,-5.6],[1.4,13,1.4]),pv('acier',[-5.6,-16,4.2],[1.4,13,1.4]),pv('acier',[4.2,-16,4.2],[1.4,13,1.4])])]
for n,c in(('vert_l','c0'),('ambre_l','c1'),('noir','c2')): B.append(os0(c,'racine',(0,-10,0),[pv(n,[-2.4,-14.6,-2.4],[4.8,9.6,4.8]),{**pv(n,[-2.4,-14.5,-2.4],[4.8,9.4,4.8]),'pivot':[0,-10,0],'rotation':[0,45,0]}]))
geo_('vital',B,256,256,(3,4)); entite_('vital','vital',{'loop':True,'bones':{c:{'rotation':[0.0,'q.life_time*70.0',0.0],'scale':'1.0+math.sin(q.life_time*260.0)*0.09'} for c in('c0','c1')}},tex='ligne35',scale='1.0',props={'etat':(0,2,0)},vis=[{'*':True},*[{f'c{k}':f"{qp('etat')}=={k}"} for k in range(3)]],mats=[{'*':'Material.default'},{'c0':'Material.eclat'},{'c1':'Material.eclat'}])
j=lit(BP+'entities/vital.json'); j['minecraft:entity']['components'].pop('minecraft:persistent',None); ecrit(BP+'entities/vital.json',j)
# --- gardes : le modèle des équipiers
for d_,k in((BP+'entities/','minecraft:entity'),(RP+'entity/','minecraft:client_entity')):
    f=d_+('equipier.json' if d_.startswith(BP) else 'equipier.entity.json'); j=json.loads(open(f).read().replace('"arsenal:equipier"','"arsenal:escorte"')); 
    if d_.startswith(BP): j['minecraft:entity']['components'].pop('minecraft:persistent',None); j['minecraft:entity']['components'].pop('minecraft:conditional_bandwidth_optimization',None)
    ecrit(f.replace('equipier','escorte'),j)
ecrit(FE,EA)
for n,t in(('train','Train blindé'),('voie','Voie ferrée'),('aiguillage','Aiguillage'),('vital','Organe vital'),('escorte','Garde du train')): langue(f'entity.arsenal:{n}.name={t}')
# --- grenades et C4 posés : taille lisible, et plus aucune prédiction de mouvement côté joueur
for n in('grenade_vol','flash_vol','lacrymo_vol','toxique_vol','fumigene_vol','incendiaire_vol','c4_colle'):
    f=RP+f'entity/{n}.entity.json'; j=lit(f); s=j['minecraft:client_entity']['description']['scripts']; print(n,s.get('scale'),end=' '); s['scale']='1.0' if n!='c4_colle' else '1.05'; ecrit(f,j); f=BP+f'entities/{n}.json'; j=lit(f); c=j['minecraft:entity']['components']; c.pop('minecraft:conditional_bandwidth_optimization',None); c['minecraft:physics']={'has_gravity':False,'has_collision':False}; ecrit(f,j)
