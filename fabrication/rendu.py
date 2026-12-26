"""Rendu façon Minecraft des bases : lumière par diffusion de bloc en bloc, occlusion, textures et modèles réels du pack."""
import numpy as np, ctypes, json, glob, os, sys, collections
from PIL import Image
ROOT='/opt/arsenal/fabrication'; RP=ROOT+'/out/Arsenal_RP'; VAN='/opt/arsenal/fabrication/vanille/'
lib=ctypes.CDLL(ROOT+'/rast.so')
class Tex:
    def __init__(s): s.d=[]; s.i={}; s.off=[]; s.w=[]; s.h=[]; s.n=0
    def add(s,key,im=None):
        if key in s.i: return s.i[key]
        if im is None:
            f=key if key.startswith('/') else (VAN+key[2:]+'.png' if key.startswith('v:') else f'{RP}/textures/blocks/arsenal/{key}.png'); im=Image.open(f).convert('RGBA'); im=im.crop((0,0,im.width,im.width)) if '/blocks/' in f and im.height>=im.width*2 else im
        a=np.array(im); s.i[key]=len(s.off); s.off.append(s.n); s.h.append(a.shape[0]); s.w.append(a.shape[1]); s.d.append(a.ravel()); s.n+=a.size; return s.i[key]
FACES={'up':((0,1,0),[(0,1,0),(1,1,0),(1,1,1),(0,1,1)]),'down':((0,-1,0),[(0,0,1),(1,0,1),(1,0,0),(0,0,0)]),'north':((0,0,-1),[(1,1,0),(0,1,0),(0,0,0),(1,0,0)]),'south':((0,0,1),[(0,1,1),(1,1,1),(1,0,1),(0,0,1)]),'west':((-1,0,0),[(0,1,0),(0,1,1),(0,0,1),(0,0,0)]),'east':((1,0,0),[(1,1,1),(1,1,0),(1,0,0),(1,0,1)])}
DIM={'up':1.,'down':.55,'north':.8,'south':.8,'east':.65,'west':.65}
LUM={'plafond_lum':15,'plafond_rouge':13,'dalle_lum':9,'lisere':7,'pupitre':9,'baie':5,'table_holo':10,'reacteur':14,'etabli':9}
def Rx(r):   # rotation d'un cube de géométrie Bedrock (repère du fichier : x retourné ; vérifié sur la parabole de la photo v38 et les pattes de l araignée de Mojang)
    x,y,z=np.radians([-r[0],r[1],-r[2]]); cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
def geoquads(cubes,TW,TH_,ent=False):
    """quads d'une liste de cubes Bedrock : [(4x3), uv 4x2, face, matière]"""
    out=[]
    for c in cubes:
        o=np.array(c['origin'],float); s=np.array(c['size'],float)
        for f,uv in c['uv'].items():
            n,q=FACES[f]; P=np.array(q,float)*s+o; u,v=uv['uv']; w,h=uv['uv_size']; T=np.array([(u,v),(u+w,v),(u+w,v+h),(u,v+h)],float)
            if ent: T=T[[1,0,3,2]] if f not in('up','down') else T[[3,2,1,0]]   # repère des entités : x du fichier va vers la droite du spectateur
            if 'rotation' in c: pv=np.array(c.get('pivot',o+s/2),float); P=(P-pv)@Rx(c['rotation']).T+pv
            out.append((P,T,f,uv.get('material_instance')))
    return out
class Scene:
    def __init__(s): s.q={}; s.T=Tex(); s.Q=[]; s.L={}
    def lumiere(s,plein,lum,ciel=None):
        todo=collections.deque(); L={}
        for k,v in lum.items(): L[k]=v; todo.append(k)
        while todo:
            k=todo.popleft(); v=L[k]-1
            if v<=0: continue
            for a,b,c in((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)):
                n=(k[0]+a,k[1]+b,k[2]+c)
                if n in plein or L.get(n,0)>=v: continue
                L[n]=v; todo.append(n)
        s.L=L; s.plein=plein
    def lu(s,k): v=s.L.get(k,0)/15; return .06+.94*(v/(4-3*v)) if v>0 else .06
    def sommet(s,p,nm):   # lumière douce et occlusion au sommet, comme le jeu
        t=0; n=0; p=np.array(p); o=p+np.array(nm)*.5
        ax=[i for i in range(3) if nm[i]==0]
        for a in(-.5,.5):
            for b in(-.5,.5):
                c=o.copy(); c[ax[0]]+=a; c[ax[1]]+=b; k=tuple(np.floor(c).astype(int)); n+=1; t+=.18*s.lu(k) if k in s.plein else s.lu(k)
        return t/n
    def add(s,P,uv,li,tex,mode=0): s.Q.append(np.concatenate([np.asarray(P,float).ravel(),np.asarray(uv,float).ravel(),np.asarray(li,float).ravel(),[tex,mode]]))
    def cube(s,k,tx,em=0,mode=0,cull=None):
        for f,(n,q) in FACES.items():
            nb=(k[0]+n[0],k[1]+n[1],k[2]+n[2])
            if nb in s.plein or (cull and s.q.get(nb)==cull): continue
            t=s.T.add(tx[f] if isinstance(tx,dict) else tx); P=np.array(q,float)+k; w,h=s.T.w[t],s.T.h[t]
            li=[1.08]*4 if em else [s.sommet(p,n)*DIM[f] for p in P]
            s.add(P,[(0,0),(w,0),(w,h),(0,h)],li,t,mode)
    def modele(s,quads,k,yaw=0,tex=None,ech=1/16,em=(),mode=0,lum=None):
        a=np.radians(yaw); M=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); b=s.lu(tuple(int(np.floor(v)) for v in k)) if lum is None else lum; o=np.array(k,float)+(.5,0,.5)
        for P,uv,f,mi in quads:
            t=s.T.add(tex(mi) if callable(tex) else tex); s.add((P*ech)@M.T+o,uv,[1.1 if mi in em else b*DIM[f]]*4,t,mode(mi) if callable(mode) else mode)
    def photo(s,eye,at,out,size=(1280,720),fov=70,ss=2,fond=(0,0,0)):
        W,H=size[0]*ss,size[1]*ss; e=np.array(eye,np.float32); f=np.array(at,float)-eye; f/=np.linalg.norm(f); r=np.cross(f,(0,1,0)); r/=np.linalg.norm(r); u=np.cross(r,f)
        cam=np.concatenate([e,r,u,f]).astype(np.float32); Q=np.ascontiguousarray(np.array(s.Q,np.float32)); img=np.zeros((H,W,3),np.float32)+np.array(fond,np.float32); zb=np.full((H,W),1e9,np.float32); tx=np.concatenate(s.T.d).astype(np.uint8); p=lambda a,t:a.ctypes.data_as(ctypes.POINTER(t))
        off,tw,th=(np.array(v,np.int32) for v in(s.T.off,s.T.w,s.T.h)); F=H/2/np.tan(np.radians(fov/2))
        for ps in(0,1): lib.rast(len(Q),p(Q,ctypes.c_float),p(tx,ctypes.c_ubyte),p(off,ctypes.c_int),p(tw,ctypes.c_int),p(th,ctypes.c_int),p(cam,ctypes.c_float),ctypes.c_float(F),W,H,p(img,ctypes.c_float),p(zb,ctypes.c_float),ps)
        img=np.clip(img,0,255).reshape(size[1],ss,size[0],ss,3).mean((1,3)); g=np.clip((img/255)**.76*1.02,0,1)*255; Image.fromarray(g.astype(np.uint8)).save(out,quality=90); return out
GEO={}
def geo(n):
    if n not in GEO and n.startswith("u."):
        for f in glob.glob(f"{RP}/models/entity/u_{n.split(chr(46))[1]}_*.geo.json"):
            for g in json.load(open(f))["minecraft:geometry"]: GEO[g["description"]["identifier"].replace("geometry.arsenal.","")]=g
    if n not in GEO and n.startswith('sec.'):
        for g in json.load(open(f'{RP}/models/entity/sec_{n.split(".")[1]}.geo.json'))['minecraft:geometry']: GEO[g['description']['identifier'].replace('geometry.arsenal.','')]=g
    if n not in GEO:
        for d in('blocks','entity'):
            f=f'{RP}/models/{d}/{n}.geo.json'
            if os.path.exists(f): GEO[n]=json.load(open(f))['minecraft:geometry'][0]; break
    return GEO[n]
def bloc_quads(n): g=geo(n); return [x for b in g['bones'] if b.get('cubes') for x in geoquads(b['cubes'],0,0)]
YAWL={(0,-1):0,(0,1):180,(1,0):-90,(-1,0):90}   # la face avant (nord) tournée vers le sens voulu
RESEAU=lambda mi:{'gaine':'res_gaine','jaune':'res_jaune','bleu':'res_bleu','orange':'res_orange','voyant':'res_voyant',None:'sombre','*':'sombre'}.get(mi,mi)
def bras_vus(K,m): # un bout de ligne traverse tout le bloc, un coude garde ses deux bras
    o=[k for k in range(4) if m>>k&1]; l={'nesw'[k] for k in o}; l|=({'nesw'[(o[0]+2)%4]} if len(o)==1 and K<2 else set()); return l|({'t'} if K==2 and len(o)==1 else set())
def quads_os(n,vus):
    out=[]
    for b in geo(n)['bones']:
        if b['name']!='c' and b['name'] not in vus: continue
        R=Rx(b.get('rotation',(0,0,0))); out+=[((P)@R.T,*r) for P,*r in geoquads(b['cubes'],0,0)]
    return out
def de34(x,y,z):
    M=0xffffffff; h=((x*374761393)&M)^((y*668265263)&M)^((z*1274126177)&M); h=((h^(h>>13))*1103515245)&M; return ((h^(h>>16))&M)/4294967296
def dessin34(n,k):
    x,y,z=k; h=de34(x,y,z); g=de34(x>>1,y,z>>1)
    if n=='panneau': return 0 if h<.66 else 1 if h<.8 else 2 if h<.91 else 3
    if n=='dalle': return 2 if g>.93 else 1 if g>.84 else 3 if h>.88 else 0
    if n=='plafond': return 1 if z%6==0 else 2 if h>.8 else 0
    if n=='soubassement': return 0 if (x+z)%3==0 else 1
    if n=='lisere': return int(np.floor(-y/6))&3
    return 0
AMB34=[0,0,2,1,3,1,0,1,2,3,2,2]
def theme34(p,n,k,th):
    if th or not hasattr(p,'et') or n.startswith('plafond') or n=='porte' or k[1]>=0: return th
    return next((AMB34[i] for i,e in enumerate(p.et) if k[1]>=e['s']),2)
def base(plan,theme=0,garde=lambda x,y,z:True,machines=True,monde=False):
    import plans; p=plans.PLANS[plan]; LEG=plans.LEG; S=Scene(); q={k:v for k,v in p.q.items() if v!='A' and garde(*k)}
    if monde: q={(-x,y,z):v for (x,y,z),v in q.items()}; LEG={k:[v[0],(-v[1][0],v[1][1]) if len(v)>1 and v[1] else None,*v[2:]] for k,v in LEG.items()}; S.q=q
    NONP=set('hvG()[]rszxo^~OB')|{chr(0xC0+i) for i in range(20)}|{'R','þ','ƒ','π'}|{chr(0x400+i) for i in range(48)}
    plein={k for k,v in q.items() if v not in NONP}; lum={}
    for k,v in q.items():
        n=LEG.get(v,[''])[0]
        if n in LUM: lum[k]=LUM[n]
        if v=='T': lum[k]=9
    for m,x,y,z,_ in p.mach: lum[(-x if monde else x,y,z)]=10 if m=='table_holo' else 5
    S.lumiere(plein,lum)
    VT={'g':{'up':'v:grass_carried','down':'v:dirt',**{f:'v:grass_side_carried' for f in('north','south','east','west')}},'t':'v:dirt','X':{'up':'v:reinforced_deepslate_top','down':'v:reinforced_deepslate_bottom',**{f:'v:reinforced_deepslate_side' for f in('north','south','east','west')}},'Y':'v:concrete_yellow','K':'v:concrete_black','b':'v:shulker_top_silver','T':'metal','E':'v:equipe','W':'v:lanterne','B':'v:iron_bars','P':'v:stone_slab_top','_':'v:stone_slab_top','µ':'v:magma','¤':'v:noire'}
    for nm,c,a in(('equipe',(44,70,160),6),('lanterne',(190,225,215),30),('magma',(205,86,24),70),('noire',(38,34,38),14)):
        r_=np.random.default_rng(4); z=np.clip(np.array(c)[None,None]+r_.normal(0,a,(16,16,1))*(1,.8,.5),0,255); S.T.add('v:'+nm,Image.fromarray(np.dstack([z,np.full((16,16),255)]).astype(np.uint8),'RGBA'))
    for k,v in q.items():
        if ord(v)>=0x100 and ord(v)<0x110: v='E' if (ord(v)-0x100)&1 else 'n'
        if v=='O': continue
        if v in VT: S.cube(k,VT[v]); continue
        if v=='h': S.modele([(np.array([(-8,16,-7.4),(8,16,-7.4),(8,0,-7.4),(-8,0,-7.4)],float),[(0,0),(16,0),(16,16),(0,16)],'north',None)],k,0,'v:ladder'); continue
        if 0x400<=ord(v)<0x430:
            K_,m_=divmod(ord(v)-0x400,16); vus=bras_vus(K_,m_); n=('cable_courant','cable_air','cable_eau')[K_]; S.modele(quads_os(n,vus),k,0,RESEAU); continue
        L=LEG[v]; n=L[0]; d=tuple(L[1]) if len(L)>1 and L[1] else None; yaw=YAWL[d] if d else 0
        if n=='!escalier':
            t='v:stone_andesite_smooth'
            for o,s_ in(((-8,0,-8),(16,8,16)),((-8,8,-8),(16,8,8))): S.modele(geoquads([{'origin':o,'size':s_,'uv':{f:{'uv':[0,0],'uv_size':[16,16 if f in('up','down') and s_[2]==16 else 8]} for f in FACES}}],16,16),k,0,t)
            continue
        if n in('panneau','lisere','soubassement','dalle','dalle_lum','plafond','plafond_lum','plafond_rouge','plafond_ambre','lisere_a','lisere_r','porte'): S.cube(k,f'{n}_{theme34(p,n,k,theme)}'+(f'_{dessin34(n,k)}' if dessin34(n,k) else ''),em=n in('plafond_lum','plafond_rouge','plafond_ambre')); continue
        if n in('caisse','grille','marquage','caniveau'): S.cube(k,n); continue
        if n=='cuve':
            if 'v:cuve' not in S.T.__dict__.setdefault('faits',set()): S.T.add('v:cuve',Image.open(f'{RP}/textures/blocks/arsenal/cuve_pleine.png').convert('RGBA').crop((0,0,32,32))); S.T.faits.add('v:cuve')
            S.cube(k,'v:cuve',em=True); continue
        if n=='vitre': S.cube(k,'vitre',mode=2,cull='v'); continue
        if n in('baie','casier'):
            fr={(0,-1):'north',(0,1):'south',(1,0):'east',(-1,0):'west'}[d]; S.cube(k,{f:('baie_face' if n=='baie' else 'casier') if f==fr else 'baie_cote' for f in FACES}); continue
        if n=='reacteur': continue
        if n=='bouche': S.cube(k,{f:('bouche' if f=='down' else 'bouche_cote') for f in FACES}); continue
        if n in('prise_air','filtre','alerte'): S.modele(bloc_quads(n),k,yaw,lambda mi:{'face':'filtre_face','cote':'metal','toit':'prise_air_toit','jaune':'alerte_jaune','bouton':'alerte_bouton',None:'prise_air' if n=='prise_air' else 'metal','*':'prise_air' if n=='prise_air' else 'metal'}.get(mi,mi),em=('face','bouton')); continue
        if n in('conduite','colonne'): S.modele(bloc_quads(n),k,yaw,RESEAU,em=('voyant',)); continue
        ps=(L[2].get('arsenal:poste') if 'arsenal:poste' in L[2] else 'cyber_%d'%L[2]['arsenal:cote']) if len(L)>2 else 0
        if n=='pupitre_cyber': n='pupitre'
        S.modele(bloc_quads(n),k,yaw,lambda mi:{'ecran':f'poste_{ps}','rouge':'conduit_rouge',None:'garde' if n=='garde' else 'metal'}.get(mi,mi),em=('ecran','clavier'),mode=2 if n=='garde' else 0)
    S.p=p; return S
def ombre(P):
    n=np.cross(P[1]-P[0],P[3]-P[0]); n=n/(np.linalg.norm(n)+1e-9); n=n if DIR_>0 else -n; q=n*n; return q[0]*.65+q[2]*.8+q[1]*(1. if n[1]>0 else .55)
DIR_=1
def entite(S,n,pos,tex=None,yaw=0,ech=1.,os_=None,poses={},em=True):
    """ajoute un modèle d'entité ; poses : {os:(position,rotation,échelle)} dans le repère du fichier ; à yaw 0 l'avant du modèle (-z) regarde le +z du monde"""
    g=geo(n); B={b['name']:b for b in g['bones']}; tw=g['description']['texture_width']; T=S.T.add(tex or f'{RP}/textures/entity/arsenal/{n}.png'); k=S.T.w[T]/tw
    def mat(b):
        M=np.eye(4); ch=[]
        while b: ch.append(b); b=B.get(B[b].get('parent'),{}).get('name') if B[b].get('parent') else None
        for x in reversed(ch):
            pv=np.array(B[x].get('pivot',(0,0,0)),float); ps,ro,sc=(poses.get(x)or((0,0,0),(0,0,0),1)); r0=np.array(B[x].get('rotation',(0,0,0)),float)+np.array(ro,float); A=np.eye(4); A[:3,:3]=Rx(r0)*np.array(sc if hasattr(sc,'__len__') else (sc,)*3,float); A[:3,3]=pv+np.array(ps,float)-A[:3,:3]@pv; M=M@A
        return M
    a=np.radians(-yaw); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); b0=S.lu(tuple(int(np.floor(v)) for v in pos)); F=np.diag([1,1,-1.])
    for b in g['bones']:
        if not b.get('cubes') or (os_ and not os_(b['name'])): continue
        M=mat(b['name'])
        for P,uv,f,mi in geoquads(b['cubes'],0,0,True):
            P=np.concatenate([P,np.ones((4,1))],1)@M.T; P=((P[:,:3]*ech/16)@F)@R.T+np.array(pos,float); S.add(P,np.array(uv,float)*k,[b0*ombre(P)]*4,T,3 if em else 0)

import molang
def joue(S,n,pos,props={},t=3.,yaw=0):
    """place une entité du pack telle que le jeu l'afficherait, à partir de ses vrais fichiers"""
    E_=molang.etat(n,props,t); return sum(joue_(S,{**E_,**c},pos,yaw) for c in E_['couches'])
def joue_(S,e,pos,yaw):
    g=geo(e['geo']); B={b['name']:b for b in g['bones']}; tw=g['description']['texture_width']; T=S.T.add(e['tex']); k=S.T.w[T]/tw
    pass
    memo={}
    def mat(b):
        if b in memo: return memo[b]
        o=B[b]; M=mat(o['parent']) if o.get('parent') else np.eye(4); pv=np.array(o.get('pivot',(0,0,0)),float); ps,ro,sc=e['poses'].get(b,((0,0,0),(0,0,0),(1,1,1))); A=np.eye(4); A[:3,:3]=Rx(np.array(o.get('rotation',(0,0,0)),float)+np.array(ro))*np.array(sc,float); A[:3,3]=pv+np.array(ps,float)-A[:3,:3]@pv; memo[b]=M@A; return memo[b]
    a=np.radians(-yaw); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); b0=S.lu(tuple(int(np.floor(v)) for v in pos)); F=np.diag([1,1,-1.]); nb=0
    for b in g['bones']:
        if not b.get('cubes') or not e['voit'](b['name']): continue
        M=mat(b['name']); m_=e['mat'](b['name']); md=3 if 'emissive' in m_ else 2 if 'blend' in m_ else 0
        if abs(np.linalg.det(M[:3,:3]))<1e-9 and np.abs(M[:3,:3]).sum(0).min()<1e-6: continue
        for P,uv,f,mi in geoquads(b['cubes'],0,0,True):
            P=np.concatenate([P,np.ones((4,1))],1)@M.T; P=((P[:,:3]*e['ech']/16)@F)@R.T+np.array(pos,float); S.add(P,np.array(uv,float)*k,[max(.35,b0)*ombre(P)]*4,T,md); nb+=1
    return nb
