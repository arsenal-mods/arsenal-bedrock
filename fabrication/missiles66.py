"""v66 : Yars, Kalibr, NSM, Tomahawk, Bourevestnik"""
from missiles40 import Mis, peinture, BL, GR, OL, NO, IV, RG, JA, CY
def tous():
    T={}
    def N(n,d,W=256): T[n]=Mis('missile40_'+n,d,W); return T[n]
    # Yars : trois étages, coiffe pointue, bandes blanches ; se coupe comme le Sarmat (tete / propulseur)
    m=N('yars',3.8); V=(70,80,54); m.peau={'c':peinture(V,[(-15,-14.4,IV),(-4,-3.2,IV)],[-20,-14.7,-9,-3.6,.6],(-27,-22)),'p':peinture(V,[(3,3.8,NO),(9.4,10,IV),(17.4,18,IV)],[6.4,9.7,13.6,17.7,22],None,(20,25)),'n':peinture(NO)}
    m.os('tete','racine').ogive('tete',-28,-15,3.,'c',7,.62,.05).tube('tete',-15,2.4,3.,'c',7).rond('tete',2.4,3.,'n'); m.os('propulseur','racine').rond('propulseur',2.4,3.,'n',True).tronc('propulseur',2.4,3.6,3.,3.5,'p').tube('propulseur',3.6,25,3.5,'p',7).rond('propulseur',25,3.5,'n').tuyere('propulseur',24.8,2.5,2.1); m.c('propulseur',0,5.35,4,1.1,.5,19,'p').c('tete',0,4.85,-11,.9,.45,12,'c')
    # Kalibr : fin, gris clair, deux ailes droites au milieu, propulseur court à l'arrière
    m=N('kalibr',5.4); m.peau={'c':peinture((186,190,188),[(-10.6,-10.2,NO),(-1.6,-1.2,RG),(8.6,9,NO)],[-7,-3,1.6,5,8.8],(-16,-12.4),(12,16)),'a':peinture((120,126,130)),'n':peinture(NO),'b':peinture(OL,(),[12.4,14.6])}
    m.os('corps','racine').ogive('corps',-16.4,-10.4,1.6,'c',6,.72,.07).tube('corps',-10.4,11,1.6,'c').tronc('corps',11,11.8,1.6,1.8,'b').tube('corps',11.8,16.4,1.8,'b').rond('corps',16.4,1.8,'n').tuyere('corps',16.3,1.25,1.2)
    for a in(90.,270.): m.aile('corps',a,-2.4,2.6,1.9,1.,6.6,1.5,'a',.3)
    m.ailes('corps',4,8.2,2.4,1.4,1.,2.2,1.55,'a',dec=45.); m.c('corps',0,-.15,1.4,1.7,1.1,5.6,'c').c('corps',0,-.05,1.1,1.4,.8,.6,'n')
    # NSM : anguleux, sombre, dérive double, prise d'air ventrale
    m=N('nsm',6.); m.peau={'c':peinture((92,100,108),[(-8.6,-8.3,JA),(3.6,3.9,NO)],[-5.4,-1.4,2.4,6.2],(-13,-10),(8.6,11.4),mat=.025),'v':peinture((30,34,40)),'a':peinture((74,82,90)),'n':peinture(NO)}
    m.os('corps','racine').ogive('corps',-13,-10.8,.75,'v',3,.6,.14,8).tronc('corps',-10.8,-6.8,.75,1.75,'c',8).tube('corps',-6.8,10.6,1.75,'c',4).rond('corps',10.6,1.7,'c').tuyere('corps',10.5,1.05,1.1)
    for a in(68.,292.): m.aile('corps',a,-2.6,5.2,2.2,2.8,5.4,1.55,'a',.3)
    for a in(40.,140.,220.,320.): m.aile('corps',a,7.4,2.8,1.4,1.4,2.4,1.55,'a')
    m.c('corps',0,-.45,-1.,2.2,1.2,6.4,'c').c('corps',0,-.4,-1.3,1.8,.9,.6,'n')
    # Tomahawk : long cylindre blanc, ailes droites, prise d'air rétractable
    m=N('tomahawk',5.); m.peau={'c':peinture((214,216,214),[(-11.6,-11.2,NO),(-4,-3.6,(62,92,150)),(9.6,10,NO)],[-8,-3.8,.6,5,9.8],(-17,-14.6),(12.6,16),[(5,6.4,NO,4)]),'a':peinture((150,154,156)),'n':peinture(NO),'b':peinture((108,112,114),(),[13.6])}
    m.os('corps','racine').ogive('corps',-17,-13.4,1.9,'c',5,.5,.16).tube('corps',-13.4,12,1.9,'c').tronc('corps',12,12.8,1.9,1.6,'b').tube('corps',12.8,16.6,1.6,'b').rond('corps',16.6,1.6,'n').tuyere('corps',16.5,1.15,1.1)
    for a in(90.,270.): m.aile('corps',a,-1.4,2.8,2.2,.4,7.6,1.8,'a',.32)
    m.ailes('corps',4,9.,2.6,1.6,1.,2.6,1.8,'a',dec=45.); m.c('corps',0,-1.1,3.4,1.9,1.5,4.,'c').c('corps',0,-1.,3.1,1.6,1.1,.6,'n')
    # Bourevestnik : gros, noir et ocre, turbine à l'air libre de chaque côté
    m=N('bourevestnik',4.6); m.peau={'c':peinture((58,60,62),[(-11,-10.4,JA),(-4.2,-3.6,JA),(7,7.6,JA)],[-14,-7.4,-3.9,1,4,7.3,11],(-20,-15),(12,17),[(-2.6,.4,JA,4)]),'a':peinture((84,88,90)),'n':peinture(NO),'t':peinture((112,96,72),(),[-1,3])}
    m.os('corps','racine').ogive('corps',-20,-10,2.5,'c',7,.74,.05).tube('corps',-10,15,2.5,'c').rond('corps',15,2.5,'n').tuyere('corps',14.8,1.9,1.7)
    for a in(90.,270.): m.aile('corps',a,-3.4,6.8,3.,3.4,7.,2.3,'a',.4)
    for x in(-3.5,3.5): m.tronc('corps',-1.6,.4,1.1,1.45,'t',8,x,CY-.9); m.cyl('corps',x,CY-.9,.4,1.45,7.4,'t','z',5); m.c('corps',x,CY-2.,-1.7,2.2,2.2,.1,'n',sans='nsew'[0:0]); m.tronc('corps',7.8,9.2,1.45,1.,'!tuy',8,x,CY-.9)
    m.ailes('corps',4,10.6,3.8,2.,1.6,3.2,2.4,'a',dec=45.); m.c('corps',0,4.35,-9,.8,.5,20,'c'); return T
