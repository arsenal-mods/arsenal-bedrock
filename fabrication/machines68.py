"""v68 : les cinq machines à poser. Chacune a une pièce qui bouge quand elle travaille, et un voyant : vert, orange, rouge."""
import math
from camions40 import Mod
def _socle(nom,l=30,p=30):
    m=Mod(nom,5.,1024); m.pous=.45; m.os('racine').os('fixe','racine'); f='fixe'
    m.c(f,0,0,-p/2,l,2,p,'c:112,114,110',des={'up':'larme'}).c(f,0,0,-p/2-.4,l+.8,1,p+.8,'c:84,86,84')
    for s in(1,-1):
        for t in(1,-1): m.c(f,s*(l/2-2),2,t*(p/2-2)-1,2.4,.7,2,'acier',cle='boulon')
    return m
def _voyant(m,x,y,z):
    m.c('fixe',x,y-7,z-.5,1,7,1,'noir').c('fixe',x,y-.5,z-1.4,2.8,.7,2.8,'noir')
    for b,c in(('voy_v','70,230,110'),('voy_o','255,160,50'),('voy_r','235,60,40')): m.os(b,'fixe',(x,y,z)); m.cyl(b,x,y,z,1.2,2.6,'c:'+c,'y',4,cle=b,des={'*':'led='+c})
def _armoire(m,x,z,h=13,face='north'):
    m.c('fixe',x,2,z,7,h,5,'peint2',des={'north':'trappe','south':'trappe'}).c('fixe',x,2+h,z-.5,7.8,1,6,'noir')
    zz=z-.3 if face=='north' else z+5.1; m.c('fixe',x-1.4,2+h-5,zz,3,3,.3,'noir',des={face:'ecran=1'},cle='ecr').c('fixe',x+1.8,2+h-4,zz,1.6,1.6,.3,'c:228,228,216',des={face:'cadran'},cle='cad')
J='c:206,150,40'
def foreuse():
    m=_socle('mach_foreuse'); f='fixe'
    for s in(1,-1):
        for t in(1,-1): m.c(f,s*8,2,t*8-1,2.2,38,2.2,J,(t*6.5,0,-s*6.5),(s*8,2,t*8))
    for y,r in((12,14.6),(23,12.),(34,9.6)):
        for s in(1,-1): m.c(f,s*(r/2),y,-r/2,1.3,1.3,r,J).c(f,0,y,s*(r/2)-.6,r,1.3,1.3,J)
    for y,r in((13,13.6),(24,11.2)):
        for s in(1,-1): m.c(f,0,y,s*r/2-.3,.8,13,.7,J,(0,0,34.),(0,y+5,s*r/2)).c(f,0,y,s*r/2-.3,.8,13,.7,J,(0,0,-34.),(0,y+5,s*r/2))
    m.c(f,0,38,-5.5,11,2.4,11,'peint2',des={'up':'larme'}).c(f,0,40.4,-3.5,7,6.4,7,'peint',des={'north':'grille','south':'grille'}).cyl(f,0,46.8,0,2.2,1.6,'noir','y',5,'noir:rond')
    m.os('mobile','racine',(0,30,0)); b='mobile'; m.c(b,0,25,-3,8,5,6,'peint2',des={'*':'vis'}); m.os('rot',b,(0,20,0)); r='rot'; m.cyl(r,0,6,0,1.2,20,'chrome','y',5)
    for i in range(9): m.c(r,0,4+i*2,-3.4,1.5,.8,6.8,'acier',(0,i*40.,18.),(0,4+i*2,0),cle='vis_f')
    m.cyl(r,0,1.4,0,2.4,3,'c:70,72,74','y',5,'noir:rond').cyl(f,0,2,0,5.4,1.4,'c:96,78,58','y',7,'c:96,78,58:rond')
    # goulotte et godet de minerai
    m.c(f,10,7,-3,12,1,6,'acier',(0,0,-24.),(6,8,0)).c(f,10,8,-3.4,12,2,.7,'acier',(0,0,-24.),(6,8,0)).c(f,10,8,2.7,12,2,.7,'acier',(0,0,-24.),(6,8,0)).c(f,17.5,0,-5,8,5,10,'peint2',des={'*':'vis'}).c(f,17.5,4.6,-4.2,6.6,1.4,8.4,'c:104,84,70').c(f,16.6,5.6,-2,3,1.4,3,'c:150,120,100').c(f,18.6,5.4,1,2.4,1.6,2.4,'c:126,104,92')
    _armoire(m,-10.6,-14.2,12); _voyant(m,-10.6,22,-11.6); return m
def generatrice():
    m=_socle('mach_generatrice',26,34); f='fixe'
    m.p(f,9,2,-13,2,2,26,'noir').c(f,0,4,-13,20,15,24,'peint',des={'east':'trappe','west':'trappe'}).c(f,0,19,-13.6,21,1.4,25.2,'peint2',des={'up':'larme'}).c(f,0,5,10.4,18,13,2.4,'noir',des={'south':'grille'})
    for s in(1,-1): m.c(f,s*10.2,6,-10,.6,9,8,'noir',des={'east':'grille','west':'grille'},cle='ouie'); m.c(f,s*10.3,7,2,.5,6,6,'c:206,160,40',des={'*':'danger'},cle='dang')
    m.os('rot','racine',(0,11.4,13.8)); 
    for a in range(5): m.c('rot',0,11.4,13.4,2.6,5.8,.5,'acier',(0,0,a*72.),(0,11.4,13.8),cle='palf')
    m.cyl('rot',0,11.4,13.2,1.3,1.2,'c:160,40,34','z',5,'c:160,40,34:rond'); m.cyl(f,0,11.4,14.6,6.4,.6,'noir','z',8,cle='anneau').c(f,0,11,14.8,12.6,.6,.5,'noir').c(f,0,5.2,14.8,.6,12.6,.5,'noir')
    m.cyl(f,-6,20.4,-6,1.6,11,'c:72,64,56','y',6,'noir:rond').c(f,-6,31,-7.2,3.6,.6,3,'c:60,54,48',(18.,0,0),(-6,31,-8)).cyl(f,4,21.6,-4,3,9,'peint2','z',6,'peint2:rond').cyl(f,4,20.4,-9,1.4,3.6,'c:150,34,28','y',5,'c:150,34,28:rond')
    m.c(f,0,5,-13.8,14,11,1,'peint2',des={'north':'trappe'}).c(f,-3.6,11,-14.2,5,3.4,.4,'noir',des={'north':'ecran=0'},cle='ecr').p(f,0+3.4,11.2,-14.2,2.4,2.4,.4,'c:228,228,216',des={'north':'cadran'},cle='cad') if False else m.c(f,0,5,-13.8,14,11,1,'peint2',des={'north':'trappe'}).c(f,-3.6,11,-14.2,5,3.4,.4,'noir',des={'north':'ecran=0'},cle='ecr').c(f,3.2,11.2,-14.2,2.6,2.6,.4,'c:228,228,216',des={'north':'cadran'},cle='cad')
    for x,c in((-4,'70,70,72'),(-1.6,'150,40,34'),(.8,'40,70,140')): m.cyl(f,x,6.4,-17,.6,4,'c:'+c,'z',4,cle='prise'+c[:2])
    _voyant(m,8,27,-10); return m
def raffinerie():
    m=_socle('mach_raffinerie',32,28); f='fixe'
    m.cyl(f,-8,2,2,6.2,34,'c:176,180,178','y',9,'c:176,180,178:rond',cle='col'); 
    for y in(8,18,28): m.cyl(f,-8,y,2,6.7,1.4,'acier','y',9,'acier:rond',cle='cer')
    m.cyl(f,-8,36,2,4.2,2.4,'c:160,164,162','y',8,'c:160,164,162:rond').cyl(f,-8,38,2,1.2,5,'acier','y',5)
    m.cyl(f,6,2,5,4.6,22,'c:190,192,186','y',8,'c:190,192,186:rond',cle='col2').cyl(f,6,12,5,5,1.4,'c:170,44,36','y',8,'c:170,44,36:rond').cyl(f,6,24,5,3,1.8,'acier','y',6,'acier:rond')
    # tuyaux
    m.cyl(f,-8,40.4,2,1.1,14,'c:206,150,40','x',5).cyl(f,6,26,2,1.1,15.5,'c:206,150,40','y',5).cyl(f,-2,9,2,1.,8,'c:60,110,150','x',5).cyl(f,-2,21,2,1.,8,'c:60,110,150','x',5).cyl(f,12.5,4,-1,1.1,13,'c:170,44,36','y',5).cyl(f,6,16.4,-1,1.1,7,'c:170,44,36','x',5)
    # échelle et passerelle
    m.p(f,0,0,0,0,0,0,'noir') if False else None
    for s in(1,-1): m.c(f,-8+s*1.8,2,-5.6,.6,30,.6,'acier')
    for i in range(11): m.c(f,-8,4+i*2.6,-5.6,3.6,.5,.5,'acier')
    m.c(f,-8,30,-8,13,.8,5,'noir',des={'up':'larme'}).c(f,-8,34.6,-8.2,13,.5,.5,J).c(f,-14.2,31,-8,.5,4,.5,J).c(f,-1.8,31,-8,.5,4,.5,J)
    m.os('rot','racine',(6,9,-3.4)); 
    for a in range(6): m.c('rot',6,12.,-3.8,3.8,.8,.8,'c:190,44,36',(0,0,a*60.),(6,9,-3.4),cle='vol')
    m.c('rot',6,8.6,-3.8,6.6,.8,.6,'c:150,34,28').c('rot',6,5.8,-3.8,.8,6.6,.6,'c:150,34,28').cyl(f,6,9,-3.4,.7,6,'acier','z',4)
    m.os('mobile','racine',(0,2,0)); m.cyl('mobile',12.5,17,-1,1.7,2.4,'chrome','y',5,'chrome:rond')
    for z in(-9,-4.4): m.cyl(f,12,2,z-1.6,2.1,6.4,'c:170,44,36','y',6,'c:120,30,26:rond',cle='fut')
    _armoire(m,-1,-13,11); _voyant(m,4.6,21,-11); return m
def presse():
    m=_socle('mach_presse',34,24); f='fixe'
    m.c(f,-5,2,-6,16,6,14,'peint2',des={'north':'trappe'}).c(f,-5,8,-5,13,2,12,'acier'); 
    for s in(1,-1): m.c(f,-5+s*6.6,8,-4,2.6,24,10,'peint',des={'east':'trappe','west':'trappe'}).cyl(f,-5+s*3.8,10,-2.6,.8,19,'chrome','y',5)
    m.c(f,-5,30,-5.4,17,7,13,'peint',des={'north':'txt=ARSENAL,.10,.36,1'}).cyl(f,-5,37,1,3.6,3.4,'noir','y',7,'noir:rond').c(f,-5,28.6,-6,17.4,1.6,1,'noir',des={'north':'danger'})
    m.os('mobile','racine',(-5,24,1)); b='mobile'; m.c(b,-5,21,-3.6,10.6,4.4,8.6,'peint2',des={'*':'vis'}).cyl(b,-5,25,1,2.,8,'chrome','y',6).c(b,-5,18.6,-2,6,2.4,5.4,'acier')
    # tapis et cartouches
    m.c(f,9.6,8,-3.4,16,2,7,'noir').p(f,0,0,0,0,0,0,'noir') if False else m.c(f,9.6,8,-3.4,16,2,7,'noir'); m.c(f,9.6,10,-3.8,16,1.2,.7,'c:206,150,40').c(f,9.6,10,3.1,16,1.2,.7,'c:206,150,40'); [m.c(f,x,2,z,1.4,6,1.4,'acier') for x in(5,15.6) for z in(-3,1.8)]
    m.cyl(f,16.8,9,-3.2,1.4,6.6,'acier','z',5,'acier:rond')
    m.os('tapis','racine',(0,10,0)); 
    for i in range(5):
        for z in(-1.8,.0,1.8): m.cyl('tapis',3.4+i*2.7,10.,z,.55,2.,'c:200,160,70','y',4,cle='lai').cyl('tapis',3.4+i*2.7,12.,z,.4,1.1,'c:150,90,60','y',4,cle='cui')
    m.c(f,14,2,5,9,6,6,'c:86,80,58',des={'*':'vis'}).c(f,14,8,5,9.4,.8,6.4,'c:66,62,46'); m.os('rot','racine',(-14.2,16,1)); m.cyl('rot',-15.4,16,1,5.4,1.6,'c:70,74,76','x',8,'jante:rond',cle='vola')
    _voyant(m,2.2,44,-2); return m
def export():
    m=_socle('mach_export',36,30); f='fixe'
    # quai, caisses, potence tournante avec son palan
    m.c(f,-4,2,-13,26,4,26,'c:140,138,130',des={'north':'danger','south':'danger','up':'larme'}).c(f,11.4,2,-13,4.6,2,26,'c:140,138,130')
    for x,y,z,w,h,c in((-12,6,-10,8,7,'c:128,98,60'),(-12,13,-9.4,7,6,'c:86,96,60'),(-12,6,0,9,8,'c:86,96,60'),(-3.4,6,6,8,6,'c:128,98,60')): m.c(f,x,y,z,w,h,w,c,des={'*':'trappe'})
    m.cyl(f,2,6,-4,2.6,4,'noir','y',7,'acier:rond'); m.os('rot','racine',(2,10,-4)); r='rot'; m.c(r,2,10,-5.6,3.2,24,3.2,J).c(r,2,31,-6.6,3.6,3.4,28,J,des={'east':'txt=2T,.70,.2,1','west':'txt=2T,.14,.2,1'}).c(r,2,24,-3.4,1.6,13,1.6,J,(-52.,0,0),(2,24,-3)).c(r,2,29,-11,6,6.6,5,'peint2',des={'north':'grille'}).cyl(r,-.4,35.4,-1,1.8,4.8,'noir','x',6,'noir:rond')
    m.os('mobile',r,(2,31,17)); b='mobile'; m.c(b,2,15,16.8,.5,16.4,.5,'noir').c(b,2,13,15.8,1.8,2.4,2.4,'c:206,160,40').c(b,2,5.6,13,8,6.6,8,'c:86,96,60',des={'*':'trappe'}).c(b,2,12.2,13.4,.4,2.6,7,'noir',(0,45.,0),(2,12.2,17)).c(b,2,12.2,13.4,.4,2.6,7,'noir',(0,-45.,0),(2,12.2,17))
    _armoire(m,-1,-15,9) if False else m.c(f,12,4,-11,5,11,4,'peint2',des={'north':'ecran=2','south':'trappe'}); _voyant(m,12,23,-9); return m
TOUTES={'foreuse':foreuse,'generatrice':generatrice,'raffinerie':raffinerie,'presse':presse,'export':export}
