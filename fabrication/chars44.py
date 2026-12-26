"""v44 : chars de combat à taille réelle, dessinés d'après les vrais véhicules. 16 unités = 1 mètre, l'avant regarde -z."""
import math,json,os,numpy as np
from PIL import Image
import camions40 as C
from camions40 import Mod
X=C.X; MAIL=2.6
C.LIV.update({'sable':((186,163,122),(168,144,104),(198,177,138),(196,176,140)),'otan':((74,84,56),(82,62,46),(36,38,37),(130,118,92)),'suede':((70,82,58),(108,120,76),(36,44,40),(120,112,90)),'russe':((86,92,66),(70,76,54),(98,102,76),(126,114,88)),'hiver':((82,90,64),(132,122,92),(44,48,42),(126,114,88)),
 'anglais':((82,86,64),(38,41,38),(94,98,74),(132,120,92)),'francais':((72,82,58),(86,66,48),(34,36,35),(128,116,90)),'japon':((74,84,58),(104,82,58),(80,90,64),(128,116,92)),'chine':((96,104,72),(150,136,92),(52,62,48),(138,126,96)),'israel':((158,150,128),(148,140,118),(168,160,138),(184,168,134)),'italie':((78,86,60),(76,58,42),(40,42,38),(128,116,90))})
NET={'otan':(.55,.63),'francais':(.54,.62),'japon':(.50,2.),'suede':(.52,.60),'hiver':(.56,.62),'anglais':(.56,2.),'italie':(.55,.63),'chine':(.52,.58)}
class Char(Mod):
    def __init__(s,n,liv): Mod.__init__(s,'char_'+n,1.95,1024); s.liv=liv; s.ch=[]; s.k=n
    def camo(s,P,c1,c2,c3,b3):
        '''camouflage à bords nets, continu d'une pièce à l'autre ; numérique pour la Chine et la Suède'''
        q=P; 
        if s.liv in('chine',): q=np.floor(P/2.6)*2.6
        if s.liv=='suede': q=P@np.array([[.8,.6,0],[-.6,.8,0],[0,0,1.]]); q=np.floor(q/9)*9+np.abs(np.mod(q,18)-9)*.35
        n=b3(q,38.,1)*.72+b3(q,15.,2)*.28; n2=b3(q+91,34.,3)*.72+b3(q,12.,4)*.28
        if s.liv in NET: a,b=NET[s.liv]; c=np.where((n>a)[...,None],c2,np.where((n2>b)[...,None],c3,c1))
        else: t=np.clip((n-.5)*5+.5,0,1)[...,None]; c=c1*(1-t*.6)+c2*t*.6; t=np.clip((n2-.62)*5,0,1)[...,None]; c=c*(1-t*.5)+c3*t*.5
        return c
    def decor(s,c,al,D,w,h,px,py,P,q,k,rg,c1,base):
        k=1; W=lambda m,v: np.where(m[...,None],v,c)
        met=base in('peint','peint2')
        ver=abs(q[7])>.6 if len(q)>7 else False
        if met:
            if h>10:  # coulures de pluie et de poussière sur les faces verticales, rouille fine sous les bords
                st=np.repeat(rg.normal(0,1,(1,w)),h,0); st=(st+np.roll(st,1,1))*.7; f=np.clip(1-py/(h*.9),0,1); c=c*(1-np.clip(st-1.1,0,1.4)[...,None]*.16*f[...,None])
            z=(rg.random((h,w))>.9965); c=np.where(z[...,None],np.minimum(255,c*1.5+22),c); z=np.roll(z,1,0); c=np.where(z[...,None],c*.72,c) # éclats de peinture
            if w>20 and h>20:
                for _ in range(max(1,w*h//5200)): x0,y0=int(rg.integers(2,w-10)),int(rg.integers(2,h-4)); l=int(rg.integers(4,9)); c[y0,x0:x0+l]=np.minimum(255,c[y0,x0:x0+l]*1.22+8); c[y0+1,x0:x0+l]*=.8
        if 'tole' in D and w>14 and h>14:  # plaques soudées : joint sombre, cordon clair
            nx=max(1,round(w/54)); ny=max(1,round(h/54))
            for i in range(1,nx): x0=w*i//nx; c[:,x0]*=.55; c[:,x0+1]=np.minimum(255,c[:,x0+1]*1.16)
            for i in range(1,ny): y0=h*i//ny; c[y0]*=.55; c[y0+1]=np.minimum(255,c[y0+1]*1.16)
        if 'era' in D:  # briques réactives boulonnées
            bw,bh=(15,11) if 'era2' not in D else (24,15); n0,n1=max(1,round(w/bw)),max(1,round(h/bh)); u=np.mod(px*n0/w,1.)*w/n0; v=np.mod(py*n1/h,1.)*h/n1; a,b=w/n0,h/n1
            c=c*(1+.07*np.sin(np.floor(px*n0/w)*7.3+np.floor(py*n1/h)*3.1))[...,None]; c=W((u<1.2)|(v<1.2),c*.36); c=W(((u>=1.2)&(u<2.2))|((v>=1.2)&(v<2.2)),np.minimum(255,c*1.30)); c=W((v>b-1.4)|(u>a-1.4),c*.62)
            for q0,q1 in((.18,.25),(.82,.25),(.18,.8),(.82,.8)): d=np.hypot(u-a*q0,v-b*q1); c=W(d<1.15,np.array((52,54,50.))); c=W((d<.6),c1*1.35)
        if 'jupe' in D:  # panneaux de jupe articulés
            n0=max(1,round(w/44)); u=np.mod(px*n0/w,1.)*w/n0; a=w/n0; c=W(u<1.4,c*.30); c=W((u>=1.4)&(u<2.6),np.minimum(255,c*1.22)); c=W((py<1.2),np.minimum(255,c*1.25)); c=W((py>h-2.2),c*.55)
            for q0 in(.16,.84): z=(abs(u-a*q0)<2.2)&(py>2)&(py<h*.26); c=W(z,c*.60); c=W(z&(abs(u-a*q0)<1.1),np.minimum(255,c1*1.12)); d=np.hypot(u-a*q0,py-h*.74); c=W(d<1.6,np.array((58,60,56.))); c=W(d<.8,np.minimum(255,c1*1.4))
        if 'caout' in D: c=np.zeros((h,w,3))+np.array((40,41,40.)); c=c*(1+rg.normal(0,.05,(h,w)))[...,None]*(1-.2*(np.mod(px,17)<1.2))[...,None]; t=np.clip(py/h,0,1)[...,None]**1.6; c=c*(1-t*.55)+C.LIV[s.liv][3]*t*np.array(.55)
        if 'grillage' in D: u,v=np.mod(px,6),np.mod(py,9); z=(u<1.3)|(v<1.6)|(px<2)|(px>w-3)|(py<2)|(py>h-3); al=np.where(z,255.,0.); c=np.where((u<.7)[...,None],np.minimum(255,c*1.25),c*.86)
        if 'toile' in D: c=np.zeros((h,w,3))+np.array((92,88,64.) if s.liv not in('sable','israel') else (150,132,98.)); z=np.sin(px*.31+np.sin(py*.13)*2)*.5+np.sin(py*.42+px*.05)*.5; c=c*(1+z[...,None]*.13+rg.normal(0,.035,(h,w))[...,None]); c=W(np.mod(px,22)<2.2,np.array((58,54,40.)))
        if 'antid' in D: c=c*(1+rg.choice([-.12,0,.08],(h,w),p=[.18,.66,.16]))[...,None]
        if 'optique' in D:
            c=np.zeros((h,w,3))+np.array((14,18,26.)); bd=np.minimum(np.minimum(px,w-1-px),np.minimum(py,h-1-py)); t=(px/w+py/h); c=W((bd>=1)&(t>.5)&(t<.82),np.array((58,92,132.))); c=W((bd>=1)&(t>1.1)&(t<1.24),np.array((120,84,140.))); c=W(bd<1,np.array((54,56,54.)))
        if 'maillon' in D: v=np.mod(py,8); c=np.zeros((h,w,3))+np.array((74,70,66.)); c=W(v<1.5,np.array((26,25,24.))); c=W((v>=3)&(v<4.2),np.array((112,104,96.))); c=W((abs(px-w*.5)<w*.08),np.array((36,34,33.)))
        if 'mail2' in D: pass
        if 'boue' in D: n=C.bruit3(P,6.,14); c=np.where((n>.44)[...,None],C.LIV[s.liv][3]*np.array(.8),c)
        if 'suie' in D: t=np.clip(1-np.hypot(px/w-.5,py/h-.5)*1.5,0,1)[...,None]; c=c*(1-t*.75)+np.array((22,21,20.))*t*.75
        return np.clip(c,0,255),al
    # --------- pièces détachées
    def trap(s,b,x,y,z,r=6.,ouv=0): # tourelleau ou trappe ronde avec poignée et épiscopes
        s.cyl(b,x,y,z,r,1.6,'peint','y',6,'peint:rond',des={'up':'fond'}); s.c(b,x,y+1.6,z-.6,r*.9,.7,1.2,'acier')
    def peri(s,b,x,y,z,ry=0,w=4.): s.c(b,x,y,z,w,2.2,2.2,'peint2',(0,ry,0) if ry else None,des={'north':'optique'},cle=f'peri{w}')
    def couronne(s,b,x,y,z,r,n=6):
        for i in range(n): a=360/n*i; s.c(b,x,y,z-r-1,3.4,2.2,2.,'peint2',(0,a,0),(x,y,z),des={'north':'optique'},cle='epi')
    def mg(s,b,x,y,z,l=20,gros=True,cib=False):
        r=1.1 if gros else .8; s.c(b,x,y,z,1.6,4.6,1.6,'acier').c(b,x,y+4,z-7,3.,3.4,13,'noir',des={'*':'trappe'}).cyl(b,x,y+6,z-7-l,r*.7,l,'noir','z',3,cle=f'mg{l}{gros}').c(b,x+3.6,y+3.4,z-4,4.2,4.6,6.4,'olive' if 0 else 'peint2').c(b,x,y+6.6,z-9,1.8,1.4,4,'acier')
        if gros: s.cyl(b,x,y+6,z-7-l,1.25,3.4,'acier','z',3,'noir:rond',cle='frein')
        if cib: s.c(b,x-3.8,y+3.4,z-5,4.,4.6,7,'peint2',des={'north':'optique'})
    def tele(s,b,x,y,z): # tourelleau téléopéré
        s.cyl(b,x,y,z,4.6,2,'peint2','y',5,'peint2:rond').c(b,x,y+2,z-3,8,3,7,'peint2',des={'*':'trappe'}); s.c(b,x-4.6,y+4,z-5.4,4.4,5.4,8,'peint',des={'north':'optique'}); s.c(b,x+1.6,y+5,z-7,3.4,3.6,14,'noir').cyl(b,x+1.6,y+6.8,z-26,.85,20,'noir','z',3,cle='mgt').c(b,x+5.4,y+4.4,z-3,3.8,5,8,'peint2')
    def fumi(s,b,x,y,z,sg,n=4,rang=1): # lanceurs de pots, serrés en éventail
        for j in range(rang):
            for i in range(n): s.cyl(b,x+sg*i*.2,y+j*3.4,z+i*3.5,1.35,5.4,'peint2','x' ,3,'noir:rond',cle='pot') if 0 else s.c(b,x+sg*1.6,y+j*3.6,z+i*3.6,5.2,2.7,2.7,'peint2',(0,0,sg*24),des={'east' if sg>0 else 'west':'noir'},cle='pot')
    def ant(s,b,x,y,z,h=34): s.c(b,x,y,z-1,2,3,2,'noir').c(b,x,y+3,z-.35,.7,h,.7,'noir')
    def caisson(s,b,x,y,z,w,h,d,mat='peint2',des='trappe',**k): s.c(b,x,y,z,w,h,d,mat,des={'east':des,'west':des,'north':des,'south':des,'up':'antid'},**k)
    def cable(s,b,x,y,z,l): s.cyl(b,x,y,z,.7,l,'acier','z',3,cle=f'cab{l}'); s.c(b,x,y-1,z-3,2.6,2.6,3.4,'acier').c(b,x,y-1,z+l,2.6,2.6,3.4,'acier')
    def sac(s,b,x,y,z,w,r=2.6): s.cyl(b,x-w/2,y+r,z,r,w,'peint','x',4,des={'*':'toile'},cle=f'sac{w}{r}').c(b,x-w/2,y,z-r,.6,2*r,2*r,'peint',des={'*':'toile'}).c(b,x+w/2,y,z-r,.6,2*r,2*r,'peint',des={'*':'toile'})
    def panier(s,b,x,y,z,w,h,d):
        s.c(b,x,y,z,w,.8,d,'peint2',des={'up':'larme'})
        for yy in(h*.5,h): s.c(b,x,y+yy,z+d-.8,w,.8,.8,'peint2').c(b,x-w/2+.4,y+yy,z,.8,.8,d,'peint2').c(b,x+w/2-.4,y+yy,z,.8,.8,d,'peint2')
        n=max(2,int(w//11))
        for i in range(n+1): s.c(b,x-w/2+.4+(w-.8)*i/n,y,z+d-.8,.8,h,.8,'peint2',cle='mont')
    def phares(s,x,y,z):
        for g in(1,-1): s.c('caisse',g*x,y,z,6.4,4.4,4,'peint2',des={'north':'phare'},cle='ph').c('caisse',g*(x-5.4),y,z+.6,3,3,3,'peint2',des={'north':'feuorange'},cle='ph2').c('caisse',g*x,y+4.4,z-.6,7.4,.8,5,'peint2',cle='ph3')
    def tube(s,L,r,y,z,manchon=None,evac=.45,gaine='peint',r2=None):
        '''canon : manchons thermiques, évacuateur de fumées, bouche'''
        b='recul'; s.os('canon','tourelle',(0,y,z)); s.os('recul','canon',(0,y,z)); n=6; seg=max(3,int(L//18)); l=(L-6)/seg
        for i in range(seg): s.cyl(b,0,y,z-6-l*(i+1),r*(1-.018*i),l-.5,gaine,'z',n,des={'*':'coul'}); s.cyl(b,0,y,z-6-l*(i+1)-.3,r*1.12,1.3,'peint2','z',n,cle='bague')
        s.cyl(b,0,y,z-L*evac-9,r*1.42,17,gaine,'z',n,gaine+':rond'); s.cyl(b,0,y,z-L-3,r*1.18,5,'acier','z',n,'acier:rond',cle='bouche'); s.cyl(b,0,y,z-L-3.1,r*.62,.6,'noir','z',4,'noir:rond',cle='ame'); s.c(b,0,y+r*1.1,z-L-1,1.6,1.8,2.6,'acier')
        s.cyl(b,0,y,z-7,r*1.55,9,'peint2','z',n,'peint2:rond')
# ------------------------------------------------ train de roulement
def boite_ch(m,b,x,y,z,w,h,d,rot=None,piv=None,ext='down',sens=1):
    '''un tronçon de chenille, patins peints sur la planche commune'''
    m.c(b,x,y,z,w,h,d,'chen',rot,piv or (x,y+h/2,z+d/2),des={'*':'maillon'},cle=f'ch{round(d)}{round(w)}')
def train(m,W,tw,zs,r,av,ar,yb=1.6,jante='jante',haut=16.5,moyeu='peint2'):
    '''zs : galets ; av, ar : (z,y,rayon) de la poulie avant et du barbotin arrière'''
    xt=W/2-tw/2; E=1.5
    for s,c in((1,'d'),(-1,'g')):
        b='chenille_'+c; m.os(b,'racine')
        z0,z1=zs[0],zs[-1]; boite_ch(m,b,s*xt,0,z0-1,tw,E,z1-z0+2)
        for (z,y,R),dz,e in((av,-1,0),(ar,1,1)):
            zg=z0 if dz<0 else z1; dy=y-R; dx=abs(z-zg); lg=math.hypot(dx,dy); an=math.degrees(math.atan2(dy,dx)); mz=(z+zg)/2; my=(y-R)/2+.0
            boite_ch(m,b,s*xt,my,mz-lg/2,tw,E,lg+1.5,(dz*an,0,0),(s*xt,my+E/2,mz))
            for i in range(5): a=math.radians(-60+i*37.5); px,py=z+dz*math.cos(a)*(R+.1),y+math.sin(a)*(R+.1); L=R*.72; boite_ch(m,b,s*xt,py-E/2,px-L/2,tw,E,L,(-dz*(90-math.degrees(a)) if 0 else dz*(math.degrees(a)-90)+180,0,0),(s*xt,py,px))
        ya,yr=av[1]+av[2],ar[1]+ar[2]; L=ar[0]-av[0]; an=math.degrees(math.atan2(yr-ya,L)); boite_ch(m,b,s*xt,(ya+yr)/2-E/2,(av[0]+ar[0])/2-L/2,tw,E,L,(an,0,0),(s*xt,(ya+yr)/2,(av[0]+ar[0])/2),'up',-1)
        for i,z in enumerate(zs):
            g=f'galet{i}{c}'; m.os(g,'racine',(s*xt,r+E,z)); m.cyl(g,s*xt-tw*.42,r+E,z,r,tw*.84,'pneu','x',7,cle='ga'); m.c(g,s*(xt+tw*.43),r+E-r,z-r,.1,2*r,2*r,'jante',sans='nsud',cle='gj'); m.cyl(g,s*(xt+tw*.36)-1.2,r+E,z,r*.28,2.4,moyeu,'x',4,moyeu+':rond',cle='moy')
            m.c('caisse',s*(W/2-tw-1.4),r+E-1.6,z-1,3,3.2,9,'peint2',(-24,0,0),cle='bras')
        for (z,y,R),n in((av,'pav'),(ar,'par')):
            g=n+c; m.os(g,'racine',(s*xt,y,z)); m.cyl(g,s*xt-tw*.4,y,z,R*.92,tw*.8,'acier','x',6,cle=n+'r'); m.c(g,s*(xt+tw*.41),y-R*.92,z-R*.92,.1,R*1.84,R*1.84,'jante',sans='nsud',cle=n+'j')
            for a in range(6): m.c(g,s*xt,y-.7,z-R-.6,tw*.5,1.4,1.4,'acier',(a*60.,0,0),(s*xt,y,z),cle='dent')
        for z in np.linspace(av[0]+16,ar[0]-16,3): m.cyl('caisse',s*xt-tw*.3,min(ya,yr)-3.2,z,2.,tw*.6,'noir','x',4,cle='support')
def coque(m,W,tw,zf,zr,hy,nez,glacis,arr=0,ventre=7.):
    '''caisse : cuve entre les chenilles, flancs au-dessus, glacis incliné ; nez=(z,y) ; glacis=z où il rejoint le toit'''
    c='caisse'; iw=W-2*tw-2; nz,ny=nez
    m.c(c,0,ventre,nz+6,iw,ny-ventre+1,zr-nz-6,'peint2',des={'south':'trappe'}); m.c(c,0,ny-1,glacis,W-1.6,hy-ny+1,zr-glacis,'peint',des={'up':'tole|antid','east':'tole','west':'tole','south':'trappe'})
    lg=math.hypot(glacis-nz,hy-ny); an=math.degrees(math.atan2(hy-ny,glacis-nz)); m.c(c,0,hy-3,glacis-lg,W-1.7,3,lg,'peint',(an,0,0),(0,hy,glacis),des={'up':'tole|antid','*':''})
    # bas du nez, puis coins pleins sous le glacis
    lb=math.hypot(9,ny-ventre); ab=math.degrees(math.atan2(ny-ventre,9)); m.c(c,0,ny-2.6,nz,iw+1,2.6,lb,'peint',(-ab,0,0),(0,ny,nz),des={'down':'tole'})
    k=5
    for i in range(k): z=nz+(glacis-nz)*(i+.35)/k; y=ny+(hy-ny)*(i+.35)/k-2.2; m.c(c,0,ny-1,z,W-1.8,max(.5,y-ny+1),(glacis-nz)/k+.4,'peint',sans='ud')
    for s in(1,-1): m.c(c,s*(W/2-tw/2-.4),ny-.2,nz+1,tw,1.2,zr-nz-2,'peint2',cle='gb'); m.cyl(c,s*7-1.6,ny-4.6,nz+.4,1.9,3.2,'rouge','x',3,cle='croc'); m.c(c,s*(iw/2-3),ventre+3,zr-.2,4,5,3.,'acier',cle='croca')
def jupes(m,W,z0,z1,y0,y1,n,des='jupe',ep=1.8,mat='peint',bas=None):
    l=(z1-z0)/n
    for s in(1,-1):
        for i in range(n): m.c('caisse',s*(W/2+ep/2),y0,z0+l*i+.25,ep,y1-y0,l-.5,mat,des={'east':des,'west':des},cle=None if i%3==0 else f'jup{n}{i%3}')
        if bas: m.c('caisse',s*(W/2+ep*.4),y0-bas,z0+1,.7,bas,z1-z0-2,'noir',des={'*':'caout'})
def moteur(m,W,hy,z0,z1,turbine=False):
    L=z1-z0
    for s in(1,-1): m.c('caisse',s*W*.21,hy,z0+1,W*.36,1.1,L*.46,'peint2',des={'up':'grille'},cle='gr1'); m.cyl('caisse',s*W*.21,hy,z0+L*.72,min(L*.21,W*.17),1.3,'peint2','y',7,'noir:rond',cle='ven',des={'up':'fond'}); m.c('caisse',s*W*.44,hy,z0+2,5,1,L-5,'peint2',des={'up':'trappe'},cle='gr2')
    m.c('caisse',0,hy,z0+2,W*.035,1.5,L-4,'peint2')
def arriere(m,W,hy,zr,turbine=False,futs=False,tronc=False):
    c='caisse'
    if turbine: m.c(c,0,hy-11,zr,W*.44,9.4,2.2,'noir',des={'south':'grille|suie'}); 
    for s in(1,-1):
        m.c(c,s*W*.42,hy-7,zr,4.6,3.6,1.4,'noir',des={'south':'feu'},cle='fa').c(c,s*W*.40,hy-14,zr+.2,8.4,9,1.2,'noir',des={'*':'caout'},cle='bav')
        if not turbine: m.c(c,s*W*.2,hy-9,zr,W*.24,6,1.6,'peint2',des={'south':'grille'},cle='ga')
    m.c(c,0,hy-16,zr,7,4,3.4,'acier').c(c,0,hy-3.6,zr,W*.34,2,1.2,'peint2',des={'south':'danger'} if 0 else {})
    if futs:
        for s in(1,-1): m.cyl(c,s*14.5-11,hy+1.5,zr+7,5.6,22,'peint','x',7,'peint:rond',cle='fut',des={'east':'fond','west':'fond'}); m.c(c,s*14.5-6,hy-4.6,zr+1,1.2,1.2,11,'acier').c(c,s*14.5+6,hy-4.6,zr+1,1.2,1.2,11,'acier')
    if tronc: m.cyl(c,-24,hy-12,zr+4.4,3.2,48,'c:96,74,52','x',5,'c:150,122,86:rond',des={'*':'toile'} if 0 else {}); m.c(c,-14,hy-16,zr+1,1.4,8,7.4,'acier').c(c,14,hy-16,zr+1,1.4,8,7.4,'acier')
def base(n,liv,piv,zt=0): m=Char(n,liv); m.os('racine').os('caisse','racine').os('tourelle','racine',(0,piv,zt)); return m
def fleche(m,y,h,zp,x1,z1,ep=5.,des='',toit=True,creux=0.,mat='peint'):
    '''deux coins de blindage en flèche : de la pointe (zp) jusqu'au flanc (x1,z1)'''
    lg=math.hypot(x1-creux,z1-zp); an=math.degrees(math.atan2(z1-zp,x1-creux))
    for s in(1,-1):
        cx,cz=s*(creux+x1)/2,(zp+z1)/2; m.c('tourelle',cx,y,cz-.01,lg,h,ep,mat,(0,-s*an,0) if 1 else 0,(cx,y+h/2,cz),des={'north':des,'up':'antid','south':''})
def bloc(m,x,y,z,w,h,d,des='tole',mat='peint',b='tourelle',rot=None,piv=None,**k): m.c(b,x,y,z,w,h,d,mat,rot,piv,des={'east':des,'west':des,'north':des,'south':des,'up':'antid|'+('tole' if 'tole' in des else '')},**k)
