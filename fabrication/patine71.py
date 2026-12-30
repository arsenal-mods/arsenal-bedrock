"""v71 : la matière. Arêtes usées, creux plus sombres, coulures, rivets, éraflures ; et une carte des reflets (métal, lumière, rugosité) par pixel."""
import numpy as np
from PIL import Image
import camions40
from camions40 import bruit3
REF={'peint':(26,118),'peint2':(26,126),'c':(20,132),'acier':(205,92),'chrome':(250,38),'clair':(120,96),'noir':(40,150),'pneu':(0,226),'verre':(30,22),'joint':(0,190),'gaine':(0,190),'jante':(90,120)}
def patine(m,usure=1.,rivets=True):
    '''à poser avant de peindre : enrobe la décoration du modèle'''
    vieux=getattr(m,'decor',None); m.mer=np.zeros((m.H,m.W,3),np.uint8); m.mer[...]=(20,0,130); rg=np.random.default_rng(11)
    def decor(c,al,D,w,h,px,py,P,q,k,_,c1,base):
        cote=np.minimum(np.minimum(px,w-1-px),np.minimum(py,h-1-py))/m.d; grand=min(w,h)>5*m.d; plat=q[10]>.5; mat=base in('peint','peint2','c','acier','noir'); plein=al>0; metal=np.zeros((h,w)); rond='rond' in D
        if mat and not any(t in D for t in('led=','ecran','feu','phare','cadran')):
            n=bruit3(P,3.1,21); n2=bruit3(P,18.,22); c=c*(1+(n-.5)[...,None]*.13)*(1+(n2-.5)[...,None]*.15)
            if grand: c=c*(.80+.20*np.clip(cote/2.2,0,1))[...,None]
            # coulures : elles partent du haut de la face et s'effacent
            if not plat and h>7*m.d:
                col=bruit3(np.stack([P[...,0]*1.,P[...,2]*1.,np.zeros((h,w))],-1),1.5,23); lon=.35+.6*bruit3(np.stack([P[...,0],P[...,2],np.zeros((h,w))],-1),2.4,24); s=np.clip((col-.60)*4.2,0,1)*np.clip(1-(py/h)/lon,0,1); c=c*(1-s[...,None]*.34)+np.array((74,52,34.))*s[...,None]*.12
            # rivets, à intervalles réguliers le long des bords
            if rivets and base in('peint','peint2') and min(w,h)>9*m.d and not any(t in D for t in('grille','txt','larme')):
                pas=int(3.6*m.d); e=int(.9*m.d); u=max(1,int(round(m.d*.28))); L=[(x,y) for x in range(e+pas//2,w-e,pas) for y in(e,h-1-e-u)]+[(x,y) for y in range(e+pas//2,h-e,pas) for x in(e,w-1-e-u)]
                for x,y in L: c[y:y+u,x:x+u]=np.minimum(255,c[y:y+u,x:x+u]*1.34+8); c[min(h-1,y+u),x:x+u]*=.60
            # arêtes : claires en haut, sombres en bas, et le métal nu là où ça frotte
            c[0]=np.minimum(255,c[0]*1.17+5); c[-1]*=.76
            if base in('peint','peint2','c'):
                z=np.clip(1-cote/.42,0,1)*np.clip((bruit3(P,2.6,25)-.66)*5,0,1)*usure*(min(w,h)>3.2*m.d); z=np.maximum(z,np.clip((bruit3(P,1.3,26)-.84)*9,0,1)*np.clip((bruit3(P,14.,27)-.52)*6,0,1)*.8*usure); c=c*(1-z[...,None]*.55)+np.array((140,140,132.))*z[...,None]*.55; metal=z
            if grand and base in('peint','peint2','c'):
                for _a in range(int(w*h/(m.d*m.d)/170)):
                    x,y=int(rg.integers(2,max(3,w-2))),int(rg.integers(2,max(3,h-2))); l=int(rg.uniform(.8,3.2)*m.d); s=rg.choice((-1,0,0,1))
                    for t in range(l):
                        X,Y=x+t,y+s*t//3
                        if 0<=X<w and 0<=Y<h: c[Y,X]=np.minimum(255,c[Y,X]*1.22+6)
        if base=='pneu' and grand: c=c*(1+(bruit3(P,1.6,28)-.5)[...,None]*.26)
        if vieux: c,al=vieux(c,al,D,w,h,px,py,P,q,k,rg,c1,base)
        mt,ru=REF.get(base,(20,130)); M=np.zeros((h,w,3)); n=bruit3(P,5.,29); M[...,0]=mt+metal*(205-mt); M[...,2]=np.clip(ru+(n-.5)*46-metal*40,12,250)
        if any(t in D for t in('led=','ecran','feu','phare')): lum=np.clip(c.max(-1)*(1.15 if 'ecran' not in D else 1.),0,255)*(al<255); M[...,1]=lum; M[...,0]=0; M[...,2]=80
        decor.dernier=M; return c,al
    m.decor=decor; decor.dernier=None; return m
def peindre(m,rp,liv,usure=1.,rivets=True,mer=True):
    '''comme camions40.peindre, plus la carte des reflets, commune à toutes les peintures'''
    if not hasattr(m,'_brut'): m._brut=getattr(m,'decor',None)
    if m._brut: m.decor=m._brut
    elif hasattr(m,'decor'): del m.decor
    patine(m,usure,rivets); F=[]; d0=m.decor
    def d1(*a): r=d0(*a); F.append((a[7],a[3],a[4],d0.dernier)); return r
    m.decor=d1; camions40.peindre(m,rp,liv)
    if mer:
        G=camions40.X.geometrie(m.n,m.W); vus=set(); i=0; O=np.zeros((m.H,m.W,3),np.uint8); O[...]=(20,0,130)
        for z in G[2]:
            x,y,w,h=z[:4]
            if (x,y) in vus: continue
            vus.add((x,y)); M=F[i][3]; i+=1; O[y:y+h,x:x+w]=np.clip(M,0,255)
        Image.fromarray(O).quantize(96,method=2,dither=0).convert('RGB').save(rp+f'textures/entity/arsenal/{m.n}_mer.png',optimize=True)
