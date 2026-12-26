"""v41 : une vraie machine par étage de la base. 16 unités = 1 mètre ; l'avant regarde -z. Tout mouvement vient de l'horloge du jeu : rien ne peut rester bloqué."""
import math,numpy as np
import camions40 as C
from camions40 import Mod,X
G1,G2,G3,OL,JA,OR,BL,CU,LA,RO,BE='c:148,154,154','c:104,110,113','c:64,69,74','c:88,96,66','c:204,158,44','c:196,104,40','c:206,208,202','c:168,98,58','c:188,150,72','c:158,42,34','c:52,98,140'
CY,VE,AM,RG,BC='led=110,235,255','led=120,255,160','led=255,190,80','led=255,84,64','led=235,245,255'
class Mac(Mod):
    def __init__(s,i,W=512,d=2.2): super().__init__(f'machine41_{i}',d,W); s.pous=.30; s.i=i; s.A={}; s.os('racine')
    def an(s,b,pere='racine',piv=(0,0,0),**k): # os animé
        n=f't{s.i}_{b}'; s.os(n,pere if pere=='racine' else f't{s.i}_{pere}',piv); s.A[n]=k; return n
    def l(s,b,pere='racine',piv=(0,0,0),**k): # os lumineux
        n=f'l_{s.i}_{b}'; s.os(n,pere if pere=='racine' else f't{s.i}_{pere}',piv); s.A[n]=k; return n
    def socle(s,w,d,h=3.): 
        r='racine'; s.c(r,0,0,-d/2,w,h,d,G3,des={'up':'larme|vis'}); s.c(r,0,.6,-d/2-.3,w-2,h-1.4,.4,'noir',des={'north':'danger'},sans='sew').c(r,0,.6,d/2-.1,w-2,h-1.4,.4,'noir',des={'south':'danger'},sans='new')
        for x in(-1,1):
            for z in(-1,1): s.c(r,x*(w/2-2.6),h,z*(d/2-2.6)-1.4,2.8,1.,2.8,'acier')
        return s
    def tuyau(s,b,pts,r,m,n=3):
        for a,c in zip(pts,pts[1:]):
            a,c=np.array(a,float),np.array(c,float); d=c-a; k=int(np.argmax(abs(d))); lo=np.minimum(a,c); L=abs(d[k])
            if k==0: s.cyl(b,lo[0]-r*.6,a[1],a[2],r,L+r*1.2,m,'x',n)
            elif k==1: s.cyl(b,a[0],lo[1]-r*.6,a[2],r,L+r*1.2,m,'y',n)
            else: s.cyl(b,a[0],a[1],lo[2]-r*.6,r,L+r*1.2,m,'z',n)
        return s
    def pupitre(s,x,z,q,h=17.,w=11.):
        r='racine'; s.c(r,x,3,z,w,h-6,6,G2,des={'north':'trappe'}).c(r,x,h-3.4,z-1.6,w,5,7.6,G1); s.c(r,x,h+1.6,z+1.6,2.4,3,2.4,'noir').c(r,x,h+3.4,z+.6,w+1,w*.72,1.8,G3,(8,0,0)); e=s.l(f'ec{abs(int(x))}{q}'); s.c(e,x,h+4.1,z+.1,w-.4,w*.72-1.4,.5,'noir',(8,0,0),(x,h+3.4+w*.36,z+1.5),sans='sewud',des={'north':f'ecran={q}'}); k=s.l(f'cl{abs(int(x))}{q}'); s.c(k,x,h+1.55,z-1.1,w-2.4,.4,4,'noir',sans='nsewd',des={'up':f'ecran={q*3+5}'}); return s
    def jauge(s,x,y,z,k,r=2.2): 
        s.c('racine',x,y-r,z,2*r,2*r,.5,BL,sans='sewud',des={'north':'cadran'}); a=s.an(f'ai{k}',piv=(x,y,z-.2),rotation=[0,0,f"30.0+math.sin(q.life_time*{170+37*k}.0)*{9+k*3}.0+math.sin(q.life_time*{610+91*k}.0)*4.0"]); s.c(a,x,y-.2,z-.35,.4,r*.85,.2,RO); return s
R=lambda v,ax=2: [f"q.life_time*{v:.1f}*v.on" if i==ax else 0. for i in range(3)]
def m0():   # chaîne qui monte les obus vers les Gatling
    m=Mac(0).socle(58,34); r='racine'
    m.c(r,-17,3,-9,20,3,22,G2).p(r,17+0,3,0,.01,.01,.01,G2) if 0 else m.c(r,-16,3,-9,22,3,20,G2)
    for x in(-26.,-6.): m.c(r,x,3,-3,2.4,18,8,OL,des={'east':'vis','west':'vis'})
    d=m.an('tambour',piv=(-16,19,1),rotation=R(-46,0)); m.cyl(d,-25,19,1,9.6,1.6,G2,'x',6,G2+':rond').cyl(d,-8.6,19,1,9.6,1.6,G2,'x',6,G2+':rond').cyl(d,-25,19,1,3,18,'acier','x',5)
    for i in range(8): a=i*math.pi/4; y,z=19+8.2*math.cos(a),1+8.2*math.sin(a); m.cyl(d,-23.4,y,z,1.7,11,LA,'x',3).cyl(d,-12.4,y,z,1.5,2.6,OR,'x',3)
    # le monte-charge
    m.p(r,0,0,0,.01,.01,.01,G2) if 0 else None
    for x in(7.,23.): m.c(r,x,3,2,2.2,41,3,G1,des={'north':'danger' if 0 else 'vis'}).c(r,x,3,8,2.2,41,2,G2)
    m.c(r,15,42,1,20,3.4,10,OL,des={'north':'txt=G-1,.1,.2,1'}).c(r,15,3,1,20,4,10,OL)
    for y,k in((40.,1),(10.,2)): p=m.an(f'pig{k}',piv=(15,y,6),rotation=R(-150,0)); m.cyl(p,9.4,y,6,3.2,11.2,'acier','x',4,'acier:rond')
    for i in range(6):
        t=f"math.mod(q.life_time*0.16*v.on+{i/6:.4f},1.0)"; b=m.an(f'ob{i}',piv=(15,10,2.6),position=[0,f"{t}*29.0",0],scale=f"math.clamp(math.min({t},1.0-{t})*14.0,0.0,1.0)"); m.cyl(b,9.4,10,2.2,1.7,8,LA,'x',4).cyl(b,17.4,10,2.2,1.5,3,OR,'x',4).c(b,15,8.2,3.6,13,1,1.6,'noir')
    m.pupitre(-16,-15.5,3); e=m.l('v',scale="0.6+0.6*(math.sin(q.life_time*300.0)>0.0?1.0:0.0)"); m.B[e]['pivot']=[15,47,4]; m.c(e,15,45.4,2.6,3.4,3,3.4,'noir',des={'*':VE}); m.jauge(-22,26.5,-8.4,1).jauge(-10,26.5,-8.4,2); m.c(r,-16,23.6,-8.1,20,6,1.6,G1); m.tuyau(r,[(-26,8,12),(6,8,12),(6,8,8)],1.2,'gaine'); return m
def m1():   # groupe hydraulique : trois pistons décalés, moteur, accumulateurs
    m=Mac(1).socle(60,34); r='racine'; m.c(r,-6,3,-6,38,15,18,OL,des={'north':'trappe','south':'trappe'}).c(r,-6,18,-7,40,2,20,G2,des={'up':'larme'})
    for i,x in enumerate((-19.,-6.,7.)):
        m.cyl(r,x,20,2,5.4,12,G1,'y',5).cyl(r,x,30.6,2,5.9,2.4,G2,'y',5,G2+':rond').cyl(r,x,20,2,6,1.6,G3,'y',5); e=f"math.sin(q.life_time*{118}.0*v.on+{i*120}.0)"
        p=m.an(f'pis{i}',piv=(x,33,2),position=[0,f"{e}*4.6",0]); m.cyl(p,x,26,2,2.5,13,'chrome','y',5).cyl(p,x,38.6,2,4.2,2.8,OR,'y',5,OR+':rond').c(p,x,41,1,2,2,2,'acier')
        m.jauge(x,12.4,-6.6,i,2.6)
    f=m.an('volant',piv=(21,14,1),rotation=R(420,0)); m.cyl(f,24,14,1,7,1.6,G3,'x',6,G3+':rond')
    for a in range(4): m.c(f,26,13,-5.6,.5,2,13.2,BL,(a*45,0,0),(26,14,1))
    m.cyl(r,13,14,1,6.4,11,BE,'x',6,BE+':rond',des={'*':'bobinex'}).c(r,18.4,3,-4,10,5,10,G3); m.c(r,18.4,19.6,-2,6,3,6,G2)
    for z in(-9.,11.): m.cyl(r,23,5,z,3.4,16,RO if z<0 else JA,'y',5,(RO if z<0 else JA)+':rond').cyl(r,23,21,z,1.4,2.4,'acier','y',4)
    m.tuyau(r,[(-19,34,9),(-19,24,9),(7,24,9),(7,34,9)],1.1,'gaine').tuyau(r,[(23,23,-9),(23,27,-9),(10,27,-9),(10,20,-9)],.9,CU).tuyau(r,[(-26,8,8),(-26,26,8),(-19,26,8)],1.,'gaine')
    e=m.l('v'); 
    for i in range(5): m.c(e,-20+i*3,15.4,-6.5,1.6,1.2,.6,'noir',des={'north':VE if i<4 else AM})
    return m
def m2():   # banc radar : antenne d'essai, tube cathodique balayé, bandes magnétiques
    m=Mac(2).socle(58,32); r='racine'; m.c(r,-15,3,-7,26,30,17,G1,des={'east':'trappe','west':'trappe','south':'grille'}).c(r,-15,33,-8,28,1.6,19,G3)
    m.c(r,-15,20,-7.6,16,12,1,G3); e=m.l('crt'); m.cyl(e,-15,26,-8.2,5.2,.6,'noir','z',6,'noir:rond',arriere=False) if 0 else m.c(e,-15,20.8,-8.1,10.6,10.6,.4,'noir',sans='sewud',des={'north':'ecran=1'})
    b=m.l('balai',piv=(-15,26.1,-8.3),rotation=R(110)); m.c(b,-15,26.1,-8.5,.7,5,.2,'noir',des={'*':VE})
    for x,k in((-21.,0),(-9.,1)): d=m.an(f'bob{k}',piv=(x,13.4,-7.4),rotation=R(74 if k else 96)); m.cyl(d,x,13.4,-8.6,4.4,1.2,G3,'z',6,BL+':rond',des={'*':'fond'}); m.c(d,x,9.4,-8.9,1,8,.3,RO).c(d,x-4,12.9,-8.9,8,1,.3,RO) if 0 else m.c(d,x,9.6,-8.9,1,7.6,.3,RO)
    m.c(r,-15,7.2,-7.6,22,1.4,1,'noir')
    m.cyl(r,15,3,1,8,5,G2,'y',6,G2+':rond').cyl(r,15,8,1,4,12,G1,'y',5)
    a=m.an('tour',piv=(15,20,1),rotation=R(52,1)); m.cyl(a,15,20,1,5,2.4,G3,'y',6,G3+':rond').p(a,0,0,0,.01,.01,.01,G2) if 0 else m.cyl(a,15,20,1,5,2.4,G3,'y',6,G3+':rond')
    for x in(9.8,20.2): m.c(a,x,22,-1.2,1.8,10,4.4,G2)
    p=m.an('para','tour',(15,31,1),rotation=["-14.0+math.sin(q.life_time*60.0)*16.0",0,0]); m.c(p,15,24,-1,17,14,1.2,BL,des={'south':'trappe'}).c(p,15,23,-2.2,9,16,1.4,BL).c(p,4.6,25,-2.4,5.4,12,1,BL,(0,-24,0)).c(p,25.4,25,-2.4,5.4,12,1,BL,(0,24,0)).c(p,15,30.4,-9,1,1,8,'noir').c(p,15,29.4,-10.4,3,3,2.4,'noir',des={'north':RG if 0 else ''})
    v=m.l('v'); 
    for i in range(7): m.c(v,-24+i*3,17.4,-7.4,1.8,1.2,.6,'noir',des={'north':[VE,AM,CY][i%3]})
    m.pupitre(6,-14.5,1,15,12); m.tuyau(r,[(-3,9,8),(8,9,8)],1.2,'gaine').tuyau(r,[(-3,6,5),(9,6,5)],.8,CU); return m
def m3():   # bras robot qui range des pièces, drone au banc d'essai
    m=Mac(3).socle(60,34); r='racine'
    for x in(-27.,-9.): m.c(r,x,3,4,2,38,2,G2).c(r,x,3,12,2,38,2,G2)
    for y,k in((9.,0),(20.,1),(31.,2)):
        m.c(r,-18,y,3.6,21,1.4,11,G3,des={'up':'larme'}); 
        for i,x in enumerate((-23.,-15.5)): m.c(r,x,y+1.4,5.6,5.6,5,7,[OL,JA,G1,BE,OL,OR][(k*2+i)%6],des={'north':'trappe','south':'trappe'})
    m.cyl(r,6,3,-2,7.4,4,G3,'y',6,G3+':rond')
    a=m.an('pied',piv=(6,7,-2),rotation=[0,"math.clamp(math.sin(q.life_time*42.0)*1.9,-1.0,1.0)*52.0*v.on-24.0",0]); m.cyl(a,6,7,-2,5.4,4,OR,'y',6,OR+':rond').c(a,2.4,10,-4,2,7,4,OR).c(a,9.6,10,-4,2,7,4,OR)
    b=m.an('epaule','pied',(6,15,-2),rotation=["(-16.0+math.sin(q.life_time*84.0)*20.0)*v.on-10.0",0,0]); m.cyl(b,1,15,-2,2.6,10,G3,'x',5,'acier:rond').c(b,6,14,-4,5,17,4,OR,des={'*':'vis'}).c(b,6,16,-5,2,12,1.4,'noir')
    c=m.an('coude','epaule',(6,30,-2),rotation=["(62.0+math.sin(q.life_time*84.0+70.0)*24.0)*v.on+22.0",0,0]); m.cyl(c,2,30,-2,2.4,8,G3,'x',5,'acier:rond').c(c,6,29,-3.6,3.6,14,3.4,OR).c(c,6,31,-4.4,1.4,10,1,'noir')
    d=m.an('main','coude',(6,43,-2),rotation=[0,"q.life_time*50.0*v.on",0]); m.cyl(d,6,42,-2,2.2,2.6,G3,'y',5,'acier:rond')
    for s in(-1,1): e=m.an(f'pin{(s+1)//2}','main',(6,44,-2),position=[f"{s}*(0.5+0.7*math.sin(q.life_time*84.0+30.0))",0,0]); m.c(e,6+s*2,44,-3,.9,5,2,'acier').c(e,6+s*1.6,48,-3,1.6,1,2,'noir')
    # le drone à l'essai
    m.c(r,21,3,-6,11,13,12,G2,des={'north':'trappe'}).c(r,21,16,-7,13,1.2,14,G3,des={'up':'larme'}); m.c(r,21,17.2,-1,2,4,2,'acier'); q=m.an('drone',piv=(21,23,0),position=[0,"0.8+math.sin(q.life_time*130.0)*0.8*v.on",0],rotation=["math.sin(q.life_time*210.0)*3.0*v.on",0,"math.sin(q.life_time*170.0)*4.0*v.on"]); m.c(q,21,21,-3.4,5,2.6,7,'noir').c(q,21,23.6,-2,3,1.4,4,G1)
    for i,(x,z) in enumerate(((-5.4,-5.4),(5.4,-5.4),(-5.4,5.4),(5.4,5.4))):
        m.c(q,21+x/2,22,z/2-.5,7.6,.9,1,'noir',(0,45 if x*z<0 else -45,0)); h=m.an(f'hel{i}','drone',(21+x,24,z),rotation=[0,f"q.life_time*{1900+i*130}.0*v.on",0]); m.cyl(q,21+x,22,z,1.2,2,G2,'y',3); m.c(h,21+x,24,z-.5,8.4,.25,1,BL,des={'up':'','down':''})
    v=m.l('v'); m.c(v,21,12.4,-6.3,7,1.4,.5,'noir',des={'north':AM}).c(v,-18,41.4,3.2,16,1.2,.6,'noir',des={'north':BC,'down':BC}); m.c(r,-18,40.8,3.6,21,2,10,G2); return m
def m4():   # cœur de calcul : colonne de verre, anneaux, barres qui dansent
    m=Mac(4).socle(56,34); r='racine'
    for s in(-1,1):
        m.c(r,s*20,3,-9,13,36,20,G3,des={'south':'grille','east':'trappe','west':'trappe'}).c(r,s*20,39,-10,14,1.8,22,G2)
        for i in range(6):
            b=m.l(f"b{'d' if s>0 else 'g'}{i}",piv=(s*20-4.6,8+i*5,-9.4),scale=[f"0.30+0.70*math.abs(math.sin(q.life_time*{70+i*23+(s>0)*31}.0+{i*47}.0))*v.on",1,1]); m.c(b,s*20,8+i*5,-9.6,9.2,2,.5,'noir',des={'north':[CY,VE,CY,AM,CY,VE][i]})
    m.cyl(r,0,3,1,10.6,6,G2,'y',8,G3+':rond').cyl(r,0,9,1,9,1.6,'acier','y',8).cyl(r,0,35,1,9,1.6,'acier','y',8).cyl(r,0,36.6,1,10.6,5,G2,'y',8,G3+':rond')
    for a in(45,135,225,315): x,z=8.6*math.cos(math.radians(a)),8.6*math.sin(math.radians(a)); m.c(r,x,10,1+z-.7,1.4,26,1.4,'acier')
    e=m.l('col',piv=(0,23,1),rotation=R(24,1)); m.cyl(e,0,10.6,1,2.2,24.4,'noir','y',6,des={'*':CY})
    for i,(y,v) in enumerate(((15.,64),(23.,-88),(31.,70))):
        o=m.an(f'ann{i}',piv=(0,y,1),rotation=["math.sin(q.life_time*%d.0)*14.0*v.on"%(40+i*17),f"q.life_time*{v}.0*v.on",0])
        for a in range(8): m.c(o,0,y-.7,-5.6,5.6,1.4,1,BL if a%2 else CU,(0,a*45,0),(0,y,1))
        l=m.l(f'pt{i}',f'ann{i}',(0,y,1)); m.c(l,0,y-.5,-6,1.8,1,.8,'noir',des={'*':CY})
    m.pupitre(0,-16.5,0,16,14); m.tuyau(r,[(-13,6,8),(13,6,8)],1.4,BE); return m
def m5():   # presse : la tête descend sur chaque obus qui passe
    m=Mac(5).socle(60,34); r='racine'; T="math.mod(q.life_time*0.42*v.on,1.0)"
    m.c(r,0,3,-6,56,8,14,G2,des={'north':'trappe','south':'trappe'}).c(r,0,11,-5,56,1,12,'noir')
    for x in(-26.,26.): y=m.an(f"rou{'d' if x>0 else 'g'}",piv=(x,11,1),rotation=[0,0,f"-q.life_time*200.0*v.on"]); m.cyl(y,x,11,-5.6,2.6,13.2,'acier','z',5,'acier:rond')
    for i in range(5):
        t=f"math.mod(math.floor(q.life_time*0.42*v.on)+math.clamp({T}*2.6-1.6,0.0,1.0)+{i}.0,5.0)"; o=m.an(f'obu{i}',piv=(-24,12,1),position=[f"{t}*12.0",0,0],scale=f"math.clamp(math.min({t},4.6-{t})*4.0,0.0,1.0)")
        m.cyl(o,-24,12,1,2.8,8,LA,'y',5).cyl(o,-24,20,1,2.4,2,OR,'y',5).cyl(o,-24,22,1,1.4,1.8,OR,'y',4)
    for x in(-10.,10.): m.c(r,x,3,-3,4,40,9,JA,des={'north':'vis','south':'vis','east':'danger','west':'danger'})
    m.c(r,0,38,-5,30,6,13,JA,des={'north':'txt=60 T,.36,.2,2','south':'txt=60 T,.36,.2,2'}).cyl(r,0,34,1,4,5,G2,'y',5)
    h=m.an('tete',piv=(0,34,1),position=[0,f"-7.0*math.pow(math.max(0.0,math.sin(math.clamp({T}*2.2,0.0,1.0)*180.0)),0.7)",0]); m.cyl(h,0,32,1,2.4,8,'chrome','y',5).c(h,0,30.4,-3.4,14,3.4,9,G3,des={'north':'vis','south':'vis'}).cyl(h,0,28.4,1,3.4,2,'acier','y',5,'acier:rond')
    e=m.l('choc',piv=(0,23,1),scale=f"{T}>0.20&&{T}<0.30?1.0:0.0"); m.c(e,0,21.6,-4.6,9,.8,11,'noir',des={'*':AM})
    v=m.l('v'); 
    for x in(-10.,10.): m.c(v,x,30,-3.5,1.6,8,.6,'noir',des={'north':AM})
    m.jauge(0,41,-5.4,1,2.) if 0 else m.jauge(-14.4,41,-5.3,1,2.); m.c(r,20,12,8,12,14,5,OL,des={'north':'trappe'}).c(r,-20,12,8,12,14,5,OL,des={'north':'trappe'}); m.tuyau(r,[(12,41,4),(18,41,4),(18,12,4)],1.1,'gaine'); return m
def m6():   # turbogénérateur : arbre, volant d'inertie, bobines de cuivre, régulateur à boules
    m=Mac(6).socle(62,36); r='racine'
    m.cyl(r,-26,18,1,12.4,22,G1,'x',8,G2+':rond').c(r,-15,3,-8,24,7,18,G3,des={'north':'trappe','south':'trappe'})
    for x in(-24.,-17.6,-11.2): m.cyl(r,x,18,1,13.2,2.4,CU,'x',8,des={'*':'bobinex'})
    m.c(r,-15,29.6,-4,12,5,10,G2,des={'*':'grille'}); m.cyl(r,18,18,1,8.4,9,BE,'x',7,BE+':rond').c(r,22.6,3,-5,10,8,12,G3,des={'north':'trappe'}).cyl(r,16.6,18,1,9,1.6,G2,'x',7)
    a=m.an('arbre',piv=(0,18,1),rotation=R(-380,0)); m.cyl(a,-5,18,1,2.6,24,'chrome','x',5).cyl(a,-3.6,18,1,4.6,2.2,'acier','x',6,'acier:rond').cyl(a,13,18,1,4.6,2.2,'acier','x',6,'acier:rond')
    m.cyl(a,3,18,1,12.6,4.4,G3,'x',9); m.cyl(a,3.4,18,1,3.6,3.6,'acier','x',5,'acier:rond')
    for i in range(3): m.c(a,5.2,16.7,-10.6,2.4,2.6,23.2,RO,(i*60,0,0),(5.2,18,1))
    for i in range(6): t=math.radians(i*60); m.c(a,2.85,17+11*math.cos(t),0+11*math.sin(t),.3,2,2,JA) if 0 else m.c(a,7.5,17+11.4*math.cos(t),11.4*math.sin(t),.3,2,2,JA)
    g=m.an('reg',piv=(27,30,1),rotation=R(520,1)); m.cyl(r,27,26,1,2.4,4,'acier','y',5); m.c(g,27,30,.4,1.2,9,1.2,'acier')
    for s in(-1,1): m.c(g,27+s*3,33,.6,6,.8,.8,LA,(0,0,s*28),(27,37,1)).cyl(g,27+s*5.4,30,1,1.7,3,LA,'y',4)
    e=m.l('exc'); m.cyl(e,-2.4,18,1,6.4,.7,'noir','x',6,des={'*':AM}); m.B[e]['pivot']=[-2,18,1]; m.A[e]={'scale':"0.92+math.sin(q.life_time*2600.0)*0.10*v.on"}
    m.jauge(-20,24.6,-13.4,0,2.4) if 0 else None; m.c(r,4,3,-16,20,14,4,G2,des={'north':'vis'}); m.jauge(-2,11,-16.5,0,2.6).jauge(4,11,-16.5,1,2.6).jauge(10,11,-16.5,2,2.6); v=m.l('v'); 
    for i in range(6): m.c(v,-3+i*2.8,4.8,-16.5,1.6,1.2,.6,'noir',des={'north':VE if i<5 else RG})
    m.tuyau(r,[(-26,8,12),(-26,8,14),(24,8,14),(24,12,14),(24,12,8)],1.3,CU); return m
def m7():   # soufflerie : grande hélice, deux poumons, cartouches filtrantes
    m=Mac(7).socle(42,34); r='racine'
    m.c(r,-5,6,2,26,26,6,G2,des={'south':'grille'}); m.cyl(r,-5,19,-7,12.6,9,G1,'z',8); m.cyl(r,-5,19,-8,13.4,2,G3,'z',8)
    h=m.an('helice',piv=(-5,19,-3),rotation=R(640)); m.cyl(h,-5,19,-5.6,2.8,4,'acier','z',5,RO+':rond')
    for i in range(6): m.c(h,-5,21,-4,4.6,9.6,.7,BL,(0,24,0) if 0 else (0,0,i*60),(-5,19,-3.6))
    for a in(0,90): m.c(r,-5,18.5,-8.3,25,1,.8,'noir',(0,0,a+45),(-5,19,-8))
    m.cyl(r,-5,19,-8.4,4,.8,'noir','z',6)
    for i,x in enumerate((13.6,)):
        for j,z in enumerate((-6.,7.)):
            e=f"math.sin(q.life_time*96.0*v.on+{j*180}.0)"; m.cyl(r,x,3,z,5,3,G3,'y',6); b=m.an(f'pou{j}',piv=(x,6,z),scale=[1,f"0.80+{e}*0.20",1]); m.cyl(b,x,6,z,4.4,16,'c:70,78,84','y',6,des={'*':'plis'}); t=m.an(f'tet{j}',piv=(x,22,z),position=[0,f"-3.2+{e}*3.2",0]); m.cyl(t,x,22,z,5,2.4,OR,'y',6,OR+':rond').cyl(t,x,24.4,z,1.2,6,'chrome','y',4)
    m.c(r,13.6,31,-10,11,3,20,G2); 
    for x in(-13.,-5.,3.): m.cyl(r,x,32,5,3,9,OL,'y',5,OL+':rond').cyl(r,x,35,5,3.2,1.4,JA,'y',5)
    m.tuyau(r,[(9,34,5),(13.6,34,5)],1.6,BE); m.jauge(13.6,35.8,-10.3,1,2.2) if 0 else None; m.c(r,13.6,34,-10,6,5.4,3,G1); m.jauge(13.6,36.6,-10.5,1,2.2); v=m.l('v'); m.c(v,-5,3.4,-13.5,20,1.2,.6,'noir',des={'north':VE}); return m
def m8():   # émetteur du bouclier : trois cardans autour d'une sphère
    m=Mac(8,d=2.).socle(60,36); r='racine'; c=(0,24,0)
    m.cyl(r,0,3,0,13,4,G2,'y',8,G3+':rond').cyl(r,0,7,0,6,4,G1,'y',6,G1+':rond')
    for s in(-1,1):
        m.c(r,s*20.4,3,-4,5,24,8,G2,des={'*':'vis'}).c(r,s*20.4,27,-3,4,3,6,'acier'); m.cyl(r,s*25.6-(1 if 0 else 0),3,-10,3,20,CU,'y',5,'acier:rond',des={'*':'bobine'}).cyl(r,s*25.6,3,10,3,20,CU,'y',5,'acier:rond',des={'*':'bobine'}); m.cyl(r,s*25.6,23,-10,1.4,3,BL,'y',4).cyl(r,s*25.6,23,10,1.4,3,BL,'y',4)
    def anneau(b,R_,ep,larg,mat,ax,n=16):
        for i in range(n):
            w=2*R_*math.tan(math.pi/n)*1.02; a=360*i/n
            if ax=='z': m.c(b,0,24+R_,-larg/2,w,ep,larg,mat,(0,0,a),c)
            else: m.c(b,0,24+R_,-larg/2,larg,ep,w,mat,(a,0,0),(0,24,0)) if 0 else m.c(b,0,24+R_,-w/2,larg,ep,w,mat,(a,0,0),c)
    a=m.an('c1',piv=c,rotation=R(46,0)); anneau(a,16.4,2,3.4,G1,'z'); m.p(a,18.6,23,-1,2.6,2,2,'acier')
    b=m.an('c2','c1',c,rotation=R(-74,1)); anneau(b,13,1.7,3,CU,'x')
    d=m.an('c3','c2',c,rotation=R(112,2)); anneau(d,9.8,1.5,2.6,BL,'z',12)
    e=m.l('coeur',piv=c,rotation=R(60,1),scale="0.86+math.sin(q.life_time*190.0)*0.10*v.on"); 
    for k in((0,0,0),(45,0,0),(0,45,0),(0,0,45)): m.c(e,0,19.4,-4.6,9.2,9.2,9.2,'noir',k,c,des={'*':CY},cle='coeur')
    for i in range(4):
        f=m.l(f'arc{i}',piv=c,rotation=[f"math.floor(q.life_time*11.0+{i})*{97+i*40}.0",f"math.floor(q.life_time*11.0+{i})*{61+i*23}.0",0],scale=f"math.mod(math.floor(q.life_time*11.0+{i}),4.0)<1.0?v.on:0.0"); m.c(f,0,24,-.15,.5,15.4,.3,'noir',(0,0,8),c,des={'*':BC}).c(f,1.8,31,-.15,.4,8,.3,'noir',(0,0,-24),(1.8,31,0),des={'*':BC})
    m.pupitre(0,-17.5,1,15,14); return m
def m9():   # bandothèque : un chariot parcourt les rayonnages
    m=Mac(9).socle(60,30); r='racine'; m.c(r,0,3,2,56,40,11,G3,des={'south':'grille','east':'trappe','west':'trappe'}).c(r,0,43,1,58,1.6,13,G2)
    for y in range(4):
        m.c(r,0,6.4+y*9,1.2,54,.8,1.4,'acier')
        for x in range(9):
            if (x*7+y*5)%11==3: continue
            m.c(r,-24+x*6,7.2+y*9,1.4,5,7.2,1,['c:58,64,70','c:46,52,58','c:70,60,48'][(x+y)%3],des={'north':'vis'},cle=f'k{(x+y)%3}')
    for k in range(3):
        v=m.l(f'd{k}',scale=[1,f"math.mod(math.floor(q.life_time*{5+k*2}.0+{k}),{3+k}.0)<{2}.0?1.0:0.0",1]); m.B[v]['pivot']=[0,9,1]
        for y in range(4):
            for x in range(9):
                if (x*5+y*3)%3==k and (x*7+y*5)%11!=3: m.c(v,-25.4+x*6,8.4+y*9,1.,1,.8,.5,'noir',des={'north':[VE,CY,AM][(x+y+k)%3]},cle=f'd{(x+y+k)%3}')
    PX="(math.sin(math.floor(q.life_time*0.5)*91.0)*20.0)"; PX2="(math.sin((math.floor(q.life_time*0.5)+1.0)*91.0)*20.0)"; PY="(math.sin(math.floor(q.life_time*0.5)*57.0)*13.0)"; PY2="(math.sin((math.floor(q.life_time*0.5)+1.0)*57.0)*13.0)"; T="math.clamp(math.mod(q.life_time*0.5,1.0)*1.7,0.0,1.0)"; K=f"({T}*{T}*(3.0-2.0*{T}))"
    m.c(r,0,4,-7,56,1.4,2,'chrome').c(r,0,41.6,-7,56,1.4,2,'chrome'); a=m.an('colonne',piv=(0,22,-6),position=[f"({PX}+({PX2}-{PX})*{K})*v.on",0,0]); m.c(a,0,5,-6.6,3,37,1.6,JA,des={'north':'vis'}).c(a,0,4.4,-8,7,3,4,G2).c(a,0,40,-8,7,3,4,G2)
    b=m.an('chariot','colonne',(0,22,-6),position=[0,f"({PY}+({PY2}-{PY})*{K})*v.on",0]); m.c(b,0,18.6,-9,8,8,3,OR,des={'north':'vis'}).c(b,0,20,-6.2,5.6,5,3,G3); p=m.an('pince','chariot',(0,22,-4),position=[0,0,f"math.max(0.0,math.sin(math.clamp(math.mod(q.life_time*0.5,1.0)*3.0-2.0,0.0,1.0)*180.0))*4.6*v.on"]); m.c(p,0,21,-4.6,3.4,3,3,'acier').c(p,-2,20.6,-2,.8,3.8,2,'noir').c(p,2,20.6,-2,.8,3.8,2,'noir')
    l=m.l('o','chariot'); m.c(l,0,24,-9.4,5,1,.5,'noir',des={'north':CY}); m.pupitre(-20,-14.5,3,14,12); return m
def m10():  # condensateurs du canon : ils se remplissent l'un après l'autre, puis tout se décharge
    m=Mac(10).socle(62,34); r='racine'; T="math.mod(q.life_time*0.11*v.on,1.0)"
    for i,x in enumerate((-22.,-8.,6.,20.)):
        m.cyl(r,x,3,2,6.2,4,G3,'y',7).cyl(r,x,7,2,5.4,3,G1,'y',7).cyl(r,x,30,2,5.4,3,G1,'y',7,G2+':rond').cyl(r,x,33,2,2.6,4,BL,'y',5,des={'*':'plis'}).cyl(r,x,37,2,1.6,2,CU,'y',4)
        for a in(30,90,150,210,270,330): q=math.radians(a); m.c(r,x+5*math.cos(q),10,2+5*math.sin(q)-.5,1,20,1,'acier')
        e=m.l(f'n{i}',piv=(x,10,2),scale=[1,f"math.clamp(math.clamp({T}*5.4-{i}.0,0.02,1.0)*({T}>0.86?math.clamp((0.92-{T})*16.0,0.0,1.0):1.0),0.02,1.0)",1]); m.cyl(e,x,10,2,3.8,20,'noir','y',7,des={'*':CY})
        g=m.an(f'b{i}',piv=(x,20,2),position=[0,f"math.sin(q.life_time*70.0+{i*90}.0)*7.0*v.on",0]); 
        for a in range(6): m.c(g,x,19.2,-4.3,3.8,1.6,1,CU,(0,a*60,0),(x,20,2))
    m.c(r,-1,39,.6,50,2,2.8,CU).c(r,-1,41.4,.8,44,1,2.4,CU)
    k=m.an('couteau',piv=(-1,40,-3),rotation=[f"({T}>0.84&&{T}<0.96)?0.0:-52.0",0,0]); m.c(k,-1,40,-3.6,2,9,1.2,'chrome').c(k,-1,48.6,-3.8,3.6,3,1.8,RO) if 0 else m.c(k,-1,33,-3.6,2,8,1.2,'chrome').c(k,-1,30,-3.8,3.6,3.4,1.8,RO)
    m.c(r,-1,26,-6,12,10,2,G3,des={'north':'vis'}); f=m.l('fl',piv=(-1,41,1),scale=f"({T}>0.86&&{T}<0.90)?1.0:0.0"); m.c(f,-1,38.6,-.4,48,3.4,4.6,'noir',des={'*':BC})
    m.pupitre(-1,-16.5,3,16,14); m.jauge(-15,8,-9.4,1,2.6) if 0 else None; m.c(r,20,3,-15,14,12,5,OL,des={'north':'trappe'}).c(r,-22,3,-15,14,12,5,OL,des={'north':'trappe'}); m.jauge(-22,12,-15.4,1,2.).jauge(20,12,-15.4,2,2.); return m
TOUTES=(m0,m1,m2,m3,m4,m5,m6,m7,m8,m9,m10)
def livrer(m,rp):
    m.ecrit(rp); m._par={}
    for r in m.R: m._par.setdefault(r[0][:2],[]).append(r)
    X.COND.setdefault(m.n,set()); C.peindre(m,rp,'usine'); print(m.n,'cubes',sum(len(b['cubes']) for b in m.B.values()),'os',len(m.B),'planche',m.W,m.H)

# ---- porte du bunker, borne de téléportation
def porte():
    m=Mac('p',d=2.); m.n='porte41'; m.os('cadre','racine'); c='cadre'
    m.c(c,0,48,-9,56,6,18,G2,des={'north':'vis','south':'vis'}).c(c,0,54,-7,50,2.4,14,G3)
    for s in(-1,1):
        m.c(c,s*26.7,0,-9,4.6,53,18,G2,des={'north':'vis','south':'vis','east':'trappe','west':'trappe'})
        for z in(-9.5,9.1): m.c(c,s*26.7,3,z,3,44,.5,JA,des={'*':'danger'})
        m.cyl(c,s*26.7,44,-9.8,1.3,6,CU,'y',3).cyl(c,s*26.7,44,9.8,1.3,6,CU,'y',3)
    m.c(c,0,46.8,-9.3,46,1.4,18.6,JA,des={'north':'danger','south':'danger'}); m.c(c,-14,49.4,-9.5,14,3.4,.6,'noir',des={'north':'txt=BUNKER,.04,.2,1'}) if 0 else None
    for x in(-18.,18.): m.c(c,x,50,-10.2,5,3,1.4,G3).c(c,x,50,8.8,5,3,1.4,G3)
    for b,s in(('vantail_g',-1),('vantail_d',1)):
        m.os(b,'racine'); x=s*12.
        m.c(b,x,0,-4.4,24,48,8.8,G3)
        for z,f in((-5.2,'north'),(4.2,'south')):
            m.c(b,x,1.4,z,22,8,1,JA,sans='s' if f=='north' else 'n',des={f:'danger'}).c(b,x,11,z,22,14,1,G2,des={f:'trappe'}).c(b,x,33,z,22,13,1,G2,des={f:'trappe'}).c(b,x+s*4,26,z,13,6,1,OL,des={f:f"txt={'G-07' if s<0 else 'S-12'},.08,.2,1"})
        for y in(10,25.3,32): m.c(b,x,y,-5.6,24,.9,11.2,'acier')
        for y in(6,20,38): 
            for z in(-5.9,4.9): m.c(b,s*22.4,y,z,2.6,5,1,'acier',des={'*':'vis'})
        v='verrou_'+b[-1]; m.os(v,b)
        for y in(14,29,41): 
            m.cyl(v,-3 if s>0 else -3,y,0,1.7,6.4,'chrome','x',4,'chrome:rond')
            for z in(-6.6,5.6): m.c(v,s*8,y-1,z,14,2,1,'chrome')
    w=m.os('volant','vantail_d',(12,25.6,0)) and 'volant'; m.B['volant']['pivot']=[13,29,0]
    for z in(-8.4,7.2):
        for i in range(8): m.c('volant',13,29+5.2,z,4.5,1.2,1.2,RO,(0,0,i*45),(13,29,0))
        for a in(0,60,120): m.c('volant',13,24,z+.2,1,10,.8,'acier',(0,0,a),(13,29,0))
        m.cyl('volant',13,29,z-.4 if z<0 else z-.2,1.8,1.8,'acier','z',4,'acier:rond')
    m.cyl('vantail_d',13,29,-7.4,1.2,14.8,G3,'z',4)
    for n,col in(('lampe_r',RG),('lampe_v',VE)): m.os(n,'cadre'); m.c(n,0,49.4,-9.7,10,2.6,.8,'noir',des={'*':col}).c(n,0,49.4,8.9,10,2.6,.8,'noir',des={'*':col})
    for i,(x,z) in enumerate(((-18.,-11.6),(18.,-11.6),(-18.,11.6),(18.,11.6))): b=f'lampe_g{i}'; m.os(b,'cadre',(x,51.5,z)); m.c(b,x,50.2,z-1.2,2.4,2.6,2.4,'noir',des={'north':AM,'south':AM,'east':'','west':'','up':AM})
    return m
def borne():   # v48 : un vrai monte-personnes d'installation militaire (pylône, rails, treuil, contrepoids, boîtier d'appel)
    m=Mac('b',d=2.2); m.n='borne41'; m.os('fixe','racine'); f='fixe'
    m.c(f,0,0,-21,42,1.4,42,G3).c(f,0,1.4,-19.6,38,.7,38.2,G2,des={'up':'larme'}).c(f,0,.2,20.8,40,1.6,.6,'noir',des={'south':'danger','up':'danger'})
    for s in(-1,1): m.c(f,s*20.6,1.4,-18,1.2,.9,37,JA,des={'up':'danger'})
    for s in(-1,1):   # pylône : deux montants en I, un rail de guidage devant chacun
        m.c(f,s*19.4,1.4,-22.6,4.2,36.4,1.1,G1).c(f,s*19.4,1.4,-18.6,4.2,36.4,1.1,G1).c(f,s*19.4,1.4,-21.6,1.2,36.4,3.2,G2)
        m.c(f,s*14.6,1.4,-20.6,2.8,36.4,.7,'acier').c(f,s*14.6,1.4,-20.,.8,36.4,1.7,'chrome')
        for y in(7.,20.,33.): m.c(f,s*17,y,-20.9,4.4,1.8,1.4,G3,des={'south':'vis'})
        m.c(f,s*19.4,1.4,-17.6,5.6,2.6,1.2,'acier',des={'south':'vis'})
        m.cyl(f,s*21.7,2,16.6,.7,15,JA,'y',4).cyl(f,s*21.7,2,-1,.7,15,JA,'y',4)   # garde-corps
        for y in(9.4,16.4): m.cyl(f,s*21.7,y,-17.6,.65,35.2,JA,'z',4)
    for y in(11.,23.6): m.c(f,0,y,-22.2,35,1.6,1.6,G2)
    for y,a in((11.6,20.),(24.2,-20.)): m.c(f,0,y+5.,-21.9,33,1.1,.8,'acier',(0,0,a),(0,y+5.6,-21.5))
    m.c(f,0,37.8,-23,46,3.2,10,G2,des={'north':'vis','south':'vis'}).c(f,0,41.,-22,38,.8,8,G3)   # tête du pylône
    m.cyl(f,-14,44.3,-17.6,2.9,12,OL,'x',6,OL+':rond').c(f,-8,41.7,-20.4,1.2,1.4,5.6,G3).c(f,-1,41.6,-20.6,5,5.4,6,G3,des={'south':'trappe'}).cyl(f,-15.2,44.3,-17.6,3.1,1.4,G3,'x',6,G3+':rond')   # moteur et réducteur
    r='rotor'; m.os(r,'racine',(7,44.3,-17.6)); m.cyl(r,5.4,44.3,-17.6,3.5,.8,BL,'x',6,BL+':rond').cyl(r,6.2,44.3,-17.6,2.9,1.7,'noir','x',6).cyl(r,7.9,44.3,-17.6,3.5,.8,BL,'x',6,BL+':rond')   # poulie
    for a in(0,60,120): m.c(r,8.9,41.4,-18.1,.35,5.8,1.,RO,(a,0,0),(8.9,44.3,-17.6))
    m.cyl(f,1.6,44.3,-17.6,1.,4.,'acier','x',4)
    for x in(6.4,7.4): m.c(f,x,2,-21.3,.35,42,.35,'noir').c(f,x,2,-13.9,.35,42,.35,'noir')
    k='contrepoids'; m.os(k,'racine'); m.c(k,6.9,4,-22.,7.4,13,1.5,G3,des={'south':'danger'})
    for y in(5.4,8.4,11.4,14.4): m.c(k,6.9,y,-20.6,6.2,2.2,.5,G2)
    m.c(f,19.4,14.4,-17.5,5.2,11.4,1.6,G3).c(f,19.4,24.4,-16.1,4.2,.7,.5,'acier').cyl(f,19.4,26,-17.,.7,11.6,'noir','y',3)   # boîtier d'appel et sa gaine
    for n,col in(('lampe_v',VE),('lampe_x',RG)):
        m.os(n,'racine'); m.c(n,18.2,21,-15.95,1.7,1.7,.45,'noir',des={'*':col}).c(n,20.6,21,-15.95,1.7,1.7,.45,'noir',des={'*':col}).c(n,0,38.5,-13.2,9,1.8,.4,'noir',des={'*':col})
    m.os('lampe_a','racine')   # la cabine arrive : feux orange
    for x in(-20.4,20.4): m.c('lampe_a',x,41.,-15.8,2.4,2.6,2.4,'noir',des={'*':AM})
    m.c('lampe_a',19.4,17.2,-15.95,3.4,1.5,.45,'noir',des={'*':AM})
    return m
