#!/usr/bin/env python3
"""v68 : les véhicules changent de nom (un objet et une entité ne doivent jamais porter le même) et de taille ; cinq machines à poser ; inventaire rangé."""
import os, sys
F0=os.path.dirname(os.path.abspath(__file__)); __file__=F0+'/neuf66.py'
exec(open(F0+'/neuf66.py',encoding='utf-8').read().split('# ---------- missiles\n')[0])
import machines68
def prop(t,a,b,d=0): return {'type':t,'range':[a,b],'default':d,'client_sync':True}
P=lambda n:f"q.property('arsenal:{n}')"
# ---------- véhicules
K=1.3   # le joueur est trapu : à l'échelle exacte, une vraie jeep paraît petite
SIEGES={'jeep':([(.475,1.12,.0),(-.475,1.12,.0),(.76,1.21,-1.5),(-.76,1.21,-1.5)],9.,(2.4,2.2),[(3.8,2.9,[0,1.45,0])]),'helico':([(.49,1.64,1.95),(-.49,1.64,1.95),(.51,1.56,-.5),(-.51,1.56,-.5)],16.,(3.0,3.7),[(5.4,4.2,[0,2.2,.2]),(3.,2.3,[0,3.1,-6.4])])}
for n,(S,ray,(w,h),hit) in SIEGES.items():
    for f,cle in((BP+f'entities/{n}.json','minecraft:entity'),(RP+f'entity/{n}.entity.json','minecraft:client_entity')):
        g=f.replace(f'/{n}.',f'/veh_{n}.'); j=lit(f if os.path.exists(f) else g); d=j[cle]['description']; d['identifier']='arsenal:veh_'+n
        if cle=='minecraft:entity':
            C=j[cle]['components']; C['minecraft:rideable']['seats']=[{'min_rider_count':i,'max_rider_count':4,'position':[round(x*K,3),y,round(z*K,3)],'third_person_camera_radius':ray,'camera_relax_distance_smoothing':6.0} for i,(x,y,z) in enumerate(S)]
            C['minecraft:collision_box']={'width':w,'height':h}; C['minecraft:custom_hit_test']={'hitboxes':[{'width':a,'height':b,'pivot':c} for a,b,c in hit]}
        else: d['scripts']['scale']=str(K)
        ecrit(g,j)
        if os.path.exists(f): os.remove(f)
    for l,t in(('fr_FR',{'jeep':'Jeep armée','helico':'Hélicoptère armé'}[n]),('en_US',{'jeep':'Armed Jeep','helico':'Armed Helicopter'}[n])): langue(l,f'entity.arsenal:veh_{n}.name',t)
import vehicules67
for n in SIEGES:   # vitres ouvertes : on voit à travers depuis l'intérieur
    m=getattr(vehicules67,n)(); m.ecrit(RP); m._par={}; [m._par.setdefault(r[0][:2],[]).append(r) for r in m.R]
    for l in('olive','desert','arctique','nuit'): camions40.peindre(m,RP,l)
    f=RP+f'models/entity/{m.n}.geo.json'; j=lit(f); j['minecraft:geometry'][0]['description'].update(visible_bounds_width=16,visible_bounds_height=10,visible_bounds_offset=[0,2,0]); ecrit(f,j)
    icone(n,m.n,RP+f'textures/entity/arsenal/{m.n}_olive.png',(1.,.5,1.25),('flamme','disque','disque2'),0.); tenu(n,'camion_zircon',m.n,f'textures/entity/arsenal/{m.n}_olive',('flamme','disque','disque2'))
# ---------- machines
NOMS={'foreuse':('Foreuse','Mining Drill'),'generatrice':('Génératrice','Generator'),'raffinerie':('Raffinerie','Refinery'),'presse':('Presse à munitions','Ammo Press'),'export':("Quai d'export",'Export Dock')}
S1="math.sin(v.a)"; COUP="math.clamp(math.sin(v.a*1.5)*2.2,-1.0,1.0)"
OS={'foreuse':{'rot':{'rotation':['0.0','v.a*4.0','0.0']},'mobile':{'position':['0.0',f'({S1}-1.0)*2.6*v.w','0.0']}},
 'generatrice':{'rot':{'rotation':['0.0','0.0','v.a*6.0']},'fixe':{'position':['0.0','math.sin(q.life_time*1300.0)*0.05*v.w','0.0']}},
 'raffinerie':{'rot':{'rotation':['0.0','0.0','math.sin(v.a*0.4)*80.0']},'mobile':{'position':['0.0',f'{S1}*2.0','0.0']}},
 'presse':{'mobile':{'position':['0.0',f'({COUP}-1.0)*3.4*v.w','0.0']},'rot':{'rotation':['v.a*1.5','0.0','0.0']},'tapis':{'position':['math.mod(v.a*0.0112,2.7)*-1.0','0.0','0.0']}},
 'export':{'rot':{'rotation':['0.0','math.sin(v.a*0.35)*38.0','0.0']},'mobile':{'position':['0.0','(math.cos(v.a*0.7)-1.0)*-3.0','0.0']}}}
for n,g in machines68.TOUTES.items():
    m=g(); m.ecrit(RP); m._par={}; [m._par.setdefault(r[0][:2],[]).append(r) for r in m.R]; camions40.peindre(m,RP,'olive'); t='textures/entity/arsenal/'+m.n; os.replace(RP+t+'_olive.png',RP+t+'.png'); matiere(t)
    f=RP+f'models/entity/{m.n}.geo.json'; j=lit(f); j['minecraft:geometry'][0]['description'].update(visible_bounds_width=6,visible_bounds_height=6,visible_bounds_offset=[0,2,0]); ecrit(f,j)
    ecrit(RP+f'entity/{m.n}.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':'arsenal:'+m.n,'materials':{'default':'entity_alphatest','eclat':'entity_emissive_alpha'},'textures':{'default':t},'geometry':{'default':'geometry.arsenal.'+m.n},'animations':{'vie':'animation.arsenal.entite.'+m.n},'scripts':{'scale':'1.25','initialize':['v.a=0.0;v.w=0.0;v.dt=0.0;'],'pre_animation':["v.dt=q.delta_time>0.0?math.min(q.delta_time,0.1):0.0;",f"v.w=v.w+(({P('etat')}==1.0?1.0:0.0)-v.w)*math.min(1.0,v.dt*1.2);",f"v.a=math.mod(v.a+v.w*v.dt*(60.0+{P('regime')}*30.0),7200.0);"],'animate':['vie']},'render_controllers':['controller.render.arsenal.machine_posee']}}})
    ecrit(RP+f'animations/arsenal_e_{m.n}.json',{'format_version':'1.8.0','animations':{'animation.arsenal.entite.'+m.n:{'loop':True,'bones':OS[n]}}})
    ecrit(BP+f'entities/{m.n}.json',{'format_version':'1.26.30','minecraft:entity':{'description':{'identifier':'arsenal:'+m.n,'is_spawnable':False,'is_summonable':True,'properties':{'arsenal:etat':prop('int',0,2),'arsenal:regime':prop('int',0,6,1)}},'components':{'minecraft:type_family':{'family':['inanimate','arsenal']},'minecraft:health':{'value':400,'max':400},'minecraft:knockback_resistance':{'value':1.0,'max':1.0},'minecraft:breathable':{'total_supply':15,'suffocate_time':0,'breathes_water':True,'breathes_air':True,'breathes_lava':True,'breathes_solids':True,'generates_bubbles':False},'minecraft:physics':{'has_gravity':False,'has_collision':False},'minecraft:collision_box':{'width':2.2,'height':2.4},'minecraft:custom_hit_test':{'hitboxes':[{'pivot':[0,1.4,0],'width':2.6,'height':2.8}]},'minecraft:is_collidable':{},'minecraft:fire_immune':{},'minecraft:persistent':{},'minecraft:damage_sensor':{'triggers':[{'cause':'suffocation','deals_damage':'no'},{'cause':'fall','deals_damage':'no'}]},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False}}}})
    it=lit(BP+'items/registre_pays.json'); it['minecraft:item']['description']['identifier']='arsenal:'+n; it['minecraft:item']['components'].update({'minecraft:icon':'arsenal_'+n,'minecraft:max_stack_size':16,'minecraft:display_name':{'value':'item.arsenal:'+n}}); ecrit(BP+f'items/{n}.json',it)
    s=open(RP+'attachables/camion_zircon.json',encoding='utf-8').read(); open(RP+f'attachables/{n}.json','w',encoding='utf-8').write(s.replace('camion_zircon',n)); s=open(RP+'animations/arme_camion_zircon.json',encoding='utf-8').read(); open(RP+f'animations/arme_{n}.json','w',encoding='utf-8').write(s.replace('camion_zircon',n))
    f=RP+'textures/item_texture.json'; j=lit(f); j['texture_data']['arsenal_'+n]={'textures':f'textures/items/arsenal/{n}'}; ecrit(f,j)
    icone(n,m.n,RP+t+'.png',(1.,.55,1.2),('voy_o','voy_r'),0.); tenu(n,'camion_zircon',m.n,t,('voy_o','voy_r'))
    for l,x in(('fr_FR',NOMS[n][0]),('en_US',NOMS[n][1])): langue(l,f'item.arsenal:{n}',x); langue(l,f'entity.arsenal:{m.n}.name',x)
ecrit(RP+'render_controllers/arsenal_machine_posee.json',{'format_version':'1.8.0','render_controllers':{'controller.render.arsenal.machine_posee':{'geometry':'Geometry.default','materials':[{'*':'Material.default'},{'voy_*':'Material.eclat'}],'textures':['Texture.default'],'part_visibility':[{'*':True},{'voy_v':f"{P('etat')}==1.0"},{'voy_o':f"{P('etat')}==0.0"},{'voy_r':f"{P('etat')}==2.0&&math.mod(q.life_time,1.0)<0.6"}]}}})
# ---------- l'inventaire : chaque famille dans l'ordre où l'on s'en sert
langue('fr_FR','arsenal:itemGroup.name.industrie','Arsenal : industrie'); langue('en_US','arsenal:itemGroup.name.industrie','Arsenal: industry')
ORDRE={'industrie':list(NOMS),
 'missiles':'m_explosif m_incendiaire m_fragment m_gaz m_bunker m_iem m_lourd m_scalp m_nsm m_kalibr m_tomahawk m_brahmos m_bourevestnik m_iskander m_multiple m_hypersonique m_dague m_zircon m_dark_eagle m_noisetier m_nucleaire m_m51 m_yars m_avangard m_sarmat'.split(),
 'batteries':'radar guidage lanceur silo camion_iskander camion_conteneur camion_zircon camion_lourd camion_yars dca intercepteur ciws lrm roquette_sol etabli'.split()}
f=BP+'item_catalog/crafting_item_catalog.json'; j=lit(f)
for c in j['minecraft:crafting_items_catalog']['categories']:
    G={g['group_identifier']['name'].split('.')[-1]:g for g in c['groups']}
    if 'missiles' not in G: continue
    if 'industrie' not in G: c['groups'].insert(1,{'group_identifier':{'icon':'arsenal:foreuse','name':'arsenal:itemGroup.name.industrie'},'items':[]}); G['industrie']=c['groups'][1]
    for k,l in ORDRE.items(): G[k]['items']=['arsenal:'+x for x in l]
    a=[x for x in G['air']['items'] if x!='arsenal:b_mop']; a.insert(a.index('arsenal:avion_furtif')+1,'arsenal:b_mop'); G['air']['items']=a
    if 'arsenal:boutefeu' not in G['equipement']['items']: G['equipement']['items'].append('arsenal:boutefeu')
    vus=[x for g in c['groups'] for x in g['items']]; tous={lit(q)['minecraft:item']['description']['identifier'] for q in glob.glob(BP+'items/*.json')}; print('hors groupe :',tous-set(vus),'inconnus :',set(vus)-tous-{x for x in vus if os.path.exists(BP+'blocks/'+x.split(':')[1]+'.json')},'doubles :',len(vus)-len(set(vus)))
ecrit(f,j); print('v68 : véhicules corrigés, machines ajoutées, inventaire rangé')
