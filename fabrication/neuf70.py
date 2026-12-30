#!/usr/bin/env python3
"""v70 : les entités des véhicules prêtes pour la conduite par script (composants relevés dans Yasuflatland Ride, licence MIT). À lancer une seule fois après neuf69.py."""
import json,os
G=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/pack/Arsenal_BP/entities/veh_%s.json'; LIB={'minecraft:input_ground_controlled':{},'minecraft:can_power_jump':{},'minecraft:horse.jump_strength':{'value':0}}
for n in('jeep','helico'):
    j=json.load(open(G%n)); E=j['minecraft:entity']; C=E['components']; R=C['minecraft:rideable']; R['controlling_seat']=0; R['seats'][0]['lock_rider_rotation']=90
    nat={k:C.pop(k) for k in('minecraft:movement.basic','minecraft:underwater_movement','minecraft:jump.static','minecraft:is_tamed','minecraft:can_fly','minecraft:flying_speed','minecraft:movement.hover','minecraft:body_rotation_always_follows_head') if k in C}; ride={'minecraft:behavior.player_ride_tamed':{'priority':1}}
    if n=='jeep':
        E['component_groups']={'arsenal:libre':dict(LIB),'arsenal:simple':{**nat,**ride,'minecraft:input_ground_controlled':{}}}
        E['events']={'arsenal:libre':{'remove':{'component_groups':['arsenal:simple']},'add':{'component_groups':['arsenal:libre']}},'arsenal:simple':{'remove':{'component_groups':['arsenal:libre']},'add':{'component_groups':['arsenal:simple']}}}
    else:
        vol={**nat,**ride,**{k:x for k,x in E['component_groups']['arsenal:vol'].items()}}
        E['component_groups']={'arsenal:libre':dict(LIB),'arsenal:vol':vol}
        E['events']={'arsenal:libre':{'remove':{'component_groups':['arsenal:vol']},'add':{'component_groups':['arsenal:libre']}},'arsenal:simple':{'remove':{'component_groups':['arsenal:libre']}},'arsenal:decolle':{'remove':{'component_groups':['arsenal:libre']},'add':{'component_groups':['arsenal:vol']}},'arsenal:coupe':{'remove':{'component_groups':['arsenal:vol']}}}
    json.dump(j,open(G%n,'w'),ensure_ascii=False,separators=(',',':'))
