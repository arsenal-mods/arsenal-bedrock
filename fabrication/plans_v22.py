"""Bases souterraines : on ne voit en surface que des trappes camouflées. x droite, z devant (entrée côté -z), y 0 = l'herbe.
Rôles : g sol naturel, t terre, X blindage, M mur, m mur 2, S socle, F/f dalles, P acier, Y jaune, K noir, L lumière, V verre, b tonneau, D porte, T établi, c table, h échelle (contre -z), A air"""
import json, collections
FL,PIT=-9,9    # y du plancher ; profondeur des puits
class Plan:
    def __init__(s,nom,R,mur='M'): s.n=nom; s.R=R; s.c=R//3; s.q={}; s.mach=[]; s.portes=[]; s.coffres=[]; s.mines=[]; s.trappes=[]; s.filets=[]; s.bornes=[]; s.mats=[]; s.leurres=[]; s.w=mur
    def dans(s,x,z): return max(abs(x),abs(z))<=s.R and abs(x)+abs(z)<=2*s.R-s.c
    def set(s,x,y,z,r): s.q[(x,y,z)]=r
    def coque(s,x0,z0,x1,z1,h,sol='F',mur=None):   # volume creusé : plancher, murs, plafond ; n'écrase jamais un vide déjà creusé
        w=mur or s.w
        for x in range(x0-1,x1+2):
            for z in range(z0-1,z1+2):
                bd=x in(x0-1,x1+1) or z in(z0-1,z1+1)
                for y in range(FL,FL+h+2):
                    k=(x,y,z); r=None
                    if y==FL: r='S' if bd else ('f' if (x+z)%7==0 else sol)
                    elif y==FL+h+1: r=w if y<-1 else None
                    elif bd: r='S' if y==FL+1 else 'm' if (x+z)%6==0 else w
                    else: r='A'
                    if r is None: continue
                    if s.q.get(k)=='A' or (s.q.get(k) in('F','f','P','Y','K') and y==FL and bd): continue
                    s.q[k]=r
    def couloir(s,x0,z0,x1,z1):
        s.coque(x0,z0,x1,z1,3)
        for x in range(x0,x1+1):
            for z in range(z0,z1+1):
                if (x0==-1 and x==0) or (z0==-1 and z==0 and x0!=-1): s.set(x,FL,z,'P')
                if x==(x0+x1)//2 and z%5==0 and x0==-1 or z==(z0+z1)//2 and x%5==0 and x0!=-1: s.set(x,FL+4,z,'L')
    def puits(s,mach,x,z,cote,r=1):   # puits vertical jusqu'à la surface, ouvert sur le couloir du côté indiqué
        s.coque(x-r,z-r,x+r,z+r,-FL-2,'P')
        for a in range(-r-1,r+2):
            for b in range(-r-1,r+2):
                bd=max(abs(a),abs(b))==r+1
                s.set(x+a,-1,z+b,'X' if bd else 'A')
                if not bd: s.set(x+a,0,z+b,'.')
                if max(abs(a),abs(b))==r and (a or b) and mach: s.set(x+a,FL,z+b,'Y' if (a+b)%2 else 'K')
        for y in(-3,-6): 
            for a,b in((r+1,r+1),(-r-1,-r-1)): s.set(x+a-(1 if a>0 else -1),y,z+b,'L')
        if cote:
            dx,dz=cote
            for y in range(FL+1,FL+4):
                for k in(-1,0,1) if y<FL+3 else(0,): s.set(x+dx*(r+1)+(k if dz else 0),y,z+dz*(r+1)+(k if dx else 0),'A')
            s.set(x+dx*(r+1),FL,z+dz*(r+1),'Y')
        i=-1
        if mach: i=len(s.mach); s.mach.append((mach,x,FL+1,z,PIT if mach!='silo' else 0))
        s.trappes.append((x,z,r,i))
    def bras(s,axe,sens,l,pos):   # couloir et puits de part et d'autre ; pos : [(rang, machine gauche, machine droite)]
        if axe=='x': s.couloir(min(6*sens,l*sens),-1,max(6*sens,l*sens),1)
        else: s.couloir(-1,min(6*sens,l*sens),1,max(6*sens,l*sens))
        for d,a,b in pos:
            for m,q in((a,-4),(b,4)):
                if not m: continue
                if axe=='x': s.puits(m,d*sens,q,(0,1 if q<0 else -1))
                else: s.puits(m,q,d*sens,(1 if q<0 else -1,0))
        # porte de sécurité entre la salle et le bras
        if axe=='x': s.portes.append([7*sens,7*sens,FL+1,FL+3,-1,1])
        else: s.portes.append([-1,1,FL+1,FL+3,7*sens,7*sens])
        x0,x1,y0,y1,z0,z1=s.portes[-1]
        for x in range(x0,x1+1):
            for y in range(y0,y1+1):
                for z in range(z0,z1+1): s.set(x,y,z,'D')
    def fini(s,entree):
        # salle de commandement
        x=0; s.coque(-5,-5,5,5,6)
        for a in range(-5,6):
            for b in range(-5,6):
                d=max(abs(a),abs(b)); s.set(a,FL,b,'P' if d in(3,) or a==0 or b==0 else 'f' if d<3 else 'F')
                if d==5 and (a in(-4,4) or b in(-4,4)) and abs(a)!=abs(b): s.set(a,FL+7,b,'L')
        for a in(-5,5):
            for b in(-5,5):
                for y in range(FL+1,FL+7): s.set(a,y,b,'m')
                s.set(a,FL+4,b,'L')
        s.mach.insert(0,('centre',0,FL+1,0,0)); s.trappes=[(x,z,r,i+1 if i>=0 else i) for x,z,r,i in s.trappes]
        for a in(-3,-2,2,3): s.set(a,FL+1,3,'b'); s.coffres.append([a,FL+1,3])
        s.set(-5,FL+1,-3,'T'); s.set(-5,FL+1,-2,'c'); s.set(5,FL+1,-3,'b'); s.set(5,FL+1,-2,'b')
        # entrée : puits à échelle sous une trappe
        x,z=entree; s.puits(None,x,z,(0,1))
        for y in range(FL+1,0): s.set(x,y,z-1,'h')
        s.entree=[x,z]; s.filets=[[x,z]]+[[X,Z] for X,Z,_,i in s.trappes if i>=0 and s.mach[i][0]=='silo']
        s.bornes=[[x+a,z+b] for a,b in((-3,-3),(0,-3),(3,-3),(-3,0),(3,0),(-3,3),(0,3),(3,3))]
        # surface : terre puis sol naturel, sauf au-dessus des puits
        for x in range(-s.R,s.R+1):
            for z in range(-s.R,s.R+1):
                if not s.dans(x,z): continue
                if s.q.get((x,0,z))!='.': s.q[(x,0,z)]='g'
                if s.q.get((x,-1,z)) not in('A','X','h'): s.q[(x,-1,z)]='t'
                for y in(-2,):
                    if (x,y,z) not in s.q: s.q[(x,y,z)]='t'
        s.q={k:v for k,v in s.q.items() if v!='.'}
        return s
def defense():
    p=Plan('Base de défense',15); p.bras('x',1,9,[(9,'dca','dca')]); p.bras('x',-1,9,[(9,'dca','dca')]); p.bras('z',1,9,[(9,'ciws','ciws')]); p.bras('z',-1,6,[])
    p.puits('radar',10,10,None,2); p.mats=[[-11,11],[12,-9]]; p.leurres=[[-11,-11,0],[-13,0,1]]; return p.fini((0,-10))
def attaque():
    p=Plan("Base d'attaque",19); p.bras('x',1,15,[(9,'silo','silo'),(15,'ciws','lrm')]); p.bras('x',-1,15,[(9,'silo','silo'),(15,'ciws','lrm')]); p.bras('z',1,9,[(9,'silo','silo')]); p.bras('z',-1,6,[])
    p.puits('radar',10,11,None,2); p.mats=[[-11,11],[12,-10]]; p.leurres=[[-11,-12,0],[0,16,0]]; return p.fini((0,-10))
def mixte():
    p=Plan('Base complète',24); p.bras('x',1,21,[(9,'silo','silo'),(15,'dca','dca'),(21,'ciws','ciws')]); p.bras('x',-1,21,[(9,'silo','silo'),(15,'dca','dca'),(21,'ciws','ciws')]); p.bras('z',1,15,[(9,'silo','silo'),(15,'lrm','lrm')]); p.bras('z',-1,6,[])
    p.puits('radar',11,12,None,2); p.mats=[[-13,13],[14,-12],[-14,-12]]; p.leurres=[[-10,-17,0],[10,-17,1],[0,22,0]]; return p.fini((0,-10))
def ultime():
    p=Plan('Forteresse ultime',26,'X'); p.bras('x',1,21,[(9,'silo','silo'),(15,'dca','dca'),(21,'dca','dca')]); p.bras('x',-1,21,[(9,'silo','silo'),(15,'dca','dca'),(21,'dca','dca')]); p.bras('z',1,21,[(9,'silo','silo'),(15,'lrm','lrm'),(21,'ciws','ciws')]); p.bras('z',-1,17,[(9,'ciws','ciws'),(15,'ciws','ciws')])
    p.puits('radar',12,12,None,2); p.puits('radar',-12,12,None,2); p.mats=[[-14,-13],[14,-13],[-20,10],[20,10]]; p.leurres=[[-11,-18,0],[11,-18,1],[0,25,0],[-24,0,1]]; p.fini((0,-20))
    for a in range(-20,21,5):
        for z in(-29,29): p.mines.append([a,1,z])
        for x in(-29,29): p.mines.append([x,1,a])
    p.mines=[m for m in p.mines if not(m[2]<0 and abs(m[0])<4)]
    return p
PLANS={'defense':defense(),'attaque':attaque(),'mixte':mixte(),'ultime':ultime()}
def verifie(p):
    err=[]; occ=collections.defaultdict(list)
    for i,(x,z,r,m) in enumerate(p.trappes):
        for a in range(-r,r+1):
            for b in range(-r,r+1):
                occ[(x+a,z+b)].append(i)
                if not p.dans(x+a,z+b): err.append(('hors',i))
                for y in range(FL+1,0):
                    v=p.q.get((x+a,y,z+b)); 
                    if v not in('A','h') : err.append(('puits bouché',i,(x+a,y,z+b),v))
    err+=[('trappes superposées',k) for k,v in occ.items() if len(v)>1]
    for m,x,y,z,_ in p.mach:
        if p.q.get((x,y-1,z)) in(None,'A'): err.append(('vide sous',m,x,y,z))
    # tout doit être accessible à pied depuis l'échelle
    X,Z=p.entree; todo=[(X,FL+1,Z)]; vu=set(todo); libre=lambda k:p.q.get(k) in('A','h','D')
    while todo:
        x,y,z=todo.pop()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            k=(x+a,y,z+b)
            if k not in vu and libre(k) and libre((k[0],y+1,k[2])): vu.add(k); todo.append(k)
    for m,x,y,z,_ in p.mach:
        if m!='radar' and not any((x+a,y,z+b) in vu for a in(-1,0,1) for b in(-1,0,1)): err.append(('inaccessible',m,x,z))
    for k,v in p.q.items():   # aucune fuite : un vide ne touche jamais un bloc hors plan
        if v=='A' and k[1]<-1:
            for a,b,c in((1,0,0),(-1,0,0),(0,0,1),(0,0,-1),(0,-1,0),(0,1,0)):
                if (k[0]+a,k[1]+b,k[2]+c) not in p.q: err.append(('fuite',k)); break
    for n,l in(('mat',p.mats),('leurre',p.leurres),('borne',p.bornes)):
        for e in l:
            if (e[0],e[1]) in occ or p.q.get((e[0],0,e[1]))!='g': err.append((n,e))
    return err
def donnees():
    out={}
    for k,p in PLANS.items():
        for _,x,y,z,_ in p.mach: p.q.pop((x,y,z),None)
        ys=sorted({y for _,y,_ in p.q}); couches={y:[''.join(p.q.get((x,y,z),'.') for x in range(-p.R,p.R+1)) for z in range(-p.R,p.R+1)] for y in ys}
        out[k]={'n':p.n,'R':p.R,'c':p.c,'haut':12,'bas':min(ys),'y':{str(y):c for y,c in couches.items()},**{a:[list(m) for m in getattr(p,a)] for a in('mach','portes','coffres','mines','trappes','filets','bornes','mats','leurres')},'entree':p.entree}
    return out
if __name__=='__main__':
    for k,p in PLANS.items(): e=verifie(p); print(k,len(p.q),'blocs',dict(collections.Counter(m[0] for m in p.mach)),len(e),e[:6])
    print(len(json.dumps(donnees()))//1024,'Ko')
