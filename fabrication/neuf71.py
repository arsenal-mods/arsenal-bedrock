#!/usr/bin/env python3
"""v71 : la patine sur les véhicules et les machines, la vedette et le bulldozer, et les machines refaites sur le moule de la pompe (elles restaient invisibles)."""
import os, sys
F0=os.path.dirname(os.path.abspath(__file__)); __file__=F0+'/neuf66.py'
exec(open(F0+'/neuf66.py',encoding='utf-8').read().split('# ---------- missiles\n')[0])
import vehicules67, machines68, engins71, patine71
def prop(t,a,b,d=0): return {'type':t,'range':[a,b],'default':d,'client_sync':True}
P=lambda n:f"q.property('arsenal:{n}')"; LIV=('olive','desert','arctique','nuit'); K=1.3; HORS=('flamme','disque','disque2')
def matiere_mer(t,mer): ecrit(RP+t+'.texture_set.json',{'format_version':'1.16.100','minecraft:texture_set':{'color':os.path.basename(t),'metalness_emissive_roughness':mer}})
def modele(m,bw,bh,livs=LIV,sans=False):
    m.ecrit(RP); m._par={}; [m._par.setdefault(r[0][:2],[]).append(r) for r in m.R]
    for i,l in enumerate(livs): patine71.peindre(m,RP,l,mer=not i); matiere_mer(f'textures/entity/arsenal/{m.n}_{l}',m.n+'_mer')
    if sans:
        t=RP+f'textures/entity/arsenal/{m.n}'; os.replace(t+'_olive.png',t+'.png'); os.remove(t+'_olive.texture_set.json'); matiere_mer(f'textures/entity/arsenal/{m.n}',m.n+'_mer')
    f=RP+f'models/entity/{m.n}.geo.json'; j=lit(f); j['minecraft:geometry'][0]['description'].update(visible_bounds_width=bw,visible_bounds_height=bh,visible_bounds_offset=[0,2,0]); ecrit(f,j)
# ---------- la jeep et l'hélicoptère
for n in('jeep','helico'):
    m=getattr(vehicules67,n)(); modele(m,16,10); t=f'textures/entity/arsenal/{m.n}_olive'; icone(n,m.n,RP+t+'.png',(1.,.5,1.25),HORS,0.); tenu(n,'camion_zircon',m.n,t,HORS)
# ---------- la vedette et le bulldozer : copies de la jeep, avec leur modèle, leurs sièges et ce qui bouge
S=lambda *l:[{'min_rider_count':i,'max_rider_count':len(l),'position':[round(x/16*K,3),round(y/16*K-.2,3),round(-z/16*K,3)],'third_person_camera_radius':r,'camera_relax_distance_smoothing':6.0,**({'lock_rider_rotation':90} if i==0 else {})} for i,(x,y,z,r) in enumerate(l)]
ENG={'vedette':{'fr':'Vedette rapide','en':'Fast Assault Boat','f':engins71.vedette,'box':(3.0,1.6),'hit':[{'width':3.4,'height':2.6,'pivot':[0,1.2,z]} for z in(-3.,0.,3.)],'sieges':S((5.2,15.,8.,13.),(-5.2,15.,8.,13.),(7.4,15.,24.,13.),(-7.4,15.,24.,13.)),'props':{},
   'pre':["v.ra=math.mod((v.ra??0.0)+(80.0*v.mo+v.s*60.0)*v.dt,360.0);",f"v.mo={P('regime')}>0.0?1.0:0.0;"],
   'bones':{'racine':{'position':['0.0',"math.sin(q.life_time*62.0)*0.5+math.sin(q.life_time*410.0)*math.min(math.abs(v.s),18.0)*0.03",'0.0'],'rotation':["math.sin(q.life_time*47.0)*0.8",'0.0',"math.sin(q.life_time*39.0)*1.1"]},
     'coque':{'rotation':["v.p",'0.0',"v.q"]},'mot_g':{'rotation':['0.0','v.b*-0.9','0.0']},'mot_d':{'rotation':['0.0','v.b*-0.9','0.0']},'helice_g':{'rotation':['0.0','0.0','v.ra*4.0']},'helice_d':{'rotation':['0.0','0.0','v.ra*-4.0']},'radar':{'rotation':['0.0','q.life_time*110.0*v.mo','0.0']},
     'volant':{'rotation':['0.0','0.0','v.b*-3.4']},'tourelle':{'rotation':['0.0','v.ty','0.0']},'canon':{'rotation':['v.tx','0.0','0.0'],'position':['0.0','0.0','v.rc*1.1']},'flamme':{'rotation':['0.0','0.0','v.fr'],'scale':"v.fu<0.05?1.0:0.0"}}},
 'bulldozer':{'fr':'Bulldozer blindé','en':'Armoured Bulldozer','f':engins71.bulldozer,'box':(2.7,3.4),'hit':[{'width':4.6,'height':4.4,'pivot':[0,2.2,0]}],'sieges':S((0.,20.8,8.,12.)),'props':{'arsenal:lame':prop('int',0,100,100)},
   'pre':["v.ra=math.mod((v.ra??0.0)+v.s*v.dt*140.0,3600.0);","v.pa=math.mod((v.pa??0.0)+v.s*v.dt*12.3,4.6);",f"v.mo={P('regime')}>0.0?1.0:0.0;",f"v.la=(v.la??1.0)+({P('lame')}/100.0-(v.la??1.0))*math.min(1.0,v.dt*3.0);"],
   'bones':{'caisse':{'rotation':["v.p*0.6",'0.0',"v.q*0.5+math.sin(q.life_time*930.0)*0.16*v.mo"],'position':['0.0',"math.sin(q.life_time*1150.0)*0.07*v.mo",'0.0']},'lame':{'rotation':['v.la*-9.0','0.0','0.0'],'position':['0.0','math.sin(q.life_time*700.0)*math.min(math.abs(v.s),4.0)*0.03','0.0']},
     'bas':{'position':['0.0','0.0','v.pa']},'haut':{'position':['0.0','0.0','v.pa*-1.0']},**{f'{a}_{c}':{'rotation':['v.ra','0.0','0.0']} for a in('roue0','roue1','gal-14','gal-4','gal6','gal15') for c in 'dg'}}}}
for n,V in ENG.items():
    m=V['f'](); modele(m,18,10); t=f'textures/entity/arsenal/{m.n}_olive'
    j=lit(BP+'entities/veh_jeep.json'); E=j['minecraft:entity']; E['description']['identifier']='arsenal:'+m.n; E['description']['properties'].update(V['props']); C=E['components']; R=C['minecraft:rideable']; R['seats']=V['sieges']; R['seat_count']=len(V['sieges']); C['minecraft:collision_box']={'width':V['box'][0],'height':V['box'][1]}; C['minecraft:custom_hit_test']={'hitboxes':V['hit']}
    if n=='vedette':   # sur l'eau, c'est le script qui la porte ; à terre elle retombe
        C['minecraft:physics']={'has_gravity':False}; C.pop('minecraft:variable_max_auto_step',None)
    ecrit(BP+f'entities/{m.n}.json',j)
    j=lit(RP+'entity/veh_jeep.entity.json'); d=j['minecraft:client_entity']['description']; d['identifier']='arsenal:'+m.n; d['textures']={'default':t,**{l:f'textures/entity/arsenal/{m.n}_{l}' for l in LIV}}; d['geometry']={'default':'geometry.arsenal.'+m.n}; d['animations']={'vie':'animation.arsenal.entite.'+n}
    s=d['scripts']; s['initialize'][0]+='v.pa=0.0;v.la=1.0;'; s['pre_animation']=[x for x in s['pre_animation'] if not x.startswith(('v.ra=','v.mo='))]+V['pre']; ecrit(RP+f'entity/{m.n}.entity.json',j)
    ecrit(RP+f'animations/arsenal_e_{n}.json',{'format_version':'1.8.0','animations':{'animation.arsenal.entite.'+n:{'loop':True,'bones':V['bones']}}})
    i=lit(BP+'items/jeep.json'); i['minecraft:item']['description']['identifier']='arsenal:'+n; i['minecraft:item']['components'].update({'minecraft:icon':'arsenal_'+n,'minecraft:display_name':{'value':'item.arsenal:'+n}}); ecrit(BP+f'items/{n}.json',i)
    for a,b in(('attachables/{}.json',0),('animations/arme_{}.json',0)): s=open(RP+a.format('camion_zircon'),encoding='utf-8').read(); open(RP+a.format(n),'w',encoding='utf-8').write(s.replace('camion_zircon',n))
    f=RP+'textures/item_texture.json'; j=lit(f); j['texture_data']['arsenal_'+n]={'textures':f'textures/items/arsenal/{n}'}; ecrit(f,j)
    icone(n,m.n,RP+t+'.png',(1.,.5,1.25),HORS,0.); tenu(n,'camion_zircon',m.n,t,HORS)
    for l,x in(('fr_FR',V['fr']),('en_US',V['en'])): langue(l,f'item.arsenal:{n}',x); langue(l,f'entity.arsenal:{m.n}.name',x)
# ---------- aperçus des peintures, au garage
for n in('jeep','helico','vedette','bulldozer'):
    for i,l in enumerate(LIV): icone(f'peau/{n}_{i}','veh_'+n,RP+f'textures/entity/arsenal/veh_{n}_{l}.png',(1.,.5,1.25),HORS,0.)
# ---------- les machines
for n,g in machines68.TOUTES.items():
    m=g(); modele(m,8,8,('olive',),True); t='textures/entity/arsenal/'+m.n
    j=lit(BP+'entities/pompe.json'); E=j['minecraft:entity']; E['description']['identifier']='arsenal:'+m.n; E['description']['properties']={'arsenal:etat':prop('int',0,2),'arsenal:regime':prop('int',0,6,1)}; C=E['components']; C['minecraft:collision_box']={'width':2.2,'height':2.4}; C['minecraft:custom_hit_test']={'hitboxes':[{'pivot':[0,1.4,0],'width':2.6,'height':2.8}]}; ecrit(BP+f'entities/{m.n}.json',j)
    f=RP+f'entity/{m.n}.entity.json'; j=lit(f); j['minecraft:client_entity']['description']['scripts']['should_update_bones_and_effects_offscreen']='1.0'; ecrit(f,j); icone(n,m.n,RP+t+'.png',(1.,.55,1.2),('voy_o','voy_r'),0.); tenu(n,'camion_zircon',m.n,t,('voy_o','voy_r'))
f=BP+'item_catalog/crafting_item_catalog.json'; s=open(f,encoding='utf-8').read(); s=s.replace('"items":["arsenal:jeep","arsenal:helico"]','"items":["arsenal:jeep","arsenal:helico","arsenal:vedette","arsenal:bulldozer","arsenal:chantier"]'); open(f,'w',encoding='utf-8').write(s)
# ---------- l'outil de chantier : un théodolite de poche
i=lit(BP+'items/registre_pays.json'); i['minecraft:item']['description']['identifier']='arsenal:chantier'; i['minecraft:item']['components'].update({'minecraft:icon':'arsenal_chantier','minecraft:max_stack_size':1,'minecraft:display_name':{'value':'item.arsenal:chantier'}}); ecrit(BP+'items/chantier.json',i)
from PIL import ImageDraw
Q=8; im=Image.new('RGBA',(64*Q,64*Q)); d=ImageDraw.Draw(im); e=lambda *p:[v*Q for v in p]
for x in(14,32,50): d.line(e(32,34,x,60),fill=(120,84,40),width=5*Q); d.line(e(31,34,x-1,60),fill=(196,146,72),width=2*Q)
d.rounded_rectangle(e(22,28,42,36),2*Q,fill=(44,48,50)); d.rounded_rectangle(e(18,12,46,30),4*Q,fill=(196,142,38)); d.rounded_rectangle(e(18,12,46,17),3*Q,fill=(226,178,76)); d.rectangle(e(18,24,46,30),fill=(150,104,26)); d.rounded_rectangle(e(8,16,20,26),2*Q,fill=(40,43,45)); d.ellipse(e(5,15,13,27),fill=(24,26,28)); d.ellipse(e(7,18,11,24),fill=(96,160,190)); d.rounded_rectangle(e(44,18,54,25),2*Q,fill=(40,43,45)); d.rounded_rectangle(e(27,17,38,25),Q,fill=(30,60,50)); d.line(e(29,21,36,21),fill=(120,240,170),width=Q); d.rectangle(e(28,8,36,12),fill=(44,48,50))
im.resize((64,64),Image.LANCZOS).save(RP+'textures/items/arsenal/chantier.png'); f=RP+'textures/item_texture.json'; j=lit(f); j['texture_data']['arsenal_chantier']={'textures':'textures/items/arsenal/chantier'}; ecrit(f,j)
langue('fr_FR','item.arsenal:chantier','Outil de chantier'); langue('en_US','item.arsenal:chantier','Site Planner')
langue('fr_FR','arsenal:itemGroup.name.vehicules','Arsenal : véhicules et chantier'); langue('en_US','arsenal:itemGroup.name.vehicules','Arsenal: vehicles and building'); print('v71 : engins, machines et textures')
