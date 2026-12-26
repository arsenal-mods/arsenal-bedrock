"""Bases souterraines v23, deux niveaux. x droite, z devant (entrée côté -z), y 0 = l'herbe.
Niveau -1 (dalle y -9) : atrium, bras, puits des machines. Niveau -2 (dalle y -19) : salle de contrôle, réacteur, armurerie, dortoir.
Roles : voir LEG (blocs du mod, avec leur orientation) ; g sol naturel, t terre, X blindage, Y jaune, K noir, b tonneau, D porte, T établi, h échelle, A air"""
import json, collections
FL,PIT,F2=-9,9,-19
# char : [bloc, sens local (x,z) vers lequel la face avant regarde, états]
LEG={'n':['panneau'],'N':['lisere'],'j':['soubassement'],'d':['dalle'],'e':['dalle_lum'],'q':['plafond'],'l':['plafond_lum'],'D':['porte'],'v':['vitre'],'G':['grille'],'C':['caisse'],
 '1':['baie',[0,-1]],'2':['baie',[0,1]],'3':['baie',[1,0]],'4':['baie',[-1,0]],'5':['casier',[0,-1]],'6':['casier',[0,1]],'7':['casier',[1,0]],'8':['casier',[-1,0]],
 'o':['meuble',[0,-1]],'(':['garde',[0,-1]],')':['garde',[0,1]],'[':['garde',[1,0]],']':['garde',[-1,0]],'r':['ratelier',[1,0]],'s':['ratelier',[-1,0]],'z':['conduite',[0,-1]],'x':['conduite',[1,0]],'R':['reacteur',[0,1]],
 **{chr(0xC0+i):['pupitre',[0,-1],{'arsenal:poste':i}] for i in range(8)},'^':['!escalier',[0,-1]]}
class Plan:
    def __init__(s,nom,R): s.n=nom; s.R=R; s.c=R//3; s.q={}; s.mach=[]; s.portes=[]; s.coffres=[]; s.mines=[]; s.trappes=[]; s.filets=[]; s.bornes=[]; s.mats=[]; s.leurres=[]; s.cams=[]
    def dans(s,x,z): return max(abs(x),abs(z))<=s.R and abs(x)+abs(z)<=2*s.R-s.c
    def set(s,x,y,z,r): s.q[(x,y,z)]=r
    def coque(s,x0,z0,x1,z1,h,fl=FL,lis=4,force=False):   # volume creusé : dalle, murs habillés, plafond ; n'écrase jamais un vide déjà creusé
        for x in range(x0-1,x1+2):
            for z in range(z0-1,z1+2):
                bd=x in(x0-1,x1+1) or z in(z0-1,z1+1)
                for y in range(fl,fl+h+2):
                    k=(x,y,z)
                    if y==fl: r='d'
                    elif y==fl+h+1: r='q'
                    elif bd: r='j' if y==fl+1 else 'N' if y==fl+lis else 'n'
                    else: r='A'
                    if y>-2 and not bd and y!=fl: continue
                    if not force and (s.q.get(k)=='A' or (y==fl and bd and k in s.q)): continue
                    s.q[k]=r
    def couloir(s,x0,z0,x1,z1):
        s.coque(x0,z0,x1,z1,3,FL,3)
        for x in range(x0,x1+1):
            for z in range(z0,z1+1):
                long_=z if x0==-1 else x; cote=x if x0==-1 else z
                if cote==0 and long_%3==0: s.set(x,FL,z,'e')
                if cote==0 and long_%3==1: s.set(x,FL+4,z,'l')
                if cote==1 and s.q.get((x,FL+3,z))=='A': s.set(x,FL+3,z,'z' if x0==-1 else 'x')
    def puits(s,mach,x,z,cote,r=1):   # puits vertical jusqu'à la surface, ouvert sur le couloir du côté indiqué
        s.coque(x-r,z-r,x+r,z+r,-FL-2,FL,4)
        for a in range(-r-1,r+2):
            for b in range(-r-1,r+2):
                bd=max(abs(a),abs(b))==r+1
                s.set(x+a,-1,z+b,'X' if bd else 'A')
                if not bd: s.set(x+a,0,z+b,'.')
                if max(abs(a),abs(b))==r and (a or b) and mach: s.set(x+a,FL,z+b,'Y' if (a+b)%2 else 'K')
        for a,b in((r+1,r+1),(-r-1,-r-1)): s.set(x+a-(1 if a>0 else -1),-3,z+b,'l')
        if cote:
            dx,dz=cote
            for y in range(FL+1,FL+4):
                for k in(-1,0,1) if y<FL+3 else(0,): s.set(x+dx*(r+1)+(k if dz else 0),y,z+dz*(r+1)+(k if dx else 0),'A')
            s.set(x+dx*(r+1),FL,z+dz*(r+1),'Y')
        i=-1
        if mach: i=len(s.mach); s.mach.append((mach,x,FL+1,z,PIT if mach!='silo' else 0))
        s.trappes.append((x,z,r,i))
    def bras(s,axe,sens,l,pos):
        if axe=='x': s.couloir(min(6*sens,l*sens),-1,max(6*sens,l*sens),1)
        else: s.couloir(-1,min(6*sens,l*sens),1,max(6*sens,l*sens))
        for d,a,b in pos:
            for m,q in((a,-4),(b,4)):
                if not m: continue
                if axe=='x': s.puits(m,d*sens,q,(0,1 if q<0 else -1))
                else: s.puits(m,q,d*sens,(1 if q<0 else -1,0))
        if axe=='x': s.portes.append([7*sens,7*sens,FL+1,FL+3,-1,1])
        else: s.portes.append([-1,1,FL+1,FL+3,7*sens,7*sens])
        s.porte()
    def porte(s):
        x0,x1,y0,y1,z0,z1=s.portes[-1]
        for x in range(x0,x1+1):
            for y in range(y0,y1+1):
                for z in range(z0,z1+1): s.set(x,y,z,'D')
    def niveau2(s):
        B=F2+1   # premier bloc d'air
        # 1. grande salle : largeur 23, hauteur 8 ; nef sous l'atrium ; réacteur derrière sa porte
        s.coque(-11,4,11,13,8,F2,5); s.coque(-5,-6,5,4,8,F2,5); s.coque(-5,-14,5,-8,8,F2,5)
        for x in range(-5,6):   # la nef débouche dans la grande salle
            for y in range(B,B+8): s.set(x,y,4,'A')
        s.coque(-11,-6,-7,2,4,F2,3); s.coque(7,-6,11,2,4,F2,3)
        for sx in(-1,1):   # ouvertures de l'armurerie et du dortoir sur la grande salle
            for x in(8,9,10):
                for y in range(B,B+3): s.set(sx*x,y,3,'A')
                s.set(sx*x,F2,3,'e')
        # 2. escaliers : deux volées de neuf marches depuis l'atrium, massif plein dessous
        for sx in(-1,1):
            for x in(4*sx,5*sx):
                for k in range(9):
                    z,y=-5+k,-10-k; s.set(x,y,z,'^')
                    for v in range(B,y): s.set(x,v,z,'j' if v==B else 'N' if v==B+4 and k<4 else 'n')
                    for v in range(y+1,y+4):
                        if v<=FL and (z<=-2 or v<-10): s.set(x,v,z,'A')
                    if z<=-2: s.set(x,FL,z,'A')
            for z in(-4,-3,-2): s.set(3*sx,FL+1,z,'[' if sx<0 else ']') if 0 else None
            for z in(-4,-3,-2): s.set(3*sx,FL+1,z,']' if sx<0 else '[')   # garde-corps le long du vide
            for x in(4*sx,5*sx): s.set(x,FL+1,-1,'(')
        # 3. verrière au milieu de l'atrium, au-dessus de la table tactique
        for x in range(-2,3):
            for z in range(-2,3): s.set(x,FL,z,'v'); s.set(x,-10,z,'v')
        # 4. sols, plafonds et lumières
        for x in range(-11,12):
            for z in range(4,14):
                if x in(-3,3) and z>4 or (z==12 and abs(x)<=11 and x%2): s.set(x,F2,z,'e' if z%2==0 or z==12 else 'd')
                s.set(x,-10,z,'l' if (abs(x) in(6,10) and z in(5,8,11)) or (abs(x)==2 and z in(5,8)) else 'q')
        for z in range(-6,4):
            for x in(-3,3): s.set(x,F2,z,'e' if z%2==0 else 'd')
        for x,z in((-3,-5),(-1,-5),(1,-5),(3,-5),(-3,-1),(3,-1),(-3,3),(0,3),(3,3)): s.set(x,-10,z,'l')
        for x in(-9,9):
            for z in(-5,-3,-1,1): s.set(x,F2+5,z,'l')
        for x in range(-5,6):
            for z in range(-14,-7):
                d=max(abs(x),abs(z+11)); s.set(x,F2,z,'e' if d==3 else 'Y' if d==2 and (x+z)%2 else 'K' if d==2 else 'd')
        for x,z in((-4,-9),(4,-9),(-4,-13),(4,-13),(0,-9),(0,-13)): s.set(x,-10,z,'l')
        # 5. cloison du réacteur : porte coulissante et baies vitrées
        for x in range(-5,6):
            for y in range(B,B+8):
                r='j' if y==B else 'N' if y==B+4 and abs(x)>4 else 'n'
                if abs(x)<=4 and B+4<=y<=B+6: r='v'
                if abs(x) in(3,4) and B+1<=y<=B+2: r='v'
                s.set(x,y,-7,r)
        s.portes.append([-1,1,B,B+2,-7,-7]); s.porte()
        s.set(0,B,-11,'R')
        for x,z,c in((-5,-14,'1'),(-4,-14,'2'),(-3,-14,'2'),(3,-14,'2'),(4,-14,'2'),(5,-14,'2')):
            for y in(B,B+1,B+2): s.set(x,y,z,'2')
        # 6. gaine de ventilation : l'autre entrée, étroite, fermée par des grilles faciles à casser
        for y in range(B,0):
            for a in(-1,0,1):
                for b in(-1,0,1):
                    k=(7+a,y,-12+b)
                    if a or b: 
                        if s.q.get(k)!='A': s.q[k]='X' if y>-3 else 'n'
                    else: s.q[k]='h'
        for a in(-1,0,1):
            for b in(-1,0,1): s.q[(7+a,F2,-12+b)]='d'
        s.set(6,B,-12,'G'); s.set(6,B+1,-12,'G'); s.set(7,0,-12,'G'); s.gaine=[7,-12]
        # 7. mobilier : rangée de pupitres face au mur d'écrans, poste de commandement derrière
        rang={-9:1,-7:2,-5:3,5:4,7:5,9:6}
        for x in(*range(-10,-3),*range(4,11)): s.set(x,B,10,chr(0xC0+rang[x]) if x in rang else 'o')
        for x,c in((-2,'o'),(-1,chr(0xC0)),(0,'o'),(1,chr(0xC7)),(2,'o')): s.set(x,B,7,c)
        for x in(-11,11):
            for z in(5,6,7):
                for y in(B,B+1,B+2): s.set(x,y,z,'3' if x<0 else '4')
        for sx in(-1,1):
            for z in(-3,-2): s.set(3*sx,B,z,'b'); s.coffres.append([3*sx,B,z])
        for z in(-5,-4,-3,-2,-1,0): s.set(-11,B+1,z,'r'); s.set(-11,B+2,z,'r'); s.set(-11,B,z,'C' if z%2 else 'o') if 0 else None
        for x in(-10,-9): s.set(x,B,-6,'b'); s.coffres.append([x,B,-6])
        s.set(-8,B,-6,'T'); s.set(-7,B,-6,'C'); s.set(-7,B+1,-6,'C'); s.set(-7,B,-5,'C')
        for z in(-5,-4,-3,-2,-1,0):
            for y in(B,B+1): s.set(11,y,z,'8')
        for x in(8,9,10): s.set(x,B,-6,'b' if x==9 else '6')
        s.coffres.append([9,B,-6]); s.spawn=[9,B,-2]
        s.mach.insert(0,('table_holo',0,B,0,0)); s.trappes=[(x,z,r,i+1 if i>=0 else i) for x,z,r,i in s.trappes]
    def fini(s,entree):
        # atrium du niveau -1
        s.coque(-5,-5,5,5,6,FL,4)
        for a in range(-5,6):
            for b in range(-5,6):
                d=max(abs(a),abs(b)); s.set(a,FL,b,'e' if d==4 and (a+b)%2==0 and abs(a)<4 else 'd')
                if (abs(a) in(2,4) and abs(b) in(2,4)) or (d==5 and (a==0 or b==0)): s.set(a,FL+7,b,'l')
        for a in(-5,5): s.set(a,FL+1,5,'2') if 0 else None
        s.niveau2()
        # entrée : puits à échelle sous une trappe
        x,z=entree; s.puits(None,x,z,(0,1))
        for y in range(FL+1,0): s.set(x,y,z-1,'h')
        s.entree=[x,z]; s.filets=[[x,z]]+[[X,Z] for X,Z,_,i in s.trappes if i>=0 and s.mach[i][0]=='silo']
        s.bornes=[[x+a,z+b] for a,b in((-3,-3),(0,-3),(3,-3),(-3,0),(3,0),(-3,3),(0,3),(3,3))]
        for x in range(-s.R,s.R+1):
            for z in range(-s.R,s.R+1):
                if not s.dans(x,z): continue
                if s.q.get((x,0,z)) not in('.','G'): s.q[(x,0,z)]='g'
                if s.q.get((x,-1,z)) not in('A','X','h'): s.q[(x,-1,z)]='t'
                if (x,-2,z) not in s.q: s.q[(x,-2,z)]='t'
        s.q={k:v for k,v in s.q.items() if v!='.'}
        return s
def defense():
    p=Plan('Base de défense',15); p.bras('x',1,9,[(9,'dca','dca')]); p.bras('x',-1,9,[(9,'dca','dca')]); p.bras('z',1,9,[(9,'ciws','ciws')]); p.bras('z',-1,6,[])
    p.puits('radar',10,10,None,2); p.mats=[[-11,11],[12,-8]]; p.leurres=[[-11,-11,0],[-13,0,1]]; p.cams=[[0,14],[0,-14],[14,3],[-14,3]]; return p.fini((0,-10))
def attaque():
    p=Plan("Base d'attaque",19); p.bras('x',1,15,[(9,'silo','silo'),(15,'ciws','lrm')]); p.bras('x',-1,15,[(9,'silo','silo'),(15,'ciws','lrm')]); p.bras('z',1,9,[(9,'silo','silo')]); p.bras('z',-1,6,[])
    p.puits('radar',10,11,None,2); p.mats=[[-11,11],[12,-10]]; p.leurres=[[-11,-12,0],[0,16,0]]; p.cams=[[3,18],[0,-15],[18,0],[-18,0]]; return p.fini((0,-10))
def mixte():
    p=Plan('Base complète',24); p.bras('x',1,21,[(9,'silo','silo'),(15,'dca','dca'),(21,'ciws','ciws')]); p.bras('x',-1,21,[(9,'silo','silo'),(15,'dca','dca'),(21,'ciws','ciws')]); p.bras('z',1,15,[(9,'silo','silo'),(15,'lrm','lrm')]); p.bras('z',-1,6,[])
    p.puits('radar',11,12,None,2); p.mats=[[-13,13],[14,-12],[-14,-12]]; p.leurres=[[-10,-17,0],[10,-17,1],[0,22,0]]; p.cams=[[3,22],[0,-16],[24,0],[-24,0]]; return p.fini((0,-10))
def ultime():
    p=Plan('Forteresse ultime',26); p.bras('x',1,21,[(9,'silo','silo'),(15,'dca','dca'),(21,'dca','dca')]); p.bras('x',-1,21,[(9,'silo','silo'),(15,'dca','dca'),(21,'dca','dca')]); p.bras('z',1,21,[(9,'silo','silo'),(15,'lrm','lrm'),(21,'ciws','ciws')]); p.bras('z',-1,17,[(9,'ciws','ciws'),(15,'ciws','ciws')])
    p.puits('radar',12,12,None,2); p.puits('radar',-12,12,None,2); p.mats=[[-14,-13],[14,-13],[-20,10],[20,10]]; p.leurres=[[-11,-18,0],[11,-18,1],[0,25,0],[-24,0,1]]; p.cams=[[4,25],[0,-25],[25,0],[-25,3]]; p.fini((0,-20))
    for a in range(-20,21,5):
        for z in(-29,29): p.mines.append([a,1,z])
        for x in(-29,29): p.mines.append([x,1,a])
    p.mines=[m for m in p.mines if not(m[2]<0 and abs(m[0])<4)]
    return p
PLANS={'defense':defense(),'attaque':attaque(),'mixte':mixte(),'ultime':ultime()}
VIDE=set('AhD()[]rszx')
def verifie(p):
    err=[]; occ=collections.defaultdict(list); B=F2+1
    for i,(x,z,r,m) in enumerate(p.trappes):
        for a in range(-r,r+1):
            for b in range(-r,r+1):
                occ[(x+a,z+b)].append(i)
                if not p.dans(x+a,z+b): err.append(('hors',i))
                for y in range(FL+1,0):
                    v=p.q.get((x+a,y,z+b))
                    if v not in('A','h'): err.append(('puits bouché',i,(x+a,y,z+b),v))
    err+=[('trappes superposées',k) for k,v in occ.items() if len(v)>1]
    for m,x,y,z,_ in p.mach:
        if p.q.get((x,y-1,z)) in(None,'A'): err.append(('vide sous',m,x,y,z))
    def parcours(X,Y,Z,ferme=()):   # à pied : on monte ou descend d'une marche, échelles comprises
        libre=lambda k:p.q.get(k) in VIDE and k not in ferme and p.q.get(k) not in('r','s')
        plein=lambda k:p.q.get(k) not in VIDE and p.q.get(k) is not None or p.q.get(k)=='h'
        todo=[(X,Y,Z)]; vu=set(todo)
        while todo:
            x,y,z=todo.pop()
            for a,b in((1,0),(-1,0),(0,1),(0,-1)):
                for dy in(0,1,-1):
                    k=(x+a,y+dy,z+b)
                    if k in vu or not libre(k) or not libre((k[0],k[1]+1,k[2])): continue
                    if dy==1 and not libre((x,y+2,z)): continue
                    if dy==-1 and not libre((k[0],y+1,k[2])): continue
                    if not plein((k[0],k[1]-1,k[2])): continue
                    vu.add(k); todo.append(k)
            if p.q.get((x,y,z))=='h':
                for dy in(1,-1):
                    k=(x,y+dy,z)
                    if p.q.get(k)=='h' and k not in vu: vu.add(k); todo.append(k)
        return vu
    X,Z=p.entree; vu=parcours(X,FL+1,Z)
    for m,x,y,z,_ in p.mach:
        if m!='radar' and not any((x+a,y,z+b) in vu for a in(-1,0,1) for b in(-1,0,1)): err.append(('inaccessible',m,x,z))
    for n,k in(('réacteur',(0,B,-9)),('dortoir',tuple(p.spawn)),('armurerie',(-9,B,-3)),('pupitre',(0,B,6)),('radar',(-9,B,9)),('bilans',(1,B,6))):
        if k not in vu: err.append(('inaccessible à pied',n,k))
    # la gaine mène au réacteur sans passer par l'entrée
    q=dict(p.q); [p.q.__setitem__(k,'A') for k,v in q.items() if v=='G']; g=parcours(7,B,-12); p.q=q
    if (0,B,-9) not in g: err.append(('gaine coupée',))
    for k,v in p.q.items():
        if v in VIDE and k[1]<-1:
            for a,b,c in((1,0,0),(-1,0,0),(0,0,1),(0,0,-1),(0,-1,0),(0,1,0)):
                if (k[0]+a,k[1]+b,k[2]+c) not in p.q: err.append(('fuite',k)); break
    for n,l in(('mat',p.mats),('leurre',p.leurres),('borne',p.bornes),('cam',p.cams),('gaine',[p.gaine])):
        for e in l:
            if (e[0],e[1]) in occ or p.q.get((e[0],0,e[1]))!=('G' if n=='gaine' else 'g') or not p.dans(e[0],e[1]): err.append((n,e))
    tout=[tuple(e[:2]) for l in(p.mats,p.leurres,p.bornes,p.cams,[p.gaine]) for e in l]
    err+=[('superposés',a) for a,c in collections.Counter(tout).items() if c>1]
    return err
def tasse(couches): return {str(y):[(lambda t:'' if not t else f"{len(r)-len(r.lstrip('.'))}|{t}")(r.strip('.')) for r in c] for y,c in couches.items()}
LEG['¶']=['marquage']; LEG['f']=['caniveau']
def marque(p):
    '''v41 : le damier jaune et noir devient un vrai marquage peint'''
    for k in [k for k,v in p.q.items() if v=='Y' or (v=='K' and any(p.q.get((k[0]+a,k[1]+c,k[2]+b)) in('Y','¶') for a in(-1,0,1) for b in(-1,0,1) for c in(0,1,-1) if (a or b or c)))]: p.q[k]='¶'
    return p
def donnees():
    import plans_tour; tr=plans_tour.tour(); e=plans_tour.verifie_tour(tr); assert not e,e[:9]
    out={'LEG':LEG}
    for k,p in(*PLANS.items(),('tour',tr)):
        equipe28(p); marque(p)
        for _,x,y,z,_ in p.mach: p.q.pop((x,y,z),None)
        sup=bunker31(p) if k=='tour' else []
        ys=sorted({y for _,y,_ in p.q}); couches={y:[''.join(p.q.get((x,y,z),'.') for x in range(-p.R,p.R+1)) for z in range(-p.R,p.R+1)] for y in ys}
        out[k]={'n':p.n,'R':p.R,'c':p.c,'haut':12,'bas':min(ys),'y':tasse(couches),**{a:[list(m) for m in getattr(p,a)] for a in('mach','portes','coffres','mines','trappes','filets','bornes','mats','leurres','cams','bouches','prises','cuves')},**({'sup':sup} if sup else {}),'entree':p.entree,'gaine':p.gaine,'spawn':p.spawn,**({a:getattr(p,a) for a in('et','sa','co','lasers','lits','volet','reseau')} if k=='tour' else {})}
    import re as _re; anc=json.loads(_re.search(r'export const PLANS = (.*);',open('/opt/arsenal/fabrication/src/plans.js').read(),_re.S).group(1)); etale=lambda y:{(int(k),i,int(r.split('|')[0])+j):ch for k,c in y.items() for i,r in enumerate(c) if r for j,ch in enumerate(r.split('|',1)[1])}
    for k in out:
        if k!='LEG' and k in anc:
            a,b=etale(anc[k]['y']),etale(out[k]['y']); assert set(a)==set(b),k; R=out[k]['R']; out[k]['maj']=[[x-R,y,z-R] for (y,z,x),v in b.items() if a[(y,z,x)]!=v]
    import plans_v20, plans_v22   # pour replier proprement les bases déjà posées
    for pre,m in(('v20_',plans_v20),('v22_',plans_v22)):
        for k,v in m.donnees().items(): out[pre+k]={**v,'y':tasse(v['y'])}
    return out
if __name__=='__main__':
    for k,p in PLANS.items(): e=verifie(p); print(k,len(p.q),'blocs',dict(collections.Counter(m[0] for m in p.mach)),len(e),e[:8])
    print(len(json.dumps(donnees(),ensure_ascii=False))//1024,'Ko')
# ================= v31 : bunker d'entrée plus profond, l'ascenseur au fond, face à la porte =================
def bunker31(p):
    """Change le mur du fond, puis ajoute deux rangées. Les cases neuves sont rangées à part, en fin de liste : la numérotation des bases construites ne bouge pas"""
    q=p.q; sup=[]
    for x in range(-22,-17):
        for y in(1,2,3): q[(x,y,3)]='A'
        q[(x,4,3)]='l' if x==-20 else 'q'
    for z in(4,5):
        for x in range(-23,-16):
            bd=x in(-23,-17) or z==5
            for y in range(1,5):
                assert (x,y,z) not in q,(x,y,z); sup.append([x,y,z,('E' if y>2 else 'n') if bd else ('q' if y==4 else 'A')])
    return sup
# ================= v28 : ventilation, consoles de la salle de contrôle, bouton d'alerte =================
LEG.update({'ų':['bouche'],'þ':['prise_air',[0,-1]],'ƒ':['filtre',[0,-1]],'Ð':['alerte',[0,-1]],**{chr(0xC0+i):['pupitre',[0,-1],{'arsenal:poste':i}] for i in range(8,16)},'Ñ':['pupitre_cyber',[0,-1],{'arsenal:cote':0}],'Ò':['pupitre_cyber',[0,-1],{'arsenal:cote':1}]})
def equipe28(p):
    """Remplace des plafonds par des bouches d'aération, des bureaux par de vraies consoles, et pose deux prises d'air dehors. N'ajoute aucun bloc sous terre : les bases déjà construites gardent leur numérotation"""
    q=p.q; sa=getattr(p,'sa',None) or [0,0,0]; tour=hasattr(p,'et'); A=lambda x,y,z:q.get((x,y,z))=='A'
    niv=[(e['s'],e['h']) for e in p.et] if tour else [(FL,3),(F2,None)]
    p.bouches=[]
    for i,(s,h) in enumerate(niv):
        if tour: buts=[(1,-4),(9,4),(-13,3)] ; lo,hi=s+h+1,s+h+1
        else: buts=[(3,0),(-3,0),(0,5)] if i==0 else [(3,2),(-3,2),(0,-4),(9,-3),(-9,-3)]; lo,hi=(s+4,s+4) if i==0 else (s+3,s+9)
        for bx,bz in buts:
            c=[(math.hypot(x-bx,z-bz),x,y,z) for (x,y,z),v in q.items() if v=='q' and lo<=y<=hi and math.hypot(x-bx,z-bz)<4.5 and (A(x,y-1,z) or q.get((x,y-1,z)) in('x','z'))]
            if not c: continue
            _,x,y,z=min(c)
            if [i,x,y,z] in p.bouches: continue
            q[(x,y,z)]='ų'; p.bouches.append([i,x,y,z])
    # consoles : les bureaux nus de la salle deviennent des postes
    for dx,dz,c in((-10,10,11),(-8,10,9),(-6,10,10),(-4,10,15),(4,10,12),(6,10,13),(-2,7,14),(0,7,8),(2,7,-1)):
        for y in range(-40,-10):
            k=(sa[0]+dx,y,sa[2]+dz)
            if q.get(k)=='o': q[k]='Ð' if c<0 else chr(0xC0+c); break
        else: print('console absente',p.n,dx,dz)
    # v29 : les deux derniers bureaux nus deviennent les consoles Antivirus et Piratage ; une troisième chez les serveurs
    for y in range(-40,-10):
        l=sorted(x for (x,Y,z),v in q.items() if v=='o' and Y==y and z==sa[2]+10)
        if len(l)==2: q[(l[0],y,sa[2]+10)]='Ñ'; q[(l[1],y,sa[2]+10)]='Ò'; break
    else: print('consoles informatiques absentes',p.n)
    if tour:
        y=SOLS[9]+1; _,x,z=min((abs(x-5)+abs(z)*.1,x,z) for (x,Y,z),v in q.items() if Y==y and v=='1' and q.get((x,Y,z-1))=='A' and q.get((x,Y,z-2))=='A'); q[(x,y,z)]='Ñ'
        for k in(1,2):
            if q.get((x,y+k,z))=='1': q[(x,y+k,z)]='A'
    if tour:
        for x in(0,1): q[(x,SOLS[7]+1,9)]='ƒ'
        p.et[7]['n']='Atelier, air et dortoir'
    # prises d'air : deux caissons à l'écart des trappes, sur l'herbe
    pris=[(x,z,r+2) for x,z,r,_ in p.trappes]+[(x,z,1.5) for x,z in p.mats+p.cams+p.bornes]+[(x,z,2) for x,z,_ in p.leurres]+[(x,z,3) for x,z in p.filets]+[(m[0],m[2] if len(m)>2 else m[1],1.5) for m in p.mines]
    p.prises=[]
    for sg in(1,-1):
        c=[(abs(math.hypot(x,z)-p.R*.45)+abs(z-sg*p.R*.32)*.5,x,z) for (x,y,z),v in q.items() if y==0 and v=='g' and (x,1,z) not in q and all(max(abs(x-a),abs(z-b))>r for a,b,r in pris) and all(max(abs(x-a),abs(z-b))>4 for a,b in p.prises)]
        _,x,z=min(c); p.prises.append([x,z]); q[(x,1,z)]='þ'
    equipe30(p,tour); equipe32(p,tour); return p
# ================= v30 : cuves de refroidissement, baies tournées vers les salles, sol lumineux de la salle de contrôle =================
LEG.update({'Ó':['cuve',None,{'arsenal:eau':2}]})
def equipe30(p,tour):
    """Ne change que des cases qui existent déjà : la numérotation des bases construites reste la même"""
    q=p.q; A=lambda x,y,z:q.get((x,y,z))=='A'
    if tour:
        # les baies et casiers des murs montraient leur dos : chacun regarde maintenant la salle
        R={(-10,'1'):'2',(-10,'5'):'6',(10,'2'):'1',(10,'6'):'5'}
        for (x,y,z),v in list(q.items()):
            if (z,v) in R and x>=-9: q[(x,y,z)]=R[(z,v)]
        p.cuves=[]
        for s in(-1,1):
            l=[(x,y,s*z) for y in range(SOLS[11]+1,SOLS[11]+9) for x in(4,5,6) for z in(7,8,9)]
            for c in l:
                assert q.get(c)=='A',(c,q.get(c)); q[c]='j' if c[1] in(SOLS[11]+1,SOLS[11]+8) else 'Ó'
            p.cuves.append([5,SOLS[11]+2,s*8,1,6])   # centre, bas, demi-largeur, hauteur utile
        s=SOLS[4]
        for x in range(-6,17):
            for z in range(-10,11):
                if q.get((x,s,z)) not in('d','f','P','e'): continue
                d=max(abs(x-5),abs(z+7))
                if d==3 or (d==4 and z<-4 and False): q[(x,s,z)]='e'
                elif z==1 and x%2==1: q[(x,s,z)]='e'
                elif x in(-2,12) and -4<z<1 and z%2==0: q[(x,s,z)]='e'
                elif d<3: q[(x,s,z)]='f'
    else:
        p.cuves=[]
        for s in(-1,1):
            x0=4 if s>0 else -5; l=[(x,y,z) for y in range(-18,-12) for x in(x0,x0+1) for z in(-9,-8)]
            for c in l:
                assert q.get(c)=='A',(p.n,c,q.get(c)); q[c]='j' if c[1] in(-18,-13) else 'Ó'
            p.cuves.append([x0+.5,-17,-8.5,.5,4])
# ================= v32 : six cuves, et trois réseaux visibles (courant, air, eau) d'une colonne technique jusqu'aux lampes, bouches et arroseurs =================
CABLE=lambda k,m:chr(0x400+k*16+m)   # k : 0 courant, 1 air, 2 eau ; m : bras nord 1, est 2, sud 4, ouest 8 (repère du plan : nord = -z, est = +x)
LEG.update({'π':['colonne',[-1,0]]})
def equipe32(p,tour):
    q=p.q; p.reseau=[]
    if not tour:
        return
    b,h=SOLS[11]+1,SOLS[11]+8
    for cx,ci in((0,1),(10,0)):   # deux cuves de plus de chaque côté ; le circuit croise, pour qu'un côté abîmé ne vide pas tout
        for s in(-1,1):
            for y in range(b,h+1):
                for x in(cx-1,cx,cx+1):
                    for z in(7,8,9):
                        c=(x,y,s*z); assert q.get(c)=='A',(c,q.get(c)); q[c]='j' if y in(b,h) else 'Ó'
            p.cuves.append([cx,b+1,s*8,1,6,(0 if s<0 else 1)])
    for i,e in enumerate(p.et):
        y=e['s']+e['h']; x0=-9 if i<4 else -6
        if i==4:
            for z in(-6,6):
                for x in range(x0,17):
                    if q.get((x,y,z))=='A': q[(x,y,z)]='x'
        tronc={(x,z) for x in range(x0,17) for z in range(-10,11) if q.get((x,y,z)) in('x','z')}
        aretes={0:{},1:{},2:{}}; pris=set()
        def relie(k,x,z,inclus=True):
            best=None
            for dx,dz in((0,1),(0,-1),(1,0),(-1,0)):
                l=[(x,z)] if inclus else []; X,Z=x,z
                for _ in range(9):
                    if (X,Z) in tronc: best=min(best or (99,),(len(l),dx,dz,l)) if len(l)>1 else best; break
                    if (X,Z)!=(x,z) or inclus:
                        if q.get((X,y,Z))!='A' or ((X,Z) in pris and (X,Z) not in aretes[k]): break
                    X+=dx; Z+=dz
                    l=l+[(X,Z)]
            if not best: return 0
            _,dx,dz,l=best; suite=l if inclus else [(x,z)]+l
            bit={(0,-1):1,(1,0):2,(0,1):4,(-1,0):8}
            for a,b_ in zip(suite,suite[1:]):
                for u,v in((a,b_),(b_,a)):
                    if u in tronc or (not inclus and u==(x,z)): continue
                    aretes[k][u]=aretes[k].get(u,0)|bit[(v[0]-u[0],v[1]-u[1])]; pris.add(u)
            return 1
        n=[0,0,0]
        for (x,Y,z),v in sorted(q.items()):
            if Y==y+1 and v=='l' and x>=x0 and abs(z)<11: n[0]+=relie(0,x,z,False)
        for j,x,Y,z in p.bouches:
            if j==i and Y==y+1 and x>=x0: n[1]+=relie(1,x,z,False)
        for x in((-5,3,12) if i>3 else (-6,3,12)):
            for z in((-4,4) if i<11 else (-5,5)): n[2]+=relie(2,x,z)
        for k in aretes:
            for (x,z),m in aretes[k].items(): assert q[(x,y,z)]=='A'; q[(x,y,z)]=CABLE(k,m)
        # colonne technique contre le mur du fond, au bout d'un tronc
        l=[z for z in(-6,6,0,-5,5) if (15,z) in tronc and all(q.get((16,Y,z))=='A' for Y in range(e['s']+1,y)) and q.get((15,e['s']+1,z))=='A']
        z=l[0] if l else None
        if z is not None:
            for Y in range(e['s']+1,y): q[(16,Y,z)]='π'
        p.reseau.append([z if z is not None else 99,*n])
import math
SOLS=[-8,-14,-20,-26,-38,-44,-50,-56,-64,-70,-76,-87]
