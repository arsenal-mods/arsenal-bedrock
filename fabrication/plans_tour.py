"""Base de douze étages (v24). x droite, z devant, y 0 = l'herbe. Trois paliers de quatre étages, une dalle blindée entre deux paliers.
Cage (x -16 à -11) : escalier et borne de téléportation. Salle principale : à droite. Les machines vivent dans des puits autour de la tour."""
import collections
from plans import Plan, LEG, VIDE
SOL=[-8,-14,-20,-26,-38,-44,-50,-56,-64,-70,-76,-87]; HA=[4,4,4,4,8,4,4,4,4,4,4,9]
NOMS=['Entrée et Gatling','Rampes et DCA','Radar et caméras','Hangar et armurerie','Salle de contrôle','Munitions','Centrale électrique','Atelier et dortoir','Bouclier','Serveurs','Commandement et canon','Réacteur']
LEG.update({'~':['!escalier',[0,1]],'ł':['lisere_a'],'ŕ':['lisere_r'],'O':['organe',[0,1]]}); VIDE.update('~'*0)
CX,CZ=5,0                      # centre des salles
class Tour(Plan):
    def coque2(s,x0,z0,x1,z1,i,h=None):
        """salle creusée à l'étage i, liseré à la couleur du palier"""
        fl=SOL[i]; avant=set(s.q); s.coque(x0,z0,x1,z1,h or HA[i],fl,3 if HA[i]<6 else 5)
        c='Nłŕ'[i//4]
        for k in set(s.q)-avant:
            if s.q[k]=='N': s.q[k]=c
    def puits2(s,mach,x,z,i,cote=None,r=1,fl=None):
        fl=SOL[i] if fl is None else fl; s.coque(x-r,z-r,x+r,z+r,-fl-2,fl,-1)
        for a in range(-r-1,r+2):
            for b in range(-r-1,r+2):
                bd=max(abs(a),abs(b))==r+1; s.set(x+a,-1,z+b,'X' if bd else 'A')
                if not bd: s.set(x+a,0,z+b,'.')
                if max(abs(a),abs(b))==r and (a or b) and mach: s.set(x+a,fl,z+b,'Y' if (a+b)%2 else 'K')
        for y in range(fl+4,-3,6): s.set(x+r+1,y,z,'l')
        if cote:
            dx,dz,ep=cote   # ep : épaisseur de mur à ouvrir jusqu'à la salle
            for e in range(ep):
                for y in range(fl+1,fl+4):
                    for k in(-1,0,1) if y<fl+3 else(0,): s.set(x+dx*(r+1+e)+(k if dz else 0),y,z+dz*(r+1+e)+(k if dx else 0),'A')
                for k in(-1,0,1): s.set(x+dx*(r+1+e)+(k if dz else 0),fl,z+dz*(r+1+e)+(k if dx else 0),'Y' if k else 'd')
        n=-1
        if mach and mach!='canon': n=len(s.mach); s.mach.append((mach,x,fl+1,z,-fl if mach!='silo' else 0))
        if mach=='canon': n=-2
        s.trappes.append((x,z,r,n))
    def libre(s,x,y,z): return s.q.get((x,y,z))=='A'
def tour():
    p=Tour('Base de douze étages',23); S=p.set
    # 1. les douze étages : cage, salle, passage gardé
    for i in range(12):
        t=i//4; p.coque2(-16,-10,-11,10,i); p.coque2(-9 if t==0 else -6,-10,16,10,i)
        if t: p.coque2(-9,-1,-8,1,i,3)
        s=SOL[i]; portes=[-10] if t==0 else [-10,-7] if t==1 else [-7]
        for x in([-10] if t==0 else [-10,-7]):
            for y in range(s+1,s+4):
                for z in(-1,0,1): S(x,y,z,'A')
            for z in(-1,0,1): S(x,s,z,'d')
        for x in portes: p.portes.append([x,x,s+1,s+3,-1,1]); p.porte()
        x0=-9 if t==0 else -6; top=s+HA[i]+1
        for x in range(x0,17):
            for z in range(-10,11):
                if (x-CX)%5==0 and z in(-8,-3,3,8): S(x,top,z,'l')
                if z in(-9,9) and (x-CX)%4==0: S(x,s,z,'e')
        for z in(-7,0,7): S(-13,top,z,'l')
        S(-13,s,0,'e')
        if t==1 or t==2: S(-9,s+4,0,'l')
    # 2. dalles blindées entre les paliers
    for i in(3,7):
        for y in(SOL[i]-1,SOL[i]-2):
            for x in range(-17,18):
                for z in range(-11,12): S(x,y,z,'X')
    # 3. escaliers : une volée par étage, d'un côté puis de l'autre
    for i in range(11):
        a,b=SOL[i],SOL[i+1]; g=1 if i%2==0 else -1; c='^' if g>0 else '~'
        for k in range(a-b-1):
            z,y=g*(-9+k),a-1-k
            for x in(-16,-15):
                S(x,y,z,c)
                for v in range(b+1,y): S(x,v,z,'j' if v==b+1 else 'n')
                for v in range(y+1,min(a,y+3)+1): S(x,v,z,'A')
    # 4. puits des machines, ouverts sur l'étage 1 (Gatling), 2 (rampes, DCA) ou 3 (radar)
    for m,x,z in(('dca',-14,14),('silo',-7,14),('silo',0,14),('silo',7,14),('dca',14,14)): p.puits2(m,x,z,1,(0,-1,2))
    for m,x,z in(('dca',-14,-14),('silo',-7,-14),('silo',7,-14),('dca',14,-14)): p.puits2(m,x,z,1,(0,1,2))
    p.puits2('silo',21,-14,1); p.puits2('lrm',21,14,1); p.puits2('lrm',-21,14,1)
    p.puits2('ciws',20,-7,0,(-1,0,2)); p.puits2('ciws',20,7,0,(-1,0,2)); p.puits2('ciws',-20,-7,0); p.puits2('ciws',-20,7,0)
    p.puits2('radar',20,0,2,(-1,0,1),2); p.puits2('canon',0,-14,10,(0,1,2))
    # 5. entrée : échelle sous une trappe, dans un petit bunker aux couleurs de l'équipe
    p.puits2(None,-20,0,0,(1,0,2))
    for y in range(SOL[0]+1,0): S(-20,y,-1,'h')
    p.entree=[-20,0]; p.gaine=None
    for x in range(-23,-16):
        for z in range(-3,4):
            bd=x in(-23,-17) or z in(-3,3)
            for y in range(1,4):
                if bd and not(z==-3 and x in(-21,-20,-19)): S(x,y,z,'E' if y==3 else 'n')
            S(x,4,z,'E' if bd else 'q')
    S(-21,4,-1,'l'); S(-19,4,1,'l')
    p.portes.append([-21,-19,1,3,-3,-3]); p.porte(); p.volet=len(p.portes)-1
    for a,(x,sg) in enumerate(((-23,1),(-17,-1))):   # numéro de l'équipe sur les deux flancs : chaque pixel connaît les équipes qui l'allument
        CH=[['010','110','010','111'],['110','001','010','111'],['110','011','001','110'],['101','101','111','001']]
        for r in range(4):
            for c in range(3):
                m=sum(1<<e for e in range(4) if CH[e][r][c]=='1'); S(x,4-r if r else 4,(1-c)*sg,chr(0x100+m))
    for y in(5,6,7,8): S(-22,y,2,'B')
    S(-22,9,2,'W')
    for x in range(-4,5):   # héliport
        for z in range(-4,5):
            d=max(abs(x),abs(z)); r='E' if d==4 else 'K'
            if d<4 and ((abs(x)==2 and abs(z)<=2) or (z==0 and abs(x)<=2)): r='E'
            S(x,0,z,r)
    # 6. organe de chaque étage, borne, mobilier
    p.et=[]; B=lambda i:SOL[i]+1
    def tas(i,l,c):
        for x,z,*h in l:
            for k in range(h[0] if h else 1): S(x,B(i)+k,z,c)
    ORG=[(12,-8),(5,-8),(5,8),(12,8),(13,-7),(12,8),(5,-3),(-4,8),(5,0),(5,0),(13,0),(5,0)]
    for i,(x,z) in enumerate(ORG):
        p.et.append({'n':NOMS[i],'s':SOL[i],'h':HA[i],'o':[x,B(i),z],'b':[-12,B(i),6],'x0':-9 if i<4 else -6})
        if i<11: S(x,B(i),z,'O')
    S(5,B(11),0,'R'); p.sa=[5,-19,-3]; p.co=[5,-68,11]
    mur=lambda i,xs,c,h=3: tas(i,[(x,10 if c in'26' else -10,h) for x in xs],c)
    # 1 entrée
    mur(0,range(-8,-3),'5',2); tas(0,[(3,-10,2),(4,-10,1),(3,-9),(-4,9),(-5,9,2),(8,9)],'C'); tas(0,[(0,-10),(1,-10)],'o')
    # 2 rampes et DCA
    mur(1,(2,3,4),'1'); mur(1,(10,9),'1'); tas(1,[(-9,0-9),(16,9),(16,8,2)],'C')
    # 3 radar
    mur(2,range(-8,3),'2'); mur(2,range(8,15),'2'); mur(2,range(-6,-1),'1'); mur(2,range(9,15),'1'); 
    for x in(3,5,7): S(x,B(2),-9,'o')
    # 4 hangar et armurerie
    for z in range(-8,-1): S(16,B(3)+1,z,'s'); S(16,B(3),z,'C' if z%3==0 else 'A')
    mur(3,range(-9,-2),'6'); S(-1,B(3),9,'T'); S(1,B(3),10,'b'); S(2,B(3),10,'b'); p.coffres+=[[1,B(3),10],[2,B(3),10]]
    # 5 salle de contrôle : la même que la v23, décalée
    rang={-9:1,-7:2,-5:3,5:4,7:5,9:6}
    for x in(*range(-10,-3),*range(4,11)): S(x+5,B(4),7,chr(0xC0+rang[x]) if x in rang else 'o')
    for x,c in((-2,'o'),(-1,chr(0xC0)),(0,'o'),(1,chr(0xC7)),(2,'o')): S(x+5,B(4),4,c)
    for z in(2,3,4): tas(4,[(-6,z,3)],'3'); tas(4,[(16,z,3)],'4')
    mur(4,range(-4,3),'1',4); mur(4,range(8,12),'1',4)
    p.mach.insert(0,('table_holo',5,B(4),-3,0)); p.trappes=[(x,z,r,i+1 if i>=0 else i) for x,z,r,i in p.trappes]
    # 6 munitions
    tas(5,[(x,z,h) for x,z,h in((-5,-9,3),(-4,-9,3),(-5,-8,2),(-4,-8,2),(-1,-9,2),(0,-9,3),(-1,-8,1),(0,-8,2),(4,-9,3),(5,-9,3),(4,-8,2),(5,-8,3),(9,-9,2),(10,-9,3),(14,-9,3),(15,-9,2),(-5,9,2),(-4,9,1))],'C')
    for k,x in enumerate((0,2,4,6)): S(x,B(5),9,'b'); p.coffres.append([x,B(5),9])
    # 7 centrale
    mur(6,range(9,16),'1'); mur(6,range(-6,-1),'2'); 
    for x in range(-5,16):
        if x not in(4,5,6): S(x,B(6)+3,5,'x')
    # 8 atelier et dortoir
    S(-5,B(7),-9,'T'); tas(7,[(-4,-9),(-3,-9,2),(-6,-7)],'C'); mur(7,(0,1),'5',2); S(-6,B(7),9,'b'); S(-2,B(7),9,'b'); p.coffres+=[[-6,B(7),9],[-2,B(7),9]]
    for x in(5,8,11,14): S(x,B(7),-10,'5'); S(x,B(7)+1,-10,'5')
    p.spawn=[9,B(7),2]; p.lits=[[x,B(7),z] for x in(6.5,9.5,12.5) for z in(-8,7)]
    # 9 bouclier
    mur(8,range(-6,-1),'1'); mur(8,range(-6,-1),'2'); mur(8,range(12,17),'1'); mur(8,range(12,17),'2')
    # 10 serveurs
    for z in(-7,-4,4,7):
        for x in range(-4,16):
            if x not in(0,5,10): 
                for k in(0,1,2): S(x,B(9)+k,z,'2' if z<0 else '1')
    # 11 commandement et canon
    mur(10,range(-6,-2),'2'); mur(10,range(5,12),'1'); 
    for x in(-3,-1,1): S(x,B(10),5,chr(0xC0) if x==-1 else chr(0xC4) if x==1 else chr(0xC5))
    # 12 réacteur
    mur(11,range(-6,0),'2',3); mur(11,range(11,17),'2',3); mur(11,range(-6,-1),'1',2); mur(11,range(12,17),'1',2)
    for x in range(1,10):
        for z in range(-4,5):
            d=max(abs(x-5),abs(z)); 
            if d==4: S(x,SOL[11],z,'e' if (x+z)%2==0 else 'd')
            elif d==3: S(x,SOL[11],z,'Y' if (x+z)%2 else 'K')
    p.lasers=[[-10,B(i),-1,1] for i in range(8,12)]
    # 7. dehors
    p.cams=[[5,20],[-4,-20],[23,10],[-23,-10]]; p.mats=[[-11,20],[11,20],[-11,-20],[11,-20]]; p.leurres=[[-17,20,0],[17,-20,0],[-3,20,1]]
    p.bornes=[[-22,-5],[-20,-5],[-18,-5]]; p.filets=[[x,z] for x,z,_,i in p.trappes if i>=0 and p.mach[i][0]=='silo']
    for x in range(-23,24):
        for z in range(-23,24):
            if not p.dans(x,z): continue
            if p.q.get((x,0,z)) not in('.','G','E','K'): p.q[(x,0,z)]='g'
            if p.q.get((x,-1,z)) not in('A','X','h'): p.q[(x,-1,z)]='t'
            if (x,-2,z) not in p.q: p.q[(x,-2,z)]='t'
    p.q={k:v for k,v in p.q.items() if v!='.'}
    habille(p); return p
def habille(p):
    """Finitions : piliers, poutres, gaines, bordures au sol, et un vrai décor par étage. Ne pose rien devant une porte, un puits, une borne ou un équipement."""
    q=p.q; A=lambda x,y,z:q.get((x,y,z))=='A'
    for i in range(12):
        s=SOL[i]; x0=-9 if i<4 else -6; top=s+HA[i]+1; o=p.et[i]['o']; occ=set()
        for x in range(o[0]-3,o[0]+4):
            for z in range(o[2]-3,o[2]+4): occ.add((x,z))
        for x in range(x0,CX+1):
            for z in(-2,-1,0,1,2): occ.add((x,z))
        for x,y,z in p.coffres:
            if y==s+1: occ|={(x+a,z+b) for a in(-1,0,1) for b in(-1,0,1)}
        if i==7: occ|={(9+a,2+b) for a in(-2,-1,0,1,2) for b in(-2,-1,0,1,2)}
        ouvert=lambda x,z:any(q.get((x+a,s+1+k,z+b)) =='A' for a in(-1,0,1) for b,k in((1 if z>0 else -1,0),(1 if z>0 else -1,1)))   # un puits s'ouvre là
        # bordure foncée le long des murs, couloir clair vers le centre
        for x in range(x0,17):
            for z in range(-10,11):
                if q.get((x,s,z))!='d': continue
                if x in(x0,16) or z in(-10,10): q[(x,s,z)]='f'
                elif z in(-2,2) and x<CX-3: q[(x,s,z)]='P'
        if i==4: continue   # la salle de contrôle garde son décor
        # piliers contre les murs, poutres au plafond
        for x in(-3,2,8,13):
            for z in(-10,10):
                if (x,z) in occ or ouvert(x,z) or not A(x,s+1,z): continue
                for y in range(s+1,top): q[(x,y,z)]='j' if y in(s+1,top-1) else 'Nłŕ'[i//4] if y==s+(3 if HA[i]<6 else 5) else 'n'
        for x in(-3,8) if i!=11 else(-3,13):
            for z in range(-10,11):
                if A(x,top-1,z): q[(x,top-1,z)]='j'
        # gaines techniques
        if i!=11:
            for z in(-6,6):
                for x in range(x0,17):
                    if A(x,top-1,z): q[(x,top-1,z)]='x'
        else:
            for x in range(x0,17):
                if abs(x-CX)>2 and A(x,top-1,0): q[(x,top-1,0)]='x'
            for z in range(-10,11):
                if abs(z)>2 and A(CX,top-1,z): q[(CX,top-1,z)]='z'
        def bloc(l,c):
            for x,z,*h in l:
                if (x,z) in occ or not A(x,s+1,z) or ouvert(x,z) and abs(z)>8: continue
                for k in range(h[0] if h else 1):
                    if A(x,s+1+k,z): q[(x,s+1+k,z)]=c
        def pylone(x,z,h):
            for k in range(h):
                if A(x,s+1+k,z): q[(x,s+1+k,z)]='j' if k in(0,h-1) else 'Nłŕ'[i//4] if k%3==1 else 'n'
        def cadre(cx,cz,r):   # marquage au sol
            for a in range(-r,r+1):
                for b in range(-r,r+1):
                    if max(abs(a),abs(b))==r and q.get((cx+a,s,cz+b)) in('d','P','e'): q[(cx+a,s,cz+b)]='Y' if (a+b)%2 else 'K'
        if i==0: cadre(5,0,3); bloc([(-5,5,2),(-4,5),(-5,6),(-5,-5,2),(-5,-6),(9,-4),(10,-4,2),(10,4,2),(9,4),(10,5),(15,-4),(15,4,2)],'C'); bloc([(4,0),(5,0),(6,0)],'o')
        if i==1:
            for x in(-3,3,9): cadre(x,-5,2); cadre(x,5,2)
            bloc([(-4,-5,2),(-3,-5,2),(-2,-5),(2,-5,2),(3,-5),(4,-5,2),(9,5,2),(10,5)],'C'); bloc([(8,0),(9,0),(10,0),(11,0)],'o'); bloc([(-3,5),(3,5,2)],'C')
        if i==2: bloc([(x,z) for z in(-4,4) for x in range(0,12) if x not in(3,7,11)],'o'); bloc([(x,0,3) for x in(12,13,14)],'1'); cadre(5,0,3)
        if i==3:
            for x in(1,8): cadre(x,-4,3); cadre(x,4,3)
            bloc([(12,-3),(12,-4,2),(13,-4),(12,2),(12,3,2)],'C')
        if i==5: bloc([(x,z,1+(x*7+z*5)%3) for x in(-4,-3,1,2,6,7,11,12) for z in(-5,-4,4,5)],'C'); cadre(5,0,2)
        if i==6: bloc([(x,z,3) for x in(-4,-3,-2,2,3,4,8,9,10) for z in(-5,)],'2'); bloc([(x,5,2) for x in(-4,-3,-2,2,3,4)],'1'); cadre(12,8,3); cadre(5,0,2)
        if i==7:
            for z in range(-10,11):   # cloison entre l'atelier et le dortoir
                if abs(z)>2 and A(3,s+1,z) and (3,z) not in occ:
                    for y in range(s+1,top-1):
                        if A(3,y,z): q[(3,y,z)]='j' if y==s+1 else 'n'
            for x in(6,9,12,15):
                for z in(-7,-6,6,7): bloc([(x,z)],'_')
                bloc([(x,-5),(x,5)],'5')
            bloc([(-4,-5,2),(-3,-5),(-5,4)],'C'); bloc([(-1,-9),(0,-9),(1,-9)],'o')
        if i==8:
            for a,b in((-1,-6),(11,-6),(-1,6),(11,6)): pylone(a,b,HA[i]-1); cadre(a,b,1)
            cadre(5,0,4); bloc([(1,-9),(2,-9),(9,-9),(10,-9)],'o')
        if i==10: bloc([(x,-5) for x in range(-3,4)],'o'); bloc([(x,z,3) for x in(8,9) for z in(-6,6)],'1'); cadre(13,0,3); bloc([(5,4),(6,4),(7,4)],'o')
        if i==11:
            for a in range(-5,6):
                for b in range(-5,6):
                    if max(abs(a),abs(b))==5 and min(abs(a),abs(b))>1 and A(CX+a,s+1,b): q[(CX+a,s+1,b)]='(' if b==-5 else ')' if b==5 else '[' if a==5 else ']'
            for a,b in((-4,-8),(14,-8),(-4,8),(14,8)): pylone(a,b,7); cadre(a,b,1)
def verifie_tour(p):
    err=[]; occ=collections.defaultdict(list); q=p.q; MEUB=set('rszx')
    for i,(x,z,r,m) in enumerate(p.trappes):
        fond={-1:SOL[0],-2:SOL[10]}.get(m) or p.mach[m][2]-1
        for a in range(-r,r+1):
            for b in range(-r,r+1):
                occ[(x+a,z+b)].append(i)
                if not p.dans(x+a,z+b): err.append(('hors',i))
                for y in range(fond+1,0):
                    if q.get((x+a,y,z+b)) not in('A','h') and not(m>=0 and (x+a,y,z+b)==tuple(p.mach[m][1:4])): err.append(('puits bouché',i,(x+a,y,z+b),q.get((x+a,y,z+b))))
    err+=[('trappes superposées',k) for k,v in occ.items() if len(v)>1]
    for k,v in q.items():   # aucune ouverture sur la roche
        if (v in VIDE or v in'rszx~^') and k[1]<-1:
            for a,b,c in((1,0,0),(-1,0,0),(0,0,1),(0,0,-1),(0,-1,0),(0,1,0)):
                if (k[0]+a,k[1]+b,k[2]+c) not in q: err.append(('fuite',k,v)); break
    libre=lambda k:q.get(k) in VIDE and q.get(k) not in('r','s'); plein=lambda k:(q.get(k) is not None and q.get(k) not in VIDE) or q.get(k)=='h'
    X,Z=p.entree; todo=[(X,SOL[0]+1,Z)]; vu=set(todo)
    while todo:
        x,y,z=todo.pop()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            for dy in(0,1,-1):
                k=(x+a,y+dy,z+b)
                if k in vu or not libre(k) or not libre((k[0],k[1]+1,k[2])) or (dy==1 and not libre((x,y+2,z))) or (dy==-1 and not libre((k[0],y+1,k[2]))) or not plein((k[0],k[1]-1,k[2])): continue
                vu.add(k); todo.append(k)
        if q.get((x,y,z))=='h':
            for dy in(1,-1):
                k=(x,y+dy,z)
                if q.get(k)=='h' and k not in vu: vu.add(k); todo.append(k)
    pres=lambda x,y,z:any((int(x)+a,y,int(z)+b) in vu for a in(-1,0,1) for b in(-1,0,1))
    for i,e in enumerate(p.et):
        if not pres(*e['o']): err.append(('organe inaccessible',i+1))
        if tuple(e['b']) not in vu: err.append(('borne inaccessible',i+1))
        for z in(-1,0,1):
            for x in(-10,)if i<4 else(-10,-7):
                if (x,SOL[i]+1,z) not in vu: err.append(('porte',i+1,x,z))
    for m in p.mach:
        if m[0] in('dca','table_holo') and not pres(m[1],m[2],m[3]): err.append(('machine inaccessible',m))
    if tuple(p.spawn) not in vu: err.append(('dortoir',))
    for n,l in(('mat',p.mats),('leurre',p.leurres),('borne',p.bornes),('cam',p.cams)):
        for e in l:
            if (e[0],e[1]) in occ or q.get((e[0],0,e[1]))!='g' or not p.dans(e[0],e[1]): err.append((n,e))
    return err
if __name__=='__main__':
    p=tour(); e=verifie_tour(p); print(len(p.q),'blocs',dict(collections.Counter(m[0] for m in p.mach)),len(p.portes),'portes',len(e),collections.Counter(x[0] for x in e),e[:14])
