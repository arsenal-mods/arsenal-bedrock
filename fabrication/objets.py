# ================= v23 : écrans vivants, hologrammes, bouclier, rayon, et leurs entités =================
FN=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',s)
EXTRA={}      # nom : props, rc (visibilités), tex, mats, scale, comp
qp=lambda k:f"q.property('arsenal:{k}')"
EQ=[(232,240,246),(80,160,255),(255,72,60),(96,232,116),(255,206,70)]   # neutre, bleu, rouge, vert, jaune
class Planche:   # atlas dessiné à la main ; ce qui brille a une transparence GA
    def __init__(s,w,h): s.im=Image.new('RGBA',(w,h),(0,0,0,0)); s.d=ImageDraw.Draw(s.im); s.x=s.y=s.h=0; s.c={}; s.w=w; s.H=h
    def case(s,k,w,h):
        if s.x+w+2>s.w: s.x=0; s.y+=s.h+2; s.h=0
        p=(s.x,s.y,w,h); s.c[k]=p; s.x+=w+2; s.h=max(s.h,h); assert s.y+h<=s.H,(k,s.y+h); return p
    def uni(s,k,c,a=GA,w=8,h=8): x,y,_,_=s.case(k,w,h); s.d.rectangle([x,y,x+w-1,y+h-1],fill=(*c,a)); return s
    def txt(s,k,t,c,taille,a=GA,al='lm',w=None):
        f=FN(taille); L=w or int(f.getlength(t))+4; h=int(taille*1.16); x,y,_,_=s.case(k,L,h); s.d.text((x+(2 if al=='lm' else L/2),y+h/2),t,font=f,fill=(*c,a),anchor=al); return s
    def quad(s,k,x,y,w,h,z,faces=('north',)): a,b,c,e=s.c[k]; return {'origin':[x-w/2,y-h/2,-z],'size':[w,h,0],'uv':{f:{'uv':[a+.5,b+.5],'uv_size':[c-1,e-1]} for f in faces}}
    def boite(s,k,o,sz): a,b,c,e=s.c[k]; return {'origin':list(o),'size':list(sz),'uv':{f:{'uv':[a+.5,b+.5],'uv_size':[c-1,e-1]} for f in('north','south','east','west','up','down')}}
    def sauve(s,n): s.im.save(path(f'{RP}/textures/entity/arsenal/{n}.png'))
os0=lambda n,par='racine',pv=(0,0,0),cubes=None: {'name':n,**({'parent':par} if par else {}),'pivot':list(pv),**({'cubes':cubes} if cubes else {})}
champ=lambda p,div,mod:f"math.mod(math.floor({qp(p)}/{div}),{mod})"
# ---- 1. dalle d'image : 21 x 12 points dont la taille fait la lumière (8 niveaux, 8 points par propriété)
P=Planche(16,16); P.uni('p',(150,255,196),GA,6,6); P.sauve('ecran_pix'); B_=[os0('racine',None)]; an={'racine':{'scale':f"{champ('i31',4096,128)}*0.1",'rotation':[0.0,f"math.floor({qp('i31')}/524288)*90.0+180.0",0.0]}}
for i in range(252):
    x,y=i%21-10,5.5-i//21; B_.append(os0(f'p{i}',pv=(x,y,0),cubes=[P.quad('p',x,y,1.02,1.02,0)])); an[f'p{i}']={'scale':f"{champ(f'i{i//8}',8**(i%8),8)}*0.142857"}
geo('ecran_pix',B_,16,(12,8)); ENT['ecran_pix']=('ecran_pix','ecran_pix',{'loop':True,'bones':an},1)
EXTRA['ecran_pix']=dict(props={f'i{k}':(0,2**24-1,20*4096+2*524288 if k==31 else 0) for k in range(32)},mat='entity_emissive_alpha')   # i31 : quatre points et, au-dessus, la taille
# ---- 2. cadre d'écran de surveillance : fond, repères, numéro, cap, cibles encadrées
P=Planche(256,256); P.uni('fond',(4,14,11),255); P.uni('cadre',(38,42,48),255); P.uni('arete',(92,98,106),255); P.uni('fin',(40,120,84)); P.uni('actif',(255,200,80)); P.uni('rouge',(255,60,46)); [P.txt(f'd{k}',str(k),(210,255,226),22,w=16,al='mm') for k in range(10)]
[P.txt(f'k{i}',t,(210,255,226),20) for i,t in enumerate(('N','NE','E','SE','S','SO','O','NO'))]; P.txt('cam','CAM',(150,230,190),18); P.txt('mvt','MOUVEMENT',(255,70,54),20); P.txt('off','SIGNAL PERDU',(255,120,60),20); P.txt('eteint','AUCUNE CAMÉRA',(90,120,110),18)
for i,c in enumerate(((255,70,54),(110,255,140),(255,206,80))): x,y,w,h=P.case(f'c{i}',40,40); [P.d.line([x+a*36+1,y+b*36+1,x+a*36+1+(10 if not a else -10),y+b*36+1],fill=(*c,GA),width=4) or P.d.line([x+a*36+1,y+b*36+1,x+a*36+1,y+b*36+1+(10 if not b else -10)],fill=(*c,GA),width=4) for a in(0,1) for b in(0,1)]
P.sauve('ecran_cadre'); W_,H_=21,12
B_=[os0('racine',None),os0('fond',cubes=[P.quad('cadre',0,0,W_+1.5,H_+1.5,-.14),P.quad('fond',0,0,W_+.5,H_+.5,-.1)]+[P.quad('arete',0,s_*(H_/2+.62),W_+1.5,.16,-.08) for s_ in(1,-1)]+[P.quad('arete',s_*(W_/2+.62),0,.16,H_+1.5,-.08) for s_ in(1,-1)]),
 os0('actif',cubes=[P.quad('actif',0,s_*(H_/2+.36),W_+.8,.14,-.05) for s_ in(1,-1)]+[P.quad('actif',s_*(W_/2+.36),0,.14,H_+.8,-.05) for s_ in(1,-1)]),os0('viseur',cubes=[P.quad('fin',0,0,1.6,.07,.34),P.quad('fin',0,0,.07,1.,.34)]),
 os0('cam',cubes=[P.quad('fond',-7.85,5.12,5.1,1.5,.36),P.quad('cam',-8.9,5.1,2.4,1.1,.4)]),os0('rec',cubes=[P.quad('rouge',9.6,5.1,.6,.6,.4)]),os0('mvt',cubes=[P.quad('fond',0,-5.1,7.,1.5,.36),P.quad('mvt',0,-5.1,6.2,1.1,.4)]),os0('off',cubes=[P.quad('off',0,0,11,1.8,.4)]),os0('eteint',cubes=[P.quad('eteint',0,0,11,1.6,.4)])]
B_+=[os0(f'a{k}',cubes=[P.quad(f'd{k}',-7,5.1,.8,1.15,.4)]) for k in range(10)]+[os0(f'b{k}',cubes=[P.quad(f'd{k}',-6.2,5.1,.8,1.15,.4)]) for k in range(10)]+[os0(f'k{k}',cubes=[P.quad('fond',-9.4,-5.12,1.6 if k%2==0 else 2.3,1.5,.36),P.quad(f'k{k}',-9.4,-5.1,1. if k%2==0 else 1.8,1.05,.4)]) for k in range(8)]
an={'racine':{'scale':f"{qp('taille')}*0.1",'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]},'rec':{'scale':'math.mod(q.life_time,1.4)<0.8?1.0:0.0'},'mvt':{'scale':'math.mod(q.life_time,0.7)<0.45?1.0:0.0'},'off':{'scale':'math.mod(q.life_time,1.0)<0.7?1.0:0.0'}}; vis=[{'*':True}]
for i in range(10):
    p=f'c{i}'; B_+=[os0(f't{i}')]+[os0(f't{i}_{c}',f't{i}',cubes=[P.quad(f'c{c}',0,0,2,2,.5)]) for c in range(3)]
    an[f't{i}']={'position':[f"{champ(p,1,64)}*0.5-10.25",f"{champ(p,64,32)}*0.5-5.75",0.0],'scale':f"0.55+{champ(p,2048,4)}*0.5"}; vis+=[{f't{i}_{c}':f"{champ(p,8192,4)}=={c+1}&&{qp('etat')}<1"} for c in range(3)]
vis+=[{'actif':f"{qp('actif')}>0"},{'mvt':f"{qp('mvt')}>0&&{qp('etat')}<1"},{'off':f"{qp('etat')}==1"},{'eteint':f"{qp('etat')}==2"},{'viseur':f"{qp('etat')}<1"},{'rec':f"{qp('etat')}<1"},{'cam':f"{qp('etat')}<2"}]+[{f'a{k}':f"math.floor({qp('num')}/10)=={k}&&{qp('etat')}<2"} for k in range(10)]+[{f'b{k}':f"math.mod({qp('num')},10)=={k}&&{qp('etat')}<2"} for k in range(10)]+[{f'k{k}':f"{qp('cap')}=={k}&&{qp('etat')}<1"} for k in range(8)]
geo('ecran_cadre',B_,256,(12,8)); ENT['ecran_cadre']=('ecran_cadre','ecran_cadre',{'loop':True,'bones':an},1)
EXTRA['ecran_cadre']=dict(props={**{f'c{i}':(0,2**15-1,0) for i in range(10)},'taille':(0,100,20),'num':(0,99,0),'cap':(0,7,0),'etat':(0,2,2),'mvt':(0,1,0),'actif':(0,1,0),'face':(0,3,2)},mat='entity_emissive_alpha',vis=vis)
# ---- 3. tableau d'état : réacteur, bouclier, batteries, bases ennemies, temps, crédits
S16=20; P=Planche(1280,1280); pw,ph=64*S16,36*S16; px=lambda x,y:((x+32)*S16,(18-y)*S16); P.d.rectangle([0,0,pw-1,ph-1],fill=(6,12,14,255)); P.c['panneau']=(0,0,pw,ph); P.y=ph+2; P.x=0
Tt=lambda x,y,t,s,c,an='lm':P.d.text(px(x,y),t,font=FN(s),fill=(*c,GA),anchor=an); G1,G2=(120,220,240),(60,110,124)
P.d.rectangle([4,4,pw-5,ph-5],outline=(40,66,74,GA),width=4); Tt(-30,15.2,'ÉTAT DE LA BASE',42,G1); P.d.line([*px(-30,13.1),*px(30,13.1)],fill=(*G2,GA),width=3)
Tt(-30,10,'RÉACTEUR',30,G1); Tt(-30,6,'BOUCLIER',30,G1); BX,BL=-17,37
for y in(10,6): P.d.rectangle([*px(BX-.25,y+1.45),*px(BX+BL+.25,y-1.45)],outline=(*G2,GA),width=3)
LIG=('DCA','GATLING','MISSILES','ROQUETTES','RADAR')
for i,t in enumerate(LIG): Tt(-30,1.6-i*3.1,t,27,(170,200,206)); [P.d.rectangle([*px(-17.2+k*2.5,2.5-i*3.1),*px(-15.2+k*2.5,.7-i*3.1)],outline=(28,44,50,GA),width=2) for k in range(8)]
Tt(6,2.2,'BASES ENNEMIES',26,G1); [P.d.rectangle([*px(9.6,-.2-i*3.6),*px(30.2,-2.6-i*3.6)],outline=(28,44,50,GA),width=2) for i in range(3)]; P.d.line([*px(4,3.4),*px(4,-13)],fill=(28,44,50,GA),width=3); Tt(6,-12.4,'CRÉDITS',26,G1)
P.uni('vert',(90,240,130)); P.uni('bleu',(90,190,255)); P.uni('ambre',(255,190,70)); P.uni('rougev',(255,70,54)); [P.uni(f'e{k}',EQ[k]) for k in range(1,5)]; [P.txt(f'n{k}',str(k),(226,250,255),44,w=32,al='mm') for k in range(10)]; P.txt('dp',':',(226,250,255),44)
for k,(t,c) in enumerate((('CALME',(90,240,130)),('ALERTE',(255,190,70)),('SOUS ATTAQUE',(255,70,54)),('PRÉPARATION',(90,190,255)))): f=FN(40); x,y,w,h=P.case(f's{k}',620,56); P.d.rectangle([x,y,x+w-1,y+h-1],fill=(*[int(v*.9) for v in c],GA)); P.d.text((x+w/2,y+h/2),t,font=f,fill=(6,10,12,255),anchor='mm')
P.sauve('ecran_etat')
qz=lambda k,x,y,w,h,z=.12:P.quad(k,x,y,w,h,z)
B_=[os0('racine',None),os0('fond',cubes=[P.quad('panneau',0,0,64,36,0)])]; an={'racine':{'scale':f"{qp('taille')}*0.05",'rotation':[0.0,f"{qp('face')}*90.0+180.0",0.0]}}; vis=[{'*':True}]
for b,y,k in(('b0',10,'vert'),('b1',6,'bleu')): B_.append(os0(b,pv=(BX,y,0),cubes=[qz(k,BX+BL/2,y,BL,2.4)])); an[b]={'scale':[f"{qp(b)}*0.01",1.0,1.0]}
B_.append(os0('b0r',pv=(BX,10,0),cubes=[qz('rougev',BX+BL/2,10,BL,2.4,.14)])); an['b0r']={'scale':[f"{qp('b0')}*0.01",1.0,1.0]}; vis+=[{'b0r':f"{qp('b0')}<=30&&math.mod(q.life_time,0.8)<0.5"}]
for i in range(3):
    y=-1.4-i*3.6
    for c in range(1,5): B_+=[os0(f'e{i}{c}',cubes=[qz(f'e{c}',7.4,y,2.2,2.2)]),os0(f'f{i}{c}',pv=(9.8,y,0),cubes=[qz(f'e{c}',19.9,y,20.2,2.)])]; an[f'f{i}{c}']={'scale':[f"{qp(f'b{i+2}')}*0.01",1.0,1.0]}; vis+=[{f'e{i}{c}':f"{champ('ec',8**i,8)}=={c}"},{f'f{i}{c}':f"{champ('ec',8**i,8)}=={c}"}]
for i in range(5):
    for k in range(8):
        for v,c in((1,'vert'),(2,'ambre'),(3,'rougev')): B_.append(os0(f'p{i}{k}{v}',cubes=[qz(c,-16.2+k*2.5,1.6-i*3.1,1.7,1.5)])); vis+=[{f'p{i}{k}{v}':f"{champ(f'p{i}',4**k,4)}=={v}"}]
def chiffres(nm,xs,y,h,expr):
    for j,x in enumerate(xs):
        for k in range(10): B_.append(os0(f'{nm}{j}_{k}',cubes=[qz(f'n{k}',x,y,h*.72,h)])); vis.append({f'{nm}{j}_{k}':f"{expr[j]}=={k}"})
m=lambda e,d,n:f"math.mod(math.floor({e}/{d}),{n})"; tp=qp('temps'); chiffres('t',(21,23,26.2,28.2),15.2,3,(m(tp,600,10),m(tp,60,10),m(tp,10,6),m(tp,1,10))); B_.append(os0('dp',cubes=[qz('dp',24.6,15.3,1.1,3)])); chiffres('c',(22,24.1,26.2,28.3),-12.4,3,tuple(m(qp('cred'),10**(3-j),10) for j in range(4)))
B_+=[os0(f's{k}',cubes=[qz(f's{k}',-13.6,-15.2,32,2.9)]) for k in range(4)]; vis+=[{f's{k}':f"{qp('etat')}=={k}"+('&&math.mod(q.life_time,0.7)<0.5' if k==2 else '')} for k in range(4)]+[{f't{j}_*':f"{tp}>0"} for j in ()]
geo('ecran_etat',B_,1280,(12,8)); ENT['ecran_etat']=('ecran_etat','ecran_etat',{'loop':True,'bones':an},1)
EXTRA['ecran_etat']=dict(props={**{f'b{i}':(0,100,0) for i in range(5)},'ec':(0,511,0),**{f'p{i}':(0,65535,0) for i in range(5)},'temps':(0,5999,0),'cred':(0,9999,0),'etat':(0,3,0),'taille':(0,100,26),'face':(0,3,2)},mat='entity_emissive_alpha',vis=vis)
# ---- 4. radar mural : la même image que la console, sans le fond noir ni le curseur
q_=json.load(open(f'{RP}/models/entity/ecran_radar.geo.json'))['minecraft:geometry'][0]['bones']
geo('radar_mural',[{k_:v_ for k_,v_ in b_.items() if k_!='cubes'} if b_['name']=='racine' else b_ for b_ in q_ if b_['name']!='cur'],2048,(12,8)); ENT['radar_mural']=('radar_mural','ecran_radar',ENT['ecran_radar'][2],1.36); PRE['radar_mural']=PRE['ecran_radar']
EXTRA['radar_mural']=dict(props=MACH_ECRAN,mat='entity_emissive_alpha',rc='controller.render.arsenal.ecran_radar')
# ---- 5. relief holographique : 12 x 12 colonnes, 16 hauteurs
P=Planche(64,64); x,y,w,h=P.case('dessus',24,24); P.d.rectangle([x,y,x+23,y+23],fill=(20,90,120,GA)); P.d.rectangle([x,y,x+23,y+23],outline=(120,240,255,GA),width=2); x,y,w,h=P.case('flanc',24,24); [P.d.line([x,y+k,x+23,y+k],fill=(60,190,230,GA)) for k in range(0,24,3)]; P.d.rectangle([x,y,x+23,y+1],fill=(120,240,255,GA)); P.uni('socle',(24,96,120)); P.sauve('holo')
B_=[os0('racine',None)]; an={'racine':{'scale':'math.clamp(q.life_time*0.8,0.0,1.0)'}}; a,b,c,e=P.c['flanc']; a2,b2,c2,e2=P.c['dessus']; CL=2.3
for i in range(144):
    x,z=(i%12-5.5)*CL,-(i//12-5.5)*CL   # colonnes d'ouest en est, rangées du nord au sud (le z du monde est l'opposé du z du modèle)
    B_.append(os0(f'h{i}',pv=(x,0,z),cubes=[{'origin':[x-CL/2+.06,0,z-CL/2+.06],'size':[CL-.12,1,CL-.12],'uv':{**{f:{'uv':[a,b],'uv_size':[c,e]} for f in('north','south','east','west')},'up':{'uv':[a2,b2],'uv_size':[c2,e2]}}}])); an[f'h{i}']={'scale':[1.0,f"0.12+{champ(f'g{i//6}',16**(i%6),16)}*0.62",1.0]}
geo('holo',B_,64,(6,5)); ENT['holo']=('holo','holo',{'loop':True,'bones':an},1); EXTRA['holo']=dict(props={f'g{k}':(0,2**24-1,0) for k in range(24)},mat='entity_emissive_alpha')
# ---- 6. ce qui bouge au-dessus du relief
P=Planche(64,32); VC=[(255,60,44),(255,150,50),(100,255,130),(255,214,80),(236,248,255),(255,90,220),(90,170,255),(255,120,90),(120,240,190)]; [P.uni(f'v{i}',c) for i,c in enumerate(VC)]; P.uni('tige',(80,190,220)); P.sauve('holo_vif'); B_=[os0('racine',None)]; an={}; vis=[{'*':True}]
for i in range(31):
    p=f'v{i}'; B_+=[os0(f'q{i}'),os0(f'l{i}',f'q{i}',cubes=[P.boite('tige',(-.09,0,-.09),(.18,1,.18))]),os0(f'h{i}',f'q{i}')]+[os0(f'h{i}_{t}',f'h{i}',cubes=[{**P.boite(f'v{t}',(-(.24 if t>6 else .55),)*3,((.48 if t>6 else 1.1),)*3),'pivot':[0,0,0],'rotation':[45,0,35]}]) for t in range(9)]
    an[f'q{i}']={'position':[f"({champ(p,1,64)}-31.5)*0.43",0.0,f"({champ(p,64,64)}-31.5)*-0.43"]}; an[f'l{i}']={'scale':[1.0,f"{champ(p,4096,32)}*0.5+0.01",1.0]}; an[f'h{i}']={'position':[0.0,f"{champ(p,4096,32)}*0.5+0.3",0.0],'rotation':[0.0,'q.life_time*140.0',0.0]}
    vis+=[{f'l{i}':f"{qp(p)}>=131072&&{qp(p)}<{8*131072}"}]+[{f'h{i}_{t}':f"math.floor({qp(p)}/131072)=={t+1}"} for t in range(9)]
geo('holo_vif',B_,64,(6,5)); ENT['holo_vif']=('holo_vif','holo_vif',{'loop':True,'bones':an},1); EXTRA['holo_vif']=dict(props={f'v{i}':(0,2**21-1,0) for i in range(31)},mat='entity_emissive_alpha',vis=vis)
# ---- 7. bouclier : demi-sphère de panneaux hexagonaux
for i,c in enumerate(EQ):
    P=Planche(128,64); X_,Y_=np.meshgrid(np.arange(128)-63.5,np.arange(128)-63.5); hx=np.maximum(np.abs(X_),np.abs(X_)*.5+np.abs(Y_)*.866)/61; a=np.zeros((128,128,4),np.uint8); a[...,:3]=c   # liseré fin, coins marqués, trame légère qui s'efface vers le centre
    ang=np.degrees(np.arctan2(Y_,X_)); coin=np.abs(ang%60-30)<8; bord=(hx<1)&(hx>.972); gros=(hx<1)&(hx>.935)&coin; xi,yi=X_.astype(int)+64,Y_.astype(int)+64; pt=(hx<.92)&(hx>.5)&((xi+yi*3)%14==0)&(yi%4==0)|((hx<=.5)&((xi+yi*3)%28==0)&(yi%8==0))
    a[bord|gros|pt,3]=GA; big=Image.new('RGBA',(256,128),(0,0,0,0)); big.paste(Image.fromarray(a),(0,0)); P.c['hex']=(0,0,64,64); a=a.copy(); a[...,3]=np.where((hx<1)&((xi+yi)%4==0)&(yi%2==0),GA,0); big.paste(Image.fromarray(a),(128,0)); P.c['plein']=(64,0,64,64); P.im=big; P.sauve(f'bouclier_{i}')
NB=132; B_=[os0('racine',None)]+[os0(f'g{k}') for k in range(8)]+[os0('flash')]; gr=[[] for _ in range(8)]; fl=[]
for i in range(NB):
    y=(i+.5)/NB; r=np.sqrt(1-y*y); th=i*2.39996; n_=np.array([np.cos(th)*r,y,np.sin(th)*r]); lac=float(np.degrees(np.arctan2(n_[0],-n_[2]))); tan=float(np.degrees(np.arcsin(y)))
    for k_,L_ in(('hex',gr[i%8]),('plein',fl)):
        if k_=='plein' and i%3: continue
        q=P.quad(k_,0,0,4.5,4.5,16,('north','south')); q['pivot']=[0,0,0]; q['rotation']=euler(R(0,-lac,0)@R(tan,0,0)) if 0 else [-tan,lac,0]; L_.append(q)
for k in range(8): B_[1+k]['cubes']=gr[k]
B_[9]['cubes']=fl
geo('bouclier',B_,(128),(110,70)); ENT['bouclier']=('bouclier','bouclier_1',{'loop':True,'bones':{'racine':{'scale':'v.ry','rotation':[0.0,'q.life_time*2.0',0.0]},**{f'g{k}':{'scale':f"1.0+math.sin(q.life_time*140.0+{k*45}.0)*0.008+(1.0-v.o)*{.05+k*.03:.2f}"} for k in range(8)},'flash':{'scale':'v.fl>0.02?1.004:0.0'}}},1)
PRE['bouclier']=["v.o=math.clamp((v.o??0.0)+(q.property('arsenal:on')>0.5?0.9:-1.4)*q.delta_time,0.0,1.0);",'v.e=v.o*v.o*(3.0-2.0*v.o);',"v.ry=q.property('arsenal:rayon')*(0.02+0.98*v.e)*(1.0+math.sin(q.life_time*90.0)*0.003);","v.cc=q.property('arsenal:choc');",'v.c0=v.c0??v.cc;','v.tf=(v.cc!=v.c0)?q.life_time:(v.tf??-9.0);','v.c0=v.cc;','v.fl=math.clamp(1.0-(q.life_time-v.tf)*3.2,0.0,1.0);']
EXTRA['bouclier']=dict(props={'on':(0,1,0),'rayon':(0,60,20),'choc':(0,15,0),'equipe':(0,4,1)},mat='entity_emissive_alpha',textures={f't{i}':f'textures/entity/arsenal/bouclier_{i}' for i in range(5)},tex_expr="Array.t[q.property('arsenal:equipe')]",tex_arr=[f'Texture.t{i}' for i in range(5)],vis=[{'*':True}]+[{f'g{k}':f"v.o>0.99||math.random(0.0,1.0)<v.o+0.1"} for k in range(8)])
# ---- 8. rayon orbital
P=Planche(64,64); P.uni('blanc',(255,255,255)); P.uni('halo',(255,170,90)); x,y,w,h=P.case('voile',32,32); [P.d.point([x+i,y+j],fill=(255,120,60,GA)) for i in range(32) for j in range(32) if (i+j)%3==0]; P.sauve('rayon')
B_=[os0('racine',None),os0('c0',cubes=[P.boite('blanc',(-6,0,-6),(12,16,12))]),os0('c1',cubes=[P.boite('halo',(-9,0,-9),(18,16,18))]),os0('c2',cubes=[P.boite('voile',(-14,0,-14),(28,16,28))]),os0('c3',cubes=[P.boite('voile',(-20,0,-20),(40,16,40))])]
geo('rayon',B_,64,(40,500)); w_='(math.min(1.0,q.life_time*5.0)*math.clamp((2.7-q.life_time)*2.2,0.0,1.0))'
ENT['rayon']=('rayon','rayon',{'loop':True,'bones':{'c0':{'scale':[f'{w_}*(0.9+math.sin(q.life_time*2300.0)*0.12)',230.0,f'{w_}*(0.9+math.sin(q.life_time*2300.0)*0.12)']},'c1':{'scale':[f'{w_}*0.72',230.0,f'{w_}*0.72'],'rotation':[0.0,'q.life_time*220.0',0.0]},'c2':{'scale':[f'{w_}*(1.0+math.sin(q.life_time*900.0)*0.15)',230.0,f'{w_}*(1.0+math.sin(q.life_time*900.0)*0.15)'],'rotation':[0.0,'q.life_time*-150.0',0.0]},'c3':{'scale':[f'{w_}*1.1',230.0,f'{w_}*1.1'],'rotation':[0.0,'q.life_time*80.0',0.0]}}},1); EXTRA['rayon']=dict(mat='entity_emissive_alpha')
# ---- 9. modèles : table, réacteur, relais, largage, sonde, mât caméra, opérateur, drone caméra
LGL=[{'lampe_*':'Material.eclat'}]
def ent_(n,src,an,props,vis=[],pre=None,sc=GR,**k):
    ENT[n]=(src,src,an,sc); EXTRA[n]=dict(props=props,vis=[{'*':True}]+vis,lampes=True,**k)
    if pre: PRE[n]=pre
MP={'neuf':(0,1,0),'hs':(0,1,0),'design':(0,1,0),'livree':(0,3,0),'alerte':(0,2,0),'cap':(-180,180,0)}
ent_('table_tac','vol_table',{'loop':True,'bones':{'racine':{'scale':'v.e1','rotation':[0.0,0.0,0.0]}}},MP,pre=DEP)
ent_('reacteur','vol_reacteur',{'loop':True,'bones':{**{f'lampe_k{i}':{'scale':'(1.0+math.sin(q.life_time*v.vt)*0.05+v.fl*0.3)*v.vie','rotation':[0.0,'q.life_time*90.0',0.0],'position':[0.0,'math.sin(q.life_time*80.0)*0.5',0.0]} for i in range(5)},**{f'lampe_j{i}':{'scale':['(0.75+math.sin(q.life_time*1900.0)*0.2)*v.vie',1.0,'(0.75+math.sin(q.life_time*1900.0)*0.2)*v.vie']} for i in range(5)},
 'anneau_0':{'rotation':['v.an','v.an*0.6',0.0]},'anneau_1':{'rotation':['v.an*-0.7',0.0,'v.an*0.9']}}},{'theme':(0,3,0),'etat':(0,3,0),'choc':(0,15,0)},[{f'lampe_{l}{i}':f"v.co=={i}" for l in 'kjb'} for i in range(5)] and [{f'lampe_{l}{i}':f"v.co=={i}"} for l in 'kjb' for i in range(5)],
 pre=["v.et=q.property('arsenal:etat');","v.vie=v.et>2.5?0.0:1.0;","v.vt=v.et>1.5?900.0:(v.et>0.5?420.0:190.0);","v.an=math.mod((v.an??0.0)+q.delta_time*(v.et>2.5?6.0:(v.et>1.5?520.0:(v.et>0.5?230.0:110.0))),3600.0);","v.cc=q.property('arsenal:choc');",'v.c0=v.c0??v.cc;','v.tf=(v.cc!=v.c0)?q.life_time:(v.tf??-9.0);','v.c0=v.cc;','v.fl=math.clamp(1.0-(q.life_time-v.tf)*2.0,0.0,1.0);',"v.co=(v.et>1.5&&math.mod(q.life_time,0.8)<0.4)?3.0:((v.fl>0.4)?4.0:q.property('arsenal:theme'));"])
ent_('relais','vol_relais',{'loop':True,'bones':{'tour':{'rotation':[0.0,'q.life_time*46.0',0.0]},**{f'lampe_e{c}':{'rotation':[0.0,'q.life_time*70.0',0.0],'position':[0.0,'math.sin(q.life_time*90.0)*1.2',0.0],'scale':'1.0+math.sin(q.life_time*200.0)*0.06'} for c in range(5)}}},{'equipe':(0,4,0),'prise':(0,4,0),'jauge':(0,24,0)},
 [{f'lampe_e{c}':f"{qp('equipe')}=={c}"} for c in range(5)]+[{f'lampe_s{k}c{c}':f"({k}<{qp('jauge')}?{qp('prise')}:{qp('equipe')})=={c}"} for k in range(24) for c in range(5)],bornes=(14,12))
CHU="q.property('arsenal:chute')"
ent_('largage','vol_largage',{'loop':True,'bones':{'racine':{'rotation':[f'{CHU}*math.sin(q.life_time*70.0)*7.0',0.0,f'{CHU}*math.cos(q.life_time*60.0)*6.0']},'toile':{'scale':'v.to','rotation':['math.sin(q.life_time*110.0)*3.0',0.0,'math.cos(q.life_time*90.0)*3.0']},'lampe_v':{'scale':'math.mod(q.life_time,0.8)<0.3?1.6:0.6'}}},{'chute':(0,1,1)},pre=[f'v.to=math.clamp((v.to??0.2)+({CHU}>0.5?1.4:-1.6)*q.delta_time,0.0,1.0);'],bornes=(12,14))
ent_('sonde','vol_sonde',{'loop':True,'bones':{'racine':{'rotation':[f'{CHU}*math.sin(q.life_time*60.0)*5.0','q.life_time*20.0',f'{CHU}*math.cos(q.life_time*50.0)*5.0']},'toile':{'scale':'v.to'},'lampe_v':{'scale':'math.mod(q.life_time,1.2)<0.2?1.6:0.5'}}},{'chute':(0,1,0)},pre=[f'v.to=math.clamp((v.to??0.0)+({CHU}>0.5?1.2:-1.6)*q.delta_time,0.0,1.0);'],bornes=(10,12))
ent_('camera_mat','vol_cammat',{'loop':True,'bones':{'racine':{'position':[0.0,'(v.h1-1.0)*18.5',0.0],'scale':'v.h>0.01?1.0:0.0'},'haut':{'position':[0.0,'(v.h2-1.0)*15.5',0.0]},'tete':{'rotation':['v.x*-1.0','v.y',0.0]},'lampe_r':{'scale':'math.mod(q.life_time,1.0)<0.5?1.5:0.7'}}},{'haut':(0,1,0),'cap':(-180,180,0),'site':(-80,80,0),'vue':(0,1,0)},[{'lampe_r':f"{qp('vue')}>0"}],
 pre=["v.h=math.clamp((v.h??0.0)+(q.property('arsenal:haut')>0.5?0.75:-0.75)*q.delta_time,0.0,1.0);",'v.h1=math.min(1.0,v.h*2.0);','v.h2=math.clamp(v.h*2.0-1.0,0.0,1.0);',"v.cb=q.property('arsenal:cap');",'v.y=v.y??v.cb;','v.y=v.y+(math.mod(v.cb-v.y+900.0,360.0)-180.0)*math.min(1.0,q.delta_time*6.0);','v.y=v.y>180.0?v.y-360.0:(v.y<-180.0?v.y+360.0:v.y);',"v.x=v.x??0.0;","v.x=v.x+(q.property('arsenal:site')-v.x)*math.min(1.0,q.delta_time*6.0);"],bornes=(5,7))
ent_('operateur','vol_operateur',{'loop':True,'bones':{'racine':{'scale':[1.0,'1.0+math.sin(q.life_time*110.0)*0.006',1.0]},'tete':{'rotation':['6.0+math.sin(q.life_time*50.0)*3.0','math.sin(q.life_time*37.0)*8.0',0.0]}}},{},hit=True)
ENT['drone_cam']=('vol_fpvcam','vol_fpvcam',ENT['fpv'][2],ENT['fpv'][3]); EXTRA['drone_cam']=dict(props={'etat':(0,5,0),'fibre':(0,1,0)},rc='controller.render.arsenal.fpv',vis_plus=1); PRE['drone_cam']=[x.replace('(v.gr??0.05)','(v.gr??0.4)') for x in VPRE(35)]
# ---- écriture : appelée pour chaque entité après la fabrication ordinaire
def complete(n):
    X=EXTRA[n]; f=f'{RP}/entity/{n}.entity.json'; q=json.load(open(f)); D=q['minecraft:client_entity']['description']; rc=X.get('rc')
    if 'mat' in X: D['materials']['default']=X['mat']
    if X.get('lampes'): D['materials']['eclat']='entity_emissive_alpha'
    if 'textures' in X: D['textures'].update(X['textures'])
    if not rc and (X.get('vis') or 'tex_expr' in X):
        rc='controller.render.arsenal.'+n; o={'geometry':'Geometry.default','materials':[{'*':'Material.default'}]+(LGL if X.get('lampes') else []),'textures':[X.get('tex_expr','Texture.default')],'part_visibility':X.get('vis',[{'*':True}])}
        if 'tex_arr' in X: o['arrays']={'textures':{'Array.t':X['tex_arr']}}
        js(f'{RP}/render_controllers/arsenal_{n}.json',{'format_version':'1.8.0','render_controllers':{rc:o}})
    if rc: D['render_controllers']=[rc]
    js(f,q); f=f'{BP}/entities/{n}.json'; q=json.load(open(f)); E=q['minecraft:entity']
    if X.get('props'): E['description']['properties']={'arsenal:'+k:{'type':'int','range':[a,b],'default':c,'client_sync':True} for k,(a,b,c) in X['props'].items()}; assert len(X['props'])<=32,(n,len(X['props']))
    if X.get('hit'):
        C=E['components']; C['minecraft:collision_box']={'width':.6,'height':1.8}; C.pop('minecraft:custom_hit_test'); C.pop('minecraft:cannot_be_attacked'); C.pop('minecraft:damage_sensor',None);   # il encaisse vraiment : le jeu signale chaque coup au script
        C['minecraft:type_family']={'family':['arsenal_operateur','mob']}; C['minecraft:nameable']={'always_show':True,'allow_name_tag_renaming':False}
    js(f,q)
    if 'bornes' in X:
        f=f'{RP}/models/entity/{ENT[n][0]}.geo.json'; q=json.load(open(f)); d_=q['minecraft:geometry'][0]['description']; d_['visible_bounds_width'],d_['visible_bounds_height']=X['bornes']; js(f,q)
