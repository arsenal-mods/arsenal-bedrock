"""v40 : missiles refaits. Ogives lisses en facettes découpées, ailerons en flèche, peinture calculée le long du corps."""
import math,json,numpy as np
from PIL import Image
import finition34 as X
from camions40 import Mod,bruit3
CY=2.
class Mis(Mod):
    def __init__(s,nom,dens,larg=256): super().__init__(nom,dens,larg); s.peau={}; s.os('racine',None,(0,CY,0))
    def tube(s,b,z0,z1,r,m,n=6): s.cyl(b,0,CY,z0,r,z1-z0,m,'z',n); return s
    def tronc(s,b,z0,z1,r0,r1,m,n=12,cx=0.,cy=CY):
        '''tronc de cône : n facettes inclinées, découpées en trapèze dans la texture'''
        t=math.atan2(r1-r0,z1-z0); inv=lambda y,z,a:(np.array([0,y,z])@X.Rx((a,0,0)))   # rotation inverse autour du centre du grand cercle
        a=next(a for a in(math.degrees(t),-math.degrees(t)) if abs(inv(r0,z0-z1,a)[1]-inv(r1,0,a)[1])<1e-6); p0,p1=inv(r0,z0-z1,a),inv(r1,0,a); L=p1[2]-p0[2]; w=2*r1*math.tan(math.pi/n)*1.004
        for i in range(n): s.c(b,cx,cy+p1[1],z1+p0[2],w,0,L,m,(a,0,360.*i/n),(cx,cy,z1),sans='nsewd',des={'up':f'trap={max(r0/r1,.0):.4f}'},cle=f'{b}{z0}{r0}{cy}{cx}' if m[0]!='!' else None)
        return s
    def ogive(s,b,z0,z1,r,m,k=5,exp=.62,bout=.05,n=12):
        z=[z0+(z1-z0)*(i/k)**1.25 for i in range(k+1)]; R=[max(bout*r,r*((q-z0)/(z1-z0))**exp) for q in z]; R[-1]=r
        for i in range(k): s.tronc(b,z[i],z[i+1],R[i],R[i+1],m,n)
        return s
    def rond(s,b,z,r,m,av=False): return s.c(b,0,CY-r,z,2*r,2*r,.02,m,sans='eswud' if av else 'enwud',des={'*':'rond'})
    def aile(s,b,ang,z,l0,l1,fl,h,r,m,ep=.3): # corde au pied, au bout, flèche, envergure
        L=max(l0,fl+l1); return s.c(b,0,CY+r-.15,z,ep,h+.15,L,m,(0,0,ang),(0,CY,z+L/2),sans='nsdu',des={'*':f'ail={l0/L:.4f},{l1/L:.4f},{fl/L:.4f}'},cle=f'aile{z}{h}{l0}')
    def ailes(s,b,n,*a,dec=0.,**k):
        for i in range(n): s.aile(b,dec+360.*i/n,*a,**k)
        return s
    def tuyere(s,b,z,r,l=1.2): return s.tronc(b,z,z+l,r*.72,r,'!tuy').rond(b,z+l*.55,r*.86,'!fond')
def peinture(base,bandes=(),anneaux=(),chaud=None,suie=None,quart=(),usure=1.,mat=.03):
    '''couleur d'un point du corps d'après sa place le long du missile et autour de l'axe'''
    base=np.array(base,float)
    def f(P,N,px,g):
        z=P[...,2]; a=np.degrees(np.arctan2(P[...,0],P[...,1]-CY)); c=np.zeros(z.shape+(3,))+base
        for z0,z1,col in bandes: c=np.where(((z>=z0)&(z<z1))[...,None],np.array(col,float),c)
        for z0,z1,col,n in quart: c=np.where(((z>=z0)&(z<z1)&(np.mod(a+360,720/n)<360/n))[...,None],np.array(col,float),c)
        c=c*(1+g[...,None]*mat)*(1+(bruit3(P,2.6,3)-.5)[...,None]*.16)
        for zr in anneaux:
            c=np.where((np.abs(z-zr)<.55*px)[...,None],c*.50,c); c=np.where((np.abs(z-zr-1.1*px)<.55*px)[...,None],np.minimum(255,c*1.22+4),c)
            for d_ in(-2.6,3.4): c=np.where(((np.abs(z-zr-d_*px)<.52*px)&(np.mod(a+360,30)<9))[...,None],c*.70,c)
        co=np.abs(np.mod(a+45+360,180))<4.5; c=np.where((co&(np.abs(P[...,0])+np.abs(P[...,1]-CY)>.5))[...,None],c*.88,c)
        tr=np.clip(bruit3(P*np.array([3.2,3.2,.22]),1.6,5)-.42,0,1)*1.5   # traînées d'air le long du corps
        c=c*(1-(tr*.20*usure)[...,None])
        if chaud: t=np.clip((chaud[1]-z)/(chaud[1]-chaud[0]),0,1)**1.1; t=np.clip(t*(.70+.75*tr+.25*bruit3(P,1.4,6)),0,1); c=c*(1-t[...,None])+np.array((44,36,33.))*t[...,None]; br=np.clip(1-np.abs(t-.35)*4,0,1)*.28; c=c*(1-br[...,None])+np.array((104,70,48.))*br[...,None]
        if suie: t=np.clip((z-suie[0])/(suie[1]-suie[0]),0,1)**1.4*np.clip(.55+1.1*tr,0,1); c=c*(1-t[...,None]*.85)+np.array((26,25,25.))*t[...,None]*.85
        ec=(g>2.45)&(usure>0); c=np.where(ec[...,None],c*.55+np.array((60,61,62.)),c)
        lum=.90+.10*np.clip((P[...,1]-CY)/2.,-1,1); return c*lum[...,None]
    return f
def ecrire_(M,rp):
    M.ecrit(rp); par={}
    for r in M.R: par.setdefault(r[0][:2],[]).append(r)
    G=X.geometrie(M.n,M.W); A=np.zeros((M.H,M.W,4)); vu=set(); rg=np.random.default_rng(3); px=1/M.d
    for q,i in zip(G[1],G[2]):
        x,y,w,h=i[:4]
        if (x,y) in vu: continue
        vu.add((x,y)); r=par[(x,y)][0]; m,D=r[1],r[2] or ''; u=(np.arange(w)+.5)/w; v=(np.arange(h)+.5)/h; P=q[:3]+u[None,:,None]*q[3:6]+v[:,None,None]*q[6:9]; g=rg.normal(0,1,(h,w)); al=np.full((h,w),255.); X_,Y_=np.meshgrid(u,v)
        if m=='!tuy': c=np.zeros((h,w,3))+np.array((70,64,60.)); c=c*(1+.10*g[...,None])*(1.25-.6*Y_[...,None]); c=np.where((np.mod(X_*3,1)<.12)[...,None],c*.7,c)
        elif m=='!fond': a=np.hypot(X_-.5,Y_-.5)*2; c=np.zeros((h,w,3))+np.array((22,20,20.)); c=np.where((a<.55)[...,None],np.array((58,36,26.)),c); c=np.where((a<.28)[...,None],np.array((120,64,34.)),c)
        else: c=M.peau[m](P,q[9:],px,g)
        if 'rond' in D: a=np.hypot(X_-.5,Y_-.5)*2; al=np.where(a<=1,255.,0.)
        if D.startswith('trap='):
            k=float(D[5:]); bord=G[1].dtype and None; p2=P[...,2]; t=(p2-p2.min())/max(1e-6,np.ptp(p2)); lar=k+(1-k)*t; ax=0 if abs(q[3:6]).max()>=0 else 0; W_=np.linalg.norm(P-(q[:3]+.5*q[3:6]+.5*q[6:9]),axis=-1); 
            tr_=X_ if abs(q[5])<abs(q[8]) else Y_; al=np.where(np.abs(tr_-.5)*2<=lar+px*.9/max(.2,M.larg_(q)),255.,0.)
        if D.startswith('ail='):
            r0,r1,fl=map(float,D[4:].split(',')); zz=P[...,2]; z0=min(q[2],q[2]+q[5],q[2]+q[8]); L=abs(q[5])+abs(q[8]); s_=(zz-z0)/max(L,1e-6); R_=np.hypot(P[...,0],P[...,1]-CY); hh=(R_-R_.min())/max(1e-6,np.ptp(R_)); av=fl*hh; ar=av+r0+(r1-r0)*hh; ok=(s_>=av)&(s_<=ar); al=np.where(ok,255.,0.); bd=ok&((s_-av<1.4/w if w>h else s_-av<1.4/max(w,h))|(hh>1-1.3/min(w,h))); c=np.where(bd[...,None],c*.55,c); c=np.where((ok&(np.abs(s_-(av+ar)/2)<.7/max(w,h))&(hh>.12))[...,None],c*.78,c); c=c*(.66+.34*np.clip(hh*4,0,1))[...,None]
        A[y:y+h,x:x+w]=np.dstack([np.clip(c,0,255),al])
    # sous les découpes, la couleur déborde pour ne pas laisser de liseré
    c=A[...,:3].copy(); f=A[...,3]>0
    for _ in range(4):
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): t=np.roll(c,(dy,dx),(0,1)); z=np.roll(f,(dy,dx),(0,1))&~f; c[z]=t[z]; f=f|z
    A[...,:3]=c; Image.fromarray(A.astype(np.uint8),'RGBA').save(rp+f'textures/entity/arsenal/{M.n}.png'); print(M.n,'cubes',sum(len(b['cubes']) for b in M.B.values()),M.W,M.H)
Mis.larg_=lambda s,q:max(1e-6,min(np.linalg.norm(q[3:6]),np.linalg.norm(q[6:9])))
BL,GR,OL,NO,IV,RG,JA=(222,222,216),(150,156,160),(92,99,64),(40,42,45),(206,203,190),(168,44,34),(208,166,52)
def tous():
    T={}
    def N(n,d,W=256): T[n]=Mis('missile40_'+n,d,W); return T[n]
    m=N('dague',5.); m.peau={'c':peinture(IV,[(-3.6,-3.1,NO),(-1,-.55,RG),(5.4,6.1,(120,124,126)),(6.1,12,GR)],[-7,-3.35,1.2,5.5,8.4],(-17,-5),(8,12.6)),'a':peinture((122,127,131))}
    m.os('corps','racine').ogive('corps',-17,-7,1.95,'c').tube('corps',-7,11.2,1.95,'c').tronc('corps',11.2,11.9,1.95,1.6,'c') if 0 else m.os('corps','racine').ogive('corps',-17,-7,1.95,'c').tube('corps',-7,11.6,1.95,'c').rond('corps',11.6,1.95,'c').tuyere('corps',11.5,1.4)
    m.ailes('corps',4,7.2,4.2,2.4,1.8,2.8,1.95,'a',dec=45.).ailes('corps',4,4.2,1.8,.9,.9,.9,1.95,'a',dec=45.); m.c('corps',0,CY+1.85,-6,.7,.45,11,'c').c('corps',0,CY-2.3,-6,.7,.45,11,'c')
    m=N('zircon',6.); m.peau={'c':peinture((142,150,156),[(-9,-8.6,NO),(0,.4,NO),(-2.6,-2.3,RG)],[-8.8,-5.4,-2.4,.2,3.4],(-15.5,-6.5),(4.4,6.8)),'b':peinture((112,119,125),(),[-6,-2],None,None),'p':peinture(OL,[(8.6,9.1,JA),(13.8,14.2,NO)],[7.4,10.6,13.2],None,(12.6,16.2)),'a':peinture((104,110,116))}
    m.os('corps','racine').ogive('corps',-15.5,-9,1.22,'c',6,.8).tube('corps',-9,6.1,1.22,'c').rond('corps',6.1,1.22,'c').tuyere('corps',6.,.95,.8); m.c('corps',0,.35,-7.4,2.1,1.5,9.6,'b').c('corps',0,.15,-8.2,1.9,1.6,.9,'!tuy',(-24,0,0)).c('corps',0,3.1,-8.6,.9,.5,11,'b')
    for a in(90.,270.): m.aile('corps',a,-5.2,6.4,2.,3.8,2.7,1.2,'a')
    m.ailes('corps',4,3.2,2.6,1.4,1.1,1.8,1.2,'a',dec=45.); m.os('accel','racine').tronc('accel',6.7,7.4,1.22,1.5,'p').tube('accel',7.4,15.4,1.5,'p').rond('accel',15.4,1.5,'p').tuyere('accel',15.3,1.1).ailes('accel',4,12.4,2.6,1.6,1.,1.5,1.5,'a',dec=45.)
    m=N('noisetier',4.4,512); V=(78,87,56); m.peau={'c':peinture(V,[(-15.6,-15,NO),(-11.6,-11,IV),(0,.6,IV),(1.4,1.7,IV),(8.8,9.2,NO)],[-23,-19,-15.3,-9,-5,2.6,6,9,13,16.4],(-27,-20.5),(14.5,18.6)),'n':peinture(NO,(),[-3])}
    m.os('coiffe','racine').ogive('coiffe',-27,-19,2.6,'c',6,.58,.10).tube('coiffe',-19,-15,2.6,'c').rond('coiffe',-15,2.6,'n'); m.os('etage2','racine').rond('etage2',-15,2.6,'n',True).tube('etage2',-15,-4.4,2.6,'c').rond('etage2',-4.4,2.6,'n').tuyere('etage2',-4.5,1.5,1.9)
    m.os('etage1','racine').tube('etage1',-4.4,-2.2,2.6,'n').tronc('etage1',-2.6,-1.8,2.6,2.8,'c').tube('etage1',-1.8,17.6,2.8,'c').rond('etage1',17.6,2.8,'n').tuyere('etage1',17.4,2.1,1.9).ailes('etage1',4,14.4,3,1.6,1.4,1.4,2.8,'n')
    m.c('etage1',0,4.7,-1.6,.9,.6,17,'c').c('etage1',0,-1.3,-1.6,.9,.6,17,'c').c('etage2',0,4.5,-13.5,.8,.5,8.6,'c')
    m=N('scalp',5.); m.peau={'c':peinture((128,134,136),[(-12.6,-12.2,NO),(-1.2,-.8,JA)],[-9,-5,-1,3,7],(-15.2,-13),(10,12.8),mat=.025),'v':peinture((26,58,70)),'a':peinture((112,118,121)),'n':peinture(NO)}
    m.os('corps','racine').ogive('corps',-15.2,-13.2,.9,'v',3,.55,.12,8).tronc('corps',-13.2,-9,.9,1.95,'c',8).tube('corps',-9,9,1.95,'c',4).tronc('corps',9,12.4,1.95,1.2,'c',8) if 0 else m.os('corps','racine').ogive('corps',-15.2,-13.2,.9,'v',3,.55,.12,8).tronc('corps',-13.2,-9,.9,1.95,'c',8).tube('corps',-9,11.4,1.95,'c',4).rond('corps',11.4,1.9,'c').tuyere('corps',11.3,1.2,1.2)
    for a in(90.,270.): m.aile('corps',a,-3.6,4.,2.4,2.6,7.8,1.8,'a',.34)
    m.c('corps',0,-.55,-2.2,2.4,1.3,7.4,'c').c('corps',0,-.5,-2.5,2.,1.,.6,'n'); 
    for a in(35.,145.,215.,325.): m.aile('corps',a,7.6,3.2,1.8,1.6,2.8,1.8,'a')
    m=N('iskander',4.4,256); m.peau={'c':peinture((88,96,62),[(-8,-7.6,NO),(3.4,3.7,IV),(10.6,11,NO)],[-12,-7.8,-3,1,5.6,10.8,13.6],(-18,-11.5),(12,16.4)),'a':peinture((66,72,48))}
    m.os('corps','racine').ogive('corps',-18,-4,2.75,'c',7,.72,.05).tube('corps',-4,16,2.75,'c').rond('corps',16,2.75,'c').tuyere('corps',15.8,1.9,1.5).ailes('corps',4,11.6,4,2.2,1.8,1.7,2.75,'a',dec=45.); m.c('corps',1.1,4.4,-2,.5,.5,14,'a')
    m=N('avangard',4.4,256); m.peau={'t':peinture((62,56,54),(),[-12,-8,-4.4],(-17,-7),None,usure=1.3),'p':peinture(BL,[(-2,-1.2,NO),(5,5.6,NO),(10.4,10.8,RG)],[1.6,5.3,9,12.6],None,(12.4,16.8),[(-1.2,1.6,NO,4)]),'a':peinture((52,50,50)),'g':peinture((110,115,118))}
    m.os('tete','racine').ogive('tete',-17,-3,1.9,'t',5,.85,.05,8).tube('tete',-3,-1.6,1.9,'t',4).rond('tete',-1.6,1.9,'a')
    for a in(90.,270.): m.aile('tete',a,-13.5,11.6,3.6,8.2,2.9,.5,'t',.6)
    for a in(28.,332.): m.aile('tete',a,-5,3.4,1.6,1.6,1.9,1.5,'a')
    m.os('propulseur','racine').tronc('propulseur',-2,-.6,2.,2.6,'p').tube('propulseur',-.6,16.4,2.6,'p').rond('propulseur',16.4,2.6,'p').tuyere('propulseur',16.2,1.9,1.7).ailes('propulseur',4,12.8,3.4,2,1.4,1.7,2.6,'g',dec=45.)
    m=N('sarmat',3.6,256); m.peau={'c':peinture((214,214,204),[(-10,-9.2,NO),(-1,-.2,RG)],[-22,-16,-9.6,-4,1.6],(-30,-24)),'p':peinture((84,92,58),[(3,4,NO),(9.6,10.1,IV),(19.4,20,IV)],[6.6,9.8,14.6,19.7,24],None,(23,28.4)),'n':peinture(NO)}
    m.os('tete','racine').ogive('tete',-30,-14,4.1,'c',7,.55,.08).tube('tete',-14,3,4.1,'c',8).rond('tete',3,4.1,'n'); m.os('propulseur','racine').rond('propulseur',3,4.1,'n',True).tube('propulseur',3,28,4.1,'p',8).rond('propulseur',28,4.1,'n')
    for x,y in((-1.8,.2),(1.8,.2),(-1.8,3.8),(1.8,3.8)): m.tronc('propulseur',27.8,29.5,1.,1.55,'!tuy',8,x,y)
    m.c('propulseur',0,5.9,4,1.2,.6,22,'p').c('tete',0,5.9,-10,1.1,.5,12,'c')
    m=N('brahmos',5.,256); m.peau={'c':peinture((212,210,196),[(-13.4,-12.8,NO),(-6,-5.4,RG),(6,6.4,NO)],[-10,-5.7,-1,3,6.2,10],(-17,-13),(11,15)),'v':peinture((52,55,60)),'a':peinture((140,145,148))}
    m.os('corps','racine').ogive('corps',-17,-14.4,1.1,'v',4,.8,.06).tronc('corps',-14.8,-12.6,1.35,2.2,'c').tube('corps',-12.6,15,2.2,'c').rond('corps',15,2.2,'c').tuyere('corps',14.9,1.7,1.4).ailes('corps',4,-1,7,3.4,3,1.9,2.2,'a',dec=45.).ailes('corps',4,10.8,3.4,2,1.4,1.7,2.2,'a',dec=45.); m.c('corps',0,4.05,-11,.8,.5,20,'c')
    m=N('dark_eagle',4.6,256); m.peau={'t':peinture((58,52,50),(),[-15,-11.6],(-20,-11),None,usure=1.3),'p':peinture((96,102,108),[(-9.2,-8.6,NO),(-2.6,-2,IV),(6.8,7.3,JA)],[-5,-2.3,2,7,11.6,14.4],None,(13.6,17.6)),'a':peinture((70,75,80))}
    m.os('tete','racine').ogive('tete',-20,-9.2,2.1,'t',5,.95,.04,8).rond('tete',-9.2,2.1,'a').ailes('tete',4,-12.8,3.6,1.6,2.,1.3,1.4,'a',dec=45.); m.os('propulseur','racine').tronc('propulseur',-9.2,-7.6,2.1,2.7,'p').tube('propulseur',-7.6,17,2.7,'p').rond('propulseur',17,2.7,'a').tuyere('propulseur',16.8,2.,1.8).ailes('propulseur',4,12.6,4,2.2,1.8,1.6,2.7,'a',dec=45.)
    m=N('m51',3.6,256); m.peau={'c':peinture((38,41,46),[(-14.6,-14,BL),(-4,-3.4,BL),(8,8.6,BL)],[-18,-14.3,-9,-3.7,2,8.3,14,18.6],(-24,-21),(18.6,22.4),[(-3.4,1.6,BL,4)]),'n':peinture((26,27,30)),'s':peinture((160,164,166))}
    m.os('tete','racine').tube('tete',-26.6,-23,.32,'s',3).rond('tete',-26.6,.9,'s',True).rond('tete',-26.55,.9,'s').ogive('tete',-24,-15,4.7,'c',6,.45,.12).tube('tete',-15,-2.8,4.7,'c',8).rond('tete',-2.8,4.7,'n'); m.os('propulseur','racine').rond('propulseur',-2.8,4.7,'n',True).tube('propulseur',-2.8,22,4.7,'c',8).rond('propulseur',22,4.7,'n').tuyere('propulseur',21.8,2.9,1.9)
    m=N('intercepteur_haut',7.,256); m.peau={'c':peinture(BL,[(-6,-5.6,NO),(-1,-.5,(214,120,40)),(4.6,5,NO)],[-4,-.7,3,7],(-13,-8),(8,11.8),[(5,7.4,NO,4)]),'a':peinture(GR)}
    m.os('corps','racine').ogive('corps',-13,-6,1.15,'c',5,.7).tube('corps',-6,11.6,1.15,'c').rond('corps',11.6,1.15,'c').tuyere('corps',11.4,.85,1.1).ailes('corps',4,8.4,3,1.6,1.4,1.5,1.1,'a',dec=45.)
    # le missile de base : un corps commun, dix têtes reconnaissables de loin
    m=N('balistique',5.,512); m.peau={'c':peinture((206,207,200),[(-6,-5.4,NO),(3.6,4,NO)],[-2.4,.8,3.8,6.4],None,(6,8.8),[(.8,3.6,NO,4)]),'a':peinture((104,109,113))}
    m.os('corps','racine').tube('corps',-6,8.6,1.9,'c').rond('corps',8.6,1.9,'a').tuyere('corps',8.4,1.35,1.5).ailes('corps',4,4.4,4.2,2.2,2.,2.6,1.9,'a',dec=45.); m.c('corps',0,3.75,-5,.6,.4,11,'c')
    C={1:(OL,JA),2:((196,84,34),NO),3:((66,128,62),JA),4:((204,164,54),NO),5:((66,70,75),(150,152,154)),6:((44,104,166),BL),7:((128,34,30),NO),8:((216,178,46),NO),9:((40,96,104),BL),10:((104,62,138),BL)}
    for k,(a,b) in C.items():
        o=f'n{k}'; z=-14.6 if k==9 else -11.8; q=[(-6.9,-6.,b)] if k!=8 else []; m.peau[o]=peinture(a,q,[-7.4],(z,z+1.6) if k!=5 else (z,-7),None,[(-10,-6,NO,6)] if k==8 else [(-9.6,-7.8,b,4)] if k in(4,10) else []); m.os(o,'racine').ogive(o,z,-6,1.9,o,5,.9 if k==9 else .5 if k in(7,8) else .62,.05 if k!=10 else .3)
    return T
