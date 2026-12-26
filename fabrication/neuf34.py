"""v27 : les animations choisies sur la page « avant / après ». Repart du pack déjà fabriqué (base_out) et n'y change que les mouvements,
quelques os en plus dans les modèles, et les propriétés que les scripts envoient. Peut être relancé seul : python3 neuf27.py"""
import sys,json,os,glob,shutil,math,zipfile,re
ROOT='/opt/arsenal/fabrication'; sys.path.insert(0,ROOT); OUT=ROOT+'/out'; RP=OUT+'/Arsenal_RP/'; BP=OUT+'/Arsenal_BP/'
if os.path.exists(OUT): shutil.rmtree(OUT)
shutil.copytree(ROOT+'/base_out',OUT)
from anim import *
import numpy as np
from PIL import Image
def clean(o):
    if isinstance(o,dict): return {k:clean(v) for k,v in o.items()}
    if isinstance(o,(list,tuple)): return [clean(v) for v in o]
    if isinstance(o,np.generic): o=o.item()
    return round(o,4) if isinstance(o,float) else o
def lit(p): return json.load(open(p))
def ecrit(p,o): os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w').write(json.dumps(clean(o),indent=1,ensure_ascii=False))
def Z3(rx,ry,rz):
    a,b,c=np.radians([rx,ry,rz]); X=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]); Y=np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]]); C=np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]]); return C@Y@X
GEO=lambda n:f'{RP}models/entity/{n}.geo.json'
class Modele:
    def __init__(s,n): s.f=GEO(n); s.j=lit(s.f); s.g=s.j['minecraft:geometry'][0]; s.B=s.g['bones']; s.n=n
    def os(s,n): return next((b for b in s.B if b['name']==n),None)
    def copie(s,de,vers): b=s.os(de); q=json.loads(json.dumps(b)); q['name']=vers; s.B.append(q); return q
    def garde(s): ecrit(s.f,s.j)
# ================================================================ OUTILS DE MOUVEMENT
A_=np.array
class Courbe:
    """Trajectoire liée : le geste ne s'arrête pas à chaque étape. Un « ! » (troisième valeur) marque un vrai choc, où la vitesse tombe à zéro."""
    def __init__(s,*k):
        s.k=[(q[0],A_(q[1],float),len(q)>2) for q in k]; n=len(s.k); s.m=[]
        for i,(t,v,dur) in enumerate(s.k):
            if dur or i in(0,n-1): s.m.append(np.zeros(3)); continue
            a,b=s.k[i-1],s.k[i+1]; u=(v-a[1])/(t-a[0]); w=(b[1]-v)/(b[0]-t); s.m.append(np.where(u*w>0,2*u*w/(u+w+1e-9*np.sign(u+w+1e-12)),0))
    def __call__(s,t):
        k=s.k
        if t<=k[0][0]: return k[0][1]
        for i in range(len(k)-1):
            if t<=k[i+1][0]:
                h=k[i+1][0]-k[i][0]; u=(t-k[i][0])/h; return (2*u**3-3*u*u+1)*k[i][1]+(u**3-2*u*u+u)*h*s.m[i]+(-2*u**3+3*u*u)*k[i+1][1]+(u**3-u*u)*h*s.m[i+1]
        return k[-1][1]
def ressort(c,L,f=5.5,z=.62,chocs=(),n=480):
    """L'arme suit la main avec sa masse : retard, léger dépassement, et des coups secs ; chocs : [(instant 0..1, impulsion)]"""
    dt=L/n; x=np.array(c(0),float); v=np.zeros(3); w=2*np.pi*f; out=[]; ch=[(int(t*n),A_(i,float)) for t,i in chocs]
    for i in range(n+1):
        out.append(x.copy())
        for j,imp in ch:
            if j==i: v+=imp
        a=w*w*(np.asarray(c(min(1,i/n+.012)),float)-x)-2*z*w*v; v=v+a*dt; x=x+v*dt
    e=np.asarray(c(1),float)-out[-1]
    return [o+e*max(0,(i/n-.86)/.14)**2 for i,o in enumerate(out)]
lire=lambda q,t: np.asarray(q[min(len(q)-1,int(round(t*(len(q)-1))))] if isinstance(q,list) else q(t),float)
def allege(d,tol):
    """Retire les clés qui sont déjà sur la droite entre leurs voisines : même mouvement, fichier bien plus léger"""
    k=list(d); v=[np.array(d[x]) for x in k]; t=[float(x) for x in k]; garde={0,len(k)-1}; pile=[(0,len(k)-1)]
    while pile:
        a,b=pile.pop()
        if b-a<2: continue
        e=[np.abs(v[a]+(v[b]-v[a])*(t[i]-t[a])/(t[b]-t[a])-v[i]).max() for i in range(a+1,b)]; m=int(np.argmax(e))
        if e[m]>tol: garde.add(a+1+m); pile+=[(a,a+1+m),(a+1+m,b)]
    return {k[i]:d[k[i]] for i in sorted(garde)}
def cles(f,L,conv,tol,pas=.0125):
    n=int(round(L/pas)); d={}
    for i in range(n+1): d[f'{i/n*L:.4f}']=[round(float(x),3) for x in conv(f(i/n))]
    d=allege(d,tol)
    if all(max(abs(x) for x in v)<1e-3 for v in d.values()): return None
    return d
rt=lambda v:[-v[0],-v[1],v[2]]
def pistes(T,L):
    b={}
    for o,(p,r) in T.items():
        q={}
        for nom,c,conv,tol in(('position',p,pf,.02),('rotation',r,rt,.12)):
            d=cles(lambda t,c=c:lire(c,t),L,conv,tol)
            if d: q[nom]=d
        if q: b[o]=q
    return b
def cadence(b,L,var): return {'loop':'hold_on_last_frame','animation_length':L,'anim_time_update':var,'bones':b}
NUL=(Track((0,Z),(1,Z)),Track((0,Z),(1,Z)))
OSB={}
def pivots(n):
    if n not in OSB: m=Modele(n); OSB[n]={b['name']:(A_([-b['pivot'][0],b['pivot'][1],b['pivot'][2]],float),A_([-b.get('rotation',[0,0,0])[0],-b.get('rotation',[0,0,0])[1],b.get('rotation',[0,0,0])[2]],float)) for b in m.B}
    return OSB[n]
def bras(T,n,suit=.3):
    """Coude fixe dans l'épaule du joueur : le bras s'oriente depuis la main vers lui, au lieu de tourner d'un bloc avec l'arme"""
    c_,D_,s_=place(n,False); C=c_-EYE; N=240
    for o in('bras_g','bras_d'):
        if o not in pivots(n): continue
        pv,bd=pivots(n)[o]; pv=pv-[0,24,0]; p_,r_=T.get(o,NUL); cp,cr=T['corps']; coude=None; out=[]; long=24.
        for i in range(N+1):
            t=i/N; Rc=Z3(*lire(cr,t)); main=pv+lire(p_,t); m=C+D_@(s_*(Rc@main+lire(cp,t)))
            if coude is None: coude=m+D_@(Z3(*bd)@A_([0,0,1.]))*long*s_; m0=m
            e=coude+(m-m0)*suit; d=(D_@Rc).T@(e-m); d=d/np.linalg.norm(d); x=-np.degrees(np.arcsin(np.clip(d[1],-1,1))); y=np.degrees(np.arctan2(d[0],d[2])); a=A_([x,y,0])-bd; a[1]=(a[1]+180)%360-180; out.append(a+A_([0,0,lire(r_,t)[2]*.5]))
        T[o]=(p_,out)
    return T
exec(open(ROOT+'/neuf27_armes.py').read())
exec(open(ROOT+'/neuf27_machines.py').read())
fin_=open(ROOT+'/neuf27_fin.py').read(); cut_=fin_.index('# ================================================================ SCRIPTS'); exec(fin_[:cut_]); exec(open(ROOT+'/neuf28_ajouts.py').read()); exec(open(ROOT+'/neuf29_ajouts.py').read()); exec(open(ROOT+'/neuf30_missiles.py').read()); exec(open(ROOT+'/neuf30_salle.py').read()); exec(open(ROOT+'/neuf31_missiles.py').read()); exec(open(ROOT+'/neuf31_ecrans.py').read()); exec(open(ROOT+'/neuf32_ajouts.py').read()); exec(open(ROOT+'/neuf33_ajouts.py').read()); exec(open(ROOT+'/neuf34_ajouts.py').read()); exec(fin_[cut_:])
