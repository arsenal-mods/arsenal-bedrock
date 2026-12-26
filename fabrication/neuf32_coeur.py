# ================================================================ v32 : LE CŒUR DU RÉACTEUR, refait de zéro
# Repère : 16 unités = 1 bloc, le sol est à y = 0, le milieu du plasma à y = 48. L'avant est en +z du fichier.
COUL32=[(64,214,255),(120,255,196),(255,186,72),(255,64,44),(255,250,236),(255,138,40),(255,206,120)]  # quatre peintures, puis blanc, orange, ambre
rc_=np.random.default_rng(32)
P=Pl(256,256)
def grain(k,c,w=32,h=32,rayures=0,clair=22):
    x,y,_,_=P.case(k,w,h); a=np.ones((h,w,3))*np.array(c,float)+rc_.normal(0,3.2,(h,w,1))+np.linspace(7,-9,h)[:,None,None]
    a[0]+=clair; a[-1]-=clair; a[:,0]+=clair*.6; a[:,-1]-=clair*.6
    if rayures:
        for q in range(rayures,h,rayures): a[q]-=16; a[(q+1)%h]+=9
    P.im.paste(Image.fromarray(a.clip(0,255).astype(np.uint8)).convert('RGBA'),(x,y)); return x,y
grain('acier',(150,156,162),48,48,12); grain('sombre',(52,56,62),48,48,16); grain('noir',(26,28,32),32,32); grain('cuivre',(176,104,58),32,32,3,30); grain('inox',(196,202,208),32,32,8,30)
x,y=grain('danger',(218,168,44),48,12)
for a in range(48):
    for b in range(12):
        if ((a+b)//6)%2: P.im.putpixel((x+a,y+b),(28,29,32,255))
x,y,w,h=P.case('tube',32,32)   # tuyau de verre plein d'eau
for a in range(w):
    for b in range(h): t=.5+.5*math.sin((a+b)*2*math.pi/16)*math.sin(b*2*math.pi/32+1); P.im.putpixel((x+a,y+b),(int(28+60*t),int(110+80*t),int(178+60*t),255))
P.sauve('coeur32')
# les parties lumineuses ont leur propre petite image, une par couleur : même modèle, mêmes coordonnées
def lumiere32(i,c):
    im=Image.new('RGBA',(256,256),(0,0,0,0)); d=ImageDraw.Draw(im); c=np.array(c,float); g=np.random.default_rng(7)
    d.rectangle([0,0,31,31],fill=(*[int(v) for v in c],GA)); d.rectangle([32,0,63,31],fill=(*[int(v) for v in np.minimum(255,c*.45+150)],GA))
    # deux peaux de plasma : la première pleine et marbrée, la seconde trouée
    yy,xx=np.mgrid[0:64,0:64]; n=sum(np.sin((xx*a+yy*b)*2*np.pi/64+f)*k for a,b,f,k in((1,2,0,1),(2,-1,1.3,1),(3,1,2.2,.8),(-1,4,4,.7),(5,-3,.6,.6),(-6,2,3,.4))); n=(n-n.min())/(n.max()-n.min())
    a=np.zeros((64,64,4),np.uint8); v=np.clip((n-.35)*2.2,0,1)[...,None]; a[...,:3]=(c*(.42+.58*v)+(255-c)*v**3*.85).clip(0,255); a[...,3]=GA; im.paste(Image.fromarray(a,'RGBA'),(64,0))
    f=np.abs(np.sin(n*9)); a=np.zeros((64,64,4),np.uint8); a[...,:3]=np.minimum(255,c*.55+120); a[...,3]=np.where(f<.3,GA,0); im.paste(Image.fromarray(a,'RGBA'),(128,0))
    # voile : ici l'opacité compte
    r=np.hypot(xx-31.5,yy-31.5)/32; a=np.zeros((64,64,4),np.uint8); a[...,:3]=np.minimum(255,c*.8+40); a[...,3]=(np.clip(1-r,0,1)**1.5*150).astype(np.uint8); im.paste(Image.fromarray(a,'RGBA'),(192,0))
    a=np.zeros((64,64,4),np.uint8); a[...,:3]=np.minimum(255,c*.7+70); a[...,3]=(np.clip(1-np.abs(xx-31.5)/32,0,1)**2.2*120).astype(np.uint8); im.paste(Image.fromarray(a,'RGBA'),(192,64)); im.save(f'{RP}textures/entity/arsenal/coeur32_{i}.png')
for i,c in enumerate(COUL32): lumiere32(i,c)
LU={'vif':(0,0,32,32),'blanc':(32,0,32,32),'peau':(64,0,64,64),'fils':(128,0,64,64),'voile':(192,0,64,64),'rai':(192,64,64,64)}
def lum_(k,o,sz,**plus): a,b,c,e=LU[k]; return {'origin':[round(v,3) for v in o],'size':[round(v,3) for v in sz],'uv':{f:{'uv':[a+.5,b+.5],'uv_size':[c-1,e-1]} for f in F6},**plus}
TG=math.tan(math.pi/8)
def octo(k,y,h,r,mk=None): mk=mk or P.pave; return [{**mk(k,[-r*TG,y,-r],[2*r*TG,h,2*r]),'pivot':[0,y,0],'rotation':[0,a,0]} for a in(0,45,90,135)]
def couronne(k,y,h,r,e,n=8,mk=None,larg=None): # anneau creux de n segments
    mk=mk or P.pave; w=larg or 2*r*math.tan(math.pi/n); return [{**mk(k,[-w/2,y,r-e],[w,h,e]),'pivot':[0,y,0],'rotation':[0,a*360/n,0]} for a in range(n)]
def boule(k,r,cy=48.,n=3): # boule à facettes : tranches octogonales empilées
    out=[]; T=[math.radians(t) for t in ((18,42,66) if n==3 else (28,62))]; X,Y,W_,H_=LU[k]; u_=np.random.default_rng(int(r*10))
    def lum_(k_,o,sz): # chaque face montre un morceau différent de la peau, assez grand pour que les veines se lisent
        f_={}
        for f in F6: w=24 if W_==64 else 30; f_[f]={'uv':[X+.5+int(u_.integers(0,W_-w)),Y+.5+int(u_.integers(0,H_-w))],'uv_size':[w-1,w-1]}
        return {'origin':[round(v,3) for v in o],'size':[round(v,3) for v in sz],'uv':f_}
    for t in T: a,b=r*math.cos(t),r*math.sin(t); out+=[{**lum_(k,[-a*TG,cy-b,-a],[2*a*TG,2*b,2*a]),'pivot':[0,cy,0],'rotation':[0,q,0]} for q in(0,45,90,135)]
    return out
def tige(k,p,q,w,d,mk=None): # barre entre deux points (rayon, hauteur), dans le plan de face
    mk=mk or P.pave; (r1,y1),(r2,y2)=p,q; L=math.hypot(r2-r1,y2-y1); m=[0,(y1+y2)/2,(r1+r2)/2]; return {**mk(k,[-w/2,m[1]-L/2,m[2]-d/2],[w,L,d]),'pivot':m,'rotation':[round(-math.degrees(math.asin((r2-r1)/L)),3),0,0]}
B=[os0('racine',None)]
# --- socle : trois marches, gouttière lumineuse, plots
so=octo('sombre',0,3.5,40)+octo('acier',3.5,2.5,35)+octo('noir',6,2,27)+octo('acier',8,5,15)+octo('sombre',13,6,10.5)+octo('inox',19,3,7.5)+couronne('danger',.6,2.2,40.3,.6,8)
so+=[{**P.pave('acier',[-4,3.5,28],[8,9,8]),'pivot':[0,0,0],'rotation':[0,a+22.5,0]} for a in range(0,360,45)]
# --- couronne du haut : l'injecteur descend du plafond
ha=octo('sombre',118,10,30)+octo('acier',110,8,24)+octo('noir',104,6,19)+octo('acier',92,12,13)+octo('cuivre',88,4,10)+octo('inox',82,6,7)+couronne('danger',119,2.2,30.3,.6,8)+[{**P.pave('sombre',[-3.5,106,20],[7,16,10]),'pivot':[0,0,0],'rotation':[0,a+22.5,0]} for a in range(0,360,45)]
B+=[os0('socle','racine',cubes=so),os0('haut','racine',(0,128,0),ha),os0('haut_grand','racine',cubes=octo('acier',128,16,22)+octo('noir',134,3,24))]
# --- huit côtes cintrées qui tiennent le champ : acier, bobines de cuivre, nervure lumineuse
CO=[(31,8),(37,22),(39.5,40),(39,58),(34,76),(26,92),(18,106)]
for k in range(8):
    a=k*45; cu=[]; lu=[]
    for i in range(6):
        cu.append(tige('acier' if i%2 else 'inox',CO[i],CO[i+1],5.2,4.6)); d=1.9; p,q=CO[i],CO[i+1]; lu.append(tige('vif',(p[0]-2.6,p[1]+1),(q[0]-2.6,q[1]-1),1.3,.8,lum_))
        if 0<i<5: cu.append(tige('cuivre',(p[0]*.5+q[0]*.5,p[1]*.72+q[1]*.28),(p[0]*.5+q[0]*.5+(q[0]-p[0])*.36,p[1]*.36+q[1]*.64),7.6,7.4))
    cu+=[P.pave('sombre',[-4.6,5,27],[9.2,7,9]),P.pave('noir',[-3.6,102,13],[7.2,8,9])]
    B+=[os0(f'or_{k}','racine',(0,0,0),rot=[0,a,0]),os0(f'cote_{k}',f'or_{k}',(0,8,31),cu),os0(f'l_cote_{k}',f'cote_{k}',(0,8,31),lu)]
# --- anneaux magnétiques
def anneau32(nom,r,n,e,h,k1,k2,noeuds):
    w=2*r*math.tan(math.pi/n)*1.02; m=[]; l=[]
    for i in range(n):
        a=i*360/n; m.append({**P.pave(k1 if i%2 else k2,[-w/2,48-h/2,r-e],[w,h,e]),'pivot':[0,48,0],'rotation':[0,a,0]})
        if i%(n//noeuds)==0: m.append({**P.pave('sombre',[-w*.42,48-h*.95,r-e*1.35],[w*.84,h*1.9,e*1.7]),'pivot':[0,48,0],'rotation':[0,a,0]}); l.append({**lum_('blanc',[-w*.2,48-h*1.02,r-e*1.45],[w*.4,h*2.04,e*1.9]),'pivot':[0,48,0],'rotation':[0,a,0]})
        else: l.append({**lum_('vif',[-w*.4,48-h*.16,r-e-.25],[w*.8,h*.32,e+.5]),'pivot':[0,48,0],'rotation':[0,a,0]})
    B.append(os0(nom,'racine',(0,48,0),m)); B.append(os0('l_'+nom,nom,(0,48,0),l))
anneau32('ann_0',33.5,20,2.4,3.6,'acier','inox',4); anneau32('ann_1',29.,16,2.,3.,'cuivre','acier',4); anneau32('ann_2',25,16,1.6,2.4,'inox','cuivre',8)
# --- lumières : plasma, faisceau, gouttières, voyants, arcs
B+=[os0('l_noyau','racine',(0,48,0),boule('blanc',9.,n=2)),os0('l_peau','racine',(0,48,0),boule('peau',15.)),os0('l_fils','racine',(0,48,0),boule('fils',17.8)),os0('l_fils2','racine',(0,48,0),boule('fils',21.))]
B+=[os0('l_jet','racine',(0,48,0),[{**lum_('blanc',[-1.2,20,-1.2],[2.4,64,2.4]),'pivot':[0,48,0],'rotation':[0,a,0]} for a in(0,45)])]
B+=[os0('l_sol','racine',cubes=couronne('vif',5.6,.9,31.5,1.6,16,lum_)+couronne('vif',2.2,.7,40.4,.5,8,lum_)+couronne('blanc',21.6,.8,8.2,.6,8,lum_)+couronne('vif',112,1.4,24.4,.5,8,lum_)+couronne('blanc',84,1,7.6,.5,8,lum_))]
B+=[os0('l_plots','racine',cubes=[{**lum_('blanc',[-2.4,12.6,29.6],[4.8,.5,4.8]),'pivot':[0,0,0],'rotation':[0,a+22.5,0]} for a in range(0,360,45)])]
for k in range(6): # arcs électriques, du plasma vers les côtes : brisés, tirés au hasard
    q=np.random.default_rng(50+k); pts=[(10,0)]+[(10+(27*i/5),q.uniform(-7,7)) for i in range(1,5)]+[(37,q.uniform(-9,9))]; B.append(os0(f'l_arc{k}','racine',(0,48,0),[tige('blanc',(p[0],48+p[1]),(r[0],48+r[1]),.9,.9,lum_) for p,r in zip(pts,pts[1:])]))
B+=[os0('l_holo','racine',(0,48,0),[{**lum_('vif',[-3,47.6,46],[6,.8,.4]),'pivot':[0,48,0],'rotation':[0,a,0]} for a in [*range(0,100,9),*range(180,280,9)]]),os0('l_holo2','racine',(0,48,0),[{**lum_('blanc',[-1.2,46.9,49],[2.4,2.2,.4]),'pivot':[0,48,0],'rotation':[0,a,0]} for a in range(0,360,24)])]
halo32=lambda r:[{**lum_('voile',[-r,48-r,0],[2*r,2*r,0]),'pivot':[0,48,0],'rotation':v} for v in([0,0,0],[0,45,0],[0,90,0],[0,135,0],[90,0,0],[45,0,0],[-45,0,0])]   # lueur : des plans dégradés qui se croisent, sans bord visible
B+=[os0('v_voile','racine',(0,48,0),halo32(30)),os0('v_voile2','racine',(0,48,0),halo32(46)),os0('v_rai','racine',(0,48,0),[{**lum_('rai',[-6,14,0],[12,74,0]),'pivot':[0,48,0],'rotation':[0,a,0]} for a in(0,60,120)])]
B.append(os0('l_braise','racine',cubes=[lum_('vif' if i%3 else 'blanc',[x-1,y0,z-1],[2+s,1.2+s,2+s]) for i,(x,y0,z,s) in enumerate(zip(rc_.uniform(-24,24,34),rc_.uniform(3.4,9,34),rc_.uniform(-24,24,34),rc_.uniform(0,3,34)))]))
# --- grande base : tuyaux de verre vers les six cuves, dans l'axe des z du plan
def tuyau(y,z0,z1,x=0,r=3.4): return [P.pave('tube',[x-r,y-r,min(z0,z1)],[2*r,2*r,abs(z1-z0)])]+[P.pave('acier',[x-r-1,y-r-1,min(z0,z1)+abs(z1-z0)*t-1.2],[2*r+2,2*r+2,2.4]) for t in(.04,.5,.96)]
tu=[]
for s in(-1,1):
    tu+=tuyau(133,s*22,s*128); tu+=[P.pave('tube',[-80,129.6,s*128-3.4],[160,6.8,6.8])]+[P.pave('acier',[x_-4.4,128.2,s*128-4.4],[8.8,9.4,8.8]) for x_ in(-80,0,80)]+[P.pave('acier',[x_-1.2,128.6,s*128-4.4],[2.4,8.8,8.8]) for x_ in(-40,40)]
B.append(os0('tuyaux','racine',(0,0,0),tu))
geo_('coeur32',B,256,256,(26,20)); print('cœur : ',sum(len(b.get('cubes',[])) for b in B),'cubes,',len(B),'os')
# ================================================================ MOUVEMENT
j=lit(RP+'entity/reacteur.entity.json'); d=j['minecraft:client_entity']['description']; pre=d['scripts']['pre_animation']; qf="q.property('arsenal:fus')"
pre+=[f"v.fu={qf};","v.f=(v.f??0.0)+(math.min(1.0,v.fu*0.01)-(v.f??0.0))*math.min(1.0,v.dd*2.4);","v.ru=v.fu>100?1.0:0.0;","v.fo=(v.fu>0&&v.fu<101)?1.0:0.0;",
 # fusion : le plasma enfle, blanchit et saute de couleur ; dernier centième, il s'effondre sur lui-même
 "v.co=v.ru>0.5?5.0:(v.fo>0.5?(v.f>0.86?4.0:(math.sin(q.life_time*(900.0+v.f*2400.0))>0.3-v.f*0.7?(v.f>0.45?6.0:5.0):3.0)):v.co);",
 "v.vie=v.fo>0.5?(v.fu>99?math.max(0.05,(v.vie??1.0)-v.dd*2.6):0.9+v.f*0.85+math.sin(q.life_time*2300.0)*0.05*(1.0+v.f*2.0)):v.vie;","v.jet=v.fo>0.5?0.8+v.f*1.6:v.jet;",
 "v.af=math.mod((v.af??0.0)+v.dd*v.fo*(300.0+v.f*1500.0),72000.0);","v.gi=v.fo>0.5?0.0:v.gi;","v.aa=v.an+v.af;","v.nu=v.vie>0.03?1.0:0.0;","v.tr=v.fo*v.f*v.f;"]
a={'racine':{'position':["((v.et>1.5&&v.et<2.5)?math.sin(q.life_time*3300.0)*0.25:0.0)+math.sin(q.life_time*3700.0)*v.tr*1.1",0.0,"math.sin(q.life_time*3100.0)*v.tr*1.1"]},
 'l_noyau':{'scale':"(0.9+v.bat*0.16+v.fl*0.3)*v.vie*v.nu"},
 'l_peau':{'scale':"(0.94+v.bat*0.12+v.fl*0.2)*v.vie*v.nu",'rotation':["math.sin(q.life_time*21.0)*24.0","q.life_time*(40.0+v.et*50.0)+v.af",0.0]},
 'l_fils':{'scale':"(0.96+v.bat*0.16+v.fl*0.3)*v.vie*v.nu",'rotation':["q.life_time*-37.0","q.life_time*-62.0-v.af","math.sin(q.life_time*33.0)*40.0"]},
 'l_fils2':{'scale':"(0.92+math.sin(q.life_time*110.0)*0.07+v.fl*0.4)*v.vie*v.nu",'rotation':["math.cos(q.life_time*27.0)*60.0","q.life_time*48.0","q.life_time*29.0+v.af"]},
 'v_voile':{'scale':"(0.95+v.bat*0.2+v.fl*0.4)*v.vie*v.nu",'rotation':[0.0,"q.life_time*22.0",0.0]},'v_voile2':{'scale':"(0.9+v.bat*0.3+v.f*0.5)*v.vie*v.nu",'rotation':["q.life_time*9.0","q.life_time*-15.0",0.0]},'v_rai':{'scale':["(0.8+v.bat*0.5+v.f)*math.min(1.0,v.jet)","1.0","(0.8+v.bat*0.5+v.f)*math.min(1.0,v.jet)"],'rotation':[0.0,"q.life_time*31.0",0.0]},
 'l_jet':{'scale':["(0.55+v.bat*0.5+math.sin(q.life_time*1900.0)*0.12)*v.jet",1.0,"(0.55+v.bat*0.5+math.sin(q.life_time*1900.0)*0.12)*v.jet"],'rotation':[0.0,"q.life_time*90.0",0.0]},
 'ann_0':{'rotation':["math.sin(v.aa*0.31)*28.0*(1.0-v.gi)+v.gi*8.0","v.aa*0.62",0.0]},'ann_1':{'rotation':["(62.0+math.sin(v.aa*0.4)*22.0)*(1.0-v.gi)","v.aa*-0.8",0.0]},'ann_2':{'rotation':["v.aa*0.9*(1.0-v.gi)","v.aa*0.5","64.0*(1.0-v.gi)+v.gi*5.0"]},
 'l_sol':{'scale':1.0},'l_holo':{'rotation':[0.0,"q.life_time*(26.0+v.et*30.0)+v.af*0.3",0.0],'position':[0.0,"math.sin(q.life_time*46.0)*6.0",0.0]},'l_holo2':{'rotation':[0.0,"q.life_time*-17.0-v.af*0.2",0.0],'position':[0.0,"math.cos(q.life_time*39.0)*9.0",0.0]},
 'tuyaux':{'rotation':[0.0,"q.property('arsenal:face')*90.0+180.0",0.0]},'l_braise':{'scale':["1.0+math.sin(q.life_time*170.0)*0.05",1.0,1.0]}}
rr=np.random.default_rng(3)
for k in range(8): # la côte tremble pendant la fusion, s'ouvre au bout, et reste tordue une fois le cœur sauté
    a[f'cote_{k}']={'rotation':[f"v.ru>0.5?{round(-float(rr.uniform(9,58)),1)}:(-v.f*v.f*7.0+math.sin(q.life_time*{2100+k*170}.0)*v.tr*1.4)",f"v.ru*{round(float(rr.uniform(-16,16)),1)}",f"v.ru*{round(float(rr.uniform(-22,22)),1)}"]}
a['haut']={'position':[0.0,"v.ru*-9.0",0.0],'rotation':["v.ru*8.0",0.0,"v.ru*-6.0"]}
for k in range(6): a[f'l_arc{k}']={'rotation':[f"math.sin(math.floor(q.life_time*14.0+{k*3})*{k*37+91}.0)*50.0",f"math.floor(q.life_time*{9+k})*{97+k*31}.0",0.0],'scale':"1.0"}
cl={'l_arc*':"v.nu>0.5&&v.ru<0.5&&math.random(0.0,1.0)<(0.05+(v.et<2.5?v.et*0.09:0.0)+v.fl*0.6+v.f*0.6)",'l_braise':"v.ru>0.5",'l_cote_*':"v.ru<0.5&&(v.nu>0.5||math.mod(q.life_time,2.0)<0.12)",'l_sol':"v.ru<0.5&&(v.nu>0.5||math.mod(q.life_time,1.6)<0.9)",'l_plots':"v.ru<0.5&&math.mod(q.life_time+(v.nu>0.5?0.0:0.4),(v.nu>0.5&&v.f<0.1)?4.0:0.7)<(v.nu>0.5&&v.f<0.1?3.6:0.35)",'l_ann_*':"v.nu>0.5&&v.ru<0.5",'l_noyau':"v.nu>0.5&&v.ru<0.5",'l_peau':"v.nu>0.5&&v.ru<0.5",'l_fils*':"v.nu>0.5&&v.ru<0.5",'l_jet':"v.nu>0.5&&v.ru<0.5&&v.jet>0.02",'l_holo*':"v.ru<0.5&&v.nu>0.5"}
G="q.property('arsenal:grand')>0"
j['minecraft:client_entity']['description'].update({'geometry':{'default':'geometry.arsenal.coeur32'},'materials':{'default':'entity_alphatest','eclat':'entity_emissive_alpha','voile':'entity_alphablend'},'textures':{'default':'textures/entity/arsenal/coeur32',**{f'c{i}':f'textures/entity/arsenal/coeur32_{i}' for i in range(7)}},'render_controllers':['controller.render.arsenal.reacteur',{'controller.render.arsenal.reacteur_lum':'v.nu>0.5||v.et>2.5'},{'controller.render.arsenal.reacteur_voile':'v.nu>0.5&&v.ru<0.5'}]}); d['scripts']['scale']='1'; d['scripts']['initialize']=[]; d['scripts'].pop('initialize')
ecrit(RP+'entity/reacteur.entity.json',j)
arr={'textures':{'Array.c':[f'Texture.c{i}' for i in range(7)]}}; TXC=['Array.c[v.co]']
ecrit(RP+'render_controllers/arsenal_reacteur.json',{'format_version':'1.8.0','render_controllers':{
 'controller.render.arsenal.reacteur':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':[{'*':True},{'l_*':False},{'v_*':False},{'haut_grand':G},{'tuyaux':G},{'ann_*':'v.ru<0.5'}]},
 'controller.render.arsenal.reacteur_lum':{'arrays':arr,'geometry':'Geometry.default','materials':[{'*':'Material.eclat'}],'textures':TXC,'part_visibility':[{'*':False},{'l_*':True},*[{k:v} for k,v in cl.items()]]},
 'controller.render.arsenal.reacteur_voile':{'arrays':arr,'geometry':'Geometry.default','materials':[{'*':'Material.voile'}],'textures':TXC,'part_visibility':[{'*':False},{'v_*':True}]}}})
f=glob.glob(RP+'render_controllers/*.json')
for g_ in f: # l'ancien contrôleur ne doit exister qu'une fois
    q=lit(g_)
    if not g_.endswith('arsenal_reacteur.json') and 'controller.render.arsenal.reacteur' in q['render_controllers']: del q['render_controllers']['controller.render.arsenal.reacteur']; ecrit(g_,q)
an_=next(iter(d['animations'].values())) if not isinstance(d['animations'],list) else None; EA=lit(FE) if an_ not in EA['animations'] else EA; assert an_ in EA['animations'],an_; EA['animations'][an_]={'loop':True,'bones':a}
f=BP+'entities/reacteur.json'; q=lit(f); q['minecraft:entity']['description']['properties'].update({'arsenal:'+k:{'type':'int','range':[0,m],'default':0,'client_sync':True} for k,m in(('fus',101),('grand',1),('face',3))}); ecrit(f,q); ecrit(FE,EA)
