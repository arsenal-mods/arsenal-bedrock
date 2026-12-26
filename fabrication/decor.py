# ================= blocs d'intérieur : panneaux, dalles, éclairage, pupitres, baies (32 px, quatre thèmes) =================
from PIL import ImageDraw as ID_, ImageFont as IF_, ImageFilter as IFi_
DB=f'{RP}/textures/blocks/arsenal'; rd=np.random.default_rng(11); N_=32
TH=[dict(p=(168,172,162),q=(96,102,90),s=(58,63,54),a=(120,255,150),l=(236,250,236)),dict(p=(196,184,160),q=(124,110,86),s=(74,65,50),a=(255,186,76),l=(255,244,222)),
    dict(p=(206,212,217),q=(116,126,137),s=(66,74,84),a=(86,196,255),l=(236,246,255)),dict(p=(104,108,116),q=(62,65,72),s=(34,36,41),a=(255,74,62),l=(232,238,248))]
def base_(c,n=2.2,grad=5): a=np.ones((N_,N_,3))*np.array(c,float); y=np.linspace(grad,-grad,N_)[:,None,None]; return a+y+rd.normal(0,n,(N_,N_,1))+rd.normal(0,n*.7,(8,8,1)).repeat(4,0).repeat(4,1)
def bord_(a,k0=.62,k1=1.13):   # joint creux en bas et à droite, arête claire en haut et à gauche
    a[-1]*=k0; a[:,-1]*=k0; a[0]*=k1; a[:,0]*=k1; return a
def vis_(a,pts):
    for x,y in pts: a[y:y+2,x:x+2]*=.55; a[y,x]*=1.9
    return a
def sauve(n,a,al=None):
    a=np.clip(a,0,255); al=np.full(a.shape[:2],255.) if al is None else al
    Image.fromarray(np.dstack([a,al]).astype(np.uint8)).save(path(f'{DB}/{n}.png')); TEX_.append(n)
def lueur(a,m,c,r=3.2):   # bandeau lumineux et son halo
    g=np.array(Image.fromarray((m*255).astype(np.uint8)).filter(IFi_.GaussianBlur(r)),float)/255; a=a*(1-.35*g[...,None])+np.array(c,float)*g[...,None]*.62; w=np.minimum(1,np.array(c,float)*.55/255+.52)*255; a[m>0]=w; return a
TEX_=[]
for i,t in enumerate(TH):
    p,q,s,ac,lu=(t[k] for k in 'pqsal')
    a=bord_(base_(p)); a=vis_(a,((3,3),(27,3),(3,27),(27,27))); sauve(f'panneau_{i}',a)
    a=bord_(base_(p)); a[12:20]=np.array(q)*.8+rd.normal(0,2,(8,N_,1)); a[11]*=.7; a[20]*=1.1; m=np.zeros((N_,N_)); m[14:18]=1; a=lueur(a,m,ac); sauve(f'lisere_{i}',a)
    for nl_,cl_ in(('lisere_a',(255,170,54)),('lisere_r',(255,72,52))): a=bord_(base_(p)); a[12:20]=np.array(q)*.8+rd.normal(0,2,(8,N_,1)); a[11]*=.7; a[20]*=1.1; m=np.zeros((N_,N_)); m[14:18]=1; a=lueur(a,m,cl_); sauve(f'{nl_}_{i}',a)
    a=base_(s); a[:3]=np.array(q)*1.05; a[3]*=.6
    for y in range(9,26,5): a[y:y+3,5:27]*=.45; a[y+3,5:27]*=1.5
    a[:,-1]*=.7; sauve(f'soubassement_{i}',a)
    a=base_(q,3,0); yy,xx=np.mgrid[0:N_,0:N_]; a[((xx+yy)%8==0)&((xx//4+yy//4)%2==0)]*=1.16; a[((xx-yy)%8==0)&((xx//4+yy//4)%2==1)]*=1.16; a[-1]*=.6; a[:,-1]*=.6; a[0]*=1.1; a[:,0]*=1.1; sauve(f'dalle_{i}',a)
    a=base_(q,3,0); a[-1]*=.6; a[:,-1]*=.6; a[0]*=1.1; a[:,0]*=1.1; m=np.zeros((N_,N_)); m[13:19,13:19]=1; a[11:21,11:21]*=.6; a=lueur(a,m,ac,2.6); sauve(f'dalle_lum_{i}',a)
    a=base_(np.array(p)*.92,2,0); a[-1]*=.7; a[:,-1]*=.7; a[4:28:4,4:28:4]*=.6; sauve(f'plafond_{i}',a)
    a=base_(np.array(p)*.92,2,0); a[-1]*=.7; a[:,-1]*=.7; a[4:28,4:28]=np.array(lu)+rd.normal(0,1,(24,24,1)); a[4,4:28]*=.72; a[27,4:28]*=.85; a[4:28,4]*=.72; a[15:17,4:28]*=.93; sauve(f'plafond_lum_{i}',a)
    b=a.copy(); b[4:28,4:28]=(b[4:28,4:28].mean(-1,keepdims=True)/255)**1.4*np.array((255,58,40)); b[12:20,6:26]=np.maximum(b[12:20,6:26],np.array((255,120,92))*.96); sauve(f'plafond_rouge_{i}',b); b=a.copy(); b[4:28,4:28]=(b[4:28,4:28].mean(-1,keepdims=True)/255)**1.4*np.array((255,164,58)); b[12:20,6:26]=np.maximum(b[12:20,6:26],np.array((255,206,120))*.96); sauve(f'plafond_ambre_{i}',b)   # éclairage d'alerte
    a=bord_(base_(s,3)); a[13:19]*=1.35; y,x=np.mgrid[0:7,0:N_]; k=((x+y)//4%2)[...,None]; a[23:30]=k*np.array((226,176,44))+(1-k)*np.array((28,29,32)); a[2:4,3:29]*=1.4; a=vis_(a,((3,8),(27,8))); sauve(f'porte_{i}',a)
# communs
a=base_((150,190,200),2,0); al=np.full((N_,N_),46.); al[:1]=al[-1:]=255; al[:,:1]=al[:,-1:]=255; a[0]=a[-1]=(70,76,82); a[:,0]=a[:,-1]=(70,76,82)
for k in range(6,26): al[k,31-k]=90; al[k,min(31,34-k)]=80; a[k,31-k]=(225,240,245)
sauve('vitre',a,al)
a=base_((44,47,52),2,0); al=np.full((N_,N_),255.); 
for y in range(4,28,4): a[y:y+2,3:29]=(14,15,17); a[y+2,3:29]=(92,97,104)
a=vis_(a,((1,1),(29,1),(1,29),(29,29))); sauve('grille',a)
a=base_((30,32,36),2,3); a[:,:2]*=1.6; a[:,-2:]*=1.6                      # baie informatique, façade
for u in range(2,30,4):
    a[u:u+3,4:28]=np.array((46,49,55))+rd.normal(0,2,(3,24,1)); a[u+3,4:28]=(12,13,15); a[u+1,6:16:2]=(22,24,28)
    for x in range(18,27,2): a[u+1,x]=[(80,255,140),(80,255,140),(80,200,255),(255,190,70),(30,60,44)][rd.integers(0,5)]
sauve('baie_face',a)
a=bord_(base_((40,43,48),2)); a[6:26,8:24:3]*=.6; sauve('baie_cote',a)
a=bord_(base_((92,98,84),2)); a[5:7,3:29]*=.6; a[25:27,3:29]*=.6; a[13:19,10:22]=(214,188,70); a[14:18,11:21]=(38,40,36); a[14:18,12:20:3]=(214,188,70); sauve('caisse',a)
a=bord_(base_((112,120,128),2)); a[:, 15:17]*=.55; a[5:9,5:12:2]*=.5; a[5:9,20:27:2]*=.5; a[17:20,12:14]=(190,194,200); a[17:20,18:20]=(190,194,200); sauve('casier',a)
a=bord_(base_((52,55,61),2)); a[::4]*=.86; sauve('metal',a); a=base_((22,23,26),1.6,0); sauve('sombre',a); a=bord_(base_((132,138,144),2)); a[4:29:4,4:29:4]=(40,43,48); sauve('perfo',a)
# écrans des pupitres : un rôle par motif, lisible de loin
FO=lambda s:IF_.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',s)
POSTES=[('Commandement',(255,196,80)),('Radar de tir',(90,255,140)),('Caméras',(110,210,255)),('Tourelles',(255,110,84)),('Attaque',(255,84,70)),('Réseau',(130,190,255)),('Drones',(190,150,255)),('Bilans',(210,220,230))]
def ecran_poste(i):
    n,c=POSTES[i]; S=4; im=Image.new('RGB',(64*S,40*S),(5,11,13)); d=ID_.Draw(im); C=tuple(c); D=tuple(int(v*.36) for v in c); w=S
    d.rectangle([2*S,2*S,62*S,38*S],outline=D,width=w)
    cx,cy=20*S,21*S
    if i==0: d.polygon([(cx+np.sin(a)*(13 if k%2==0 else 5.4)*S,cy-np.cos(a)*(13 if k%2==0 else 5.4)*S) for k,a in enumerate(np.arange(10)*np.pi/5)],fill=C)
    if i==1:
        for r in(4,8.5,13): d.ellipse([cx-r*S,cy-r*S,cx+r*S,cy+r*S],outline=C if r>12 else D,width=w)
        d.pieslice([cx-13*S,cy-13*S,cx+13*S,cy+13*S],-80,-30,fill=D); d.line([cx,cy,cx+11.2*S,cy-6.5*S],fill=C,width=w); d.ellipse([cx+2*S,cy-9*S,cx+5*S,cy-6*S],fill=(255,90,70))
    if i==2: d.rounded_rectangle([cx-13*S,cy-7*S,cx+5*S,cy+7*S],2*S,fill=C); d.polygon([(cx+6*S,cy-2*S),(cx+13*S,cy-7*S),(cx+13*S,cy+7*S),(cx+6*S,cy+2*S)],fill=C); d.ellipse([cx-9*S,cy-4*S,cx-1*S,cy+4*S],fill=(5,11,13))
    if i==3: d.ellipse([cx-12*S,cy-12*S,cx+12*S,cy+12*S],outline=C,width=w*2); [d.line(l,fill=C,width=w*2) for l in((cx-14*S,cy,cx-5*S,cy),(cx+5*S,cy,cx+14*S,cy),(cx,cy-14*S,cx,cy-5*S),(cx,cy+5*S,cx,cy+14*S))]; d.ellipse([cx-1.5*S,cy-1.5*S,cx+1.5*S,cy+1.5*S],fill=C)
    if i==4: d.polygon([(cx,cy-14*S),(cx+4*S,cy-7*S),(cx+4*S,cy+6*S),(cx+9*S,cy+12*S),(cx-9*S,cy+12*S),(cx-4*S,cy+6*S),(cx-4*S,cy-7*S)],fill=C)
    if i==5:
        for x,y in((-10,-9),(10,-9),(-10,9),(10,9)): d.line([cx,cy,cx+x*S,cy+y*S],fill=C,width=w); d.rectangle([cx+(x-3)*S,cy+(y-3)*S,cx+(x+3)*S,cy+(y+3)*S],fill=C)
        d.ellipse([cx-4*S,cy-4*S,cx+4*S,cy+4*S],fill=C)
    if i==6:
        d.rectangle([cx-4*S,cy-3*S,cx+4*S,cy+3*S],fill=C)
        for x,y in((-10,-9),(10,-9),(-10,9),(10,9)): d.line([cx,cy,cx+x*S,cy+y*S],fill=C,width=w*2); d.ellipse([cx+(x-4.5)*S,cy+(y-2)*S,cx+(x+4.5)*S,cy+(y+2)*S],outline=C,width=w)
    if i==7: [d.rectangle([cx+(-12+k*7)*S,cy+(11-h)*S,cx+(-7+k*7)*S,cy+12*S],fill=C) for k,h in enumerate((8,15,11,21))]
    for k,l in enumerate((22,16,19,12,17)): d.rectangle([38*S,(9+k*5)*S,(38+l)*S,(11+k*5)*S],fill=D if k%2 else tuple(int(v*.7) for v in c))
    return im.resize((64,40),Image.LANCZOS)
for i in range(8): ecran_poste(i).convert('RGBA').save(path(f'{DB}/poste_{i}.png')); TEX_.append(f'poste_{i}')
# clavier et commandes du plan de travail
im=Image.new('RGB',(64,32),(34,36,41)); d=ID_.Draw(im)
for y in range(5):
    for x in range(14): d.rectangle([8+x*3,6+y*4,9+x*3,8+y*4],fill=(86,92,100) if (x*7+y*3)%11 else (120,230,160))
[d.ellipse([54,5+k*8,60,11+k*8],fill=c) for k,c in enumerate(((226,60,48),(240,180,50),(80,210,120)))]; im.convert('RGBA').save(f'{DB}/clavier.png'); TEX_.append('clavier')
im=Image.new('RGBA',(32,32),(0,0,0,0)); d=ID_.Draw(im); d.rectangle([0,0,31,31],fill=(150,205,220,44)); d.rectangle([0,0,31,2],fill=(170,178,186,255)); d.line([0,31,31,31],fill=(90,96,104,255)); d.line([3,24,16,6],fill=(230,246,250,110)); im.save(f'{DB}/garde.png'); TEX_.append('garde')
# dôme de caméra
im=Image.new('RGBA',(32,32),(18,20,24,255)); d=ID_.Draw(im); d.ellipse([3,3,28,28],fill=(30,34,40)); d.ellipse([9,9,22,22],fill=(8,10,14)); d.ellipse([12,12,19,19],fill=(28,52,92)); d.ellipse([12,11,15,14],fill=(170,205,240)); im.save(f'{DB}/camera_dome.png'); TEX_.append('camera_dome')
# ---- définitions
def cube_(nm,tx,dur,res,lum=0,**kw):   # cube plein, quatre thèmes
    f=lambda i:{'*':{'texture':f'arsenal_{tx}_{i}','render_method':'opaque','ambient_occlusion':True,'face_dimming':lum<9}}
    comp={'minecraft:geometry':'minecraft:geometry.full_block','minecraft:material_instances':f(0),'minecraft:display_name':f'tile.arsenal:{nm}.name','minecraft:destructible_by_mining':{'seconds_to_destroy':dur},'minecraft:destructible_by_explosion':{'explosion_resistance':res},'minecraft:map_color':'#7A8088','minecraft:light_emission':lum}
    js(f'{BP}/blocks/{nm}.json',{'format_version':'1.21.100','minecraft:block':{'description':{'identifier':'arsenal:'+nm,'menu_category':{'category':'construction'},'states':{'arsenal:theme':[0,1,2,3]}},'components':comp,'permutations':[{'condition':f"q.block_state('arsenal:theme') == {i}",'components':{'minecraft:material_instances':f(i)}} for i in(1,2,3)]}})
CUBES_=[('panneau','Panneau technique',9,40,0),('lisere','Panneau à liseré lumineux',9,40,7),('lisere_a','Panneau à liseré ambre',9,40,7),('lisere_r','Panneau à liseré rouge',9,40,7),('soubassement','Soubassement ventilé',9,40,0),('dalle','Dalle technique',9,40,0),('dalle_lum','Dalle lumineuse',9,40,9),('plafond','Plafond technique',9,40,0),('plafond_lum','Plafonnier',9,40,15),('plafond_rouge','Plafonnier d\'alerte',9,40,15),('plafond_ambre','Plafonnier de veille',9,40,14),('porte','Porte blindée',14,60,0)]
for nm,_,dur,res,lum in CUBES_: cube_(nm,nm,dur,res,lum)
def simple_(nm,mats,geom,col,dur,res,lum=0,dirn=False,extra={},states={},perms=[]):
    desc={'identifier':'arsenal:'+nm,'menu_category':{'category':'construction'}}
    if dirn: desc['traits']={'minecraft:placement_direction':{'enabled_states':['minecraft:cardinal_direction'],'y_rotation_offset':180}}
    if states: desc['states']=states
    js(f'{BP}/blocks/{nm}.json',{'format_version':'1.21.100','minecraft:block':{'description':desc,'components':{'minecraft:geometry':geom,'minecraft:material_instances':mats,'minecraft:display_name':f'tile.arsenal:{nm}.name','minecraft:collision_box':col,'minecraft:selection_box':col,'minecraft:destructible_by_mining':{'seconds_to_destroy':dur},'minecraft:destructible_by_explosion':{'explosion_resistance':res},'minecraft:map_color':'#50565E','minecraft:light_emission':lum,**({'minecraft:light_dampening':0} if geom!='minecraft:geometry.full_block' or nm=='vitre' else {}),**extra},
     'permutations':perms+([{'condition':f"q.block_state('minecraft:cardinal_direction') == '{k}'",'components':{'minecraft:transformation':{'rotation':ROT[k]}}} for k in('north','west','south','east')] if dirn else [])}})
MI=lambda t,m='opaque',ao=True:{'texture':'arsenal_'+t,'render_method':m,'ambient_occlusion':ao,'face_dimming':True}
simple_('vitre',{'*':MI('vitre','blend',False)},'minecraft:geometry.full_block',True,6,90)
simple_('grille',{'*':MI('grille')},'minecraft:geometry.full_block',True,1.5,6,extra={'minecraft:light_dampening':0})
simple_('caisse',{'*':MI('caisse')},'minecraft:geometry.full_block',True,3,10)
simple_('baie',{'*':MI('baie_cote'),'north':{**MI('baie_face'),'face_dimming':False}},'minecraft:geometry.full_block',True,6,20,5,True)
simple_('casier',{'*':MI('baie_cote'),'north':MI('casier')},'minecraft:geometry.full_block',True,5,20,0,True)
uvb=lambda fs,u,v,w,h,mi=None:{f:{'uv':[u,v],'uv_size':[w,h],**({'material_instance':mi} if mi else {})} for f in fs}
def cub(o,s,uv,**k): return {'origin':o,'size':s,'uv':uv,**k}
ALLF=('north','south','east','west','up','down')
def boite(o,s,mi,k=2): return cub(o,s,{**uvb(('north','south'),0,0,s[0]*k,s[1]*k,mi),**uvb(('east','west'),0,0,s[2]*k,s[1]*k,mi),**uvb(('up','down'),0,0,s[0]*k,s[2]*k,mi)})
# pupitre : on se tient au nord ; meuble, plan incliné, grand écran penché, montants
blockgeo('pupitre',[{'name':'n','pivot':[0,0,0],'cubes':[boite([-8,0,-3],[16,10,10],'metal'),boite([-8,0,-4],[16,2,1],'sombre'),
 cub([-8,9.6,-8],[16,1.4,9],{**uvb(('up',),0,0,64,32,'clavier'),**uvb(('north','south','east','west','down'),0,0,16,4,'sombre')},pivot=[0,10,0],rotation=[10,0,0]),
 cub([-7.6,11.4,3],[15.2,11,1.2],{**uvb(('north',),0,0,64,40,'ecran'),**uvb(('south',),0,0,30,22,'metal'),**uvb(('east','west','up','down'),0,0,4,4,'sombre')},pivot=[0,11,3],rotation=[-14,0,0])]}],64)
def mats_poste(i): return {'*':MI('metal'),'metal':MI('metal'),'sombre':MI('sombre'),'clavier':{**MI('clavier'),'face_dimming':False},'ecran':{**MI(f'poste_{i}'),'face_dimming':False,'ambient_occlusion':False}}
simple_('pupitre',mats_poste(0),'geometry.arsenal.pupitre',{'origin':[-8,0,-8],'size':[16,16,15]},5,30,9,True,{'arsenal:pupitre':{}},{'arsenal:poste':list(range(8))},[{'condition':f"q.block_state('arsenal:poste') == {i}",'components':{'minecraft:material_instances':mats_poste(i)}} for i in range(1,8)])
blockgeo('meuble',[{'name':'n','pivot':[0,0,0],'cubes':[boite([-8,0,-3],[16,10,10],'metal'),boite([-8,0,-4],[16,2,1],'sombre'),cub([-8,9.6,-8],[16,1.4,9],{**uvb(('up',),0,0,46,32,'clavier'),**uvb(('north','south','east','west','down'),0,0,16,4,'sombre')},pivot=[0,10,0],rotation=[10,0,0]),boite([-8,10,3],[16,2,3],'metal')]}],64)
simple_('meuble',{k:v for k,v in mats_poste(0).items() if k!='ecran'},'geometry.arsenal.meuble',{'origin':[-8,0,-8],'size':[16,12,15]},5,30,0,True)
blockgeo('garde',[{'name':'n','pivot':[0,0,0],'cubes':[cub([-8,0,-8],[16,16,1],{**uvb(('north','south'),0,0,32,32),**uvb(('up','down','east','west'),0,0,32,2)})]}],32)
simple_('garde',{'*':MI('garde','blend',False)},'geometry.arsenal.garde',{'origin':[-8,0,-8],'size':[16,16,2]},3,20,0,True)
# râtelier : panneau perforé et trois fusils
def arme_(y): return [boite([-6,y,4.4],[7,1.6,1.2],'sombre'),boite([1,y+.5,4.6],[5.5,.6,.8],'metal'),boite([-7.4,y-.6,4.5],[2.4,2,1],'sombre'),boite([-2.4,y-2,4.6],[1.1,2.2,.8],'sombre'),boite([-4.6,y-1.4,4.6],[.9,1.6,.8],'sombre'),boite([-3,y+1.6,4.7],[2.4,.7,.6],'metal')]
blockgeo('ratelier',[{'name':'n','pivot':[0,0,0],'cubes':[boite([-8,0,6],[16,16,2],'perfo'),*arme_(12),*arme_(7.4),*arme_(2.8)]}],64)
simple_('ratelier',{'*':MI('metal'),'metal':MI('metal'),'sombre':MI('sombre'),'perfo':MI('perfo')},'geometry.arsenal.ratelier',{'origin':[-8,0,4],'size':[16,16,4]},3,15,0,True)
# conduites de plafond, dans l'axe
blockgeo('conduite',[{'name':'n','pivot':[0,0,0],'cubes':[boite([-7,11,-8],[4,4,16],'metal'),boite([-2,12.4,-8],[2.4,2.4,16],'sombre'),boite([1.4,12.6,-8],[1.6,1.6,16],'rouge'),boite([-7.6,10.6,-1],[11.4,5.4,2],'sombre')]}],64)
simple_('conduite',{'*':MI('metal'),'metal':MI('metal'),'sombre':MI('sombre'),'rouge':MI('conduit_rouge')},'geometry.arsenal.conduite',False,2,10,0,True)
a=base_((168,52,40),2,0); sauve('conduit_rouge',a)
# caméra dôme : se pose sur n'importe quelle face
blockgeo('camera',[{'name':'n','pivot':[0,8,0],'cubes':[boite([-4,4,6.6],[8,8,1.4],'metal'),boite([-3.2,4.8,4.6],[6.4,6.4,2],'sombre'),cub([-2.4,5.6,2.8],[4.8,4.8,1.8],{**uvb(('north',),0,0,32,32,'dome'),**uvb(('south','east','west','up','down'),0,0,32,12,'sombre')}),boite([2.6,10.6,6.2],[.8,.8,.6],'temoin')]}],64)
Image.new('RGBA',(8,8),(255,54,40,255)).save(f'{DB}/temoin.png'); TEX_.append('temoin')
js(f'{BP}/blocks/camera.json',{'format_version':'1.21.100','minecraft:block':{'description':{'identifier':'arsenal:camera','menu_category':{'category':'none'},'traits':{'minecraft:placement_position':{'enabled_states':['minecraft:block_face']}}},'components':{'minecraft:geometry':'geometry.arsenal.camera','minecraft:material_instances':{'*':MI('metal'),'metal':MI('metal'),'sombre':MI('sombre'),'dome':{**MI('camera_dome'),'face_dimming':False},'temoin':{**MI('temoin'),'face_dimming':False,'ambient_occlusion':False}},'minecraft:display_name':'tile.arsenal:camera.name','arsenal:camera':{},'minecraft:collision_box':False,'minecraft:selection_box':{'origin':[-4,4,3],'size':[8,8,5]},'minecraft:destructible_by_mining':{'seconds_to_destroy':.6},'minecraft:destructible_by_explosion':{'explosion_resistance':1},'minecraft:light_emission':2,'minecraft:light_dampening':0,'minecraft:map_color':'#303236'},
 'permutations':[{'condition':f"q.block_state('minecraft:block_face') == '{k}'",'components':{'minecraft:transformation':{'rotation':v}}} for k,v in ROT.items()]}})
# socles des grandes machines d'intérieur : invisibles, l'entité posée dessus fait le reste
blockgeo('socle_int',[{'name':'n','pivot':[0,0,0],'cubes':[boite([-8,0,-8],[16,1,16],'sombre')]}],64)
for nm in('table_holo','reacteur','organe'):
    js(f'{BP}/blocks/{nm}.json',{'format_version':'1.21.100','minecraft:block':{'description':{'identifier':'arsenal:'+nm,'menu_category':{'category':'none'},'traits':{'minecraft:placement_direction':{'enabled_states':['minecraft:cardinal_direction'],'y_rotation_offset':180}}},'components':{'minecraft:geometry':'geometry.arsenal.socle_int','minecraft:material_instances':{'*':MI('sombre'),'sombre':MI('sombre')},'minecraft:display_name':f'tile.arsenal:{nm}.name','arsenal:'+nm:{},'minecraft:collision_box':True,'minecraft:selection_box':True,'minecraft:destructible_by_mining':{'seconds_to_destroy':6} if nm=='table_holo' else False,'minecraft:destructible_by_explosion':{'explosion_resistance':90} if nm=='table_holo' else False,'minecraft:light_emission':10 if nm=='table_holo' else 14,'minecraft:light_dampening':0,'minecraft:loot':'loot_tables/arsenal/rien.json','minecraft:map_color':'#50C8F0'}}})
q_=json.load(open(f'{RP}/textures/terrain_texture.json')); q_['texture_data'].update({'arsenal_'+k:{'textures':'textures/blocks/arsenal/'+k} for k in TEX_}); js(f'{RP}/textures/terrain_texture.json',q_)
NOMS_DECO={**{n:l for n,l,*_ in CUBES_},'vitre':'Vitre blindée','grille':'Grille de ventilation','caisse':'Caisse de munitions vide','baie':'Baie informatique','casier':'Casier','pupitre':'Pupitre de commande','meuble':'Plan de travail','garde':'Garde-corps vitré','ratelier':"Râtelier d'armes",'conduite':'Conduites','camera':'Caméra de surveillance','table_holo':'Table tactique','reacteur':'Réacteur','organe':'Équipement d\'étage'}
q_=json.load(open(f'{RP}/blocks.json')); q_.update({'arsenal:'+k:{'sound':'glass' if k in('vitre','garde') else 'metal'} for k in NOMS_DECO}); js(f'{RP}/blocks.json',q_)
js(f'{RP}/local_lighting/local_lighting.json',{'format_version':'1.21.120','minecraft:local_light_settings':{'arsenal:'+k:{'light_color':c_,'light_type':'static_light'} for k,c_ in(('plafond_lum','#EAF2FF'),('plafond_rouge','#FF3A26'),('plafond_ambre','#FFB04A'),('reacteur','#4FD2FF'),('table_holo','#4FD2FF'),('pupitre','#A9E8FF'),('dalle_lum','#DCEBFF'))}})
