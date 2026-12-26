# ================================================================ v34 : murs, sols et plafonds redessinés (64 px, relief, matière), quatre variantes
from PIL import ImageFilter, ImageDraw, ImageFont
DB=f'{RP}textures/blocks/arsenal/'; N4=64; r4=np.random.default_rng(340); X4,Y4=np.meshgrid(np.arange(N4),np.arange(N4))
TT=lit(RP+'textures/terrain_texture.json'); TT['num_mip_levels']=4
TH4=[dict(p=(176,182,172),q=(112,118,106),s=(66,72,62),a=(120,255,150),l=(236,250,236),t=(70,84,66)),dict(p=(206,194,168),q=(138,124,100),s=(84,74,58),a=(255,186,76),l=(255,244,222),t=(110,84,48)),
     dict(p=(214,220,225),q=(130,140,150),s=(74,84,95),a=(86,196,255),l=(236,246,255),t=(52,92,126)),dict(p=(142,147,157),q=(98,103,113),s=(46,49,56),a=(255,74,62),l=(232,238,248),t=(150,52,44))]
def fl(a,r): return np.array(Image.fromarray(a.astype(np.float32),'F').filter(ImageFilter.BoxBlur(r))) if False else flou_(a,r)
def flou_(a,r):   # flou gaussien qui se raccorde d'un bloc à l'autre
    k=np.fft.fftfreq(N4)[:,None]**2+np.fft.fftfreq(N4)[None]**2; return np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*np.pi**2*r*r*k)).real
def gr(r,s=1.): z=flou_(r4.normal(0,1,(N4,N4)),r); return z/z.std()*s
def boite4(h,x0,y0,x1,y1,v,b=1):   # plaque en relief à bord chanfreiné
    d=np.minimum(np.minimum(X4-x0,x1-1-X4),np.minimum(Y4-y0,y1-1-Y4)); m=d>=0; h[m]=np.maximum(h[m],0)*0+v*np.clip((d[m]+1)/b,0,1) if b>1 else v; return m
def cuit(nom,c,h,metal,rug,lueur=None,lu=None,dirt=.5,al=None):
    """couleur + relief -> texture éclairée d'en haut à gauche, relief en niveaux de gris, matière"""
    gx=np.roll(h,-1,1)-np.roll(h,1,1); gy=np.roll(h,-1,0)-np.roll(h,1,0); li=np.clip(1-(gx*.075+gy*.11),.62,1.42); ao=np.clip(1+(h-flou_(h,3.2))*.075,.60,1.16); a=np.array(c,float)*li[...,None]*ao[...,None]
    sale=np.clip(gr(9)*.5+.5,0,1)*dirt; a*=(1-.13*sale)[...,None]; a*=(1+.014*gr(.6)+.022*gr(2.5))[...,None]
    ar=np.clip(-(flou_(h,1.1)-h)*1.1,0,1)*(gr(1.4)>-.35); a+= (np.minimum(255,a*1.22+12)-a)*(ar*.7)[...,None]
    if lueur is not None:
        g=np.clip(flou_(lueur,5),0,1); a=a*(1-.25*g[...,None])+np.array(lu,float)*g[...,None]*.55; w=np.minimum(255,np.array(lu,float)*.86+52); a=a*(1-lueur[...,None])+w*lueur[...,None]
    out=np.dstack([np.clip(a,0,255),np.full((N4,N4),255.) if al is None else al]).astype(np.uint8); Image.fromarray(out,'RGBA').save(DB+nom+'.png')
    R=np.broadcast_to(np.array(rug,float),(N4,N4))+.10*sale-.10*ar; M=np.broadcast_to(np.array(metal,float),(N4,N4)); E_=np.zeros((N4,N4)) if lueur is None else lueur*.72
    Image.fromarray((np.clip(np.dstack([M*(1-np.clip(E_*2,0,1)),E_,R]),0,1)*255).astype(np.uint8),'RGB').save(DB+nom+'_mer.png'); hh=np.clip(128+(h-np.median(h))*22,0,255).astype(np.uint8); Image.fromarray(hh,'L').save(DB+nom+'_h.png')
    json.dump({'format_version':'1.16.100','minecraft:texture_set':{'color':nom,'metalness_emissive_roughness':nom+'_mer','heightmap':nom+'_h'}},open(DB+nom+'.texture_set.json','w'),indent=1); TT['texture_data']['arsenal_'+nom]={'textures':'textures/blocks/arsenal/'+nom}
def joint(h,p=3.,ep=1):   # joint creux autour du bloc
    d=np.minimum(np.minimum(X4,N4-1-X4),np.minimum(Y4,N4-1-Y4)); h[d<ep]=-p; h[d==ep]=np.minimum(h[d==ep],-.4*p); return h
def vis4(h,pts):
    for x,y in pts:
        d=np.hypot(X4-x,Y4-y); h[d<2.6]=1.4; h[d<1.1]=.2; h[(abs(d-3.1)<.6)]-=1.2
def coul(c): return np.ones((N4,N4,3))*np.array(c,float)
def pochoir(a,t,x,y,s,c,op=.8):
    im=Image.new('L',(N4,N4)); d=ImageDraw.Draw(im); d.text((x,y),t,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',s),fill=255); m=np.array(im)/255*op*(gr(1.1)>-1.7); return a*(1-m[...,None])+np.array(c,float)*m[...,None]
def nom4(b,i,v): return f'{b}_{i}' if v==0 else f'{b}_{i}_{v}'
for i,t in enumerate(TH4):
    p,q,s,ac,lu,tr=(np.array(t[k],float) for k in 'pqsalt'); mp,rp=(.35,.46) if i==3 else (.12,.50)
    # --- mur : grande plaque lisse ; trois variantes pour casser la répétition
    for v in range(4):
        h=np.zeros((N4,N4)); a=coul(p); M=np.full((N4,N4),mp); boite4(h,2,2,62,62,1.6,3)
        if v==0: vis4(h,((8,8),(55,8),(8,55),(55,55)))
        if v==1:   # plaque en deux parties, bande basse teintée
            h[38:41]=-2; h[37]+=.7; m=(Y4>41)&(Y4<61)&(X4>2)&(X4<61); a[m]=p*.86; vis4(h,((8,8),(55,8),(8,51),(55,51))); a=pochoir(a,['A2','C7','D4','B9'][i],7,17,14,tr,.55)
        if v==2:   # trappe de visite et poignée
            boite4(h,13,13,51,51,-1.2,1); boite4(h,15,15,49,49,2.4,3); a[15:49,15:49]*=.95; vis4(h,((19,19),(44,19),(19,44),(44,44))); boite4(h,28,29,37,35,.2,1); boite4(h,30,31,35,33,3.4,2); a[31:33,30:35]=(150,154,160)
        if v==3:   # ouïes d'aération
            for y in range(16,48,6): h[y:y+3,12:52]=-3.2; a[y:y+3,12:52]*=.45; h[y+3,12:52]=2.6
            vis4(h,((7,8),(56,8),(7,55),(56,55)))
        cuit(nom4('panneau',i,v),a,joint(h),M,rp,dirt=.75)
    # --- mur à liseré : le tube lumineux est encastré ; une couleur par famille d'étages
    for b,cs in(('lisere',[ac,(70,226,255),(176,120,255),(255,214,84)]),('lisere_a',[(255,170,54)]),('lisere_r',[(255,72,52)])):
        for v,cl in enumerate(cs):
            h=np.zeros((N4,N4)); a=coul(p); boite4(h,2,2,62,62,1.6,3); h[20:44]=-1.8; h[18:20]=2.6; h[44:46]=2.6; a[20:44]=q*.55; a[18:20]=q*1.1; a[44:46]=q*1.1; h[28:36]=.8; L=np.zeros((N4,N4)); L[29:35]=1; L[:,0:1]*=.55; L[:,63:]*=.55; vis4(h,((8,9),(55,9),(8,54),(55,54))); cuit(nom4(b,i,v),a,joint(h),mp,rp,L,cl)
    # --- soubassement : plinthe et grille
    for v in range(2):
        h=np.zeros((N4,N4)); a=coul(s); h[:8]=2.6; a[:8]=q*1.12; h[8:10]=-2.4
        if v==0:
            for y in range(17,50,8): h[y:y+5,9:55]=-3; a[y:y+5,9:55]*=.42; h[y+5,9:55]=2.2
        else: boite4(h,8,15,56,55,1.8,3); vis4(h,((13,20),(50,20),(13,49),(50,49)))
        h[58:]=2; a[58:]=s*.8; h[:,:1]=-2.6; h[:,63:]=-2.6; cuit(nom4('soubassement',i,v),a,h,.45,.52,dirt=1)
    # --- sol : béton lissé, dalle striée, caillebotis, dalle usée
    for v in range(4):
        h=np.zeros((N4,N4)); a=coul(q*1.30); mm=np.full((N4,N4),.05); rr=np.full((N4,N4),.58); boite4(h,1,1,63,63,1.2,2)
        if v in(0,3): h+=gr(1.2,.10)+gr(6,.18)
        if v==1:
            k=((X4+Y4)%16<3)&((X4//16+Y4//16)%2==0)|((X4-Y4)%16<3)&((X4//16+Y4//16)%2==1); h[k&(X4>3)&(X4<60)&(Y4>3)&(Y4<60)]=2.6; a=coul(q*1.18); mm[:]=.55; rr[:]=.44
        if v==2:
            m=((X4%8<5)&(Y4%8<5))&(X4>5)&(X4<59)&(Y4>5)&(Y4<59); h[m]=-4; a=coul(q*1.15); a[m]=s*.35; mm[:]=.6; rr[:]=.45
        if v==3:
            z=gr(7); a*=(1-.16*np.clip(z,0,1.6))[...,None]; rr-=.22*np.clip(z,0,1); k=np.zeros((N4,N4)); x,y=10.,52.
            for _ in range(46): k[int(y)%64,int(x)%64]=1; x+=r4.uniform(.2,1.3); y-=r4.uniform(-.5,1.4)
            h-=k*2.4; a*=(1-.32*k)[...,None]
        cuit(nom4('dalle',i,v),a,joint(h,2.2),mm,rr,dirt=1)
    h=np.zeros((N4,N4)); a=coul(q*1.26); boite4(h,1,1,63,63,1.2,2); boite4(h,18,18,46,46,-2,1); a[18:46,18:46]=q*.5; L=np.zeros((N4,N4)); d_=np.maximum(abs(X4-31.5),abs(Y4-31.5)); L[(d_<11)&(d_>6)]=1; h[d_<6]=2; cuit(f'dalle_lum_{i}',a,joint(h,2.2),.2,.5,L,ac)
    # --- plafond
    for v in range(3):
        h=np.zeros((N4,N4)); a=coul(p*.97); boite4(h,2,2,62,62,1.4,3)
        if v==0:
            m=(X4%8>2)&(X4%8<6)&(Y4%8>2)&(Y4%8<6)&(X4>6)&(X4<58)&(Y4>6)&(Y4<58); h[m]=-2.4; a[m]*=.52
        if v==1: h[24:40]=-2.6; a[24:40]=s*.7; [h.__setitem__((slice(y,y+3),slice(None)),1.6) for y in(26,31,36)]; [a.__setitem__((slice(y,y+3),slice(None)),np.array(c,float)) for y,c in((26,(44,47,54)),(31,(150,60,46)),(36,(44,47,54)))]; h[24:40,28:36]=2.8; a[24:40,28:36]=q
        if v==2: boite4(h,11,11,53,53,-1.4,1); boite4(h,13,13,51,51,1.8,3); vis4(h,((18,18),(45,18),(18,45),(45,45)))
        cuit(nom4('plafond',i,v),a,joint(h,2.4),mp*.8,.6,dirt=.5)
    for b,cl in(('plafond_lum',lu),('plafond_rouge',np.array((255,64,44.))),('plafond_ambre',np.array((255,170,66.)))):
        h=np.zeros((N4,N4)); a=coul(p*.97); boite4(h,2,2,62,62,1.4,3); boite4(h,7,7,57,57,-1.6,1); a[7:57,7:57]=q*.8; L=np.zeros((N4,N4)); 
        for y0 in(10,34): L[y0:y0+20,10:54]=1; h[y0:y0+20,10:54]=.4
        L*=.93+.07*np.sin(X4/54*np.pi); cuit(f'{b}_{i}',a,joint(h,2.4),.2,.35,L,cl)
    # --- porte blindée
    h=np.zeros((N4,N4)); a=coul(s*1.12); boite4(h,2,2,62,62,1.8,3); boite4(h,6,7,58,24,2.8,3); boite4(h,6,27,58,42,2.8,3); a[7:24,6:58]=s*1.4; a[27:42,6:58]=s*1.28; k=((X4+Y4)//8%2)[...,None]; b=(Y4>45)&(Y4<58); a=np.where(b[...,None],k*np.array((232,182,48.))+(1-k)*np.array((30,31,34.)),a); vis4(h,((11,12),(52,12),(11,37),(52,37))); cuit(f'porte_{i}',a,joint(h,2.6),.6,.46,dirt=1)
# --- les autres blocs gardent leur dessin : relief tiré de l'image, matière tirée des couleurs
FAIT4={k.replace('arsenal_','') for k in TT['texture_data'] if os.path.exists(DB+k.replace('arsenal_','')+'.texture_set.json')}
LU4={'baie_face':.8,'clavier':.35,'bloc_chaud':.9,'bloc_tiede':.35,'filtre_face':.6,'alerte_bouton':.8,'cuve_pleine':.45,'cuve_mi':.35,'res_voyant':.9,'temoin':.9,**{f'poste_{k}':.75 for k in range(16)},'poste_cyber_0':.75,'poste_cyber_1':.75,**{f'gene_{k}':.8 for k in range(5)}}
for k,e in list(TT['texture_data'].items()):
    n=k.replace('arsenal_',''); f=DB+n+'.png'
    if n in FAIT4 or not os.path.exists(f): continue
    im=Image.open(f).convert('RGBA'); a=np.array(im).astype(float); c=a[...,:3]/255; mx,mn=c.max(-1),c.min(-1); s=(mx-mn)/np.maximum(mx,1e-3); gris=s<.22; M=np.where(gris,np.where(mx<.42,.6,.3),.0); R=np.where(gris,.48,.6); L=np.zeros(mx.shape)
    if n in LU4: L=np.clip((mx-.34)*2.2,0,1)*LU4[n]; M*=0; R=R*0+.3
    al=a[...,3]; 
    if (al<250).any() and n not in LU4: L=np.where((al>0)&(al<250)&(im.width>100),1-al/255,L) if im.width>100 else L; M*=.4; R*=.7
    Image.fromarray((np.clip(np.dstack([M,L,R]),0,1)*255).astype(np.uint8),'RGB').save(DB+n+'_mer.png'); json.dump({'format_version':'1.16.100','minecraft:texture_set':{'color':n,'metalness_emissive_roughness':n+'_mer'}},open(DB+n+'.texture_set.json','w'),indent=1)
# --- définitions : l'état « var » choisit la variante, posé par les scripts selon la position
NV4={'panneau':4,'dalle':4,'plafond':3,'soubassement':2,'lisere':4}
for b,n in NV4.items():
    f=BP+f'blocks/{b}.json'; j=lit(f); B=j['minecraft:block']; B['description']['states']={'arsenal:theme':[0,1,2,3],'arsenal:var':list(range(n))}; m0=B['components']['minecraft:material_instances']['*']
    B['permutations']=[{'condition':f"q.block_state('arsenal:theme') == {i} && q.block_state('arsenal:var') == {v}",'components':{'minecraft:material_instances':{'*':{**m0,'texture':'arsenal_'+nom4(b,i,v)}}}} for i in range(4) for v in range(n) if i or v]; ecrit(f,j)
ecrit(RP+'textures/terrain_texture.json',TT)
for b,l in(('dalle_lum',12),('lisere',9),('lisere_a',9),('lisere_r',9)): f=BP+f'blocks/{b}.json'; j=lit(f); j['minecraft:block']['components']['minecraft:light_emission']=l; ecrit(f,j)
