"""v71 : la vedette rapide et le bulldozer blindé. 16 unités = 1 mètre, l'avant regarde -z."""
import math
from camions40 import Mod
from vehicules67 import siege, vitre
G='c:58,62,64'; GC='c:74,78,80'; J='c:196,142,38'
def vedette():
    '''semi-rigide d'assaut : coque en V, boudins, console, arceau radar, affût à l'avant, deux moteurs'''
    m=Mod('veh_vedette',3.4,1024); m.pous=.0; m.os('racine'); m.os('coque','racine',(0,4,6)); f='coque'
    # coque : fond en V, flancs, étrave qui se resserre et remonte
    for s in(1,-1):
        m.c(f,s*7.6,.6,-30,16,2.4,76,'peint2',(0,0,s*-13.),(0,.6,8)).c(f,s*15.6,3.4,-30,1.6,9.4,76,'peint',des={'east':'txt=ARS 33,.10,.30,2','west':'txt=ARS 33,.62,.30,2'})
        # l'étrave : deux tronçons par bord, chacun dans son os tourné
        c_='dg'[s<0]; b1='av_'+c_; m.os(b1,f,(s*16,8,-30)); m.B[b1]['rotation']=[0.,s*20.,0.]
        m.c(b1,s*15.6,3.4,-50,1.6,9.4,21,'peint',cle='et1').c(b1,s*8.4,.6,-50,14.4,2.4,21,'peint2',(0,0,s*-13.),(s*1,.6,-40),cle='ef1').cyl(b1,s*18.,13.2,-51.4,4.3,23,G,'z',7,cle='boud1').cyl(b1,s*18.,13.2,-42,4.5,2.,'noir','z',7,cle='sang')
        b2='bec_'+c_; m.os(b2,b1,(s*17,9,-50.6)); m.B[b2]['rotation']=[-3.,s*26.,0.]
        m.c(b2,s*15.4,4,-65.6,1.6,8.8,16.4,'peint',cle='et2').c(b2,s*10,1.6,-65,10,2.2,15,'peint2',(0,0,s*-15.),(s*6,1.6,-58),cle='ef2').cyl(b2,s*17.8,13.2,-68,4.2,18.6,G,'z',7,G+':rond',cle='boud2')
        m.cyl(f,s*18.,13.2,-30.6,4.3,79,G,'z',7,G+':rond',cle='boud')
        for z in(-18,2,22,40): m.cyl(f,s*18.,13.2,z,4.5,2.,'noir','z',7,cle='sang')
        m.c(f,s*18.,17.6,-24,1.2,.6,62,'noir').c(f,s*21.9,12.6,-26,.8,1.4,70,'noir')
        # moteurs
        m.os('mot_'+('d' if s>0 else 'g'),f,(s*7,14,50)); b='mot_'+('d' if s>0 else 'g'); m.c(b,s*7,13,49,8.4,11,11,'noir',des={'south':'vis','east':'txt=250,.24,.36,1','west':'txt=250,.24,.36,1'},cle='capot').c(b,s*7,23.6,50,7.4,1.6,9,'c:52,55,58').c(b,s*7,1,52,3,12.4,5.4,'c:44,46,50').c(b,s*7,-3.4,52.6,1.2,4.6,4,'c:44,46,50').c(b,s*7,.6,50.6,6.6,.7,9.6,'c:44,46,50').cyl(b,s*7,-.4,50.6,1.7,8,'c:44,46,50','z',5,'noir:rond').c(b,s*7,16,46.6,5.6,5,3,'acier')
        m.os('helice_'+('d' if s>0 else 'g'),b,(s*7,-.4,59.4))
        for a in range(3): m.c('helice_'+('d' if s>0 else 'g'),s*7,-.4,59,1.8,4.,.6,'c:176,140,72',(0,24.,a*120.),(s*7,-.4,59.3),cle='pal')
    # pont, tableau arrière, plat-bord
    m.c(f,0,6.2,-30,30,1.4,76,GC,des={'up':'larme'}).c(f,0,6.4,-46,19,1.4,17,GC,des={'up':'larme'}).c(f,0,7,-57,9,1.6,13,GC,des={'up':'larme'}).c(f,0,4,44.6,30,11,2,'peint',des={'south':'trappe'}).c(f,0,7.4,38,22,6.4,6,'noir',des={'up':'larme'})
    # console : coffre, tableau de bord, pare-brise, volant
    m.c(f,0,7.6,-10,15,14,9,'peint',des={'north':'trappe'}).c(f,0,21,-9.4,16,1.4,9,'noir',(16.,0,0),(0,21,-9)).c(f,0,16.4,-1.2,13.4,5.4,.7,'noir',des={'south':'ecran=1'},cle='ecr').p(f,5,12.4,-1.2,2.6,2.6,.5,'c:228,228,216',des={'south':'cadran'},cle='cad')
    m.c(f,0,22,-10.4,15.4,10.4,.7,'verre',(-20.,0,0),(0,22,-10),des={'*':'trou'}).p(f,7.7,22,-9.4,.7,7,6,'verre',des={'*':'trou'},cle='vc').c(f,0,31.6,-14.2,16,.9,.9,'noir')
    m.os('volant',f,(4.4,17.6,1.)); 
    for a in range(8): m.c('volant',4.4,20.5,.7,2.4,.7,.7,'noir',(0,0,a*45.),(4.4,17.6,1.),cle='jv')
    m.c('volant',4.4,17.2,.8,5.4,.7,.5,'noir').c(f,-3.4,14,-.8,3,5,2,'noir',cle='gaz').c(f,-3.4,18.4,-.6,.8,3.4,.8,'acier',(18.,0,0))
    # sièges à ressort, dos à dos
    for x,z in((5.2,6.),(-5.2,6.),(7.4,22.),(-7.4,22.)): m.c(f,x,7.6,z+2,4.4,5,5,'noir',cle='pied').c(f,x,12.4,z,8,2.6,8.4,'c:40,43,46',cle='ass').c(f,x,14.6,z+7,8,9.6,2.2,'c:40,43,46',(-7.,0,0),(x,14.6,z+8),cle='dos').c(f,x,15,z+6.6,6.4,8,.4,J,(-7.,0,0),(x,14.6,z+8),sans='sud',cle='lis')
    # arceau : montants, barre, radar, feux, antennes, projecteur
    for s in(1,-1): m.c(f,s*13.4,7.6,33,1.6,26,1.8,GC,(-7.,0,-s*4.),(s*13.4,7.6,34)).c(f,s*13.4,7.8,27.6,1.4,22,1.4,GC,(14.,0,-s*4.),(s*13.4,7.8,28)).c(f,s*11,33.4,30.6,2.2,1.6,2.2,'noir',des={'north':'feu' if s>0 else 'led=60,220,110','east':'feu','west':'led=60,220,110'},cle='feu'+str(s)).c(f,s*9,33.6,36.4,.5,22,.5,'noir',(9.,0,-s*3.),(s*9,33.6,36.6))
    m.c(f,0,32.2,29.4,26.4,1.6,6.4,GC,des={'up':'larme'}).c(f,0,33.8,31,4,2,3.4,'noir').c(f,5.4,33.8,30,3.6,3,3.2,'noir',des={'north':'phare'},cle='proj')
    m.os('radar',f,(0,36,32.6)); m.c('radar',0,35.8,30.8,13,1.9,3.2,'c:214,216,212',des={'north':'','south':''}).c('radar',0,35.9,30.6,13.2,.6,3.6,'c:170,60,48')
    # pavillon à l'arrière, taquets, bouée, bidon
    m.c(f,0,15,43,1,12,1,'acier',(8.,0,0)).p(f,11.6,8,-36,4.4,5,7,'c:60,72,46',des={'*':'vis'},cle='cais').c(f,0,13.4,-52,1.4,1.6,4,'acier').cyl(f,0,9.2,-22,1.6,3,'acier','y',5)
    # affût avant : colonne, tourelle, canon, bouclier
    m.cyl(f,0,7.6,-33,2.6,14,'acier','y',6).c(f,0,7.6,-36.4,9,1.6,6.8,'noir',des={'up':'vis'})
    m.os('tourelle',f,(0,21.6,-33)); t='tourelle'; m.cyl(t,0,21.4,-33,3.4,1.8,'noir','y',6,'noir:rond').p(t,2.8,22.8,-34.4,1.,5,3,'acier')
    m.os('canon',t,(0,26.6,-33)); c='canon'; m.c(c,0,24.6,-40,3.6,4.2,16,'noir').c(c,0,28.6,-37,2.6,1.2,11,'acier').cyl(c,0,26.8,-60,1.5,20,'c:34,36,38','z',6,cle='mch',des={'*':'cercle'}).cyl(c,0,26.8,-68,.75,9,'acier','z',5).cyl(c,0,26.8,-70.6,1.2,3.2,'noir','z',5,'noir:rond')
    m.p(c,2.2,24.4,-24,1.2,4.6,1.4,'c:58,44,30').c(c,4.6,21.8,-36,5,6.6,7.6,'c:62,72,46',des={'east':'txt=12.7,.10,.35,1'}).c(c,0,29.8,-38,.5,1.8,.5,'noir').c(c,0,29.8,-27.4,2,1.4,.6,'noir')
    for s in(1,-1): m.c(c,s*6.2,21.6,-44.6,8.4,13,.9,'peint',(0,-s*10.,0),(s*2,24,-44.4),des={'north':'vis'},cle='boucl')
    m.os('flamme',c,(0,26.8,-71))
    for a in(0.,45.,90.): m.c('flamme',0,23.8,-77,.05,6,8,'c:255,206,110',(0,0,a),(0,26.8,-73),des={'*':'led=255,206,110'},cle='fl')
    m.decor=lambda c,al,D,w,h,px,py,*r:vitre(c,al,D,w,h,px,py); return m
def bulldozer():
    '''engin du génie : chenilles, cabine grillagée, lame large, ripper'''
    m=Mod('veh_bulldozer',3.6,1024); m.pous=1.; m.os('racine'); m.os('caisse','racine',(0,8,0)); f='caisse'
    # châssis et capot moteur
    m.c(f,0,8,-30,20,8,58,'noir').c(f,0,15.6,-33,17,15,31,'peint',des={'north':'grille','east':'grille','west':'grille'}).c(f,0,30.4,-33.4,18,1.5,32,'peint2',des={'up':'trappe'}).p(f,8.9,17,-31,.8,3,26,J,des={'*':'danger'},cle='dg')
    m.cyl(f,5,31.6,-22,1.5,13,'c:72,64,56','y',6,'noir:rond').c(f,5,44.4,-23.4,3.4,.6,3,'c:60,54,48',(20.,0,0),(5,44.4,-21)).cyl(f,-5,31.6,-22,2.6,6,'noir','y',6,'peint2:rond').c(f,0,14,-34.6,15,17,1.6,'noir',des={'north':'grille'})
    # poste de conduite : plancher, siège, manettes, cage, vitres, plaques
    m.c(f,0,15.6,-2,27,2,29,'peint2',des={'up':'larme'}).c(f,0,17.4,-2,22,8,4,'peint').c(f,0,25,-1.6,18,3.6,3.4,'noir',des={'south':'ecran=2'},cle='ecr'); siege(m,f,0,19.6,7.6,'c:44,46,48')
    for s in(1,-1):
        m.c(f,s*7.6,17.6,7,2.6,8,9,'peint2').c(f,s*7.6,25.6,8,.9,5,.9,'acier',(-14.,0,0)).c(f,s*7.6,30,6.6,1.9,1.9,1.9,'noir')
        for z,h in((-1.4,29),(24,29)): m.c(f,s*12.6,17.4,z,1.8,h,1.8,'noir')
        m.c(f,s*12.7,17.4,.6,1.2,10.6,23.4,'peint',des={'east':'txt=GENIE,.24,.36,1|trappe','west':'txt=GENIE,.24,.36,1|trappe'}).c(f,s*12.7,28,.6,.5,17,23.4,'verre',des={'*':'trou'},cle='vl')
        for z in(5.6,11.4,17.2): m.c(f,s*13.4,28,z,.6,17.6,.6,'noir')
        # garde-boue, marche, phares
        m.c(f,s*15.6,21.6,-20,9,1.2,20,'peint2',des={'up':'larme'}).c(f,s*19,12,2,4,1.2,8,'noir',des={'up':'larme'}).c(f,s*8.6,46.6,-3.4,5,3.4,3,'noir',des={'north':'phare'},cle='ph').c(f,s*8.6,46.6,26,5,3.4,2.4,'noir',des={'south':'phare'},cle='ph2')
        # chenilles : longeron, barbotin, tendeur, galets, tôle
        x=s*16.4; b='tr_'+('d' if s>0 else 'g'); m.c(f,x,5.2,-24,5,6.4,46,'peint2',des={'east':'vis','west':'vis'})
        for i,(z,r,y) in enumerate(((-26,6.4,7.4),(24,7.4,8.4))): n=f'roue{i}_'+('d' if s>0 else 'g'); m.os(n,'racine',(x,y,z)); m.cyl(n,x-3,y,z,r,6,'acier','x',7,'jante:rond',cle='rou'+str(i))
        for z in(-14,-4,6,15): n=f'gal{z}_'+('d' if s>0 else 'g'); m.os(n,'racine',(x,4.4,z)); m.cyl(n,x-2.6,4.4,z,3.2,5.2,'noir','x',6,'jante:rond',cle='gal')
        PAS=4.6; m.os('bas','racine') if 'bas' not in m.B else None; m.os('haut','racine') if 'haut' not in m.B else None
        for i in range(11): m.c('bas',x,.1,-24+i*PAS,8.4,1.5,4.1,'c:62,60,58',cle='pat').c('bas',x,-.6,-24+i*PAS,8.4,1,1.1,'c:84,82,78',cle='cramp')
        for i in range(11): m.c('haut',x,14.2,-25+i*PAS,8.4,1.4,4.1,'c:62,60,58',(1.9,0,0),(x,14.2,0),cle='pat').c('haut',x,15.4,-25+i*PAS,8.4,1,1.1,'c:84,82,78',(1.9,0,0),(x,14.2,0),cle='cramp')
        for k,(z,y,r,a0) in enumerate(((-26,7.4,7.1,0),(24,8.4,8.1,180))):
            for a in range(7): t=a0+a*30.; m.c('racine',x,y+r-.7,z-1.9,8.4,1.4,3.8,'c:62,60,58',(t if k==0 else -t+360,0,0),(x,y,z),cle='pat') if k==0 else m.c('racine',x,y+r-.7,z-1.9,8.4,1.4,3.8,'c:62,60,58',(-(a*30.),0,0),(x,y,z),cle='pat')
    m.c(f,0,45.6,-3,29,1.8,31,'peint',des={'up':'trappe'}).c(f,0,47.4,14,14,3,9,'peint2',des={'north':'grille','south':'grille'}).c(f,0,28,-1.2,24,17,.5,'verre',des={'*':'trou'}).c(f,0,28,25,24,17,.5,'verre',des={'*':'trou'})
    for x in(-8,0,8): m.c(f,x,28,-1.9,.6,17.6,.6,'noir')
    m.cyl(f,-10,47.4,20,1.6,3,'c:255,160,50','y',5,cle='gyro',des={'*':'led=255,160,50'}).c(f,11,47.4,22,.5,20,.5,'noir',(8.,0,0))
    # lame : bras, vérins, tablier courbe, bord d'attaque, dents d'angle
    m.os('lame','racine',(0,8,6)); l='lame'
    for s in(1,-1): m.c(l,s*22.4,4.6,-40,3.6,5,48,J,des={'east':'vis','west':'vis'}).c(l,s*9,15,-44,2.4,2.4,12,'chrome',(-22.,0,0),(s*9,16,-34)).c(l,s*26.8,.8,-46.4,1.6,20,6,J,cle='joue')
    for y,z,a in((1,-45.2,14.),(7.6,-44.2,3.),(14.2,-44.6,-10.)): m.c(l,0,y,z,54,7.2,1.8,J,(a,0,0),(0,y+3.5,z+1),des={'north':'','south':'trappe'})
    m.c(l,0,-.2,-47.4,55,3,1.6,'acier',(16.,0,0),des={'*':'vis'}).c(l,0,20.8,-46.6,50,2,1.6,J).c(l,0,21,-46.9,30,2.6,.6,'noir',des={'north':'danger'}).p(l,12,4,-43,3,14,3,J)
    # ripper
    m.c(f,0,12,28,18,6,5,'peint2').c(f,0,13.4,33,22,4,4,J,des={'south':'danger'}).p(f,8,1.4,35,2.4,13,3,'acier',(-12.,0,0),(8,14,36)).c(f,0,1.4,35,2.4,13,3,'acier',(-12.,0,0),(0,14,36))
    m.decor=lambda c,al,D,w,h,px,py,*r:vitre(c,al,D,w,h,px,py); return m
