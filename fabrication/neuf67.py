#!/usr/bin/env python3
"""v67 : ajoute au pack la jeep, l'hélicoptère et les peintures d'armes."""
import os, re, sys
F0=os.path.dirname(os.path.abspath(__file__)); __file__=F0+'/neuf66.py'
exec(open(F0+'/neuf66.py',encoding='utf-8').read().split('# ---------- missiles\n')[0])
import vehicules67
LIVREES=('olive','desert','arctique','nuit')
def prop(t,a,b,d=0): return {'type':t,'range':[a,b],'default':d,'client_sync':True}
P=lambda n:f"q.property('arsenal:{n}')"
def lisse(v,cible,k): return f"v.{v}=(v.{v}??0.0)+({cible}-(v.{v}??0.0))*math.min(1.0,v.dt*{k});"
COMMUN=["v.dt=q.delta_time>0.0?math.min(q.delta_time,0.1):0.0;",lisse('s',P('vit')+'/10.0','4.0'),lisse('b',P('braq')+'*1.0','7.0'),lisse('ty',P('tou')+'*1.0','12.0'),lisse('tx',P('site')+'*1.0','12.0'),
 "v.acc=(v.acc??0.0)+((v.s-(v.s1??0.0))/math.max(v.dt,0.01)-(v.acc??0.0))*math.min(1.0,v.dt*5.0);","v.s1=v.s;",f"v.f0=v.f0??{P('tir')};",f"v.ft={P('tir')}!=v.f0?q.life_time:(v.ft??-9.0);",f"v.fr={P('tir')}!=v.f0?math.random(0.0,360.0):(v.fr??0.0);",f"v.f0={P('tir')};","v.fu=q.life_time-v.ft;","v.rc=v.fu<0.16?(1.0-v.fu/0.16):0.0;"]
VEH={'jeep':{'fr':'Jeep armée','en':'Armed Jeep','modele':vehicules67.jeep,'box':(2.05,1.85),'hit':[(3.0,2.2,[0,1.1,0])],'hp':1000,
   'pre':["v.ra=math.mod((v.ra??0.0)+v.s*v.dt*112.0,360.0);",f"v.mo={P('regime')}>0.0?1.0:0.0;"],
   'bones':{'racine':{'position':['0.0',"math.sin(q.life_time*1150.0)*0.05*v.mo+math.sin(q.life_time*610.0)*math.min(math.abs(v.s),12.0)*0.012",'0.0']},
     'caisse':{'rotation':["math.clamp(v.acc*-0.35,-3.5,3.5)",'0.0',"math.clamp(v.b*v.s*0.018,-4.5,4.5)+math.sin(q.life_time*930.0)*0.12*v.mo"]},
     'av_g':{'rotation':['0.0','v.b','0.0']},'av_d':{'rotation':['0.0','v.b','0.0']},**{f'roue_{r}':{'rotation':['v.ra','0.0','0.0']} for r in('av_g','av_d','ar_g','ar_d')},
     'volant':{'rotation':['0.0','0.0','v.b*-3.4']},'tourelle':{'rotation':['0.0','v.ty','0.0']},'canon':{'rotation':['v.tx','0.0','0.0'],'position':['0.0','0.0','v.rc*1.1']},
     'flamme':{'rotation':['0.0','0.0','v.fr'],'scale':"v.fu<0.05?1.0:0.0"}},
   'sieges':[([.475,.42,.0],8.),([-.475,.42,.0],8.),([.76,.5,-1.5],8.),([-.76,.5,-1.5],8.)]},
 'helico':{'fr':'Hélicoptère armé','en':'Armed Helicopter','modele':vehicules67.helico,'box':(2.6,3.0),'hit':[(4.2,3.2,[0,1.7,.2]),(2.4,1.8,[0,2.4,-5.])],'hp':1000,
   'pre':[lisse('w',P('regime')+'/100.0','0.9'),"v.ra=math.mod((v.ra??0.0)+v.w*v.dt*1180.0,360.0);","v.fl=v.w>0.6?1.0:0.0;"],
   'bones':{'racine':{'position':['0.0',"math.sin(q.life_time*74.0)*0.9*v.fl+math.sin(q.life_time*1400.0)*0.05*v.w",'0.0']},
     'corps':{'rotation':["math.clamp(v.s*0.62,-9.0,14.0)+math.sin(q.life_time*53.0)*0.7*v.fl",'0.0',"math.clamp(v.b*-0.55,-20.0,20.0)+math.sin(q.life_time*61.0)*0.8*v.fl"]},
     'rotor':{'rotation':['0.0','v.ra','0.0']},'queue':{'rotation':['v.ra*2.0','0.0','0.0']},'disque':{'rotation':['0.0','v.ra*0.31','0.0'],'scale':'v.w>0.5?1.0:0.0'},'disque2':{'rotation':['v.ra*0.47','0.0','0.0'],'scale':'v.w>0.5?1.0:0.0'},
     'tourelle':{'rotation':['0.0','v.ty','0.0']},'canon':{'rotation':['v.tx','0.0',"v.fu<0.5?math.mod(q.life_time*1300.0,360.0):0.0"]},'flamme':{'rotation':['0.0','0.0','v.fr'],'scale':"v.fu<0.05?1.0:0.0"}},
   'sieges':[([.49,.82,1.95],13.),([-.49,.82,1.95],13.),([.51,.78,-.5],13.),([-.51,.78,-.5],13.)]}}
RC=lambda n,seul:{'geometry':'Geometry.default','arrays':{'textures':{'Array.l':[f'Texture.{l}' for l in LIVREES]}},'textures':[f"Array.l[{P('peau')}]"],'materials':[{'*':'Material.default'},{'flamme':'Material.eclat'},{'disque*':'Material.disque'}],'part_visibility':[{'*':True}]}
for n,V in VEH.items():
    m=V['modele'](); camions40.livrer(m,RP) if False else None
    m.ecrit(RP); m._par={}; [m._par.setdefault(r[0][:2],[]).append(r) for r in m.R]
    for l in LIVREES: camions40.peindre(m,RP,l); matiere(f'textures/entity/arsenal/{m.n}_{l}')
    f=RP+f'models/entity/{m.n}.geo.json'; j=lit(f); j['minecraft:geometry'][0]['description'].update(visible_bounds_width=12,visible_bounds_height=8,visible_bounds_offset=[0,2,0]); ecrit(f,j)
    ecrit(RP+f'entity/{n}.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':'arsenal:'+n,'materials':{'default':'entity_alphatest','eclat':'entity_emissive_alpha','disque':'entity_alphablend'},'textures':{'default':f'textures/entity/arsenal/{m.n}_olive',**{l:f'textures/entity/arsenal/{m.n}_{l}' for l in LIVREES}},'geometry':{'default':'geometry.arsenal.'+m.n},'animations':{'vie':'animation.arsenal.entite.'+n},
        'scripts':{'initialize':['v.s=0.0;v.b=0.0;v.ty=0.0;v.tx=0.0;v.acc=0.0;v.s1=0.0;v.ft=-9.0;v.fr=0.0;v.ra=0.0;v.w=0.0;v.fu=9.0;v.rc=0.0;v.mo=0.0;v.fl=0.0;v.dt=0.0;'+f"v.f0={P('tir')};"],'pre_animation':COMMUN+V['pre'],'animate':['vie'],'should_update_bones_and_effects_offscreen':'1.0'},'render_controllers':['controller.render.arsenal.'+n]}}})
    ecrit(RP+f'render_controllers/arsenal_{n}.json',{'format_version':'1.8.0','render_controllers':{'controller.render.arsenal.'+n:RC(n,0)}})
    ecrit(RP+f'animations/arsenal_e_{n}.json',{'format_version':'1.8.0','animations':{'animation.arsenal.entite.'+n:{'loop':True,'bones':V['bones']}}})
    air=n=='helico'; w,h=V['box']
    C={'minecraft:type_family':{'family':['vehicule_arsenal','inanimate']},'minecraft:health':{'value':V['hp'],'max':V['hp']},'minecraft:knockback_resistance':{'value':1.0,'max':1.0},'minecraft:breathable':{'total_supply':15,'suffocate_time':0,'breathes_water':True,'breathes_air':True,'breathes_lava':True,'breathes_solids':True,'generates_bubbles':False},
       'minecraft:collision_box':{'width':w,'height':h},'minecraft:custom_hit_test':{'hitboxes':[{'width':a,'height':b,'pivot':c} for a,b,c in V['hit']]},'minecraft:physics':{'has_gravity':not air},'minecraft:fire_immune':{},'minecraft:persistent':{},'minecraft:is_tamed':{},'minecraft:jump.static':{},'minecraft:nameable':{'allow_name_tag_renaming':False},
       'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':True},'minecraft:damage_sensor':{'triggers':[{'cause':c,'deals_damage':'no'} for c in('fall','suffocation','drowning')]},'minecraft:movement':{'value':0.0},
       'minecraft:rideable':{'seat_count':4,'crouching_skip_interact':True,'family_types':['player'],'interact_text':'action.interact.arsenal_monter','dismount_mode':'default','seats':[{'min_rider_count':i,'max_rider_count':4,'position':p,'third_person_camera_radius':r,'camera_relax_distance_smoothing':6.0} for i,(p,r) in enumerate(V['sieges'])]},
       'minecraft:conditional_bandwidth_optimization':{'default_values':{'max_optimized_distance':200,'max_dropped_ticks':0,'use_motion_prediction_hints':True}}}
    G={}; EV={}
    if air:
        C.update({'minecraft:can_fly':{},'minecraft:flying_speed':{'value':0.0},'minecraft:movement.hover':{},'minecraft:body_rotation_always_follows_head':{}})
        G={'arsenal:vol':{'minecraft:input_air_controlled':{'strafe_speed_modifier':0.7,'backwards_movement_modifier':0.45},'minecraft:vertical_movement_action':{'vertical_velocity':0.42},'minecraft:behavior.player_ride_tamed':{'priority':1}}}
        EV={'arsenal:decolle':{'add':{'component_groups':['arsenal:vol']}},'arsenal:coupe':{'remove':{'component_groups':['arsenal:vol']}}}
    else: C.update({'minecraft:movement.basic':{},'minecraft:variable_max_auto_step':{'base_value':1.1,'controlled_value':1.1,'jump_prevented_value':1.1},'minecraft:input_ground_controlled':{},'minecraft:behavior.player_ride_tamed':{'priority':1},'minecraft:underwater_movement':{'value':0.02}})
    pr={'arsenal:peau':prop('int',0,3),'arsenal:vit':prop('int',-200,600),'arsenal:braq':prop('int',-32,32),'arsenal:tou':prop('int',-180,180),'arsenal:site':prop('int',-90,90),'arsenal:tir':prop('int',0,7),'arsenal:regime':prop('int',0,100)}
    ecrit(BP+f'entities/{n}.json',{'format_version':'1.21.90','minecraft:entity':{'description':{'identifier':'arsenal:'+n,'is_spawnable':False,'is_summonable':True,'properties':pr},'components':C,**({'component_groups':G,'events':EV} if G else {})}})
    # l'objet : celui du registre, sans le tenir comme un outil ; en main, le véhicule en petit
    it=lit(BP+'items/registre_pays.json'); it['minecraft:item']['description']['identifier']='arsenal:'+n; it['minecraft:item']['components'].update({'minecraft:icon':'arsenal_'+n,'minecraft:display_name':{'value':'item.arsenal:'+n}}); ecrit(BP+f'items/{n}.json',it)
    s=open(RP+'attachables/camion_zircon.json',encoding='utf-8').read(); open(RP+f'attachables/{n}.json','w',encoding='utf-8').write(s.replace('camion_zircon',n))
    t=open(RP+'animations/arme_camion_zircon.json',encoding='utf-8').read(); open(RP+f'animations/arme_{n}.json','w',encoding='utf-8').write(t.replace('camion_zircon',n))
    f=RP+'textures/item_texture.json'; j=lit(f); j['texture_data']['arsenal_'+n]={'textures':f'textures/items/arsenal/{n}'}; ecrit(f,j)
    icone(n,m.n,RP+f'textures/entity/arsenal/{m.n}_olive.png',(1.,.5,1.25),('flamme','disque','disque2'),0.); tenu(n,'camion_zircon',m.n,f'textures/entity/arsenal/{m.n}_olive',('flamme','disque','disque2'))
    langue('fr_FR',f'item.arsenal:{n}',V['fr']); langue('en_US',f'item.arsenal:{n}',V['en']); langue('fr_FR',f'entity.arsenal:{n}.name',V['fr']); langue('en_US',f'entity.arsenal:{n}.name',V['en'])
    print(n,m.W,m.H)
langue('fr_FR','action.interact.arsenal_monter','Monter'); langue('en_US','action.interact.arsenal_monter','Get in')
langue('fr_FR','arsenal:itemGroup.name.vehicules','Arsenal : véhicules'); langue('en_US','arsenal:itemGroup.name.vehicules','Arsenal: vehicles')
f=BP+'item_catalog/crafting_item_catalog.json'; j=lit(f)
for c in j['minecraft:crafting_items_catalog']['categories']:
    if any(g.get('group_identifier',{}).get('name')=='arsenal:itemGroup.name.armes' for g in c['groups']):
        c['groups']=[g for g in c['groups'] if g['group_identifier']['name']!='arsenal:itemGroup.name.vehicules']; c['groups'].insert(1,{'group_identifier':{'icon':'arsenal:helico','name':'arsenal:itemGroup.name.vehicules'},'items':['arsenal:jeep','arsenal:helico']})
ecrit(f,j)
# ---------- peintures d'armes : seuls le corps, le chargeur et la culasse changent ; ni les mains, ni les viseurs, ni les lueurs
ARMES=['pistolet','smg','fusil_assaut','mitrailleuse','minigun','pompe_auto','sniper','dmr','antimateriel','lance_roquettes','lance_missiles','lance_grenades','lance_flammes','antidrone','mortier']
PEAUX={'desert':((196,168,120),(150,118,78),(222,204,164)),'foret':((84,98,56),(48,58,36),(120,98,66)),'arctique':((226,232,234),(168,180,188),(120,134,142)),'or':None}
def peinture(a,p):
    g=lit(RP+f'models/entity/{a}.geo.json')['minecraft:geometry'][0]; im=Image.open(R67+f'textures/entity/arsenal/{a}.png').convert('RGBA'); A=np.asarray(im).astype(float).copy(); H,W=A.shape[:2]; kx,ky=W/g['description']['texture_width'],H/g['description']['texture_height']
    M=np.zeros((H,W),bool); X=np.zeros((H,W,3))
    def zone(b,v,place):
        for c in b.get('cubes',[]):
            o,s=np.array(c['origin'],float),np.array(c['size'],float)
            for face,u in (c['uv'].items() if isinstance(c['uv'],dict) else ()):
                x0,x1=sorted((u['uv'][0]*kx,(u['uv'][0]+u['uv_size'][0])*kx)); y0,y1=sorted((u['uv'][1]*ky,(u['uv'][1]+u['uv_size'][1])*ky)); x0,x1,y0,y1=int(round(x0)),int(round(x1)),int(round(y0)),int(round(y1))
                if x1<=x0 or y1<=y0: continue
                M[y0:y1,x0:x1]=v
                if place:
                    uu,vv=np.meshgrid((np.arange(x1-x0)+.5)/(x1-x0),(np.arange(y1-y0)+.5)/(y1-y0)); q=np.zeros((y1-y0,x1-x0,3))+o+s/2
                    ax={'north':(0,1),'south':(0,1),'east':(2,1),'west':(2,1),'up':(0,2),'down':(0,2)}[face]; q[...,ax[0]]=o[ax[0]]+uu*s[ax[0]]; q[...,ax[1]]=o[ax[1]]+(1-vv)*s[ax[1]]; X[y0:y1,x0:x1]=q
    for b in g['bones']:
        if re.match(r'(corps|chargeur|culasse|barillet)',b['name']): zone(b,True,True)
    for b in g['bones']:
        if re.match(r'(bras|flash|feu_|led|rar_|opt_|chaud)',b['name']): zone(b,False,False)
    c=A[...,:3]; lu=c.mean(-1); sat=c.max(-1)-c.min(-1); ok=M&(A[...,3]>250)&(sat<58)&(lu>16)&(lu<205); f=np.clip(lu/np.median(lu[ok]),.42,1.42) if ok.any() else lu
    if PEAUX[p]:
        c1,c2,c3=[np.array(t,float) for t in PEAUX[p]]; e=np.ptp(X[M].reshape(-1,3),axis=0).max()/9 if M.any() else 1.; n=camions40.bruit3(X,e*1.5,1)*.65+camions40.bruit3(X,e*.6,2)*.35; n2=camions40.bruit3(X+77,e*1.3,3)*.65+camions40.bruit3(X,e*.5,4)*.35
        t=np.where((n>.56)[...,None],c2,np.where((n2>.60)[...,None],c3,c1)); k=.86 if p!='arctique' else .92
    else: t=np.zeros_like(c)+np.array((186,136,46.)); k=1.; f=np.clip(f**1.2,.32,1.42)
    foncé=(lu<np.percentile(lu[ok],22))[...,None] if ok.any() else False   # joints, rails et creux gardent leur acier
    neuf=np.clip(t*f[...,None]*k,0,250); melange=np.where(foncé,c*.75+neuf*.25,neuf*.92+c*.08); A[...,:3]=np.where(ok[...,None],melange,c)
    Image.fromarray(A.astype(np.uint8),'RGBA').save(RP+f'textures/entity/arsenal/{a}_p_{p}.png',optimize=True); s=lit(RP+f'textures/entity/arsenal/{a}.texture_set.json'); s['minecraft:texture_set']['color']=f'{a}_p_{p}'; ecrit(RP+f'textures/entity/arsenal/{a}_p_{p}.texture_set.json',s)
R67='/tmp/pack_avant67/Arsenal_RP/'
for a in ARMES:
    for p in PEAUX: peinture(a,p)
    f=RP+f'attachables/{a}.json'; j=lit(f); d=j['minecraft:attachable']['description']; d['textures'].update({p:f'textures/entity/arsenal/{a}_p_{p}' for p in PEAUX}); d['render_controllers']=['controller.render.arsenal.arme_p' if r=='controller.render.arsenal.arme' else r for r in d['render_controllers']]; ecrit(f,j)
f=RP+'render_controllers/arsenal.json'; j=lit(f); c=copy.deepcopy(j['render_controllers']['controller.render.arsenal.arme']); c['arrays']={'textures':{'Array.p':['Texture.default']+[f'Texture.{p}' for p in PEAUX]}}; c['textures']=[f"Array.p[{P('peau')}]"]; j['render_controllers']['controller.render.arsenal.arme_p']=c; ecrit(f,j)
f=BP+'entities/player.json'; j=lit(f); j['minecraft:entity']['description']['properties']['arsenal:peau']=prop('int',0,4); ecrit(f,j)
print('v67 : véhicules et peintures ajoutés')
# ---------- aperçus à l'établi : chaque arme dans chaque peinture
os.makedirs(RP+'textures/items/arsenal/peau',exist_ok=True)
HORS=lambda b:bool(re.match(r'(bras|flash|feu|opt|can_|acc|cha_|rar|chargeur_2|led|chaud)',b))
for a in ARMES:
    noms=[b['name'] for b in lit(RP+f'models/entity/{a}.geo.json')['minecraft:geometry'][0]['bones'] if HORS(b['name'])]
    for i,p in enumerate(PEAUX,1): icone(f'peau/{a}_{i}',a,RP+f'textures/entity/arsenal/{a}_p_{p}.png',(1.,.2,-.12),noms,38.)
