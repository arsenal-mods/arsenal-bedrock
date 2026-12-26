"""v40 : les deux camions-lanceurs à taille réelle. 16 unités = 1 mètre. L'avant regarde -z."""
import math,json,numpy as np
from PIL import Image
import finition34 as X
class Mod:
    def __init__(s,nom,dens,larg): s.n=nom; s.d=dens; s.W=larg; s.B={}; s.o=[]; s.F=[]; s.cle={}
    def os(s,n,pere=None,piv=(0,0,0)): s.B[n]={'name':n,'pivot':list(map(float,piv)),'cubes':[],**({'parent':pere} if pere else {})}; s.o.append(n); return s
    def c(s,b,x,y,z,w,h,d,m,rot=None,piv=None,sans='',des={},cle=None,dens=1.):
        '''boîte : x au centre, y et z au bas et à l'avant'''
        q={'origin':[x-w/2,y,z],'size':[w,h,d],'uv':{}}
        if rot: q['rotation']=list(map(float,rot)); q['pivot']=list(map(float,piv or (x,y+h/2,z+d/2)))
        s.B[b]['cubes'].append(q); D={'north':(w,h),'south':(w,h),'east':(d,h),'west':(d,h),'up':(w,d),'down':(w,d)}
        for f,(a,e) in D.items():
            if f[0] in sans or a<=0 or e<=0: continue
            s.F.append((q,f,a,e,m,des.get(f) or des.get('*'),(cle,f) if cle else None,dens))
        return s
    def p(s,b,x,*a,**k): return s.c(b,x,*a,**k).c(b,-x,*a,**k)
    def cyl(s,b,x,y,z,r,l,m,ax='z',n=6,bout=None,cle=None,des={},avant=True,arriere=True):
        '''cylindre à 2n pans ; les bouts sont de vrais disques découpés dans la texture'''
        c=2*r*math.tan(math.pi/(2*n))
        for i in range(n):
            a=180.*i/n
            if ax=='z': s.c(b,x,y-r,z,c,2*r,l,m,(0,0,a),(x,y,z+l/2),sans='nsew',cle=cle and cle+'f',des=des)
            elif ax=='y': s.c(b,x,y,z-r,c,l,2*r,m,(0,a,0),(x,y+l/2,z),sans='udew',cle=cle and cle+'f',des=des)
            else: s.c(b,x+l/2,y-r,z-c/2,l,2*r,c,m,(a,0,0),(x+l/2,y,z),sans='nsew',cle=cle and cle+'f',des=des)
        if bout:
            R=r*1.02
            if ax=='z': s.c(b,x,y-R,z-.02,2*R,2*R,l+.04,bout,sans=('n' if not avant else '')+('s' if not arriere else '')+'ewud',cle=cle and cle+'b')
            elif ax=='y': s.c(b,x,y-.02,z-R,2*R,l+.04,2*R,bout,sans='nsew',cle=cle and cle+'b')
            else: s.c(b,x+l/2,y-R,z-R,l+.04,2*R,2*R,bout,sans='nsud',cle=cle and cle+'b')
        return s
    def range(s):
        P={}; L=[]
        for i,(q,f,a,e,m,des,k,dn) in enumerate(s.F):
            w,h=max(2,round(a*s.d*dn)),max(2,round(e*s.d*dn)); w=min(w,s.W-2); key=k or i
            if key not in P: P[key]=None; L.append((key,w,h))
        L.sort(key=lambda t:(-t[2],-t[1])); x=y=hh=0; et=[]
        for key,w,h in L:   # étagères, avec retour dans les trous
            for t in et:
                if t[0]+w+1<=s.W and h+1<=t[2]: P[key]=(t[0],t[1],w,h); t[0]+=w+1; break
            else: et.append([w+1,y,h+1]); P[key]=(0,y,w,h); y+=h+1
        s.H=int(math.ceil(y/16)*16); s.R=[]
        for i,(q,f,a,e,m,des,k,dn) in enumerate(s.F): r=P[k or i]; q['uv'][f]={'uv':[r[0],r[1]],'uv_size':[r[2],r[3]]}; s.R.append((r,m,des,f,q))
        return s
    def ecrit(s,rp):
        s.range(); g={'format_version':'1.16.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.'+s.n,'texture_width':s.W,'texture_height':s.H,'visible_bounds_width':44,'visible_bounds_height':52,'visible_bounds_offset':[0,10,0]},'bones':[s.B[k] for k in s.o]}]}
        json.dump(g,open(rp+f'models/entity/{s.n}.geo.json','w'),default=float); return g
LIV={'usine':((150,156,154),(150,156,154),(144,150,148),(96,92,84)),'olive':((88,94,62),(56,63,43),(121,111,80),(132,120,92)),'desert':((190,166,122),(154,126,86),(210,194,156),(200,178,138)),'arctique':((212,217,218),(158,168,174),(112,124,130),(190,190,184)),'nuit':((47,51,58),(32,35,40),(64,71,80),(74,74,74))}
def bruit3(p,k,g):
    q=p/k; i=np.floor(q).astype(np.int64); f=q-i; f=f*f*(3-2*f); r=0
    for a in range(8):
        d=np.array([a&1,a>>1&1,a>>2]); j=i+d; h=((j[...,0]*374761393+j[...,1]*668265263+j[...,2]*2147483647+g*99991)&0xffffffff); h=((h^(h>>13))*1274126177)&0xffffffff; h=((h^(h>>16))&0xffffff)/16777215.
        r=r+h*np.prod(np.where(d==1,f,1-f),-1)
    return r
FIXE={'noir':(38,40,43),'pneu':(30,30,31),'acier':(112,116,118),'clair':(166,170,170),'verre':(34,48,58),'joint':(20,21,23),'rouge':(150,34,28),'orange':(214,120,36),'chrome':(176,182,186),'gaine':(26,27,29)}
CHIF={**{k:v for k,v in X.CH3.items()},**{c:[int(b) for b in m] for c,m in {'M':'101111111101101','U':'101101101101111','S':'111100111001111','O':'111101101101111','P':'111101111100100','E':'111100110100111','N':'110101101101101','G':'111100101101111','I':'111010010010111','L':'100100100100111','V':'101101101101010','D':'110101101101110'}.items()}}
def ecrire(a,x,y,t,k,col):
    for i,ch in enumerate(t):
        if ch not in CHIF: continue
        for z,v in enumerate(CHIF[ch]):
            if v: a[y+z//3*k:y+z//3*k+k,x+(i*4+z%3)*k:x+(i*4+z%3)*k+k,:3]=col
def peindre(M,rp,liv):
    '''chaque pixel est peint d'après sa vraie place sur le camion : le camouflage passe d'une pièce à l'autre sans couture'''
    G=X.geometrie(M.n,M.W); F,I=G[1],G[2]; A=np.zeros((M.H,M.W,4),np.float32); vu=set(); c1,c2,c3,pou=[np.array(c,float) for c in LIV[liv]]; rg=np.random.default_rng(7)
    for q,i in zip(F,I):
        x,y,w,h=i[:4]
        if (x,y) in vu: continue
        vu.add((x,y)); r=next(t for t in M._par[(x,y)]); m,des=r[1],r[2]; u=(np.arange(w)+.5)/w; v=(np.arange(h)+.5)/h; P=q[:3]+u[None,:,None]*q[3:6]+v[:,None,None]*q[6:9]; al=np.full((h,w),255.); g=rg.normal(0,1,(h,w)); base=m.split(':')[0]
        if base in('peint','peint2') and hasattr(M,'camo'): c=M.camo(P,c1,c2,c3,bruit3)*(.82 if base=='peint2' else 1.)
        elif base in('peint','peint2'):
            n=bruit3(P,34.,1)*.7+bruit3(P,13.,2)*.3; n2=bruit3(P+91,30.,3)*.7+bruit3(P,11.,4)*.3
            c=np.where((n>.57)[...,None],c2,np.where((n2>.62)[...,None],c3,c1)); 
            if base=='peint2': c=c*.80
        elif base=='c': c=np.zeros((h,w,3))+np.array(list(map(int,m.split(':')[1].split(','))),float)
        elif base in FIXE: c=np.zeros((h,w,3))+np.array(FIXE[base],float)
        elif base=='jante': c=np.zeros((h,w,3))+c1*.92
        else: c=np.zeros((h,w,3))+90.
        c=c*(1+g[...,None]*.022)*(1+(bruit3(P,7.,9)-.5)[...,None]*.09)
        if base not in('verre',) :   # poussière de la route : dense au ras du sol, elle s'efface vers le haut
            d=np.clip((26-P[...,1])/26,0,1)**1.3*(.30+.75*bruit3(P,9.,5))*(.62 if base!='pneu' else .42); d=np.where(q[10]>.5,np.maximum(d,.10*bruit3(P,12.,6)),d); d=d*getattr(M,'pous',1.); c=c*(1-d[...,None])+pou*d[...,None]*.92
        px,py=np.meshgrid(np.arange(w),np.arange(h)); D=des or ''
        if m.endswith(':rond') or base=='jante':
            a=np.hypot((px+.5)/w-.5,(py+.5)/h-.5)*2; al=np.where(a<=1.,255.,0.)
            if base=='jante':
                t=np.degrees(np.arctan2(py-h/2+.5,px-w/2+.5)); c=np.where((a>.66)[...,None],np.array(FIXE['pneu'],float)*(1+.10*g[...,None]*.3),c); c=np.where(((a>.66)&(a<.70))[...,None],c*.6,c); c=np.where(((a>.90)&(np.mod(t+180,15)<6))[...,None],c*.62,c)
                c=np.where(((a>.80)&(a<.83))[...,None],c*1.35,c); c=np.where(((a<.66)&(a>.60))[...,None],c*1.22,c); c=np.where(((a<.60)&(a>.42))[...,None],c*.66,c); bo=(np.abs(a-.34)<.055)&(np.mod(t+180,36)<17); c=np.where(bo[...,None],np.array((150,152,150.)),c); c=np.where((a<.20)[...,None],c1*.6,c); c=np.where((a<.10)[...,None],np.array((120,122,120.)),c)
            elif 'fond' in D: c=np.where((a>.88)[...,None],c*1.25,c); c=np.where((np.abs(a-.62)<.03)[...,None],c*.6,c); t=np.degrees(np.arctan2(py-h/2+.5,px-w/2+.5)); c=np.where(((np.abs(a-.80)<.05)&(np.mod(t+180,30)<9))[...,None],np.array((158,158,154.)),c); c=np.where((np.abs(a)<.13)[...,None],c*1.3,c)
        if base=='verre':
            t=(px/w+py/h*.8); c=c*(1.35-.6*py[...,None]/h); c=np.where(((np.mod(t*1.3,1.)>.42)&(np.mod(t*1.3,1.)<.60))[...,None],c*1.7+16,c); bd=(px<1)|(px>=w-1)|(py<1)|(py>=h-1); c=np.where(bd[...,None],np.array((18,19,21.)),c)
        k=max(1,int(round(M.d/2)))
        if 'grille' in D: z=np.mod(py,4*k); c=np.where((z<2*k)[...,None],c*.34,np.where((z<3*k)[...,None],c*1.12,c)); bd=(px<2)|(px>=w-2)|(py<2)|(py>=h-2); c=np.where(bd[...,None],c1*.9,c)
        def cadre(x0,y0,x1,y1,f=.52):
            for a_ in range(k): c[y0+a_,x0:x1]*=f; c[y1-1-a_,x0:x1]*=f; c[y0:y1,x0+a_]*=f; c[y0:y1,x1-1-a_]*=f
            c[min(h-1,y0+k),x0+k:x1-k]*=1.22
        if 'porte' in D and w>16 and h>16: cadre(2*k,2*k,w-2*k,h-k); c[int(h*.60):int(h*.60)+2*k,int(w*.72):int(w*.72)+6*k]=(24,25,27); c[int(h*.60)-1,int(w*.72):int(w*.72)+6*k]=(150,152,150)
        if 'trappe' in D and w>14 and h>10:
            nb=max(1,int(round(w/(34*k))))
            for a_ in range(nb):
                x0=int(w*a_/nb)+2*k; x1=int(w*(a_+1)/nb)-2*k; cadre(x0,2*k,x1,h-2*k); mi=(x0+x1)//2
                for b_ in(x0+4*k,x1-6*k): c[h-5*k:h-3*k,b_:b_+2*k]=(150,152,148); c[h-3*k:h-2*k,b_:b_+2*k]*=.5
                c[3*k:4*k,x0+4*k:x0+9*k]*=.6; c[3*k:4*k,x1-9*k:x1-4*k]*=.6
        if 'danger' in D: z=np.mod(px+py,8*k)<4*k; c=np.where(z[...,None],np.array((206,160,40.)),np.array((30,31,33.)))*(1+g[...,None]*.03)
        if 'larme' in D: z=(np.mod(px+(np.mod(py,8)>=4)*4,8)<3)&(np.mod(py,4)<2); c=np.where(z[...,None],c*1.32,c)
        if 'cercle' in D: z=np.mod(P[...,2]+400,22)<2.4; c=np.where(z[...,None],c*.58,c); z=np.mod(P[...,2]+397.8,22)<1.; c=np.where(z[...,None],c*1.3,c)
        if 'phare' in D: a=np.hypot((px+.5)/w-.5,(py+.5)/h-.5)*2; c=np.where((a<.92)[...,None],np.array((255,246,214.)),np.array((60,62,64.))); c=np.where((a<.5)[...,None],np.array((255,255,246.)),c); al=np.where(a<.92,206.,255.)
        if 'feu' in D: c=np.zeros((h,w,3))+np.array((232,54,36.) if 'orange' not in D else (255,160,50.)); al=np.full((h,w),206.); bd=(px<1)|(px>=w-1)|(py<1)|(py>=h-1); c[bd]=(40,20,18); al=np.where(bd,255.,al)
        if 'bobine' in D: z=np.mod(px if 'bobinex' in D else py,3*k); c=np.where((z<k)[...,None],c*.55,np.where((z<2*k)[...,None],c*1.18,c))
        if 'plis' in D: z=np.mod(py,6*k); c=c*(.55+.55*np.abs(z/(6*k)-.5)*2)[...,None]
        if 'vis' in D and min(w,h)>=8*k:
            for a_,b_ in((2,2),(w//k-4,2),(2,h//k-4),(w//k-4,h//k-4)): c[b_*k:b_*k+2*k,a_*k:a_*k+2*k]=np.minimum(255,c1*1.25); c[b_*k+2*k-1,a_*k:a_*k+2*k]*=.55
        if 'led=' in D:
            col=np.array(list(map(int,D.split('led=')[1].split('|')[0].split(','))),float); c=np.zeros((h,w,3))+col; bd=np.minimum(np.minimum(px,w-1-px),np.minimum(py,h-1-py)); c=np.where((bd<1)[...,None],col*.62,np.where((bd>=min(w,h)*.3)[...,None],np.minimum(255,col*1.1+40),c)); al=np.full((h,w),206.)
        if 'voile' in D: c=np.zeros((h,w,3))+np.array((120,232,255.)); al=np.where(rg.random((h,1))*np.ones((1,w))<.30+.62*((py+1.)/h),200.,0.); c=c*(.55+.6*(py[...,None]/h))
        if 'cadran' in D:
            a=np.hypot((px+.5)/w-.5,(py+.5)/h-.5)*2; t=np.degrees(np.arctan2(py-h/2+.5,px-w/2+.5)); c=np.where((a<1)[...,None],np.array((228,228,216.)),c); c=np.where(((a>.86)&(a<=1))[...,None],np.array((52,54,56.)),c); c=np.where(((a>.62)&(a<.82)&(np.mod(t+180,30)<8))[...,None],np.array((40,40,42.)),c); c=np.where(((a>.62)&(a<.82)&(t>-60)&(t<20))[...,None],np.array((200,50,36.)),c); al=np.where(a<=1,255.,0.)
        if 'ecran=' in D:
            q_=int(D.split('ecran=')[1].split('|')[0]); r2=np.random.default_rng(q_*7+3); hue=[(90,255,170),(90,210,255),(255,190,80),(255,110,90)][q_%4]; H_=np.array(hue,float); c=np.zeros((h,w,3))+H_*.10+np.array((4,8,10.)); f=np.zeros((h,w))
            if q_%3==0:
                for a_ in range(3*k,h-3*k,3*k): l_=int((w-6*k)*r2.uniform(.25,1)); f[a_:a_+k,3*k:3*k+l_]=r2.uniform(.45,1)
            elif q_%3==1:
                y_=h/2; 
                for a_ in range(2*k,w-2*k): y_=h/2+h*.30*np.sin(a_*.28)*np.sin(a_*.07+q_); f[int(y_):int(y_)+k,a_]=1
                f[h//2,::3]=np.maximum(f[h//2,::3],.3); f[::3,w//2]=np.maximum(f[::3,w//2],.3)
            else:
                nb=max(3,w//(4*k))
                for a_ in range(nb): z_=int((h-5*k)*r2.uniform(.2,1)); f[h-2*k-z_:h-2*k,2*k+a_*(w-4*k)//nb:2*k+a_*(w-4*k)//nb+2*k]=.85
            c=c+f[...,None]*H_*.9; c=c*(1-.14*(np.mod(py,2)==1))[...,None]; bd=(px<k)|(px>=w-k)|(py<k)|(py>=h-k); c[bd]=(22,24,26); al=np.where(bd,255.,206.)
        if hasattr(M,'decor'): c,al=M.decor(c,al,D,w,h,px,py,P,q,k,rg,c1,base)
        for t in D.split('|'):
            if t.startswith('txt='):
                _,tx,fx,fy,kk=t.replace('=',',').split(','); kk=int(kk)*k; X0=int(float(fx)*w); Y0=int(float(fy)*h); T=np.zeros((h+40,w+400,4)); 
                ecrire(T[...,:],X0,Y0,tx,kk,(1,1,1)); z=(T[:h,:w,0]>0)&(rg.random((h,w))>.05); c=np.where(z[...,None],np.array((226,226,214.)) if liv!='arctique' else np.array((44,48,52.)),c)
        A[y:y+h,x:x+w]=np.dstack([np.clip(c,0,255),al])
    # le bord de chaque case déborde d'un pixel : aucune ligne claire aux jointures
    im=A.copy(); vide=A[...,3]==0
    for dx,dy in((1,0),(0,1)): t=np.roll(A,(dy,dx),(0,1)); z=vide&(t[...,3]>0)&(im[...,3]==0); im[z]=t[z]
    plein=np.zeros((M.H,M.W),bool)
    for (x,y),l in M._par.items(): r=l[0][0]; plein[r[1]:r[1]+r[3],r[0]:r[0]+r[2]]=1
    im[plein]=A[plein]; Image.fromarray(im.astype(np.uint8),'RGBA').save(rp+f'textures/entity/arsenal/{M.n}_{liv}.png')
def roues(m,xs,zs,r,l,jante='jante'):
    for i,z in enumerate(zs):
        for s in(1,-1):
            b=f"roue{i}{'d' if s>0 else 'g'}"; m.os(b,'fixe',(s*xs,r,z)); m.cyl(b,s*xs-l/2,r,z,r,l,'pneu','x',6,cle='pneu'); m.c(b,s*xs,0,z-r,l+.06,2*r,2*r,'jante',sans='nsud'+('w' if s>0 else 'e'),cle='jante')
            for a in range(6): m.c(b,s*xs,r-1,z-r-.28,l*.98,2,.5,'pneu',(a*60.,0,0),(s*xs,r,z),sans='ud',cle='crampon')
def essentiel(m,piv): 
    m.os('racine').os('fixe','racine').os('lampe_v','racine').os('lampe_a','racine').os('lampe_r','racine').os('tube','racine',piv)
def gyro(m,x,y,z):
    for b,c in(('lampe_v','v'),('lampe_a','a'),('lampe_r','r')): m.B[b]['pivot']=[x,y,z]; m.c(b,x,y,z-1.6,3.2,3.4,3.2,'lum_'+c,des={'*':'feu'+('orange' if c=='a' else '')})
    m.c('fixe',x,y-2,z-2.2,4.4,2,4.4,'noir')
def verin(m,b,x,y,z,r=2.6): # béquille : la jambe descend jusqu'au sol
    m.c('fixe',x,y,z-4,8,15,8,'peint2',des={'*':'trappe'}); m.os(b,'fixe',(x,y,z)); m.cyl(b,x,y+1.5,z,r,13,'chrome','y',4,cle='jambe'); m.c(b,x,y,z-5.5,11,1.6,11,'acier',des={'up':'larme'},cle='pied')
def mat43(m,x,z,y,_):
    '''mât radar télescopique : rentré dans le bloc technique, il sort pour le tir'''
    m.c('fixe',x,y,z-3.4,7.4,1.6,7.4,'acier'); m.os('mat_a','racine',(x,y,z)).c('mat_a',x,y-12,z-1.7,3.4,14,3.4,'peint2').c('mat_a',x,y+1.4,z-2.2,4.4,1.2,4.4,'acier')
    m.os('mat_b','mat_a',(x,y,z)).c('mat_b',x,y-10,z-1.1,2.2,13,2.2,'chrome'); m.os('parabole','mat_b',(x,y+3,z)).c('parabole',x,y+3,z-2,4,2,4,'noir').c('parabole',x,y+5,z-1.6,15,6.4,1.6,'peint2',des={'north':'grille','south':'trappe'}).c('parabole',x,y+5.6,z+.4,3,4,3.4,'noir').c('parabole',x-5.6,y+11.4,z-1.2,1.,3,1.,'acier').c('parabole',x+5.6,y+11.4,z-1.2,1.,3,1.,'acier')
def ventilo43(m,x,y,z):
    m.os('ventilo','fixe',(x,y,z))
    for a in range(3): m.c('ventilo',x,y,z-1,8.4,.5,2,'acier',(0,a*60,0),(x,y,z))
    m.c('ventilo',x,y-.3,z-1.3,2.6,1.3,2.6,'rouge')
def bastion():
    m=Mod('camion_bastion',2.,1024); essentiel(m,(0,26,92)); f='fixe'
    m.p(f,9,13,-96,4,8,194,'peint2').c(f,0,14.5,-90,14,3,180,'noir')
    for z in(-88,-55,-10,34,72,92): m.c(f,0,14,z,22,5,3,'noir')
    m.c(f,0,21,-40,46,2,140,'peint2',des={'up':'larme'}); m.p(f,23.4,18.5,-40,1.2,4.5,140,'peint2')
    roues(m,19.2,(-72,-37,18,53),11.2,8.6)
    for z in(-72,-37,18,53): m.cyl(f,-15,11.2,z,3.4,30,'noir','x',4,cle='essieu').c(f,0,8.2,z-4,9,7,8,'noir')
    # cabine avancée : pare-brise incliné en deux vitres, quatre portes
    m.c(f,0,20,-100,48,14,44,'peint',des={'east':'txt=347,.03,.42,1','west':'txt=347,.84,.42,1'}).c(f,0,34,-93,47,17,37,'peint').c(f,0,50.6,-91,44,1.6,34,'peint',des={'up':'trappe'})
    m.c(f,0,34,-100,47,18.6,3,'peint',(-22.,0,0),(0,34,-98.5)); 
    for s in(1,-1): m.c(f,s*11.2,36.6,-100.4,20,13,1,'verre',(-22.,0,0),(s*11.2,34,-98.5),sans='s'); m.c(f,s*23.6,37.4,-89,.8,11,14,'verre',sans='we'[s<0] if 0 else '',cle='vitre'); m.c(f,s*23.6,37.4,-72,.8,11,12,'verre',cle='vitre2'); m.c(f,s*24.05,20.6,-91,.5,14,18,'peint',des={'east':'porte','west':'porte'}); m.c(f,s*24.05,20.6,-72.4,.5,14,15,'peint',des={'east':'porte','west':'porte'})
    for s in(1,-1):
        m.c(f,s*17,24,-100.7,8,6,1.2,'noir',des={'north':'phare'},cle='phare'); m.c(f,s*22,31.4,-100.6,3,2.4,1.,'noir',des={'north':'feuorange'},cle='cligno'); m.c(f,s*26.6,38,-97,1.2,10,5,'noir',cle='retro'); m.c(f,s*25,46.5,-95.6,4,1,1,'noir'); m.c(f,s*20.5,13,-93,7,1.4,10,'acier',des={'up':'larme'},cle='marche'); m.c(f,s*23.6,12.6,-66.5,1.2,1.6,8,'acier')
        m.c(f,s*8,50.8,-60,1,26,1,'noir') if s>0 else m.c(f,s*20,50.8,-62,.8,18,.8,'noir'); m.c(f,s*12,45.2,-101.6,.8,.8,9,'noir',(-14,0,0)) if 0 else None
        m.c(f,s*14,51.8,-90.6,6,3.4,3.4,'noir',des={'north':'phare'},cle='rampe')
    m.c(f,0,12.5,-103,49,8,4,'noir').p(f,16,15,-104.6,3.4,3,2,'rouge').p(f,6,14,-104.8,3,4.6,2,'acier').c(f,0,24.6,-100.8,17,6,1,'noir',des={'north':'grille'})
    # bloc technique derrière la cabine
    m.c(f,0,23,-55,46,25,13,'peint2',des={'west':'grille','east':'grille','south':'trappe'}).c(f,0,48,-54,40,3,11,'peint2',des={'up':'grille'}).cyl(f,16,51,-49,2.6,9,'acier','y',4,'noir:rond').c(f,-14,51,-52,10,4,7,'noir',des={'*':'grille'})
    # flancs : coffres, réservoir, roue de secours, béquilles
    for s in(1,-1):
        m.c(f,s*18.5,6,-22,10,14,15,'peint2',des={'east':'trappe','west':'trappe'}); m.cyl(f,s*18.6,12.5,-5.6,5.6,11,'peint2','z',6,'peint2:rond',cle='res'); m.c(f,s*18.6,6.4,-3.4,1.2,12.6,1.2,'noir').c(f,s*18.6,6.4,3,1.2,12.6,1.2,'noir')
        m.c(f,s*18.5,7,67.5,10,13,14,'peint2',des={'east':'trappe','west':'trappe'}); 
        for z in(18,53): m.c(f,s*19.2,23,z-13.5,10,1.4,27,'peint2'); m.c(f,s*19.2,6,z+13.4,9,15,.6,'noir')
        m.c(f,s*19.2,18,-51.4,9,1.4,28,'peint2').c(f,s*19.2,4,-22.6,9,15,.6,'noir')
        for z,n in((33.5,0),(88,1)): verin(m,f"pied{n}{'d' if s>0 else 'g'}",s*21,7,z)
        m.c(f,s*20.5,19,95.6,5,4,1,'noir',des={'south':'feu'},cle='feu_ar').c(f,s*14.6,19,95.6,5,4,1,'noir',des={'south':'feuorange'},cle='feu_ar2').c(f,s*22.6,24.6,-36,.6,5,128,'acier') if 0 else m.c(f,s*20.5,19,95.6,5,4,1,'noir',des={'south':'feu'},cle='feu_ar').c(f,s*14.6,19,95.6,5,4,1,'noir',des={'south':'feuorange'},cle='feu_ar2')
        for z in range(-34,84,16): m.c(f,s*22.6,23,z,.8,6,.8,'acier',cle='poteau')
        m.c(f,s*22.6,28.6,-34,.8,.8,113,'acier')
    m.c(f,0,12,94,48,6,2.4,'peint2',des={'south':'danger'}).c(f,0,10,96,6,7,3,'acier').p(f,6.5,20,86,5,12,12,'peint2',des={'east':'trappe','west':'trappe'}).cyl(f,-10,26,92,3.2,20,'acier','x',5,'acier:rond')
    # berceau et vérins de levage
    for z in(-30,22,60): m.c(f,0,23,z,34,6,5,'peint2').p(f,14,28,z,5,4,5,'noir')
    m.os('bras','racine',(0,24,40)); m.p('bras',0.01 if 0 else 19.0,21.4,18,5.2,5.2,24,'peint2').p('bras',19,20,38,7,8,6,'acier')
    m.os('tige','bras',(0,24,40)); m.p('tige',19,22.4,16,3.2,3.2,24,'chrome',des={'*':''})
    # deux conteneurs annelés
    t='tube'
    for s in(1,-1):
        m.cyl(t,s*9,40,-40,7.6,136,'peint','z',6,'peint:rond',cle=None if s>0 else None,des={'*':'cercle'},avant=False)
        for z in(-38,-16,6,28,50,72,90): m.cyl(t,s*9,40,z,8.3,3.4,'peint2','z',6,cle='bague')
        m.c(t,s*9,47.2,-30,3,1.8,118,'peint2'); m.c(t,s*16.6,42,-6,1.2,5,30,'noir',des={'*':'txt=3M22,.06,.16,1'})
        b='bouchon_a' if s>0 else 'bouchon_b'; m.os(b,'tube',(s*9,40,-41)); m.cyl(b,s*9,40,-43,8.1,3.2,'rouge','z',6,'rouge:rond',cle='bouchon',des={'*':'fond'},arriere=False)
    for z in(-24,18,64): m.c(t,0,31,z,32,3,6,'peint2').c(t,0,36,z+1,8,9,4,'peint2')
    m.p(t,19,31,16,4,7,9,'acier').p(t,9,25,86,8,16,10,'peint2'); m.cyl(t,-1.6,47.6,-28,1.6,112,'gaine','z',4,cle='gaine')
    mat43(m,17,-50,51,(0,40)); ventilo43(m,-14,55.2,-48.5); gyro(m,-17,54.8,-66); return m
def geant():
    m=Mod('camion_geant',1.6,1024); essentiel(m,(0,28,126)); f='fixe'
    m.p(f,10,14,-132,5,9,268,'peint2').c(f,0,15.5,-126,16,3,256,'noir')
    for z in range(-120,130,26): m.c(f,0,15,z,24,6,3,'noir')
    m.c(f,0,23,-86,52,2.2,222,'peint2',des={'up':'larme'}).p(f,26.4,20,-86,1.2,5.4,222,'peint2')
    ax=(-112,-84,-50,-22,16,44,72,100); roues(m,21.4,ax,12.2,9.6)
    for z in ax: m.cyl(f,-17,12.2,z,3.8,34,'noir','x',4,cle='essieu').c(f,0,9,z-4,10,8,8,'noir')
    # deux cabines séparées : le missile passe entre elles
    for s in(1,-1):
        o='east' if s>0 else 'west'
        m.c(f,s*18.6,22,-138,17,15,44,'peint',des={'east':'txt=512,.03,.40,1','west':'txt=512,.84,.40,1'}).c(f,s*18.6,37,-131,16.6,18,37,'peint').c(f,s*18.6,54.8,-129,15,1.6,34,'peint',des={'up':'trappe'})
        m.c(f,s*18.6,37,-138,16.6,19.4,3,'peint',(-20.,0,0),(s*18.6,37,-136.5)).c(f,s*18.6,39.6,-138.4,14.4,13.6,1,'verre',(-20.,0,0),(s*18.6,37,-136.5),sans='s')
        for z,l in((-127,14),(-110,12)): m.c(f,s*27.1,40.6,z,.8,11.6,l,'verre'); m.c(f,s*27.2,22.8,z-1.6,.5,15,l+3.4,'peint',des={'east':'porte','west':'porte'})
        m.c(f,s*21,27,-138.7,8,6.4,1.2,'noir',des={'north':'phare'},cle='phare').c(f,s*13.4,27,-138.6,4,3,1,'noir',des={'north':'feuorange'},cle='cligno').c(f,s*30,41,-134,1.2,11,5.4,'noir',cle='retro').c(f,s*28.4,50,-132.6,4,1,1,'noir').c(f,s*21,13.6,-131,8,1.4,11,'acier',des={'up':'larme'},cle='marche').c(f,s*18.6,56.2,-128.6,8,3.6,3.4,'noir',des={'north':'phare'},cle='rampe')
        m.c(f,s*20,25,-92,15,26,10,'peint2',des={o:'grille','south':'trappe'}).cyl(f,s*23,51,-87,2.6,9,'acier','y',4,'noir:rond')
        for a,b in((-73,14),(-9,14),(56.5,3)): 
            if b>5: m.c(f,s*21,7,a,10.4,15,b+2,'peint2',des={'east':'trappe','west':'trappe'})
        m.cyl(f,s*21,14,-6+0,0.01 if 0 else 6,10,'peint2','z',6,'peint2:rond',cle='res')
        for z0,z1 in((-126,-70),(-64,-8),(2,58),(58,114)): m.c(f,s*21.4,26,z0,10.8,1.5,z1-z0,'peint2')
        for z in(-69,-7,114): m.c(f,s*21.4,7,z,10,16,.6,'noir')
        for z,n in((-67,0),(120,1)): verin(m,f"pied{n}{'d' if s>0 else 'g'}",s*23.5,8,z)
        m.c(f,s*22,21,135.6,5.6,4.4,1,'noir',des={'south':'feu'},cle='feu_ar').c(f,s*15.6,21,135.6,5.6,4.4,1,'noir',des={'south':'feuorange'},cle='feu_ar2')
        for z in range(-80,116,18): m.c(f,s*25.6,25,z,.8,7,.8,'acier',cle='poteau')
        m.c(f,s*25.6,31.6,-80,.8,.8,181,'acier')
    m.c(f,0,13,-141,55,9,4,'noir').p(f,17,16,-142.6,3.4,3,2,'rouge').p(f,6,15,-142.8,3,5,2,'acier').c(f,0,22,-136,20,6,40,'peint2',des={'north':'grille'}).c(f,0,13,134,53,7,2.6,'peint2',des={'south':'danger'}).c(f,0,11,136,6,7,3,'acier').p(f,8,22,120,6,12,13,'peint2',des={'east':'trappe','west':'trappe'}).cyl(f,-12,28,126,3.6,24,'acier','x',5,'acier:rond')
    for z in(-60,-4,50,92): m.c(f,0,25,z,36,7,6,'peint2').p(f,15,31,z,6,4,6,'noir')
    m.os('bras','racine',(0,26,58)); m.p('bras',22.5,23,30,6,6,28,'peint2').p('bras',22.5,21.6,56,8,9,7,'acier'); m.os('tige','bras',(0,26,58)); m.p('tige',22.5,24.2,28,3.8,3.8,28,'chrome')
    t='tube'; m.cyl(t,0,46,-148,14,280,'peint','z',8,'peint:rond',des={'*':'cercle'},avant=False).cyl(t,0,46,-152,13,6,'noir','z',8,'noir:rond',des={'*':'fond'},arriere=False)
    for z in(-140,-112,-76,-40,-4,32,68,100,122): m.cyl(t,0,46,z,15.1,5,'peint2','z',8,cle='bague')
    m.c(t,0,59.4,-138,4.4,2.6,258,'peint2').p(t,14.4,42,-20,1.4,8,60,'noir',des={'*':'txt=OP-15,.05,.2,1'}).p(t,22.5,37,26,4,8,10,'acier').p(t,12,27,118,10,18,12,'peint2')
    for z in(-54,2,56): m.c(t,0,29.5,z,40,3.6,7,'peint2')
    m.cyl(t,8.6,58,-130,1.8,236,'gaine','z',4,cle='gaine'); mat43(m,-18,-87,51,(0,26)); ventilo43(m,15,51.6,-87); m.os('bouchon_a','tube',(0,46,-151)); m.cyl('bouchon_a',0,46,-155.4,14.4,4,'rouge','z',8,'rouge:rond',cle='bouchon',des={'*':'fond'},arriere=False); m.c('bouchon_a',0,44.8,-157,16,2.4,2,'acier').c('bouchon_a',0,38,-157,2.4,16,2,'acier'); gyro(m,19,59.4,-100); return m
def livrer(m,rp):
    m.ecrit(rp); m._par={}
    for r in m.R: m._par.setdefault(r[0][:2],[]).append(r)
    X.COND.setdefault(m.n,set()).update({'lampe_v','lampe_a','lampe_r'})
    for l in LIV:
        if l!='usine': peindre(m,rp,l)
    print(m.n,'cubes',sum(len(b['cubes']) for b in m.B.values()),'os',len(m.B),'planche',m.W,m.H)
