# ================================================================ v44 : artillerie, filets anti-drones
import importlib, camions40, chars44, artil44, pieces44
for _m in(camions40,chars44,artil44,pieces44): importlib.reload(_m)
from artil44 import Char, Mod as _Mod
_q=lambda n:f"q.property('arsenal:{n}')"
def _lisse(v,n,*_): return[f"v.{v}={_q(n)};"] # la valeur du serveur, telle quelle : aucune mémoire côté affichage
_angle=_lisse
EA=lit(FE); _BL=lit(BP+'blocks/camion_zircon.json'); _IT=lit(BP+'items/camion_lourd.json'); _TX=lit(RP+'textures/item_texture.json'); _TR=lit(RP+'textures/terrain_texture.json'); _BJ=lit(RP+'blocks.json'); _GB=None
for f in glob.glob(RP+'models/**/*.json',recursive=True):
    if '"geometry.arsenal.camion_zircon"' in open(f).read(): _GB=lit(f)
def _entite44(nom,geo,anim,pre,props,vis=None,tex=None,scale='1.0'):
    entite_(nom,geo,anim,pre,scale=scale,vis=vis,tex=tex); j=lit(BP+f'entities/{nom}.json'); j['minecraft:entity']['description']['properties']={'arsenal:'+k:{'type':'float' if isinstance(a,float) else 'int','range':[a,b],'default':c,'client_sync':True} for k,(a,b,c) in props.items()}
    m=j['minecraft:entity']['components']; r=lit(BP+'entities/porte_zircon.json')['minecraft:entity']['components']; j['minecraft:entity']['components']=json.loads(json.dumps(r)); ecrit(BP+f'entities/{nom}.json',j)
for _n,_F in pieces44.F.items():
    _m=artil44.TOUTES[_n](); artil44.livrer(_m,RP); _e='piece_art_'+_n; _os=list(_m.B); _f=pieces44.mesures(_n)
    _P={'cap':(-180.,180.,0.),'dep':(0.,1.,0.),'tour':(-180.,180.,0.),'site':(-10.,90.,2.),'rec':(0.,1.,0.),'chg':(0.,1.,1.),'tubes':(0,40,0),'neuf':(0,1,0),'hs':(0,1,0),'alerte':(0,2,0),'cache':(0,1,0)}
    _pre=[*_angle('ca','cap'),*_angle('to','tour'),*_lisse('de','dep','10.0','0.08'),*_lisse('si','site','12.0','2.5'),*_lisse('re','rec','26.0','0.6'),*_lisse('cg','chg','14.0','0.12'),
      "v.des=v.de*v.de*(3.0-2.0*v.de);",f"v.nf={_q('neuf')}>0.5?math.clamp(q.life_time/1.5,0.0,1.0):1.0;","v.nf=v.nf*v.nf*(3.0-2.0*v.nf);",
      f"v.vb={_q('alerte')}>1.5?math.sin(q.life_time*2300.0)*0.05:0.0;","v.ou=math.clamp(v.cg<0.5?(v.cg-0.12)*9.0:(0.92-v.cg)*9.0,0.0,1.0);","v.am=math.clamp((v.cg-0.3)*4.0,0.0,1.0)*(v.cg<0.86?1.0:math.clamp((1.0-v.cg)*7.0,0.0,1.0));"]
    _g=_F['cal']/155.; _rec=round({75:20,122:13,152:15,155:15,203:26,420:18}.get(_F['cal'],15),1) if _F['t']=='c' else 1.5; _sec=round(1.6*min(2.2,_g),2)
    _O={'racine':{'position':['v.vb',f'v.vb-v.re*{_sec*.35:.2f}',f'v.re*{_sec*.8:.2f}'],'rotation':[f'v.re*{_sec*.55:.2f}','v.ca',0.0],'scale':['0.5+0.5*v.nf']*3},'tourelle':{'rotation':[0.0,'v.to',0.0]},'canon':{'rotation':['-v.si',0.0,0.0]},'recul':{'position':[0.0,0.0,f'v.re*{_rec}']}}
    if 'culasse' in _os: _O['culasse']={'rotation':[0.0,'v.ou*-104.0',0.0]}
    if 'beche' in _os: _O['beche']={'rotation':['(1.0-v.des)*-104.0' if _n!='x' else 0.0,0.0,0.0]}
    if 'chargeur' in _os: _O['chargeur']={'rotation':[0.0,'v.am*46.0',0.0],'position':[0.0,'v.am*5.0','v.am*-7.0'],'scale':'v.cg>0.86&&v.cg<0.95?0.0:1.0'} if _n=='pion' else {'rotation':[0.0,'v.am*52.0',0.0],'position':[0.0,'v.am*4.0',0.0]}
    for b in _os:
        s=1 if b.endswith('d') else -1
        if b.startswith('fleche_'): _O[b]={'rotation':[0.0,f'{s}.0*(-2.0+v.des*{16 if _n=="m777" else 0}.0)',0.0]}
        elif b.startswith('avant_'): _O[b]={'rotation':[f'(1.0-v.des)*-86.0',0.0,0.0]}
        elif b.startswith('jambe') and b!='jambe0': k=1 if b=='jambe1' else -1; _O[b]={'rotation':[0.0,f'(1.0-v.des)*{k*112}.0',0.0]}
        elif b.startswith('pied0') and len(b)>5: _O[b]={'position':[0.0,'(1.0-v.des)*8.5',0.0]}
        elif b.startswith('roue'): _O[b]={'rotation':[f'v.ca*{4.5 if s>0 else -4.5}',0.0,0.0]}
        elif b=='tele' : pass
    _vis=[{'*':True},{'lampe_a':f"{_q('alerte')}>1.5&&math.mod(q.life_time*2.2,1.0)<0.5"}]; _gr=_f.get('gr',0)
    if _gr: _vis+=[{f'r{i}':f"{_q('tubes')}>{_F['sal']-int((i+1)*_F['sal']/_gr)}"} for i in range(_gr)]
    if 'lampe_a' not in _os: _vis=[v for v in _vis if 'lampe_a' not in v]
    _entite44(_e,_m.n,{'loop':True,'bones':_O},_pre,_P,_vis,_m.n+'_usine')
    # bloc, objet, icône, recette
    _b=json.loads(json.dumps(_BL).replace('camion_zircon','art_'+_n)); ecrit(BP+f'blocks/art_{_n}.json',_b)
    for g in glob.glob(RP+'models/**/*.json',recursive=True):
        if '"geometry.arsenal.camion_zircon"' in open(g).read() and 'art_' not in g: _j=json.loads(open(g).read().replace('geometry.arsenal.camion_zircon"','geometry.arsenal.art_'+_n+'"')); _j['minecraft:geometry']=[x for x in _j['minecraft:geometry'] if x['description']['identifier'].endswith('art_'+_n)]; ecrit(os.path.dirname(g)+f'/art_{_n}.geo.json',_j); break
    _TR['texture_data']['arsenal_art_'+_n]=json.loads(json.dumps(_TR['texture_data']['arsenal_camion_zircon'])); _BJ['arsenal:art_'+_n]={'sound':'metal'}
    ecrit(BP+f'items/art_{_n}.json',json.loads(json.dumps(_IT).replace('camion_lourd','art_'+_n))); _TX['texture_data']['arsenal_art_'+_n]={'textures':'textures/items/arsenal/art_'+_n}
    langue(f"item.arsenal:art_{_n}={_F['n']}"); langue(f"tile.arsenal:art_{_n}.name={_F['n']}")
    recette('art_'+_n,1,[('arsenal:piece',9),]) if False else None
ecrit(RP+'textures/terrain_texture.json',_TR); ecrit(RP+'blocks.json',_BJ)
# ---- la caisse d'obus
_TX['texture_data']['arsenal_obus_artillerie']={'textures':'textures/items/arsenal/obus_artillerie'}; _j=json.loads(json.dumps(_IT).replace('camion_lourd','obus_artillerie')); _j['minecraft:item']['components'].pop('minecraft:block_placer'); _j['minecraft:item']['components']['minecraft:max_stack_size']=64; ecrit(BP+'items/obus_artillerie.json',_j); langue("item.arsenal:obus_artillerie=Obus et roquettes d'artillerie")
ecrit(RP+'textures/item_texture.json',_TX)
# ---- recettes : l'établi du jeu, et l'établi d'armurier
_PC='arsenal:piece'; _FE='minecraft:iron_ingot'
def _rec(nom,n,ing): ecrit(f'{BP}recipes/{nom}.json',{'format_version':'1.21.0','minecraft:recipe_shapeless':{'description':{'identifier':'arsenal:'+nom},'tags':['crafting_table'],'ingredients':[{'item':i,'count':c} for i,c in ing],'unlock':[{'item':ing[0][0]}],'result':{'item':'arsenal:'+nom,'count':n}}})
_rec('obus_artillerie',8,[(_FE,4),('minecraft:gunpowder',4)])
_ANC=('canon75','bertha','katioucha','d30')
for _n in pieces44.F: _rec('art_'+_n,1,[(_PC,4 if _n in _ANC else 6),('minecraft:iron_block',2)])
# ---- obus et roquette en vol
def _projectile(n,roquette):
    m=Char(n,'russe' if roquette else 'olivedrab'); m.d=5.; m.W=256; m.os('racine',None,(0,0,0)); m.os('corps','racine',(0,0,0))
    if roquette: m.cyl('corps',0,0,-14,1.5,26,'peint','z',7); m.cyl('corps',0,0,-19,1.15,5,'c:120,64,48','z',6); m.cyl('corps',0,0,-21.6,.6,2.6,'acier','z',5); m.cyl('corps',0,0,12,1.2,1,'noir','z',6,'noir:rond'); [m.c('corps',0,1.4,7,.25,2.4,5,'peint2',(0,0,a),(0,0,0),cle='ail') for a in(0,90,180,270)]; [m.cyl('corps',0,0,z,1.56,.5,'noir','z',7,cle='bag') for z in(-9,2)]
    else: m.cyl('corps',0,0,-3,1.3,8.4,'peint','z',8); m.cyl('corps',0,0,-6,1.02,3,'peint','z',7); m.cyl('corps',0,0,-8.2,.66,2.2,'peint','z',6); m.cyl('corps',0,0,-9.6,.3,1.4,'c:176,150,84','z',5); m.cyl('corps',0,0,3.2,1.38,.8,'c:176,112,62','z',8); m.cyl('corps',0,0,-3.4,1.33,.5,'c:190,168,70','z',8)
    m.liv='russe' if roquette else 'olivedrab'; m.ch=[]; artil44.livrer(m,RP); return m
for _n,_r in(('obus_art',False),('roquette_art',True)):
    _m=_projectile(_n,_r); _entite44(_n,_m.n,{'loop':True,'bones':{'racine':{'rotation':['v.pi',0.0,0.0]},'corps':{'rotation':[0.0,0.0,'q.life_time*%d.0'%(420 if _r else 1500)]}}},["v.pi=(q.target_x_rotation==0.0&&q.life_time<1.0)?-90.0:q.target_x_rotation;"],{'pitch':(-90,90,-90),'taille':(.4,5.,1.)},None,_m.n+'_usine',scale=_q('taille')+('*0.9' if _r else '*0.62'))
# ---- le grand filet : mailles nouées, bandes de toile, câbles et mâts haubanés
def _toile(r,G,trou=0):
    a=np.zeros((G,G,4)); y,x=np.mgrid[0:G,0:G]; p=G/12.; dx=np.abs(np.mod(x+(np.sin(y/G*6.283*2)*1.2)+p/2,p)-p/2); dy=np.abs(np.mod(y+(np.sin(x/G*6.283*2)*1.2)+p/2,p)-p/2); f=(dx<.62)|(dy<.62); n=(dx<1.5)&(dy<1.5); a[f]=(62,66,52,255); a[n]=(44,47,38,255)
    for k in range(26): # lanières de camouflage prises dans les mailles
        cx,cy=r.random(2)*G; L=r.uniform(7,19); w=r.uniform(1.6,3.4); t=r.random()*3.14; u=(x-cx+G/2)%G-G/2; v=(y-cy+G/2)%G-G/2; b=u*np.cos(t)+v*np.sin(t); c=-u*np.sin(t)+v*np.cos(t)+np.sin(b*.45)*1.6; m=(np.abs(b)<L/2)&(np.abs(c)<w*(1-.4*np.abs(b)/(L/2))); col=np.array([(84,92,58),(104,98,66),(60,72,48),(118,108,78)][k%4]); a[m,:3]=col*(1+.16*np.sin(b[m]*1.1)[:,None]); a[m,3]=255
    a[...,:3]*=(1+r.normal(0,.05,(G,G)))[...,None]; return a
_r=np.random.default_rng(44); _S=96; _I=np.zeros((256,384,4)); 
for i in range(3): _I[0:_S,i*_S:(i+1)*_S]=_toile(_r,_S)
for i in range(3): # lambeaux : la même toile, bord arraché
    t=_toile(_r,_S); y,x=np.mgrid[0:_S,0:_S]; b=52+np.sin(x*.31+i)*11+np.sin(x*.83+i*2)*8+_r.normal(0,3,(_S,_S)); t[y>b]=0; _I[_S:2*_S,i*_S:(i+1)*_S]=t
_v=_I[2*_S:]; _x=np.arange(384); _v[:24]=(98,102,94,255); _v[:24]*=(1-.35*np.abs(np.arange(24)-11.5)/12)[:,None,None]**[1]; _v[:24,::48,:3]*=.5; _v[:24,2::48,:3]*=1.25; _v[24:36]=(52,54,52,255); _v[24:36,::6,:3]*=.6; _v[36:52]=(120,116,100,255); _v[36:52,:,:3]*=(1+_r.normal(0,.06,(16,384)))[...,None]; _v[...,3]=np.where(_v[...,3]>0,255,0)
os.makedirs(RP+'textures/entity/arsenal',exist_ok=True); Image.fromarray(np.clip(_I,0,255).astype(np.uint8),'RGBA').save(RP+'textures/entity/arsenal/filet_haut.png')
def _face(x,y,w,h): return {'uv':[x,y],'uv_size':[w,h]}
def _cu(o,s,uv,rot=None,piv=None):
    c={'origin':[round(float(v),3) for v in o],'size':[round(float(v),3) for v in s],'uv':uv}
    if rot: c['rotation']=list(map(float,rot)); c['pivot']=list(map(float,piv))
    return c
_mat=lambda L:{f:_face(0,192,L,24) for f in('north','south','east','west')}|{'up':_face(0,193,10,10),'down':_face(0,193,10,10)}
_cab=lambda :{f:_face(0,217,300,10) for f in('north','south','east','west','up','down')}
_bo=[{'name':'racine','pivot':[0,0,0]},{'name':'cadre','parent':'racine','pivot':[0,0,0],'cubes':[]},{'name':'nappe','parent':'racine','pivot':[0,0,-72],'cubes':[_cu((-71,-3.4,-73.6),(142,3.2,3.2),{f:_face(0,228,280,14) for f in('north','south','up','down','east','west')})]}]
for a in(0,1,2,3): # câbles de bord
    _bo[1]['cubes'].append(_cu((-72,-.5,-72.4) if a==0 else (-72,-.5,71.6) if a==1 else (-72.4,-.5,-72) if a==2 else (71.6,-.5,-72),(144,.8,.8) if a<2 else (.8,.8,144),_cab()))
for i in range(3):
    for k in range(3):
        n=i*3+k; x,z=-72+i*48,-72+k*48; h=-2.6 if n==4 else -1.8 if n%2 else -1.0; _bo.append({'name':f't{n}','parent':'nappe','pivot':[x+24,h,z+24],'cubes':[_cu((x,h,z),(48,0,48),{'up':_face((n%3)*96,0,96,96),'down':_face((n%3)*96,0,96,96)})]})
        ix,iz=(1 if i==0 else -1 if i==2 else 0),(1 if k==0 else -1 if k==2 else 0)
for j,(n,x,z) in enumerate(((4,-24,-24),(4,-24,24),(1,-72,24),(3,-24,-72),(5,-24,24),(7,24,24),(0,-72,-24),(8,24,24))): _bo.append({'name':f'l{j}','parent':'nappe','pivot':[x+24,-2,z],'cubes':[_cu((x,-50,z),(48,48,0),{f:_face((j%3)*96,96,96,96) for f in('north','south')})]})
for i,(a,b) in enumerate(((-1,-1),(1,-1),(1,1),(-1,1))):
    x,z=a*72,b*-72; _bo+= [{'name':f'p{i}','parent':'racine','pivot':[x,0,z],'cubes':[_cu((x-1.7,-250,z-1.7),(3.4,254,3.4),_mat(380)),_cu((x-2.6,1,z-2.6),(5.2,2,5.2),_mat(10)),_cu((x-.35,-162,z-.35),(.7,162,.7),_cab(),(0,0,a*22),(x,0,z)),_cu((x-.35,-162,z-.35),(.7,162,.7),_cab(),(b*22,0,0),(x,0,z))]}]
# les côtés : un rideau de mailles du bord jusqu'au sol, sur chaque bord extérieur (0 : -x, 1 : +x, 2 : -z, 3 : +z, axes du monde)
for i in range(4):
    Q={'':[],'b':[],'d':[]}
    for a in range(3):
        for h in range(5):
            y0=-48*(h+1) if h<3 else (-160 if h==3 else -208); H_=48 if h<3 else 16 if h==3 else 48; u=-72+a*48; T=_face(((a+h)%3)*96,0,96,H_*2); o=(-72 if i==0 else 72,y0,u) if i<2 else (u,y0,72 if i==2 else -72); Q['b' if h in(1,2) and a==1 else 'd' if h==4 else ''].append(_cu(o,(0,H_,48) if i<2 else (48,H_,0),{f:T for f in(('east','west') if i<2 else ('north','south'))}))
    _bo+= [{'name':f'c{i}{k}','parent':'racine','pivot':[0,0,0],'cubes':v} for k,v in Q.items()]
ecrit(RP+'models/entity/filet_haut.geo.json',{'format_version':'1.16.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.filet_haut','texture_width':384,'texture_height':256,'visible_bounds_width':14,'visible_bounds_height':30,'visible_bounds_offset':[0,-6,0]},'bones':_bo}]})
_ht="(math.sin(q.life_time*42.0+v.ph)*0.9+math.sin(q.life_time*71.0+v.ph*2.0)*0.5)"; _A={'racine':{'scale':[1.0,1.0,1.0]},'nappe':{'scale':[1.0,1.0,'1.0-0.95*v.ov'],'position':[0.0,'v.ov*-1.5',0.0]}}
for n in range(9): _A[f't{n}']={'position':[0.0,f'{_ht}*{1.4 if n==4 else .8 if n%2 else .3}+v.sec*{-14 if n==4 else -8 if n%2 else -4}.0',0.0]}
for j in range(8): _A[f'l{j}']={'rotation':[f'math.sin(q.life_time*{58+j*7}.0+{j*50}.0)*9.0+v.sec*30.0',f'{(0,90,45,0,120,20,70,150)[j]}.0',0.0]}
for i in range(4): _A[f'p{i}']={'scale':[1.0,'1.0' ,1.0]}
_pre=[*_lisse('ov','ouv','14.0','0.16'),f"v.ck={_q('choc')};","v.tc=(v.ck!=(v.cz??v.ck))?q.life_time:(v.tc??-9.0);","v.cz=v.ck;","v.sec=q.life_time-v.tc<1.6?math.exp(-(q.life_time-v.tc)*3.4)*math.sin((q.life_time-v.tc)*900.0):0.0;",f"v.ph={_q('cot')}*47.0+{_q('pot')}*23.0;"]
_tr=_q('trou'); _pt=_q('pot'); _vis=[{'*':True},*[{f't{n}':f'{_tr}<{lim}&&v.ov<0.95'} for n,lim in((4,1),(1,2),(3,2),(5,3),(7,3),(0,3),(8,3),(2,3))],*[{f'l{j}':f'{_tr}>{(0,0,1,1,2,2,2,2)[j]}&&v.ov<0.5'} for j in range(8)],*[{f'p{i}':f'math.mod(math.floor({_pt}/{1<<i}.0),2.0)>0.5'} for i in range(4)],*[{f'c{i}{k}':f"math.mod(math.floor({_q('cot')}/{1<<i}.0),2.0)>0.5&&{_tr}<{2 if k=='b' else 3}"+(f"&&{_q('bas')}>11" if k=='d' else '')} for i in range(4) for k in('','b','d')]]
_entite44('filet_haut','filet_haut',{'loop':True,'bones':_A},_pre,{'ouv':(0.,1.,1.),'trou':(0,3,0),'choc':(0,7,0),'pot':(0,15,0),'bas':(0,20,10),'cot':(0,15,0)},_vis)
ecrit(FE,EA)
# ---- catalogue et sons
_f=BP+'item_catalog/crafting_item_catalog.json'; _j=lit(_f); _c=_j['minecraft:crafting_items_catalog']['categories'][0]['groups']; _k=next(i for i,g in enumerate(_c) if 'arsenal:lrm' in g['items']); _c.insert(_k+1,{'group_identifier':{'icon':'arsenal:art_caesar','name':'arsenal:itemGroup.name.artillerie'},'items':['arsenal:obus_artillerie',*['arsenal:art_'+n for n in pieces44.F]]}); ecrit(_f,_j); langue('arsenal:itemGroup.name.artillerie=Artillerie')
_p=RP+'sounds/sound_definitions.json'; _j=lit(_p); _d=_j['sound_definitions']
for _n,_k in json.load(open(ROOT+'/sons44.json')).items():
    _o=json.loads(json.dumps(_d['arsenal.lrm_tir' if _n not in('art_culasse_main','art_tourelle') else 'arsenal.servo'])); _o['sounds']=[{'name':f'sounds/arsenal/{_n}_{_i}','load_on_low_memory':True} for _i in range(_k)]; _d['arsenal.'+_n]=_o
    for _i in range(_k): shutil.copy(ROOT+f'/sons/{_n}_{_i}.ogg',RP+f'sounds/arsenal/{_n}_{_i}.ogg')
ecrit(_p,_j); print('v44 : artillerie et filets,',len(pieces44.F),'pièces')
