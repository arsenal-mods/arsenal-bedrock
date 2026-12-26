# ================================================================ v40 : camions-lanceurs à taille réelle
import importlib, camions40; importlib.reload(camions40.X); importlib.reload(camions40)
_A40=glob.glob(RP+'animations/*.json'); _an={k:f for f in _A40 for k in lit(f)['animations']}
def _camion(n,m,A,B0,P,cour,descend):
    '''A : pied du vérin ; B0 : son attache sur le tube couché ; P : axe du tube (y,z)'''
    camions40.livrer(m,RP); f=RP+f'entity/{n}.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']; s=d['scripts']
    d['geometry']={'default':'geometry.arsenal.'+m.n,'deux':'geometry.arsenal.'+m.n}; d['textures']={'default':f'textures/entity/arsenal/{m.n}_olive',**{f't{a}{b}':f'textures/entity/arsenal/{m.n}_{l}' for a in(0,1) for b,l in enumerate(('olive','desert','arctique','nuit'))}}
    s['scale']='1.0'; L=s['pre_animation']; i=next(i for i,x in enumerate(L) if x.startswith('v.x=')); k=next(i for i,x in enumerate(L) if x.startswith('v.z2='))
    dz,dy=B0[1]-P[1],B0[0]-P[0]
    L[i:k]=["v.et_=q.property('arsenal:etat')>0.5?1.0:-1.0;","v.bq=math.clamp((v.bq??0.0)+(v.et_>0.0?1.7:((v.lvl??0.0)<0.01?-1.0:0.0))*q.delta_time,0.0,1.0);",
        "v.lvl=math.clamp((v.lvl??0.0)+(v.et_>0.0?(v.bq>0.99?0.31:0.0):-0.29)*q.delta_time,0.0,1.0);","v.tk=(v.lvl>=1.0&&(v.lz??0.0)<1.0)?q.life_time:(v.tk??-9.0);","v.lz=v.lvl;",
        "v.lev=90.0*v.lvl*v.lvl*(3.0-2.0*v.lvl)-(q.life_time-v.tk<1.6?math.exp(-(q.life_time-v.tk)*4.0)*math.sin((q.life_time-v.tk)*900.0)*0.7:0.0);",
        "v.bqs=v.bq*v.bq*(3.0-2.0*v.bq);",f"v.zb_={P[1]}.0+({dz}.0)*math.cos(v.lev)+({dy}.0)*math.sin(v.lev);",f"v.yb_={P[0]}.0+({dy}.0)*math.cos(v.lev)-({dz}.0)*math.sin(v.lev);",
        f"v.fi=math.atan2(v.yb_-{A[0]}.0,{A[1]}.0-v.zb_);",f"v.lg=math.sqrt((v.yb_-{A[0]}.0)*(v.yb_-{A[0]}.0)+(v.zb_-{A[1]}.0)*(v.zb_-{A[1]}.0));"]
    s['pre_animation']=[x.replace('v.lev>3.0&&v.lev<87.0','v.lvl>0.01&&v.lvl<0.99') for x in L]; ecrit(f,j)
    a=d['animations']['vie']; g=lit(_an[a]); O=g['animations'][a]['bones']
    O['racine']={'position':['v.vb*0.7','math.abs(v.wb)*0.9+v.vb*1.4+v.bqs*0.8-math.abs(v.ec)*2.2',0.0],'rotation':['v.wb*0.25-v.ec*0.8',"q.property('arsenal:cap')",'v.wb*-0.3'],'scale':['0.35+0.65*v.e1']*3}
    O['tube']={'rotation':['-v.lev',0.0,0.0]}; O['bras']={'rotation':['-v.fi',0.0,0.0]}; O['tige']={'scale':[1.0,1.0,f'math.max(1.0,v.lg/{cour}.0)']}
    for b in m.o:
        if b.startswith('pied'): O[b]={'position':[0.0,f'-{descend}.0*v.bqs',0.0]}
        if b.startswith('bouchon') and b in O: q=O[b]; q['position']=[re.sub(r'(\d+\.0)\*',lambda z:f'{float(z.group(1))*2.2:.1f}*',str(x)) for x in q['position']]
    ecrit(_an[a],g)
_camion('porte_zircon',camions40.bastion(),(24,40),(35,20),(26,92),24,7)
_camion('porte_lourd',camions40.geant(),(26,58),(41,30),(28,126),28,8)
# le convoi roule avec le même camion, roues comprises
_f=RP+'entity/convoi.entity.json'; _j=lit(_f); _d=_j['minecraft:client_entity']['description']; print('convoi avant :',_d['textures'],_d['geometry'],_d['scripts'].get('scale'))
_d['geometry']={'default':'geometry.arsenal.camion_bastion'}; _d['textures']={k:'textures/entity/arsenal/camion_bastion_desert' for k in _d['textures']}; _d['scripts']['scale']='1.0'
_a=list(_d['animations'].values())[0]; _g=lit(_an[_a]); _O=_g['animations'][_a]['bones']; _d['scripts'].setdefault('pre_animation',[]); _d['scripts']['pre_animation']+=["v.rou=math.clamp(math.mod((v.rou??0.0)+q.property('arsenal:roule')*q.delta_time*-330.0,360.0),-360.0,360.0);"]
for b in camions40.bastion().o:
    if b.startswith('roue'): _O[b]={'rotation':['v.rou',0.0,0.0]}
    if b.startswith('pied'): _O[b]={'position':[0.0,2.0,0.0]}
_O['bras']={'rotation':[-29.0,0.0,0.0]}; ecrit(_an[_a],_g); ecrit(_f,_j)
_f=BP+'entities/convoi.json'; _j=lit(_f); _c=_j['minecraft:entity']['components']; _c['minecraft:collision_box']={'width':3.2,'height':3.2}; _c['minecraft:custom_hit_test']={'hitboxes':[{'width':4.4,'height':3.4,'pivot':[0,1.7,0]}]}; ecrit(_f,_j)
# les missiles de ces camions, à leur vraie longueur
for n,s in(('zircon','4.0'),('noisetier','math.clamp(2.3+q.life_time*2.6,2.3,4.8)')):
    f=RP+f'entity/{n}.entity.json'; j=lit(f); j['minecraft:client_entity']['description']['scripts']['scale']=s; ecrit(f,j)
    g_=list(j['minecraft:client_entity']['description']['geometry'].values())[0].split('.')[-1]; p=RP+f'models/entity/{g_}.geo.json'; j=lit(p); j['minecraft:geometry'][0]['description'].update(visible_bounds_width=20,visible_bounds_height=20); ecrit(p,j)
# en main : le même camion, en réduction
for n,v in(('camion_zircon','camion_bastion'),('camion_lourd','camion_geant')):
    camions40.X.COND.setdefault(v,set()); depuis_vol(n,v,'m_dague',17,(0,26,-3)); _p=RP+f'models/entity/tenu_{n}.geo.json'; _j=lit(_p); _j['minecraft:geometry'][0]['bones']=[b for b in _j['minecraft:geometry'][0]['bones'] if b['name'] not in('v_lampe_a','v_lampe_r')]; ecrit(_p,_j)
