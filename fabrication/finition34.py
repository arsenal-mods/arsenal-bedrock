"""v34, dernière étape : reprend chaque texture de modèle avec la vraie forme 3D. Ombres de contact, arêtes usées, salissures, puis carte de matière
(métal, lueur, rugosité) pour Vibrant Visuals. Les écrans et hologrammes ne sont pas touchés, seulement resserrés."""
import sys,ctypes,math,re; sys.path.insert(0,'/opt/arsenal/fabrication')
from paires import *
ICI='/opt/arsenal/fabrication/'; L_=ctypes.CDLL(ICI+'cuire.so'); fp=lambda a:a.ctypes.data_as(ctypes.c_void_p)
BT=np.dtype([('inv','f4',12),('c','f4',3),('r','f4'),('os','i4'),('cond','i4')])
FACE={'up':((0,1,0),[(0,1,0),(1,1,0),(1,1,1),(0,1,1)]),'down':((0,-1,0),[(0,0,1),(1,0,1),(1,0,0),(0,0,0)]),'north':((0,0,-1),[(1,1,0),(0,1,0),(0,0,0),(1,0,0)]),'south':((0,0,1),[(0,1,1),(1,1,1),(1,0,1),(0,0,1)]),'west':((-1,0,0),[(0,1,0),(0,1,1),(0,0,1),(0,0,0)]),'east':((1,0,0),[(1,1,1),(1,1,0),(1,0,0),(1,0,1)])}
def Rx(r):
    x,y,z=np.radians([-r[0],r[1],-r[2]]); cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
def aff(R,pv,o=(0,0,0)): A=np.eye(4); A[:3,:3]=R; pv=np.array(pv,float); A[:3,3]=pv+np.array(o)-R@pv; return A
rg=np.random.default_rng(1); NR=40; i_=np.arange(NR)+.5; RA=np.stack([np.sqrt(i_/NR)*np.cos(i_*2.39996),np.sqrt(i_/NR)*np.sin(i_*2.39996),np.sqrt(1-i_/NR)],1).astype('f4').copy(order='C')
def conditions():   # os affichés seulement dans certains états : ils ne font pas d'ombre aux autres
    C=collections.defaultdict(set); rc={}
    for f in glob.glob(RP+'render_controllers/*.json'):
        for k,v in json.load(open(f))['render_controllers'].items(): rc[k]={p for e in v.get('part_visibility',[]) for p,x in e.items() if p!='*' and x not in(True,'true',1)}
    for f in glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json'):
        j=json.load(open(f)); d=(j.get('minecraft:client_entity') or j.get('minecraft:attachable'))['description']; ps=set()
        for r in d.get('render_controllers',[]): ps|=rc.get(r if isinstance(r,str) else next(iter(r)),set())
        for g in d['geometry'].values(): C[g.replace('geometry.arsenal.','')]|=ps
    return C
import fnmatch
COND=conditions()
def geometrie(n,W):
    g=json.load(open(RP+f'models/entity/{n}.geo.json'))['minecraft:geometry'][0]; B={b['name']:b for b in g['bones']}; k=W/g['description']['texture_width']; memo={}
    def M(b):
        if b not in memo: o=B[b]; memo[b]=(M(o['parent']) if o.get('parent') in B else np.eye(4))@aff(Rx(o.get('rotation',(0,0,0))),o.get('pivot',(0,0,0)))
        return memo[b]
    def cond(b):
        while b in B:
            if any(fnmatch.fnmatch(b,p) for p in COND[n]): return b
            b=B[b].get('parent')
        return None
    noms=[]; bo=[]; F=[]; I=[]; etoffe=[]; pts=[]
    for b in g['bones']:
        cb=cond(b['name']); key=cb or '*'; 
        if key not in noms: noms.append(key)
        os_=noms.index(key); m0=M(b['name'])
        for c in b.get('cubes',[]):
            o=np.array(c['origin'],float); s=np.array(c['size'],float); m=m0@aff(Rx(c['rotation']),c.get('pivot',o+s/2)) if 'rotation' in c else m0; se=np.maximum(s,1e-3); A=np.eye(4); A[:3,:3]=m[:3,:3]*se; A[:3,3]=m[:3,:3]@o+m[:3,3]
            bo.append((np.linalg.inv(A)[:3].ravel(),(A@np.array([.5,.5,.5,1]))[:3],np.linalg.norm(A[:3,:3]@np.ones(3))/2+.01,os_,int(cb is not None))); pts.append(bo[-1][1])
            for f,u in c['uv'].items():
                nn,q=FACE[f]; P=(np.c_[np.array(q,float)*s+o,np.ones(4)]@m.T)[:,:3]; x,y=u['uv']; w,h=u['uv_size']
                T=np.array([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],float)*k; T=T[[1,0,3,2]] if f not in('up','down') else T[[3,2,1,0]]
                i0=int(np.argmin(T[:,0]+T[:,1])); lo=T.min(0); hi=T.max(0); 
                ix=min(range(4),key=lambda i:(abs(T[i,0]-hi[0])+abs(T[i,1]-lo[1]))); iy=min(range(4),key=lambda i:(abs(T[i,0]-lo[0])+abs(T[i,1]-hi[1])))
                a,b2=int(round(lo[0])),int(round(lo[1])); F.append(np.r_[P[i0],P[ix]-P[i0],P[iy]-P[i0],m[:3,:3]@np.array(nn,float)]); I.append((a,b2,max(1,int(round(hi[0]))-a),max(1,int(round(hi[1]))-b2),os_,len(bo)-1)); etoffe.append(any(z in b['name'] for z in('bras','manche','tissu')))
    P=np.array(pts); d=np.linalg.norm(P.max(0)-P.min(0)) if len(P) else 1; return np.array(bo,dtype=BT),np.array(F,'f4'),np.array(I,'i4'),np.array(etoffe),d,1/k
def noise2(H,W,s): return np.random.default_rng(s).random((H,W))
CH3={c:[int(b) for b in m] for c,m in {'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001011001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','A':'111101111101101','B':'110101110101110','C':'111100100100111','K':'101101110101101','T':'111010010010010','-':'000000111000000','R':'110101110101101','X':'101101010101101'}.items()}
DOUX=('sentinelle','furtif','equipier','operateur','gilet','trousse','manuel','bras','toile','voile','parachute'); MACH=('rampe','ciws','lrm','camion','tourelle','silo','antenne','centre','canon','organe','cabine','radar','dca')
def panneaux(P,n,t,F,I,E,dens):
    '''lignes de tôle et rivets sur les grandes plaques, marquages au pochoir sur les machines'''
    H,W=P.shape[:2]; r=np.random.default_rng(sum(map(ord,n))); m=0
    for q,i,e in zip(F,I,E):
        x,y,w,h=i[:4]
        if e or x<0 or y<0 or x+w>W or y+h>H: continue
        if min(w,h)>=13 and max(w,h)>=22:
            for L,ax in((w,1),(h,0)):
                k=int(round(L/r.uniform(16,24)))
                for c in range(1,k):
                    z=int(L*c/k); s=(slice(y+1,y+h-1),x+z) if ax else (y+z,slice(x+1,x+w-1)); d=(slice(y+1,y+h-1),x+z+1) if ax else (y+z+1,slice(x+1,x+w-1)); P[s][...,0]=np.minimum(P[s][...,0],.70); P[d][...,0]=np.maximum(P[d][...,0],1.10)
            if not any(z in t for z in('missile','roquette','m_','intercept','balist','avion','bombard','porteur','bombe')):
                for a in range(x+2,x+w-2,max(7,w//5)):
                    for b in(y+2,y+h-3): P[b,a,0]=1.18; P[min(b+1,H-1),a,0]=.76
        up=-q[7]/(np.linalg.norm(q[6:9])+1e-9)
        if up>.95 and w>=30 and h>=14 and m<3 and any(z in t for z in MACH) and r.random()<.5:
            m+=1; tx=r.choice(['A-07','T-12','K34','R-21','B-90','X15']); k=2 if h>=18 and w>=len(tx)*8+6 else 0; a,b=x+4,y+h-5*k-4
            for c,ch in enumerate(tx):
                for z,v in enumerate(CH3[ch]):
                    if v and k: P[b+z//3*k:b+z//3*k+k,a+(c*4+z%3)*k:a+(c*4+z%3)*k+k,1]=1
def cuire(t,geos,im):
    a=np.array(im.convert('RGBA')).astype(np.float32); H,W=a.shape[:2]; ao=np.ones((H,W),'f4'); ar=np.zeros((H,W),'f4'); n1=np.full((H,W),.5,'f4'); n2=np.full((H,W),.5,'f4'); fait=np.zeros((H,W),np.uint8); et=np.zeros((H,W),bool); av=np.zeros((H,W),bool); pn=np.dstack([np.ones((H,W),'f4'),np.zeros((H,W),'f4')]); nt=t.split('/')[-1]; doux=any(z in nt for z in DOUX); fin_=.2
    for n in geos:
        B,F,I,E,d,u=geometrie(n,W)
        if not len(F): continue
        dens=fin_=np.median([max(1e-6,np.linalg.norm(f[3:6])/max(1,i[2])) for f,i in zip(F,I)]); D=float(np.clip(d*.07,1.2,9)); L_.cuire(len(F),fp(F),fp(I),len(B),fp(B),W,H,ctypes.c_float(D),ctypes.c_float(float(dens)),NR,fp(RA),fp(ao),fp(ar),fp(n1),fp(n2),fp(fait))
        new=(fait>0)&~av; m=np.zeros((H,W),bool)
        for i,e in zip(I,E):
            if e: m[i[1]:i[1]+i[3],i[0]:i[0]+i[2]]=1
        if not doux and 'voie' not in t: pq=np.dstack([np.ones((H,W),'f4'),np.zeros((H,W),'f4')]); panneaux(pq,n,nt,F,I,E,dens); pn=np.where(new[...,None],pq,pn)
        et|=m&new; av=fait>0
    c=a[...,:3]/255; al=a[...,3]; mx=c.max(-1); mn=c.min(-1); v=mx; s=(mx-mn)/np.maximum(mx,1e-4); r,g,b=c[...,0],c[...,1],c[...,2]
    lueur=np.where((al>0)&(al<252),1-al/255,0); fixe=lueur>.04
    sombre=(s<.22)&(v<.40); clair=(s<.16)&(v>=.40); laiton=(r>g)&(g>b*1.35)&(s>.38)&(v>.5)&(r-g<.34)&(g>.42); peint=~(sombre|clair|laiton)
    f=(fait>0)&(al>0); occ=.34+.66*np.clip(ao,0,1)**.9; k=np.where(f,occ,1.)
    k*=np.where(f,1-.20*np.clip(n1-.46,0,1)*2*(1-.4*sombre),1); k*=np.where(f&(peint|clair),1-.13*np.clip(n2-.55,0,1)*2,1)   # salissures puis coulures
    o=c*k[...,None]; j=noise2(H,W,sum(map(ord,t))); w=np.where(f&~et,ar,0)*np.clip((n1-.30)*2.6,.25,1)*(.45 if doux else 1); o=np.where((f&~laiton)[...,None],o*pn[...,:1],o); po=(pn[...,1]>0)&f&(peint|clair|sombre)&(j>.04); o=np.where(po[...,None],np.where((o.mean(-1)>.45)[...,None],o*.35,o*.25+.60),o)
    lum=o.mean(-1,keepdims=True); acier=np.array((.60,.615,.63))
    o=np.where((sombre&(w>0))[...,None],o+(np.minimum(o*1.9+.10,acier)-o)*(w*.62)[...,None],o)
    o=np.where((clair&(w>0))[...,None],o*(1+.10*w[...,None]),o); ec=(clair|peint)&(w>.55)&(j<.16*min(1,(.2/fin_)**2))&(ao>.55)&(not doux); o=np.where(ec[...,None],o*.38+np.array((.20,.205,.21)),o)
    o=np.where((peint&(w>0)&~ec)[...,None],np.minimum(1,o+(o*1.42+.05-o)*(w*.6)[...,None]),o); o=np.where((laiton&(w>0))[...,None],np.minimum(1,o*(1+.28*w[...,None])),o)
    ray=sombre&f&(j>1-.014*min(1,(.2/fin_)**2))&(ao>.6); o=np.where(ray[...,None],o*1.35+.03,o)
    o=np.where(et[...,None],c*k[...,None],o); o=np.where(fixe[...,None]|(~f)[...,None],c,o)
    out=np.dstack([np.clip(o*255+.5,0,255),al]).astype(np.uint8)
    metal=np.where(sombre,.72,np.where(laiton,.95,np.where(clair,.30,.0))); rug=np.where(sombre,.50,np.where(laiton,.30,np.where(clair,.42,.62))); metal=np.where(ec,.9,metal); rug=np.where(ec,.38,rug); rug=rug-.14*w*(sombre|laiton)+.22*np.clip(n1-.5,0,1); metal=np.where(et,0,metal); rug=np.where(et,.92,rug); metal=np.where(fixe,0,metal); rug=np.where(fixe,.25,rug)
    mer=np.clip(np.dstack([metal,lueur,rug])*255,0,255).astype(np.uint8); return Image.fromarray(out,'RGBA'),mer,f.mean()
def moitie(m):
    if m.shape[1]>=512 and m.shape[0]>200: m=reduit(m)
    return reduit(m)
def reduit(m): H,W=m.shape[:2]; m=m[:H//2*2,:W//2*2].astype(np.float32); return ((m[::2,::2]+m[1::2,::2]+m[::2,1::2]+m[1::2,1::2])/4+.5).astype(np.uint8)

def deplier():
    """Modèles dont plusieurs faces partagent la même case : chaque face reçoit la sienne, pour porter ses propres ombres."""
    E_=collections.defaultdict(list); out=[]
    for f in glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json'):
        j=json.load(open(f)); d=(j.get('minecraft:client_entity') or j.get('minecraft:attachable'))['description']
        for g in d['geometry'].values(): E_[g.replace('geometry.arsenal.','')].append((f,len(d['geometry']),d['textures']))
    for n,l in sorted(E_.items()):
        p=RP+f'models/entity/{n}.geo.json'
        if not os.path.exists(p) or any(z in n for z in('ecran','holo','panneau','etat_vif','cadre','radar_','table_vif','coeur','deflag','gyro','espace','bouclier','rayon','faisceau','planete','bandeau')): continue
        G=json.load(open(p)); g=G['minecraft:geometry'][0]; R=list(rects(g)); 
        cle=lambda u:(min(u['uv'][0],u['uv'][0]+u['uv_size'][0]),min(u['uv'][1],u['uv'][1]+u['uv_size'][1]),abs(u['uv_size'][0]),abs(u['uv_size'][1]))
        if n=='plateforme' or not R or len(R)<1.3*len({cle(u) for *_,u in R}) or len(R)>1000: continue
        tx={t for _,_,t_ in l for t in t_.values()}
        if len(tx)!=1 or any(m!=1 for _,m,_ in l): out.append((n,'gardé',len(R),len(tx))); continue
        t=tx.pop(); im=Image.open(RP+t+'.png').convert('RGBA'); a=np.array(im); k=im.width/g['description']['texture_width']
        AX={'north':(0,1),'south':(0,1),'east':(2,1),'west':(2,1),'up':(0,2),'down':(0,2)}
        for LG,DEN in((256,6),(256,5),(256,4),(512,5),(512,4),(512,3.4),(512,2.6),(512,1.8)):
            dim=[(max(2,int(round(max(.3,c['size'][AX[f][0]])*DEN))),max(2,int(round(max(.3,c['size'][AX[f][1]])*DEN)))) for _,c,f,_ in R]; dim=[(min(w,LG-2),min(h,510)) for w,h in dim]; o=sorted(range(len(R)),key=lambda i:-dim[i][1]); x=y=hh=0; pos={}
            for i in o:
                w,h=dim[i]
                if x+w>LG: x=0; y+=hh; hh=0
                pos[i]=(x,y); x+=w; hh=max(hh,h)
            if y+hh<=LG: break
        H=y+hh; H=int(np.ceil(H/16)*16); N=np.zeros((H,LG,4),np.uint8)
        for i,(_,c,f,u) in enumerate(R):
            x0,y0,w0,h0=[v*k for v in cle(u)]; w,h=dim[i]; X,Y=pos[i]; ix=np.clip((x0+(np.arange(w)+.5)/w*w0).astype(int),0,a.shape[1]-1); iy=np.clip((y0+(np.arange(h)+.5)/h*h0).astype(int),0,a.shape[0]-1); N[Y:Y+h,X:X+w]=a[np.ix_(iy,ix)]
            sx,sy=np.sign(u['uv_size'][0]) or 1,np.sign(u['uv_size'][1]) or 1; u['uv']=[X if sx>0 else X+w,Y if sy>0 else Y+h]; u['uv_size']=[float(sx*w),float(sy*h)]
        g['description']['texture_width']=LG; g['description']['texture_height']=H; json.dump(G,open(p,'w')); nt=f'textures/entity/arsenal/{n}_u'; Image.fromarray(N,'RGBA').save(RP+nt+'.png')
        for f,_,_ in l:
            j=json.load(open(f)); d=(j.get('minecraft:client_entity') or j.get('minecraft:attachable'))['description']; d['textures']={a_:(nt if b_==t else b_) for a_,b_ in d['textures'].items()}; json.dump(j,open(f,'w'),indent=1,ensure_ascii=False)
        out.append((n,DEN,len(R),H))
    return out

def entites():
    for f in glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json'):
        j=json.load(open(f)); yield (j.get('minecraft:client_entity') or j.get('minecraft:attachable'))['description']
def rogner():
    """Coupe le bas vide des planches. Les planches liées par un même modèle sont coupées à la même fraction."""
    pere={}
    def r(x):
        while pere.setdefault(x,x)!=x: x=pere[x]
        return x
    for d in entites():
        L=['g:'+g.replace('geometry.arsenal.','') for g in d['geometry'].values()]+['t:'+t for t in d['textures'].values() if t.startswith('textures/entity/arsenal')]
        for x in L[1:]: pere[r(x)]=r(L[0])
    G=collections.defaultdict(list)
    for x in list(pere): G[r(x)].append(x)
    av=ap=0
    for l in G.values():
        geos=[x[2:] for x in l if x[0]=='g' and os.path.exists(RP+f'models/entity/{x[2:]}.geo.json')]; tex=[x[2:] for x in l if x[0]=='t']
        if len(geos)<sum(x[0]=='g' for x in l) or not tex: continue
        F=0; J={}
        for n in geos:
            j=J[n]=json.load(open(RP+f'models/entity/{n}.geo.json')); g=j['minecraft:geometry'][0]; F=max([F]+[max(u['uv'][1],u['uv'][1]+u['uv_size'][1])/g['description']['texture_height'] for *_,u in rects(g)])
        im={t:Image.open(RP+t+'.png').convert('RGBA') for t in tex}
        F=min(1,F); hs=[i.height for i in im.values()]+[J[n]['minecraft:geometry'][0]['description']['texture_height'] for n in geos]; pas=math.gcd(*[int(h) for h in hs]); q=int(np.ceil(F*pas-1e-6)); av+=sum(i.width*i.height for i in im.values())*4e-6
        if q<pas:
            for t,i in im.items(): i.crop((0,0,i.width,i.height*q//pas)).save(RP+t+'.png')
            for n in geos: d=J[n]['minecraft:geometry'][0]['description']; d['texture_height']=d['texture_height']*q//pas; json.dump(J[n],open(RP+f'models/entity/{n}.geo.json','w'))
        ap+=sum(i.width*(i.height*q//pas if q<pas else i.height) for i in im.values())*4e-6
    print(f'rognage : {av:.0f} -> {ap:.0f} Mo')
def jeu(nom,mer):   # carte de matière à côté de la texture ; mer : image ou trois valeurs
    d=os.path.dirname(nom); b=os.path.basename(nom); v=mer
    if not isinstance(mer,(list,tuple,str)): Image.fromarray(mer,'RGB').save(RP+nom+'_mer.png'); v=b+'_mer'
    json.dump({'format_version':'1.16.100','minecraft:texture_set':{'color':b,'metalness_emissive_roughness':v}},open(RP+nom+'.texture_set.json','w'),indent=1)
def jumeaux():
    '''deux fichiers au dessin identique : un seul reste'''
    import hashlib; V={}; R={}
    for f in sorted(glob.glob(RP+'textures/entity/arsenal/*.png'),key=lambda f:(len(f),f)):
        i=Image.open(f).convert('RGBA'); h=hashlib.md5(i.tobytes()+str(i.size).encode()).hexdigest(); t=f[len(RP):-4]
        if h in V: R[t]=V[h]
        else: V[h]=t
    for f in glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json'):
        j=json.load(open(f)); d=(j.get('minecraft:client_entity') or j.get('minecraft:attachable'))['description']; n={a:R.get(b,b) for a,b in d['textures'].items()}
        if n!=d['textures']: d['textures']=n; json.dump(j,open(f,'w'),indent=1,ensure_ascii=False)
    for t in R: os.remove(RP+t+'.png')
    print('doublons retirés :',len(R),sorted({re.sub('_(olive|nuit|desert|arctique)$','',x.split('/')[-1]) for x in R}))
def finir():
    jumeaux()
    import time; t0=time.time(); print('dépliés :',len([x for x in deplier() if x[1]!='gardé']))
    for n,k in(('ecran_radar',2),('panneau_def',1.5),('panneau_eau',1.5),('panneau_dc',1.5),('etat_vif',1.5),('ecran_etat',1.5),('cadre_vif',1.5),('radar_vif',1.5)):
        f=RP+f'textures/entity/arsenal/{n}.png'
        if os.path.exists(f):
            i=Image.open(f).convert('RGBA'); w,h=int(i.width/k)//4*4,int(i.height/k)//4*4; a=np.array(i).astype(np.float32); p_=a[...,3:]; c=np.where(p_>0,a[...,:3],0); 
            q=[np.array(Image.fromarray(z).resize((w,h),Image.LANCZOS)) for z in(c[...,0]*(p_[...,0]>0),c[...,1]*(p_[...,0]>0),c[...,2]*(p_[...,0]>0),(p_[...,0]>0)*255.,p_[...,0])]; m=np.maximum(q[3]/255,1e-3); Image.fromarray(np.clip(np.dstack([q[0]/m,q[1]/m,q[2]/m,q[4]]),0,255).astype(np.uint8),'RGBA').save(f)
    rogner(); o,_,_=paires()
    for t in list(o): o[t].sort(key=lambda n:-len(os.path.commonprefix([n.replace('expo_',''),t.split('/')[-1]])))
    for t in o:
        if t.endswith('_usine'): o[t]=[n for n in o[t] if t.endswith('/'+n+'_usine')] or o[t]
    for d in entites():
        for g in d['geometry'].values():
            n=g.replace('geometry.arsenal.','')
            if n in('vol_centre','vol_centre2'):
                for t in d['textures'].values():
                    if t.split('/')[-1].startswith(n+'_') and n not in o[t]: o[t].append(n)
    for f in sorted(glob.glob(RP+'textures/entity/arsenal/*.png')):
        t=f[len(RP):-4]; im=Image.open(f).convert('RGBA'); b=os.path.basename(t)
        if t in o and not any(z in b for z in('coeur32','bandeau','planete')): i2,mer,_=cuire(t,o[t],im); i2.save(f); z=re.sub(r'_(arctique|desert|nuit)$','_olive',t); jeu(t,moitie(mer)) if z==t or z not in o else jeu(t,os.path.basename(z)+'_mer')
        else:
            a=np.array(im).astype(np.float32); al=a[...,3]; l=np.where((al>0)&(al<252),1-al/255,0)
            if im.width*im.height<=4096 or not (l>0).any(): jeu(t,[40,int(l.max()*255),110])
            else: v=a[...,:3].max(-1)/255; jeu(t,moitie(np.clip(np.dstack([np.full_like(l,.12),l*np.clip(v*1.4,0,1),np.where(l>0,.3,.5)])*255,0,255).astype(np.uint8)))
    vus={t.split('/')[-1] for d in entites() for t in d['textures'].values()}
    for f in glob.glob(RP+'textures/entity/arsenal/*.png'):
        b=os.path.basename(f)[:-4]
        if b not in vus and not b.endswith('_mer'):
            for x in(f,f[:-4]+'_mer.png',f[:-4]+'.texture_set.json'):
                if os.path.exists(x): os.remove(x)
            print('inutile, retirée :',b)
    print(f'textures reprises en {time.time()-t0:.0f} s')
def ecrans():   # visées et masques plein écran : trois quarts de la taille suffisent
    for f in glob.glob(RP+'textures/ui/arsenal/*.png'): i=Image.open(f).convert('RGBA'); i.width>1200 and i.resize((i.width*3//4,i.height*3//4),Image.LANCZOS).save(f)
    for n in('vision','tourelle','masque','camera','fpv'): f=RP+'textures/ui/arsenal/%s.png'%n; i=Image.open(f).convert('RGBA'); i.resize((960,320),Image.LANCZOS).save(f)
    for n in('panneau_eau','etat_vif','panneau_dc','panneau_def','ecran_etat'): f=RP+'textures/entity/arsenal/%s.png'%n; i=Image.open(f); i.resize((i.width*7//8,i.height*7//8),Image.LANCZOS).save(f)
    f=RP+'textures/entity/arsenal/ecran_radar.png'; i=Image.open(f); i.resize((i.width*29//32,i.height*29//32),Image.LANCZOS).save(f)
def icones():   # les objets sombres se voyaient mal dans la barre d'inventaire
    n=0
    for f in glob.glob(RP+'textures/items/arsenal/*.png'):
        a=np.array(Image.open(f).convert('RGBA')).astype(np.float32); m=a[...,3]>128; L=a[...,:3].mean(-1)
        if m.sum()<20 or L[m].mean()>78: continue
        k=min(1.9,(82/L[m].mean())); c=a[...,:3]; a[...,:3]=np.where(m[...,None],np.minimum(255,255*(c/255)**(1/(1+.55*(k-1)))*(1+.12*(k-1))),c); up=m&~np.roll(m,1,0); a[up,:3]=np.minimum(255,a[up,:3]*1.35+22); Image.fromarray(a.astype(np.uint8),'RGBA').save(f); n+=1
    print('icônes éclaircies :',n)
def poids():
    s=collections.Counter()
    for f in glob.glob(RP+'textures/**/*.png',recursive=True): i=Image.open(f); s['mer' if f.endswith(('_mer.png','_n.png')) else f[len(RP):].split('/')[1]]+=i.width*i.height*4e-6
    print({k:round(v,1) for k,v in s.items()},'total',round(sum(s.values()),1),'Mo')
