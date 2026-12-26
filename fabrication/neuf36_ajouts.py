# ================================================================ v36 : finitions (modèles en double, manches, train, gardes, organes, gestes)
import collections
# --- neuf objets tenus portaient le même nom de modèle que leur bloc : l'un des deux s'affichait déformé
ids_={g['description']['identifier'] for f in glob.glob(RP+'models/blocks/*.json') for g in lit(f)['minecraft:geometry']}
for f in glob.glob(RP+'models/entity/*.geo.json'):
    j=lit(f); i=j['minecraft:geometry'][0]['description']['identifier']
    if i not in ids_: continue
    n=i.split('.')[-1]; j['minecraft:geometry'][0]['description']['identifier']='geometry.arsenal.tenu_'+n; ecrit(RP+f'models/entity/tenu_{n}.geo.json',j); os.remove(f)
    for a in glob.glob(RP+'attachables/*.json')+glob.glob(RP+'entity/*.json'):
        t=open(a).read()
        if f'"{i}"' in t: open(a,'w').write(t.replace(f'"{i}"',f'"geometry.arsenal.tenu_{n}"'))
# --- une seule tenue : la manche camouflée partout
def manches(n):
    d=lit(RP+f'attachables/{n}.json')['minecraft:attachable']['description']; gn=d['geometry']['default'].split('.')[-1]; g=lit(RP+f'models/entity/{gn}.geo.json')['minecraft:geometry'][0]; t=RP+d['textures']['default']+'.png'; im=Image.open(t).convert('RGBA'); k=im.width/g['description']['texture_width']; R=[]
    for b in g['bones']:
        if b['name'].startswith('bras'):
            for c in b['cubes']:
                for fa,u in c['uv'].items(): x,y=u['uv']; w,h=u['uv_size']; R.append(((round(c['size'][0],1),round(c['size'][1],1),round(c['size'][2],1),fa),[int(round(v*k)) for v in(min(x,x+w),min(y,y+h),max(x,x+w),max(y,y+h))]))
    return t,im,R
_,im0,R0=manches('cable'); ref=collections.defaultdict(list)
for k,q in R0: ref[k].append(im0.crop(q))
nb_=0
for f in glob.glob(RP+'attachables/*.json'):
    n=os.path.basename(f)[:-5]
    try: t,im,R=manches(n)
    except Exception: continue
    big=max(R,key=lambda r:(r[1][2]-r[1][0])*(r[1][3]-r[1][1]),default=None)
    if not big or np.asarray(im.crop(big[1]).convert('RGB')).astype(float).std()>15: continue
    vus=collections.Counter(); ok=0
    for k,q in R:
        l=ref.get(k) or next((v for kk,v in ref.items() if kk[3]==k[3] and max(abs(a-b) for a,b in zip(kk[:3],k[:3]))<1.2),None)
        if not l: continue
        s=l[vus[k]%len(l)]; vus[k]+=1; im.paste(s.resize((q[2]-q[0],q[3]-q[1]),0),q[:2]); ok+=1
    im.save(t); nb_+=ok>0
print('manches reprises',nb_)
# --- trousse : deux secondes de vrai geste ; elle s'ouvre devant soi, puis on appuie trois fois
f=RP+'animations/arme_trousse.json'; j=lit(f); K=[(0,(0,0,0),(0,0,0)),(.25,(2.2,2.4,-5.5),(14,-10,6)),(.55,(3.2,3.2,-7.5),(34,-14,10)),(.8,(3.2,2.0,-8.6),(40,-14,10)),(1.,(3.2,3.1,-7.4),(33,-14,10)),(1.2,(3.2,1.9,-8.7),(41,-14,9)),(1.4,(3.2,3.1,-7.4),(33,-14,10)),(1.6,(3.0,2.0,-8.6),(40,-13,9)),(1.85,(1.6,2.4,-4),(16,-6,4)),(2.2,(0,0,0),(0,0,0))]
K=[(t,(-p[0],p[1],p[2]),(r[0],-r[1],-r[2])) for t,p,r in K]; j['animations']['animation.arsenal.trousse.geste']={'loop':'hold_on_last_frame','animation_length':2.2,'anim_time_update':'v.gt','bones':{'echelle':{'position':{f'{t:.3f}':{'post':list(map(float,p)),'lerp_mode':'catmullrom'} for t,p,_ in K},'rotation':{f'{t:.3f}':{'post':list(map(float,r)),'lerp_mode':'catmullrom'} for t,_,r in K}}}}; ecrit(f,j)
f=RP+'attachables/trousse.json'; t=open(f).read(); assert 'q.life_time-v.gd,0.6' in t; open(f,'w').write(t.replace('q.life_time-v.gd,0.6','q.life_time-v.gd,2.2'))
# ================================================================ TRAIN, GARDES, ORGANES
EA=lit(FE); rc_=np.random.default_rng(36); P=Pl(256,256)
def grain(k,c,w=32,h=32,bruit=8,_=0):
    '''matière unie : grain fin, nuages larges, pas de bord ni de rayure ; les bords usés viennent de la finition'''
    x,y,_a,_b=P.case(k,w,h); gros=np.asarray(Image.fromarray((rc_.random((5,5))*255).astype(np.uint8)).resize((w,h),Image.BICUBIC)).astype(float)/255-.5
    a=np.ones((h,w,3))*np.array(c,float)+rc_.normal(0,bruit*.42,(h,w,1))+gros[...,None]*bruit*1.5
    if k=='bois': a+=np.repeat(rc_.normal(0,9,(h,1)),w,1)[...,None]
    if k in('tissu','sangle'): a[::2,::2]*=.95; a[1::2,1::2]*=1.04
    P.im.paste(Image.fromarray(a.clip(0,255).astype(np.uint8)).convert('RGBA'),(x,y)); return x,y
grain('coque',(86,94,80),48,48,10); grain('coque2',(64,72,62),48,48,10); grain('acier',(126,132,136),48,48,10); grain('sombre',(46,50,54),48,48,12); grain('noir',(24,26,29),32,32,6); grain('bois',(92,68,46),32,16,12); grain('pierre',(112,108,102),48,48,26); grain('laiton',(190,146,64),24,24,5); grain('rouge',(170,42,32),24,24,8); grain('blanc',(206,206,198),32,16,8); grain('rouille',(118,72,46),32,32,16)
grain('tissu',(88,94,72),32,32,9); grain('gilet',(54,58,54),32,32,9); grain('casque',(66,72,60),32,32,8); grain('peau',(206,160,128),16,16,5); grain('gant',(34,36,38),16,16,5); grain('cuir',(48,40,34),16,16,6); grain('sangle',(112,104,78),16,16,6); grain('verre',(70,150,176),24,24,10)
for k,c in enumerate(CEQ): P.uni(f'eq{k}',c)
P.uni('phare',(255,244,206)); P.uni('vert_l',(96,255,140)); P.uni('ambre_l',(255,190,70)); P.uni('rouge_l',(255,70,54)); P.uni('visiere',(150,220,240))
x,y=grain('danger',(218,168,44),48,12)
for a in range(48):
    for b in range(12):
        if ((a+b)//6)%2: P.im.putpixel((x+a,y+b),(28,29,32,255))
x,y=grain('camo',(86,94,80),48,48,8); t_=noise_=rc_.random((9,9)); from PIL import ImageDraw as ID_
nz=np.asarray(Image.fromarray((t_*255).astype(np.uint8)).resize((48,48),Image.BICUBIC)).astype(float)/255; px=np.asarray(P.im.crop((x,y,x+48,y+48)).convert('RGB')).astype(float)
px=np.where((nz>.62)[...,None],px*.66,np.where((nz<.33)[...,None],px*np.array((1.22,1.12,.92)),px)); P.im.paste(Image.fromarray(px.clip(0,255).astype(np.uint8)),(x,y))
P.sauve('ligne35'); pv=P.pave
incline=lambda k,o,s,pi,r:{**pv(k,o,s),'pivot':pi,'rotation':r}
def essieux(pref,l):
    B=[]
    for k,z in enumerate(l):
        c=[pv('acier',[-9,2.9,z-1.1],[18,2.2,2.2])]
        for s in(-8.6,7.2):
            for r in(0,45): c.append({**pv('sombre',[s,.7,z-3.3],[1.4,6.6,6.6]),'pivot':[0,4,z],'rotation':[r,0,0]})
            for r in(0,90): c.append({**pv('acier',[s-.25 if s<0 else s+.45,1.2,z-.7],[1.2,5.6,1.4]),'pivot':[0,4,z],'rotation':[r,0,0]})
        B.append(os0(f'{pref}_e{k}',pref,(0,4,z),c))
    a,b=l[0],l[1]; c,d=l[2],l[3]
    return B+[os0(f'{pref}_bielle',pref,(0,4,a),[pv('acier',[-10.4,3.4,a-1],[.9,1.3,b-a+2]),pv('acier',[9.5,3.4,a-1],[.9,1.3,b-a+2]),pv('acier',[-10.4,3.4,c-1],[.9,1.3,d-c+2]),pv('acier',[9.5,3.4,c-1],[.9,1.3,d-c+2])])]
attel=lambda z:[pv('sombre',[-1.6,6.4,z],[3.2,2.4,5]),pv('acier',[-5.6,6.6,z+.4],[2.2,2.2,3.6]),pv('acier',[3.4,6.6,z+.4],[2.2,2.2,3.6])]
echelle=lambda x,z,y0,n:[pv('acier',[x,y0,z],[.7,n*3,.7]),pv('acier',[x,y0,z+4],[.7,n*3,.7]),*[pv('acier',[x,y0+1+i*3,z],[.6,.7,4.6]) for i in range(n)]]
B=[os0('racine',None)]
B+=[os0('loco','racine',(0,9,0),[pv('sombre',[-10,6,-31],[20,3,62]),pv('camo',[-11,9,-18],[22,15,20]),pv('coque2',[-11.5,9,2],[23,20,16]),pv('camo',[-11,9,18],[22,13,13]),pv('camo',[-10.8,9,-31],[21.6,3.2,5.2]),pv('camo',[-10.8,9,-26],[21.6,5.2,4.4]),pv('camo',[-10.8,9,-21.8],[21.6,7,4]),incline('acier',[-10.6,16.6,-33],[21.2,2,15.6],[0,18,-18],[22,0,0]),incline('acier',[-11.6,2,-35],[23.2,9,3],[0,6,-32],[28,0,0]),pv('danger',[-11.7,8.4,-31.4],[23.4,2.2,1.2]),
   pv('noir',[-9,21,1.7],[7,3,.6]),pv('noir',[2,21,1.7],[7,3,.6]),pv('noir',[-11.8,21,5],[.6,3,9]),pv('noir',[11.2,21,5],[.6,3,9]),pv('acier',[-9.6,24.2,1.2],[8.2,.8,1.4]),pv('acier',[1.4,24.2,1.2],[8.2,.8,1.4]),pv('coque',[-10,29,3],[20,1.6,14]),pv('acier',[-11.6,12,-16],[.8,2,17]),pv('acier',[10.8,12,-16],[.8,2,17]),*[pv('noir',[s,18.2,-16+i*4.4],[.9,3.6,2.2]) for i in range(4) for s in(-11.6,10.7)],pv('sombre',[-6,24,-14],[12,2,12]),*[pv('noir',[-5,26,-13+i*3.4],[10,.5,2]) for i in range(3)],pv('sombre',[-9.5,22,20],[6,5,8]),pv('sombre',[3.5,22,20],[6,5,8]),*[pv('noir',[s,27,21+i*2.4],[5,.4,1.4]) for i in range(3) for s in(-9,4)],*[pv('laiton',[-10+i*5,14,31],[3,3,1]) for i in range(4)],pv('blanc',[-11.62,12.2,20],[.3,4.4,8]),pv('blanc',[11.32,12.2,20],[.3,4.4,8]),pv('rouge',[-11.7,10,18.4],[.4,1.4,12]),pv('rouge',[11.3,10,18.4],[.4,1.4,12]),pv('acier',[8.6,30.6,13],[.6,9,.6]),pv('laiton',[-8.6,30.6,12.6],[3,3,3]),*echelle(-12.2,12.6,8,6),*echelle(11.5,12.6,8,6),*attel(30.5)]),
   os0('loco_phare','loco',cubes=[pv('phare',[-8.7,13.4,-29.2],[3.6,2.6,1.]),pv('phare',[5.1,13.4,-29.2],[3.6,2.6,1.]),pv('phare',[-1.6,26,1.6],[3.2,2,.8])]),
   os0('tour','loco',(0,31,10),[*octo('coque2',29.6,6,6.6),*octo('acier',35.4,.8,4),pv('noir',[-2.4,33,-6.9],[4.8,1.6,.6])]),os0('tubes','tour',(0,33,4),[pv('sombre',[-4.5,32,-10],[2.4,2.4,15]),pv('sombre',[2.1,32,-10],[2.4,2.4,15]),pv('acier',[-4.8,31.7,-12],[3,3,3]),pv('acier',[1.8,31.7,-12],[3,3,3]),pv('noir',[-4.1,32.4,-12.2],[1.6,1.6,.4]),pv('noir',[2.5,32.4,-12.2],[1.6,1.6,.4])])]
for b in B:
    if b['name']=='tour': b['pivot']=[0,31,0]
B+=essieux('loco',(-22,-9,6,20))
B+=[os0('wagon','racine',(0,9,0),[pv('sombre',[-10,6,-29],[20,3,58]),pv('camo',[-11,9,-29],[22,7,58]),pv('coque2',[-11.6,16,-29],[2.4,5,18]),pv('coque2',[9.2,16,-29],[2.4,5,18]),pv('coque2',[-11.6,16,11],[2.4,5,18]),pv('coque2',[9.2,16,11],[2.4,5,18]),*[pv('acier',[s,21,z],[2.8,.8,18.4]) for s in(-11.8,9) for z in(-29.2,10.8)],pv('danger',[-11.3,14.6,-29.3],[22.6,1.6,.8]),*[pv('laiton',[-7+i*3.6,16,20],[2.6,5,2.6]) for i in range(5)],*[incline('rouge',[-6.7+i*3.6,21,20.3],[2,2,2],[0,0,0],[0,0,0]) for i in range(5)],pv('bois',[-7,16,-26],[14,4,6]),pv('sangle',[-7.2,17.4,-26.2],[14.4,1,6.4]),pv('blanc',[-11.32,10.4,-6],[.4,4,9]),pv('blanc',[10.92,10.4,-6],[.4,4,9]),*attel(28.5)]),
    os0('piece','wagon',(0,20,2),[*octo('acier',16,2,9),pv('coque2',[-8,18,-3],[3,12,13]),pv('coque2',[5,18,-3],[3,12,13]),pv('acier',[-8.4,23,1],[.6,4,4]),pv('acier',[7.8,23,1],[.6,4,4]),incline('camo',[-9,17,-8],[7,13,1.6],[0,17,-8],[-14,0,0]),incline('camo',[2,17,-8],[7,13,1.6],[0,17,-8],[-14,0,0])]),
    os0('tube','piece',(0,25,2),[pv('coque',[-5,20,-6],[10,9,17]),pv('acier',[-3,22,-31],[6,6,26]),pv('acier',[-3.6,21.4,-14],[7.2,7.2,2]),pv('sombre',[-4,21,-35],[8,8,5]),pv('noir',[-4.2,23.4,-34],[8.4,3.2,1.2]),pv('noir',[-1.8,23.2,-35.3],[3.6,3.6,.6]),pv('laiton',[-4.4,29,-18],[2,2,20]),pv('laiton',[2.4,29,-18],[2,2,20]),pv('sombre',[-3,22,11],[6,6,2])])]
B+=essieux('wagon',(-21,-9,9,21))
B+=[os0('caisse','racine',(0,9,0),[pv('sombre',[-10,6,-29],[20,3,58]),pv('camo',[-11,9,-28],[22,19,56]),pv('coque2',[-10,28,-27],[20,2,54]),*[pv('acier',[s,9,-28+i*13.6],[.9,19.2,1.6]) for i in range(5) for s in(-11.6,10.7)],*[pv('noir',[s,20,z],[.6,3,8]) for s in(-11.4,10.8) for z in(-20,8)],*[pv('acier',[s,23,z-.4],[1,.8,8.8]) for s in(-11.7,10.7) for z in(-20,8)],pv('sombre',[-4,30,-8],[8,2,10]),pv('noir',[-3,32,-7],[6,.4,8]),pv('sombre',[-11.7,10,-4],[.7,15,8]),pv('sombre',[11,10,-4],[.7,15,8]),pv('laiton',[-12,16,2.2],[.5,1.6,.8]),pv('laiton',[11.5,16,2.2],[.5,1.6,.8]),pv('danger',[-11.5,9.2,-27],[.4,1.6,54]),pv('danger',[11.1,9.2,-27],[.4,1.6,54]),*echelle(-3,27.6,9,7)[:0],pv('acier',[-6,30,14],[3,4,3]),pv('acier',[3,30,14],[3,4,3]),*attel(28.5)]),os0('caisse_feu','caisse',cubes=[pv('rouge_l',[-9,12,27.8],[2.4,2.4,.8]),pv('rouge_l',[6.6,12,27.8],[2.4,2.4,.8])])]
B+=essieux('caisse',(-21,-9,9,21))
for k in range(4): B+=[os0(f'eq{k}_l','loco',cubes=[pv(f'eq{k}',[-11.7,25.4,3],[23.4,1.6,14.4])]),os0(f'eq{k}_w','wagon',cubes=[pv(f'eq{k}',[-11.3,13,-28],[22.6,1.2,56])]),os0(f'eq{k}_c','caisse',cubes=[pv(f'eq{k}',[-11.4,25.6,-27],[22.8,1.2,54])])]
geo_('train',B,256,256,(12,7)); roues={f'{p}_e{k}':{'rotation':["v.r",0.0,0.0]} for p in('loco','wagon','caisse') for k in range(4)}; bie={f'{p}_bielle':{'position':[0.0,"math.sin(v.r)*1.5","math.cos(v.r)*1.5"]} for p in('loco','wagon','caisse')}; r_=q_('roule')
entite_('train','train',{'loop':True,'bones':{'racine':{'rotation':["-v.pe",0.0,0.0]},**{p:{'position':[0.0,f"(math.sin(q.life_time*{a}.0)*0.16+math.sin(q.life_time*{b}.0)*0.10)*v.el",0.0],'rotation':[f"math.sin(q.life_time*{c}.0)*0.3*v.el",0.0,f"math.sin(q.life_time*{d}.0)*0.5*v.el"]} for p,a,b,c,d in(('loco',760,1310,410,330),('wagon',690,1190,370,290),('caisse',820,1270,450,350))},'tour':{'rotation':[0.0,'v.c',0.0]},'tubes':{'position':[0.0,0.0,'v.k*2.4']},'piece':{'rotation':[0.0,'v.c*0.6',0.0]},'tube':{'position':[0.0,0.0,'v.k*8.0'],'rotation':['-v.ha*9.0',0.0,0.0]},**roues,**bie}},tex='ligne35',scale='2.0',
 pre=[f"v.el=v.el??0.0;",f"v.el=v.el+({r_}-v.el)*math.min(1.0,q.delta_time*1.6);","v.r=(v.r??0.0)-q.delta_time*230.0*v.el;","v.r=v.r<-360.0?v.r+360.0:v.r;",f"v.pe=v.pe??{q_('pente')};",f"v.pe=v.pe+({q_('pente')}-v.pe)*math.min(1.0,q.delta_time*3.0);","v.c=v.c??0.0;",f"v.c=v.c+(math.mod({q_('cap')}-v.c+900.0,360.0)-180.0)*math.min(1.0,q.delta_time*4.0);","v.t0=v.t0??q.property('arsenal:tir');","v.tt=(v.t0!=q.property('arsenal:tir'))?q.life_time:(v.tt??-9.0);","v.t0=q.property('arsenal:tir');","v.a=q.life_time-v.tt;","v.k=v.a<0.05?v.a*20.0:math.max(0.0,1.0-(v.a-0.05)*1.3);","v.k=v.k*v.k*(3.0-2.0*v.k);","v.ha=math.clamp(1.0-(v.a-1.2)*0.6,0.0,1.0)*(v.a<4.0?1.0:0.0);"],
 props={'wagon':(0,2,0),'roule':(0,1,0),'eq':(0,4,0),'cap':(-180,180,0),'pente':(-45,45,0),'tir':(0,7,0)},vis=[{'*':False},{'racine':True},*[{p:f"{qp('wagon')}=={k}"} for k,p in enumerate(('loco*','wagon*','caisse*'))],{'tour':f"{qp('wagon')}==0"},{'tubes':f"{qp('wagon')}==0"},{'piece':f"{qp('wagon')}==1"},{'tube':f"{qp('wagon')}==1"},*[{f'eq{k}_{s}':f"{qp('eq')}=={k}&&{qp('wagon')}=={w}"} for k in range(4) for w,s in enumerate('lwc')]],mats=[{'*':'Material.default'},{'loco_phare':'Material.eclat'},{'caisse_feu':'Material.eclat'},{'eq*':'Material.eclat'}])
j=lit(BP+'entities/train.json'); c=j['minecraft:entity']['components']; c['minecraft:collision_box']={'width':3.,'height':3.2}; c['minecraft:custom_hit_test']={'hitboxes':[{'width':3.4,'height':3.6,'pivot':[0,1.8,z]} for z in(-2.6,0,2.6)]}; c.pop('minecraft:persistent',None); ecrit(BP+'entities/train.json',j)
# --- voie : ballast en gravier, traverses vieillies, tire-fonds
B=[os0('racine',None),os0('corps','racine',(0,0,0),[pv('pierre',[-16,-40,-33],[32,41,66]),incline('pierre',[-18.5,-1.6,-33],[6,3,66],[-15,0,0],[0,0,24]),incline('pierre',[12.5,-1.6,-33],[6,3,66],[15,0,0],[0,0,-24]),pv('pierre',[-13,1,-33],[26,2.2,66]),*[pv('bois',[-13.5+rc_.uniform(-.7,.7),2.6,-31+i*8.9],[27,1.7+rc_.uniform(-.2,.2),4]) for i in range(8)],pv('rouille',[-8.4,4.2,-33],[2.6,.7,66]),pv('rouille',[5.8,4.2,-33],[2.6,.7,66]),pv('acier',[-7.9,4.9,-33],[1.6,1.9,66]),pv('acier',[6.3,4.9,-33],[1.6,1.9,66]),*[pv('sombre',[s,4.3,-30.5+i*8.9],[1.2,1.,1.4]) for i in range(8) for s in(-9.6,-6.,4.8,8.4)]])]
geo_('voie',B,256,256,(12,8)); entite_('voie','voie',{'loop':True,'bones':{'corps':{'rotation':[f"-{q_('pente')}",0.0,0.0]}}},tex='ligne35',scale='2.0',props={'pente':(-45,45,0)}); j=lit(BP+'entities/voie.json'); j['minecraft:entity']['components'].pop('minecraft:persistent',None); ecrit(BP+'entities/voie.json',j)
# --- aiguillage : le bras bascule vraiment, le disque tourne
f=RP+'entity/aiguillage.entity.json'; j=lit(f); s=j['minecraft:client_entity']['description']['scripts']; s['pre_animation']=[f"v.b=v.b??{q_('eq')}*1.0;",f"v.v=(v.v??0.0)+(({q_('eq')}-v.b)*90.0-(v.v??0.0)*11.0)*math.min(0.05,q.delta_time);","v.b=v.b+v.v*math.min(0.05,q.delta_time);"]; ecrit(f,j); EA['animations']['animation.arsenal.entite.aiguillage']={'loop':True,'bones':{'bras':{'rotation':[0.0,0.0,'v.b*24.0-36.0']},**{f'eq{k}':{'rotation':[0.0,'math.sin(q.life_time*40.0)*6.0+v.v*30.0',0.0]} for k in range(4)}}}
# --- organe vital : cuve de verre, fluide qui tourne, durites, voyants ; brisé, il pend et grésille
B=[os0('racine',None),os0('fixe','racine',(0,0,0),octo('sombre',-3,3,8)+octo('danger',-4,1,7)+octo('acier',-18,2,6.2)+octo('sombre',-19.4,1.4,4.4)+[pv('acier',[x,-16.4,z],[1.2,12.6,1.2]) for x in(-5.4,4.2) for z in(-5.4,4.2)]+[pv('rouge',[-6.9,-15,-1],[1.3,13,2]),pv('laiton',[5.6,-15,-1],[1.3,13,2]),pv('noir',[-1,-20.6,-1],[2,1.4,2]),pv('sombre',[-7.4,-9,-1.6],[2.2,2.6,3.2]),pv('sombre',[5.2,-12,-1.6],[2.2,2.6,3.2])])]
for n,c in(('vert_l','c0'),('ambre_l','c1')): B+=[os0(c,'fixe',(0,-10,0),[pv(n,[-2.2,-15.8,-2.2],[4.4,11.4,4.4]),{**pv(n,[-2.2,-15.7,-2.2],[4.4,11.2,4.4]),'pivot':[0,-10,0],'rotation':[0,45,0]},pv(n,[-3.3,-7.4,-3.3],[6.6,.7,6.6]),pv(n,[-3.3,-13.4,-3.3],[6.6,.7,6.6])])]
B+=[os0('c2','fixe',(0,-10,0),[pv('noir',[-2,-15.8,-2],[4,4,4]),incline('noir',[-1.6,-11,-1.6],[3.2,4,3.2],[0,-10,0],[14,20,9]),pv('rouge_l',[-7.6,-8.2,-.6],[.4,1.2,1.2])])]
geo_('vital',B,256,256,(3,4)); et=q_('etat'); entite_('vital','vital',{'loop':True,'bones':{'fixe':{'rotation':[f"({et}==2)?9.0+math.sin(q.life_time*70.0)*1.4:0.0",0.0,f"({et}==2)?-6.0+math.sin(q.life_time*53.0)*1.8:0.0"]},**{c:{'rotation':[0.0,'q.life_time*70.0',0.0],'scale':[1.0+0,'1.0+math.sin(q.life_time*180.0)*0.03',1.0+0]} for c in('c0','c1')},'c2':{'scale':'math.sin(q.life_time*900.0)>-0.4?1.0:0.9'}}},tex='ligne35',scale='1.15',props={'etat':(0,2,0)},vis=[{'*':True},*[{f'c{k}':f"{qp('etat')}=={k}"} for k in range(3)]],mats=[{'*':'Material.default'},{'c0':'Material.eclat'},{'c1':'Material.eclat'}])
j=lit(BP+'entities/vital.json'); j['minecraft:entity']['components'].pop('minecraft:persistent',None); ecrit(BP+'entities/vital.json',j)
# --- garde du train : casque, gilet, fusil tenu à deux mains ; il marche, vise, tire et tombe
B=[os0('racine',None),os0('hanche','racine',(0,12,0)),
 os0('jambe_g','hanche',(2,12,0),[pv('tissu',[0,2.6,-2],[4,9.6,4]),pv('cuir',[-.15,0,-2.6],[4.3,3,5]),pv('gilet',[.3,5.6,-2.6],[3.4,3,1])]),os0('jambe_d','hanche',(-2,12,0),[pv('tissu',[-4,2.6,-2],[4,9.6,4]),pv('cuir',[-4.15,0,-2.6],[4.3,3,5]),pv('gilet',[-3.7,5.6,-2.6],[3.4,3,1]),pv('noir',[-4.8,7.4,-1.2],[1,4,2.4])]),
 os0('torse','hanche',(0,12,0),[pv('tissu',[-4,12,-2],[8,12,4]),pv('gilet',[-4.4,13.6,-2.8],[8.8,9.6,5.6]),*[pv('sangle',[-4+i*2.8,13.8,-3.9],[2.4,3.2,1.3]) for i in range(3)],pv('gilet',[-2.6,18.6,-3.3],[5.2,3,.6]),pv('sangle',[-3.6,14.4,2.8],[7.2,7.6,2.8]),pv('noir',[2.8,18.4,2.8],[1.6,4,1.6]),pv('noir',[3.4,22,3.4],[.4,7,.4]),pv('cuir',[-4.5,12,-2.4],[9,1.5,4.8])]),
 os0('tete','torse',(0,24,0),[pv('gant',[-3.8,24,-3.8],[7.6,7.4,7.6]),pv('peau',[-3,27.4,-4],[6,1.8,.4]),pv('casque',[-4.5,28.4,-4.5],[9,4.4,9]),pv('casque',[-4.7,27,-1.6],[9.4,2.4,6.2]),pv('noir',[-3.6,29,-5.1],[7.2,2,1]),pv('noir',[-5.2,26.4,-1.4],[1,3,3]),pv('noir',[4.2,26.4,-1.4],[1,3,3]),pv('sangle',[-4.6,24.2,-1],[.5,3,1.6]),pv('sangle',[4.1,24.2,-1],[.5,3,1.6])]),
 os0('bras_d','torse',(-5,22,0),[pv('tissu',[-7.6,16.4,-1.9],[3.6,7.4,3.8]),pv('tissu',[-7.4,16.2,-7.4],[3.2,3.4,6.6]),pv('gant',[-7.5,16.,-9.6],[3.4,3.6,2.8])]),os0('bras_g','torse',(5,22,0),[pv('tissu',[4,16.6,-1.9],[3.6,7.2,3.8]),incline('tissu',[3.6,16.6,-9.6],[3.2,3.4,8.6],[5.2,18,-2],[0,-42,0]),incline('gant',[3.5,16.4,-12],[3.4,3.6,2.8],[5.2,18,-2],[0,-42,0])]),
 os0('fusil','torse',(-4,19,-6),[pv('noir',[-5.4,18.6,-13],[1.8,2.6,12]),pv('sombre',[-5.1,19.2,-21],[1.2,1.2,8.4]),pv('noir',[-5.3,18.9,-23],[1.6,1.8,2.2]),pv('sombre',[-5.2,15.2,-9.4],[1.4,3.8,2.2]),pv('noir',[-5.3,18,-1.2],[1.6,2.6,4]),pv('noir',[-5.1,21.4,-9],[1.2,1.8,3.6]),pv('visiere',[-4.95,21.7,-9.2],[.9,1.2,.3])])]
for k in range(4): B.append(os0(f'eq{k}','torse',cubes=[pv(f'eq{k}',[-7.8,19.6,-2.1],[4,1.8,4.2]),pv(f'eq{k}',[3.8,19.6,-2.1],[4,1.8,4.2])]))
geo_('sentinelle',B,256,256,(3,4)); m_=q_('marche')
entite_('escorte','sentinelle',{'loop':True,'bones':{'racine':{'rotation':['v.mo*-88.0',0.0,'v.mo*6.0'],'position':[0.0,'v.mo*2.0-math.abs(math.sin(q.life_time*420.0))*0.0',0.0]},'hanche':{'position':[0.0,f"(math.abs(math.sin(q.life_time*400.0))*0.7-0.4)*{m_}-(1.0-{m_})*0.5",0.0]},'jambe_g':{'rotation':[f"math.sin(q.life_time*400.0)*32.0*{m_}-(1.0-{m_})*14.0",0.0,0.0]},'jambe_d':{'rotation':[f"math.sin(q.life_time*400.0)*-32.0*{m_}+(1.0-{m_})*12.0",0.0,0.0]},'torse':{'rotation':[f"math.sin(q.life_time*110.0)*0.9+v.k*-2.6-{q_('site')}",f"math.sin(q.life_time*400.0)*3.0*{m_}",0.0]},'tete':{'rotation':[f"{q_('site')}*0.3+math.sin(q.life_time*110.0)*0.5",f"math.sin(q.life_time*47.0)*7.0*(1.0-{q_('vise')})",0.0]},'fusil':{'position':['0.0',f"-(1.0-{q_('vise')})*2.4",'v.k*1.5'],'rotation':[f"(1.0-{q_('vise')})*-22.0+v.k*3.0",f"(1.0-{q_('vise')})*18.0",0.0]}}},tex='ligne35',scale='0.95',
 pre=["v.t0=v.t0??q.property('arsenal:tir');","v.tt=(v.t0!=q.property('arsenal:tir'))?q.life_time:(v.tt??-9.0);","v.t0=q.property('arsenal:tir');","v.k=math.max(0.0,1.0-math.mod(math.max(0.0,q.life_time-v.tt),0.1)*10.0)*(q.life_time-v.tt<0.32?1.0:0.0);","v.mo=v.mo??0.0;","v.mo=math.min(1.0,v.mo+q.property('arsenal:mort')*q.delta_time*3.2*(0.25+v.mo));"],
 props={'equipe':(0,4,0),'marche':(0,1,0),'vise':(0,1,0),'tir':(0,7,0),'site':(-40,40,0),'mort':(0,1,0)},vis=[{'*':True},*[{f'eq{k}':f"{qp('equipe')}=={k}"} for k in range(4)]],mats=[{'*':'Material.default'}])
j=lit(BP+'entities/escorte.json'); b=lit(BP+'entities/equipier.json')['minecraft:entity']['components']; b.pop('minecraft:persistent',None); b.pop('minecraft:conditional_bandwidth_optimization',None); j['minecraft:entity']['components']=b; ecrit(BP+'entities/escorte.json',j)
ecrit(FE,EA)

# ================================================================ INVENTAIRE : sept groupes, chaque chose à sa place
f=BP+'item_catalog/crafting_item_catalog.json'; j=lit(f); G={g['group_identifier']['name'].split('.')[-1]:g for c in j['minecraft:crafting_items_catalog']['categories'] for g in c['groups']}; L0=[c for c in j['minecraft:crafting_items_catalog']['categories'] if any(g in G.values() for g in c['groups'])][0]
nm=lambda i:(i if isinstance(i,str) else i['name'])[8:]; tout={nm(i):i for g in G.values() for i in g['items']}
ordre_={'bases':['console_operateur','module_tour','module_ultime','module_mixte','module_defense','module_attaque','centre','cable','outil','extincteur','cartouche_filtre','cle_virus','cle_antivirus'],'air':['tablette','emetteur','designateur','telecommande_orbitale','camera','fusee_camera','drone_camera','drone_recon','drone_kamikaze','nuee_drones','drone_fpv','avion_attaque','avion_bombardier','avion_porteur','avion_furtif','brouilleur','leurres','enregistreur']}
pris_={i for l in ordre_.values() for i in l}
for k,g in G.items(): g['items']=[i for i in g['items'] if nm(i) not in pris_]
G['air']['items']=[tout[i] for i in ordre_['air'] if i in tout]; L0['groups'].insert(3,{'group_identifier':{'icon':'arsenal:module_ultime','name':'arsenal:itemGroup.name.bases'},'items':[tout[i] for i in ordre_['bases'] if i in tout]})
assert sorted(nm(i) for g in L0['groups'] for i in g['items'])==sorted(tout); ecrit(f,j)
for l_,b_,a_ in(('fr_FR','Arsenal : bases et entretien','Arsenal : avions, drones, caméras et commande'),('en_US','Arsenal: Bases','Arsenal: Aircraft, Drones, Cameras')):
    q=RP+f'texts/{l_}.lang'; t=[x for x in open(q).read().split('\n') if not x.startswith('arsenal:itemGroup.name.air=')]; open(q,'w').write('\n'.join([x for x in t if x]+[f'arsenal:itemGroup.name.bases={b_}',f'arsenal:itemGroup.name.air={a_}'])+'\n')
import caches36
def sans_caches(motif='*'):
    '''retire les faces noyées dans la matière : rien ne change à l'œil, il y a moins à dessiner'''
    E_=collections.defaultdict(set); mat={}
    for f in glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json'):
        d=next(v for k,v in lit(f).items() if k.startswith('minecraft:'))['description']
        for g in(d.get('geometry') or {}).values(): E_[g].update(v for v in d.get('textures',{}).values() if 'enchanted' not in v); mat[g]=mat.get(g,'')+' '.join(d.get('materials',{}).values())
    t=r=0
    for f in glob.glob(RP+f'models/entity/{motif}.geo.json'):
        j=lit(f); g=j['minecraft:geometry'][0]; i=g['description']['identifier']; tx=[RP+x+'.png' for x in E_[i] if os.path.exists(RP+x+'.png')]
        if not tx or re.search('blend|glass|translucent',mat.get(i,'').replace('entity_emissive_alpha','')) or any(z in f for z in('holo','ecran','verre','coeur')): continue
        im=None
        for x in tx:
            a=np.asarray(Image.open(x).convert('RGBA'))[...,3]; im=a if im is None else np.minimum(im,a) if im.shape==a.shape else im
        a,b=caches36.nettoie(g['bones'],im,im.shape[1]/g['description']['texture_width']); t+=a; r+=b; ecrit(f,j)
    print('faces cachées retirées',r,'sur',t)
import re
sans_caches(); exec(open(ROOT+'/neuf36_objets.py').read()); sans_caches('tenu_*')
# --- garde-fou : deux modèles ne peuvent plus jamais porter le même nom
_n=collections.Counter(g['description']['identifier'] for f in glob.glob(RP+'models/*/*.json') for g in lit(f)['minecraft:geometry']); assert max(_n.values())==1,[k for k,v in _n.items() if v>1]
