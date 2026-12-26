"""v44 : pièces d'artillerie à taille réelle (16 unités = 1 mètre, l'avant regarde -z)."""
import math,json,sys,numpy as np
import chars44 as K
from chars44 import *
C.LIV.update({'olivedrab':((92,98,72),(84,90,66),(100,106,80),(134,122,94)),'horizon':((112,126,136),(102,116,126),(120,134,142),(132,122,100)),'soviet':((80,88,56),(72,80,50),(88,96,62),(124,112,84)),'feldgrau':((104,110,98),(94,100,90),(112,118,104),(128,118,96)),'coree':((82,92,66),(104,84,58),(40,46,40),(126,114,88)),'russe2':((92,98,70),(136,122,84),(44,50,42),(126,114,88))})
K.NET.update({'coree':(.55,.62),'russe2':(.57,.62)})
def pneus(m,xs,zs,r,l,jumele=False):
    for i,z in enumerate(zs):
        for s,c in((1,'d'),(-1,'g')):
            b=f'roue{i}{c}'; m.os(b,'racine',(s*xs,r,z)); m.cyl(b,s*xs-l/2,r,z,r,l,'pneu','x',8,cle='pn'); m.c(b,s*xs,0,z-r,l+.06,2*r,2*r,'jante',sans='nsud'+('w' if s>0 else 'e'),cle='jt'); m.cyl(b,s*(xs+l*.42)-1,r,z,r*.26,2.4,'peint2','x',4,'peint2:rond',cle='my')
            for a in range(8): m.c(b,s*xs,r-.9,z-r-.25,l*.98,1.8,.5,'pneu',(a*45.,0,0),(s*xs,r,z),sans='ud',cle='cr')
        m.cyl('caisse',-xs+l/2,r,z,2.2,2*xs-l,'noir','x',4,cle='es'); m.c('caisse',0,r-3,z-4,9,7,8,'noir')
def chassis(m,W,zf,zr,y):
    c='caisse'; m.p(c,8,y,zf,3.6,7,zr-zf,'peint2')
    for z in np.arange(zf+4,zr-3,22): m.c(c,0,y+1,z,20,5,3,'noir')
    m.c(c,0,y-1,zf-3,W-2,8,4,'peint2',des={'north':'tole'}).c(c,0,y-1,zr-2,W-4,6,2.4,'peint2',des={'south':'danger'})
    for s in(1,-1): m.c(c,s*(W/2-5),y+1,zr+.2,4.6,3.4,1,'noir',des={'south':'feu'},cle='fr').c(c,s*(W/2-10),y+1,zr+.2,4,3.4,1,'noir',des={'south':'feuorange'},cle='fo')
def cabine(m,W,zf,L,y,h,pente=12.,portes=2,blinde=False,museau=0.):
    '''cabine avancée ou à museau ; vitres, portes, rétroviseurs, phares, marchepieds'''
    c='caisse'; z0=zf+museau; hb=h*.46
    m.c(c,0,y,z0,W,hb,L,'peint',des={'east':'tole','west':'tole','north':'tole','south':'trappe'}).c(c,0,y+hb,z0+h*.54*math.tan(math.radians(pente)),W-1.4,h-hb,L-h*.54*math.tan(math.radians(pente)),'peint',des={'south':'tole'}).c(c,0,y+h,z0+6,W-3,1.4,L-7,'peint',des={'up':'trappe'})
    hv=(h-hb)/math.cos(math.radians(pente)); m.c(c,0,y+hb,z0-.6,W-1.4,hv,1.2,'peint',(-pente,0,0),(0,y+hb,z0))
    for s in(1,-1):
        m.c(c,s*(W*.24),y+hb+2,z0-1.1,W*.42,hv-4.4,.8,'verre',(-pente,0,0),(0,y+hb,z0),sans='s',cle='pb')
        l=L/portes
        for i in range(portes):
            zz=z0+l*i+3; m.c(c,s*(W/2+.1),y+1.5,zz,.7,hb-1.5,l-4,'peint',des={'east':'porte','west':'porte'},cle='pt'); m.c(c,s*(W/2-.5),y+hb+2,zz+(2 if i==0 else 0),.8,h-hb-5,l-(7 if i==0 else 5),'verre',cle=f'vi{min(i,1)}')
            m.c(c,s*(W/2-2.6),y-5,zz+2,5,1.2,l-8,'acier',des={'up':'larme'},cle='mp')
        m.c(c,s*(W/2+2.6),y+hb+3,z0+1,1.2,8.6,4.4,'noir',cle='rt').c(c,s*(W/2+1.2),y+hb+10,z0+2,3,.8,.8,'noir')
        m.c(c,s*(W/2-6),y+2.6,zf-.8,7,5,1.4,'noir',des={'north':'phare'},cle='pha').c(c,s*(W/2-1.8),y+3,zf-.7,2.6,4,1.2,'noir',des={'north':'feuorange'},cle='cli')
        m.c(c,s*W*.3,y+h+1.4,z0+8,5,2.6,2.6,'noir',des={'north':'phare'},cle='phh')
        m.c(c,s*(W*.24),y+hb+1.4,z0-2.2,.5,hv*.7,.5,'noir',(-pente,0,s*18),cle='es2')
    m.c(c,0,y+2,zf-.9,W*.42,6.6,1.2,'noir',des={'north':'grille'})
    if museau: m.c(c,0,y,zf,W*.62,hb+1,museau+1,'peint',des={'up':'trappe','north':'grille','east':'grille','west':'grille'}); [m.c(c,s*W*.40,y-2,zf-1,W*.2,6,museau+6,'peint2',cle='ail') for s in(1,-1)]
    m.c(c,0,y-6,zf-4,W+1,6.4,4,'peint2',des={'north':'tole'}).p(c,W*.3,y-4.6,zf-5.4,3,3,1.8,'rouge')
    gyro_(m,W*.28,y+h+1.4,z0+L*.6); m.ant(c,-W*.4,y+h+1,z0+L-5,30); trappe_(m,c,-W*.12,y+h+1.4,z0+L*.55)
def trappe_(m,b,x,y,z,r=5.6): m.trap(b,x,y,z,r)
def gyro_(m,x,y,z): m.os('lampe_a','racine',(x,y,z)); m.c('lampe_a',x,y+.8,z-1.5,3,3.2,3,'noir',des={'*':'feuorange'}); m.c('caisse',x,y,z-2,4,1,4,'noir')
def tubeart(m,L,r,y,z,frein='double',evac=0.,pere='tourelle',berceau=True,rec=True,gaine='peint',tr=1.25):
    '''canon d'artillerie : berceau, frein et récupérateur au-dessus et dessous, frein de bouche à fenêtres'''
    m.os('canon',pere,(0,y,z)); m.os('recul','canon',(0,y,z)); b='recul'; n=7; seg=max(3,int(L//22)); l=(L-8)/seg
    for i in range(seg): m.cyl(b,0,y,z-8-l*(i+1),r*(1.12-.3*i/seg),l+.05,gaine,'z',n); m.cyl(b,0,y,z-8-l*(i+1),r*(1.2-.3*i/seg),1.2,'peint2','z',n,cle=f'bg{i}')
    m.cyl(b,0,y,z-10,r*1.5,14,'peint2','z',n,'acier:rond')
    if evac: m.cyl(b,0,y,z-L*evac,r*1.6,16,gaine,'z',n,gaine+':rond')
    f=z-L
    if frein=='double': m.c(b,0,y-r*1.15,f-13,r*3.,r*2.3,4.6,'acier',des={'*':'vis'}).c(b,0,y-r*1.15,f-6,r*3.,r*2.3,4.6,'acier',des={'*':'vis'}).cyl(b,0,y,f-14,r*.95,16,'acier','z',n,'acier:rond').cyl(b,0,y,f-14.1,r*.66,.6,'noir','z',5,'noir:rond')
    elif frein=='fentes':
        m.cyl(b,0,y,f-20,r*1.3,20,'acier','z',n,'acier:rond'); m.cyl(b,0,y,f-20.1,r*.7,.6,'noir','z',5,'noir:rond')
        for i in range(5):
            for s in(1,-1): m.c(b,s*r*1.2,y-r*.62,f-18+i*3.6,.9,r*1.25,1.9,'noir',cle='fen')
    else: m.cyl(b,0,y,f-2,r*.98,5,'acier','z',n,'acier:rond'); m.cyl(b,0,y,f-2.1,r*.66,.6,'noir','z',5,'noir:rond')
    m.c(b,0,y-r*1.7,z+3,r*3.6,r*3.4,11,'acier',des={'*':'vis','south':'trappe'}); m.os('culasse',b,(r*1.8,y,z+14)); m.c('culasse',0,y-r*1.3,z+13.6,r*2.6,r*2.6,2.6,'acier',des={'south':'fond'}).c('culasse',r*1.9,y,z+13,1,1,5,'acier')
    if berceau:
        q='canon'; lb=L*.34
        for s in(1,-1): m.c(q,s*r*1.55,y-r*1.6,z-lb,1.6,r*2.2,lb+8,'peint',des={'east':'tole','west':'tole'})
        m.c(q,0,y-r*2.1,z-lb,r*3.2,1.8,lb+8,'peint',des={'down':'trappe'})
        if rec: m.p(q,r*.9,y+r*1.5,z-lb*.9,.1,.1,.1,'noir'); [m.cyl(q,s*r*1.05,y+r*1.95,z-lb*.92,r*.62,lb*.92+6,'peint2','z',5,'chrome:rond',cle='rcp') for s in(1,-1)]; m.c(q,0,y+r*1.2,z-lb*.92,r*3.4,r*1.5,2.4,'peint2').c(q,0,y+r*1.2,z-2,r*3.4,r*1.5,2.4,'peint2')
def tourelle_(m,W,y,h,z0,z1,av=8.,ar=0.,inc=0.,liv=None,des='tole'):
    '''tourelle caissonnée à flancs inclinés : pans avant fuyants, toit antidérapant'''
    t='tourelle'; L=z1-z0; m.c(t,0,y,z0+av,W,h,L-av-ar,'peint',des={'east':des,'west':des,'south':'trappe','north':'tole','up':'antid|tole'})
    if av: lg=math.hypot(av,h); an=math.degrees(math.atan2(av,h)); m.c(t,0,y,z0-.0,W-.2,lg,2.4,'peint',(-an,0,0),(0,y,z0),des={'north':'tole'}); [m.c(t,0,y,z0+av*(i+.4)/5,W-.4,h*(i+.6)/5,av/5+.4,'peint',sans='u') for i in range(5)]
    if ar: m.c(t,0,y+3,z1-ar,W-6,h-3,ar,'peint',des={'south':'trappe','east':des,'west':des})
def tubes_(m,b,x0,y0,z,nx,ny,p,r,L,prefix,groupe,mat='peint2',ogive='c:120,116,86',carre=False,long_=None):
    '''faisceau de tubes ; les têtes de roquettes sont rangées par groupes qui disparaissent en tirant'''
    k=0
    for j in range(ny):
        for i in range(nx):
            x=x0+(i-(nx-1)/2)*p; y=y0+j*p; m.cyl(b,x,y,z,r,L,mat,'z',4 if nx*ny>16 else 6,'noir:rond',cle='tb')
            g=f'{prefix}{k//groupe}'; 
            if g not in m.B: m.os(g,b)
            m.cyl(g,x,y,z-1.4,r*.72,4,ogive,'z',3 if nx*ny>16 else 5,ogive+':rond',cle='og',arriere=False); m.cyl(g,x,y,z-3,r*.4,2,'acier','z',3,cle='og2'); k+=1
    return k
# ================================================================ AUTOMOTEURS CHENILLÉS
def beche(m,W,zr,y=10.): m.os('beche','racine',(0,y,zr)); m.c('beche',0,y-3,zr,W*.86,16,3.,'peint2',des={'south':'tole|danger' if 0 else 'tole'}).c('beche',0,y-5,zr+.4,W*.86,2.4,4.4,'acier'); m.p('beche',W*.3,y,zr-6,3,3.4,8,'acier')
def pzh2000():
    m=base('pzh2000','otan',31,26); train(m,56,8.8,[-42,-24,-6,12,30,46],5.6,(-56,10,5),(60,10,4.8)); coque(m,56,8.8,-62,66,27,(-64,15),-38); jupes(m,56,-50,58,13,24,6,'jupe',1.4,bas=3); m.phares(23,24,-55); moteur(m,56,27,-36,-12); m.cable('caisse',22,28.4,-34,50)
    tourelle_(m,56,28,24,-14,66,10,8); t='tourelle'
    for s in(1,-1): bloc(m,s*28.6,31,2,2.4,17,16,'trappe'); bloc(m,s*28.6,31,20,2.4,17,16,'trappe'); bloc(m,s*28.6,31,38,2.4,17,18,'grille'); m.fumi(t,s*26,42,-9,s,4,1); m.panier(t,s*17,36,66,16,10,7)
    m.trap(t,-14,52,14,7); m.trap(t,14,52,18,7); m.couronne(t,-14,52,14,7,6); m.mg(t,14,54,10,20,False); m.peri(t,15,52,-2,0,7); m.ant(t,-24,52,54,44); m.ant(t,24,52,54,44); bloc(m,0,52,34,30,3,22,'era2'); m.c(t,0,32,66.2,16,16,1.4,'peint2',des={'south':'porte'})
    tubeart(m,129,3.,41,-6,'fentes',.5); m.c('canon',0,33,-14,24,17,12,'peint',des={'north':'tole','east':'tole','west':'tole'}); beche(m,50,67); m.c('caisse',0,26,-58,4,14,3,'acier'); return m
def m109():
    m=base('m109','hiver',30,22); train(m,50,6.4,[-40,-24,-8,8,24,38],5.2,(-52,11,5),(50,10,4.6)); coque(m,50,6.4,-54,56,26,(-57,14),-30); m.phares(20,23,-47); moteur(m,50,26,-30,-10); [m.c('caisse',s*24.8,15,-44,1.2,6,92,'noir',des={'*':'caout'}) for s in(1,-1)]; m.c('caisse',0,24.6,-46,30,7,2,'peint2',(-28,0,0),des={'north':'tole'})
    tourelle_(m,50,27,22,-12,56,8,10); t='tourelle'
    for s in(1,-1): bloc(m,s*25.6,31,6,2.2,14,18,'porte'); bloc(m,s*25.8,33,28,3,12,18,'trappe'); m.panier(t,s*15,36,56,18,9,8); m.fumi(t,s*23,42,-8,s,4)
    m.trap(t,-13,49,16,7); m.couronne(t,-13,49,16,7,6); m.mg(t,-13,51,12,22,True); m.trap(t,13,49,18,6); m.peri(t,14,49,-1,0,8); m.ant(t,-22,49,50,46); m.sac(t,8,49,46,24); m.sac(t,-12,49,48,14,2.2)
    tubeart(m,97,2.8,38,-6,'double',.55); m.c('canon',0,31,-14,20,14,10,'peint',des={'north':'tole'}); beche(m,44,57); m.c('caisse',0,25,-54,3,15,3,'acier'); return m
def msta():
    m=base('msta','russe2',31,8); train(m,56,8.6,[-42,-26,-10,6,22,40],6.,(-56,11,4.8),(56,11,4.8)); coque(m,56,8.6,-60,62,25,(-64,16),-40); jupes(m,56,-50,52,14,22,5,'jupe',1.2,bas=4); m.phares(20,22,-54); moteur(m,56,25,38,60)
    tourelle_(m,56,26,23,-22,36,12,8); t='tourelle'
    for s in(1,-1): m.fumi(t,s*26,40,-12,s,3,2); bloc(m,s*28.8,30,-2,2.4,13,15,'trappe'); bloc(m,s*28.8,30,15,2.4,13,14,'porte'); m.cyl(t,s*22,43,34,3.4,16 if 0 else 14,'peint2','z',5,'peint2:rond',cle='bid')
    m.cyl(t,-15,49,6,8,5,'peint','y',7,'peint:rond'); m.trap(t,-15,54,6,6.4); m.mg(t,-15,55,1,24,True,True); m.trap(t,14,49,6,6); m.c(t,-15,50,-4,6,4,4,'noir',des={'north':'phare'}); m.c(t,16,49,-6,8,5,6,'peint2',des={'north':'optique'}); m.ant(t,22,49,30,46); bloc(m,0,49,20,26,3,14,'grille')
    tubeart(m,125,3.,39,-14,'double',.52); m.c('canon',0,31,-23,22,16,11,'peint',des={'north':'tole'}); m.c('caisse',0,24,-60,3.4,16,3,'acier'); m.c('caisse',0,8,-66,46,9,2,'acier',(-20,0,0),des={'north':'tole'}); return m
def k9():
    m=base('k9','coree',31,18); train(m,54,8.6,[-42,-25,-8,9,26,42],5.8,(-55,11,4.8),(56,10,4.8)); coque(m,54,8.6,-60,62,26,(-63,15),-36); jupes(m,54,-50,52,14,23,6,'jupe',1.2,bas=4); m.phares(21,23,-52); moteur(m,54,26,-34,-14)
    tourelle_(m,52,27,23,-16,62,16,10,des='tole'); t='tourelle'
    for s in(1,-1): bloc(m,s*26.8,31,8,2,15,18,'porte'); bloc(m,s*26.8,31,30,2,15,20,'trappe'); m.fumi(t,s*22,44,-4,s,3,2); m.panier(t,s*14,37,62,20,8,6)
    m.trap(t,13,50,18,7); m.couronne(t,13,50,18,7,6); m.mg(t,13,52,13,24,True); m.trap(t,-13,50,20,6); m.peri(t,-14,50,3,0,8); m.ant(t,-22,50,54,46); m.ant(t,22,50,54,38); bloc(m,0,50,36,22,2.6,18,'grille')
    tubeart(m,125,3.,39,-6,'double',.5); m.c('canon',0,31,-15,20,16,11,'peint',des={'north':'tole'}); m.c('caisse',0,25,-58,3,15,3,'acier'); return m
def pion():
    m=base('pion','russe',30,54); train(m,54,8.,[-60,-42,-24,-6,12,30,48],5.8,(-76,12,5),(66,9,5.6)); coque(m,54,8.,-80,72,24,(-84,15),-50); c='caisse'
    m.c(c,0,24,-74,50,15,28,'peint',des={'*':'tole','up':'trappe'}); m.c(c,0,25,-76.6,46,14,3,'peint',(-16,0,0),(0,25,-75),des={'north':'tole'}); 
    for s in(1,-1): m.c(c,s*12,30,-78,17,7,1.2,'verre',(-16,0,0),(0,25,-75),sans='s',cle='pv'); m.c(c,s*25.2,27,-68,.8,9,14,'verre' if 0 else 'peint',des={'*':'porte'}); m.trap(c,s*13,39,-60,6)
    m.phares(22,24,-83); moteur(m,54,24,-44,-10); m.caisson(c,0,24,-6,46,9,20); m.caisson(c,20,24,18,12,8,26); m.caisson(c,-20,24,18,12,8,26)
    m.c('tourelle',0,24,42,30,8,26,'peint2',des={'*':'tole'}); [m.c('tourelle',s*11,30,44,4,18,20,'peint',des={'*':'tole'}) for s in(1,-1)]; m.c('tourelle',-22,28,50,12,3,14,'peint2',des={'up':'larme'}).c('tourelle',-22,31,60,10,9,2,'noir').c('tourelle',-22,31,50,9,2,9,'noir').c('tourelle',-13,38,40,4,7,6,'noir',des={'north':'optique'})
    tubeart(m,176,3.8,43,54,'simple',0.,tr=1.3); m.c('canon',0,33,-10,7,4,60,'peint2'); m.os('chargeur','tourelle',(16,34,72)); m.c('chargeur',18,28,60,5,5,34,'acier',des={'*':'danger'}).cyl('chargeur',18,35,66,3.2,18,'c:92,96,70','z',6,'c:150,130,60:rond'); beche(m,52,74,14); m.c(c,0,25,-96,4,18,3,'acier'); return m
# ================================================================ SUR CAMION
def caesar():
    m=base('caesar','francais',26,52); pneus(m,21,[-58,24,50],10.4,8.4); chassis(m,48,-78,84,13); cabine(m,46,-86,46,17,34,14,2); c='caisse'
    for s in(1,-1): m.caisson(c,s*17,17,-34,12,12,26); m.caisson(c,s*17,17,-6,12,10,20); m.c(c,s*20,22,12,9,1.4,52,'peint2',des={'up':'larme'},cle='gbo'); m.caisson(c,s*17.5,24,28,12,13,30)
    m.c(c,0,22,-34,44,1.6,118,'peint2',des={'up':'larme'}); m.c(c,0,24,-34,40,14,8,'peint2',des={'north':'trappe','south':'trappe'}); t='tourelle'
    m.c(t,0,24,40,26,7,26,'peint2',des={'*':'tole'}); [m.c(t,s*10.5,30,42,4,17,20,'peint',des={'*':'tole'}) for s in(1,-1)]; m.c(t,18,36,46,7,9,7,'noir',des={'south':'ecran=2'}).c(t,-17,31,60,9,3,18,'acier',des={'up':'danger'})
    tubeart(m,129,3.,43,52,'double',0.); beche(m,42,85,17); [m.cyl('beche',s*13,10,80,2,12,'chrome','z',4,cle='vb') for s in(1,-1)]; m.c(c,0,37,-36,7,6,4,'acier'); return m
def archer():
    m=base('archer','suede',27,46); pneus(m,24,[-52,22,50],12.,9.4); chassis(m,54,-76,84,15); cabine(m,50,-84,40,18,32,10,1,True,10); c='caisse'
    for s in(1,-1): m.c(c,s*20,26,-40,12,1.6,122,'peint2',des={'up':'larme'}); m.caisson(c,s*19,17,-24,13,12,28)
    m.c(c,0,24,-36,46,10,30,'peint',des={'*':'trappe','up':'grille'}); t='tourelle'
    tourelle_(m,44,26,20,26,82,8,6); bloc(m,0,46,40,34,4,30,'trappe'); m.tele(t,-14,46,34); m.ant(t,18,46,76,40)
    tubeart(m,129,3.,40,38,'double',.0); m.c('canon',0,33,-30,14,3,62,'peint',des={'down':'tole'}); m.p('canon',7.4,33,-30,1.4,11,62,'peint',des={'east':'tole','west':'tole'}); m.c('canon',0,31,24,24,18,12,'peint',des={'north':'tole'}); beche(m,48,85,16); return m
def himars():
    m=base('himars','sable',26,42); pneus(m,20,[-52,18,44],9.6,7.6); chassis(m,46,-68,66,12); cabine(m,44,-76,40,15,32,14,1,True); c='caisse'
    m.c(c,0,21,-34,42,1.6,98,'peint2',des={'up':'larme'}); m.caisson(c,0,22,-34,40,18,14); [m.caisson(c,s*17,11,-28,10,10,30) for s in(1,-1)]; t='tourelle'
    m.cyl(t,0,22,42,15,4,'peint2','y',8,'peint2:rond'); m.c(t,0,25,30,32,4,30,'peint2',des={'*':'tole'}); m.os('canon',t,(0,30,58)); q='canon'
    m.c(q,0,28,-12,42,2.4,74,'peint',des={'*':'tole'}); [m.c(q,s*21.4,28,-12,2.4,26,74,'peint',des={'east':'tole','west':'tole'}) for s in(1,-1)]; m.c(q,0,53,-12,45,2.4,74,'peint',des={'up':'tole|antid'}); m.c(q,0,30,58,40,22,2,'peint2',des={'south':'trappe'}).c(q,0,56,10,20,5,10,'peint2',des={'*':'trappe'})
    m.os('recul',q,(0,30,58)); 
    for i in range(6):
        x=(i%3-1)*13; y=31.5+(i//3)*11.; m.c('recul',x,y,-13,12.4,10.4,72,'c:150,140,108',des={'north':'','*':'tole'} if 0 else {'*':'tole'},cle='pod'); g=f'r{i}'; m.os(g,'recul'); m.c(g,x,y+.6,-13.8,11.4,9.4,1,'c:168,156,122',des={'north':'fond|vis'},cle='opc')
    [m.cyl(t,s*12,26,34,2.2,22,'chrome','z',4,cle='vh') for s in(1,-1)]; beche(m,40,68,14); return m
def m270():
    m=base('m270','hiver',28,34); train(m,48,8.4,[-44,-28,-12,4,20,36],5.4,(-56,11,4.8),(50,10,4.8)); coque(m,48,8.4,-58,58,22,(-60,14),-48); c='caisse'
    m.c(c,0,22,-60,46,22,34,'peint',des={'*':'tole','up':'trappe'}); m.c(c,0,23,-62.4,44,20,3,'peint',(-14,0,0),(0,23,-61),des={'north':'tole'}); [m.c(c,(i-1)*14.6,31,-64,12.6,9,1.2,'verre',(-14,0,0),(0,23,-61),sans='s',cle='pv') for i in range(3)]; [m.c(c,s*23.2,24,-54,.8,16,18,'peint',des={'*':'porte'}) for s in(1,-1)]; m.phares(19,22,-63); m.caisson(c,0,22,-24,46,8,18)
    t='tourelle'; m.cyl(t,0,23,34,16,4,'peint2','y',8,'peint2:rond'); m.c(t,0,26,16,40,5,34,'peint2',des={'*':'tole'}); m.os('canon',t,(0,31,54)); q='canon'; m.c(q,0,30,-24,46,2.4,82,'peint',des={'*':'tole'}); [m.c(q,s*23.4,30,-24,2.4,24,82,'peint',des={'east':'tole','west':'tole'}) for s in(1,-1)]; m.c(q,0,53,-24,49,2.4,82,'peint',des={'up':'tole|antid'}).c(q,0,30,-24,2,24,82,'peint2').c(q,0,31,57,44,22,2,'peint2',des={'south':'trappe'})
    m.os('recul',q,(0,31,54))
    for i in range(12):
        s=1 if i<6 else -1; j=i%6; x=s*(4.6+(j%2)*10.4+1.6); y=32+(j//2)*7.; m.cyl('recul',x,y+3.2,-25,3.3,80,'c:150,140,108','z',4,'noir:rond',cle='tb'); g=f'r{i}'; m.os(g,'recul'); m.cyl(g,x,y+3.2,-26.2,3.1,1.4,'c:168,156,122','z',4,'c:168,156,122:rond',cle='opc',des={'*':'fond'})
    return m
def ural(m,W=44,zf=-82): 
    pneus(m,18.6,[-56,24,48],10,8); chassis(m,W,-74,70,13); cabine(m,W-2,zf,40,17,30,6,1,False,24)
def grad():
    m=base('grad','russe',28,38); ural(m); c='caisse'; m.c(c,0,22,-18,40,1.8,86,'peint2',des={'up':'larme'}); [m.caisson(c,s*16,12,-12,11,10,22) for s in(1,-1)]; m.cyl(c,0,33,-22,9,7,'pneu','z',8,'jante'); t='tourelle'
    m.cyl(t,0,24,38,13,4,'peint2','y',8,'peint2:rond'); m.c(t,0,27,24,30,5,28,'peint2',des={'*':'tole'}); m.c(t,-21,28,30,8,12,10,'peint2',des={'*':'trappe'}).c(t,-22,40,30,4,5,4,'noir',des={'north':'optique'}); m.os('canon',t,(0,34,54)); m.os('recul','canon',(0,34,54)); q='recul'
    tubes_(m,q,0,38,2,10,4,4.7,2.05,48 if 0 else 50,'r',4,ogive='c:112,108,78'); [m.c(q,0,35,z,49,20,2.2,'peint',des={'*':'tole'}) for z in(8,26,44)]; m.p(q,24.4,35,4,1.4,20,46,'peint2',des={'*':'tole'}); m.c('canon',0,31,10,40,4,46,'peint2',des={'*':'tole'}); [m.cyl(t,s*10,28,28,2,20,'chrome','z',4,cle='vh') for s in(1,-1)]; m.os('pied0','racine'); return m
def smerch():
    m=base('smerch','russe2',34,62); pneus(m,23,[-82,-52,38,66],11.6,9); chassis(m,54,-104,92,15); cabine(m,52,-112,42,19,34,10,1,False); c='caisse'
    m.c(c,0,24,-68,50,16,26,'peint',des={'*':'grille','up':'grille'}); m.c(c,0,24,-40,46,1.8,130,'peint2',des={'up':'larme'}); [m.caisson(c,s*20,14,-34,12,12,54) for s in(1,-1)]; t='tourelle'
    m.cyl(t,0,26,62,16,5,'peint2','y',8,'peint2:rond'); m.c(t,0,30,40,38,6,40,'peint2',des={'*':'tole'}); m.os('canon',t,(0,38,84)); m.os('recul','canon',(0,38,84)); q='recul'; P=[(-15.6,44),(-15.6,55),(-15.6,66),(-26.6 if 0 else -5.2,44)]
    k=0
    for j in range(3):
        for i in range(4): x=(i-1.5)*11.; y=45+j*11.; m.cyl(q,x,y,-34,5.1,122,'peint','z',6,'noir:rond',cle='tb',des={'*':'cercle'}); g=f'r{k}'; m.os(g,q); m.cyl(g,x,y,-35.4,4.9,2,'c:132,124,92','z',6,'c:132,124,92:rond',cle='og',des={'*':'fond'}); k+=1
    [m.c(q,0,39,z,47,34,3,'peint2',des={'*':'tole'}) for z in(-20,18,56,78)]; m.c('canon',0,34,-10,40,5,96,'peint2',des={'*':'tole'}); [m.cyl(t,s*14,30,46,2.8,30,'chrome','z',5,cle='vh') for s in(1,-1)]
    for s,d in((1,'d'),(-1,'g')): b='pied0'+d; m.os(b,'racine'); m.cyl(b,s*23,12,86,2.6,12,'chrome','y',4,cle='jb'); m.c(b,s*23,10.4,80,11,1.6,11,'acier',des={'up':'larme'},cle='pd')
    return m
def tos1():
    m=base('tos1','russe2',26,4); train(m,57,9.2,[-40,-23,-6,11,28,43],6.,(-55,12,5),(57,11,4.8)); coque(m,57,9.2,-58,62,23,(-62,16),-42); jupes(m,57,-52,54,13,23,6,'era',2.,bas=3); m.phares(20,21,-55); moteur(m,57,23,36,60); arriere(m,57,23,62,False,False,True); t='tourelle'; [m.c('caisse',(i-1.5)*13,18.6,-58,12,2.2,17,'peint',(22,0,0),des={'up':'era2'},cle='gl') for i in range(4)]
    m.cyl(t,0,24,4,18,4,'peint2','y',9,'peint2:rond'); m.c(t,0,27,-12,46,5,46,'peint2',des={'*':'tole'}); m.os('canon',t,(0,33,34)); m.os('recul','canon',(0,33,34)); q='recul'
    k=0; m.p(q,24,32,-24,2.4,34,60,'peint',des={'*':'tole|vis'}); m.c(q,0,31,-24,50,2.4,60,'peint',des={'*':'tole'}).c(q,0,65,-24,50,2.4,60,'peint',des={'up':'tole|antid'}).c(q,0,32,35,46,34,1.6,'peint2',des={'south':'trappe'})
    for j in range(3):
        for i in range(8): x=(i-3.5)*5.7; y=38+j*11.; m.cyl(q,x,y,-24.6,2.7,58,'noir','z',4,'noir:rond',cle='tb'); g=f'r{k//2}'; (g in m.B) or m.os(g,q); m.cyl(g,x,y,-27,2.3,4,'c:122,116,84','z',4,'c:150,60,40:rond',cle='og'); k+=1
    m.c(t,-26,30,-6,8,14,10,'peint2',des={'north':'optique','*':'trappe'}); m.trap(t,-20,32,20,5); return m
# ================================================================ PIÈCES TRACTÉES
def pneu2(m,xs,z,r,l): pneus(m,xs,[z],r,l)
def m777():
    m=base('m777','olivedrab',16,0); pneu2(m,23,26,9.6,6); c='caisse'; m.c(c,0,8,-8,30,6,30,'peint2',des={'*':'tole'}); m.c(c,0,3,-6,34,5,26,'peint',des={'*':'tole'}); m.cyl(c,0,14,0,11,3,'peint2','y',7,'peint2:rond')
    for s,d in((1,'d'),(-1,'g')):
        b='fleche_'+d; m.os(b,'racine',(s*12,8,18)); m.c(b,s*12,5,18,5,6,84,'peint',des={'*':'tole'}).c(b,s*12,0,98,16,15,3,'acier',des={'south':'tole'}).c(b,s*12,10,30,2,3,60,'acier'); b='avant_'+d; m.os(b,'racine',(s*12,8,-10)); m.c(b,s*12,4,-52,4.4,5,44,'peint',des={'*':'tole'}).c(b,s*12,0,-56,9,4,9,'acier',cle='sab')
    t='tourelle'; [m.c(t,s*9,16,-8,3.4,18,20,'peint',des={'*':'tole'}) for s in(1,-1)]; m.c(t,0,16,-6,20,3,22,'peint2'); [m.cyl(t,s*14,17,-10,2.6,24,'peint2','y',5,'chrome:rond',cle='eq') for s in(1,-1)]; m.c(t,-16,28,4,6,7,8,'noir',des={'south':'ecran=2','north':'optique'}).c(t,16,26,4,5,6,6,'noir'); [m.cyl(t,s*17,24,4,3.6,1.4,'acier','x',6,'acier:rond',cle='vol') for s in(1,-1)]
    tubeart(m,97,2.9,31,2,'double',0.); m.c('recul',0,26,-108 if 0 else -102,6,4,5,'acier'); m.p('canon',5.6,24,-44,2,5,60,'peint2',des={'*':'grille'}); return m
def d30():
    m=base('d30','russe',15,0); c='caisse'; m.cyl(c,0,3,0,14,7,'peint2','y',8,'peint2:rond'); 
    for i,a in enumerate((180,60,-60)):
        b=f'jambe{i}'; m.os(b,'racine',(0,6,0)); m.c(b,0,3,-78,5,5.6,68,'peint',(0,a,0),(0,6,0),des={'*':'tole'}).c(b,0,0,-82,13,3,10,'acier',(0,a,0),(0,6,0)).cyl(b,0,2,-80,1.4,14,'noir','y',4,cle='piq') if 0 else m.c(b,0,3,-78,5,5.6,68,'peint',(0,a,0),(0,6,0),des={'*':'tole'}).c(b,0,0,-82,13,3,10,'acier',(0,a,0),(0,6,0))
    t='tourelle'; m.c(t,0,10,-6,24,6,22,'peint2',des={'*':'tole'}); [m.c(t,s*8.6,15,-4,3,14,16,'peint',des={'*':'tole'}) for s in(1,-1)]; m.c(t,14.5,12,-13,20,24,1.6,'peint',(-10,0,0),des={'*':'tole|vis'}).c(t,-14.5,12,-13,20,24,1.6,'peint',(-10,0,0),des={'*':'tole|vis'}); pneu2(m,21,16,8.4,6); m.c(t,-13,28,-4,5,6,5,'noir',des={'north':'optique','south':'optique'}); m.cyl(t,-15,21,2,3.4,1.4,'acier','x',6,'acier:rond')
    tubeart(m,76,2.4,27,0,'fentes',0.); m.cyl('canon',0,35,-26,2.3,36,'peint2','z',5,'chrome:rond'); return m
BOIS='c:122,92,58'
def roue_bois(m,xs,z,r):
    for s,c in((1,'d'),(-1,'g')):
        b='roue0'+c; m.os(b,'racine',(s*xs,r,z)); 
        for i in range(12): m.c(b,s*xs,r+r*.90,z-r*.27,3.4,r*.13,r*.54,BOIS,(i*30,0,0),(s*xs,r,z),cle='jan').c(b,s*xs,r+r*1.0,z-r*.275,3.8,.9,r*.55,'acier',(i*30,0,0),(s*xs,r,z),cle='cer')
        for i in range(12): m.c(b,s*xs,r+2,z-.8,1.8,r*.9-1.6,1.6,BOIS,(i*30+15,0,0),(s*xs,r,z),cle='ray')
        m.cyl(b,s*xs-4,r,z,2.9,8,BOIS,'x',5,'acier:rond',cle='moy'); m.cyl(b,s*xs+s*4-1,r,z,2,2,'acier','x',5,'acier:rond',cle='moy2')
    m.cyl('caisse',-xs,r,z,1.6,2*xs,'acier','x',5)
def canon75():
    m=base('canon75','horizon',14,0); roue_bois(m,12,0,10.6); c='caisse'; t='tourelle'; m.c(c,0,8,0,7,5,54,'peint',(-9,0,0),(0,10,0),des={'*':'tole'}).c(c,0,-.6,50,14,5,3,'acier',des={'south':'tole'}).c(c,0,2,54,4,2,8,'acier')
    m.c(t,0,10,-4,8,6,12,'peint2',des={'*':'tole'}); [m.c(t,s*6.4,9,-5.6,8.4,15,.9,'peint',(-8,0,0),des={'*':'tole|vis'}).c(t,s*6.4,1.6,-4.6,8.4,7.6,.8,'peint',(6,0,0),des={'*':'vis'}) for s in(1,-1)]; m.c(c,-7.4,7,16,5,1.2,5,BOIS).c(c,7.4,7,16,5,1.2,5,BOIS); m.cyl(t,-6,13,4,2.4,1.2,'acier','x',5,'acier:rond'); m.c(t,-5.4,18,2,1.8,4,1.8,'c:150,120,60')
    tubeart(m,40,1.25,16,2,'simple',0.,rec=False); m.c('canon',0,12.4,-24,3.2,2.6,34,'peint2'); m.cyl('canon',0,13.6,-25,1.1,2,'acier','z',4,'acier:rond'); return m
def bertha():
    m=base('bertha','feldgrau',30,0); c='caisse'
    pneus(m,32,[-8],20,12)
    for s in(1,-1):
        for a in range(10): m.c('roue0'+('d' if s>0 else 'g'),s*32,40.5,-14,17,2.2,12.4,'acier',(a*36,0,0),(s*32,20,-8),des={'*':'vis','up':'larme'},cle='pat')
        m.c(c,s*13,16,-16,6,12,104,'peint',(-11,0,0),(0,24,0),des={'*':'tole|vis'})
    m.c(c,0,16,-20,32,8,40,'peint2',des={'*':'tole|vis'}).c(c,0,0,74,40,16,5,'acier',(12,0,0),des={'south':'tole'}).c(c,0,8,44,34,2,34,BOIS,des={'up':'trappe'}).c(c,0,14,30,34,2,16,BOIS,des={'up':'trappe'}); [m.c(c,s*17,10,44,1,18,1,'acier').c(c,s*17,10,76,1,18,1,'acier').c(c,s*17,27,44,1,1,33,'acier') for s in(1,-1)]
    t='tourelle'; [m.c(t,s*13,24,-18,5,24,30,'peint',des={'*':'tole|vis'}) for s in(1,-1)]; m.c(t,0,24,-16,28,5,30,'peint2',des={'*':'tole'}); m.c(t,0,26,-26,58,34,1.8,'peint',(-14,0,0),des={'*':'tole|vis'}) if 0 else [m.c(t,s*21,26,-26,16,30,1.8,'peint',(-14,0,0),des={'*':'tole|vis'}) for s in(1,-1)]
    [m.cyl(t,s*18,34,6,6,1.6,'acier','x',7,'acier:rond',cle='vol') for s in(1,-1)]; tubeart(m,82,6.6,45,2,'simple',0.); m.os('chargeur','tourelle',(0,30,30)); m.c('chargeur',0,30,30,3,20,3,'acier').c('chargeur',10,50,24,24,2,3,'acier').cyl('chargeur',20,30,18,5.4,26,'c:96,92,78','z',7,'c:150,120,60:rond'); return m
def katioucha():
    m=base('katioucha','soviet',30,34); ural(m,40,-78); c='caisse'; m.c(c,0,22,-12,38,2,78,BOIS,des={'up':'trappe'}); m.cyl(c,-20,14,-10,4.6,20,'peint2','z',6,'peint2:rond'); t='tourelle'; m.c(t,0,24,24,26,6,26,'peint2',des={'*':'tole'}); m.os('canon',t,(0,34,58)); m.os('recul','canon',(0,34,58)); q='recul'
    for i in range(8):
        x=(i-3.5)*5.6; m.c(q,x,37,-22,1.6,3,96,'acier',des={'*':'vis'},cle='rail').c(q,x,40,-22,3,.6,96,'acier',cle='rail2')
        for j,y in enumerate((42.6,35.2)):
            g=f'r{(i*2+j)//2}'; (g in m.B) or m.os(g,q); m.cyl(g,x,y,30,2.,26,'c:98,100,72','z',5,'noir:rond',cle='rq'); m.cyl(g,x,y,25,1.5,6,'c:98,100,72','z',4,cle='rqo'); [m.c(g,x,y-3.4,49,.4,6.8,7,'c:98,100,72',(0,0,a),(x,y,52),cle='ail') for a in(45,-45)]
    [m.c(q,0,34,z,44,3,2.4,'peint2') for z in(-14,14,44,66)]; m.p('canon',12,31,30,3,4,34,'peint2'); [m.c(t,s*11,28,30,2,12,2,'acier') for s in(1,-1)]; [m.c(c,s*10.8,36,-52,17,.8,12,'peint2',(-10,0,0),des={'*':'vis'}) for s in(1,-1)]; return m
TOUTES={f.__name__:f for f in(caesar,archer,pzh2000,m109,msta,k9,pion,m777,d30,himars,m270,grad,smerch,tos1,canon75,bertha,katioucha)}
def livrer(m,rp):
    m.ecrit(rp); m._par={}
    for r in m.R: m._par.setdefault(r[0][:2],[]).append(r)
    X.COND.setdefault(m.n,set()).update({'r*','lampe_a'}); C.peindre(m,rp,m.liv); os.replace(rp+f'textures/entity/arsenal/{m.n}_{m.liv}.png',rp+f'textures/entity/arsenal/{m.n}_usine.png')
    g=json.load(open(rp+f'models/entity/{m.n}.geo.json')); B={b['name']:b for b in g['minecraft:geometry'][0]['bones']}
    # m.ch pointe les mêmes objets que m.B : on réécrit la géométrie
    g['minecraft:geometry'][0]['bones']=[m.B[k] for k in m.o]; g['minecraft:geometry'][0]['description'].update(visible_bounds_width=24,visible_bounds_height=20,visible_bounds_offset=[0,5,0]); json.dump(g,open(rp+f'models/entity/{m.n}.geo.json','w'),default=float)
    print(m.n,'cubes',sum(len(b['cubes']) for b in m.B.values()),'os',len(m.B),'planche',m.W,m.H,flush=True)
