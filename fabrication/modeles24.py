# ================= v24 : organes des étages, borne, barrière, canon, satellite, marteau, antenne, ogive, équipier =================
MAT.update({'or':(196,154,82),'solaire':(24,42,96),'tungstene':(64,64,70),'lumi_br':(255,108,44),'lumi_or':(255,150,40),'drap':(92,104,78),'bois2':(142,104,64)}); METAL|={'or','tungstene'}
def barre(g,a,b,w,m):   # barre droite entre deux points
    a,b=np.array(a,float),np.array(b,float); d=b-a; L=np.linalg.norm(d); yaw=np.degrees(np.arctan2(d[0],d[2])); pit=-np.degrees(np.arcsin(d[1]/L)); g.p.append(dict(c=(a+b)/2,s=np.array([w,w,L]),m=m,rot=(R(0,yaw,0)@R(pit,0,0),0),bone=g.bone,hide=''))
def fix_rot(g):
    for p in g.p:
        if isinstance(p['rot'][0],np.ndarray): p['rot']=tuple(rot_xyz(p['rot'][0]))
# ---- organes : un par étage, tous dans le même modèle (os o0 à o10) ; voyants lampe_v (marche) et lampe_x (panne)
g=G('vol_organe',simple=True); g.dy=0; C_=[0,0,1,2,2,1,1,1,2,2,2]
def org(k): g.on(f'o{k}'); return g
def voy(k,*l):   # voyants : même place, une couleur par état
    for n_,m_ in(('v',('lumi_0','lumi_1','lumi_2')[C_[k]]),('x','lumi_3')):
        g.on(f'lampe_{n_}{k}')
        for x,y,z,w,h,d in l: g.b(x,y,z,w,h,d,m_)
    g.on(f'o{k}')
socle=lambda k,w,d: org(k).b(0,0,-d/2,w,1.2,d,'noir').b(0,1.2,-d/2+.6,w-1.2,.5,d-1.2,'bande')
socle(0,20,12).b(-5,1.7,-4,8,13,8,'olive').b(-5,14.7,-4.4,8.6,1.2,8.8,'noir').b(5,1.7,-3.5,9,5,7,'acier').cyl(1.2,9,0,2.6,8,'laiton','x').b(5,9.2,-2.5,8,3,5,'vert_f').b(-5,5,-4.4,5,6,.5,'ecran'); voy(0,(-7.4,12.6,-4.35,1.4,1,.4),(-5,12.6,-4.35,1.4,1,.4),(-2.6,12.6,-4.35,1.4,1,.4),(5,6.9,-3.9,7,.5,.5))
socle(1,20,13).cyl(-6,1.7,0,3.2,14,'acier','y').cyl(0,1.7,0,3.2,14,'acier','y').cyl(6,1.7,0,3.2,14,'acier','y').b(0,15.4,-3.4,18,2,6.8,'olive').b(0,3,-5.6,16,3,2,'noir')
for x_ in(-6,0,6): org(1).cyl(x_,17,0,1.4,5,'ivoire2','y'); tuyau(g,[(x_,4,-4),(x_,8,-5.4),(x_*.5,13,-4.4)],.45,'gaine')
voy(1,(-6,8,-3.5,1.6,4,.5),(0,8,-3.5,1.6,4,.5),(6,8,-3.5,1.6,4,.5))
socle(2,20,12).b(0,1.7,-4,17,16,8,'gris2').b(-4.4,4,-4.5,6.4,11,.6,'noir').b(4.4,4,-4.5,6.4,11,.6,'noir').cyl(0,17.7,0,1.2,5,'acier','y').b(0,21,-1.2,14,3.6,1,'ivoire2',(-18,0,0)); voy(2,*[(x_,5+y_*2,-4.75,4.6,.6,.4) for x_ in(-4.4,4.4) for y_ in range(5)])
socle(3,22,12).b(-9,1.7,-3,1.2,17,1.2,'acier').b(9,1.7,-3,1.2,17,1.2,'acier').b(-9,1.7,2.5,1.2,17,1.2,'acier').b(9,1.7,2.5,1.2,17,1.2,'acier')
for y_ in(5,11,17): org(3).b(0,y_,-3.4,19,.7,7.4,'noir'); org(3).b(-4.6,y_+.7,-2,3,1.6,4.4,'ivoire2').b(-4.6,y_+1.4,-1,10*.7,.3,1.4,'acier').b(4.6,y_+.7,-2,3,1.6,4.4,'ivoire2').b(4.6,y_+1.4,-1,7,.3,1.4,'acier')
voy(3,(-9,18.8,-3.1,1.4,1.4,1.4),(9,18.8,-3.1,1.4,1.4,1.4),(0,3,-5.4,14,.6,.5))
socle(4,16,14).b(0,1.7,-5,12,18,10,'noir').b(0,19.7,-5.4,12.8,1.4,10.8,'acier').b(0,2.6,-5.5,10,16,.6,'verre'); voy(4,*[(0,4+y_*2.2,-5.7,8.6-(y_%3)*1.6,.9,.4) for y_ in range(7)])
socle(5,22,14).b(-9,1.7,-1.5,2,20,3,'acier').b(9,1.7,-1.5,2,20,3,'acier').b(0,20.2,-1.6,20,2,3.2,'bande').b(0,17,-1.4,3,3.4,2.8,'acier').b(0,12,-.3,.5,5,.6,'noir').cyl(0,8,-5,2.2,10,'olive').cyl(0,8,-7.4,1.4,2.6,'rouge').b(0,1.7,-5,8,3.4,10,'vert_f'); voy(5,(-9,8,-1.9,1,8,.5),(9,8,-1.9,1,8,.5))
# génératrice : gros cylindre couché, bobines, conduits
socle(6,26,20).cyl(-9,11,0,8,18,'acier','x').cyl(-10,11,0,8.7,2,'noir','x').cyl(-1,11,0,8.5,2,'cuivre','x').cyl(8,11,0,8.7,2,'noir','x').cyl(10,11,0,4,3,'ivoire2','x').b(0,1.7,-7,20,4,14,'olive').b(-4.6,18.5,-3,6,4,6,'gris2').b(5,18.5,-3,4,6,6,'gris2'); voy(6,*[(-5.5+k_*3.4,4.4+j_*0,-8.4,2,13,.8) for k_ in(0,1) for j_ in(0,)],(4,4.4,-8.4,2,13,.8))
socle(7,24,12).b(0,1.7,-5,22,6,10,'noir').b(0,7.7,-5.6,23,1,11.4,'bois2').b(7,8.7,-1.4,2.8,3,2.8,'acier').b(-7,8.7,-4,5,2.4,3.6,'rouge').b(-1,8.7,-3.4,4,.8,3,'ivoire2')
barre(org(7),(7,11.6,0),(5,18,-1),1.5,'bande'); barre(g,(5,18,-1),(0,15.4,-2.4),1.2,'bande'); barre(g,(0,15.4,-2.4),(-.6,11.4,-2.4),.8,'acier'); voy(7,(5,17.4,-1.9,1.6,1.6,1.6),(0,5,-5.5,16,.6,.5))
socle(8,24,24).cyl(0,1.7,0,9,2.4,'ivoire2','y').cyl(0,20,0,9,2.4,'ivoire2','y'); voy(8,*[(0,5,-2.4,4.8,14.4,4.8)]); org(8)
for y_ in(6.4,11,15.6): anneau(org(8),y_,6.2,1.1,1.2,'acier',16)
for a_ in(45,135,225,315): t_=np.radians(a_); org(8).b(np.sin(t_)*8.6,3,-np.cos(t_)*8.6-.8,1.6,18,1.6,'noir')
socle(9,14,14).b(0,1.7,-5,10,22,10,'noir').b(0,23.7,-5.6,11.2,1.2,11.2,'acier'); voy(9,*[(0,3.4+y_*2.4,-5.3,8.4,1,10.6) for y_ in range(8)])
socle(10,30,12); org(10).b(0,22,-1,27,1.4,2,'cuivre')
for k_ in range(4): x_=-10.5+k_*7; org(10).cyl(x_,1.7,0,2.7,18,'gris2','y').cyl(x_,19.7,0,1.2,3,'cuivre','y')
for n_,m_ in(('v','lumi_2'),('x','lumi_3')):
    g.on(f'lampe_{n_}10')
    for k_ in range(4):
        for y_ in(5,9.6,14.2): g.cyl(-10.5+k_*7,y_,0,2.95,1.3,m_,'y')
fix_rot(g)
# ---- borne de téléportation
g=G('vol_borne',simple=True); g.dy=0; g.on('fixe').b(0,0,-9.4,18.8,1,18.8,'noir').b(0,1,-6,12,.35,12,'acier').pair(8.8,1,-8.8,1.4,18.4,1.4,'ivoire2').b(0,19.4,-9.2,19,1.6,2.2,'ivoire2').b(0,16.6,-9,13,2.6,.7,'noir').b(0,21,-8.8,8,.8,1.4,'acier')
for n_,m_ in(('v','lumi_2'),('x','lumi_3')): g.on(f'lampe_{n_}').b(0,1,-7.6,15.2,.3,1.4,m_).b(0,1,6.2,15.2,.3,1.4,m_).pair(6.9,1,-6.4,1.4,.3,12.8,m_).pair(8.8,3,-9.05,.7,14.6,.4,m_).b(0,17.4,-9.2,10,1,.4,m_)
g.on('lampe_a').b(0,1.5,-5,10,14.5,.2,'lumi_2').b(0,1.5,4.8,10,14.5,.2,'lumi_2').pair(5,1.5,-5,.2,14.5,10,'lumi_2')
# ---- barrière laser de trois blocs, dans l'axe x
g=G('vol_barriere',simple=True); g.dy=0; g.on('fixe').pair(11.2,0,-1.2,1.4,22.4,2.4,'gris2').pair(11.2,22.4,-1.5,2,1,3,'noir')
g.on('lampe_f'); [g.b(0,1.6+k_*3,-.16,21,.32,.32,'lumi_3') for k_ in range(7)]; [g.pair(10.4,1.3+k_*3,-.5,.4,.9,1,'lumi_3') for k_ in range(7)]
# ---- canon électromagnétique : deux rails, bobines qui s'allument une à une
g=G('vol_canon',simple=True); g.dy=0; g.on('fixe').cyl(0,0,0,9.4,1.6,'noir','y').cyl(0,1.6,0,8.4,1,'bande','y'); g.on('tour').cyl(0,2.6,0,7.6,1.8,'acier','y').pair(6,4.4,-4.4,1.8,13,8.8,'gris2').pair(6.9,6,-3,.6,8,6,'noir').pair(6,17.4,-3,1.8,2,6,'bande')
g.on('tube').b(0,11.6,2,8.4,8.4,11,'gris2').b(0,11,3,6,9.6,8,'noir').b(0,20,3,4.6,1.4,8,'olive').b(0,12.6,12.6,6,6.4,1.6,'cuivre').pair(2.7,13.2,-78,1.8,5.2,80,'ivoire2').b(0,12.2,-74,5.8,1.2,76,'noir').b(0,18.2,-52,4.6,1.1,54,'noir').b(0,12.4,-80.5,7.6,6.8,3.4,'acier').pair(3,19.4,-30,.9,.9,26,'cuivre')
for k_ in range(6): z_=-9-k_*12; g.on('tube').b(0,11.4,z_-4,8.8,8.8,4,'noir').pair(4.6,13.4,z_-3.4,.8,4.8,2.8,'cuivre'); g.on(f'lampe_c{k_}').b(0,11.1,z_-2.8,9.4,9.4,1.6,'lumi_2')
g.on('lampe_f').b(0,14.6,-80,2.6,2.6,82,'lumi_2'); g.par={'tube':'tour','lampe_f':'tube',**{f'lampe_c{k_}':'tube' for k_ in range(6)}}; g.piv.update({'tour':(0,0,0),'tube':(0,15.8,0),**{f'lampe_c{k_}':(0,15.8,0) for k_ in range(6)}})
# ---- satellite de frappe : corps doré, treillis, berceau du marteau, quatre grandes ailes solaires
g=G('vol_satellite',simple=True); g.dy=0; g.on('fixe').cyl(0,8,0,5.4,13,'or','y').cyl(0,7,0,6,1.4,'noir','y').cyl(0,20.6,0,6,1.4,'noir','y').cyl(0,13.6,0,5.7,1.1,'ivoire2','y').cyl(0,22,0,3.6,5,'gris2','y').cyl(0,27,0,4.4,1.2,'acier','y')
for a_ in range(0,360,60): t_=np.radians(a_); g.p.append(dict(c=np.array([np.sin(t_)*5.6,14.5,-np.cos(t_)*5.6]),s=np.array([2.6,9,.9]),m='gris2' if a_%120 else 'noir',rot=(0,-a_,0),bone='fixe',hide=''))
for a_ in(45,135,225,315):   # berceau : quatre longerons et des anneaux autour du marteau
    t_=np.radians(a_); X,Z_=np.sin(t_)*4.6,-np.cos(t_)*4.6; barre(g,(X,7,Z_),(X,-34,Z_),.8,'ivoire2')
    for y_ in range(4): t2=np.radians(a_+90); barre(g,(X,3-y_*10,Z_),(np.sin(t2)*4.6,-6-y_*10,-np.cos(t2)*4.6),.35,'acier')
for y_ in(-4,-14,-24,-34): anneau(g,y_,5.3,1.5,1.,'noir',16)
anneau(g,-35.4,5.5,1.2,1.4,'bande',16)
g.b(0,29,-.5,1,7,1,'acier').cyl(0,36,0,7.4,.5,'ivoire2','y').cyl(0,36.4,0,5.6,.9,'ivoire2','y').cyl(0,37.2,0,3.4,1,'ivoire2','y'); barre(g,(0,37,0),(0,44,0),.5,'noir'); g.b(0,43.4,-.8,1.6,1.6,1.6,'rouge').pair(3.4,24,-2.4,1.8,1.8,1.8,'noir')
for s_ in(-1,1): g.cyl(s_*4,28,0,1.1,2.4,'noir','y')
for a_ in(0,90,180,270): t_=np.radians(a_); X,Z_=np.sin(t_)*6.2,-np.cos(t_)*6.2; g.cyl(X,21,Z_,.9,2.6,'cuivre','y').cyl(X,5.4,Z_,.9,2.2,'cuivre','y')
for s_,b_ in((1,'aile_d'),(-1,'aile_g')):   # deux volets repliables par côté
    g.on(b_).b(s_*8.6,14,-.6,7,1.2,1.2,'acier')
    for j_ in range(2):
        b2=b_ if j_==0 else b_+'2'; x0=12+j_*17.5; g.on(b2)
        for z_ in(-1,1):
            g.b(s_*(x0+8),14.1,z_*6.4-5.6,16,.7,11.2,'solaire').b(s_*(x0+8),14.5,z_*6.4-5.9,16.6,.25,.5,'ivoire2').b(s_*(x0+8),14.5,z_*6.4+5.4,16.6,.25,.5,'ivoire2')
            for q_ in range(1,4): g.b(s_*(x0+q_*4),14.75,z_*6.4-5.6,.25,.12,11.2,'clair')
            for q_ in range(1,3): g.b(s_*(x0+8),14.75,z_*6.4-5.6+q_*3.7,16,.12,.25,'clair')
        g.b(s_*(x0+8),13.6,-.5,16.8,1,1,'acier')
    g.piv[b_]=(s_*5.4,14.6,0); g.piv[b_+'2']=(s_*28.6,14.4,0)
g.on('marteau').cyl(0,-33,0,2.5,38,'tungstene','y').cyl(0,-35.4,0,1.7,2.6,'acier','y').cyl(0,-37,0,.9,1.8,'noir','y').cyl(0,-8,0,2.7,1.2,'bande','y').cyl(0,1,0,2.7,1.2,'bande','y')
g.on('lampe_r').b(0,45,-.7,1.4,1.4,1.4,'lumi_3').b(0,-36.6,-6.6,1,1,1,'lumi_3').b(0,-36.6,5.6,1,1,1,'lumi_3'); g.on('lampe_b'); anneau(g,-29,5.6,.5,.3,'lumi_2',16); anneau(g,-9,5.6,.5,.3,'lumi_2',16); g.cyl(0,7.6,0,6.1,.35,'lumi_2','y')
g.on('lampe_t'); [g.b(np.sin(np.radians(a_))*6.2,23.6,-np.cos(np.radians(a_))*6.2-.7,1.4,3.4,1.4,'lumi_4') for a_ in(0,90,180,270)]
g.par={'aile_d2':'aile_d','aile_g2':'aile_g'}; fix_rot(g)
# ---- le marteau : barre de tungstène, dérives, quatre gaines de chaleur
g=G('vol_marteau',simple=True); g.dy=0; g.on('fixe').cyl(0,0,-34,3.2,66,'tungstene').cyl(0,0,-37,2.5,3.2,'acier').cyl(0,0,-39.6,1.6,2.8,'acier').cyl(0,0,-41.6,.8,2.2,'noir')
for z_ in(-22,-6,10,24): g.cyl(0,0,z_,3.45,1.6,'noir')
g.cyl(0,0,-15,3.4,1,'bande').cyl(0,0,18,3.4,1,'bande'); g.pair(5.2,-.35,21,4.6,.7,9,'acier').b(0,3,21,.7,4.6,9,'acier').b(0,-7.6,21,.7,4.6,9,'acier').pair(7.2,-.5,27,.9,1,4,'bande')
for k_,(r_,z_,l_,m_) in enumerate(((2.7,-40.4,6,'lumi_4'),(3.5,-37.6,9,'lumi_or'),(3.75,-31,20,'lumi_br'))): g.on(f'lampe_h{k_}').cyl(0,0,z_,r_,l_,m_).cyl(0,0,z_-1.6,r_*.7,1.8,m_)
# ---- antenne de guidage : trépied, parabole, balise
g=G('vol_guidage',simple=True); g.dy=0; g.on('fixe').cyl(0,0,0,4.4,1.6,'noir','y').b(0,1.6,-1.6,3.2,17,3.2,'acier').b(0,4,-4.4,8,8,5,'olive').b(0,5.6,-4.9,6,4.6,.6,'ecran').b(0,12.4,-3.8,8.4,.8,5.4,'noir')
for a_ in(60,180,300): t_=np.radians(a_); tuyau(g,[(np.sin(t_)*10,0,-np.cos(t_)*10),(np.sin(t_)*1.4,11,-np.cos(t_)*1.4)],.6,'acier'); g.b(np.sin(t_)*10,0,-np.cos(t_)*10-1.4,2.8,1,2.8,'bande')
g.on('tour').b(0,18.6,-1.2,2.4,3,2.4,'gris2')
for r_,z_ in((9,-3.4),(7.2,-2.8),(4.6,-2.4)): g.p.append(dict(c=np.array([0,24,z_+2]),s=np.array([2*r_,2*r_*.86,.6]),m='ivoire2',rot=(-34,0,0),bone='tour',hide='')); g.p.append(dict(c=np.array([0,24,z_+2]),s=np.array([2*r_*.7,2*r_,.6]),m='ivoire2',rot=(-34,0,0),bone='tour',hide=''))
g.piv['tour']=(0,19,0); g.on('lampe_f').b(0,30,-.35,.7,10,.7,'lumi_3'); g.piv['lampe_f']=(0,30,0); g.on('lampe_r').b(0,28.4,-1,2,2,2,'lumi_3'); g.piv['lampe_r']=(0,29.4,0)
# ---- ogive au centre : charge sur son berceau
g=G('vol_charge',simple=True); g.dy=0; g.on('fixe').b(0,0,-6,12,1.2,12,'noir').b(0,1.2,-5,10,.6,10,'bande').pair(4.4,1.8,-4,1.2,5,1.2,'acier').pair(4.4,1.8,2.8,1.2,5,1.2,'acier').cyl(0,6.4,-6,3.4,11,'vert_f').cyl(0,6.4,-8.6,2.5,2.8,'olive').cyl(0,6.4,-10.6,1.3,2.2,'noir').cyl(0,6.4,-1,3.6,1.2,'rouge').cyl(0,6.4,3,3.6,1.2,'jaune' if 'jaune' in MAT else 'bande').cyl(0,6.4,5,2.4,1.4,'acier').b(0,10,-2,3,1.4,4,'noir')
g.on('lampe_r').b(0,11.4,-1,1.6,1,1.6,'lumi_3')
# ---- équipier : tenue de l'équipe, jambes et bras articulés, casque et gilet
g=G('vol_equipier',simple=True); g.dy=0; g.on('torse').b(0,5.4,-1,3.7,5.5,2,'drap').b(0,6.2,-1.35,3.9,4.2,2.7,'kevlar').b(0,5.4,-1.1,3.9,.7,2.2,'noir').pair(1,6.4,-1.7,1.2,1.4,.5,'olive').b(0,6.6,1.3,2.8,3.6,1.1,'olive')
for s_,n_ in((1,'d'),(-1,'g')):
    g.on(f'jambe_{n_}').b(s_*.92,0,-.95,1.75,5.4,1.9,'drap').b(s_*.92,0,-1.25,1.85,1.3,2.4,'noir').b(s_*.92,2.6,-1.2,1.5,1.2,.5,'polymere'); g.piv[f'jambe_{n_}']=(s_*.92,5.4,0)
    g.on(f'bras_{n_}').b(s_*2.75,5.4,-1,1.7,5.4,1.9,'drap').b(s_*2.75,5,-.9,1.6,1.4,1.8,'gant'); g.piv[f'bras_{n_}']=(s_*2.75,10,0)
g.on('tete').b(0,10.9,-1.7,3.5,3.4,3.4,'peau').b(0,12.5,-1.95,3.9,2.4,3.9,'kevlar').b(0,12.3,-2.15,3.3,1.1,.4,'verre').pair(2,11.4,-.8,.5,1.6,1.6,'noir').b(0,10.8,-1.8,2.6,.9,.3,'noir'); g.piv['tete']=(0,10.9,0)
for c_ in range(5): g.on(f'lampe_e{c_}').b(-2.75,8.6,-1.12,1.8,1,2.1,f'lumi_{c_}').b(0,9.6,2.45,1.8,.8,.2,f'lumi_{c_}')
g.par={'lampe_e'+str(c_):'torse' for c_ in range(5)}
# ---- parachute porté par le joueur
g=G('vol_voile',simple=True); g.dy=0; g.on('fixe').b(0,0,-.3,.6,.3,.6,'noir'); parachute(g,30,15,'drap','gris2')
# ---- nouveaux objets en main
module_('module_tour','blinde2','rouge')
g=G('guidage',simple=True); g.b(0,-4,-2,6,5,5,'olive').b(0,1,-1.6,4,.8,4,'noir').b(0,1.8,-.4,.8,5,.8,'acier').b(0,6,-1.6,7,5,.6,'ivoire2',(-24,0,0)).b(0,8,-3.2,.4,.4,2,'rouge').b(0,-2.8,-2.4,4.4,2.6,.5,'ecran').pair(3,-4.4,-1.6,.8,6,4,'acier')
