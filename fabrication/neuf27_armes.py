# ================================================================ ARMES
RIFLES={'fusil_assaut':(54,39),'dmr':(58,42),'smg':(47,34),'pistolet':(36,27)} # ticks : chargeur vide, balles restantes
ARMES=list(RELOAD); REC={}
SONS={'fusil_assaut':([[.05,'gant',.8],[.58,'assaut_sorti',1,1.1],[.66,'passage',.12,1.8],[1.1,'gant',.7],[1.32,'douille',.35,.5],[1.47,'assaut_mis',1],[2.0,'assaut_culasse',.9,1.12],[2.02,'tape',1],[2.45,'gant',.5]],[[.05,'gant',.8],[.62,'assaut_sorti',.9,1.05],[.8,'gant',.6],[1.09,'assaut_mis',1,1.03],[1.45,'gant',.6]])}
T_OUT,T_IN,T_BOLT=.232,.556,.762; OUT2,IN2=.335,.575
def sons_rifle(n):
    if n in SONS: return SONS[n]
    f=FAM.get(n,n); a,b,c,_=CALE[f]; L,M=RIFLES[n][0]/20,RIFLES[n][1]/20
    return ([[.05,'gant',.8],[T_OUT*L-a,f+'_sorti',1,1.08],[T_OUT*L+.06,'passage',.12,1.8],[.41*L,'gant',.7],[T_IN*L-b,f+'_mis',1],[T_BOLT*L-c,f+'_culasse',1,1.08],[T_BOLT*L-.02,'tape',.9],[.91*L,'gant',.5]],
            [[.05,'gant',.8],[OUT2*M-a+.02,f+'_sorti',.9,1.05],[.41*M,'gant',.6],[IN2*M-b,f+'_mis',1,1.03],[.75*M,'gant',.6]])
tick=lambda l:[[max(1,round(e[0]*20)),*e[1:]] for e in sorted(l,key=lambda e:e[0])]
def rifle(n):
    """Chargeur vide : coup de poignet qui l'éjecte, neuf enclenché, arrêtoir claqué. Balles restantes : l'ancien et le neuf dans la même main"""
    g=W[n]; gu=A_(g.guard,float); hand=A_(g.mag,float)-gu; bo=A_(g.bolt,float)-gu; down=A_([-2,-15,3.]); pull=g.pull; P=n=='pistolet'; k=.86 if P else .94 if n=='smg' else 1.; cote_bolt=-1. if g.bolt[0]<0 else 1.
    L=RIFLES[n][0]/20; y=lambda q:Courbe(*[(a[0],A_(a[1],float)*k,*a[2:]) for a in q])
    c_p=y([(0,Z),(.05,(.6,-1.1,.9)),(.14,(-1.7,3.0,1.4)),(.205,(-2.5,3.8,2.1)),(.245,(-3.6,4.7,2.7)),(.31,(-2.1,3.4,1.7)),(.42,(-2.7,4.0,2.1)),(.50,(-2.6,4.2,2.2)),(.555,(-2.6,3.9,2.1)),(.64,(-2.3,3.7,1.8)),(.72,(-1.2,2.7,1.2)),(.80,(-.6,1.8,.8)),(.90,(.1,.2,.3)),(1,Z)])
    c_r=y([(0,Z),(.05,(7,5,11)),(.14,(12,24,-16)),(.205,(15,27,-40)),(.245,(5,20,30)),(.31,(10,26,-14)),(.42,(13,31,-37)),(.50,(12,31,-36)),(.555,(12,30,-35)),(.64,(10,24,-26)),(.72,(8,9,-6)),(.80,(6,-2,10)),(.90,(-1,0,2)),(1,Z)])
    body=(ressort(c_p,L,5.2,.58,[(T_IN,(0,46*k,-14)),(T_BOLT,(6,-10,-46*k)),(T_OUT,(0,-14,0))]),ressort(c_r,L,5.0,.56,[(T_IN,(320*k,0,-60)),(T_BOLT,(-190*k,60,240*k)),(T_OUT,(90,0,160*k))]))
    mag=(Courbe((0,Z),(T_OUT-.004,Z,1),(T_OUT+.03,(-1.6,-4.6,.8)),(T_OUT+.075,(-8,-12,3)),(T_OUT+.13,(-20,-28,8)),(T_OUT+.135,(-30,-60,8)),(.36,(-10,-34,4)),(.43,down*.62+A_([-2,1,-1])),(.50,A_([-.4,-3.4,1.3])),(.535,A_([0,-1.5,.35])),(T_IN,Z,1),(.60,A_([0,-.35,0])),(.625,Z),(1,Z)),
         Courbe((0,Z),(T_OUT,Z,1),(T_OUT+.03,(-6,8,-20)),(T_OUT+.075,(-30,40,-95)),(T_OUT+.13,(-60,80,-190)),(.135+T_OUT,(20,0,30)),(.36,(28,22,30)),(.43,(20,-14,16)),(.50,(-17,-3,3)),(.535,(-13,0,0)),(T_IN,Z,1),(1,Z)))
    arm=(Courbe((0,Z),(.05,(.2,-.8,.4)),(.13,(-3,-7,3)),(.22,(-9,-26,8)),(.30,(-12,-40,6)),(.36,hand+A_([-10,-34,4])),(.43,hand+down*.62+A_([-2,1,-1])),(.50,hand+A_([-.4,-3.4,1.3])),(.535,hand+A_([0,-1.5,.35])),(T_IN,hand,1),(.60,hand+A_([0,-.35,0])),(.625,hand),(.68,bo+A_([-5.4,-2.4,1.])),(.735,bo+A_([-6.2,.4,.4])),(T_BOLT,bo+A_([-3.3,.2,0]),1),(.80,bo+A_([-4.4,-1.6,-1])),(.90,(-.5,-.9,.2)),(1,Z)),
         Courbe((0,Z),(.13,(0,0,12)),(.36,(10,0,18)),(.50,(-6,0,4)),(T_IN,Z),(.66,(10,-8,-10)),(.735,(16,-10,-34)),(T_BOLT,(8,-6,-22)),(.90,Z),(1,Z)))
    bolt=(Courbe((0,(0,0,pull)),(T_BOLT-.004,(0,0,pull),1),(T_BOLT+.012,(0,0,-.2),1),(T_BOLT+.03,Z),(1,Z)),NUL[0])
    vide=pistes(bras({'corps':body,'chargeur':mag,'bras_g':arm,'culasse':bolt},n),L); vide['chargeur_2']={'scale':0.0}
    M=RIFLES[n][1]/20; cote=A_([-3.6,-1.4,-.6])
    c_p=y([(0,Z),(.06,(.3,-.7,.5)),(.18,(-1.6,2.2,1.3)),(.34,(-1.9,2.6,1.5)),(.52,(-1.8,2.8,1.5)),(.64,(-1.6,2.3,1.2)),(.80,(-.4,.8,.5)),(.91,(.1,-.1,.1)),(1,Z)]); c_r=y([(0,Z),(.06,(4,3,6)),(.18,(9,17,-21)),(.34,(10,19,-24)),(.52,(9,20,-23)),(.64,(8,14,-16)),(.80,(4,2,1)),(.91,(-1,0,1)),(1,Z)])
    body=(ressort(c_p,M,5.6,.6,[(OUT2,(0,-20,4)),(IN2,(0,40*k,-10))]),ressort(c_r,M,5.4,.58,[(OUT2,(-90*k,0,60)),(IN2,(260*k,0,-50))]))
    old_=(Courbe((0,Z),(OUT2-.01,Z,1),(.40,A_([-.6,-4.6,1.])),(.47,A_([-3.8,-6.2,.6])),(.55,A_([-4.4,-2.6,0])),(.64,A_([-6,-6,1.])),(.74,A_([-9,-24,3.])),(1,A_([-9,-60,3.]))),Courbe((0,Z),(.40,(-7,0,-4)),(.55,(-3,0,-9)),(.74,(-22,0,-24)),(1,(-22,0,-24))))
    new_=(Courbe((0,A_([-12,-40,4.])),(.10,A_([-11,-26,4.])),(.22,cote+A_([-1,-3.4,.4])),(OUT2,cote),(.40,cote+A_([0,-5.2,1.2])),(.47,A_([-.4,-5.4,1.4])),(.535,A_([0,-1.7,.4])),(IN2,Z,1),(1,Z)),Courbe((0,(24,10,26)),(.22,(-4,0,-10)),(OUT2,(0,0,-8)),(.47,(-11,0,2)),(.535,(-10,0,0)),(IN2,Z,1),(1,Z)))
    arm=(Courbe((0,Z),(.06,A_([-6,-18,4.])),(.10,hand+A_([-11,-26,4.])),(.22,hand+cote*.5+A_([-1,-3.4,.4])),(OUT2,hand+cote*.4),(.40,hand+cote*.4+A_([0,-5,1.])),(.47,hand+A_([-2,-5.6,1.])),(.535,hand+A_([-1.6,-2,.3])),(IN2,hand+A_([-1.6,-.2,0]),1),(.64,hand+A_([-6,-6,1.])),(.74,hand+A_([-9,-24,3.])),(.84,(-3,-8,2)),(.94,(0,-.5,.1)),(1,Z)),Courbe((0,Z),(.10,(10,0,16)),(.22,(0,0,6)),(IN2,Z),(.74,(-8,0,8)),(.94,Z),(1,Z)))
    tac=pistes(bras({'corps':body,'chargeur':old_,'chargeur_2':new_,'bras_g':arm},n),M); a=f'v.rt>={M-.01:.3f}'; tac['chargeur']['scale']=f'{a}?1.0:(v.rt>{M*.75:.3f}?0.0:1.0)'; tac['chargeur_2']['scale']=f'(v.rt<0.02||{a})?0.0:1.0'
    for c in('position','rotation'): tac['chargeur'][c]={**{t:v for t,v in tac['chargeur'][c].items() if float(t)<=M*.96},f'{M*.965:.4f}':[0,0,0],f'{M:.4f}':[0,0,0]}
    # inspection : on entrouvre la culasse pour voir la balle, on retourne l'arme
    LI=3.6; TO,TF=.40,.505
    c_p=y([(0,Z),(.05,(.3,-.8,.4)),(.16,(-2.2,3.0,2.6)),(.28,(-2.4,3.4,3.0)),(.36,(-1.7,3.2,3.4)),(.50,(-1.5,3.3,3.5)),(.60,(-.6,2.6,2.6)),(.70,(-1.2,3.0,3.0)),(.80,(-1.0,3.2,3.0)),(.92,(.3,-.5,.2)),(1,Z)]); c_r=y([(0,Z),(.05,(4,2,6)),(.16,(12,36,-30)),(.28,(16,42,-38)),(.36,(18,20,-12)),(.50,(20,16,-8)),(.60,(4,-14,20)),(.70,(10,-38,34)),(.80,(13,-44,40)),(.92,(-3,1,-3)),(1,Z)])
    insp=pistes(bras({'corps':(ressort(c_p,LI,4.2,.6,[(TF,(2,-6,-34*k))]),ressort(c_r,LI,4.0,.6,[(TF,(-70*k,10,90*k))])),
     'bras_g':(Courbe((0,Z),(.06,(-1,-4,2)),(.16,(-3,-13,4)),(.28,(-4,-12,4)),(.34,bo+A_([-3.6,-1.2,.6])),(TO-.02,bo+A_([-2.6,.1,0]),1),(TO+.02,bo+A_([-2.6,.1,pull*.55])),(TF-.01,bo+A_([-2.6,.1,pull*.55]),1),(TF+.02,bo+A_([-3.6,.8,1.2])),(.62,(-4,-12,4)),(.82,(-3,-12,4)),(.93,(-.3,-1,.3)),(1,Z)),Courbe((0,Z),(.34,(4,-6,-22)),(TF,(4,-6,-22)),(.62,Z),(1,Z))),
     'culasse':(Courbe((0,Z),(TO-.02,Z,1),(TO+.02,(0,0,pull*.55)),(TF-.01,(0,0,pull*.55),1),(TF+.006,Z,1),(1,Z)),NUL[0])},n),LI)
    # première sortie : elle arrive de la hanche, on l'arme, on épaule
    LS=1.05; TP,TL_=.50,.62
    c_p=y([(0,(4,-17,5)),(.20,(.4,-3.2,1.)),(.36,(-1.2,2.4,1.6)),(.50,(-1.0,2.3,1.5)),(.66,(-.8,2.0,1.1)),(.84,(.1,.2,.1)),(1,Z)]); c_r=y([(0,(52,-34,46)),(.20,(18,-16,10)),(.36,(9,-7,16)),(.50,(10,-6,20)),(.66,(6,-4,12)),(.84,(-1,0,-1)),(1,Z)])
    sort=pistes(bras({'corps':(ressort(c_p,LS,5,.6,[(TL_,(4,-8,-56*k))]),ressort(c_r,LS,4.8,.6,[(TL_,(-150*k,30,200*k))])),'bras_g':(Courbe((0,(-6,-22,6)),(.20,(-4,-9,4)),(.36,bo+A_([-2.6,.2,-.2])),(.42,bo+A_([-2.4,.1,0]),1),(TP+.03,bo+A_([-2.4,.1,pull])),(TL_-.02,bo+A_([-2.5,.2,pull]),1),(TL_+.03,bo+A_([-3.6,1.2,pull+1.6])),(.84,(-.4,-.8,.2)),(1,Z)),Courbe((0,Z),(.36,(4,-6,-24)),(TL_,(4,-6,-24)),(.84,Z),(1,Z))),
     'culasse':(Courbe((0,Z),(.42,Z,1),(TP+.03,(0,0,pull)),(TL_-.02,(0,0,pull),1),(TL_+.004,(0,0,-.15),1),(TL_+.03,Z),(1,Z)),NUL[0])},n),LS)
    v,t=sons_rifle(n); REC[n]={'b':RELOAD[n],'t':RIFLES[n][0],'chute':round(RIFLES[n][0]*(T_OUT+.02)),'e':tick(v),'tac':{'t':RIFLES[n][1],'e':tick(t)},'armer':FAM.get(n,n)+'_culasse'}
    return dict(vide=(vide,L),tac=(tac,M),insp=(insp,LI),sort=(sort,LS))
def lourde(n):
    """Les autres armes : mêmes gestes qu'avant, mais liés, avec leur poids et leurs chocs ; rechargement court quand il reste des balles"""
    T=RELOAD[n]; L=T/20; tr=reload_tracks(n); g=W[n]; clip=not g.epaule and n!='lance_grenades'; out={}
    ch=[(F_OUT,(0,-12,0)),(F_IN,(0,30,-8)),(F_TAPE,(0,22,-6)),(F_BOLT+.06,(4,-6,-30))] if clip else [(.64,(0,6,26)),(.78,(0,6,24))] if g.epaule else [(.86,(6,-8,-8))]; cr=[(t,(8*abs(b)*(1 if t<.7 else -1),0,-2*b)) for t,(a,b,c) in ch]
    def lie(q,L,ch,cr,f=4.8): return {**q,'corps':(ressort(q['corps'][0],L,f,.62,ch),ressort(q['corps'][1],L,f*.96,.6,cr))}
    q=lie(tr,L,ch,cr); out['vide']=(pistes(bras(q,n) if clip else q,L),L); REC[n]={'b':T,'t':T,'chute':round(T*.31),'e':[list(e) for e in reload_events(n)]}
    if clip:
        M=round(T*.74)/20; U=.70/.86; w=lambda t:1-(lambda x:x*x*(3-2*x))(min(1,max(0,(t-.86)/.14))); z=lambda c:(lambda t:np.asarray(c(min(.70,t*U)),float)*w(t))
        k={o:(z(p),z(r)) for o,(p,r) in tr.items() if o in('corps','chargeur','bras_g')}; k=lie(k,M,[(t/U,i) for t,i in ch[:3]],[(t/U,i) for t,i in cr[:3]]); out['tac']=(pistes(bras(k,n),M),M)
        REC[n]['tac']={'t':round(T*.74),'e':[[max(1,round(e[0]/T/U*T*.74)),*e[1:]] for e in reload_events(n) if e[0]/T<.70]+[[round(T*.74*.92),'gant',.6]],'chute':round(T*.74*.31/U)}
    i=inspect_tracks(n); out['insp']=(pistes(lie(i,INSPECTE,[],[],4.),INSPECTE),INSPECTE); d=draw_tracks(n); out['court']=(pistes(lie(d,SORTIE,[],[],6.),SORTIE),SORTIE)
    return out
# --- le poids : un ressort calculé dans l'arme elle-même. Chaque balle, chaque coup de souris, chaque pas le pousse
def vivant(k,masse=1.,mont=1.,f=(7.5,6.2),z=.42,roulis=1.):
    """k : force du recul ; masse : lenteur ; mont : relèvement du canon. Une seule mécanique pour le tir, la visée, la marche et les sauts"""
    kp,kr=(2*math.pi*f[0]/masse)**2,(2*math.pi*f[1]/masse)**2; cp,cr=2*z*2*math.pi*f[0]/masse,2*z*2*math.pi*f[1]/masse
    lent=min(1.8,1+max(0,masse-1)*.7); jp,jr=kp/(2*math.pi*7.5)**2*lent,kr/(2*math.pi*6.2)**2*lent # une arme lourde traîne un peu plus, jamais au point de quitter l'écran
    return ["v.dd=math.min(q.delta_time,0.033);","v.dt=math.min(q.delta_time,0.1);","v.coup=(v.s!=(v.sz??v.s))?1.0:0.0;","v.sz=v.s;","v.al1=v.coup>0.5?math.random(-1.0,1.0):(v.al1??0.0);","v.al2=v.coup>0.5?math.random(0.75,1.25):(v.al2??1.0);",
     # regard : écart depuis l'image précédente, ramené entre -180 et 180, puis limité
     "v.cy=q.camera_rotation(1);","v.cx=q.camera_rotation(0);","v.dry=(v.cyz??v.cy)-v.cy;","v.drx=v.cx-(v.cxz??v.cx);","v.cyz=v.cy;","v.cxz=v.cx;","v.dry=v.dry>180.0?v.dry-360.0:(v.dry<-180.0?v.dry+360.0:v.dry);","v.dry=c.is_first_person?math.clamp(v.dry,-14.0,14.0):0.0;","v.drx=c.is_first_person?math.clamp(v.drx,-14.0,14.0):0.0;",
     # réception d'un saut
     "v.sol=q.is_on_ground?1.0:0.0;","v.chu=(v.sol>0.5&&(v.solz??1.0)<0.5)?math.clamp((v.vsz??0.0)*-0.13,0.0,1.5):0.0;","v.solz=v.sol;","v.vsz=q.vertical_speed;","v.pq=q.modified_distance_moved*0.11;",
     f"v.pzv=(v.pzv??0.0)+v.coup*{118*k:.1f}*v.al2;",f"v.pyv=(v.pyv??0.0)+v.coup*{16*k:.1f}-v.chu*{26*jp:.1f};",f"v.pxv=(v.pxv??0.0)+v.coup*{13*k:.1f}*v.al1-v.dry*{5.2*jp:.2f};",
     f"v.rxv=(v.rxv??0.0)+v.coup*{-150*k*mont:.1f}*v.al2+v.drx*{13*jr:.2f}+v.chu*{70*jr:.1f};",f"v.ryv=(v.ryv??0.0)+v.coup*{52*k:.1f}*v.al1+v.dry*{13*jr:.2f};",f"v.rzv=(v.rzv??0.0)+v.coup*{95*k*roulis:.1f}*v.al1+v.dry*{15*jr:.2f};",
     # ressorts résolus exactement : même mouvement à 30, 60 ou 120 images par seconde, sans jamais s'emballer
     *[l for g_,K,C,axes in(('a',kp,cp,('px','py')),('b',kp*1.7,cp*1.35,('pz',)),('c',kr,cr,('rx','ry')),('d',kr*.8,cr*.8,('rz',))) for h,wd in[(C/2,math.sqrt(max(1.,K-C*C/4)))] for l in(
       f"v.e{g_}=math.exp(-{h:.3f}*v.dt);",f"v.c{g_}_=math.cos({wd*57.29578:.2f}*v.dt)*v.e{g_};",f"v.s{g_}_=math.sin({wd*57.29578:.2f}*v.dt)*v.e{g_};",
       *[x for a in axes for x in(f"v.tm=v.{a}_p??0.0;",f"v.{a}_p=math.clamp(v.tm*(v.c{g_}_+{h/wd:.4f}*v.s{g_}_)+v.{a}v*v.s{g_}_*{1/wd:.6f},-30.0,30.0);",f"v.{a}v=v.{a}v*(v.c{g_}_-{h/wd:.4f}*v.s{g_}_)-v.tm*v.s{g_}_*{K/wd:.4f};")])],
     f"v.mont=math.clamp((v.mont??0.0)+v.coup*{.55*k*mont:.2f}-v.dd*((q.life_time-v.t0)>0.16?6.0:1.1),0.0,5.0);","v.am=1.0-v.va*0.55;"]
RECUL={'loop':True,'bones':{'echelle':{'position':['v.px_p*v.am','v.py_p*v.am+v.mont*0.05','v.pz_p*v.am'],'rotation':['(v.rx_p-v.mont)*v.am','v.ry_p*v.am','v.rz_p*v.am']}}}
FLEX={'loop':True,'bones':{'bras_g':{'position':[0.0,'math.clamp(v.py_p*0.25,-1.2,1.2)','math.clamp(v.pz_p*-0.3,-1.4,1.4)']}}}
MARCHE={'loop':True,'bones':{'corps':{'position':['math.cos(v.pq*180.0)*0.42+math.sin(v.pq*360.0)*0.08','-math.abs(math.sin(v.pq*180.0))*0.52+0.26','math.sin(v.pq*360.0+40.0)*0.16'],'rotation':['math.sin(v.pq*360.0+60.0)*1.1','math.cos(v.pq*180.0-20.0)*1.0','math.cos(v.pq*180.0+25.0)*1.9']}}}
POIDS={'pistolet':(.8,.85,1.,(8.4,7.)),'smg':(.5,.9,.9),'fusil_assaut':(1.,),'mitrailleuse':(.72,1.4,.75,(6.6,5.4),.45,.8),'minigun':(.32,1.35,.35,(5.5,5.),.4,.5),'pompe_auto':(2.1,1.15,1.05,(6.6,5.4),.46,.6),'sniper':(2.9,1.7,1.15,(5.2,4.),.5,.35),'dmr':(1.7,1.12,1.05,(7.,5.6),.45,.7),'antimateriel':(3.,1.9,1.1,(5.,4.),.54,.35),
 'lance_roquettes':(2.4,1.8,.9,(5.,4.),.55,.4),'lance_missiles':(1.8,1.9,.8,(5.,4.),.55,.4),'lance_grenades':(1.7,1.35,1.,(6.4,5.2),.48,.5),'lance_flammes':(.05,1.5,.5,(5.5,4.8),.5,.5),'antidrone':(.03,1.2,.5,(6.4,5.4),.48,.5),'mortier':(2.8,2.,.9,(5.,4.),.56,.35)}
def manches(n):
    """Manches plus longues : on ne voit plus le bout du bras quand la main monte"""
    m=Modele(n)
    for o in('bras_g','bras_d'):
        b=m.os(o); 
        if not b or not b.get('cubes'): continue
        lim=max(c['origin'][2]+c['size'][2] for c in b['cubes'])
        for c in b['cubes']:
            if c['origin'][2]+c['size'][2]>lim-.8 and not c.get('rotation'): c['size'][2]+=14
    if n in RIFLES: q=m.copie('chargeur','chargeur_2'); q['parent']='corps'
    m.garde()
def attache(n): f=f'{RP}attachables/{n}.json'; j=lit(f); return f,j,j['minecraft:attachable']['description']
for n in ARMES:
    manches(n); fa=f'{RP}animations/arme_{n}.json'; J=lit(fa); A=J['animations']; N=f'animation.arsenal.{n}.'; f,j,d=attache(n); sc=d['scripts']; pre=sc['pre_animation']; an=sc['animate']
    R=rifle(n) if n in RIFLES else lourde(n); vide,L=R['vide']; tac=R.get('tac'); M=tac[1] if tac else L; li=R['insp'][1]
    # rechargement : 1 et 2 chargeur vide (normal, rapide), 3 et 4 balles restantes
    i=next(k for k,x in enumerate(pre) if x.startswith('v.rt=math.min(')); pre[i]=f"v.tac=v.r>2.5?1.0:(v.r>0.5?0.0:(v.tac??0.0));"; pre.insert(i+1,f"v.LR=v.tac>0.5?{M:g}:{L:g};"); pre.insert(i+2,"v.rt=math.min((q.life_time-v.rd)*(math.mod(v.r,2.0)<0.5?1.4286:1.0),v.LR);")
    i=next(k for k,x in enumerate(pre) if x.startswith('v.repos=')); pre[i]='v.repos=v.rt>=v.LR?1.0:0.0;'
    for k,x in enumerate(pre): pre[k]=x.replace(f'v.ig=math.min(q.life_time-v.gd,{INSPECTE})',f'v.ig=math.min(q.life_time-v.gd,{li})').replace(f'v.ig<{INSPECTE}&&',f'v.ig<{li}&&')
    A[N+'recharge']=cadence(vide,L,f'math.min(v.rt,{L:g})')
    if tac: A[N+'tactique']=cadence(tac[0],M,f'math.min(v.rt,{M:g})'); d['animations']['tactique']=N+'tactique'; k=an.index('recharge'); an[k]={'recharge':'v.tac<0.5'}; an.insert(k+1,{'tactique':'v.tac>0.5'})
    A[N+'inspecte']=cadence(R['insp'][0],li,'v.ig')
    if 'court' in R: A[N+'sortie']=cadence(R['court'][0],SORTIE,'v.dg')
    if 'sort' in R:
        LS=R['sort'][1]; A[N+'premiere']=cadence(R['sort'][0],LS,'v.dl'); d['animations']['premiere']=N+'premiere'
        k=next(i for i,x in enumerate(pre) if x.startswith('v.dg=')); pre[k:k]=['v.neuve=v.nt==q.life_time?1.0:0.0;','v.prem=v.neuve>0.5?((v.deja??0.0)>0.5?0.0:1.0):(v.prem??0.0);','v.deja=1.0;',f'v.dl=math.min(q.life_time-v.nt,{LS});','v.prem=(v.tt<v.dl||v.repos<0.5)?0.0:v.prem;']
        k=next(i for i,x in enumerate(an) if isinstance(x,dict) and 'sortie' in x); an[k]={'sortie':'c.is_first_person ? 1.0 - v.prem : 0.0'}; an.insert(k+1,{'premiere':'c.is_first_person ? v.prem : 0.0'})
    pre+=vivant(*POIDS[n]); A[N+'recul']=RECUL; A[N+'marche']=MARCHE; A[N+'flex']=FLEX; d['animations']['flex']=N+'flex'; an.append({'flex':'c.is_first_person ? 1.0 : 0.0'})
    if n=='minigun': # le couple du moteur tord l'arme, les tubes rougissent en tirant, la rotation met plus de temps à mourir
        pre+=["v.vit=math.clamp((v.vj??0.0)+(q.main_hand_item_use_duration>0.0&&v.repos?1.15:-0.42)*v.dd,0.0,1.0);","v.vj=v.vit;","v.ang2=math.mod((v.ang2??0.0)+v.vit*v.vit*v.dd*1700.0,360.0);","v.acc_=(v.vit-(v.vk??v.vit))/math.max(v.dd,0.001);","v.vk=v.vit;","v.couple=(v.couple??0.0)+(v.acc_*-5.5-(v.couple??0.0))*math.min(1.0,v.dd*7.0);","v.temp=math.clamp((v.temp??0.0)+((q.life_time-v.t0)<0.12?0.42:-0.17)*v.dd,0.0,1.0);","v.br_=v.vit*0.055;"]
        A[N+'rotation']={'loop':True,'bones':{**{o:{'rotation':[0.0,0.0,'v.ang2']} for o in('barillet',*[f'chaud_a{i}' for i in range(1,5)],*[f'chaud_b{i}' for i in range(1,4)])},'corps':{'position':['math.sin(q.life_time*4100.0)*v.br_','math.sin(q.life_time*3300.0)*v.br_',0.0],'rotation':['v.vit*-0.6',0.0,'v.couple']}}}
    if n=='sniper': # levier levé, tiré, poussé, rabattu : quatre chocs séparés dans les mains
        p=W[n].pull; LC=1.5; OU,TI,PO,FE=.30,.44,.62,.76; md=A_([1.9,1.9,1.4])
        c_p=Courbe((0,Z),(.20,(0,.1,.3)),(OU,(-.3,.6,.9)),(TI,(-.5,.5,1.5)),(.54,(-.5,.6,1.5)),(PO,(-.3,.4,.6)),(FE,(-.1,.3,.4)),(.90,(0,-.1,.05)),(1,Z)); c_r=Courbe((0,Z),(.20,(1,-1,2)),(OU,(4,-4,15)),(TI,(6,-5,12)),(.54,(6,-5,11)),(PO,(3,-3,13)),(FE,(2,-2,5)),(.90,(0,0,-1)),(1,Z))
        A[N+'cycle']=cadence(pistes({'culasse':(Courbe((0,Z),(OU,Z,1),(TI,(0,0,p),1),(.54,(0,0,p),1),(PO,Z,1),(1,Z)),Courbe((0,Z),(.23,Z,1),(OU-.005,(0,0,62),1),(PO,(0,0,62),1),(FE,Z,1),(1,Z))),
         'corps':(ressort(c_p,LC,5.2,.55,[(OU,(0,4,0)),(TI,(0,0,26)),(PO,(0,0,-30)),(FE,(0,-7,0))]),ressort(c_r,LC,5,.52,[(OU,(0,0,90)),(TI,(60,0,-30)),(PO,(-60,0,20)),(FE,(0,0,-120))])),
         'bras_d':(Courbe((0,Z),(.16,Z),(.23,md),(OU,md+A_([-.5,1.5,0])),(TI,md+A_([-.5,1.6,p])),(.54,md+A_([-.5,1.6,p])),(PO,md+A_([-.5,1.5,0])),(FE,md),(.88,Z),(1,Z)),Courbe((0,Z),(.23,(0,0,-6)),(OU,(0,0,-22)),(PO,(0,0,-22)),(FE,(0,0,-4)),(.88,Z),(1,Z)))},LC),LC,f'math.min(v.tt,{LC})')
    ecrit(fa,J); ecrit(f,j)
# --- tubes du minigun chauffés : mêmes cubes, à peine gonflés, dans des couleurs de métal chaud
def pastilles(n,couleurs):
    """Ajoute des aplats de couleur dans un coin libre de l'image et rend leurs coordonnées"""
    f=f'{RP}textures/entity/arsenal/{n}.png'; im=np.array(Image.open(f).convert('RGBA')); H,L_=im.shape[:2]; s=6; vide=im[...,3]==0; libres=[]
    for y in range(H-s,-1,-s):
        for x in range(L_-s,-1,-s):
            if vide[y:y+s,x:x+s].all(): libres.append((x,y))
            if len(libres)==len(couleurs): break
        if len(libres)==len(couleurs): break
    assert len(libres)==len(couleurs),('image pleine',n)
    r=[]; rg=np.random.default_rng(5)
    for (x,y),c in zip(libres,couleurs): im[y:y+s,x:x+s,:3]=(np.array(c)+rg.normal(0,7,(s,s,1))).clip(0,255); im[y:y+s,x:x+s,3]=255; r.append({'uv':[x+1,y+1],'uv_size':[4,4]})
    Image.fromarray(im).save(f); return r
m=Modele('minigun'); br=m.os('barillet'); ax=br['pivot']
CHAUD=[(96,26,16),(176,46,18),(238,104,28),(255,186,92)]; uv=pastilles('minigun',CHAUD)
zs=[(c['origin'][2],c['origin'][2]+c['size'][2]) for c in br['cubes']]; z0=min(a for a,_ in zs)
for pfx,a,b_,niv in(('a',z0-.01,-15.5,4),('b',-15.5,-8.,3)):
    for k in range(niv):
        cu=[]
        for c in br['cubes']:
            lo,hi=max(a,c['origin'][2]),min(b_,c['origin'][2]+c['size'][2])
            if hi-lo<.4: continue
            q=json.loads(json.dumps(c)); q['origin'][2]=lo; q['size'][2]=hi-lo; q['inflate']=.05; q['uv']={x:uv[k] for x in('north','south','east','west','up','down')}; cu.append(q)
        m.B.append({'name':f'chaud_{pfx}{k+1}','parent':br.get('parent','corps'),'pivot':ax,**({'rotation':br['rotation']} if br.get('rotation') else {}),'cubes':cu})
m.garde(); print('tubes chauds',[ (b['name'],len(b['cubes'])) for b in m.B if b['name'].startswith('chaud')])
frc=RP+'render_controllers/arsenal.json'; RC=lit(frc); a=RC['render_controllers']['controller.render.arsenal.arme']; T_="(v.temp??0.0)"
seuil=[.12,.34,.60,.84,2.]; a['part_visibility']+=[{f'chaud_a{k+1}':f'{T_}>{seuil[k]}&&{T_}<={seuil[k+1]}'} for k in range(4)]+[{f'chaud_b{k+1}':f'{T_}>{(.42,.70,.92)[k]}&&{T_}<={(.70,.92,2.)[k]}'} for k in range(3)]; a['materials'].append({'chaud_*':'Material.eclat'}); ecrit(frc,RC)
# ================================================================ OUTIL : on appuie, ça force, ça lâche
manches('outil'); f,j,d=attache('outil'); sc=d['scripts']; fa=RP+'animations/arme_outil.json'; J=lit(fa); N='animation.arsenal.outil.'
elan=lambda nom,but,K,C:[f"v.{nom}v=(v.{nom}v??0.0)+({K}*(({but})-(v.{nom}??0.0))-{C}*(v.{nom}v??0.0))*v.dd;",f"v.{nom}=(v.{nom}??0.0)+v.{nom}v*v.dd;"]
J['animations'][N+'geste']={'loop':True,'bones':{'corps':{'position':["v.rl*0.5+v.vi_*math.sin(q.life_time*5100.0)*0.09","-v.ap*0.9+v.vi_*math.sin(q.life_time*4300.0)*0.10+v.sr*0.9","v.ap*-6.4+v.vi_*math.sin(q.life_time*6100.0)*0.16+v.sr*2.6"],'rotation':["v.ap*5.0-v.sr*9.0+v.vi_*math.sin(q.life_time*3900.0)*0.4","v.ap*2.0+v.rl*1.4","v.rl*-9.0+v.vi_*math.sin(q.life_time*4700.0)*0.7"]}}}
sc['pre_animation']+=["v.dd=math.min(q.delta_time,0.033);","v.act=(v.gs>0.5||(q.life_time-v.gd)<0.3)?1.0:0.0;",*elan('ap','v.act',190.0,19.0),"v.vi_=math.clamp(v.ap,0.0,1.0)*v.act;",*elan('rl','v.act*(0.55+0.45*math.sin(q.life_time*800.0))',150.0,11.0),"v.srv=(v.srv??0.0)+((v.act<0.5&&(v.acz??0.0)>0.5)?16.0:0.0);","v.acz=v.act;",*elan('sr','0.0',160.0,10.0)]
ecrit(fa,J); ecrit(f,j)
open(ROOT+'/src/recharges.js','w').write('// Généré par neuf27.py : durée et bruits de chaque rechargement, calés sur les gestes. b : durée de référence, tac : quand il reste des balles\nexport const RECHARGE = '+json.dumps({'arsenal:'+n:REC[n] for n in ARMES},ensure_ascii=False)+';\n')
q=lit(BP+'entities/player.json'); q['minecraft:entity']['description']['properties']['arsenal:recharge']['range']=[0,4]; ecrit(BP+'entities/player.json',q)
print('armes :',len(ARMES),'rechargements courts :',[n for n in ARMES if 'tac' in REC[n]])
