"""Images de feu en haute définition : deux boules et deux flammes, seize temps chacune, sans fumée."""
import numpy as np
from PIL import Image
N=128; R=np.random.default_rng(321)
def grille(oct_,s): return [np.random.default_rng(s+o).uniform(0,6.2832,(4*2**o,4*2**o,4*2**o if o<2 else 8)) for o in range(oct_)]
def bruit3(x,y,z,G):   # bruit de valeur lissé, plusieurs octaves
    out=np.zeros_like(x); a=.5
    for o,g in enumerate(G):
        n=g.shape[0]; m=g.shape[2]; f=2**o; X,Y,Z=x*f*2,y*f*2,z*(1+o*.6); xi,yi,zi=np.floor(X).astype(int),np.floor(Y).astype(int),np.floor(Z).astype(int); fx,fy,fz=X-xi,Y-yi,Z-zi; s=lambda t:t*t*t*(t*(t*6-15)+10); fx,fy,fz=s(fx),s(fy),s(fz); v=0
        for i in(0,1):
            for j in(0,1):
                for k in(0,1): v=v+g[(xi+i)%n,(yi+j)%n,(zi+k)%m]/6.2832*(fx if i else 1-fx)*(fy if j else 1-fy)*(fz if k else 1-fz)
        out+=a*v; a*=.52
    return out
def couleur(T):   # corps noir, arrondi : transparent, rouge sombre, orange, jaune, blanc
    k=np.array([0,.12,.3,.5,.7,.88,1.15]); C=np.array([(60,8,2,0),(128,22,4,120),(214,62,8,225),(250,128,22,250),(255,196,70,255),(255,240,176,255),(255,255,248,255)],float)
    return np.stack([np.interp(T,k,C[:,c]) for c in range(4)],-1)
def boule(s):
    G,H=grille(5,s*10),grille(3,s*10+7); y,x=np.mgrid[0:N,0:N]/(N-1)*2-1; im=[]
    for q in range(16):
        t=q/15; w=(bruit3(x*1.1+3,y*1.1+t*.5,np.full_like(x,t*1.6),H)-.45)*(.55+t*.7); w2=(bruit3(x*1.1+9,y*1.1+t*.4+5,np.full_like(x,t*1.6+3),H)-.45)*(.55+t*.7)
        X,Y=x+w,y+w2; r=np.hypot(X,Y)*(1.12-.18*np.sqrt(t)); n=bruit3(X*1.7+5,Y*1.7+t*.9,np.full_like(x,t*2.2),G); n=(n-.3)/.42
        T=1.32*(1-r**2.2)+ (n-.62)*(.75+t*.9)-t*1.02+.12; bord=np.clip((1-np.hypot(x,y))*6,0,1); T=T*bord-(1-bord)*.6; c=couleur(T); c[...,3]*=np.clip((1-t)*3.4,0,1); im.append(c)
    return im
def flamme(s):
    G,H=grille(5,s*10+100),grille(3,s*10+107); yy,x=np.mgrid[0:N,0:N]/(N-1); x=x*2-1; h=1-yy; im=[]   # h : 0 en bas, 1 en haut
    for q in range(16):
        t=q/15; mont=t*2.3; w=(bruit3(x*.9+3,-h*1.3+mont+7,np.full_like(x,t*1.2),H)-.45)*h*1.25; X=x+w; n=bruit3(X*1.9+5,-h*1.6+mont*1.7+9,np.full_like(x,t*1.4),G); n=(n-.3)/.42
        larg=.62*np.clip(1.08-h,0,1)**.62*np.clip(h*9+.55,0,1); T=1.2*(1-(np.abs(X)/np.maximum(larg,.03))**1.7)*(1.05-h*.55)+(n-.6)*(.5+h*1.1)-.1-abs(t-.35)*.55; T=np.where(larg<.04,-1,T); bord=np.clip((1-np.abs(x))*7,0,1)*np.clip((1-h)*7,0,1)*np.clip(h*14,0,1); T=T*bord-(1-bord)*.5; c=couleur(T*.98); c[...,3]*=np.clip((1-t)*3,0,1)*np.clip(t*6+.35,0,1); im.append(c)
    return im
def planche(): 
    A=np.zeros((512,2048,4),np.uint8)
    for r,l in enumerate((boule(1),boule(2),flamme(1),flamme(2))):
        for q,c in enumerate(l): A[r*128:r*128+128,q*128:q*128+128]=np.clip(c,0,255)
    return Image.fromarray(A,'RGBA')
if __name__=='__main__':
    im=planche(); im.save('/tmp/s30/feu_hd.png'); b=Image.new('RGBA',im.size,(24,26,30,255)); b.alpha_composite(im); b.convert('RGB').resize((1536,384)).save('/tmp/s30/p.jpg')
