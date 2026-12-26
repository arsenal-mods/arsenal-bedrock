"""Bases préfabriquées : plans par couches. x droite, z devant (l'entrée est côté -z, face au joueur), y 0 = sol."""
import json, numpy as np
# rôles : M mur, m mur secondaire, S soubassement, F dalle, f dalle 2, P acier clair, Y jaune, K noir, L lumière, V verre, B barreaux, X blindage,
#         _ demi-dalle basse, - demi-dalle haute, ^v<> escalier (monte vers +z,-z,-x,+x), H échelle (contre +z), h échelle (contre -z), b tonneau, D porte, T établi, W blanc, R rouge
class Plan:
    def __init__(s,nom,R,chanfrein): s.n=nom; s.R=R; s.c=chanfrein; s.q={}; s.mach=[]; s.portes=[]; s.coffres=[]; s.mines=[]; s.abri=[]
    def dans(s,x,z,R=None,c=None): R=s.R if R is None else R; c=s.c if c is None else c; return max(abs(x),abs(z))<=R and abs(x)+abs(z)<=2*R-c
    def set(s,x,y,z,r):
        if r is None: s.q.pop((x,y,z),None)
        else: s.q[(x,y,z)]=r
        return s
    def box(s,x0,y0,z0,x1,y1,z1,r):
        for x in range(min(x0,x1),max(x0,x1)+1):
            for y in range(y0,y1+1):
                for z in range(min(z0,z1),max(z0,z1)+1): s.set(x,y,z,r)
        return s
    def bord(s,R,c): return [(x,z) for x in range(-R,R+1) for z in range(-R,R+1) if s.dans(x,z,R,c) and not all(s.dans(x+a,z+b,R,c) for a,b in((1,0),(-1,0),(0,1),(0,-1)))]
    def dalle(s,R=None,c=None):
        R=s.R if R is None else R; c=s.c if c is None else c; e=set(s.bord(R,c))
        for x in range(-R,R+1):
            for z in range(-R,R+1):
                if s.dans(x,z,R,c): s.set(x,0,z,'S' if (x,z) in e else 'f' if x%6==0 or z%6==0 else 'F')
    def allee(s,x0,z0,x1,z1):   # chemin balisé
        for x in range(min(x0,x1),max(x0,x1)+1):
            for z in range(min(z0,z1),max(z0,z1)+1): s.set(x,0,z,'P')
    def mur(s,R,c,h,ep=1,creneau=True,coeur=None,lum=7):
        for k in range(ep):
            e=s.bord(R-k,c-(k if c>1 else 0))
            for i,(x,z) in enumerate(e):
                a=(x if abs(z)==R-k else z if abs(x)==R-k else x-z)
                for y in range(1,h+1):
                    r='S' if y==1 else 'M'
                    if k==0 and a%5==0: r='m' if y>1 else 'S'
                    if k==0 and y==h-1 and a%lum==0: r='L'
                    if coeur and k==1 and y<h: r=coeur
                    s.set(x,y,z,r)
                if k==0 and creneau: s.set(x,h+1,z,'M' if a%4<2 else '_')
                if k==ep-1 and ep>1: s.set(x,h,z,'P')
    def tour(s,x,z,h,mach=None,ech=None,r=2):
        """tour carrée ajourée au sommet, rambarde basse, échelle côté cour"""
        for a in range(-r,r+1):
            for b in range(-r,r+1):
                bd=max(abs(a),abs(b))==r; co=abs(a)==r and abs(b)==r
                for y in range(1,h+1): s.set(x+a,y,z+b,('S' if y==1 or co else 'M' if (a+b)%2==0 or y<h else 'm') if bd else 'S')
                s.set(x+a,h,z+b,'Y' if bd and (a+b)%2 else 'K' if bd else 'P')
                if co: s.set(x+a,h+1 if r>1 else h,z+b,'L')
        for a in range(-r,r+1):
            for b in(-r,r): 
                if abs(a)<r: s.set(x+a,h-1,z+b,'m'); s.set(x+b,h-1,z+a,'m')
        if ech:   # (dx,dz) face de la tour où grimper
            dx,dz=ech
            for y in range(1,h+1): s.set(x+dx*(r+1),y,z+dz*(r+1),{(0,-1):'H',(0,1):'h',(-1,0):'I',(1,0):'i'}[ech])
        if mach: s.mach.append((mach,x,h+1,z))
    def socle(s,x,z,mach,h=0,r=2):   # aire de tir au sol : bande de danger, dalle d'acier
        for a in range(-r,r+1):
            for b in range(-r,r+1):
                bd=max(abs(a),abs(b))==r
                for y in range(1,h+1): s.set(x+a,y,z+b,'S')
                s.set(x+a,h,z+b,('Y' if (a+b)%2 else 'K') if bd else 'P')
        s.mach.append((mach,x,h+1,z))
    def porte(s,z,h,R=None,l=2,nom='Porte',ep=1):   # ouverture de 2l+1 blocs, encadrée
        for k in range(ep):
            for y in range(1,h+2):
                for x in range(-l-1,l+2): s.set(x,y,z+k,'K' if abs(x)==l+1 and y%2 else 'Y' if abs(x)==l+1 else 'D' if y<=h-1 else ('m' if y==h else ('L' if x==0 else 'M')))
        for x in range(-l,l+1): s.set(x,0,z,'Y' if x%2 else 'K')
        s.portes.append([-l,l,1,h-1,z,z+ep-1])
    def soute(s,l):
        for x,y,z in l: s.set(x,y,z,'b'); s.coffres.append([x,y,z])
    def lampadaire(s,x,z,h=3):
        for y in range(1,h+1): s.set(x,y,z,'B')
        s.set(x,h+1,z,'L')
def centre(p,x,z,h=1):   # esplanade surélevée du centre de commande
    for a in range(-4,5):
        for b in range(-4,5):
            if abs(a)+abs(b)<=6:
                e=abs(a)+abs(b)==6 or max(abs(a),abs(b))==4
                p.set(x+a,h,z+b,('_' if e else 'P' if (abs(a)==3 or abs(b)==3) else 'f'))
    p.mach.append(('centre',x,h+1,z)); p.soute([(x-2,h+1,z+3),(x-1,h+1,z+3),(x+1,h+1,z+3),(x+2,h+1,z+3)])
def defense():
    p=Plan('Base de défense',12,7); p.dalle(); p.mur(12,7,3); p.allee(-1,-12,1,-4); p.porte(-12,4)
    for x,z,e in((-8,-6,(1,0)),(8,-6,(-1,0)),(-7,7,(1,0)),(7,7,(-1,0))): p.tour(x,z,4,'dca',e)
    p.tour(0,9,6,'radar',(0,-1)); centre(p,0,1)
    p.socle(-4,-9,'ciws',1,1); p.socle(4,-9,'ciws',1,1); p.lampadaire(-6,1); p.lampadaire(6,1); return p
def attaque():
    p=Plan("Base d'attaque",14,8); p.dalle(); p.mur(14,8,3); p.allee(-1,-14,1,-4); p.porte(-14,4)
    for z in(-6,0,6):
        for x in(-9,9): p.socle(x,z,'lanceur')
    p.tour(-6,11,3,'lrm',(0,-1)); p.tour(6,11,3,'lrm',(0,-1)); p.tour(0,11,6,'radar',(0,-1)); centre(p,0,1)
    p.socle(-4,-10,'ciws',1,1); p.socle(4,-10,'ciws',1,1)
    for x in(-5,5): p.lampadaire(x,4); p.lampadaire(x,-4)
    return p
def mixte():
    p=Plan('Base complète',18,10); p.dalle(); p.mur(18,10,4,2); p.allee(-1,-18,1,-4); p.porte(-18,4,ep=2)
    for x,z,e in((-13,-11,(1,0)),(13,-11,(-1,0)),(-12,12,(1,0)),(12,12,(-1,0))): p.tour(x,z,5,'dca',e)
    p.tour(0,15,7,'radar',(0,-1)); centre(p,0,1)
    for x in(-12,12):
        for z in(-4,4): p.socle(x,z,'lanceur')
    p.socle(-6,11,'lanceur'); p.socle(6,11,'lanceur'); p.tour(-7,-13,2,'ciws',(0,1),1); p.tour(7,-13,2,'ciws',(0,1),1); p.tour(-16,1,4,'ciws',(1,0),1); p.tour(16,1,4,'ciws',(-1,0),1); p.socle(-7,-6,'lrm'); p.socle(7,-6,'lrm')
    for x in(-6,6): p.lampadaire(x,4)
    return p
def ultime():
    p=Plan('Forteresse ultime',23,13); p.dalle(); p.mur(23,13,5,3,coeur='X'); p.allee(-1,-23,1,-4); p.porte(-23,5,ep=3)
    # enceinte extérieure : 4 DCA aux angles, 4 Gatling au milieu des murs
    for x,z,e in((-17,-15,(1,0)),(17,-15,(-1,0)),(-16,16,(1,0)),(16,16,(-1,0))): p.tour(x,z,6,'dca',e)
    for x,z,e in((-21,0,(1,0)),(21,0,(-1,0)),(-8,-20,(0,1)),(8,-20,(0,1))): p.tour(x,z,6,'ciws',e,1)
    for x in(-16,16):
        for z in(-6,6): p.socle(x,z,'lanceur')
    p.socle(-7,-15,'lrm'); p.socle(7,-15,'lrm'); p.socle(-9,18,'lanceur'); p.socle(9,18,'lanceur')
    # donjon : second mur blindé, sas aligné, quatre DCA de plus, deux radars
    p.mur(11,5,7,2,coeur='X',lum=5); p.porte(-11,5,ep=2,nom='Sas')
    for x,z,e in((-8,-8,(0,1)),(8,-8,(0,1)),(-8,9,(1,0)),(8,9,(-1,0))): p.tour(x,z,9,'dca',e,2)
    centre(p,0,0); p.tour(0,9,10,'radar',(0,-1),2); p.tour(0,19,7,'radar',(0,-1),2)
    p.tour(-7,1,3,'ciws',(1,0),1); p.tour(7,1,3,'ciws',(-1,0),1)
    for x in(-4,4): p.lampadaire(x,-6)
    for x in(-12,12): p.lampadaire(x,0,4); 
    # abri souterrain, sous le donjon : murs blindés, trappe et échelle derrière le centre
    for x in range(-5,6):
        for z in range(-5,6):
            for y in range(-6,0):
                bd=abs(x)==5 or abs(z)==5 or y in(-6,-1); p.set(x,y,z,'X' if bd else 'A')
            if abs(x)<5 and abs(z)<5: p.set(x,-6,z,'P' if (x+z)%2 else 'f')
    for x,z in((-4,-4),(4,-4),(-4,4),(4,4)): p.set(x,-2,z,'L')
    for x in(-4,-3,-2): p.soute([(x,-5,4)])
    p.set(4,-5,0,'T'); p.set(3,-5,4,'t')
    for y in range(-5,1): p.set(0,y,-5+1,'h'); 
    p.set(0,0,-4,'h')
    # ceinture de mines, hors du chemin d'accès
    for a in range(-20,21,5):
        for z in(-26,26): p.mines.append([a,1,z])
        for x in(-26,26): p.mines.append([x,1,a])
    p.mines=[m for m in p.mines if not(m[2]<0 and abs(m[0])<4 and m[2]==-26)]
    return p
PLANS={'defense':defense(),'attaque':attaque(),'mixte':mixte(),'ultime':ultime()}
def verifie(p):
    err=[]
    for i,(a,x,y,z) in enumerate(p.mach):
        for b,X,Y,Z in p.mach[i+1:]:
            if abs(y-Y)<3 and max(abs(x-X),abs(z-Z))<3: err.append((a,b,x,z,X,Z))
        if p.q.get((x,y-1,z)) in(None,'A','_'): err.append(('vide sous',a,x,y,z))
        for dy in range(0,3):
            for dx in(-1,0,1):
                for dz in(-1,0,1):
                    r=p.q.get((x+dx,y+dy,z+dz))
                    if r not in(None,'A','b') : err.append(('gêne',a,(x,y,z),(dx,dy,dz),r))
    return err
def donnees():
    out={}
    for k,p in PLANS.items():
        for _,x,y,z in p.mach: p.q.pop((x,y,z),None)
        ys=sorted({y for _,y,_ in p.q}); couches={}
        for y in ys: couches[y]=[''.join(p.q.get((x,y,z),'.') for x in range(-p.R,p.R+1)) for z in range(-p.R,p.R+1)]
        out[k]={'n':p.n,'R':p.R,'c':p.c,'haut':max(ys)+7,'bas':min(ys),'y':{str(y):c for y,c in couches.items()},'mach':[list(m) for m in p.mach],'portes':p.portes,'coffres':p.coffres,'mines':p.mines}
    return out
if __name__=='__main__':
    for k,p in PLANS.items():
        import collections; print(k,len(p.q),'blocs',collections.Counter(m[0] for m in p.mach),verifie(p)[:8])
    print(len(json.dumps(donnees()))//1024,'Ko')
