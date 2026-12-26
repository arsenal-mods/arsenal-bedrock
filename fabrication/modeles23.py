# ================= v23 : table tactique, réacteur, relais, largage, sonde, mât caméra, opérateur, objets tenus =================
MAT.update({'lumi_0':(120,255,150),'lumi_1':(255,186,76),'lumi_2':(86,196,255),'lumi_3':(255,70,58),'lumi_4':(232,240,246),'toile':(206,98,52),'toile2':(222,214,196),'peau':(196,150,120),'tissu':(82,90,66),'ivoire2':(206,210,214)})
def anneau(g,y,r,h,ep,m,n=16,dz=0,**k):   # anneau de n segments
    w=2*r*np.tan(np.pi/n)+.05
    for i in range(n): a=360*i/n; t=np.radians(a); g.b(np.sin(t)*r,y,dz-np.cos(t)*r-ep/2,w,h,ep,m,(0,-a,0),**k) if 0 else g.p.append(dict(c=np.array([np.sin(t)*r,y+h/2,dz-np.cos(t)*r],float),s=np.array([w,h,ep],float),m=m,rot=(0,-a,0),bone=g.bone,hide=''))
    return g
# ---- table tactique ronde
g=G('vol_table',simple=True); g.dy=0; g.on('fixe').cyl(0,0,0,5.4,.8,'noir','y').cyl(0,.8,0,3.6,4,'ivoire2','y').cyl(0,4.4,0,6.4,.9,'acier','y').cyl(0,5.2,0,9.7,1.1,'ivoire2','y').cyl(0,6.25,0,8.9,.3,'noir','y')
for a_ in range(0,360,90):
    t_=np.radians(a_+45); g.p.append(dict(c=np.array([np.sin(t_)*9.3,6.6,-np.cos(t_)*9.3]),s=np.array([3.6,.35,2.2]),m='ecran',rot=(0,-(a_+45),0),bone='fixe',hide='')); g.p.append(dict(c=np.array([np.sin(t_)*4.4,2.6,-np.cos(t_)*4.4]),s=np.array([1.2,3.6,1.]),m='acier',rot=(0,-(a_+45),0),bone='fixe',hide=''))
g.on('lampe_h'); anneau(g,5.45,9.86,.45,.16,'lumi_2',24); anneau(g,6.56,7.9,.1,.22,'lumi_2',24)
# ---- réacteur : quatre colonnes, bobines, cœur suspendu et anneaux qui tournent
g=G('vol_reacteur',simple=True); g.dy=0; g.on('fixe').cyl(0,0,0,10.4,1.6,'noir','y').cyl(0,1.6,0,9.8,1.4,'ivoire2','y').cyl(0,3,0,7.4,2,'acier','y').cyl(0,5,0,5.2,1.6,'ivoire2','y').cyl(0,6.6,0,3.4,1,'cuivre','y')
g.cyl(0,37,0,5.2,1.6,'ivoire2','y').cyl(0,36,0,3.4,1,'cuivre','y').cyl(0,38.6,0,8.4,4,'ivoire2','y').cyl(0,42.6,0,9.6,1.6,'noir','y').cyl(0,44.2,0,4.6,14.4,'acier','y').cyl(0,48,0,5.1,1.2,'bande','y').cyl(0,54,0,5.1,1.2,'ivoire2','y')
anneau(g,1.65,9.95,.5,.3,'bande',16)
for a_ in(45,135,225,315):
    t_=np.radians(a_); X,Z_=np.sin(t_)*8.3,-np.cos(t_)*8.3
    for y_,h_,w_,m_ in((3,36,1.9,'ivoire2'),(8,3,2.7,'acier'),(31,3,2.7,'acier'),(20,2.4,2.5,'noir')): g.p.append(dict(c=np.array([X,y_+h_/2,Z_]),s=np.array([w_,h_,w_]),m=m_,rot=(0,-a_,0),bone='fixe',hide=''))
    tuyau(g,[(X*.9,4,Z_*.9),(X*1.12,14,Z_*1.12),(X*1.08,26,Z_*1.08),(X*.8,40,Z_*.8)],.38,'gaine')
for y_ in(11,30.4): anneau(g,y_,6.9,1.5,1.3,'cuivre',16)
for i_ in range(5):   # cœur : une couleur par thème, et le rouge d'alarme
    g.on(f'lampe_k{i_}'); m_=f'lumi_{i_}'
    for dy_,r_ in((-4.2,2),(-3.1,3.4),(-1.7,4.3),(0,4.6),(1.7,4.3),(3.1,3.4),(4.2,2)): g.cyl(0,21.4+dy_-.75,0,r_,1.5,m_,'y')
    g.on(f'lampe_j{i_}').cyl(0,7.6,0,.9,9.4,m_,'y').cyl(0,26,0,.9,10,m_,'y'); g.piv[f'lampe_k{i_}']=(0,21.4,0)
    g.on(f'lampe_b{i_}'); anneau(g,3.3,7.55,.6,.25,m_,16); anneau(g,40.2,8.55,.6,.25,m_,16)
g.par={}
for i_,(r_,ax_) in enumerate(((6.4,0),(7.6,1))):   # anneaux gyroscopiques
    b_=f'anneau_{i_}'; g.on(b_); n0=len(g.p); anneau(g,21.4-.5,r_,1.,.7,'noir' if i_ else 'acier',16)
    for p_ in g.p[n0::4]: g.p.append({**p_,'s':p_['s']*np.array([.5,.5,1.25]),'m':'cuivre'})
    g.piv[b_]=(0,21.4,0)
# ---- relais radio : zone à capturer
g=G('vol_relais',simple=True); g.dy=0; g.on('fixe').cyl(0,0,0,5.2,1,'noir','y').cyl(0,1,0,4,.8,'bande','y').b(0,1.8,-1.6,3.2,30,3.2,'acier').b(0,6,-2.2,4.4,6,4.4,'olive').b(0,7,-2.6,3,3,.4,'ecran').b(0,31.8,-2.2,4.4,1,4.4,'noir')
for a_ in(0,120,240): t_=np.radians(a_); tuyau(g,[(np.sin(t_)*7,0,-np.cos(t_)*7),(np.sin(t_)*1.4,22,-np.cos(t_)*1.4)],.4,'acier'); g.b(np.sin(t_)*7,0,-np.cos(t_)*7-.9,1.8,.8,1.8,'noir')
g.on('tour').cyl(0,32.8,0,1.2,1.6,'acier','y').b(0,34.4,-2.6,8.4,5,.7,'ivoire2',(-10,0,0)).b(0,36,-5.2,.4,.4,2.6,'noir').b(0,34.6,-1.9,2,3,2.4,'olive'); g.piv['tour']=(0,33,0)
g.on('sol'); anneau(g,.02,36.4,.12,.9,'noir',24)
for c_ in range(5):
    g.on(f'lampe_e{c_}').b(0,43,-2.1,4.2,4.2,4.2,f'lumi_{c_}',(45,0,45)); g.piv[f'lampe_e{c_}']=(0,45,0)
    n=24; w_=2*36.4*np.tan(np.pi/n)*.86
    for k_ in range(n): a_=360*k_/n; t_=np.radians(a_); g.on(f'lampe_s{k_}c{c_}'); g.p.append(dict(c=np.array([np.sin(t_)*36.4,.32,-np.cos(t_)*36.4]),s=np.array([w_,.3,.55]),m=f'lumi_{c_}',rot=(0,-a_,0),bone=g.bone,hide='d'))
# ---- caisse larguée et son parachute
def parachute(g,y,r,m1,m2,b='toile'):
    g.on(b)
    for i in range(8):
        a=45*i; t=np.radians(a)
        for rr,yy,w,l,inc in((r*.9,y,r*.74,r*.5,-58),(r*.5,y+r*.33,r*.5,r*.52,-24)): g.p.append(dict(c=np.array([np.sin(t)*rr,yy,-np.cos(t)*rr]),s=np.array([w,.16,l]),m=m1 if i%2 else m2,rot=(R(0,-a,0),inc),bone=b,hide=''))
        tuyau(g,[(np.sin(t)*r*1.02,y-r*.18,-np.cos(t)*r*1.02),(np.sin(t)*r*.16,y-r*1.25,-np.cos(t)*r*.16)],.07,'noir')
    g.cyl(0,y+r*.42,0,r*.27,.18,m2,'y'); g.piv[b]=(0,y-r*1.25,0)
    for p in g.p:
        if isinstance(p['rot'][0],np.ndarray): p['rot']=tuple(rot_xyz(p['rot'][0]@R(p['rot'][1],0,0)))
def rot_xyz(M): return [float(np.degrees(np.arctan2(M[2,1],M[2,2]))),float(np.degrees(np.arcsin(np.clip(-M[2,0],-1,1)))),float(np.degrees(np.arctan2(M[1,0],M[0,0])))]
g=G('vol_largage',simple=True); g.dy=0; g.on('fixe').b(0,0,-4.4,9,1,8.8,'noir').b(0,1,-4,8,6.6,8,'olive').b(0,7.6,-4.3,8.6,.9,8.6,'vert_f')
for s_ in(-1,1):
    for z_ in(-1,1): g.b(s_*3.9,.6,z_*3.9-.45,.9,8,.9,'acier')
    g.b(s_*2,.9,-4.2,.7,7.8,8.4,'bande')
g.b(0,2.6,-4.25,2.6,2.6,.3,'ivoire2').b(0,3.5,-4.4,1.8,.8,.2,'rouge').b(0,3,-4.4,.8,1.8,.2,'rouge')
g.on('lampe_v').b(0,8.5,-.6,1.2,1,1.2,'lumi_1'); parachute(g,27,13,'toile','toile2')
# ---- sonde caméra sous parachute
g=G('vol_sonde',simple=True); g.dy=0; g.on('fixe').cyl(0,2,0,1.7,4,'ivoire2','y').cyl(0,2.6,0,1.76,.5,'rouge','y').cyl(0,6,0,1.2,.8,'noir','y').cyl(0,1.2,0,1.5,.9,'acier','y').cyl(0,.5,0,1.05,.8,'noir','y').b(0,.2,-.5,1,.4,1,'verre')
for a_ in(0,120,240): t_=np.radians(a_); g.p.append(dict(c=np.array([np.sin(t_)*2.2,3.6,-np.cos(t_)*2.2]),s=np.array([.2,2,1.4]),m='acier',rot=(0,-a_,0),bone='fixe',hide=''))
g.on('lampe_v').b(0,6.8,-.3,.6,.5,.6,'lumi_3'); parachute(g,19,8,'gris2','ivoire2')
# ---- mât caméra télescopique
g=G('vol_cammat',simple=True); g.dy=0; g.on('bas').cyl(0,0,0,2.6,.9,'noir','y').cyl(0,.9,0,1.1,17,'vert_f','y').cyl(0,17,0,1.4,.9,'acier','y'); g.on('haut').cyl(0,2,0,.72,29,'acier','y').cyl(0,30.4,0,1.1,.8,'noir','y')
g.on('tete').b(0,31.2,-1.2,.9,1.6,2.4,'acier').b(0,32.4,-3.4,3,2.6,6.4,'ivoire2').b(0,35,-4.2,3.4,.35,7.6,'vert_f').cyl(0,33.7,-4,1.15,.9,'noir').cyl(0,33.7,-4.15,.8,.3,'verre').b(1.7,32.8,-2,.3,1.4,3.4,'event').b(-1.7,32.8,-2,.3,1.4,3.4,'event'); g.piv['tete']=(0,33.7,0); g.piv['haut']=(0,0,0)
g.on('lampe_r').b(1.05,34.2,-3.65,.45,.45,.3,'lumi_3'); g.par={'lampe_r':'tete','tete':'haut'}
# ---- opérateur : le corps du joueur pendant qu'il regarde une caméra
g=G('vol_operateur',simple=True); g.dy=0; g.on('fixe')
g.pair(.92,0,-.95,1.75,5.4,1.9,'tissu').pair(.92,0,-1.25,1.85,1.3,2.4,'noir').b(0,5.4,-1,3.7,5.5,2,'tissu').b(0,6.2,-1.35,3.9,4.2,2.7,'kevlar').b(0,5.4,-1.1,3.9,.7,2.2,'noir').pair(1,6.4,-1.7,1.2,1.4,.5,'olive').b(0,6.6,1.3,2.8,3.6,1.1,'olive')
g.pair(2.75,8.2,-1,1.7,2.8,1.9,'tissu').pair(2.5,7,-3.1,1.5,1.5,3.4,'tissu',(14,0,0)).pair(1.8,7.4,-4.2,1.2,1.2,1.4,'gant').b(0,7.2,-5,4.4,3,.4,'polymere',(-38,0,0)).b(0,7.4,-5.25,3.8,2.4,.3,'ecran',(-38,0,0))
g.on('tete').b(0,10.9,-1.7,3.5,3.4,3.4,'peau').b(0,12.5,-1.95,3.9,2.4,3.9,'kevlar').b(0,12.3,-2.15,3.3,1.1,.4,'noir').pair(2,11.4,-.8,.5,1.6,1.6,'noir').b(-1.2,11.2,-2.6,.25,.25,1.4,'noir').b(0,10.8,-1.8,2.6,.9,.3,'noir'); g.piv['tete']=(0,10.9,0)
from copy import deepcopy as _cpd
# ---- objets tenus
g=G('camera',simple=True); g.b(0,-2,-1,7,1.4,7,'ivoire2').cyl(0,-.6,2.4,2.9,1.2,'ivoire2','y').cyl(0,.6,2.4,2.5,1.,'noir','y').cyl(0,1.6,2.4,1.7,.8,'verre','y').b(2.7,-.6,-.4,.6,.5,.6,'rouge')
g=G('fusee_camera',simple=True); g.cyl(0,0,-8,1.7,12,'ivoire2').cyl(0,0,-9,1.3,1.2,'verre').cyl(0,0,-10,.8,1.1,'noir').cyl(0,0,-3,1.76,.8,'rouge').cyl(0,0,4,1.5,.8,'noir').cyl(0,0,4.8,1.1,.8,'acier'); ail4(g,1.6,3,1.8,.3,'acier',1.7)
g=G('outil',simple=True); g.b(0,-3.4,-.6,1.5,6,1.6,'caoutchouc',(-12,0,0)).b(0,1.8,-4.4,2.3,2.8,7.2,'bande').b(0,2.2,-5,2.5,2,1,'noir').cyl(0,3,-8.4,.7,3.8,'acier').cyl(0,3,-9.6,.4,1.4,'cuivre').b(0,4.6,-2.4,1.4,.8,3.4,'noir').b(1.25,2.6,-2.4,.3,1.2,2,'ecran').b(0,.2,-2.3,.4,1.3,.4,'rouge')
g=G('emetteur',simple=True); g.b(0,-4,-1.2,4.4,8.4,2.4,'olive').b(0,-4.2,-1.4,4.8,1,2.8,'noir').b(0,1.2,-1.5,3.4,2.4,.4,'ecran').b(0,-2.8,-1.55,3.2,3.2,.4,'noir').b(-1.4,4.4,0,.5,7.6,.5,'noir').b(1.3,4.4,-.4,1,.8,1,'rouge').b(2.4,-1,-.8,.5,2.6,1.6,'bande')
for x_ in(-1,0,1):
    for y_ in range(3): g.b(x_,-2.5+y_*.95,-1.7,.6,.6,.2,'clair')
g=W['vol_fpvcam']=_cpd(W['vol_fpv']); g.nom='vol_fpvcam'; g.p=[p for p in g.p if not(p['bone']=='corps' and abs(p['c'][1]+1.5)<.2)]
g.on('corps').b(0,-1.6,-3.4,2.6,.5,2.6,'noir').cyl(0,-2.6,-4,1.35,2.4,'ivoire2').cyl(0,-2.6,-4.3,1.,.4,'verre').b(0,3.5,-.2,2.2,.5,3.4,'lumi_2' if 0 else 'ivoire2')
en_main('drone_camera','vol_fpvcam',12,(0,1.6,-3))
