import json,os,uuid,shutil,zipfile,sys,re
from view import *
ROOT='/opt/arsenal/fabrication'; OUT=ROOT+'/out'; BP=OUT+'/Arsenal_BP'; RP=OUT+'/Arsenal_RP'
shutil.rmtree(OUT,ignore_errors=True)
def path(p): os.makedirs(os.path.dirname(p),exist_ok=True); return p
def clean(o):
    if isinstance(o,(float,np.floating)): return round(float(o),4)
    if isinstance(o,dict): return {k:clean(v) for k,v in o.items()}
    if isinstance(o,(list,tuple,np.ndarray)): return [clean(v) for v in o]
    if isinstance(o,np.integer): return int(o)
    return o
def js(p,o): open(path(p),'w').write(json.dumps(clean(o),indent=1,ensure_ascii=False))
uid=lambda n:str(uuid.uuid5(uuid.NAMESPACE_URL,'arsenal-tom/'+n))
rng=np.random.default_rng(5); BIG=('vol_balistique','vol_bombe_lourde','vol_avion','vol_bombardier','vol_drone','vol_reco','vol_antenne','vol_rampe','vol_tourelle','vol_debris','vol_ciws','vol_lrm','vol_rampe2','vol_tourelle2','vol_antenne2','vol_ciws2','vol_lrm2','vol_centre','vol_centre2','vol_dague','vol_zircon','vol_noisetier','vol_ogive','vol_porteur','vol_camion_lourd','vol_camion_lourd2','vol_camion_zircon','vol_camion_zircon2','vol_silo','vol_silo2','vol_trappe','vol_trappe2','vol_mat','vol_table','vol_reacteur','vol_largage','vol_sonde','vol_cammat','vol_organe','vol_borne','vol_barriere','vol_canon','vol_satellite','vol_marteau','vol_guidage','vol_equipier','vol_voile')
# ================= géométries =================
fpt=lambda v:[-v[0],v[1],v[2]]
def cubes(ps,at,dy,off=(0,0,0),bone=None):
    out=[]
    for p in ps:
        if bone and p['bone']!=bone: continue
        c=p['c']+np.array(off); s=p['s']; q={'origin':[-(c[0]+s[0]/2),c[1]-s[1]/2+dy,c[2]-s[2]/2],'size':list(s),'uv':{}}
        if any(p['rot']): q['pivot']=[-c[0],c[1]+dy,c[2]]; q['rotation']=euler(R(*p['rot']))
        for f,i in p['f'].items():
            x,y,w,h=at.uv[i]; e=.04; F=FACE[f]
            q['uv'][F]={'uv':[x+e,y+e],'uv_size':[w-2*e,h-2*e]}
        out.append(q)
    return out
def geo(name,bones,size,b=(5,5)): js(f'{RP}/models/entity/{name}.geo.json',{'format_version':'1.16.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.'+name,'texture_width':size,'texture_height':size,'visible_bounds_width':b[0],'visible_bounds_height':b[1],'visible_bounds_offset':[0,1,0]},'bones':bones}]})
def plane(u,cx,cy,cz,w,h,e=.04): return {'origin':[-(cx+w/2),cy-h/2+24,cz],'size':[w,h,0],'uv':{'south':{'uv':[u[0]+e,u[1]+e],'uv_size':[u[2]-2*e,u[3]-2*e]},'north':{'uv':[u[0]+e,u[1]+e],'uv_size':[u[2]-2*e,u[3]-2*e]}}}
def modvis(b,pre):
    t={'opt':'o','can':'c','acc':'a','cha':'m','rar':'r'}
    if b=='mire': return f'{pre}o<0.5'
    if b[:4] in('opt_','can_','acc_','cha_','rar_'): return f'({pre}{t[b[:3]]}>{int(b[4:])-.5}&&{pre}{t[b[:3]]}<{int(b[4:])+.5})'
    return {'feu_1':f'({pre}o>0.5&&{pre}o<1.5)','feu_2':f'({pre}o>1.5&&{pre}o<2.5)','feu_3':f'({pre}a>1.5&&{pre}a<2.5)'}.get(b)
ALLB=['corps','chargeur','culasse','barillet','flash','mire']+[f'opt_{i}' for i in(1,2,3)]+[f'can_{i}' for i in(1,2,3)]+['acc_1','acc_2','cha_1']+[f'rar_{i}' for i in(1,2,3,4)]+['feu_1','feu_2','feu_3']
def partbones(n,g,main,at,dy,P):
    out=[]
    for b in ('chargeur','culasse','barillet','led','mire','opt_1','opt_2','opt_3','can_1','can_2','can_3','acc_1','acc_2','cha_1','rar_1','rar_2','rar_3','rar_4','feu_1','feu_2','feu_3'):
        c=cubes(main,at,dy,bone=b)
        if not c: continue
        pv=g.piv.get(b,g.muzzle if b.startswith('can_') else (0,0,0)); par={'mire':getattr(g,'mire','corps'),'cha_1':'chargeur'}.get(b,'corps')
        out.append({'name':b,'parent':par,'pivot':[-pv[0],pv[1]+dy,pv[2]],'cubes':c})
    return out
MACHM={'camion_zircon':'vol_camion_zircon','camion_lourd':'vol_camion_lourd','silo':'vol_silo','trappe':'vol_trappe','centre':'vol_centre','rampe':'vol_rampe','tourelle':'vol_tourelle','antenne':'vol_antenne','gatling_tour':'vol_ciws','lrm_tour':'vol_lrm'}; DEUX=[x+y for x in MACHM.values() for y in('','2')]
def opaque(groups,at):
    im=at.im.copy()   # seuls les voyants gardent la transparence qui les fait briller
    for p in groups[0][3]:
        if p['bone'].startswith('lampe_'): continue
        for i in p['f'].values():
            x,y,w,h=at.uv[i]; q=im[y:y+h,x:x+w]; q[q[...,3]>0,3]=255
    return im
for n,g in W.items():
    if n=='etabli' or n.startswith(('bloc_','vol_ic_')): continue
    if n.startswith('port_'):
        groups,at,_=baked(n); Image.fromarray(at.im).save(path(f'{RP}/textures/entity/arsenal/{n}.png')); hd=n in('port_masque','port_vision'); main=groups[0][3]
        geo(n,[{'name':'root','pivot':[0,0,0]},{'name':'waist','parent':'root','pivot':[0,12,0]},{'name':'body','parent':'waist','pivot':[0,24,0],**({} if hd else {'cubes':cubes(main,at,0)})},{'name':'head','parent':'body','pivot':[0,24,0],**({'cubes':cubes(main,at,0)} if hd else {})}],at.n,(3,3.5)); it=n[5:]
        js(f'{RP}/attachables/{it}.json',{'format_version':'1.10.0','minecraft:attachable':{'description':{'identifier':'arsenal:'+it,'materials':{'default':'entity_alphatest','enchanted':'entity_alphatest_glint'},'textures':{'default':'textures/entity/arsenal/'+n,'enchanted':'textures/misc/enchanted_item_glint'},'geometry':{'default':'geometry.arsenal.'+n},'render_controllers':[{'controller.render.arsenal.entite':'!c.is_first_person'}]}}}); continue
    groups,at,ex=baked(n)
    if n in DEUX:
        for l_ in LIVREES: g_,a_,_=bake_livree(n,l_); Image.fromarray(opaque(g_,a_)).quantize(255,method=2).convert('RGBA').save(path(f'{RP}/textures/entity/arsenal/{n}_{l_}.png')) if False else Image.fromarray(opaque(g_,a_)).save(path(f'{RP}/textures/entity/arsenal/{n}_{l_}.png'),optimize=False)
        assert a_.n==at.n and a_.uv==at.uv
    else: Image.fromarray(opaque(groups,at) if n.startswith('vol_') else at.im).save(path(f'{RP}/textures/entity/arsenal/{n}.png'))
    main=groups[0][3]
    if n.startswith('vol_'):
        dy_=getattr(g,'dy',2); geo(n,[{'name':'racine','pivot':[0,dy_,0]}]+[{'name':v_,'parent':'racine','pivot':[-q_[0],q_[1]+dy_,q_[2]]} for v_,q_ in getattr(g,'vide',{}).items()]+[{'name':b_,'parent':getattr(g,'par',{}).get(b_,'racine'),'pivot':(lambda q_:[-q_[0],q_[1]+dy_,q_[2]])(g.piv.get(b_,(0,0,0))),'cubes':cubes(main,at,dy_,bone=b_)} for b_ in dict.fromkeys(p['bone'] for p in main)],at.n,(3,3) if n not in BIG else (24,24)); continue
    P=[0,24,0]; bones=[{'name':'racine','binding':'q.item_slot_to_bone_name(c.item_slot)','pivot':P},{'name':'arme','parent':'racine','pivot':P},{'name':'echelle','parent':'arme','pivot':P},{'name':'corps','parent':'echelle','pivot':P,'cubes':cubes(main,at,24,bone='corps')}]
    bones+=partbones(n,g,main,at,24,P)
    if not g.simple: geo('expo_'+n,[{'name':'racine','pivot':[0,0,0]},{'name':'corps','parent':'racine','pivot':[0,0,0],'cubes':cubes([p for p in main if p['bone']!='feu_3'],at,0,bone='corps')}]+[b for b in partbones(n,g,main,at,0,P) if b['name']!='feu_3'],at.n,(4,3))
    if 'flash' in ex:
        m=g.muzzle; u=at.uv[ex['flash']]; r=7.5
        bones.append({'name':'flash','parent':'corps','pivot':[-m[0],m[1]+24,m[2]],'cubes':[plane(u,m[0],m[1],m[2]-.6,r,r),{**plane(u,m[0],m[1],m[2]-2.2,r*.8,r*.8),'pivot':[-m[0],m[1]+24,m[2]-2.2],'rotation':[0,0,37]},{**plane(u,m[0],m[1],m[2]-2.5,r,r*.6),'pivot':[-m[0],m[1]+24,m[2]-2.5],'rotation':[0,90,0]}]})
    for a,M,o,ps in groups[1:]:
        bones.append({'name':a,'parent':'corps','pivot':[-o[0],o[1]+24,o[2]],'rotation':euler(M),'cubes':cubes(ps,at,24,o)})
    geo(n,bones,at.n)
for nm,src in (('grenade_vol','grenade'),('flash_vol','grenade_flash'),('lacrymo_vol','grenade_lacrymo'),('toxique_vol','grenade_toxique'),('fumigene_vol','grenade_fumigene'),('incendiaire_vol','grenade_incendiaire')):
    groups,at,_=baked(src); geo(nm,[{'name':'racine','pivot':[0,1,0]},{'name':'corps','parent':'racine','pivot':[0,1.6,0],'cubes':cubes([p for p in groups[0][3] if p['c'][0]<.8],at,0)}],at.n,(2,2))
# ---- blocs : C4 collé à une face, établi
def blockgeo(name,bones,size): js(f'{RP}/models/blocks/{name}.geo.json',{'format_version':'1.21.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.'+name,'texture_width':size,'texture_height':size,'visible_bounds_width':4,'visible_bounds_height':4,'visible_bounds_offset':[0,.75,0]},'bones':bones}]})
def solid(im): im=im.copy(); im[im[...,3]>0,3]=255; return Image.fromarray(im)
groups,at,_=baked('c4'); os.makedirs(f'{RP}/textures/blocks/arsenal',exist_ok=True); solid(at.im).save(f'{RP}/textures/blocks/arsenal/c4_bloc.png')
cs=cubes(groups[0][3],at,0)
for c in cs:                          # base du C4 contre la face arrière (z=+8), dessus tourné vers le nord
    for k in ('origin','pivot'):
        if k in c: c[k]=[c[k][0],c[k][1]+8+1.08,c[k][2]+8]
blockgeo('c4_bloc',[{'name':'c4','pivot':[0,8,8],'rotation':[90,0,0],'cubes':cs}],at.n)
for nm,src,px in (('etabli','etabli',3.4),('lanceur','bloc_socle',3.),('dca','bloc_socle',3.),('radar','bloc_socle',3.),('ciws','bloc_socle',3.),('lrm','bloc_socle',3.),('centre','bloc_socle',3.),('silo','bloc_socle',3.),('camion_zircon','bloc_socle',3.),('camion_lourd','bloc_socle',3.)):
    at=Atlas(512); rg=np.random.default_rng(4); ps=[dict(p) for p in W[src].p]
    for p in ps:
        p['f']={}
        for f in 'nsewud':
            if f in p['hide']: continue
            a_,b_=shape(p,f); w_,h_=max(1,round(a_*px)),max(1,round(b_*px)); p['f'][f]=at.add(paint(p['m'],h_,w_,f,rg,p.get('cyl',0)).transpose(1,0,2) if f in 'ud' and p['m']!='ecran' else paint(p['m'],w_,h_,f,rg,p.get('cyl',0)))
    at.pack(); solid(at.im).save(f'{RP}/textures/blocks/arsenal/{nm}.png'); blockgeo(nm,[{'name':b_n,'pivot':[0,0,0],'cubes':cubes(ps,at,0,bone=b_n)} for b_n in dict.fromkeys(p['bone'] for p in ps)],512)
js(f'{RP}/textures/terrain_texture.json',{'resource_pack_name':'arsenal','texture_name':'atlas.terrain','padding':8,'num_mip_levels':0,'texture_data':{'arsenal_c4_bloc':{'textures':'textures/blocks/arsenal/c4_bloc'},**{'arsenal_'+k:{'textures':'textures/blocks/arsenal/'+k} for k in('etabli','lanceur','dca','radar','ciws','lrm','centre','silo','camion_zircon','camion_lourd','filet','borne','calage')}}})
ROT={'down':[-90,0,0],'up':[90,0,0],'north':[0,0,0],'west':[0,90,0],'south':[0,180,0],'east':[0,-90,0]}
def block(name,desc,comp,perm): js(f'{BP}/blocks/{name}.json',{'format_version':'1.21.100','minecraft:block':{'description':{'identifier':'arsenal:'+name,**desc},'components':{'minecraft:geometry':'geometry.arsenal.'+name,'minecraft:material_instances':{'*':{'texture':'arsenal_'+name,'render_method':'alpha_test','ambient_occlusion':False,'face_dimming':True}},**comp},'permutations':perm}})
block('c4_bloc',{'menu_category':{'category':'none'},'traits':{'minecraft:placement_position':{'enabled_states':['minecraft:block_face']}}},
 {'minecraft:display_name':'tile.arsenal:c4_bloc.name','minecraft:collision_box':False,'minecraft:selection_box':{'origin':[-4,3,4],'size':[8,10,4]},'minecraft:destructible_by_mining':{'seconds_to_destroy':.35},'minecraft:destructible_by_explosion':{'explosion_resistance':0},'minecraft:light_emission':3,'minecraft:light_dampening':0,'minecraft:loot':'loot_tables/arsenal/c4.json','minecraft:map_color':'#CEBA8E'},
 [{'condition':f"q.block_state('minecraft:block_face') == '{k}'",'components':{'minecraft:transformation':{'rotation':v}}} for k,v in ROT.items()])
js(f'{BP}/loot_tables/arsenal/c4.json',{'pools':[{'rolls':1,'entries':[{'type':'item','name':'arsenal:c4','weight':1}]}]})
block('etabli',{'menu_category':{'category':'none'},'traits':{'minecraft:placement_direction':{'enabled_states':['minecraft:cardinal_direction'],'y_rotation_offset':180}}},
 {'minecraft:display_name':'tile.arsenal:etabli.name','arsenal:etabli':{},'minecraft:collision_box':{'origin':[-8,0,-8],'size':[16,14,16]},'minecraft:selection_box':{'origin':[-8,0,-8],'size':[16,16,16]},'minecraft:destructible_by_mining':{'seconds_to_destroy':1.6},'minecraft:destructible_by_explosion':{'explosion_resistance':1200},'minecraft:light_emission':9,'minecraft:light_dampening':0,'minecraft:map_color':'#3A404A'},
 [{'condition':f"q.block_state('minecraft:cardinal_direction') == '{k}'",'components':{'minecraft:transformation':{'rotation':ROT[k]}}} for k in ('north','west','south','east')])
for nm in('lanceur','dca','ciws','lrm','centre','silo','camion_zircon','camion_lourd'):
    block(nm,{'menu_category':{'category':'none'},'traits':{'minecraft:placement_direction':{'enabled_states':['minecraft:cardinal_direction'],'y_rotation_offset':180}}},
     {'minecraft:display_name':f'tile.arsenal:{nm}.name','arsenal:'+nm:{},'minecraft:collision_box':True,'minecraft:selection_box':True,'minecraft:destructible_by_mining':{'seconds_to_destroy':2.5},'minecraft:destructible_by_explosion':{'explosion_resistance':60 if nm=='centre' else 18},'minecraft:light_emission':9 if nm=='centre' else 5,'minecraft:light_dampening':0,'minecraft:map_color':'#5A6240'},
     [{'condition':f"q.block_state('minecraft:cardinal_direction') == '{k}'",'components':{'minecraft:transformation':{'rotation':ROT[k]}}} for k in ('north','west','south','east')])
block('radar',{'menu_category':{'category':'none'},'traits':{'minecraft:placement_direction':{'enabled_states':['minecraft:cardinal_direction'],'y_rotation_offset':180}}},
 {'minecraft:display_name':'tile.arsenal:radar.name','arsenal:radar':{},'minecraft:collision_box':True,'minecraft:selection_box':True,'minecraft:destructible_by_mining':{'seconds_to_destroy':2.5},'minecraft:destructible_by_explosion':{'explosion_resistance':18},'minecraft:light_emission':7,'minecraft:light_dampening':0,'minecraft:map_color':'#5A6240'},
 [{'condition':f"q.block_state('minecraft:cardinal_direction') == '{k}'",'components':{'minecraft:transformation':{'rotation':ROT[k]}}} for k in ('north','west','south','east')])
# --- blocs mobiles des bases : filet anti-drones, borne, calage invisible sous les trappes
from PIL import ImageDraw as _ID
q_=Image.new('RGBA',(16,16),(0,0,0,0)); d_=_ID.Draw(q_); [d_.line([k_,0,k_,15],fill=(70,76,58,255)) or d_.line([0,k_,15,k_],fill=(58,64,48,255)) for k_ in range(0,16,4)]; q_.save(path(f'{RP}/textures/blocks/arsenal/filet.png'))
y_,x_=np.mgrid[0:16,0:16]; m_=((x_+y_)//4%2)[...,None]; a_=np.dstack([m_*np.array((228,174,42))+(1-m_)*np.array((30,31,34)),np.full((16,16),255)]).astype(np.uint8); Image.fromarray(a_).save(f'{RP}/textures/blocks/arsenal/borne.png'); Image.new('RGBA',(16,16),(0,0,0,0)).save(f'{RP}/textures/blocks/arsenal/calage.png')
uf=lambda fs,u,v:{f:{'uv':[0,0],'uv_size':[u,v]} for f in fs}
blockgeo('filet',[{'name':'n','pivot':[0,0,0],'cubes':[{'origin':[-8,7,-8],'size':[16,0,16],'uv':uf(('up','down'),16,16)}]}],16)
blockgeo('borne',[{'name':'n','pivot':[0,0,0],'cubes':[{'origin':[-4,0,-4],'size':[8,16,8],'uv':uf(('north','south','east','west'),8,16)},{'origin':[-4,15.9,-4],'size':[8,.1,8],'uv':uf(('up','down'),8,8)}]}],16)
blockgeo('calage',[{'name':'n','pivot':[0,0,0],'cubes':[{'origin':[-8,12,-8],'size':[16,1,16],'uv':uf(('up',),16,16)}]}],16)
for nm,box_,res_,mine_ in(('filet',{'origin':[-8,6,-8],'size':[16,2,16]},2,.5),('borne',{'origin':[-4,0,-4],'size':[8,16,8]},400,8.),('calage',{'origin':[-8,0,-8],'size':[16,16,16]},60,6.)):
    block(nm,{'menu_category':{'category':'none'}},{'minecraft:display_name':f'tile.arsenal:{nm}.name','minecraft:collision_box':box_,'minecraft:selection_box':box_,'minecraft:destructible_by_mining':{'seconds_to_destroy':mine_},'minecraft:destructible_by_explosion':{'explosion_resistance':res_},'minecraft:light_dampening':0,'minecraft:loot':'loot_tables/arsenal/rien.json','minecraft:map_color':'#5A6240'},[])
js(f'{BP}/loot_tables/arsenal/rien.json',{'pools':[]})
js(f'{RP}/blocks.json',{**{'arsenal:'+k:{'sound':'metal'} for k in('silo','camion_zircon','camion_lourd','borne','calage')},'arsenal:filet':{'sound':'cloth'},'arsenal:centre':{'sound':'metal'},'arsenal:radar':{'sound':'metal'},'arsenal:ciws':{'sound':'metal'},'arsenal:lrm':{'sound':'metal'},'arsenal:lanceur':{'sound':'metal'},'arsenal:dca':{'sound':'metal'},'format_version':[1,1,0],'arsenal:c4_bloc':{'sound':'cloth'},'arsenal:etabli':{'sound':'metal'}})

# ================= animations =================
def keys(tr,L,conv,step=.025):
    if all(np.allclose(v,tr.k[0][1]) for _,v in tr.k): return list(conv(tr.k[0][1]))
    ts=sorted(set([round(t*L,4) for t,_ in tr.k]+[round(x,4) for x in np.arange(0,L,max(step,L/80))])); return {f'{t:.4f}':conv(tr(t/L)) for t in ts}
def tracks(T,L):
    b={}
    for o,(p,r) in T.items():
        d={}
        if any(np.any(v) for _,v in p.k): d['position']=keys(p,L,pf)
        if any(np.any(v) for _,v in r.k): d['rotation']=keys(r,L,lambda v:[-v[0],-v[1],v[2]])
        if d: b[o]=d
    return b
class Sc:
    def __init__(s,t,L): s.k=[(a/L,v) for a,v in t.k]; s.t=t; s.L=L
    def __call__(s,f): return s.t(f*s.L)
POSES=[]; REF=ROOT+'/van'
for n,g in W.items():
    if n.startswith(('vol_','port_','bloc_')) or n=='etabli': continue
    gun=not g.simple; hp,hr=fp_file(n,False); ap,ar=fp_file(n,True); po=pose(n); A={}; N='animation.arsenal.'+n+'.'
    for i in range(3):       # évite les tours complets lors du fondu hanche -> visée
        while ar[i]-hr[i]>180: ar[i]-=360
        while ar[i]-hr[i]<-180: ar[i]+=360
    A['hanche']={'loop':True,'bones':{'arme':{'position':hp,'rotation':hr}}}
    A['visee']={'loop':True,'bones':{'arme':{'position':ap,'rotation':ar}}}
    A['tp']={'loop':True,'bones':{'arme':{'position':po['file'][0],'rotation':po['file'][1]},'echelle':{'scale':po['s']}}}
    A['taille']={'loop':True,'bones':{'echelle':{'scale':place(n)[2]}}}
    A['souffle']={'loop':True,'bones':{'corps':{'position':['math.sin(q.life_time*70.0)*0.05','math.sin(q.life_time*110.0)*0.09',0.0],'rotation':['math.sin(q.life_time*95.0)*0.35',0.0,'math.sin(q.life_time*60.0)*0.3']}}}
    sp,sr=SPRINT; A['course']={'loop':True,'bones':{'corps':{'position':[f'{-sp[0]:.2f}+math.sin(q.life_time*560.0)*0.45',f'{sp[1]:.2f}+math.abs(math.cos(q.life_time*560.0))*0.45',f'{sp[2]:.2f}'],'rotation':[f'{-sr[0]:.1f}+math.sin(q.life_time*1120.0)*1.4',f'{-sr[1]:.1f}',f'{sr[2]:.1f}+math.sin(q.life_time*560.0)*2.2']}}}
    pre=['v.vise=math.clamp((v.vise??0.0)+(q.is_sneaking?1.0:-1.0)*q.delta_time*7.0,0.0,1.0);','v.va=v.vise*v.vise*(3.0-2.0*v.vise);','v.course=math.clamp((v.course??0.0)+(q.is_sprinting?1.0:-1.0)*q.delta_time*6.0,0.0,1.0);','v.pas=math.clamp((v.pas??0.0)+(q.modified_move_speed>0.08?1.0:-1.0)*q.delta_time*5.0,0.0,1.0);','v.portee=0.0;','v.rt=99.0;','v.tt=99.0;']
    if not gun: pre=['v.mo=0.0;','v.mc=0.0;','v.ma=0.0;','v.mm=0.0;','v.mr=0.0;','v.va=0.0;','v.course=0.0;','v.portee=0.0;']
    animate=[{'tp':'!c.is_first_person'},{'taille':'c.is_first_person'},{'hanche':'c.is_first_person ? 1.0 - v.va : 0.0'},{'visee':'c.is_first_person ? v.va : 0.0'},{'souffle':'c.is_first_person ? 1.0 - v.va * 0.85 : 0.0'}]
    if gun:
        L=RELOAD[n]/20; CL,C=cycle_tracks(n)
        pre=pre[:5]+["v.r=q.property('arsenal:recharge');",'v.r0=v.r0??v.r;','v.rd=(v.r!=v.r0&&v.r>0.0)?q.life_time:((v.r<=0.0)?-99.0:(v.rd??-99.0));','v.r0=v.r;',f'v.rt=math.min((q.life_time-v.rd)*(v.r>1.5?1.4286:1.0),{L});',
             "v.s=q.property('arsenal:tir');",'v.s0=v.s0??v.s;','v.t0=(v.s!=v.s0)?q.life_time:(v.t0??-99.0);','v.roulis=(v.s!=v.s0)?math.random(0.0,360.0):(v.roulis??0.0);','v.s0=v.s;','v.tt=q.life_time-v.t0;',f'v.repos=v.rt>={L}?1.0:0.0;']
        if n=='minigun': pre+=['v.vit=math.clamp((v.vit??0.0)+(q.main_hand_item_use_duration>0.0&&v.repos?1.3:-0.7)*q.delta_time,0.0,1.0);','v.ang=math.mod((v.ang??0.0)+v.vit*q.delta_time*1500.0,360.0);']
        M=getattr(g,'opt',{}); pre+=["v.mo=q.property('arsenal:opt');","v.mc=q.property('arsenal:can');","v.ma=q.property('arsenal:acc');","v.mm=q.property('arsenal:cha');","v.mr=q.property('arsenal:rar');",
            'v.dh='+(f"(v.mo>2.5?{M[3]-g.sight:.3f}:(v.mo>1.5?{M[2]-g.sight:.3f}:(v.mo>0.5?{M[1]-g.sight:.3f}:0.0)));" if M else '0.0;'),
            f"v.portee=(c.is_first_person&&v.vise>0.9&&v.repos>0.5&&{'1.0' if n in('sniper','dmr','antimateriel') else 'v.mo>2.5'})?1.0:0.0;"]
        pre+=['v.nt=(q.life_time-(v.lt??-9.0)>0.2)?q.life_time:(v.nt??-99.0);','v.lt=q.life_time;',f'v.dg=math.min(q.life_time-v.nt,{SORTIE});',"v.gs=q.property('arsenal:geste');",'v.g0=v.g0??v.gs;','v.gd=(v.gs!=v.g0&&v.gs>0.0)?q.life_time:(v.gd??-99.0);','v.g0=v.gs;',f'v.ig=math.min(q.life_time-v.gd,{INSPECTE});',f'v.iw=math.clamp((v.iw??0.0)+((v.ig<{INSPECTE}&&v.tt>v.ig&&v.repos>0.5&&!q.is_sneaking&&!q.is_sprinting)?1.0:-1.0)*q.delta_time*9.0,0.0,1.0);']
        A['sortie']={'loop':'hold_on_last_frame','animation_length':SORTIE,'anim_time_update':'v.dg','bones':tracks(draw_tracks(n),SORTIE)}; animate.append({'sortie':'c.is_first_person'})
        A['inspecte']={'loop':'hold_on_last_frame','animation_length':INSPECTE,'anim_time_update':'v.ig','bones':tracks(inspect_tracks(n),INSPECTE)}; animate.append({'inspecte':'c.is_first_person ? v.iw : 0.0'})
        A['hauteur']={'loop':True,'bones':{'corps':{'position':[0.0,'-v.dh*v.va',0.0]}}}; animate.append({'hauteur':'c.is_first_person'})
        A['recharge']={'loop':'hold_on_last_frame','animation_length':L,'anim_time_update':'v.rt','bones':tracks(reload_tracks(n),L)}
        animate+=['recharge',{'course':'c.is_first_person ? v.course * (1.0 - v.va) * v.repos : 0.0'}]
        if C: A['cycle']={'loop':'hold_on_last_frame','animation_length':CL,'anim_time_update':f'math.min(v.tt,{CL})','bones':tracks({k:(Sc(p,CL),Sc(r,CL)) for k,(p,r) in C.items()},CL)}; animate.append('cycle')
        big={'lance_flammes':.01,'antidrone':.01,'mortier':1.9,'antimateriel':1.9,'dmr':1.15,'pompe_auto':1.3,'sniper':1.4,'mitrailleuse':1.15,'lance_roquettes':1.6,'lance_missiles':1.6,'lance_grenades':1.1,'smg':.75,'pistolet':.7}.get(n,1.)
        A['eclat']={'loop':True,'bones':{'flash':{'scale':f'(v.tt<0.05&&!(v.mc>0.5&&v.mc<1.5))?{big*1.25}*(1.0-v.tt*8.0):0.0','rotation':[0.0,0.0,'v.roulis'],'position':[0.0,0.0,'v.mc>2.5?-5.8:(v.mc>1.5?-2.4:0.0)']}}}; animate.append('eclat'); KL,kd,kr=kick_tracks(n); g2=lambda t:(lambda v:np.array([0,v[1],-v[2]])*1.55/SFP)(kd(t)); g3=lambda t:(lambda v:np.array([-v[0],v[1],-v[2]])*1.5)(kr(t)); ks=sorted({round(x,4) for x in [0,.015,.03,.045,.06,.08,.1,KL*.7,KL]}); A['recul']={'loop':'hold_on_last_frame','animation_length':KL,'anim_time_update':f'math.min(v.tt,{KL})','bones':{'echelle':{'position':{f'{t:.4f}':pf(g2(t)) for t in ks},'rotation':{f'{t:.4f}':(lambda v:[-v[0],-v[1],v[2]])(g3(t)) for t in ks}}}}; animate.append({'recul':'c.is_first_person ? 1.0 - v.va * 0.45 : 0.3'}); A['marche']={'loop':True,'bones':{'corps':{'position':['math.cos(q.life_time*380.0)*0.32','-math.abs(math.sin(q.life_time*380.0))*0.3',0.0],'rotation':['math.sin(q.life_time*760.0)*0.5',0.0,'math.cos(q.life_time*380.0)*1.1']}}}; animate.append({'marche':'c.is_first_person ? v.pas * (1.0 - v.course) * (1.0 - v.va * 0.8) : 0.0'})
        if n=='minigun': A['rotation']={'loop':True,'bones':{'barillet':{'rotation':[0.0,0.0,'v.ang']}}}; animate.append('rotation')
    if not gun:
        pre+=["v.gs=q.property('arsenal:geste');",'v.g0=v.g0??v.gs;','v.gd=(v.gs!=v.g0&&v.gs>0.0)?q.life_time:(v.gd??-99.0);','v.g0=v.gs;','v.gt=math.min(q.life_time-v.gd,0.6);']
        GT=[(0,Z,Z),(.18,(-1.5,2.5,5),(26,0,10)),(.3,(1,3,-9),(-34,0,-6)),(.42,(1.5,-12,-4),(-24,0,0)),(.6,Z,Z)] if n.startswith('gren') else [(0,Z,Z),(.12,(-2,1,-6),(-8,0,0)),(.35,Z,Z),(.6,Z,Z)]
        tp_,tr_=Track(*[(t,p) for t,p,_ in GT]),Track(*[(t,q) for t,_,q in GT]); A['geste']={'loop':'hold_on_last_frame','animation_length':.6,'anim_time_update':'v.gt','bones':{'echelle':{'position':{f'{t:.3f}':pf(tp_(t)) for t in np.arange(0,.601,.03)},'rotation':{f'{t:.3f}':(lambda v:[-v[0],-v[1],v[2]])(tr_(t)) for t in np.arange(0,.601,.03)}}}}; animate.append('geste')
    if n=='jumelles': A['cache']={'loop':True,'bones':{'echelle':{'scale':0.0}}}; animate.append({'cache':'c.is_first_person && q.main_hand_item_use_duration > 0.0'})
    if n=='c4': A['led']={'loop':True,'bones':{'led':{'scale':'math.sin(q.life_time*300.0)>0.4?1.0:0.0'}}}; animate.append('led')
    js(f'{RP}/animations/arme_{n}.json',{'format_version':'1.8.0','animations':{N+k:v for k,v in A.items()}})
    js(f'{RP}/attachables/{n}.json',{'format_version':'1.10.0','minecraft:attachable':{'description':{'identifier':'arsenal:'+n,'materials':{'default':'entity_alphatest','eclat':'entity_emissive_alpha','enchanted':'entity_alphatest_glint'},
        'textures':{'default':f'textures/entity/arsenal/{n}','enchanted':'textures/misc/enchanted_item_glint'},'geometry':{'default':'geometry.arsenal.'+n},'animations':{k:N+k for k in A},'scripts':{'parent_setup':'variable.mainhand_map_or_photo = 0.0; variable.offhand_map_or_photo = 0.0; variable.two_handed_map = 0.0;','pre_animation':pre,'animate':animate},'render_controllers':['controller.render.arsenal.arme']}}})
    if gun: POSES.append((n,po))
# ---- joueur : pose à deux mains (vue extérieure uniquement) et propriétés lues par les armes
def tern(f): 
    e='0.0'
    for i,(n,po) in reversed(list(enumerate(POSES,1))): e=f'(v.ar=={i}?{f(po):.3f}:{e})'
    return e
van=json.load(open(ROOT+'/van/rp.json')); d=van['minecraft:client_entity']['description']; sc=d['scripts']
itx='0.0'
for i,(n,_) in reversed(list(enumerate(POSES,1))): itx=f"(q.is_item_name_any('slot.weapon.mainhand','arsenal:{n}')?{i}.0:{itx})"
L0=lambda po:po['left'] or ([0,0,0],np.zeros(3))
sc['initialize']+=['v.ar=0.0;','v.ar_p=0.0;','v.ar_c=0.0;','v.ar_k=0.0;','v.ar_g=0.0;','v.ar_pas=0.0;',*[f'v.ar_{k}=0.0;' for k in('rx','ry','lx','ly','px','py','pz')]]
sc['pre_animation']+=[f'v.ar=(q.is_swimming||q.is_gliding||q.is_sleeping)?0.0:{itx};','v.ar_p=math.clamp((v.ar_p??0.0)+(v.ar>0.0?1.0:-1.0)*q.delta_time*7.0,0.0,1.0);','v.ar_c=math.clamp((v.ar_c??0.0)+(q.is_sprinting?1.0:-1.0)*q.delta_time*5.0,0.0,1.0);',
 'v.ar_pas=math.cos(q.modified_distance_moved*76.34)*math.min(q.modified_move_speed,1.0);',"v.ar_s=q.property('arsenal:tir');",'v.ar_s0=v.ar_s0??v.ar_s;','v.ar_t=(v.ar_s!=v.ar_s0)?q.life_time:(v.ar_t??-9.0);','v.ar_s0=v.ar_s;','v.ar_k=math.clamp(1.0-(q.life_time-v.ar_t)*7.0,0.0,1.0);',
 "v.ar_r=q.property('arsenal:recharge');",'v.ar_rd=(v.ar_r>0.0&&(v.ar_ro??0.0)<=0.0)?q.life_time:(v.ar_rd??0.0);','v.ar_ro=v.ar_r;','v.ar_g=math.clamp((v.ar_g??0.0)+(v.ar_r>0.0?1.0:-1.0)*q.delta_time*3.5,0.0,1.0);',
 '(v.ar>0.0)?{'+''.join(f'v.ar_{k}={tern(f)};' for k,f in (('rx',lambda p:p['right'][0]),('ry',lambda p:p['right'][1]),('lx',lambda p:L0(p)[0][0]),('ly',lambda p:L0(p)[0][1]),('px',lambda p:-L0(p)[1][0]),('py',lambda p:L0(p)[1][1]),('pz',lambda p:L0(p)[1][2])))+'};']
sc['animate']=[*sc['animate'],{'arsenal_tenue':'!variable.is_first_person && v.ar_p > 0.0'}]
d['min_engine_version']='1.13.0'   # prioritaire sur les packs qui remplacent aussi le joueur (Solar Shaders : 1.12.0)
d['animations'].update({'arsenal_tenue':'animation.arsenal.joueur.tenue','first_person_walk':'animation.arsenal.joueur.marche'})
js(f'{RP}/entity/player.entity.json',van)
pit='math.clamp(q.target_x_rotation,-70.0,70.0)*0.95'; yaw_='math.clamp(q.target_y_rotation,-35.0,35.0)*0.8'
vf=json.load(open(REF+'/player_fp.json'))['animations']['animation.player.first_person.walk']; vf=json.loads(json.dumps(vf).replace('variable.hand_bob','(variable.hand_bob*(v.ar>0.0?0.28:1.0))'))
js(f'{RP}/animations/arsenal_joueur.json',{'format_version':'1.8.0','animations':{'animation.arsenal.joueur.marche':vf,'animation.arsenal.joueur.tenue':{'loop':True,'bones':{
 'rightarm':{'rotation':[f'(-this+v.ar_rx+{pit}-v.ar_k*5.0+v.ar_c*15.0+v.ar_pas*2.6)*v.ar_p',f'(-this+v.ar_ry+{yaw_})*v.ar_p','(-this)*v.ar_p']},
 'body':{'rotation':[0.0,'v.ar_g*v.ar_p*math.sin((q.life_time-v.ar_rd)*225.0)*4.0',0.0]},'leftarm':{'rotation':[f'(-this+v.ar_lx+{pit}-v.ar_k*5.0+v.ar_c*15.0+v.ar_pas*2.6+v.ar_g*(24.0-math.cos((q.life_time-v.ar_rd)*225.0)*24.0))*v.ar_p',f'(-this+v.ar_ly+{yaw_}-v.ar_g*20.0)*v.ar_p','(-this)*v.ar_p'],'position':['v.ar_px*v.ar_p*(1.0-v.ar_g)','v.ar_py*v.ar_p*(1.0-v.ar_g)','v.ar_pz*v.ar_p*(1.0-v.ar_g)']}}}}})
q=json.load(open(ROOT+'/van/bp.json')); q['minecraft:entity']['description'].setdefault('properties',{}).update({f'arsenal:{k}':{'type':'int','range':[0,m_],'default':0,'client_sync':True} for k,m_ in (('tir',7),('recharge',2),('geste',2),('opt',3),('can',3),('acc',2),('cha',2),('rar',4))})
js(f'{BP}/entities/player.json',q)
def pv(pre,hide): 
    o=[{'*':True}]
    for b_ in ALLB:
        c_=modvis(b_,pre); c_=' && '.join(x for x in (c_,hide) if x)
        if c_: o.append({b_:c_})
    return o
EM=[{'*':'Material.default'},{'flash':'Material.eclat'},{'led':'Material.eclat'},{'feu_*':'Material.eclat'},{'rar_*':'Material.eclat'}]; GUNL=[n for n in W if n in MODS]
LAMP=[{'lampe_v':"q.property('arsenal:alerte')==1"},{'lampe_a':"q.property('arsenal:alerte')==0&&math.mod(q.life_time,2.0)<1.6"},{'lampe_r':"q.property('arsenal:alerte')==2&&math.mod(q.life_time,0.4)<0.2"}]
def mctrl(vis): return {'arrays':{'geometries':{'Array.g':['Geometry.default','Geometry.deux']},'textures':{'Array.t':[f'Texture.t{i}{j}' for i in(0,1) for j in range(4)]}},'geometry':"Array.g[q.property('arsenal:design')]",'materials':[{'*':'Material.default'},{'lampe_*':'Material.eclat'}],'textures':["Array.t[q.property('arsenal:design')*4+q.property('arsenal:livree')]"],'part_visibility':[{'*':True}]+vis+LAMP}
js(f'{RP}/render_controllers/arsenal.json',{'format_version':'1.8.0','render_controllers':{
 'controller.render.arsenal.arme':{'geometry':'Geometry.default','materials':EM,'textures':['Texture.default'],'part_visibility':pv('v.m','v.portee<0.5')+[{'bras_*':'c.is_first_person && v.portee<0.5'}]},
 'controller.render.arsenal.expo':{'arrays':{'geometries':{'Array.g':['Geometry.'+n for n in GUNL]},'textures':{'Array.t':['Texture.'+n for n in GUNL]}},'geometry':"Array.g[q.property('arsenal:arme')]",'materials':EM,'textures':["Array.t[q.property('arsenal:arme')]"],'part_visibility':pv('v.x','')},
 'controller.render.arsenal.debris':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':[{'*':True}]+[{f'd{v}':f"q.property('arsenal:piece')=={v}"} for v in range(1,9)]},
 'controller.render.arsenal.rampe':mctrl([{'gyro':"q.property('arsenal:etat')>0"},{'fusee':"q.property('arsenal:missile')>0&&q.property('arsenal:missile')<11"}]+[{f'n{v}':f"q.property('arsenal:missile')=={v}"} for v in range(1,12)]),
 'controller.render.arsenal.silo':mctrl([{'fusee':"q.property('arsenal:missile')>0&&q.property('arsenal:missile')<11"}]+[{f'n{v}':f"q.property('arsenal:missile')=={v}"} for v in(*range(1,12),13)]),
 'controller.render.arsenal.leurre':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':[{'*':True},{'gyro':False},{'lampe_*':False},*[{f'n{v}':v==1} for v in range(1,12)]]},
 'controller.render.arsenal.camion_zircon':mctrl([]),'controller.render.arsenal.camion_lourd':mctrl([]),
 'controller.render.arsenal.trappe':mctrl([{'verin':"q.property('arsenal:monte')>0||q.property('arsenal:ouvert')>0"},{'plateau':"q.property('arsenal:ouvert')>0"}]),
 'controller.render.arsenal.zircon':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':[{'*':True},{'corps':"q.property('arsenal:etage')<2"},{'accel':"q.property('arsenal:etage')!=1"}]},
 'controller.render.arsenal.noisetier':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':[{'*':True},{'etage1':"q.property('arsenal:etage')==0||q.property('arsenal:etage')==3"},{'etage2':"q.property('arsenal:etage')<3"},{'coiffe':"q.property('arsenal:etage')<2||q.property('arsenal:etage')==4"}]},
 'controller.render.arsenal.tourelle':mctrl([{f't{k}':f"q.property('arsenal:tubes')>={k}"} for k in range(1,9)]),
 'controller.render.arsenal.balistique':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':[{'*':True}]+[{f'n{v}':f"q.property('arsenal:missile')=={v}"} for v in range(1,11)]},
 'controller.render.arsenal.lrm_tour':mctrl([{f't{k}':f"q.property('arsenal:tubes')>={k}"} for k in range(1,13)]),
 'controller.render.arsenal.antenne':mctrl([]),
 'controller.render.arsenal.centre':mctrl([{'lampe_h':"q.property('arsenal:hs')<1"}]),
 'controller.render.arsenal.cable_pose':{'geometry':'Geometry.default','materials':[{'*':'Material.default'},{'p*':'Material.eclat'}],'textures':['Texture.default'],'part_visibility':[{'*':True},{'pc*':"q.property('arsenal:etat')<1"},{'pr*':"q.property('arsenal:etat')==1"}]},
 'controller.render.arsenal.gatling_tour':mctrl([]),
 'controller.render.arsenal.fpv':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':[{'*':True},{'bobine':"q.property('arsenal:fibre')>0"}]},
 'controller.render.arsenal.entite':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})

# ================= entités =================
PITCH={'loop':True,'bones':{'racine':{'rotation':['q.target_x_rotation',0.0,0.0]}}}
VOL={'loop':True,'bones':{'racine':{'rotation':['q.target_x_rotation+math.sin(q.life_time*47.0)*0.8+v.ch*18.0+v.gl*math.sin(q.life_time*1300.0)*2.5','v.gl*(q.life_time-v.tg)*34.0','math.sin(q.life_time*61.0)*2.2+v.gl*(13.0+math.sin(q.life_time*900.0)*4.0)+v.inc*v.pen+v.ch*(q.life_time-v.tc)*150.0'],'position':[0.0,'math.sin(q.life_time*83.0)*0.22',0.0],'scale':'v.gr'}}}
VPRE=lambda pen:["v.e=q.property('arsenal:etat');",f'v.pen={pen}.0;','v.so=math.clamp((v.so??0.0)+((v.e>0.5&&v.e<1.5)?1.0:-1.0)*q.delta_time*1.6,0.0,1.0);','v.ii=math.clamp((v.ii??0.0)+((v.e>1.5&&v.e<2.5)?1.0:-1.0)*q.delta_time*1.1,0.0,1.0);','v.inc=v.ii*v.ii*(3.0-2.0*v.ii);','v.ch=(v.e>2.5&&v.e<3.5)?1.0:0.0;','v.gr=math.clamp((v.gr??0.05)+((v.e>3.5&&v.e<4.5)?-1.0:1.0)*q.delta_time*0.75,0.02,1.0);','v.tc=v.ch>0.5?(v.tc??q.life_time):q.life_time;','v.gl=v.e>4.5?1.0:0.0;','v.tg=v.gl>0.5?(v.tg??q.life_time):q.life_time;']
CHOC=lambda t0,cond='1.0':f'(({cond})>0.5&&q.life_time>({t0})?math.exp(-(q.life_time-({t0}))*6.0)*math.sin((q.life_time-({t0}))*1650.0):0.0)'
RESS=lambda t0,a=5.,w=600:f'((q.life_time-{t0})<1.6?math.exp(-(q.life_time-{t0})*{a})*math.cos((q.life_time-{t0})*{w}.0):0.0)'
VB='math.sin(q.life_time*2700.0)*0.10+math.sin(q.life_time*1900.0)*0.07'
CHARGE=["v.cq=q.property('arsenal:charge');",'v.cg=math.clamp((v.cg??0.0)+(v.cq>0.5?1.25:-1.7)*q.delta_time,0.0,1.0);','v.rl=v.cg*v.cg*(3.0-2.0*v.cg);','v.cz=v.cz??v.cq;','v.tl=(v.cq<v.cz)?q.life_time:(v.tl??-9.0);','v.cz=v.cq;',"v.q=q.property('arsenal:tubes');",'v.q0=v.q0??v.q;','v.tr=(v.q>v.q0)?q.life_time:(v.tr??-9.0);','v.q0=v.q;','v.gl=math.clamp(1.0-(q.life_time-v.tr)*7.0,0.0,1.0);']
DEP=["v.nf=q.property('arsenal:neuf');","v.hs=q.property('arsenal:hs');",'v.t1=v.nf>0.5?math.clamp(q.life_time/1.7,0.0,1.0):1.0;','v.t2=v.nf>0.5?math.clamp((q.life_time-1.5)/1.5,0.0,1.0):1.0;','v.e1=v.t1*v.t1*(3.0-2.0*v.t1);','v.e2=v.t2*v.t2*(3.0-2.0*v.t2);',f'v.wb={CHOC(0.03,"v.nf")}*0.5+{CHOC(1.6,"v.nf")}*0.8+{CHOC(3.06,"v.nf")};',f'v.vb=(v.nf>0.5&&((q.life_time>0.15&&q.life_time<1.6)||(q.life_time>1.75&&q.life_time<3.0)))?{VB}:0.0;','v.pd=v.nf>0.5?math.clamp(q.life_time/0.9,0.0,1.0):1.0;','v.pd=(1.0-v.pd)*(1.0-v.pd);',"v.al=q.property('arsenal:alerte');"]
GR=2.2
PRE={'antenne':[*DEP,'v.an=math.mod((v.an??0.0)+q.delta_time*80.0*v.e2*(1.0-v.hs),360.0);'],
 'rampe':[*DEP,"v.m=q.property('arsenal:missile');",'v.m0=v.m0??v.m;','v.tm=(v.m>0.5&&v.m!=v.m0)?q.life_time:(v.tm??-9.0);','v.m0=v.m;','v.c=math.clamp((q.life_time-v.tm-0.1)/1.95,0.0,1.0);',f'v.vb=v.vb+((v.c>0.0&&v.c<1.0)?{VB}:0.0);','v.leve=1.0-math.min(v.e1,v.c*v.c*(3.0-2.0*v.c));',"v.ouv=math.clamp((v.ouv??0.0)+(q.property('arsenal:etat')>0.5?1.0:-0.35)*q.delta_time*1.5,0.0,1.0);","v.br=q.property('arsenal:etat')>1.5?1.0:0.0;",'v.ov=v.ouv*v.ouv*(3.0-2.0*v.ouv);',"v.ea=q.property('arsenal:etat');",'v.e0=v.e0??v.ea;','v.to=(v.ea>0.5&&v.e0<0.5)?q.life_time:(v.to??-9.0);','v.e0=v.ea;',f'v.wb=v.wb+{CHOC("v.tm+2.05")}*1.4+{CHOC("v.tm+2.5")}*0.6+{CHOC("v.tm+2.85")}*0.5+{CHOC("v.to+0.66")}*0.6;'],
 'tourelle':[*DEP,"v.cb=q.property('arsenal:cap');","v.sb=q.property('arsenal:site');",'v.y=v.y??v.cb;','v.y=v.y+(math.mod(v.cb-v.y+900.0,360.0)-180.0)*math.min(1.0,q.delta_time*11.0);','v.y=v.y>180.0?v.y-360.0:(v.y<-180.0?v.y+360.0:v.y);','v.x=v.x??v.sb;','v.x=v.x+(v.sb-v.x)*math.min(1.0,q.delta_time*11.0);',"v.s=q.property('arsenal:tir');",'v.s0=v.s0??v.s;','v.ts=(v.s!=v.s0)?q.life_time:(v.ts??-9.0);','v.s0=v.s;',f'v.k={RESS("v.ts",4.6,520)};',*CHARGE,f'v.wb=v.wb+{CHOC("v.tl")}*1.4+{CHOC("v.tr")}*0.35;',f'v.vb=v.vb+((v.cg>0.02&&v.cg<0.98)?{VB}:0.0);'],
 'c4_colle':["v.f=q.property('arsenal:face');"]}
PRE['debris']=["v.p=q.property('arsenal:sol');",'v.r1=v.r1??math.random(0.0,360.0);','v.r2=v.r2??math.random(-16.0,16.0);','v.r3=v.r3??math.random(280.0,620.0);','v.g=math.clamp((v.g??1.0)+(v.p>1.5?-1.0:1.0)*q.delta_time*0.8,0.0,1.0)*(0.7+1.0*q.property(\'arsenal:grand\'));']
AIM=[*DEP,"v.cb=q.property('arsenal:cap');","v.sb=q.property('arsenal:site');",'v.y=v.y??v.cb;','v.y=v.y+(math.mod(v.cb-v.y+900.0,360.0)-180.0)*math.min(1.0,q.delta_time*13.0);','v.y=v.y>180.0?v.y-360.0:(v.y<-180.0?v.y+360.0:v.y);','v.x=v.x??v.sb;','v.x=v.x+(v.sb-v.x)*math.min(1.0,q.delta_time*13.0);']
PRE['gatling_tour']=[*AIM,"v.f=q.property('arsenal:tir');",'v.vt=math.clamp((v.vt??0.0)+(v.f>0.5?3.0:-0.9)*q.delta_time,0.0,1.0);',*CHARGE,f'v.wb=v.wb+{CHOC("v.tl")}*1.3;',f'v.vb=v.vb+(v.cg>0.02?{VB}*0.7:0.0);','v.an=math.mod((v.an??0.0)+(v.vt*2100.0+(v.cq>0.5?v.rl*230.0*math.max(0.0,math.sin(q.life_time*1240.0)):0.0))*q.delta_time,360.0);']
PRE['lrm_tour']=[*AIM,"v.s=q.property('arsenal:tir');",'v.s0=v.s0??v.s;','v.ts=(v.s!=v.s0)?q.life_time:(v.ts??-9.0);','v.s0=v.s;',f'v.k={RESS("v.ts",7.5,640)};',*CHARGE,f'v.wb=v.wb+{CHOC("v.tl")}*1.5+{CHOC("v.tr")}*0.3;',f'v.vb=v.vb+((v.cg>0.02&&v.cg<0.98)?{VB}:0.0);']
PRE['centre']=[*DEP,'v.an=math.mod((v.an??0.0)+q.delta_time*62.0*v.e2*(1.0-v.hs),360.0);','v.ho=v.e2*(0.96+math.sin(q.life_time*900.0)*0.02+(math.sin(q.life_time*47.0)>0.985?-0.35:0.0));']
MACH={'centre':{'cap':(-180,180,0)},'gatling_tour':{'charge':(0,1,0),'tubes':(0,1,0),'cap':(-180,180,0),'site':(-20,90,20),'tir':(0,1,0)},'lrm_tour':{'charge':(0,1,0),'cap':(-180,180,0),'site':(0,90,12),'tubes':(0,12,0),'tir':(0,7,0)},'antenne':{},'rampe':{'cap':(-180,180,0),'missile':(0,13,0),'etat':(0,2,0)},**{c_:{'cap':(-180,180,0),'missile':(0,13,0),'etat':(0,2,0)} for c_ in('camion_zircon','camion_lourd','silo')},'trappe':{'ouvert':(0,1,0),'monte':(0,1,0),'grand':(0,1,0),'fond':(1,80,9)},'tourelle':{'charge':(0,1,0),'cap':(-180,180,0),'site':(0,90,25),'tubes':(0,8,0),'tir':(0,7,0)}}
PRE['camion_zircon']=PRE['camion_lourd']=[*DEP,"v.lv=math.clamp((v.lv??0.0)+(q.property('arsenal:etat')>0.5?0.62:-0.4)*q.delta_time,0.0,1.0);",'v.le=v.lv*v.lv*(3.0-2.0*v.lv);',f'v.vb=v.vb+((v.lv>0.01&&v.lv<0.99)?{VB}*0.8:0.0);']
PRE['silo']=[*DEP,"v.br=q.property('arsenal:etat')>1.5?1.0:0.0;"]
PRE['trappe']=["v.o=math.clamp((v.o??q.property('arsenal:ouvert'))+(q.property('arsenal:ouvert')>0.5?1.15:-1.15)*q.delta_time,0.0,1.0);",'v.b=math.min(1.0,v.o*5.0);','v.g=math.clamp((v.o-0.2)*1.25,0.0,1.0);','v.gl=v.g*v.g*(3.0-2.0*v.g);',"v.m=math.clamp((v.m??q.property('arsenal:monte'))+(q.property('arsenal:monte')>0.5?1.0:-1.0)*math.max(5.8/q.property('arsenal:fond'),0.588)*q.delta_time,0.0,1.0);"]
PRE['mat_brouilleur']=["v.h=math.clamp((v.h??0.0)+(q.property('arsenal:haut')>0.5?0.7:-0.7)*q.delta_time,0.0,1.0);",'v.h1=math.min(1.0,v.h*2.0);','v.h2=math.clamp(v.h*2.0-1.0,0.0,1.0);']
PRE['leurre']=["v.h=math.clamp((v.h??0.0)+(q.property('arsenal:haut')>0.5?0.8:-1.2)*q.delta_time,0.0,1.0);",'v.w=math.sin(q.life_time*400.0)*(1.0-v.h)*8.0;']
VOLH={'loop':True,'bones':{'racine':{'rotation':["(q.property('arsenal:droit')>0.5?-90.0:q.target_x_rotation)*(1.0-q.property('arsenal:chute'))+q.property('arsenal:chute')*q.life_time*240.0","q.property('arsenal:chute')*q.life_time*70.0",0.0]}}}
LAMPE={'rotation':[0.0,'q.life_time*1100.0',0.0],'scale':'1.15+math.abs(math.sin(q.life_time*450.0))*0.5'}
CAM_={'loop':True,'bones':{'racine':{'position':['v.vb*0.4','math.abs(v.wb)*0.4+v.vb',0.0],'rotation':['v.wb*0.6',"q.property('arsenal:cap')",'v.wb*-0.5'],'scale':['0.2+0.8*v.e1','0.2+0.8*v.e1','0.2+0.8*v.e1']},'lampe_r':LAMPE,'tube':{'rotation':['v.le*-90.0',0.0,0.0]}}}
ENT={'camion_zircon':('vol_camion_zircon','vol_camion_zircon',CAM_,GR),'camion_lourd':('vol_camion_lourd','vol_camion_lourd',CAM_,GR),
 'silo':('vol_silo','vol_silo',{'loop':True,'bones':{'lampe_r':LAMPE,'racine':{'rotation':[0.0,"q.property('arsenal:cap')",0.0],'position':['v.br*math.sin(q.life_time*2900.0)*0.2','v.br*math.sin(q.life_time*2300.0)*0.15',0.0]}}},GR),
 'trappe':('vol_trappe','vol_trappe',{'loop':True,'bones':{'racine':{'scale':["q.property('arsenal:grand')>0?1.6667:1.0",1.0,"q.property('arsenal:grand')>0?1.6667:1.0"]},'vantail_d':{'position':['v.gl*24.2','v.b*-4.2',0.0]},'vantail_g':{'position':['v.gl*-24.2','v.b*-4.2',0.0]},'verin':{'position':[0.0,"(v.m-1.0)*q.property('arsenal:fond')*16.0+16.0",0.0]},'plateau':{'position':[0.0,"(v.m-1.0)*q.property('arsenal:fond')*16.0+16.0",0.0]}}},1),
 'mat_brouilleur':('vol_mat','vol_mat',{'loop':True,'bones':{'racine':{'position':[0.0,'(v.h1-1.0)*52.0',0.0],'scale':'v.h>0.01?1.0:0.0'},'haut':{'position':[0.0,'(v.h2-1.0)*19.0',0.0],'rotation':[0.0,'v.h2*q.life_time*60.0',0.0]}}},GR),
 'leurre':('vol_rampe','vol_rampe_olive',{'loop':True,'bones':{'racine':{'scale':['0.5+0.5*v.h','v.h','0.5+0.5*v.h'],'rotation':['v.w',0.0,'v.w']},'mat':{'rotation':[0.0,0.0,0.0]}}},GR),'leurre_radar':('vol_antenne','vol_antenne_olive',{'loop':True,'bones':{'racine':{'scale':['0.5+0.5*v.h','v.h','0.5+0.5*v.h'],'rotation':['v.w',0.0,'v.w']},'tour':{'rotation':[0.0,'q.life_time*80.0',0.0]}}},GR),
 'dague':('vol_dague','vol_dague',VOLH,2.3),'zircon':('vol_zircon','vol_zircon',VOLH,2.3),'noisetier':('vol_noisetier','vol_noisetier',VOLH,2.3),'ogive':('vol_ogive','vol_ogive',VOLH,2.6),'porteur':('vol_porteur','vol_porteur',VOLH,2.8),
 'centre':('vol_centre','vol_centre',{'loop':True,'bones':{'lampe_r':LAMPE,'racine':{'position':['v.vb*0.6','math.abs(v.wb)*0.5+v.vb-(1.0-v.e1)*26.0',0.0],'rotation':['v.wb*0.8',"q.property('arsenal:cap')",'v.wb*-0.6']},'tour':{'rotation':[0.0,'v.an',0.0],'position':[0.0,'(v.e2-1.0)*7.0',0.0]},'lampe_h':{'rotation':[0.0,'q.life_time*34.0',0.0],'scale':'v.ho','position':[0.0,'math.sin(q.life_time*70.0)*0.25',0.0]}}},GR),
 'roquette_vol':('vol_roquette','vol_roquette',{**PITCH,'bones':{**PITCH['bones'],'corps':{'rotation':[0.0,0.0,'q.life_time*540.0']}}},1),'missile_vol':('vol_missile','vol_missile',PITCH,1),'obus_vol':('vol_40mm','vol_40mm',PITCH,1),
 'grenade_vol':('grenade_vol','grenade',{'loop':True,'bones':{'corps':{'rotation':["q.property('arsenal:vol')>0?q.life_time*620.0:90.0",0.0,"q.property('arsenal:vol')>0?q.life_time*210.0:0.0"]}}},.55),
  **{k:(k,t,{'loop':True,'bones':{'corps':{'rotation':["q.property('arsenal:vol')>0?q.life_time*700.0:90.0",0.0,"q.property('arsenal:vol')>0?q.life_time*230.0:0.0"]}}},.6) for k,t in (('lacrymo_vol','grenade_lacrymo'),('toxique_vol','grenade_toxique'),('fumigene_vol','grenade_fumigene'),('incendiaire_vol','grenade_incendiaire'))},
  'antenne':('vol_antenne','vol_antenne',{'loop':True,'bones':{'pied_d':{'position':['v.pd*6.5','v.pd*1.4',0.0]},'pied_g':{'position':['v.pd*-6.5','v.pd*1.4',0.0]},'lampe_r':LAMPE,'racine':{'position':['v.vb*0.6','math.abs(v.wb)*0.55+v.vb',0.0],'rotation':['v.wb*1.3',0.0,'v.wb*-0.9']},'tour':{'rotation':['v.hs*14.0','v.an',0.0],'position':[0.0,'(v.e1-1.0)*13.0',0.0]},'aile_d':{'rotation':[0.0,'(1.0-v.e2)*112.0',0.0]},'aile_g':{'rotation':[0.0,'(1.0-v.e2)*-112.0',0.0]},'cornet':{'rotation':['(1.0-v.e2)*-88.0',0.0,0.0]}}},GR),
  'rampe':('vol_rampe','vol_rampe',{'loop':True,'bones':{'lampe_r':LAMPE,'racine':{'rotation':['v.wb*1.3',"q.property('arsenal:cap')",'v.wb*-0.9'],'position':['v.br*math.sin(q.life_time*2900.0)*0.22+v.vb*0.6','v.br*math.sin(q.life_time*2300.0)*0.16+math.abs(v.wb)*0.55+v.vb',0.0]},'pied_d':{'position':['v.pd*6.5','v.pd*1.4',0.0]},'pied_g':{'position':['v.pd*-6.5','v.pd*1.4',0.0]},'porte_d':{'rotation':[0.0,'v.ov*104.0+v.wb*2.0',0.0]},'porte_g':{'rotation':[0.0,'v.ov*-104.0-v.wb*2.0',0.0]},'gyro':{'rotation':[0.0,'q.life_time*420.0',0.0]},'mat':{'rotation':['-v.leve*84.0-v.ov*31.0',0.0,0.0]},**{b_:{'rotation':['-v.leve*84.0',0.0,0.0]} for b_ in('fusee',*[f'n{v}' for v in range(1,12)])}}},GR),
  'tourelle':('vol_tourelle','vol_tourelle',{'loop':True,'bones':{'pied_d':{'position':['v.pd*6.5','v.pd*1.4',0.0]},'pied_g':{'position':['v.pd*-6.5','v.pd*1.4',0.0]},'lampe_r':LAMPE,'racine':{'position':['v.vb*0.6','math.abs(v.wb)*0.55+v.vb',0.0],'rotation':['v.wb*1.3',0.0,'v.wb*-0.9']},'tour':{'rotation':['v.k*-4.0','v.y+(1.0-v.e1)*200.0',0.0],'position':[0.0,'(v.e1-1.0)*9.0',0.0]},'veille':{'rotation':[0.0,'q.life_time*140.0*(1.0-v.hs)',0.0]},**{b_:{'rotation':['-v.x*v.e2*(1.0-v.rl)+v.hs*9.0',0.0,0.0],'position':[0.0,'v.rl*-1.2','v.k*3.4+v.rl*2.0'+(f'-(v.q=={b_[1:]}?v.gl:0.0)*8.0' if b_!='tubes' else '')]} for b_ in('tubes',*[f't{k}' for k in range(1,9)])}}},GR),
  'gatling_tour':('vol_ciws','vol_ciws',{'loop':True,'bones':{'pied_d':{'position':['v.pd*6.5','v.pd*1.4',0.0]},'pied_g':{'position':['v.pd*-6.5','v.pd*1.4',0.0]},'lampe_r':LAMPE,'racine':{'position':['v.vb*0.6','math.abs(v.wb)*0.55+v.vb',0.0],'rotation':['v.wb*1.3',0.0,'v.wb*-0.9']},'tour':{'rotation':[0.0,'v.y+(1.0-v.e1)*240.0',0.0],'position':[0.0,'(v.e1-1.0)*9.0',0.0]},'tubes':{'rotation':['-v.x*v.e2*(1.0-v.rl)-v.rl*38.0+(1.0-v.e2)*28.0+v.hs*20.0',0.0,0.0],'position':['v.vt*v.f*math.sin(q.life_time*4100.0)*0.09','v.vt*v.f*math.sin(q.life_time*3300.0)*0.09','v.f*(0.35+math.sin(q.life_time*5200.0)*0.25)']},'barillet':{'rotation':[0.0,0.0,'v.an']}}},1.9),
  'lrm_tour':('vol_lrm','vol_lrm',{'loop':True,'bones':{'pied_d':{'position':['v.pd*6.5','v.pd*1.4',0.0]},'pied_g':{'position':['v.pd*-6.5','v.pd*1.4',0.0]},'lampe_r':LAMPE,'racine':{'position':['v.vb*0.6','math.abs(v.wb)*0.55+v.vb',0.0],'rotation':['v.wb*1.3',0.0,'v.wb*-0.9']},'tour':{'rotation':['v.k*-2.6','v.y+(1.0-v.e1)*180.0',0.0],'position':[0.0,'(v.e1-1.0)*8.0',0.0]},**{b_:{'rotation':['-v.x*v.e2*(1.0-v.rl)',0.0,0.0],'position':[0.0,0.0,'v.k*1.8'+(f'-(v.q=={b_[1:]}?v.gl:0.0)*7.0' if b_!='tubes' else '')]} for b_ in('tubes',*[f't{k}' for k in range(1,13)])}}},GR),
  'mine_posee':('vol_mine','vol_mine',{'loop':True,'bones':{'racine':{'scale':'math.clamp(q.life_time*5.0,0.05,1.0)'}}},.85),
  'roquette_sol_vol':('vol_roquette_sol','vol_roquette_sol',{**PITCH,'bones':{**PITCH['bones'],'corps':{'rotation':[0.0,0.0,'q.life_time*420.0']}}},2.1),
  'fpv':('vol_fpv','vol_fpv',{**VOL,'bones':{**VOL['bones'],'racine':{'rotation':['q.target_x_rotation*0.5+18.0*math.min(1.0,q.modified_move_speed)+math.sin(q.life_time*170.0)*1.5+v.ch*18.0',0.0,'math.sin(q.life_time*130.0)*2.5+v.ch*(q.life_time-v.tc)*300.0'],'position':[0.0,'math.sin(q.life_time*160.0)*0.3',0.0],'scale':'v.gr'},**{f'h{k}':{'rotation':[0.0,f'q.life_time*{2300 if k%2 else -2300}.0',0.0]} for k in range(1,5)}}},.62),
  'debris':('vol_debris','vol_debris',{'loop':True,'bones':{'racine':{'rotation':['v.p<0.5?q.life_time*v.r3:v.r2','v.r1+(v.p<0.5?q.life_time*140.0:0.0)','v.p<0.5?q.life_time*v.r3*0.6:v.r2*0.7'],'scale':'v.g'}}},1),
  'c4_colle':('vol_c4','vol_c4',{'loop':True,'bones':{'racine':{'rotation':["v.f<0.5?q.life_time*640.0:(v.f<1.5?0.0:(v.f<2.5?180.0:90.0))","v.f<0.5?q.life_time*150.0:(v.f<2.5?0.0:(v.f<3.5?180.0:(v.f<4.5?0.0:(v.f<5.5?90.0:-90.0))))",0.0]},'led':{'scale':'math.sin(q.life_time*300.0)>0.4?1.0:0.0'}}},.62),
  'avion':('vol_avion','vol_avion',VOL,5),'bombardier':('vol_bombardier','vol_bombardier',{**VOL,'bones':{**VOL['bones'],**{f'h{k}':{'rotation':[0.0,0.0,f"q.life_time*{1500 if k%2 else -1500}.0"]} for k in range(1,9)},'porte_d':{'rotation':[0.0,0.0,'v.so*-105.0']},'porte_g':{'rotation':[0.0,0.0,'v.so*105.0']}}},8),'bombe_lourde':('vol_bombe_lourde','vol_bombe_lourde',PITCH,3.2),'bombe_vol':('vol_bombe','vol_bombe',PITCH,2),
 'drone':('vol_drone','vol_drone',{**VOL,'bones':{**VOL['bones'],'helice':{'rotation':[0.0,0.0,'q.life_time*1700.0']}}},2.6),'reco':('vol_reco','vol_reco',{**VOL,'bones':{**VOL['bones'],'helice':{'rotation':[0.0,0.0,'q.life_time*1300.0']}}},4),
 'balistique':('vol_balistique','vol_balistique',{'loop':True,'bones':{'racine':{'rotation':['(v.dr>0.5?-90.0:q.target_x_rotation)*(1.0-v.ch)+v.ch*(q.life_time-v.tc)*310.0','v.ch*(q.life_time-v.tc)*95.0',0.0]}}},2.3),
 'flash_vol':('flash_vol','grenade_flash',{'loop':True,'bones':{'corps':{'rotation':["q.property('arsenal:vol')>0?q.life_time*760.0:90.0",0.0,"q.property('arsenal:vol')>0?q.life_time*260.0:0.0"]}}},.55)}
# câble tendu : douze segments en chaînette, impulsions lumineuses qui courent vers la batterie
NS=12; CT=Image.new('RGBA',(16,16),(34,35,38,255)); d_=ImageDraw.Draw(CT); [d_.line([x_,0,x_,15],fill=(24,25,28,255)) for x_ in range(0,16,4)]; d_.rectangle([0,12,3,15],fill=(70,220,255,36)); d_.rectangle([4,12,7,15],fill=(255,70,50,36)); CT.save(path(f'{RP}/textures/entity/arsenal/cable_pose.png'))
uvc=lambda x,y,w,h:{f:{'uv':[x,y],'uv_size':[w,h]} for f in('north','south','east','west','up','down')}
geo('cable_pose',[{'name':'racine','pivot':[0,0,0]}]+[{'name':f's{i}','parent':'racine','pivot':[0,0,0],'cubes':[{'origin':[-.9,-.9,-16],'size':[1.8,1.8,16],'uv':uvc(0,0,16,11)}]} for i in range(NS)]+[{'name':f'p{c}{i}','parent':'racine','pivot':[0,0,0],'cubes':[{'origin':[-1.3,-1.3,-3],'size':[2.6,2.6,6],'uv':uvc(0 if c=='c' else 4,12,4,4)}]} for c in 'cr' for i in range(3)],16,(140,40))
K_=lambda u:4*u*(1-u); cb={}
for i in range(NS):
    a_,b_=i/NS,(i+1)/NS; dk=f'(v.dy*{1/NS:.5f}-v.sg*({K_(b_)-K_(a_):.5f}))'
    cb[f's{i}']={'position':[f'v.dx*{a_*16:.4f}',f'(v.dy*{a_:.5f}-v.sg*{K_(a_):.5f})*16.0',f'v.dz*{-a_*16:.4f}'],'rotation':[f'-math.atan2({dk},v.hs_)','v.yw',0.0],'scale':[1.0,1.0,f'math.sqrt(v.hs_*v.hs_+{dk}*{dk})+0.02']}
for c in 'cr':
    for i in range(3):
        sp='0.32' if c=='c' else '0.85'; u=f'math.mod(q.life_time*{sp}+{i/3:.4f},1.0)'
        cb[f'p{c}{i}']={'position':[f'v.dx*16.0*{u}',f'(v.dy*{u}-v.sg*4.0*{u}*(1.0-{u}))*16.0',f'v.dz*-16.0*{u}'],'rotation':[f'-math.atan2(v.dy-v.sg*4.0*(1.0-2.0*{u}),v.D)','v.yw',0.0]}
ENT['cable_pose']=('cable_pose','cable_pose',{'loop':True,'bones':cb},1)
PRE['cable_pose']=["v.dx=q.property('arsenal:dx');","v.dy=q.property('arsenal:dy');","v.dz=q.property('arsenal:dz');",'v.D=math.max(0.1,math.sqrt(v.dx*v.dx+v.dz*v.dz));','v.sg=math.min(2.6,v.D*0.06);','v.yw=math.atan2(-v.dx,v.dz);',f'v.hs_=v.D/{NS}.0;']
exec(open(ROOT+'/decor.py').read())
exec(open(ROOT+'/ecran.py').read())
exec(open(ROOT+'/objets.py').read())
exec(open(ROOT+'/objets24.py').read())
ea={}
for n,(gm,tx,an,sc) in ENT.items():
    ea[f'animation.arsenal.entite.{n}']=an
    js(f'{RP}/entity/{n}.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':'arsenal:'+n,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/arsenal/'+tx},'geometry':{'default':'geometry.arsenal.'+gm},'animations':{'vie':f'animation.arsenal.entite.{n}'},'scripts':{'animate':['vie'],'scale':str(sc),**({'pre_animation':PRE[n]} if n in PRE else {})},'render_controllers':['controller.render.arsenal.entite']}}})
    d={'identifier':'arsenal:'+n,'is_spawnable':False,'is_summonable':True}
    if n in('grenade_vol','flash_vol','lacrymo_vol','toxique_vol','fumigene_vol','incendiaire_vol'): d['properties']={'arsenal:vol':{'type':'int','range':[0,1],'default':1,'client_sync':True}}
    if n in MACHM:
        k_=MACHM[n]; q=json.load(open(f'{RP}/entity/{n}.entity.json')); D_=q['minecraft:client_entity']['description']; D_['materials']['eclat']='entity_emissive_alpha'; D_['geometry']={'default':'geometry.arsenal.'+k_,'deux':'geometry.arsenal.'+k_+'2'}; D_['textures']={'default':f'textures/entity/arsenal/{k_}_olive',**{f't{i_}{j_}':f'textures/entity/arsenal/{k_}{s_}_{l_}' for i_,s_ in enumerate(('','2')) for j_,l_ in enumerate(LIVREES)}}; js(f'{RP}/entity/{n}.entity.json',q)
    if n in MACH:
        d['properties']={'arsenal:'+k:{'type':'int','range':[a,b],'default':c,'client_sync':True} for k,(a,b,c) in {**MACH[n],'neuf':(0,1,0),'hs':(0,1,0),'design':(0,1,0),'livree':(0,3,0),'alerte':(0,2,0)}.items()}
        if True: q=json.load(open(f'{RP}/entity/{n}.entity.json')); q['minecraft:client_entity']['description']['render_controllers']=['controller.render.arsenal.'+n]; js(f'{RP}/entity/{n}.entity.json',q)
    if n=='debris':
        d['properties']={'arsenal:piece':{'type':'int','range':[1,8],'default':1,'client_sync':True},'arsenal:sol':{'type':'int','range':[0,2],'default':0,'client_sync':True},'arsenal:grand':{'type':'int','range':[0,3],'default':1,'client_sync':True}}; q=json.load(open(f'{RP}/entity/{n}.entity.json')); q['minecraft:client_entity']['description']['render_controllers']=['controller.render.arsenal.debris']; js(f'{RP}/entity/{n}.entity.json',q)
    if n in('dague','zircon','noisetier','ogive','porteur'):
        d['properties']={'arsenal:'+k_:{'type':'int','range':[0,b_],'default':0,'client_sync':True} for k_,b_ in(('droit',1),('chute',1),('etage',4))}
        if n in('zircon','noisetier'): q=json.load(open(f'{RP}/entity/{n}.entity.json')); q['minecraft:client_entity']['description']['render_controllers']=['controller.render.arsenal.'+n]; js(f'{RP}/entity/{n}.entity.json',q)
    if n in('mat_brouilleur','leurre','leurre_radar'): d['properties']={'arsenal:haut':{'type':'int','range':[0,1],'default':0,'client_sync':True}}
    if n in('leurre','leurre_radar'):
        q=json.load(open(f'{RP}/entity/{n}.entity.json')); D_=q['minecraft:client_entity']['description']; D_['scripts']['pre_animation']=PRE['leurre']; D_['render_controllers']=['controller.render.arsenal.leurre']; js(f'{RP}/entity/{n}.entity.json',q)
    if n=='ecran_radar':
        d['properties']={'arsenal:'+k_:{'type':'int','range':[a_,b_],'default':c_,'client_sync':True} for k_,(a_,b_,c_) in MACH_ECRAN.items()}; q=json.load(open(f'{RP}/entity/{n}.entity.json')); D_=q['minecraft:client_entity']['description']; D_['materials']['default']='entity_emissive_alpha'; D_['render_controllers']=['controller.render.arsenal.ecran_radar']; js(f'{RP}/entity/{n}.entity.json',q)
    if n=='cable_pose':
        d['properties']={**{'arsenal:d'+k:{'type':'float','range':[-80.0,80.0],'default':0.0,'client_sync':True} for k in 'xyz'},'arsenal:etat':{'type':'int','range':[0,2],'default':0,'client_sync':True}}; q=json.load(open(f'{RP}/entity/{n}.entity.json')); D_=q['minecraft:client_entity']['description']; D_['materials']['eclat']='entity_emissive_alpha'; D_['render_controllers']=['controller.render.arsenal.cable_pose']; js(f'{RP}/entity/{n}.entity.json',q)
    if n=='c4_colle': d['properties']={'arsenal:face':{'type':'int','range':[0,6],'default':0,'client_sync':True}}
    if n=='fpv':
        d['properties']={'arsenal:etat':{'type':'int','range':[0,5],'default':0,'client_sync':True},'arsenal:fibre':{'type':'int','range':[0,1],'default':0,'client_sync':True}}; q=json.load(open(f'{RP}/entity/{n}.entity.json')); q['minecraft:client_entity']['description']['render_controllers']=['controller.render.arsenal.fpv']; q['minecraft:client_entity']['description']['scripts']['pre_animation']=[x.replace('(v.gr??0.05)','(v.gr??0.4)') for x in VPRE(35)]; js(f'{RP}/entity/{n}.entity.json',q)
    if n in('avion','bombardier','drone','reco'):
        d['properties']={'arsenal:etat':{'type':'int','range':[0,5],'default':0,'client_sync':True}}; q=json.load(open(f'{RP}/entity/{n}.entity.json')); q['minecraft:client_entity']['description']['scripts']['pre_animation']=VPRE({'avion':58,'bombardier':26}.get(n,35)); js(f'{RP}/entity/{n}.entity.json',q)
    if n in('balistique','bombe_lourde'):
        d['properties']={'arsenal:missile':{'type':'int','range':[0,10],'default':1,'client_sync':True}}; q=json.load(open(f'{RP}/entity/{n}.entity.json')); q['minecraft:client_entity']['description']['render_controllers']=['controller.render.arsenal.balistique']; js(f'{RP}/entity/{n}.entity.json',q)
    if n=='balistique':
        d['properties']['arsenal:chute']={'type':'int','range':[0,1],'default':0,'client_sync':True}; d['properties']['arsenal:droit']={'type':'int','range':[0,1],'default':0,'client_sync':True}; q['minecraft:client_entity']['description']['scripts']['scale']='math.clamp(2.2+q.life_time*0.3,2.2,2.8)'; q['minecraft:client_entity']['description']['scripts']['pre_animation']=["v.dr=q.property('arsenal:droit');","v.ch=q.property('arsenal:chute');",'v.tc=v.ch>0.5?(v.tc??q.life_time):q.life_time;']; js(f'{RP}/entity/{n}.entity.json',q)
    js(f'{BP}/entities/{n}.json',{'format_version':'1.21.0','minecraft:entity':{'description':d,'components':{
      'minecraft:type_family':{'family':['inanimate','arsenal']},'minecraft:health':{'value':1000,'max':1000},'minecraft:knockback_resistance':{'value':1.0,'max':1.0},'minecraft:breathable':{'total_supply':15,'suffocate_time':0,'breathes_water':True,'breathes_air':True,'breathes_lava':True,'breathes_solids':True,'generates_bubbles':False},
      'minecraft:physics':{'has_gravity':False,'has_collision':False},'minecraft:collision_box':{'width':.1,'height':.1},'minecraft:fire_immune':{},
      'minecraft:custom_hit_test':{'hitboxes':[{'pivot':[0,100,0],'width':0,'height':0}]},'minecraft:damage_sensor':{'triggers':{'cause':'all','deals_damage':'no'}},
      'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:cannot_be_attacked':{},'minecraft:persistent':{},'minecraft:conditional_bandwidth_optimization':{'default_values':{'max_optimized_distance':200,'max_dropped_ticks':0,'use_motion_prediction_hints':True}}}}})
    if n in EXTRA: complete(n)
    if n in('grenade_vol','flash_vol','lacrymo_vol','toxique_vol','fumigene_vol','incendiaire_vol'):
        # le jeu lui-même les empêche de s'enfoncer, et l'écran ne devine plus leur trajectoire à travers le sol
        q=json.load(open(f'{BP}/entities/{n}.json')); C_=q['minecraft:entity']['components']; C_['minecraft:physics']={'has_gravity':False,'has_collision':True}; C_['minecraft:collision_box']={'width':.2,'height':.2}; C_.pop('minecraft:conditional_bandwidth_optimization'); js(f'{BP}/entities/{n}.json',q)
# présentoir de l'établi
SL=(('opt','o',3),('can','c',3),('acc','a',2),('cha','m',2),('rar','r',4)); pre=[]
for sl,k,_ in SL: pre+=[f"v.x{k}=q.property('arsenal:{sl}');",f'v.y{k}=v.y{k}??v.x{k};',f'v.z{k}=(v.x{k}!=v.y{k})?q.life_time:(v.z{k}??-9.0);',f'v.y{k}=v.x{k};',f'v.e{k}=math.pow(1.0-math.clamp((q.life_time-v.z{k})*1.15,0.0,1.0),3.0);']
pre+=['v.app=math.clamp(q.life_time*3.0,0.0,1.0);']
eb={'racine':{'rotation':['math.sin(q.life_time*70.0)*4.0','78.0+math.sin(q.life_time*38.0)*14.0',0.0],'position':[0.0,'math.sin(q.life_time*90.0)*0.5+1.0',0.0],'scale':'v.app*(1.0+v.er*0.35*(v.zr>0.0?1.0:0.0))'}}
for i in(1,2,3): eb[f'opt_{i}']={'position':[0.0,'v.eo*11.0',0.0]}; eb[f'can_{i}']={'position':[0.0,0.0,'-v.ec*14.0'],'rotation':[0.0,0.0,'v.ec*1080.0']}
eb['feu_1']=eb['feu_2']={'position':[0.0,'v.eo*11.0',0.0]}
for i in(1,2): eb[f'acc_{i}']={'position':[0.0,'-v.ea*10.0',0.0]}
eb['chargeur']={'position':[0.0,'-v.em*12.0',0.0],'rotation':['v.em*-24.0',0.0,0.0]}; ea['animation.arsenal.entite.expo']={'loop':True,'bones':eb}
js(f'{RP}/entity/expo.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':'arsenal:expo','materials':{'default':'entity_alphatest','eclat':'entity_emissive_alpha'},'textures':{n:'textures/entity/arsenal/'+n for n in GUNL},'geometry':{n:'geometry.arsenal.expo_'+n for n in GUNL},'animations':{'vie':'animation.arsenal.entite.expo'},'scripts':{'pre_animation':pre,'animate':['vie'],'scale':'0.62'},'render_controllers':['controller.render.arsenal.expo']}}})
q=json.load(open(f'{BP}/entities/missile_vol.json')); q['minecraft:entity']['description']={'identifier':'arsenal:expo','is_spawnable':False,'is_summonable':True,'properties':{'arsenal:arme':{'type':'int','range':[0,len(GUNL)-1],'default':0,'client_sync':True},**{f'arsenal:{sl}':{'type':'int','range':[0,m_],'default':0,'client_sync':True} for sl,_,m_ in SL}}}; js(f'{BP}/entities/expo.json',q)
js(f'{RP}/animations/arsenal_entites.json',{'format_version':'1.8.0','animations':ea})
mute={'volume':0.0,'pitch':1.0,'events':{k:'' for k in('ambient','hurt','death','step','fall.big','fall.small','splash','attack','land')}}
js(f'{RP}/sounds.json',{'entity_sounds':{'entities':{'arsenal:'+n:mute for n in [*ENT,'expo']}}})
exec(open(ROOT+'/build2.py').read())
