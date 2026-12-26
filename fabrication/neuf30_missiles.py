# ================================================================ v30 : NOUVEAUX MISSILES, BOMBARDIER FURTIF, INTERCEPTEUR HAUTE ALTITUDE
for d_ in(RP,BP):
    m_=lit(d_+'manifest.json'); m_['header']['version']=[30,0,0]; m_['header']['description']=m_['header']['description'].replace('v29','v30')
    for x_ in m_['modules']: x_['version']=[30,0,0]
    for x_ in m_.get('dependencies',[]):
        if x_.get('uuid'): x_['version']=[30,0,0]
    ecrit(d_+'manifest.json',m_)
rm=np.random.default_rng(30); NU={}   # nuancier : une case de 32 px par matière, toujours au même endroit
NUA=[('olive',(78,86,58)),('olive_f',(58,66,44)),('gris',(122,128,134)),('gris_f',(74,79,86)),('noir',(34,36,40)),('blanc',(214,216,212)),('ceram',(52,46,44)),('acier',(150,154,158)),('tuyere',(30,28,28)),('verre',(20,60,74)),('orange',(214,104,32)),('jaune',(222,178,50)),('rouge',(176,36,30)),('furtif',(58,62,68)),('furtif_c',(78,83,90)),('sable',(150,132,96))]
def nuancier():
    im=Image.new('RGBA',(256,64),(0,0,0,0))
    for i,(n,c) in enumerate(NUA):
        a=(np.ones((32,32,3))*np.array(c,float)+rm.normal(0,2.6,(32,32,1))+rm.normal(0,2.4,(8,8,1)).repeat(4,0).repeat(4,1)); 
        if n not in('tuyere','verre'): a[:, 0]*=.72; a[:,16]*=.82; a[0]*=1.12; a[31]*=.72
        if n=='tuyere': a[::3]*=1.7
        if n=='verre': a[4:9,6:26]+=60
        im.paste(Image.fromarray(a.clip(0,255).astype(np.uint8)),((i%8)*32,(i//8)*32)); NU[n]=((i%8)*32,(i//8)*32)
    return im
NIM=nuancier()
def uvm(m,k=1.,ox=0,oy=0): x,y=NU[m]; return {'uv':[ox+(x+1)*k,oy+(y+1)*k],'uv_size':[30*k,30*k]}
def pieces(P,axe='z',base=0.,ech=1.,k=1.,ox=0,oy=0,cy=2.):
    """parts : ('c',z0,z1,r,matière) tronçon octogonal ; ('b',[x,y,z],[sx,sy,sz],matière,angle autour de l'axe) ; le nez regarde -z, ou vers le haut si axe='y'"""
    out=[]; zM=max([p[2] if p[0]=='c' else p[1][2]+p[2][2] for p in P])
    def cube(x,y,z,sx,sy,sz,m,ang,cap=None):
        u=uvm(m,k,ox,oy); uc=uvm(cap or m,k,ox,oy); u4={f:u for f in F6}; 
        if axe=='z': c={'origin':[x*ech,y*ech+cy,z*ech],'size':[sx*ech,sy*ech,sz*ech],'uv':{**u4,'north':uc,'south':uc}}; R_=[0,0,ang]; pv=[0,cy,0]
        else: c={'origin':[x*ech,base+(zM-z-sz)*ech,y*ech],'size':[sx*ech,sz*ech,sy*ech],'uv':{**u4,'up':uc,'down':uc}}; R_=[0,ang,0]; pv=[0,base,0]
        if ang: c['rotation']=R_; c['pivot']=pv
        out.append(c)
    for p in P:
        if p[0]=='c':
            _,z0,z1,r,m=p[:5]; a=r*.8284
            for an in(0,45,90,135): cube(-a/2,-r,z0,a,2*r,z1-z0,m,an,p[5] if len(p)>5 else None)
        else:
            _,o,s_,m=p[:4]; cube(*o,*s_,m,p[4] if len(p)>4 else 0)
    return out
def ogive(z0,z1,r,m,n=6,bout=.12,exp=.62): return [('c',z0+(z1-z0)*i/n,z0+(z1-z0)*(i+1)/n,r*(bout+(1-bout)*((i+.8)/n)**exp),m) for i in range(n)]
def ailerons(n,z,h,l,e,r,m,dec=0): return [('b',[-e/2,r-.2,z],[e,h,l],m,dec+k*360/n) for k in range(n)]
# --- SCALP : fuselage à facettes, ailes hautes repliables, entrée d'air sous le ventre
SCALP=[('b',[-1.9,-1.5,-9],[3.8,3.,20],'gris_f'),('b',[-1.5,-1.9,-9],[3.,3.8,20],'gris_f'),('b',[-1.5,-1.3,-12],[3.,2.6,3],'gris_f'),('b',[-1.05,-1.,-14],[2.1,2.,2],'gris_f'),('b',[-.6,-.6,-15.2],[1.2,1.2,1.2],'verre'),('b',[-1.95,-1.55,-6],[3.9,3.1,.5],'jaune'),
 ('b',[-9.6,.9,-2.2],[19.2,.35,3.4],'gris'),('b',[-9.6,.95,1.2],[19.2,.2,.5],'gris_f'),('b',[-1.1,-2.7,1.5],[2.2,1.,6.5],'gris_f'),('b',[-.9,-2.6,1.3],[1.8,.8,.4],'noir'),('b',[-1.2,-1.2,11],[2.4,2.4,1.4],'gris_f'),('b',[-.9,-.9,12.4],[1.8,1.8,.5],'tuyere')]+[('b',[-.15,1.2,8.6],[.3,3.4,2.8],'gris',a) for a in(0,120,240)]
# --- Iskander : cône long, corps olive, quatre petites gouvernes
ISK=ogive(-18,-8,3.2,'olive',7,.1,.7)+[('c',-8,15,3.2,'olive'),('c',-7.6,-7,3.28,'olive_f'),('c',3,3.6,3.28,'olive_f'),('c',14,16.5,3.35,'olive_f'),('c',16.5,17.4,2.3,'tuyere')]+ailerons(4,12.4,2.4,3.6,.4,3.3,'olive_f',45)
# --- Avangard : un planeur plat en céramique, posé sur un gros propulseur
AVG=[('b',[-.7,-.45,-17],[1.4,.9,2],'ceram'),('b',[-1.4,-.65,-15],[2.8,1.3,3],'ceram'),('b',[-2.4,-.85,-12],[4.8,1.6,3],'ceram'),('b',[-3.5,-1.,-9],[7.,1.9,3],'ceram'),('b',[-4.6,-1.05,-6],[9.2,2.1,4],'ceram'),('b',[-4.6,-1.1,-2],[9.2,.25,.6],'noir'),('b',[-1.2,.9,-10],[2.4,.7,7],'ceram')]+[('b',[s*4.2-.15,.4,-5.2],[.3,2.6,3],'noir') for s in(-1,1)]+[('b',[-1.,-1.15,-8.6],[2.,.1,4.6],'noir')]
AVG_P=[('c',-2,-.6,2.6,'gris_f'),('c',-.6,17,3.3,'blanc'),('c',2,3,3.38,'noir'),('c',12,13,3.38,'noir'),('c',17,18,2.6,'tuyere')]+ailerons(4,14.4,2.,2.8,.4,3.3,'gris_f')
# --- Sarmat : le géant, coiffe claire, deux étages, quatre tuyères
SAR=ogive(-30,-19,4.,'blanc',7,.16,.6)+[('c',-19,-14,4.,'blanc'),('c',-14,-13.2,4.1,'noir'),('c',-13.2,3,4.,'olive'),('c',-8,-7,4.08,'blanc'),('c',2.2,3,4.1,'acier')]
SAR_P=[('c',3,27,4.,'olive'),('c',3,3.8,4.1,'noir'),('c',10,11,4.08,'blanc'),('c',18,19,4.08,'blanc'),('c',26,28,4.15,'olive_f')]+[('b',[x-1.,y-1.,28],[2.,2.,1.6],'tuyere') for x in(-1.7,1.7) for y in(-1.7,1.7)]
# --- bombe anti-bunker : pointe en acier, empennage en grille
MOP=ogive(-14,-8,2.6,'acier',6,.1,.75)+[('c',-8,8,2.6,'sable'),('c',-7.6,-7,2.68,'jaune'),('c',-1,0,2.7,'gris_f'),('c',8,12,2.2,'gris_f')]+[('b',[-1.5,2.2,9.4],[3.,2.6,.35],'acier',45+k*90) for k in range(4)]+[('b',[-.15,2.2,4],[.3,2.,4.5],'gris_f',k*90+45) for k in range(4)]
# --- intercepteur haute altitude : fin, blanc, gros propulseur
IHA=ogive(-13,-8.6,1.1,'noir',5,.14,.7)+[('c',-8.6,1,1.1,'blanc'),('c',-4,-3.4,1.18,'orange'),('c',1,1.6,1.4,'noir'),('c',1.6,12,1.6,'blanc'),('c',10.6,11.4,1.7,'orange'),('c',12,12.6,1.2,'tuyere')]+ailerons(4,9.2,1.8,2.6,.25,1.6,'gris_f')
NIM.save(RP+'textures/entity/arsenal/nuancier30.png')
VOLP={'droit':(0,1,0),'chute':(0,1,0),'etage':(0,4,0)}; VOLA=EA['animations']['animation.arsenal.entite.dague']
def missile_(nom,ech,groupes,vis=None,anim=None,props=None):
    geo_('vol_'+nom,[{'name':'racine','pivot':[0,2,0]}]+[{'name':n,'parent':'racine','pivot':[0,2,0],'cubes':pieces(P)} for n,P in groupes],256,64,(8,8)); entite_(nom,'vol_'+nom,anim or VOLA,props=VOLP if props is None else props,scale=str(ech),vis=vis,tex='nuancier30')
VET=[{'*':True},{'tete':"q.property('arsenal:etage')<2"},{'propulseur':"q.property('arsenal:etage')!=1"}]
missile_('scalp',2.4,[('corps',SCALP)]); missile_('iskander',2.5,[('corps',ISK)]); missile_('avangard',2.5,[('tete',AVG),('propulseur',AVG_P)],VET); missile_('sarmat',2.7,[('tete',SAR),('propulseur',SAR_P)],VET)
missile_('bombe_mop',3.2,[('corps',MOP)],props={},anim=EA['animations'].get('animation.arsenal.entite.missile_vol')); missile_('intercepteur_haut',2.2,[('corps',IHA)],props={},anim=EA['animations'].get('animation.arsenal.entite.missile_vol'))
# --- bombardier furtif : une aile volante en dents de scie
def aile():
    C=[]; add_=lambda x,y,z,sx,sy,sz,m,ry=0,pv=None: C.append({'origin':[x,y,z],'size':[sx,sy,sz],'uv':{f:uvm(m) for f in F6},**({'pivot':pv or [x+sx/2,y,z+sz/2],'rotation':[0,ry,0]} if ry else {})})
    add_(-2.1,1.2,-9.5,4.2,1.5,15,'furtif'); add_(-1.2,.9,-11.6,2.4,1.5,3,'furtif'); add_(-1.3,2.6,-7.6,2.6,.9,7,'furtif_c'); add_(-.9,3.1,-7.2,1.8,.45,2.4,'verre')
    for s in(-1,1):   # bord d'attaque en flèche : des tranches de plus en plus en arrière, puis le bord de fuite en W
        for i in range(16):
            x0=2.1+i*1.45; av=-7.2+i*.98; dent=[5.5,4.4,3.3,2.2,1.6,2.7,3.8,4.9,6.,7.1,8.2,9.3,10.2,10.4,10.6,10.8][i]; h=max(.35,1.25-i*.065); add_((x0 if s>0 else -x0-1.45),1.5,av,1.45,h,max(1.,dent-av),'furtif' if i%5 else 'furtif_c')
        add_(s*3.6-1.1,2.3,-5.2,2.2,.8,6.5,'furtif_c'); add_(s*3.6-.9,2.35,-5.5,1.8,.55,.5,'noir'); add_(s*3.6-.8,2.6,1.4,1.6,.25,2.4,'tuyere')
    return C
BO=lambda s:{'origin':[(-1.5 if s<0 else .1),1.05,-5.5],'size':[1.4,.18,7.5],'uv':{f:uvm('furtif_c') for f in F6}}
geo_('vol_furtif',[{'name':'racine','pivot':[0,2,0]},{'name':'corps','parent':'racine','pivot':[0,2,0],'cubes':aile()},{'name':'porte_d','parent':'racine','pivot':[1.5,1.1,0],'cubes':[BO(1)]},{'name':'porte_g','parent':'racine','pivot':[-1.5,1.1,0],'cubes':[BO(-1)]}],256,64,(26,8))
an_=json.loads(json.dumps(EA['animations']['animation.arsenal.entite.bombardier'])); an_['bones']={k:v for k,v in an_['bones'].items() if k in('racine','porte_d','porte_g')}
entite_('furtif','vol_furtif',an_,pre=lit(RP+'entity/bombardier.entity.json')['minecraft:client_entity']['description']['scripts']['pre_animation'],scale='6.4',props={'etat':(0,5,0)},tex='nuancier30')
# --- ces missiles debout dans les silos et sur les rampes
def debout30(geo,vis,mis,pv):
    for g_n in geo:
        M=Modele(g_n); lv=sorted(glob.glob(f'{RP}textures/entity/arsenal/{g_n}_*.png'))
        for f_ in lv: im=Image.open(f_).convert('RGBA'); k_=im.width/M.g['description']['texture_width']; im.paste(NIM.resize((int(256*k_),int(64*k_)),0),(0,int(900*k_))); im.save(f_)
        for n,(P,base,ech) in mis.items():
            cu=pieces(P,'y',base,ech,1.,0,900)
            for c in cu: c['origin'][2]+=pv[2]; c.get('pivot') and c.__setitem__('pivot',[pv[0],base,pv[2]])
            M.B.append({'name':n,'parent':'racine','pivot':[0,0,0],'cubes':cu})
        M.garde()
MS={'n14':(SCALP,3.6,1.),'n15':(ISK,3.4,1.),'n16':(AVG+AVG_P,3.4,1.),'n17':(SAR+SAR_P,2.4,.92)}
debout30(('vol_silo','vol_silo2'),None,MS,(0,0,0)); debout30(('vol_rampe','vol_rampe2'),None,{'n14':(SCALP,4.6,.92),'n15':(ISK,4.6,.92)},(0,0,5))
for ent_n,ns in(('silo',(14,15,16,17)),('rampe',(14,15))):
    f=f'{BP}entities/{ent_n}.json'; j=lit(f); j['minecraft:entity']['description']['properties']['arsenal:missile']['range']=[0,17]; ecrit(f,j); fa=0
    for g_ in glob.glob(RP+'render_controllers/*.json'):
        j=lit(g_); rc_=j['render_controllers'].get('controller.render.arsenal.'+ent_n)
        if rc_: rc_['part_visibility']+=[{f'n{k}':f"q.property('arsenal:missile')=={k}"} for k in ns]; ecrit(g_,j); fa=1
    assert fa,ent_n
# --- icônes et objets

def icone30(nom,P,yaw=-38,pitch=26):
    import rend30; rend30.icone(f'{RP}textures/items/arsenal/{nom}.png',pieces(P) if P and isinstance(P[0],tuple) else P,NIM,yaw,pitch)
IT=lit(RP+'textures/item_texture.json')
def objet30(nom,texte,pile): IT['texture_data']['arsenal_'+nom]={'textures':'textures/items/arsenal/'+nom}; ecrit(f'{BP}items/{nom}.json',{'format_version':'1.21.100','minecraft:item':{'description':{'identifier':'arsenal:'+nom,'menu_category':{'category':'equipment'}},'components':{'minecraft:icon':'arsenal_'+nom,'minecraft:max_stack_size':pile,'minecraft:display_name':{'value':'item.arsenal:'+nom}}}}); langue(f'item.arsenal:{nom}={texte}')
for nom,texte,P in(('m_scalp','Missile de croisière SCALP',SCALP),('m_iskander','Missile Iskander',ISK),('m_avangard','Planeur hypersonique Avangard',AVG+AVG_P),('m_sarmat','Missile intercontinental Sarmat',SAR+SAR_P),('b_mop','Bombe anti-bunker de 13 tonnes',MOP)): icone30(nom,P); objet30(nom,texte,4)
icone30('avion_furtif',aile(),-30,42); objet30('avion_furtif','Bombardier furtif',4); ecrit(RP+'textures/item_texture.json',IT)
f=BP+'item_catalog/crafting_item_catalog.json'; j=lit(f); g=next(g for c in j['minecraft:crafting_items_catalog']['categories'] for g in c['groups'] if any('m_noisetier' in str(i) for i in g['items'])); g['items']+=['arsenal:m_scalp','arsenal:m_iskander','arsenal:m_avangard','arsenal:m_sarmat','arsenal:b_mop','arsenal:avion_furtif']; ecrit(f,j)
ecrit(FE,EA)
