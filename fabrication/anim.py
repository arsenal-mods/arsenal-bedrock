"""Poses et animations (espace arme), partagées par le générateur et le rendu de contrôle."""
from guns import *
PA=np.array([5,22,0.]); OFF=np.array([6,-9,-1.]); PIV=np.array([0,24,0.]); ARMPOS=np.array([-13.5,-10,12.]); EYE=np.array([0,24,0.]); PIT=np.array([6,15,1.])
ARM=R(-95,45,115); RS=np.array([5,22,0.]); LS=np.array([-5,22,0.])
SFP=.62; STP=.8
pf=lambda v:[float(-v[0]),float(v[1]),float(v[2])]
def place(n,ads=False):
    g=W[n]; s=SFP; D=R(0,180,0)
    if g.simple: r,u,f,s=4.6,-4.4,11,.72; D=R(0,196,0)@R(6,0,0)
    elif ads and g.epaule: r,u,f=2.6,-4.6,9.5
    elif ads and n=='minigun': r,u,f=1.2,-7.4,12
    elif ads: r,u,f=0,-g.sight*s,9.2
    elif g.epaule: r,u,f=4.0,-5.0,10; D=R(0,184,0)
    elif n=='minigun': r,u,f=3.6,-7.2,13; D=R(0,185,0)
    elif n=='pistolet': r,u,f=3.4,-4.2,12.5; D=R(0,184,0)
    else: r,u,f=4.1,-4.7,12; D=R(0,185.5,0)@R(0,0,-2)
    return EYE+np.array([-r,u,f]),D,s
def fp_file(n,ads):
    cam,D,s=place(n,ads); return pf(ARM.T@(cam-PA-ARMPOS)+PA-OFF-PIV),euler(ARM.T@D)
def pose(n):
    g=W[n]; s=STP
    if g.epaule: rr,lift=[-78,-4,0],np.array([0,8.,3.])
    elif n=='minigun': rr,lift=[-35,-6,0],np.zeros(3)
    elif g.simple: rr,lift=[-28,0,0],np.array([0,.5,0])
    elif n=='pistolet': rr,lift=[-82,-14,0],np.array([0,.8,0])
    else: rr,lift=[-55,-12,0],np.array([0,1.6,0])
    M=Rf(rr); hand=RS+M@(np.array([6,12.5,0])-RS); gw=hand+lift; pos=M.T@(gw-RS)+RS-PIV-OFF; left=None
    if g.guard is not None:
        tg=gw+s*np.array(g.guard); best=(1e9,)
        for rx in range(-125,-19,3):
            for ry in range(-10,66,3):
                d=tg-(LS+Rf([rx,ry,0])@np.array([-1,-10,0.])); sh=np.clip(d,[-1,-2,-5],[4,2.5,0]); c=np.linalg.norm(d-sh)*10+np.linalg.norm(sh)
                if c<best[0]: best=(c,[rx,ry,0],sh)
        left=(best[1],best[2])
    return dict(right=rr,left=left,file=(pf(pos),euler(M.T)),grip=gw,s=s)
def kick_file(n,d,rot):
    """secousse voulue dans l'espace caméra -> valeurs pour l'os rightitem du joueur (vue 1re personne)"""
    cam,D,s=place(n); q0=PA+ARM.T@(cam-PA-ARMPOS); K=ARM.T@R(*rot)@ARM
    return pf(ARM.T@np.array(d,float)+q0-PIT-K@(q0-PIT)),euler(K)

class Track:
    def __init__(s,*k): s.k=[(t,np.array(v,float)) for t,v in k]
    def __call__(s,t):
        if t<=s.k[0][0]: return s.k[0][1]
        for (a,u),(b,v) in zip(s.k,s.k[1:]):
            if t<=b: f=(t-a)/max(1e-9,b-a); f=f*f*(3-2*f); return u+(v-u)*f
        return s.k[-1][1]
Z=(0,0,0)
RELOAD={'pistolet':40,'smg':52,'fusil_assaut':60,'mitrailleuse':108,'minigun':110,'pompe_auto':70,'sniper':76,'lance_roquettes':76,'lance_missiles':88,'lance_grenades':96,'dmr':64,'antimateriel':92,'lance_flammes':88,'antidrone':70,'mortier':64} # ticks
FAM={'fusil_assaut':'assaut','mitrailleuse':'lourd','minigun':'lourd','pompe_auto':'pompe','dmr':'assaut','antimateriel':'sniper','lance_flammes':'lourd','antidrone':'smg'}
# instants forts mesurés dans les sons (s) : chargeur qui lâche, qui s'enclenche, culasse tirée, culasse relâchée
CALE={'pistolet':(.20,.205,.129,.269),'smg':(.133,.147,.077,.317),'assaut':(.053,.152,.072,.325),'lourd':(.10,.45,.054,.678),'pompe':(.062,.38,.056,.602),'sniper':(.181,.434,.072,.739)}
F_OUT,F_IN,F_TAPE,F_BOLT=.225,.575,.665,.785
def reload_events(n):
    """[(tick, son, volume)] : chaque bruit tombe sur son geste"""
    g=W[n]; T=RELOAD[n]; L=T/20
    if n=='lance_grenades': return [(1,'gant',.7),(round(T*.1),'tube_verrou',.6),*[(round(T*(.215+i*.092)),'obus',1.) for i in range(6)],(round(T*.79),'zoom',.7),(round(T*.86),'tube_verrou',1.),(round(T*.93),'gant',.6)]
    if g.epaule: return [(1,'gant',.8),(round(T*.13),'tube_verrou',.45),(round(T*.25),'gant',.8),(round(T*.44),'tube_mis',1.),(round(T*.64),'tube_verrou',1.),(round(T*.76),'tape',.9),(round(T*.9),'gant',.6)]
    f=FAM.get(n,n); a,b,c,d=CALE[f]; q=lambda fr,lead:max(1,round((fr*L-lead)*20))
    return [(1,'gant',.8),(q(F_OUT,a),f+'_sorti',1.),(round(T*.40),'gant',.8),(q(F_IN,b),f+'_mis',1.),(round(T*F_TAPE),'tape',.85),(q(F_BOLT,c),f+'_culasse',1.),(round(T*.93),'gant',.6)]
def reload_tracks(n):
    """temps normalisé 0..1 ; {os:(position,rotation)}"""
    g=W[n]; L=RELOAD[n]/20; gu=np.array(g.guard,float); m=np.array(g.mag,float); hand=m-gu; bo=np.array(g.bolt,float)-gu; A=np.array
    if g.epaule: # on bascule le tube, l'ogive entre par l'avant, quart de tour, une tape, retour à l'épaule
        far=A([-3,-9,2.]); front=m-gu; gros=n=='mortier'
        return {'corps':(Track((0,Z),(.06,(.4,.6,.6)),(.15,(1.8,-1.9,2.6)),(.3,(1.6,-1.6,2.6)),(.44,(1.9,-1.9,2.4)),(.60,(1.6,-1.7,2.0)),(.64,(1.6,-1.5,3.1)),(.69,(1.7,-1.8,2.4)),(.755,(1.7,-1.8,2.4)),(.78,(1.6,-1.4,3.)),(.83,(1.5,-1.6,2.3)),(.92,(-.3,.7,-.4)),(.96,(.1,-.2,.2)),(1,Z)),
                         Track((0,Z),(.06,(-5,-3,3)),(.15,(19,17,-14)),(.3,(17,15,-12)),(.44,(20,18,-15)),(.60,(17,15,-12)),(.64,(10,14,-8)),(.69,(18,16,-13)),(.755,(18,16,-13)),(.78,(12,15,-9)),(.83,(17,15,-12)),(.92,(-6,-3,4)),(.96,(2,1,-1)),(1,Z))),
          'chargeur':(Track((0,Z),(.02,(-9,-60,-6)),(.20,(-9,-60,-6)),(.30,(-5,-15,-9)),(.38,(-1.8,-3.4,-10.5)),(.44,(0,0,-9.5)),(.49,(0,0,-9)),(.60,(0,0,-.8)),(.64,Z),(1,Z)),
                      Track((0,Z),(.02,(24,0,-90)),(.30,(22,-8,-90)),(.38,(6,-4,-90)),(.44,(0,0,-90)),(.60,(0,0,-90)),(.66,Z),(1,Z))),
          'bras_g':(Track((0,Z),(.12,far),(.20,front+(-9,-62,-6)),(.30,front+(-5,-17,-9)),(.38,front+(-1.8,-5.4,-10.5)),(.44,front+(0,-2,-9.5)),(.49,front+(0,-2,-9)),(.60,front+(0,-2,-.8)),(.66,front+(.6,-1.6,0)),(.72,front+(-1.5,-2.6,-4)),(.755,front+(-.4,-1.4,-2.6)),(.775,front+(0,-1,-.6)),(.83,front+(-2,-3,-1)),(.92,Z),(1,Z)),Track((0,Z),(.30,(10,0,0)),(.60,Z),(.66,(0,0,26)),(.74,Z),(1,Z)))}
    if n=='lance_grenades': # barillet basculé, six obus un par un, coup de poignet qui le fait tourner et refermer
        shots=[(.17+i*.092+o,hand+A([-4,-2,3])+A([0,-3.4 if o==0 else 0,2.4 if o==0 else 0])) for i in range(6) for o in (0,.046)]
        nod=[(.216+i*.092+o,(20+(2.6 if o==0 else 0),-8,-28-(2 if o==0 else 0))) for i in range(6) for o in (0,.03)]
        spin=[(.10,Z)]+[x for i in range(6) for x in ((.225+i*.092,(0,0,60*i)),(.258+i*.092,(0,0,60*(i+1))))]+[(.775,(0,0,360)),(.86,(0,0,1080)),(1,(0,0,1080))]
        return {'corps':(Track((0,Z),(.05,(.2,.5,.5)),(.12,(0,1.1,1.4)),(.76,(0,.9,1.2)),(.80,(-1.2,1.7,1.)),(.86,(.7,.6,.6)),(.90,(-.2,.9,.9)),(1,Z)),Track((0,Z),(.05,(-4,2,6)),(.12,(21,-8,-28)),*nod,(.755,(20,-8,-26)),(.80,(14,-12,-46)),(.86,(6,-2,16)),(.90,(8,-3,-6)),(1,Z))),
          'chargeur':(Track((0,Z),(.09,Z),(.125,(-3.7,-.8,0)),(.14,(-3.4,-.6,0)),(.82,(-3.4,-.6,0)),(.86,Z),(1,Z)),Track(*spin)),
          'bras_g':(Track((0,Z),(.12,hand+(-3,-4,1)),*shots,(.76,hand+(-3,-3,1)),(.80,hand+(-4.4,-4,1.5)),(.86,hand+(0,-3,0)),(.93,Z),(1,Z)),Track((0,Z),(1,Z)))}
    f=FAM.get(n,n); a,b,c,d=CALE[f]; pt=(d-c)/L; heavy=n in('mitrailleuse','minigun','lance_flammes','antimateriel'); P=n=='pistolet'
    down=A([-2,-15,3.]) if not heavy else A([-7,-14,4.]); 
    if n in('mitrailleuse','minigun'): down=A([-12,-11,4.])
    k=.62 if n=='minigun' else .8 if heavy else 1.; rb,rr=F_BOLT+pt*.8,F_BOLT+pt
    fin_=min(.985,rr+.02); q=(1-fin_)
    y=lambda x,y_,z:(x*k,y_*k,z*k); up=(-2.8,4.0,2.0) if not P else (-2.0,4.6,1.6)
    roll=-34 if not P else -46; yaw_=29 if not heavy else 20
    # coup d'œil dans le puits, chargeur jeté, attente main au gilet, chargeur neuf présenté puis claqué, tape, culasse, contrôle
    body=(Track((0,Z),(.05,y(.5,-.9,.8)),(.13,y(*up)),(.205,y(up[0],up[1]-.1,up[2])),(F_OUT+.012,y(up[0]+.3,up[1]-1.1,up[2]+.2)),(.28,y(up[0]-.3,up[1]+.35,up[2])),(.36,y(up[0],up[1]-.1,up[2]+.3)),(.46,y(up[0]+.2,up[1]+.25,up[2])),(F_IN-.02,y(up[0],up[1]-.35,up[2])),(F_IN+.008,y(up[0],up[1]+1.35,up[2]-.4)),(.62,y(up[0],up[1]-.1,up[2])),(F_TAPE-.012,y(up[0],up[1]-.3,up[2])),(F_TAPE+.008,y(up[0]+.1,up[1]+1.0,up[2]-.2)),(.705,y(up[0]+.4,up[1]-.4,up[2])),(F_BOLT-.02,y(-.2,1.5,1.1)),(rb,y(-.1,1.3,2.0)),(rr,y(-.1,1.35,2.1)),(min(fin_,rr+.018),y(-.1,1.6,-.7)),(fin_+q*.25,y(.2,.9,.5)),(fin_+q*.62,y(.1,-.35,.2)),(1,Z)),
          Track((0,Z),(.05,y(5,3,7)),(.13,y(10,yaw_,roll)),(.205,y(11,yaw_,roll-2)),(F_OUT+.012,y(6,yaw_+2,roll+3)),(.28,y(13,yaw_-3,roll-4)),(.36,y(10,yaw_+2,roll+2)),(.46,y(12,yaw_-2,roll-3)),(F_IN-.02,y(10,yaw_,roll-1)),(F_IN+.008,y(18,yaw_-1,roll-3)),(.62,y(10,yaw_,roll+1)),(F_TAPE-.012,y(11,yaw_,roll)),(F_TAPE+.008,y(16,yaw_-1,roll-2)),(.705,y(9,yaw_*.4,roll*.5)),(F_BOLT-.02,y(7,-5,17)),(rb,y(10,-6,21)),(rr,y(10,-6,21)),(min(fin_,rr+.018),y(2,-4,10)),(fin_+q*.25,y(6,-3,12)),(fin_+q*.62,y(-2,1,-3)),(1,Z)))
    if heavy: thr=down
    else: thr=down+A([-3,-10,1.])
    mag=(Track((0,Z),(F_OUT-.012,Z),(F_OUT+.012,down*.10),(.262,down*.34),(.32,thr),(.33,thr*1.25),(.415,down*1.35),(.475,down*.42),(.515,down*.20+A([0,0,.5])),(F_IN-.028,down*.13),(F_IN,Z),(1,Z)),
         Track((0,Z),(F_OUT,Z),(.262,(-10,0,-6)),(.32,(-46,14,-40)),(.33,(-46,14,-40)),(.415,(24,18,26)),(.475,(14,-24,14)),(.515,(-9,0,0)),(F_IN-.028,(-6,0,0)),(F_IN,Z),(1,Z)))
    palm=hand+A([0,-1.5,0]); bolt_hand=bo
    arm=(Track((0,Z),(.05,(.2,-.6,.3)),(.155,hand+(-.6,-2.2,.4)),(.20,hand+(0,-.2,0)),(F_OUT-.012,hand),(F_OUT+.012,hand+down*.10),(.262,hand+down*.34),(.32,hand+down*1.3),(.36,hand+down*1.5+(-2,-3,2)),(.415,hand+down*1.35),(.475,hand+down*.42),(.515,hand+down*.20+(0,0,.5)),(F_IN-.028,hand+down*.13),(F_IN,hand),(.605,hand+(0,-.2,0)),(F_TAPE-.03,palm+(-.3,-3.6,.4)),(F_TAPE,palm),(.695,palm+(-.6,-1.4,.2)),(F_BOLT-.015,bolt_hand),(rb,bolt_hand+(0,0,g.pull)),(rr-.004,bolt_hand+(0,0,g.pull)),(min(fin_,rr+.03),bolt_hand+(-1.1,.9,g.pull+1.4)),(fin_+q*.6,bolt_hand*.2),(1,Z)),
         Track((0,Z),(.155,(0,0,10)),(.262,(-8,0,6)),(.415,(8,0,14)),(F_IN,Z),(F_TAPE,(16,0,0)),(.72,Z),(F_BOLT,(0,0,-14)),(rr,(0,0,-14)),(1,Z)))
    out={'corps':body,'chargeur':mag,'bras_g':arm,'culasse':(Track((0,Z),(F_BOLT-.004,Z),(rb,(0,0,g.pull)),(rr-.004,(0,0,g.pull)),(min(fin_,rr+.012),Z),(1,Z)),Track((0,Z),(1,Z)))}
    if n=='sniper': # verrou levé avant de tirer, rabattu après
        out['culasse']=(out['culasse'][0],Track((0,Z),(F_BOLT-.03,Z),(F_BOLT-.004,(0,0,48)),(min(fin_,rr+.012),(0,0,48)),(min(.99,rr+.04),Z),(1,Z)))
    if n=='minigun': out.pop('culasse'); out['barillet']=(Track((0,Z),(1,Z)),Track((0,Z),(.30,Z),(.55,(0,0,-120)),(F_IN,(0,0,-120)),(.74,(0,0,-120)),(.97,(0,0,600)),(1,(0,0,600))))
    return out
INSPECTE=2.6
def inspect_tracks(n):
    """arme pleine, on frappe dans le vide : elle tourne devant les yeux, flanc gauche puis droit"""
    k=.6 if n in('minigun','mitrailleuse','lance_flammes') or W[n].epaule else 1.; y=lambda *v:tuple(x*k for x in v)
    return {'corps':(Track((0,Z),(.08,y(.4,-.8,.5)),(.24,y(-2.6,3.2,2.2)),(.40,y(-2.2,3.6,2.4)),(.56,y(-1.0,3.0,2.8)),(.72,y(-.7,3.2,2.6)),(.88,y(.3,-.6,.2)),(1,Z)),
                     Track((0,Z),(.08,y(4,2,6)),(.24,y(10,30,-34)),(.40,y(14,38,-40)),(.56,y(8,-34,30)),(.72,y(12,-40,36)),(.88,y(-4,2,-4)),(1,Z))),
            'bras_g':(Track((0,Z),(.14,(-1,-5,2)),(.24,(-3,-13,4)),(.76,(-3,-13,4)),(.9,(-.4,-1,.4)),(1,Z)),Track((0,Z),(1,Z)))}
SORTIE=.62
def draw_tracks(n):
    """l'arme monte, dépasse un peu, se cale"""
    h=1.25 if W[n].epaule or n in('minigun','mitrailleuse','antimateriel','lance_flammes') else 1.
    return {'corps':(Track((0,(3*h,-15*h,3)),(.45,(.5,.4,-.6)),(.62,(-.3,.9,.3)),(.8,(.1,-.35,.1)),(1,Z)),Track((0,(46*h,-26,38)),(.45,(4,-4,-6)),(.62,(-7,2,-3)),(.8,(2,-1,1.5)),(1,Z))),
            'bras_g':(Track((0,(-4,-12,5)),(.35,(-3,-7,3)),(.66,Z),(1,Z)),Track((0,Z),(1,Z)))}
def kick_tracks(n):
    """tir : secousse caméra (d, rot) en secondes"""
    k=W[n].kick; L=.13 if k<1.5 else .34
    if n in('sniper','antimateriel'): L=.42
    return L,Track((0,Z),(min(.03,L*.2),(0,.12*k,-.85*k)),(L*.55,(0,.05*k,-.22*k)),(L,Z)),Track((0,Z),(min(.03,L*.2),(-1.5*k,.35*k*(1 if n!='smg' else -1),.5*k)),(L*.6,(-.4*k,0,0)),(L,Z))
def cycle_tracks(n):
    """pièces mobiles pendant le tir, en secondes : {os:...}, durée"""
    p=W[n].pull
    if n=='sniper': return 1.25,{'culasse':(Track((0,Z),(.42,Z),(.62,(0,0,p)),(.76,(0,0,p)),(.95,Z),(1.25,Z)),Track((0,Z),(.32,Z),(.42,(0,0,48)),(.95,(0,0,48)),(1.05,Z),(1.25,Z))),
        'corps':(Track((0,Z),(.3,Z),(.5,(0,.4,.6)),(1,(0,.4,.6)),(1.25,Z)),Track((0,Z),(.3,Z),(.5,(4,-3,9)),(1,(4,-3,9)),(1.25,Z))),
        'bras_d':(Track((0,Z),(.25,Z),(.4,(1.9,1.9,1.4)),(.62,(1.9,2.1,1.4+p)),(.76,(1.9,2.1,1.4+p)),(.95,(1.9,1.9,1.4)),(1.2,Z),(1.25,Z)),Track((0,Z),(1.25,Z)))}
    if n in('lance_roquettes','lance_missiles','minigun','lance_grenades','mortier','lance_flammes','antidrone'): return .3,({'chargeur':(Track((0,Z),(.3,Z)),Track((0,Z),(.05,Z),(.22,(0,0,60)),(.3,(0,0,60))))} if n=='lance_grenades' else {})
    if n=='antimateriel': return .3,{'culasse':(Track((0,Z),(.04,(0,0,p)),(.1,(0,0,p)),(.2,Z),(.3,Z)),Track((0,Z),(.3,Z)))}
    return .16,{'culasse':(Track((0,Z),(.03,(0,0,p)),(.05,(0,0,p)),(.095,Z),(.16,Z)),Track((0,Z),(.16,Z)))}
SPRINT=(np.array([-.8,-1.6,1.]),np.array([-14,34,16.]))
