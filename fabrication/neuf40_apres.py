# ================================================================ v40 : missiles neufs, en vol et debout sur leurs lanceurs
import importlib, missiles40, copy; importlib.reload(missiles40.X); importlib.reload(missiles40)
import paires as _pa
_T=missiles40.tous(); _vieux=set()
_mer=[44,0,104]
for n,m in _T.items():
    missiles40.ecrire_(m,RP); finition34.jeu('textures/entity/arsenal/'+m.n,_mer); f=RP+f'entity/{n}.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']; _vieux|=set(d['textures'].values()); d['textures']={k:'textures/entity/arsenal/'+m.n for k in d['textures']}; d['geometry']={k:'geometry.arsenal.'+m.n for k in d['geometry']}
    ecrit(f,j); p=RP+f'models/entity/{m.n}.geo.json'; j=lit(p); j['minecraft:geometry'][0]['description'].update(visible_bounds_width=22,visible_bounds_height=22,visible_bounds_offset=[0,1,0]); ecrit(p,j)
NUM={11:'dague',13:'noisetier',14:'scalp',15:'iskander',16:'avangard',17:'sarmat',18:'brahmos',19:'dark_eagle',20:'m51'}
def _debout(ent,vis_,nums,k0,yb,piv,L=512):
    im={n:Image.open(RP+f'textures/entity/arsenal/{_T[n].n}.png').convert('RGBA') for n in ['balistique']+[NUM[v] for v in nums]}; pos={}; x=y=h=0
    for n in sorted(im,key=lambda n:(-im[n].width,-im[n].height)):
        if x+im[n].width>L: x=0; y+=h; h=0
        pos[n]=(x,y); x+=im[n].width; h=max(h,im[n].height)
    H=y+h; A=Image.new('RGBA',(L,H),(0,0,0,0)); [A.paste(im[n],pos[n]) for n in im]; nom=f'missiles40_{ent}'; A.save(RP+f'textures/entity/arsenal/{nom}.png'); finition34.jeu('textures/entity/arsenal/'+nom,_mer)
    B=[{'name':'racine','pivot':[0,0,0]}]; noms=[]
    def met(n,os_,b,k):
        q=max(c['origin'][2]+c['size'][2] for z in _T[n].B.values() for c in z['cubes']); cu=[]
        for z in os_:
            for c in _T[n].B[z]['cubes']:
                c=copy.deepcopy(c); T=lambda v:[v[0]*k,(v[1]-2.)*k+yb,(v[2]-q)*k]; c['origin']=T(c['origin']); c['size']=[s*k for s in c['size']]
                if 'pivot' in c: c['pivot']=T(c['pivot'])
                for u in c['uv'].values(): u['uv']=[u['uv'][0]+pos[n][0],u['uv'][1]+pos[n][1]]
                cu.append(c)
        B.append({'name':b,'parent':'racine','pivot':piv}); B.append({'name':'m_'+b,'parent':b,'pivot':[0,yb,0],'rotation':[-90,0,0],'cubes':cu}); noms.append(b)
    met('balistique',['corps'],'fusee',1.)
    for i in range(1,11): met('balistique',[f'n{i}'],f'n{i}',1.)
    for v in nums: met(NUM[v],[z for z in _T[NUM[v]].o if z!='racine'],f'n{v}',k0)
    ecrit(RP+f'models/entity/{nom}.geo.json',{'format_version':'1.16.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.'+nom,'texture_width':L,'texture_height':H,'visible_bounds_width':24,'visible_bounds_height':24,'visible_bounds_offset':[0,4,0]},'bones':B}]})
    f=RP+f'entity/{ent}.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']; d['geometry']['missiles']='geometry.arsenal.'+nom; d['textures']['missiles']='textures/entity/arsenal/'+nom; d['render_controllers'].append('controller.render.arsenal.'+nom); ecrit(f,j)
    vu=lambda e:f"q.property('arsenal:cache')<1&&({e})" if ent=='silo' else e; q="q.property('arsenal:missile')"
    V=[{'*':False}]; [V.append({z+b:vu(f'{q}>0&&{q}<11' if b=='fusee' else f'{q}=={b[1:]}')}) for b in noms for z in('','m_')]
    ecrit(RP+f'render_controllers/{nom}.json',{'format_version':'1.8.0','render_controllers':{'controller.render.arsenal.'+nom:{'geometry':'Geometry.missiles','materials':[{'*':'Material.default'}],'textures':['Texture.missiles'],'part_visibility':V}}})
    a=list(d['animations'].values())[0]; fa=next(f for f in glob.glob(RP+'animations/*.json') if a in lit(f)['animations']); g=lit(fa); O=g['animations'][a]['bones']
    for v in nums: O[f'n{v}']=copy.deepcopy(O['n1'])
    ecrit(fa,g); print(nom,L,H)
_debout('rampe',None,[11,14,15,18],.92,4.6,[0,3.6,5]); _debout('silo',None,[11,13,14,15,16,17,18,19,20],1.,3.4,[0,0,0])
_uti={t for f in glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json') for t in (lambda d:d['textures'].values())((lambda j:(j.get('minecraft:client_entity') or j.get('minecraft:attachable'))['description'])(lit(f)))}
for t in _vieux-_uti:
    for e in('.png','_mer.png','.texture_set.json'):
        if os.path.exists(RP+t+e): os.remove(RP+t+e)
# icônes de la barre d'objets : photographiées sur les nouveaux modèles
import rendu as _R; importlib.reload(_R)
def _icone(n,geo_,tex,d,cache=(),r=38.,t=64):
    I=[]
    for fond in((0,0,0),(255,255,255)):
        S=_R.Scene(); S.lumiere(set(),{}); S.lu=lambda k:1.12; _R.GEO.clear(); _R.entite(S,geo_,(0,0,0),tex,em=False,os_=lambda b:b not in cache and not(cache==('n',) )); P=np.array(S.Q)[:,:12].reshape(-1,3); a,b=P.min(0),P.max(0); c=(a+b)/2; R=np.linalg.norm(b-a)/2; v=np.array(d,float); v/=np.linalg.norm(v); S.photo(tuple(c+v*R*4.2),tuple(c),'/tmp/ic.png',size=(224,224),fov=28,ss=2,fond=fond); I.append(np.array(Image.open('/tmp/ic.png').convert('RGB')).astype(float))
    al=np.clip(1-(I[1]-I[0]).mean(-1)/255,0,1); c=np.where(al[...,None]>.02,I[0]/np.maximum(al[...,None],.02),0); im=Image.fromarray(np.dstack([np.clip(c,0,255),al*255]).astype(np.uint8),'RGBA').rotate(r,expand=True,resample=Image.BICUBIC); im=im.crop(im.getbbox()); s=max(im.size); q=Image.new('RGBA',(s,s),(0,0,0,0)); q.paste(im,((s-im.width)//2,(s-im.height)//2)); q.resize((t,t),Image.LANCZOS).save(RP+f'textures/items/arsenal/{n}.png')
for n,g in(('camion_zircon','camion_bastion'),('camion_lourd','camion_geant')): _icone(n,g,RP+f'textures/entity/arsenal/{g}_olive.png',(1.,.62,1.25),('lampe_r','lampe_v'),0.)
for n in NUM.values(): _icone('m_'+n,_T[n].n,RP+f'textures/entity/arsenal/{_T[n].n}.png',(1.6,.7,-.2))
_icone('m_zircon',_T['zircon'].n,RP+f"textures/entity/arsenal/{_T['zircon'].n}.png",(1.6,.7,-.2))
for i,n in enumerate(('explosif','incendiaire','gaz','fragment','bunker','iem','lourd','nucleaire','hypersonique','multiple'),1): _icone('m_'+n,_T['balistique'].n,RP+f"textures/entity/arsenal/{_T['balistique'].n}.png",(1.6,.7,-.2),tuple(f'n{k}' for k in range(1,11) if k!=i))
