# ================================================================ MACHINES
FE=RP+'animations/arsenal_entites.json'; EA=lit(FE); ENTS=EA['animations']
def client(n): f=f'{RP}entity/{n}.entity.json'; j=lit(f); return f,j,j['minecraft:client_entity']['description']
def base_(n): d=client(n)[2]; return list(d['scripts'].get('pre_animation',[])),json.loads(json.dumps(ENTS[d['animations']['vie']]))
def pose_(n,a,pre):
    f,j,d=client(n); k=d['animations']['vie']; partage=[g for g in glob.glob(RP+'entity/*.entity.json') if g!=f and lit(g)['minecraft:client_entity']['description']['animations'].get('vie')==k]
    if partage: k='animation.arsenal.entite.'+n+'_27'; d['animations']['vie']=k
    ENTS[k]=a; d['scripts']['pre_animation']=pre; ecrit(f,j)
def propriete(n,**p):
    f=f'{BP}entities/{n}.json'; j=lit(f); d=j['minecraft:entity']['description'].setdefault('properties',{})
    for k,(t,a,b,c) in p.items(): d['arsenal:'+k]={'type':t,'range':[a,b],'default':c,'client_sync':True}
    ecrit(f,j)
choc=lambda t,f,d:f"(q.life_time>({t})&&q.life_time<({t})+3.0?math.exp(-(q.life_time-({t}))*{d})*math.sin((q.life_time-({t}))*{f}):0.0)"
# instant où un état commence ; si l'état est déjà là quand la machine s'affiche, on ne rejoue rien
quand=lambda nom,cond:[f"v.{nom}=(({cond})&&(v.{nom}_z??1.0)<0.5)?q.life_time:(v.{nom}??-99.0);",f"v.{nom}_z=({cond})?1.0:0.0;"]
DT="v.dd=math.min(q.delta_time,0.033);"
def ressort_(nom,but,K,C): # une masse au bout d'un ressort, résolue exactement
    h=C/2; wd=math.sqrt(max(.04,K-h*h)); return ["v.dt=math.min(q.delta_time,0.1);",f"v.but_=({but});",f"v.{nom}=v.{nom}??v.but_;",f"v.{nom}v=v.{nom}v??0.0;","v.tm=v."+nom+"-v.but_;",f"v.ex_=math.exp(-{h:.3f}*v.dt);",f"v.co_=math.cos({wd*57.29578:.2f}*v.dt)*v.ex_;",f"v.si_=math.sin({wd*57.29578:.2f}*v.dt)*v.ex_;",
      f"v.{nom}=v.but_+v.tm*(v.co_+{h/wd:.4f}*v.si_)+v.{nom}v*v.si_*{1/wd:.6f};",f"v.{nom}v=v.{nom}v*(v.co_-{h/wd:.4f}*v.si_)-v.tm*v.si_*{K/wd:.4f};"]
MISS=['fusee',*[f'n{k}' for k in range(1,12)]]
for n in('rampe','silo','porte_zircon','porte_lourd'): propriete(n,etat=('int',0,3,0))
# ---- rampe : verrous, bras qui bascule avec son poids, maintien au sol, rebond
pre,a=base_('rampe'); b=a['bones']
pre+=[DT,*quand('i2',"q.property('arsenal:etat')>1.5"),*quand('i3',"q.property('arsenal:etat')>2.5"),*ressort_('mb',"v.ea>2.5?46.0:(v.ea>0.5?((q.life_time-v.to)<0.5?4.5:31.0):0.0)",26.0,4.6),"v.tr=(v.ea>1.5&&v.ea<2.5)?math.clamp((q.life_time-v.i2)*3.0,0.0,1.0):0.0;","v.tas=v.tr*0.42;"]
b['mat']['rotation'][0]='-v.leve*84.0-v.mb'
b['racine']['position']=[f"v.tr*math.sin(q.life_time*2900.0)*0.16+v.vb*0.6",f"v.tr*math.sin(q.life_time*2300.0)*0.12+math.abs(v.wb)*0.55+v.vb-v.tas+{choc('v.i3',780.0,5.0)}*1.1",0.0]
b['racine']['rotation']=[f"v.wb*1.3+{choc('v.i3',620.0,4.2)}*1.6","q.property('arsenal:cap')","v.wb*-0.9"]
for k in MISS: b[k]={'rotation':['-v.leve*84.0+v.tr*math.sin(q.life_time*1900.0)*0.35',0.0,'v.tr*math.sin(q.life_time*1500.0)*0.45'],'position':['v.tr*math.sin(q.life_time*4300.0)*0.10','v.tas*0.6+v.tr*math.sin(q.life_time*3700.0)*0.10',0.0]}
pose_('rampe',a,pre)
# ---- silo : la table de tir encaisse le souffle, le missile frémit avant l'éjection
pre,a=base_('silo'); b=a['bones']; pre+=[DT,*quand('i2',"q.property('arsenal:etat')>1.5"),*quand('i3',"q.property('arsenal:etat')>2.5"),"v.pse=(q.property('arsenal:etat')>1.5&&q.property('arsenal:etat')<2.5)?math.clamp((q.life_time-v.i2)*4.0,0.0,1.0)*(0.6+math.sin(q.life_time*3100.0)*0.12):0.0;"]
b['racine']['position']=[0.0,f"-{choc('v.i3',420.0,4.0)}*2.4",0.0]
for k in(*MISS,'n13'): b[k]={'position':[0.0,"-v.pse",0.0]}
pose_('silo',a,pre)
# ---- trappe : déverrouillage, glissement lourd qui bute. Les grandes prennent leur temps, celles des tourelles gardent leur vitesse
pre,a=base_('trappe'); b=a['bones']; vm=next(x for x in pre if x.startswith('v.m='))
pre=[DT,*quand('ouv',"q.property('arsenal:ouvert')>0.5"),*quand('fer',"q.property('arsenal:ouvert')<0.5"),"v.gr_=q.property('arsenal:grand')>0?1.0:0.0;","v.ta=v.gr_>0.5?0.45:0.14;","v.tb=v.gr_>0.5?1.35:0.66;","v.tc=v.gr_>0.5?1.6:0.72;","v.x=q.property('arsenal:ouvert')>0.5?(q.life_time-v.ouv):9.0;","v.y=q.property('arsenal:ouvert')<0.5?(q.life_time-v.fer):9.0;",
 "v.u=math.clamp((v.x-v.ta)/v.tb,0.0,1.0);","v.w=1.0-math.clamp(v.y/v.tc,0.0,1.0);","v.gl=q.property('arsenal:ouvert')>0.5?v.u*v.u*(3.0-2.0*v.u):v.w*v.w*(3.0-2.0*v.w);","v.b=q.property('arsenal:ouvert')>0.5?math.clamp(v.x*8.0,0.0,1.0):1.0-math.clamp((v.y-v.tc)*7.0,0.0,1.0);",
 f"v.bt={choc('v.ouv+v.ta+v.tb',760.0,5.5)}*0.6+{choc('v.ouv+0.06',1300.0,8.0)}*0.25-{choc('v.fer+v.tc+0.12',900.0,6.0)}*0.5;",vm]
b['vantail_d']={'position':['v.gl*-24.2-v.bt','v.b*-4.2+math.abs(v.bt)*0.6',0.0],'rotation':[0.0,0.0,'v.bt*0.7']}; b['vantail_g']={'position':['v.gl*24.2+v.bt','v.b*-4.2+math.abs(v.bt)*0.6',0.0],'rotation':[0.0,0.0,'v.bt*-0.7']}
pose_('trappe',a,pre)
# ---- camions : tubes levés en deux temps, châssis qui s'affaisse, bouchons éjectés
def bouchons(g):
    m=Modele(g); t=m.os('tube'); 
    if not t: return None
    av,garde=[],[]
    for c in t['cubes']:
        z0,z1=c['origin'][2],c['origin'][2]+c['size'][2]; (av if z1<=-12.7+.05 and z0<=-13.2 and c['size'][2]<1.3 else garde).append(c)
    r={}
    if av and len(garde)>4:
        t['cubes']=garde
        for nom,s in(('bouchon_a',1),('bouchon_b',-1)):
            q=[c for c in av if (c['origin'][0]+c['size'][0]/2)*s>0]
            if not q: continue
            x=sum(c['origin'][0]+c['size'][0]/2 for c in q)/len(q); y=sum(c['origin'][1]+c['size'][1]/2 for c in q)/len(q); m.B.append({'name':nom,'parent':'tube','pivot':[x,y,-13.2],'cubes':q}); r[nom]=(len(q),round(x,2),round(y,2))
        m.garde()
    return r
for d_ in('','2'): print('bouchons',d_ or '1',bouchons('vol_camion_zircon'+d_))
propriete('porte_zircon',caps=('int',0,2,2))
for n in('porte_zircon','porte_lourd'):
    pre,a=base_(n); b=a['bones']; pre=[x for x in pre if not x.startswith(('v.lv=','v.le=','v.vb=v.vb'))]
    pre+=[DT,*quand('i1',"q.property('arsenal:etat')>0.5"),*quand('i2',"q.property('arsenal:etat')>1.5"),"v.x=q.life_time-v.i1;","v.but=q.property('arsenal:etat')<0.5?0.0:(v.x<0.35?2.5:math.min(90.0,2.5+math.pow(math.clamp((v.x-0.35)/1.25,0.0,1.0),1.5)*87.5));",*ressort_('lev',"v.but",70.0,10.0),"v.z2=q.property('arsenal:etat')>1.5?math.clamp(q.life_time-v.i2,0.0,9.0):0.0;",
     "v.vb=v.vb+((v.lev>3.0&&v.lev<87.0)?math.sin(q.life_time*2700.0)*0.09:0.0);",f"v.ec={choc('v.i2+0.02',640.0,4.4)};"]
    b['tube']['rotation'][0]='-v.lev'; b['racine']['position']=['v.vb*0.4','math.abs(v.wb)*0.4+v.vb-math.abs(v.ec)*1.3',0.0]; b['racine']['rotation']=['v.wb*0.6-v.ec*2.2+math.clamp(v.lev,0.0,90.0)*-0.012',"q.property('arsenal:cap')","v.wb*-0.5"]
    if n=='porte_zircon':
        pre+=["v.cap_=q.property('arsenal:caps');","v.za=(v.cap_>1.5)?v.z2:9.0;","v.zb=(v.cap_>1.5)?0.0:(v.cap_>0.5?v.z2:9.0);"] # deux tubes pleins : le premier s'ouvre, l'autre garde son bouchon
        for k,z,s_ in(("bouchon_a","v.zb",1),("bouchon_b","v.za",-1)): b[k]={'position':[f'{34.0*s_}*{z}',f'18.0*{z}',f'{z}*-88.0+{z}*{z}*88.0'],'rotation':[f'{z}*720.0',f'{z}*{430*s_}.0',0.0],'scale':f'{z}>1.25?0.0:1.0'}
    pose_(n,a,pre)
# ---- DCA : chaque départ la bouscule, elle se recale avant le suivant
pre,a=base_('tourelle'); b=a['bones']
pre=["v.k=((q.life_time-v.ts)<2.0?math.exp(-(q.life_time-v.ts)*3.1)*math.cos((q.life_time-v.ts)*455.0):0.0);" if x.startswith('v.k=') else x for x in pre]+["v.kl=((q.life_time-v.ts)<2.0?math.exp(-(q.life_time-v.ts)*3.4)*math.sin((q.life_time-v.ts)*330.0):0.0)*(math.mod(v.s,2.0)>0.5?1.0:-1.0);","v.kp=((q.life_time-v.ts)<0.5?math.exp(-(q.life_time-v.ts)*14.0):0.0);"]
b['tour']['rotation']=['v.k*-7.5','v.y+(1.0-v.e1)*200.0+v.kl*3.6','v.kl*1.8']; b['racine']['position'][1]+='-math.abs(v.k)*0.7'
for k in('tubes',*[f't{i}' for i in range(1,9)]):
    if k in b and isinstance(b[k].get('position'),list): b[k]['position'][2]=str(b[k]['position'][2]).replace('v.k*3.4','v.k*5.6+v.kp*2.6')
pose_('tourelle',a,pre)
# ================================================================ RÉACTEUR
m=Modele('vol_reacteur'); im=np.array(Image.open(RP+'textures/entity/arsenal/vol_reacteur.png').convert('RGBA')).astype(float)
def cherche(o,c,mini=3): # la face du modèle dont la couleur est la plus proche
    best=(1e9,None)
    for q in m.os(o)['cubes']:
        for f in q['uv'].values():
            x,y=[int(v) for v in f['uv']]; w,h=[int(v)+1 for v in f['uv_size']]; r=im[y:y+h,x:x+w]
            if min(r.shape[:2])<mini or (r[...,3]<255).any(): continue
            e=np.abs(r[...,:3].mean((0,1))-np.array(c)).sum()
            if e<best[0]: best=(e,f)
    return best[1]
SOMBRE,CUIVRE,CLAIR=cherche('fixe',(40,42,46)),cherche('fixe',(190,110,60)),cherche('fixe',(215,215,210))
faces=lambda u:{f:dict(u) for f in('north','south','east','west','up','down')}
cube=lambda x,y,z,w,h,d,u:{'origin':[x-w/2,y-h/2,z-d/2],'size':[w,h,d],'uv':faces(u)}
for k in range(6): # six barres de contrôle
    a_=k*np.pi/3+.52; x,z=3.3*np.cos(a_),3.3*np.sin(a_); m.B.append({'name':f'barre_{k}','parent':'racine','pivot':[x,36,z],'cubes':[cube(x,33.4,z,.9,11,.9,SOMBRE),cube(x,27.6,z,1.15,1.2,1.15,CUIVRE),cube(x,38.6,z,1.4,.9,1.4,CLAIR)]})
q=m.copie('anneau_0','anneau_2'); p=q['pivot'] # un petit anneau intérieur
for c in q['cubes']:
    for i,s in enumerate((.83,1.5,.83)):
        c['origin'][i]=(c['origin'][i]-p[i])*s+p[i]; c['size'][i]*=s
        if 'pivot' in c: c['pivot'][i]=(c['pivot'][i]-p[i])*s+p[i]
m.garde()
pre,a=base_('reacteur'); b=a['bones']
pre=[DT,"v.et=q.property('arsenal:etat');",*quand('tot',"q.property('arsenal:etat')>2.5"),*quand('mar',"q.property('arsenal:etat')<2.5"),"v.x=v.et>2.5?q.life_time-v.tot:99.0;","v.y=v.et<2.5?q.life_time-v.mar:0.0;","v.neuf=v.neuf??(v.et<2.5?1.0:0.0);","v.neuf=v.et>2.5?0.0:(v.y>9.0?1.0:v.neuf);",
 # vitesse des anneaux : une vraie masse, longue à lancer et longue à arrêter
 "v.bv=v.et>2.5?0.0:(v.neuf>0.5?(v.et>1.5?560.0:(v.et>0.5?250.0:95.0)):(v.y<4.2?0.0:95.0+math.max(0.0,1.0-(v.y-4.3)*0.5)*330.0));","v.vi=(v.vi??v.bv)+(v.bv-(v.vi??v.bv))*math.min(1.0,v.dd*(v.et>2.5?0.75:1.6));","v.an=math.mod((v.an??0.0)+v.vi*v.dd,72000.0);","v.gi=math.clamp(1.0-v.vi/60.0,0.0,1.0);",
 "v.cc=q.property('arsenal:choc');","v.c0=v.c0??v.cc;","v.tf=(v.cc!=v.c0)?q.life_time:(v.tf??-9.0);","v.c0=v.cc;",
 # battement du cœur : calme, nerveux, affolé
 "v.fr=v.et>1.5?1.9:(v.et>0.5?1.1:0.42);","v.ph=math.mod((v.ph??0.0)+v.dd*v.fr,1.0);","v.bat=math.exp(-v.ph*7.0)+math.exp(-math.abs(v.ph-0.22)*16.0)*0.6;","v.rate=(v.et<2.5&&v.et>0.5)?((math.sin(q.life_time*7919.0)*math.sin(q.life_time*3141.0)>(v.et>1.5?0.55:0.8))?1.0:0.0):0.0;",
 # arrêt : le cœur se contracte par à-coups puis claque ; redémarrage : il tousse trois fois, puis prend
 "v.am=((v.y>2.2&&v.y<2.32)||(v.y>2.95&&v.y<3.12)||(v.y>3.55&&v.y<3.78))?1.0:0.0;","v.vie=v.et>2.5?(v.x<1.5?1.0-0.62*math.min(1.0,v.x/1.4)+math.sin(q.life_time*2600.0)*0.09:(v.x<1.62?1.7-(v.x-1.5)*13.0:0.0)):(v.neuf>0.5?1.0:(v.y<4.2?v.am*0.45:math.min(1.0,1.75-math.min(0.75,(v.y-4.2)*1.6))));",
 "v.fl=math.clamp(1.0-(q.life_time-v.tf)*2.0,0.0,1.0);","v.co=(v.et>2.5)?(v.x<1.5?3.0:4.0):((v.neuf<0.5&&v.y<4.4)?4.0:((v.et>1.5&&v.ph<0.45)?3.0:((v.fl>0.4)?4.0:((v.et>0.5&&v.et<1.5&&v.ph<0.12)?2.0:q.property('arsenal:theme')))));",
 "v.jet=v.et>2.5?math.max(0.0,1.0-v.x*1.4):(v.neuf>0.5?1.0-v.rate*0.8:math.clamp((v.y-4.2)*3.0,0.0,1.0));","v.pose=v.et>2.5?math.pow(math.clamp(v.x*0.6,0.0,1.0),2.0):0.0;"]
for k in range(5):
    b[f'lampe_k{k}']={'scale':"(0.92+v.bat*(v.et>1.5?0.24:0.13)+v.fl*0.3)*v.vie",'rotation':["math.sin(q.life_time*37.0)*14.0","q.life_time*(34.0+v.et*60.0)",0.0],'position':["(v.et>1.5?1.0:0.0)*math.sin(q.life_time*2900.0)*0.35","math.sin(q.life_time*80.0)*0.5+v.pose*-1.4","(v.et>1.5?1.0:0.0)*math.sin(q.life_time*2500.0)*0.35"]}
    b[f'lampe_j{k}']={'scale':["(0.62+v.bat*0.34+math.sin(q.life_time*1900.0)*0.08)*v.jet",1.0,"(0.62+v.bat*0.34+math.sin(q.life_time*1900.0)*0.08)*v.jet"]}
    b[f'lampe_b{k}']={'scale':"((v.et>2.5&&v.x>1.5)||(v.neuf<0.5&&v.y<4.2))?0.0:1.0"}
b['anneau_0']={'rotation':["math.sin(v.an*0.5)*72.0*(1.0-v.gi)+v.gi*7.0","v.an",0.0]} # au repos, les anneaux se couchent à plat
b['anneau_1']={'rotation':["v.an*-0.62*(1.0-v.gi)","0.0","math.sin(v.an*0.31)*38.0*(1.0-v.gi)"]}
b['anneau_2']={'rotation':["0.0","v.an*1.7","v.an*1.35*(1.0-v.gi)+v.gi*4.0"]}
for k in range(6): # barres : dansent doucement en marche, tombent l'une après l'autre à l'arrêt, remontent ensemble
    d=round(.12+(0,3,1,4,2,5)[k]*.13,2)
    b[f'barre_{k}']={'position':[0.0,f"v.et>2.5?(v.x<{d}?6.4:math.max(0.0,6.4-60.0*math.pow(math.max(0.0,v.x-{d}),2.0))+({choc(f'v.tot+{round(d+.33,2)}',900.0,9.0)})*0.5-2.6*math.clamp((v.x-{d})*3.0,0.0,1.0)):(v.neuf>0.5?6.4+math.sin(q.life_time*{40+k*7}.0+{k*60}.0)*(0.7+v.et*0.4)-v.et*1.3:-2.6+9.0*math.clamp((v.y-0.5)/1.5,0.0,1.0))",0.0]}
b['racine']={'position':["(v.et>1.5&&v.et<2.5)?math.sin(q.life_time*3300.0)*0.1:0.0",0.0,0.0]}
pose_('reacteur',a,pre)
# ================================================================ CÂBLES : une vraie longueur qui se déroule, balance et casse
m=Modele('cable_pose'); UC=m.os('s0')['cubes'][0]['uv']; uc=UC['north'] if 'north' in UC else next(iter(UC.values())); up_=next(iter(m.os('pc0')['cubes'][0]['uv'].values()))
for nom in('prise_a','prise_b'): m.B.append({'name':nom,'parent':'racine','pivot':[0,0,0],'cubes':[cube(0,0,-1.5,3.6,3.6,5,uc),cube(0,0,-4.6,2.6,2.6,2.2,uc),cube(0,2.0,-1.5,1.2,.5,2.4,up_)]})
m.garde(); N=12; TV=1.15; propriete('cable_pose',neuf=('int',0,1,0),ha=('float',0.,80.,1.2),hb=('float',0.,80.,1.2),coupe=('int',0,1,0))
pre=["v.dx=q.property('arsenal:dx');","v.dy=q.property('arsenal:dy');","v.dz=q.property('arsenal:dz');","v.D=math.max(0.1,math.sqrt(v.dx*v.dx+v.dz*v.dz));","v.ex=v.dx/v.D;","v.ez=v.dz/v.D;","v.sg=math.min(2.6,v.D*0.06);",
 "v.nf_=v.nf_??q.property('arsenal:neuf');","v.t=v.nf_>0.5?q.life_time:99.0;",f"v.u0=math.clamp(v.t/{TV},0.0,1.0);","v.pr=v.u0*v.u0*(3.0-2.0*v.u0);",f"v.r=math.max(0.0,v.t-{TV});",
 "v.K=v.r<=0.0?1.9*v.pr:1.0+(v.r<4.0?0.9*math.exp(-v.r*2.6)*math.cos(v.r*560.0):0.0);","v.yh=v.dy*v.pr+(v.r<=0.0?math.min(2.6,v.D*0.17)*math.sin(180.0*v.pr):0.0);",
 "v.on=(v.r>0.0&&v.r<4.0)?0.42*math.exp(-v.r*1.7):0.0;","v.cl=q.life_time+v.dx*3.7;","v.vt=(math.sin(v.cl*63.0)+0.5*math.sin(v.cl*151.0+40.0))*v.sg*0.15;","v.ha=q.property('arsenal:ha');","v.hb=q.property('arsenal:hb');",
 *quand('cp',"q.property('arsenal:coupe')>0.5"),"v.c=q.property('arsenal:coupe')>0.5?q.life_time-v.cp:0.0;","v.L=v.D*1.03;"]
forme=lambda u:(f"v.D*v.pr*{u}",f"v.yh*{u}-v.sg*v.K*v.pr*4.0*{u}*(1.0-{u})+v.on*math.sin({u}*540.0-v.r*1500.0)*math.sin({u}*180.0)-0.05*v.sg*math.sin(v.cl*97.0)*math.sin({u}*180.0)",f"v.vt*math.sin({u}*180.0)*v.pr")
for i in range(N+1):
    u=round(i/N,5); s180=round(math.sin(math.pi*u),5); par=round(4*u*(1-u),5)
    pre+=[f"v.a{i}=v.D*v.pr*{u};",f"v.h{i}=v.yh*{u}-v.sg*v.K*v.pr*{par}+(v.on*math.sin({u*540:.1f}-v.r*1500.0)-0.05*v.sg*math.sin(v.cl*97.0))*{s180};",f"v.l{i}=v.vt*{s180}*v.pr;"]
pre+=["v.a6b=v.a6;","v.h6b=v.h6;","v.l6b=v.l6;"]
corps_=[]
for cote_ in(0,1): # chaque moitié tombe, fouette, et finit pendue à sa prise puis couchée au sol
    for j in range(1,7):
        i=j if cote_==0 else 12-j; n_=('6b' if (cote_ and j==6) else str(i)); s_=f"(v.L*{round(j/N,5)})"; g_='v.ha' if cote_==0 else 'v.hb'; y0='0.0' if cote_==0 else 'v.dy'; sens='' if cote_==0 else 'v.D-'
        corps_+=[f"v.w=math.pow(math.clamp(v.c*1.75-{round((6-j)*.045,3)},0.0,1.0),1.8);",f"v.fa=math.max(0.12,({s_}-{g_})*0.82+0.12)*{1+.1*math.sin(math.radians(j*70)):.4f};",f"v.fh={y0}-math.min({s_},{g_}-0.08);",
          f"v.a{n_}=v.a{n_}+(({sens}v.fa)-v.a{n_})*v.w;",f"v.h{n_}=v.h{n_}+(v.fh-v.h{n_})*v.w+math.sin(v.c*1500.0-{j*62}.0)*math.exp(-v.c*4.2)*{round(j/6*.75,3)}*(1.0-v.w*0.6);",f"v.l{n_}=v.l{n_}*(1.0-v.w)+math.sin(v.c*1100.0+{j*55+cote_*90}.0)*math.exp(-v.c*2.4)*{round(j/6*.9,3)}+v.w*{round((j/6)**2*(.9 if cote_ else -.7),3)};"]
pre.append("(v.c>0.0)?{"+''.join(corps_)+"};")
bones={}
def os2(p,r): return {'position':[f"({p[0]}*v.ex-{p[2]}*v.ez)*16.0",f"({p[1]})*16.0",f"({p[0]}*v.ez+{p[2]}*v.ex)*-16.0"],'rotation':r}
for i in range(N): # chaque tronçon va d'un point au suivant
    P_=(f"v.a{'6b' if i==6 else i}",f"v.h{'6b' if i==6 else i}",f"v.l{'6b' if i==6 else i}"); Q_=(f"v.a{i+1}",f"v.h{i+1}",f"v.l{i+1}")
    pre+=[f"v.da={Q_[0]}-{P_[0]};",f"v.dh={Q_[1]}-{P_[1]};",f"v.dl={Q_[2]}-{P_[2]};",f"v.px{i}=-math.atan2(v.dh,math.sqrt(v.da*v.da+v.dl*v.dl+0.00001));",f"v.py{i}=math.atan2(-(v.da*v.ex-v.dl*v.ez),v.da*v.ez+v.dl*v.ex);",f"v.pl{i}=math.sqrt(v.da*v.da+v.dh*v.dh+v.dl*v.dl)+0.03;"]
    q=os2(P_,[f"v.px{i}",f"v.py{i}",0.0]); q['scale']=[1.0,1.0,f"v.pl{i}"]; bones[f's{i}']=q
bones['prise_a']={'rotation':["v.px0","v.py0",0.0]}; tete=os2(('v.a12','v.h12','v.l12'),["-v.px11","v.py11+180.0","v.r<=0.0?v.t*900.0:0.0"]); tete['scale']="(v.r>0.0&&v.r<0.25)?1.0+0.5*(1.0-v.r*4.0):1.0"; bones['prise_b']=tete
for g_,vit in(('pc',.32),('pr',.85)): # impulsions de données : rien tant que ce n'est pas branché
    for k in range(3):
        w1=f"v.w{g_}{k}"; pre.append(f"{w1}=math.mod(v.cl*{vit}+{round(k/3,4)}+200.0,1.0);"); a_,h_,l_=forme(w1); bones[f'{g_}{k}']=os2((f"({a_})",h_,f"({l_})"),[f"-math.atan2(v.dy-v.sg*4.0*(1.0-2.0*{w1}),v.D)","math.atan2(-v.dx,v.dz)",0.0]); bones[f'{g_}{k}']['scale']="(v.c>0.0||v.r<0.35)?0.0:1.0"
pose_('cable_pose',{'loop':True,'bones':bones},pre)
ecrit(FE,EA)
