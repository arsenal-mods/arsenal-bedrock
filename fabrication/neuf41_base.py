# ================================================================ v41 : une vraie machine par étage, porte du bunker et bornes refaites, trappes qui s'ouvrent dans le bon sens
import importlib, camions40 as _c40, machines41 as _m41
importlib.reload(_c40); importlib.reload(_m41); EA=lit(FE); EA['animations'].pop('animation.arsenal.entite.organe',None)
_f=RP+'entity/organe.entity.json'; _j=lit(_f); _d=_j['minecraft:client_entity']['description']; _d.update(geometry={},textures={},animations={}); _an=[]
for _i,_g in enumerate(_m41.TOUTES):
    _m=_g(); _p='racine'; _m.os('mat_alerte',_p); _bx={7:(-19.,15.)}.get(_i,(27.4,15.4)) if _i!=0 else (27.4,-14.6)
    _m.c('mat_alerte',_bx[0],3,_bx[1]-1.2,1.6,15,1.6,_m41.G3).c('mat_alerte',_bx[0],18,_bx[1]-2,3.2,1,3.2,'acier'); _m.os('lampe_x',_p,(_bx[0],20.6,_bx[1]-.4)); _m.c('lampe_x',_bx[0],19,_bx[1]-1.7,2.6,3.2,2.6,'noir',des={'*':_m41.RG})
    _m41.livrer(_m,RP); _k=f'm{_i}'; _d['geometry'][_k]='geometry.arsenal.'+_m.n; _d['textures'][_k]=f'textures/entity/arsenal/{_m.n}_usine'; _nm=f'animation.arsenal.entite.organe_{_i}'; _d['animations'][_k]=_nm
    _b={k:v for k,v in _m.A.items() if v}; _b['racine']={'rotation':[0.0,"q.property('arsenal:face')*90.0",0.0]}; _b['lampe_x']={'scale':"1.0+math.sin(q.life_time*400.0)*0.12"}
    EA['animations'][_nm]={'loop':True,'bones':_b}; _an.append({_k:f"q.property('arsenal:type')=={_i}"})
    _z=lit(RP+f'models/entity/{_m.n}.geo.json'); _z['minecraft:geometry'][0]['description'].update(visible_bounds_width=6,visible_bounds_height=6,visible_bounds_offset=[0,1.5,0]); ecrit(RP+f'models/entity/{_m.n}.geo.json',_z)
_d['geometry']['default']=_d['geometry']['m0']; _d['textures']['default']=_d['textures']['m0']; _d['scripts']={'animate':_an,'scale':'1.0','pre_animation':["v.on=q.property('arsenal:etat')<0.5?1.0:(q.property('arsenal:etat')<1.5?0.0:0.35);"]}; ecrit(_f,_j)
_n=range(11); ecrit(RP+'render_controllers/arsenal_organe.json',{'format_version':'1.8.0','render_controllers':{'controller.render.arsenal.organe':{'arrays':{'geometries':{'Array.g':[f'Geometry.m{i}' for i in _n]},'textures':{'Array.t':[f'Texture.m{i}' for i in _n]}},'geometry':"Array.g[q.property('arsenal:type')]",'materials':[{'*':'Material.default'},{'l_*':'Material.eclat'},{'lampe_*':'Material.eclat'}],'textures':["Array.t[q.property('arsenal:type')]"],'part_visibility':[{'*':True},{'l_*':"q.property('arsenal:etat')<0.5||(q.property('arsenal:etat')>1.5&&math.mod(q.life_time,0.7)<0.25)"},{'lampe_x':"q.property('arsenal:etat')>0.5&&math.mod(q.life_time,0.9)<0.45"}]}}})
os.path.exists(RP+'models/entity/vol_organe.geo.json') and os.remove(RP+'models/entity/vol_organe.geo.json')
# ---- porte du bunker : déverrouillage, volant, feux, puis les vantaux glissent
def _ent(nom,m,bornes):
    _m41.livrer(m,RP); f=RP+f'entity/{nom}.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']; d['geometry']={'default':'geometry.arsenal.'+m.n}; d['textures']={'default':f'textures/entity/arsenal/{m.n}_usine'}; z=lit(RP+f'models/entity/{m.n}.geo.json'); z['minecraft:geometry'][0]['description'].update(visible_bounds_width=bornes[0],visible_bounds_height=bornes[1],visible_bounds_offset=[0,1.5,0]); ecrit(RP+f'models/entity/{m.n}.geo.json',z); return f,j,d
_f,_j,_d=_ent('porte_blindee',_m41.porte(),(7,6))
_d['scripts']['pre_animation']=["v.o=math.clamp((v.o??q.property('arsenal:ouvert'))+(q.property('arsenal:ouvert')>0.5?0.75:-0.75)*q.delta_time,0.0,1.0);","v.k=math.clamp(v.o*4.5,0.0,1.0);","v.k=v.k*v.k*(3.0-2.0*v.k);","v.g=math.clamp((v.o-0.24)/0.76,0.0,1.0);","v.s=v.g*v.g*(3.0-2.0*v.g);","v.mv=v.o>0.0&&v.o<1.0?1.0:0.0;","v.vi=v.g>0.0&&v.g<1.0?1.0:0.0;"]
_vib=lambda a,b:f"v.vi*(math.sin(q.life_time*{a}.0)*0.12+math.sin(q.life_time*{b}.0)*0.08)"
EA['animations']['animation.arsenal.entite.porte_blindee']={'loop':True,'bones':{'racine':{'rotation':[0.0,"q.property('arsenal:face')*90.0",0.0]},'cadre':{'position':[_vib(3100,1900)+'*0.3',0.0,0.0]},'vantail_g':{'position':['v.s*-22.6',_vib(2400,3300),0.0]},'vantail_d':{'position':['v.s*22.6',_vib(2100,3700),0.0]},'verrou_g':{'position':['v.k*-5.6',0.0,0.0]},'verrou_d':{'position':['v.k*5.6',0.0,0.0]},'volant':{'rotation':[0.0,0.0,'v.k*-270.0']},
  **{f'lampe_g{i}':{'scale':f"math.sin(q.life_time*720.0+{(i%2)*180}.0)>0.0?1.0:0.72"} for i in range(4)}}}
ecrit(_f,_j); _f=RP+'render_controllers/arsenal_porte_blindee.json'; _j=lit(_f); _r=list(_j['render_controllers'].values())[0]; _r['part_visibility'].append({'lampe_g*':'v.mv>0.5'}); ecrit(_f,_j)
# ---- bornes de téléportation : rotor, anneaux qui montent, voile à l'arrivée
_f,_j,_d=_ent('borne_tp',_m41.borne(),(5,6)); _d['scripts']['scale']='1.0'
_d['scripts']['pre_animation']=["v.pa=math.clamp((v.pa??0.0)+(q.property('arsenal:passe')>0.5?2.6:-1.6)*math.clamp(q.delta_time,0.0,0.1),0.0,1.0);","v.on=q.property('arsenal:etat')<0.5?1.0:0.0;"]
EA['animations']['animation.arsenal.entite.borne_tp']={'loop':True,'bones':{'racine':{'rotation':[0.0,"q.property('arsenal:face')*90.0+180.0",0.0]},'rotor':{'rotation':['v.pa*540.0',0.0,0.0]},'contrepoids':{'position':[0.0,'v.pa*19.0',0.0]},'lampe_a':{'scale':'math.mod(q.life_time,0.5)<0.3?1.0:0.6'}}}
ecrit(_f,_j); _f=RP+'render_controllers/arsenal_borne_tp.json'; _j=lit(_f); _r=list(_j['render_controllers'].values())[0]; _r['part_visibility']=[{'*':True},{'lampe_v':'v.on>0.5'},{'lampe_x':'v.on<0.5&&math.mod(q.life_time,1.6)<0.8'},{'lampe_a':'v.pa>0.03'}]; ecrit(_f,_j)
ecrit(FE,EA)
for _x in('vol_borne','porte_blindee'):
    _q=RP+f'models/entity/{_x}.geo.json'; os.path.exists(_q) and os.remove(_q)
print('base v41 : machines, porte, bornes')
