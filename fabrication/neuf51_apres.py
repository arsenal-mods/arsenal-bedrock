# ================================================================ v51 : les modèles de secours disparaissent
# Leur tube est modelé déjà penché, dans les mêmes os que l'animation : les deux inclinaisons s'ajoutaient (0 à 180° au lieu de 0 à 90°).
def _p51():
    import re,glob
    vus=0; mod=0; oct_=0; props=0
    RC={}
    for f in glob.glob(RP+'render_controllers/*.json'):
        if 'secours' not in open(f).read() and 'arsenal_sec_' not in f: continue
        j=lit(f); k={}
        for n,c in j['render_controllers'].items():
            if re.search(r'_s\d+$',n) and 'arsenal_sec_' in f: vus+=1; continue
            pv=[]
            for x in c.get('part_visibility',[]):
                y={}
                for m,v in x.items():
                    if isinstance(v,str) and 'arsenal:secours' in v:
                        v=v.replace("(q.property('arsenal:secours')<0.5||q.property('arsenal:ouvert')<0.5)",'true').replace("q.property('arsenal:secours')<0.5",'true')
                        w=re.sub(r'^\((.*)\)&&true$',r'\1',v); v=True if w=='true' else w
                    y[m]=v
                if y and all(v is True for v in y.values()) and '*' not in y: continue
                if y not in pv: pv.append(y)
            c['part_visibility']=pv; assert 'secours' not in json.dumps(c),(n,json.dumps(c)[:300]); k[n]=c
        j['render_controllers']=k; ecrit(f,j)
    for f in glob.glob(RP+'models/entity/sec_*.geo.json'): oct_+=os.path.getsize(f); mod+=len(lit(f)['minecraft:geometry']); os.remove(f)
    for f in glob.glob(RP+'entity/*.json'):
        j=lit(f); d=j['minecraft:client_entity']['description']; a=json.dumps(j)
        if 'secours' not in a and '"s_' not in a: continue
        d['geometry']={k:v for k,v in d['geometry'].items() if '.sec.' not in str(v)}
        d['render_controllers']=[r for r in d['render_controllers'] if 'arsenal:secours' not in json.dumps(r)]
        assert d['render_controllers'],f; assert 'secours' not in json.dumps(j),f; ecrit(f,j)
    for f in glob.glob(BP+'entities/*.json'):
        j=lit(f); p=j['minecraft:entity']['description'].get('properties',{})
        if p.pop('arsenal:secours',None) is not None: props+=1; ecrit(f,j)
    for f in ('entity/temoin.entity.json',): pass
    util=set(); mort=0
    for f in glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json'): util|=set(re.findall(r'controller\.render\.[\w.]+',open(f).read()))
    for f in glob.glob(RP+'render_controllers/*.json'):
        j=lit(f); k={n:c for n,c in j['render_controllers'].items() if n in util}; mort+=len(j['render_controllers'])-len(k)
        if not k: os.remove(f)
        elif len(k)<len(j['render_controllers']): j['render_controllers']=k; ecrit(f,j)
    print('v51 : contrôleurs sans usage',mort)
    print('v51 : secours retiré,',vus,'contrôleurs,',mod,'modèles,',oct_//1024,'Ko,',props,'objets')
_p51()
# ---- peinture détaillée : tôles, rivets, arêtes usées, coulures. Une seule passe, face par face, sur les objets les plus lisses
def _detail(tex,geos,k,pas,force=1.,rivets=True,metal=None):
    f=RP+tex+'.png'; im=Image.open(f).convert('RGBA'); a=np.asarray(im).copy(); W0=a.shape[1]; a=np.repeat(np.repeat(a,k,0),k,1).astype(np.float32); rgb=a[:,:,:3]; H,W=a.shape[:2]
    g=np.random.default_rng(sum(map(ord,tex))); vus=set()
    def bruit(h,w,c):
        q=g.normal(0,1,(h//c+2,w//c+2)).astype(np.float32); return np.asarray(Image.fromarray(q).resize((w+c,h+c),Image.BICUBIC))[:h,:w]
    for q in geos:
        S=k*W0/q['description']['texture_width']
        for b in q['bones']:
            if b['name'].startswith('lampe') or 'vitre' in b['name'] or 'verre' in b['name']: continue
            for c in b.get('cubes',[]):
                if not isinstance(c.get('uv'),dict): continue
                for fa,u in c['uv'].items():
                    x0,x1=sorted((u['uv'][0]*S,(u['uv'][0]+u['uv_size'][0])*S)); y0,y1=sorted((u['uv'][1]*S,(u['uv'][1]+u['uv_size'][1])*S)); x0,y0,x1,y1=int(round(x0)),int(round(y0)),int(round(x1)),int(round(y1)); r=(x0,y0,x1,y1)
                    if r in vus or x1-x0<3 or y1-y0<3 or x1>W or y1>H: continue
                    vus.add(r); p=rgb[y0:y1,x0:x1]; h,w=p.shape[:2]; lum=p.mean(2); sat=p.max(2)-p.min(2); garde=((a[y0:y1,x0:x1,3]>250)&~((sat>150)&(lum>120)))[:,:,None]
                    if not garde.any(): continue
                    m=np.ones((h,w),np.float32); cote=fa in('north','south','east','west')
                    m+=.045*force*bruit(h,w,3)+.05*force*bruit(h,w,max(6,min(h,w)//2))*.7
                    lx=[]; ly=[]
                    if w>=pas*1.6: lx=[int(round(w*(i+1)/(n+1)+g.integers(-1,2))) for n in [max(1,int(w/pas+.3)-1)] for i in range(n)]
                    if h>=pas*1.6: ly=[int(round(h*(i+1)/(n+1)+g.integers(-1,2))) for n in [max(1,int(h/pas+.3)-1)] for i in range(n)]
                    for x in lx:
                        m[:,x]*=1-.30*force
                        if x+1<w: m[:,x+1]*=1+.12*force
                    for y in ly:
                        m[y,:]*=1-.30*force
                        if y+1<h: m[y+1,:]*=1+.12*force
                    if rivets and min(h,w)>=10:
                        for x in [2,*[x-2 for x in lx],*[x+3 for x in lx],w-3]:
                            if 0<=x<w: m[2::5,x]*=1.20
                            if 0<=x+1<w: m[2::5,x+1]*=.80
                        for y in [*[y-2 for y in ly],*[y+3 for y in ly]]:
                            if 0<=y<h: m[y,2::5]*=1.18
                    if min(h,w)>=6: # arêtes : claires en haut, sombres en bas, éclats de métal par endroits
                        m[0,:]*=1.16; m[:,0]*=1.09; m[-1,:]*=.80; m[:,-1]*=.88
                    if cote and h>=12: # poussière en bas, coulures sous les tôles
                        t=np.linspace(0,1,h,dtype=np.float32)[:,None]; m*=1-.13*force*t**2.2
                        for _ in range(max(1,w//9)):
                            x=int(g.integers(0,w)); y=int(g.choice(ly) if len(ly) else g.integers(0,h//2)); L=int(g.integers(4,max(5,h//2))); s=np.linspace(.16,0,L,dtype=np.float32)*force; e=min(h,y+L); m[y:e,x]*=1-s[:e-y]
                    q2=p*m[:,:,None]
                    if min(h,w)>=8:
                        ec=(bruit(h,w,2)>1.55)&(np.minimum.reduce([np.arange(h)[:,None]*np.ones(w),(h-1-np.arange(h))[:,None]*np.ones(w),np.arange(w)[None]*np.ones((h,1)),(w-1-np.arange(w))[None]*np.ones((h,1))])<2); q2[ec]=q2[ec]*.35+np.array([148,146,140])*.65
                    rgb[y0:y1,x0:x1]=np.where(garde,q2,p)
    a[:,:,:3]=np.clip(rgb,0,255); Image.fromarray(a.astype(np.uint8),'RGBA').save(f)
def _peint51():
    _g={}
    for f in glob.glob(RP+'models/entity/*.json'):
        for q in lit(f).get('minecraft:geometry',[]): _g[q['description']['identifier']]=q
    n=0
    for e,k,pas,fo in (('bombardier',2,20,1.),('avion',2,18,1.),('furtif',2,24,.7),('porteur',1,11,.8),('drone',1,10,.7),('reco',1,10,.7),('canon_em',2,22,1.),('silo',1,14,.8),('trappe',1,14,.85),('marteau',1,11,.8),('barriere',2,18,.9),('centre_tour',1,26,.6),('leurre',1,26,.45),('convoi',1,30,.4)):
        d=lit(RP+f'entity/{e}.entity.json')['minecraft:client_entity']['description']; G=[_g[v] for x,v in d['geometry'].items() if x in('default','deux') and v in _g]
        for c,t in {v:c for c,v in d['textures'].items() if c!='missiles'}.items():
            if (RP+c) in _FAIT51: continue
            _FAIT51.add(RP+c); q=[G[1]] if t.startswith('t1') and len(G)>1 else [G[0]]; _detail(c,q,k,pas,fo); n+=1
    print('v51 : peintures détaillées',n)
_FAIT51=set(); _peint51()
# ---- blocs les plus plats
def _blocs51():
    n=0
    for b in ('calage','prise_air','prise_air_toit','garde','res_gaine','filet'):
        f=RP+f'textures/blocks/arsenal/{b}.png'
        if not os.path.exists(f): continue
        im=Image.open(f).convert('RGBA'); im=im.resize((64,64),Image.NEAREST) if im.width<64 else im; a=np.asarray(im).astype(np.float32).copy(); h,w=a.shape[:2]; g=np.random.default_rng(sum(map(ord,b)))
        def br(c): q=g.normal(0,1,(h//c+2,w//c+2)).astype(np.float32); return np.asarray(Image.fromarray(q).resize((w+c,h+c),Image.BICUBIC))[:h,:w]
        m=1+.05*br(2)+.07*br(9)
        if b=='filet':
            y,x=np.mgrid[0:h,0:w]; m*=1+.16*np.sin((x+y)*1.57)*(br(5)>-.6); m*=np.where(br(7)>.55,.72,1.)*np.where(br(6)<-.8,1.2,1.)
        else:
            m[0]*=1.25; m[:,0]*=1.12; m[-1]*=.72; m[:,-1]*=.82
            for y0 in(5,h-7):
                for x0 in(5,w-7): m[y0:y0+2,x0:x0+2]*=1.3; m[y0+2,x0:x0+3]*=.62; m[y0:y0+3,x0+2]*=.7
            for _ in range(9):
                x0=int(g.integers(3,w-3)); y0=int(g.integers(2,h//2)); L=int(g.integers(8,h//2)); m[y0:y0+L,x0]*=np.linspace(.82,1,L)
        a[:,:,:3]=np.clip(a[:,:,:3]*m[:,:,None],0,255); Image.fromarray(a.astype(np.uint8),'RGBA').save(f); n+=1
    print('v51 : blocs repeints',n)
_blocs51()
# ---- le filet anti-drones : trente-huit fois le même carreau dans l'image, rangé une seule fois
def _filet51():
    ent=lit(RP+'entity/filet_haut.entity.json')['minecraft:client_entity']['description']; t=ent['textures']['default']; gid=ent['geometry']['default']
    for f in glob.glob(RP+'models/entity/*.json'):
        J=lit(f); G=[q for q in J.get('minecraft:geometry',[]) if q['description']['identifier']==gid]
        if G: break
    g=G[0]; im=Image.open(RP+t+'.png').convert('RGBA'); a=np.asarray(im); W0=im.width; assert g['description']['texture_width']==W0; mer=RP+t+'_mer.png'; m=np.asarray(Image.open(mer)) if os.path.exists(mer) else None; assert m is None or m.shape[:2]==a.shape[:2]
    R={}; F=[]
    for b in g['bones']:
        for c in b.get('cubes',[]):
            for u in c['uv'].values():
                x0,x1=sorted((u['uv'][0],u['uv'][0]+u['uv_size'][0])); y0,y1=sorted((u['uv'][1],u['uv'][1]+u['uv_size'][1])); X0,Y0,X1,Y1=int(np.floor(x0)),int(np.floor(y0)),int(np.ceil(x1)),int(np.ceil(y1)); k=(X1-X0,Y1-Y0,a[Y0:Y1,X0:X1].tobytes(),b'' if m is None else m[Y0:Y1,X0:X1].tobytes()); R.setdefault(k,(X0,Y0)); F.append((u,k,X0,Y0))
    x=y=h=0; P={}
    for k in sorted(R,key=lambda k:(-k[1],-k[0])):
        if x+k[0]>512: x=0; y+=h; h=0
        P[k]=(x,y); x+=k[0]; h=max(h,k[1])
    H=y+h; n=np.zeros((H,512,4),np.uint8); nm=None if m is None else np.zeros((H,512,*m.shape[2:]),m.dtype)
    for k,(x0,y0) in P.items(): X,Y=R[k]; n[y0:y0+k[1],x0:x0+k[0]]=a[Y:Y+k[1],X:X+k[0]]; nm is not None and nm.__setitem__((slice(y0,y0+k[1]),slice(x0,x0+k[0])),m[Y:Y+k[1],X:X+k[0]])
    for u,k,X0,Y0 in F: u['uv']=[u['uv'][0]-X0+P[k][0],u['uv'][1]-Y0+P[k][1]]
    g['description']['texture_width']=512; g['description']['texture_height']=H; ecrit(f,J); Image.fromarray(n,'RGBA').save(RP+t+'.png'); nm is not None and Image.fromarray(nm).save(mer)
    print('v51 : filet rangé',im.size,'->',(512,H),len(P),'motifs')
_filet51()
# ---- ce qui coûtait pour rien
def _leger51():
    n=0; k0=k1=0
    DECOR=r"^(ecran_|etat_vif|panneau_|petits_ecrans|organe|holo|table_|bandeau|barriere|gyrophare|vital|cadre_vif|radar_vif|radar_mural|relais|largage|charge|borne_tp|expo|cable_pose|c4_colle|mine_posee|module_pose|guidage_pose|consigne|temoin|satellite|planete|espace|plateforme)"
    for f in glob.glob(RP+'entity/*.json'):
        if re.match(DECOR,os.path.basename(f)):
            j=lit(f); s=j['minecraft:client_entity']['description'].get('scripts',{})
            if s.pop('should_update_bones_and_effects_offscreen',None): n+=1; ecrit(f,j)
    for f in glob.glob(RP+'**/*.json',recursive=True)+glob.glob(BP+'**/*.json',recursive=True):
        t=open(f,encoding='utf-8').read(); k0+=len(t)
        try: u=json.dumps(json.loads(t),ensure_ascii=False,separators=(',',':'))
        except Exception: k1+=len(t); continue
        k1+=len(u); open(f,'w',encoding='utf-8').write(u)
    print('v51 : animations hors champ coupées sur',n,'décors ; fichiers de données',k0//2**20,'->',k1//2**20,'Mo')
_leger51()
