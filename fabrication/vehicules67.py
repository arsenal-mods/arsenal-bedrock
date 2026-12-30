"""v67 : la jeep armée et l'hélicoptère. 16 unités = 1 mètre, l'avant regarde -z. Les roues, le volant, la tourelle et les rotors sont des os à part."""
import math, numpy as np
from camions40 import Mod, livrer
def vitre(c,al,D,w,h,px,py):
    '''une vitre se voit à travers : il ne reste que son joint et deux reflets fins'''
    if 'trou' in D:
        t=np.mod(px/w*1.0+py/h*.8,1.); al=np.where((px<2)|(px>=w-2)|(py<2)|(py>=h-2)|(((np.abs(t-.36)<.008)|(np.abs(t-.44)<.004))&(py<h*.45)),255.,0.)
    return c,al
def roue(m,nom,pere,x,z,r=8.2,l=6.,dehors=1):
    m.os(nom,pere,(x,r,z)); m.cyl(nom,x-l/2,r,z,r,l,'pneu','x',8,'jante:rond',cle='roue',des={'east':'','west':''})
    for a in range(8): m.c(nom,x,2*r-.9,z-1.1,l+.3,1.1,2.2,'pneu',(a*45.,0,0),(x,r,z),cle='cram')
    m.c(nom,x+dehors*(l/2+.3),r-1.3,z-1.3,.8,2.6,2.6,'acier',cle='moyeu')
def siege(m,b,x,y,z,mat='c:74,70,54'):
    m.c(b,x,y,z,9.4,2.6,9,mat,cle='assise').c(b,x,y+2,z+7.6,9.4,11.4,2.4,mat,(-9.,0,0),(x,y+2,z+8.6),cle='dossier').c(b,x,y+13.4,z+9.6,5.4,3,1.8,mat,(-9.,0,0),(x,y+2,z+8.6),cle='tete').c(b,x,y-2,z+1,7,2.2,7,'noir',cle='pied_s')
def jeep():
    m=Mod('veh_jeep',4.,1024); m.pous=.75; m.os('racine'); m.os('caisse','racine',(0,9,0)); f='caisse'
    # châssis et plancher
    m.p(f,8,7,-34,3,3.4,70,'noir').c(f,0,8,-33,14,2,68,'noir').c(f,0,10,-13,31,1.6,45,'peint2',des={'up':'larme'})
    for z in(-23,22): m.cyl(f,-13,8.2,z,1.7,26,'noir','x',5).c(f,0,6,z-2.6,6,5,5.2,'noir')
    # capot : deux pentes, ailes plates et hautes, calandre verticale
    m.c(f,0,11,-37,21,10.4,22,'peint',des={'north':'grille'}).c(f,0,21.2,-37,21,1.4,23,'peint',(-3.,0,0),(0,21.2,-14),des={'up':'trappe'}).c(f,0,22.6,-30,8,1.,9,'peint2',(-3.,0,0),(0,21.2,-14),des={'up':'grille'}).c(f,0,11,-15.6,31,13.4,3,'peint')
    for s in(1,-1):
        m.c(f,s*14.6,18.4,-35,8.4,1.4,23.4,'peint').c(f,s*18.4,16.2,-35,.9,2.4,23.4,'peint2').c(f,s*14.6,13.4,-35.8,8.4,5.4,1.2,'peint').c(f,s*14.6,12.6,-12.8,8,6.4,1.2,'peint2')
        m.c(f,s*13.7,14.2,-37,5.4,5.4,1.6,'noir',des={'north':'phare'},cle='phare').c(f,s*13.7,19.9,-36.6,2.8,1.4,1.2,'noir',des={'north':'feuorange'},cle='cligno')
        # flanc bas, seuil, porte absente, aile arrière
        m.c(f,s*15.4,11.4,-12.6,1.2,6,24,'peint',des={'east':'txt=ARS 07,.16,.30,1','west':'txt=ARS 07,.30,.30,1'}).c(f,s*17.4,7.4,-11,3.4,1.2,21,'noir',des={'up':'larme'}).c(f,s*15.4,11.4,11,1.2,12.6,24.6,'peint',des={'east':'trappe','west':'trappe'})
        m.c(f,s*17.4,18.8,12.6,3.6,1.3,20,'peint').c(f,s*18.8,16.8,12.6,.8,2.4,20,'peint2')
        m.c(f,s*13.4,13.4,35.4,3,3,.9,'noir',des={'south':'feu'},cle='feu_ar').c(f,s*13.4,17.2,35.4,3,2,.9,'noir',des={'south':'feuorange'},cle='feu_ar2')
        # pare-brise : montants penchés
        m.c(f,s*14.6,23.6,-14.6,1.3,13,1.4,'peint2',(-14.,0,0),(s*14.6,23.6,-14)).c(f,s*7,25,-14.4,13.4,10.2,.6,'verre',(-14.,0,0),(s*7,23.6,-14),cle='pb',des={'*':'trou'})
        # arceau
        m.c(f,s*14.2,23.6,11.6,1.6,17,1.6,'noir').c(f,s*14.2,24,12,1.5,1.5,21.4,'noir',(-30.,0,0),(s*14.2,40,12)) if False else m.c(f,s*14.2,23.6,11.6,1.6,16.4,1.6,'noir')
        m.c(f,s*19.6,24.4,-13.4,3.6,3.6,.9,'noir',des={'south':'verre'},cle='retro').c(f,s*17.2,25.6,-13,3.4,.7,.7,'noir')
        siege(m,f,s*7.6,13.6,-3.4); m.c(f,s*12.4,13,16,4.6,4.4,17,'c:74,70,54',cle='banc')
        # jerricans, pelle, sac
        m.c(f,s*17.4,12.4,23.6 if s>0 else 24,2.8,8,6,'c:60,72,46' if s>0 else 'c:120,96,50',des={'east':'vis','west':'vis'},cle='jerr'+('d' if s>0 else 'g'))
    m.c(f,0,35.6,-11.6,30.4,1.4,1.5,'peint2').c(f,0,23.4,-14.6,30,1.4,1.4,'peint2').c(f,0,39,11.6,30,1.6,1.6,'noir')
    m.c(f,0,11.4,34.4,30,11.4,1.2,'peint',des={'south':'trappe'}).c(f,0,8.4,-39.4,33,4.4,2.6,'noir').p(f,8,8.6,-41.4,1.6,4,2.2,'acier').c(f,0,8.4,35.6,32,3.6,2.4,'noir').c(f,0,8.8,37.6,3.4,2.4,3.4,'acier')
    m.c(f,0,17.6,-38.4,15,1.6,1.4,'noir').p(f,8,12.4,-38.6,1.3,9,1.3,'noir').cyl(f,-7,10.8,-40.6,1.6,14,'acier','x',5,'noir:rond')   # pare-buffle et treuil
    # tableau de bord, volant à gauche, levier, radio, antenne
    m.c(f,0,20,-12.8,29,4,3,'noir',des={'south':'vis'}).p(f,6,20.6,-9.9,2.2,2.2,.3,'c:228,228,216',des={'south':'cadran'},cle='cad').c(f,1.4,12,-6,1,6,1,'acier',(-16.,0,0)).c(f,0,14,2.6,3.2,4.4,6,'c:60,66,54',des={'up':'vis'})
    m.os('volant',f,(7.6,22.4,-8.2)); 
    for a in range(8): m.c('volant',7.6,25.4,-8.5,2.7,.8,.8,'noir',(0,0,a*45.),(7.6,22.4,-8.1),cle='jv')
    m.c('volant',7.6,22,-8.4,6,.7,.5,'noir').c('volant',7.6,19.6,-8.4,.7,3.,.5,'noir')
    m.c(f,-12.8,24,32.6,.6,30,.6,'noir',(8.,0,0),(-12.8,24,32.6)).c(f,-12.8,23,31.8,2.2,2.2,2.2,'noir')
    roue(m,'secours',f,0,0) if False else None
    m.os('secours',f,(0,20,38)); m.cyl('secours',5,20,38.6,7.8,4.6,'pneu','z',8,'jante:rond',cle='sec',avant=False)
    # affût : colonne, tourelle qui tourne, mitrailleuse, bouclier
    m.cyl(f,0,11.4,21,2.4,16,'acier','y',6).c(f,0,11.4,18,8,1.4,6,'noir')
    m.os('tourelle',f,(0,27.4,21)); t='tourelle'; m.cyl(t,0,27.2,21,3.4,1.8,'noir','y',6,'noir:rond').p(t,2.8,28.6,19.6,1.,5,3,'acier')
    m.os('canon',t,(0,32.4,21)); c='canon'; m.c(c,0,30.4,14,3.6,4.2,16,'noir',des={'*':''}).c(c,0,34.4,17,2.6,1.2,11,'acier').cyl(c,0,32.6,-6,1.5,20,'c:34,36,38','z',6,cle='mch',des={'*':'cercle'}).cyl(c,0,32.6,-15,.75,10,'acier','z',5).cyl(c,0,32.6,-17.6,1.2,3.2,'noir','z',5,'noir:rond')
    m.p(c,2.2,30.2,30,1.2,4.6,1.4,'c:58,44,30').c(c,4.6,27.6,18,5,6.6,7.6,'c:62,72,46',des={'east':'txt=7.62,.12,.35,1'}).c(c,2.4,32.6,20,2,1,3,'c:190,150,60').c(c,0,35.6,16,.5,1.8,.5,'noir').c(c,0,35.6,26.6,2,1.4,.6,'noir')
    for s in(1,-1): m.c(c,s*6.4,28.4,9.4,8.4,11.4,.9,'peint',(0,-s*10.,0),(s*2,30,9.6),des={'north':'vis'},cle='boucl')
    m.os('flamme',c,(0,32.6,-18)); 
    for a in(0.,45.,90.): m.c('flamme',0,29.6,-24,.05 if a!=99 else 1,6,8,'c:255,206,110',(0,0,a),(0,32.6,-20),des={'*':'led=255,206,110'},cle='fl')
    for n,x,z in(('av_g',-14.4,-23),('av_d',14.4,-23)): m.os(n,'racine',(x,8.2,z)); roue(m,'roue_'+n,n,x,z,dehors=1 if x>0 else -1)
    m.decor=lambda c,al,D,w,h,px,py,*r:vitre(c,al,D,w,h,px,py)
    for n,x,z in(('ar_g',-14.4,22),('ar_d',14.4,22)): roue(m,'roue_'+n,'racine',x,z,dehors=1 if x>0 else -1)
    return m
def helico():
    m=Mod('veh_helico',2.6,1024); m.pous=.25; m.os('racine'); m.os('corps','racine',(0,24,0)); f='corps'
    # cabine : plancher, nez en quatre plans, toit, portes ouvertes
    m.c(f,0,12,-40,32,5,76,'peint',des={'east':'trappe','west':'trappe'}).c(f,0,9.4,-34,25,3,62,'peint2').c(f,0,17,-38,31,1,72,'peint2',des={'up':'larme'})
    m.c(f,0,12.6,-56,27,9,17,'peint').c(f,0,10.6,-53,20,3,16,'peint2').c(f,0,13.6,-62,20,7,7,'peint').c(f,0,14.6,-66,12,5,4.4,'peint2').c(f,0,21.2,-57,26,1.4,14,'peint',(12.,0,0),(0,21.2,-44))
    m.c(f,0,43.6,-34,30,3.4,66,'peint',des={'up':'trappe'}).c(f,0,42.6,-40,27,2.4,8,'peint',(14.,0,0),(0,44,-34))
    for s in(1,-1):
        m.c(f,s*7.1,22.4,-56.6,13.2,24,.9,'verre',(-32.,0,0),(s*7.1,22.4,-56),cle='pb',des={'*':'trou'}).c(f,s*.0+s*14.2,22,-56,1.4,25,1.5,'peint2',(-32.,0,0),(s*14.2,22.4,-56))
        m.c(f,s*7.6,13.4,-62.6,8,6,.8,'verre',(-24.,s*12.,0),(s*7.6,13.4,-61),cle='nezv',des={'*':'trou'})
        m.c(f,s*15.4,17,-42,1.2,10,17,'peint',des={'east':'porte','west':'porte'}).c(f,s*15.4,27,-41,.9,15.6,15,'verre',cle='vlat',des={'*':'trou'}).c(f,s*15.4,17,-26,1.6,27.4,3,'peint2').c(f,s*15.4,17,17,1.6,27.4,18,'peint',des={'east':'txt=ARS 21,.20,.45,1','west':'txt=ARS 21,.20,.45,1'})
        m.c(f,s*16.2,17,2,1.2,27,17,'peint',des={'east':'trappe','west':'trappe'},cle='portec').c(f,s*16.8,43,-24,.8,1.2,44,'noir')   # porte coulissante, reculée
        siege(m,f,s*7.8,20,-36,'c:52,56,52'); siege(m,f,s*8.2,19,4,'c:86,80,58')
        # patins
        m.c(f,s*17,2,-40,2.2,2.2,66,'noir').c(f,s*17,2,-46,2.2,2.2,8,'noir',(28.,0,0),(s*17,3,-40))
        for z in(-26,14): m.c(f,s*14.6,3,z,1.7,10.4,2,'noir',(0,0,s*26.),(s*17,3,z+1))
        m.c(f,s*20.6,7.4,-16,3,1,18,'noir',des={'up':'larme'}).c(f,s*19,4,-8,1,4,1,'noir')
        # moyeux d'ailes et paniers à roquettes
        m.c(f,s*22,21,20,13,2.6,11,'peint',(0,0,-s*5.),(s*15,22,25)).c(f,s*25,17.4,22,1.6,3.6,6,'noir'); m.cyl(f,s*25,14,12,4.6,26,'peint2','z',7,'noir:rond',cle='panier',des={'*':'fond'})
        for a in range(6): m.cyl(f,s*25+math.cos(a*math.pi/3)*2.7,14+math.sin(a*math.pi/3)*2.7,11,.85,2,'c:150,48,36','z',4,cle='roqt')
        # turbines sur le toit
        m.c(f,s*7.4,47,-6,10,8,34,'peint',des={'east':'grille','west':'grille','up':'trappe'}).cyl(f,s*7.4,51,-12,3.9,6.4,'noir','z',7,'noir:rond',cle='entree',des={'*':'fond'}).cyl(f,s*9.4,51.6,27,3.1,9,'c:72,64,56','z',6,'noir:rond',cle='echap')
        m.c(f,s*15.8,40,31,1.4,2,1.4,'noir',des={'*':'feu' if s<0 else 'led=60,220,120'},cle='nav'+str(s))
    m.c(f,0,17,33,30,27,3,'peint2').c(f,0,47,-2,6,8,28,'peint2').c(f,0,55,2,9,3.4,14,'peint')
    # tableau de bord, manches
    m.c(f,0,17,-50,22,9,6,'noir',des={'south':'vis'}).p(f,6,19,-43.8,7,5,.3,'noir',des={'south':'ecran=1'},cle='ecr1').c(f,0,19,-43.8,4,5,.3,'noir',des={'south':'ecran=0'},cle='ecr2').p(f,7.8,18,-39.4,1,7,1,'noir',(8.,0,0)).c(f,0,18,-36,3.4,3,14,'noir',des={'up':'vis'})
    # poutre de queue : cinq tronçons qui s'affinent, dérive, stabilisateur
    m.c(f,0,20,35,26,24,8,'peint').c(f,0,24,42,20,20,9,'peint',des={'east':'grille','west':'grille'}).c(f,0,28.4,50,14.4,14.6,14,'peint').c(f,0,31.4,63,10.4,10.4,24,'peint',des={'east':'txt=ARSENAL,.10,.32,1','west':'txt=ARSENAL,.10,.32,1'}).c(f,0,33.2,86,8,7.6,26,'peint').c(f,0,34.4,110,6.6,6,16,'peint2')
    m.c(f,0,36,113,2.2,25,13,'peint',(-24.,0,0),(0,36,118)).c(f,0,27,114,2,10,8,'peint2',(18.,0,0),(0,36,118)).c(f,0,36.4,96,38,1.4,9,'peint'); m.p(f,19,32,95.6,1.2,10,10,'peint2')
    m.c(f,0,60.8,119,1.6,1.8,1.8,'noir',(-24.,0,0),(0,36,118),des={'*':'feu'},cle='feuq')
    # rotor de queue
    m.os('queue',f,(3.6,46,125)); q='queue'; m.cyl(q,1.2,46,125,1.6,3.4,'acier','x',5,'acier:rond')
    for a in(0.,90.): m.c(q,3.6,34,123.6,.6,24,2.8,'noir',(a,0,0),(3.6,46,125),cle='palq',des={'*':''})
    # mât, tête et quatre pales
    m.cyl(f,0,58,9,2.2,8,'acier','y',6); m.os('rotor',f,(0,66,9)); r='rotor'; m.cyl(r,0,64.4,9,4.2,2.8,'noir','y',7,'acier:rond').cyl(r,0,67,9,2.,2,'acier','y',6,'acier:rond')
    for a in range(4):
        A=(0,a*90.,0); P=(0,66,9); m.c(r,0,65.2,-6,2.6,1.4,14,'acier',A,P,cle='pied_p').c(r,.6,65.4,-68,5.4,.8,63,'c:44,46,48',A,P,cle='pale').c(r,.6,65.36,-70,5.5,.9,5,'c:206,160,44',A,P,cle='boutp')
    m.os('disque',f,(0,66,9)); m.c('disque',0,65.8,-68,154,.04,154,'c:30,32,34:rond',des={'*':'souffle'},cle='disq',sans='nsew',dens=.7); m.os('disque2',f,(3.7,46,125)); m.c('disque2',3.8,33.4,112.4,.04,25.2,25.2,'c:30,32,34:rond',des={'*':'souffle'},cle='disq2',sans='nsud')
    # tourelle de nez : boule optique et canon rotatif
    m.os('tourelle',f,(0,10,-54)); t='tourelle'; m.cyl(t,0,7.4,-54,4.6,4,'noir','y',7,'noir:rond'); m.os('canon',t,(0,6,-54)); c='canon'; m.c(c,0,3.2,-58,5.6,5.6,9,'noir'); 
    for a in range(6): m.cyl(c,math.cos(a*math.pi/3)*1.5,6+math.sin(a*math.pi/3)*1.5,-74,.55,17,'acier','z',4,cle='tub')
    m.cyl(c,0,6,-72.4,2.5,1.4,'noir','z',6,'noir:rond').cyl(c,0,6,-64,2.5,1.4,'noir','z',6)
    m.os('flamme',c,(0,6,-75)); 
    for a in(0.,60.,120.): m.c('flamme',0,2.4,-82,.05,7.2,8,'c:255,206,110',(0,0,a),(0,6,-78),des={'*':'led=255,206,110'},cle='fl')
    def decor(c,al,D,w,h,px,py,P,q_,k,rg,c1,base):
        c,al=vitre(c,al,D,w,h,px,py)
        if 'souffle' in D:
            a=np.hypot((px+.5)/w-.5,(py+.5)/h-.5)*2; tt=np.degrees(np.arctan2(py-h/2+.5,px-w/2+.5)); v=26+22*(np.mod(tt,90)<34)+10*np.sin(a*40); al=np.where((a<1)&(a>.05),np.where((a>.93)&(a<.985),70,v),0.); c=np.where(((a>.93)&(a<.985))[...,None],np.array((206,160,44.)),c)
        return c,al
    m.decor=decor; return m
if __name__=='__main__':
    for g in(jeep,helico): m=g(); print(m.n,sum(len(b['cubes']) for b in m.B.values()),'cubes')
