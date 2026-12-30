"""v66 : Yars, Iskander-M, camion au conteneur, et la pompe à pétrole. Les deux lanceurs doubles gardent les articulations du « bastion »
(béquilles, bras, tube), le Yars celles du « géant » : les animations et la levée calculée par le serveur servent telles quelles."""
import math
from camions40 import Mod, essentiel, roues, gyro, verin, mat43, ventilo43
def _chassis8(m, xs=19.2, ax=(-72,-37,18,53), r=11.2):
    f='fixe'; m.p(f,9,13,-96,4,8,194,'peint2').c(f,0,14.5,-90,14,3,180,'noir')
    for z in(-88,-55,-10,34,72,92): m.c(f,0,14,z,22,5,3,'noir')
    roues(m,xs,ax,r,8.6)
    for z in ax: m.cyl(f,-15,r,z,3.4,30,'noir','x',4,cle='essieu').c(f,0,r-3,z-4,9,7,8,'noir')
def _feux(m,x,z,y=19):
    for s in(1,-1): m.c('fixe',s*x,y,z,5,4,1,'noir',des={'south':'feu'},cle='feu_ar').c('fixe',s*(x-6),y,z,5,4,1,'noir',des={'south':'feuorange'},cle='feu_ar2')
def _leve(m):
    m.os('bras','racine',(0,24,40)); m.p('bras',15.5,21.4,18,4.2,5.2,24,'peint2'); m.os('tige','bras',(0,24,40)); m.p('tige',15.5,22.4,16,2.8,3.2,24,'chrome',des={'*':''})
def _toits(m,x,y,z,l,mat,larg,des={}):
    for s,n in((1,'toit_d'),(-1,'toit_g')): m.os(n,'racine',(s*x,y,z+l/2)); m.c(n,s*(x-larg/2),y-1.2,z,larg,1.8,l,mat,des=des); [m.c(n,s*(x-larg/2),y-2.6,z+q,larg-2,1.6,2,'noir',cle='nerv') for q in range(8,int(l)-4,22)]
def iskander():
    m=Mod('tel_iskander',2.,1024); essentiel(m,(0,26,92)); f='fixe'; _chassis8(m)
    # coque d'un seul tenant : nez plongeant, flancs inclinés
    m.c(f,0,19,-101,46,12,42,'peint',des={'east':'txt=715,.05,.40,1','west':'txt=715,.80,.40,1'}).c(f,0,30.6,-90,45,17,36,'peint').c(f,0,47.2,-86,42,1.8,31,'peint',des={'up':'trappe'})
    m.c(f,0,30.8,-101,45,20.6,3,'peint',(-33.,0,0),(0,30.8,-99.6)).c(f,0,14,-103,40,6,5,'peint2').c(f,0,18.4,-102.8,46,7,3,'peint',(24.,0,0),(0,20,-101.4))
    for s in(1,-1):
        m.c(f,s*10.6,33.6,-101.7,18.6,13.4,1,'verre',(-33.,0,0),(s*10.6,30.8,-99.6),sans='s'); m.c(f,s*22.8,34.6,-84,.8,10,13,'verre',cle='vitre'); m.c(f,s*22.8,34.6,-68.6,.8,8,10,'verre',cle='vitre2'); m.c(f,s*23.2,19.6,-86,.5,14.4,17,'peint',des={'east':'porte','west':'porte'})
        m.c(f,s*17,21,-103.6,7.6,4.6,1.4,'noir',des={'north':'phare'},cle='phare').c(f,s*21.6,27.6,-101.6,2.6,2.2,1.,'noir',des={'north':'feuorange'},cle='cligno').c(f,s*25.6,36,-92,1.2,9,4.6,'noir',cle='retro').c(f,s*24,44,-91,3.6,1,1,'noir').c(f,s*20.6,12.6,-90,6.6,1.4,10,'acier',des={'up':'larme'},cle='marche')
        # flanc de la caisse : paroi inclinée, coffres et trappes
        m.c(f,s*21.6,19,-54,2.4,24,150,'peint',des={'east':'trappe','west':'trappe'}).c(f,s*19.6,42.4,-54,3,3.4,150,'peint',(0,0,s*18.),(s*21.6,42.4,20))
        for z in(-22,67.5): m.c(f,s*18.6,6,z,9,13.4,14,'peint2',des={'east':'trappe','west':'trappe'})
        for z in(-72,-37,18,53): m.c(f,s*20,22.6,z-13,8.6,1.4,26,'peint2')
        for z,n in((33.5,0),(88,1)): verin(m,f"pied{n}{'d' if s>0 else 'g'}",s*20.4,7,z)
        for z in(-46,-20,6,32,58,84): m.c(f,s*23.1,28,z,.9,6,1.4,'acier',cle='poignee')
        m.c(f,s*7,49.4,-58,1,22,1,'noir') if s>0 else m.c(f,s*16,49.4,-60,.8,15,.8,'noir')
    m.c(f,0,19,-54,41,4,150,'noir').c(f,0,22,93.6,44,21,3,'peint2',des={'south':'danger'}).c(f,0,22,-57,43,24,4,'peint2',des={'south':'trappe'}); _feux(m,18.6,96.8,24)
    m.c(f,0,46.4,-62,30,5,12,'peint2',des={'up':'grille','north':'grille'}).cyl(f,13,51,-52,2.2,6,'acier','y',4,'noir:rond')
    _leve(m); t='tube'; m.c(t,0,24,-32,8,3.6,124,'peint2'); [m.c(t,0,26,z,33,2.6,5,'peint2') for z in(-26,14,52,86)]; m.p(t,9,22,87,8,13,9,'peint2')
    # les deux missiles : ce sont les « bouchons », ils disparaissent au tir
    for s in(1,-1):
        b='bouchon_a' if s>0 else 'bouchon_b'; m.os(b,t,(s*9,34,-41)); x=s*9
        m.cyl(b,x,34,-8,6.4,98,'c:92,100,66','z',7,cle='corps_i'); m.cyl(b,x,34,88,5.2,5,'noir','z',6,'noir:rond',cle='tuy_i',des={'*':'fond'},avant=False)
        for i,(z0,r) in enumerate(((-20,5.9),(-31,4.9),(-41,3.6),(-49,2.1),(-54,.9))): m.cyl(b,x,34,z0,r,[12,11,10,8,5][i],'c:92,100,66' if i<3 else 'c:46,48,42','z',6,cle=f'nez_i{i}')
        for z in(-10,30,70): m.cyl(b,x,34,z,6.6,1.2,'noir','z',7,cle='bague_i')
        for a in(45.,135.,225.,315.): m.c(b,x,40,70,.9,6,17,'c:66,72,48',(0,0,a),(x,34,78),cle='ail_i')
    _toits(m,20.6,47.4,-52,144,'peint',20.4,{'up':'trappe'}); mat43(m,15,-56,40,0); ventilo43(m,-12,51.6,-57); gyro(m,-15,49.8,-70); return m
def conteneur():
    m=Mod('tel_conteneur',2.,1024); essentiel(m,(0,26,92)); f='fixe'; _chassis8(m); CO='c:44,92,120'; CB='c:206,204,196'
    # tracteur routier banal : calandre droite, couchette, déflecteur
    m.c(f,0,17,-102,46,15,38,CB).c(f,0,32,-100,45.4,22,35,CB).c(f,0,54,-97,43,5,31,CB,(6.,0,0),(0,54,-70)).c(f,0,35,-101,40,14.6,1.2,'verre',des={'*':''}).c(f,0,19.6,-102.8,30,12,1.2,'noir',des={'north':'grille'}).c(f,0,12,-104,47,7,5,'noir')
    for s in(1,-1):
        m.c(f,s*18.4,20,-103,7,7,1.4,'noir',des={'north':'phare'},cle='phare').c(f,s*21.6,28.6,-102.4,2.6,2.4,1,'noir',des={'north':'feuorange'},cle='cligno').c(f,s*22.9,36,-95,.8,12,13,'verre',cle='vitre').c(f,s*23.2,19,-96,.6,30,16,CB,des={'east':'porte','west':'porte'}).c(f,s*26.4,37,-99,1.4,12,5,'noir',cle='retro').c(f,s*21,12.6,-92,6,1.4,12,'acier',des={'up':'larme'},cle='marche')
        m.cyl(f,s*20,26,-62,2.4,34,'chrome','y',5,'noir:rond',cle='pot').c(f,s*17,59.4,-96,7,2.4,3,'noir',des={'north':'feuorange'},cle='gab')
        m.cyl(f,s*18.6,12.5,-22,5.8,22,'chrome','z',6,'chrome:rond',cle='res')
        # le conteneur : tôle ondulée, longerons, coins, portes au fond
        m.c(f,s*21.4,22.6,-50,1.6,29,146,CO,des={'*':'bobinex'},cle='tole').c(f,s*21.6,21,-51,3,3,148,'c:34,74,98',cle='longb').c(f,s*21.6,50.4,-51,3,2.6,148,'c:34,74,98',cle='longh')
        for z in(-51.4,94.4): m.c(f,s*21.6,20.6,z,3.8,33,3.8,'c:34,74,98',cle='coin')
        m.c(f,s*10.6,23.6,96.8,20,27,1.4,CO,des={'south':'trappe'},cle='porte_c').p(f,s*0+6.4,23,98,1,28,1,'acier') if s>0 else m.c(f,s*10.6,23.6,96.8,20,27,1.4,CO,des={'south':'trappe'},cle='porte_c').p(f,14.6,23,98,1,28,1,'acier')
        for z,n in((33.5,0),(88,1)): verin(m,f"pied{n}{'d' if s>0 else 'g'}",s*20.4,7,z)
        for z in(18,53): m.c(f,s*20,6,z+13.4,9,14,.6,'noir')
    m.c(f,0,20.6,-51,43,2,148,'noir').c(f,0,22.6,-51,41,29,1.6,CO,des={'north':'bobinex'}); _feux(m,18.6,97,14); m.c(f,0,12,94,46,5,2.4,'noir',des={'south':'danger'})
    _leve(m); t='tube'
    for s in(1,-1):
        x=s*9; m.cyl(t,x,36,-40,7.,134,'peint','z',6,'peint:rond',des={'*':'cercle'},avant=False)
        for z in(-38,-8,22,52,86): m.cyl(t,x,36,z,7.7,3,'peint2','z',6,cle='bague')
        b='bouchon_a' if s>0 else 'bouchon_b'; m.os(b,t,(x,36,-41)); m.cyl(b,x,36,-42.6,7.5,3,'c:214,160,44','z',6,'c:214,160,44:rond',cle='bouchon',des={'*':'fond'},arriere=False)
    for z in(-24,18,64): m.c(t,0,27,z,31,3,6,'peint2').c(t,0,31,z+1,6,8,4,'peint2')
    _toits(m,21.6,53.4,-50,146,CO,21.4,{'up':'bobinex'}); mat43(m,15,-56,42,0); ventilo43(m,-14,59.6,-86); gyro(m,-15,50,-58); return m
def yars():
    m=Mod('tel_yars',1.6,1024); essentiel(m,(0,28,126)); f='fixe'
    m.p(f,10,14,-132,5,9,268,'peint2').c(f,0,15.5,-126,16,3,256,'noir'); [m.c(f,0,15,z,24,6,3,'noir') for z in range(-120,130,26)]
    m.c(f,0,23,-86,52,2.2,222,'peint2',des={'up':'larme'}).p(f,26.4,20,-86,1.2,5.4,222,'peint2'); ax=(-116,-90,-52,-25,12,39,75,102); roues(m,21.4,ax,12.2,9.6)
    for z in ax: m.cyl(f,-17,12.2,z,3.8,34,'noir','x',4,cle='essieu').c(f,0,9,z-4,10,8,8,'noir')
    # cabine basse et large, sous le tube : six vitres, nez arrondi
    m.c(f,0,19,-146,55,8,60,'peint',des={'east':'txt=801,.03,.30,1','west':'txt=801,.86,.30,1'}).c(f,0,26.8,-142,54,7,54,'peint').c(f,0,20,-149,50,6,4,'peint2').c(f,0,26.6,-146,53,9,3,'peint',(-38.,0,0),(0,26.6,-144.6))
    for s in(1,-1):
        for q in(0,1): m.c(f,s*(6.6+q*12.6),27.4,-146.6,11.4,6.6,1,'verre',(-38.,0,0),(s*(6.6+q*12.6),26.6,-144.6),sans='s')
        for z,l in((-137,13),(-121,12)): m.c(f,s*27.2,27.4,z,.7,5.4,l,'verre'); m.c(f,s*27.6,19.4,z-1,.5,7.6,l+2,'peint',des={'east':'porte','west':'porte'})
        m.c(f,s*20,20.6,-150,8,5,1.4,'noir',des={'north':'phare'},cle='phare').c(f,s*26,20.6,-147,3,3,1,'noir',des={'north':'feuorange'},cle='cligno').c(f,s*31,27,-142,1.2,8,5,'noir',cle='retro').c(f,s*29,33.8,-140.6,4,1,1,'noir')
        # flancs : longs caissons lisses, prises d'air, bouteilles
        for z,l in((-78,20),(-10,16),(54,14)): m.c(f,s*21.6,6.6,z,10.6,16,l,'peint2',des={'east':'trappe','west':'trappe'})
        m.c(f,s*21.4,25.2,-84,12,12,60,'peint',des={'east':'grille','west':'grille','up':'trappe'}).c(f,s*21.4,25.2,-20,12,7,132,'peint',des={'east':'trappe','west':'trappe','up':'larme'})
        for z in(-18,8,34): m.cyl(f,s*24,35,z,2.6,20,'c:120,34,28','z',5,'c:120,34,28:rond',cle='bout')
        for z,n in((-67,0),(120,1)): verin(m,f"pied{n}{'d' if s>0 else 'g'}",s*23.5,8,z)
    m.c(f,0,13,-150,56,7,5,'noir').c(f,0,13,134,53,7,2.6,'peint2',des={'south':'danger'}).c(f,0,11,136,6,7,3,'acier').p(f,8,22,120,6,12,13,'peint2',des={'east':'trappe','west':'trappe'}).cyl(f,-12,28,126,3.6,24,'acier','x',5,'acier:rond'); _feux(m,20,135.8,20)
    [m.c(f,0,25,z,30,6,6,'peint2').p(f,14,29,z,6,5,6,'noir') for z in(-60,-4,50,92)]
    m.os('bras','racine',(0,26,58)); m.p('bras',18.5,23,30,5,6,28,'peint2'); m.os('tige','bras',(0,26,58)); m.p('tige',18.5,24.2,28,3.4,3.8,28,'chrome')
    # le grand tube : trois tronçons, frettes serrées à l'arrière, câbles et nez bombé
    t='tube'; m.cyl(t,0,47,-150,13.4,118,'peint','z',9,'peint:rond',avant=False).cyl(t,0,47,-34,14.6,164,'peint','z',9,'peint:rond')
    for z in(-146,-118,-90,-62): m.cyl(t,0,47,z,14.2,3,'peint2','z',9,cle='frette1')
    for z in range(-30,128,14): m.cyl(t,0,47,z,15.3,3.4,'peint2','z',9,cle='frette2')
    m.c(t,0,60.6,-140,5,3,256,'peint2').p(t,9,58.4,-136,1.6,1.6,250,'gaine',(0,0,0),(9,59,0)).p(t,14.8,43,-24,1.2,7,46,'noir',des={'*':'txt=RS-24,.05,.2,1'}).p(t,12,28,118,9,18,12,'peint2')
    for z in(-54,2,56): m.c(t,0,30,z,34,3.4,7,'peint2')
    m.os('bouchon_a',t,(0,47,-151)); 
    for i,(z,r,l) in enumerate(((-154,13.8,5),(-159,11.6,5),(-163,8,4),(-166,4,3))): m.cyl('bouchon_a',0,47,z,r,l,'peint2','z',9,'peint2:rond',cle=f'nezy{i}',arriere=False)
    mat43(m,-20,-74,38,0); ventilo43(m,20,38,-70); gyro(m,21,37.4,-96); return m
def pompe():
    """Chevalet de pompage : quatre pieds, un balancier qui bascule, un contrepoids qui tourne, une tige qui plonge"""
    m=Mod('pompe',4.,512); m.os('racine').os('fixe','racine'); f='fixe'; J='c:206,150,40'
    m.c(f,0,0,-20,18,2,46,'c:120,122,118',des={'up':'larme'}).c(f,0,2,-19,3.4,2,44,'peint2').p(f,7.4,2,-19,2,2,44,'peint2')
    for s in(1,-1): m.c(f,s*5,2,-7,1.8,31,1.8,J,(0,0,-s*7.5),(s*5,2,-6)).c(f,s*5,2,5,1.8,31,1.8,J,(0,0,-s*7.5),(s*5,2,6)) ; 
    for y in(10,20): m.c(f,0,y,-7,10-y*.1,1.2,1.2,J).c(f,0,y,5.4,10-y*.1,1.2,1.2,J).p(f,4.2-y*.1,y,-6,1,1.2,12,J)
    m.c(f,0,31,-3.4,5,2.6,6.8,'acier').cyl(f,-3.4,34,0,1.3,6.8,'acier','x',5,'acier:rond')
    m.c(f,3.8,4,17,5.4,6,7,'peint2',des={'east':'grille','south':'trappe'}).c(f,-2.6,4,14,7,8.6,8,'c:70,74,74',des={'west':'trappe','up':'larme'}).cyl(f,3.8,10,20,.8,5,'noir','y',4,'noir:rond')
    m.cyl(f,0,2,-17,2.4,5,'acier','y',6,'acier:rond').cyl(f,0,7,-17,1.5,4,'c:150,34,28','y',6,'noir:rond').c(f,3.4,4,-18,6,1.6,1.6,'c:150,34,28').cyl(f,7,2,-17,1.6,4.4,'c:150,34,28','y',5,'c:150,34,28:rond')
    m.os('balancier','racine',(0,34,0)); b='balancier'; m.c(b,0,33.4,-19,2.8,3.4,40,J,des={'east':'txt=ARS,.40,.18,1','west':'txt=ARS,.44,.18,1'}).c(b,0,36.6,-18,1.2,.8,38,J)
    # tête de cheval : l'arc où passe le câble
    for i,(z,y,h) in enumerate(((-20.6,29.4,11.4),(-22.2,30.2,9.6),(-23.4,31.6,6.8))): m.c(b,0,y,z,2.4,h,2,'c:176,122,30')
    m.c(b,0,31.6,18,6,1.8,2,'acier')
    m.os('manivelle','racine',(0,12,18)); 
    for s in(1,-1): m.c('manivelle',s*7.4,10.8,17-1,1.6,2.4,11.4,'acier').cyl('manivelle',s*7.4-1.2,12,25,4.6,2.4,'c:58,62,62','x',6,'c:58,62,62:rond')
    m.cyl('manivelle',-8,12,18,1.3,16,'acier','x',5)
    m.os('bielles','racine',(0,32,19)); m.p('bielles',5.2,12,18.4,1,20,1.2,'acier')
    m.os('tige','racine',(0,28,-22.6)); m.c('tige',0,9,-17.4,.7,22,.7,'chrome')
    m.os('flamme','racine',(0,0,0)); return m
if __name__=='__main__':
    for g in(iskander,conteneur,yars,pompe): m=g(); print(m.n,sum(len(b['cubes']) for b in m.B.values()),'cubes')
