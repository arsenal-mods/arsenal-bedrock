#!/usr/bin/env python3
"""v69 : nouvelle conduite. Le script pousse les véhicules lui-même ; la conduite du jeu reste en secours, dans un groupe à part. Et les commandes de vol, l'objet invisible qui lit la gâchette gauche."""
import os, sys
F0=os.path.dirname(os.path.abspath(__file__)); __file__=F0+'/neuf66.py'
exec(open(F0+'/neuf66.py',encoding='utf-8').read().split('# ---------- missiles\n')[0])
def prop(t,a,b,d=0): return {'type':t,'range':[a,b],'default':d,'client_sync':True}
P=lambda n:f"q.property('arsenal:{n}')"
for n in('jeep','helico'):
    f=BP+f'entities/veh_{n}.json'; j=lit(f); E=j['minecraft:entity']; C=E['components']; E['description']['properties'].update({'arsenal:tang':prop('int',-400,400),'arsenal:rouli':prop('int',-450,450)})
    if n=='jeep':
        G={k:C.pop(k) for k in('minecraft:input_ground_controlled','minecraft:behavior.player_ride_tamed') if k in C}
        if G: E['component_groups']={'arsenal:simple':G}; E['events']={'arsenal:simple':{'add':{'component_groups':['arsenal:simple']}},'arsenal:libre':{'remove':{'component_groups':['arsenal:simple']}}}
    ecrit(f,j)
    f=RP+f'entity/veh_{n}.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']['scripts']; L=[x for x in d['pre_animation'] if not x.startswith(('v.p=','v.q='))]; d['pre_animation']=L+[f"v.{a}=(v.{a}??0.0)+({P(b)}/10.0-(v.{a}??0.0))*math.min(1.0,v.dt*9.0);" for a,b in(('p','tang'),('q','rouli'))]
    if 'v.p=0.0' not in d['initialize'][0]: d['initialize'][0]+='v.p=0.0;v.q=0.0;'
    ecrit(f,j)
    f=RP+f'animations/arsenal_e_{n}.json'; j=lit(f); O=list(j['animations'].values())[0]['bones']
    if n=='jeep': O['caisse']['rotation']=["v.p+math.clamp(v.acc*-0.45,-5.0,5.0)",'0.0',"v.q+math.sin(q.life_time*930.0)*0.12*v.mo"]; O['caisse']['position']=['0.0',"math.sin(q.life_time*520.0)*math.min(math.abs(v.s),14.0)*0.02",'0.0']
    else: O['corps']['rotation']=["v.p+math.sin(q.life_time*53.0)*0.6*v.fl",'0.0',"v.q*-1.0+math.sin(q.life_time*61.0)*0.7*v.fl"]
    ecrit(f,j)
# ---------- les commandes : un objet que l'on ne voit pas, tenu le temps de piloter
ecrit(BP+'items/commandes.json',{'format_version':'1.21.100','minecraft:item':{'description':{'identifier':'arsenal:commandes','menu_category':{'category':'none'}},'components':{'minecraft:icon':'arsenal_commandes','minecraft:max_stack_size':1,'minecraft:display_name':{'value':'item.arsenal:commandes'},'minecraft:use_modifiers':{'use_duration':3600,'movement_modifier':1.0},'minecraft:can_destroy_in_creative':False}}})
from PIL import ImageDraw
K=8; im=Image.new('RGBA',(64*K,64*K)); d=ImageDraw.Draw(im); d.rounded_rectangle((14*K,46*K,50*K,58*K),3*K,fill=(52,56,58)); d.rounded_rectangle((16*K,44*K,48*K,48*K),2*K,fill=(92,98,98)); d.line((32*K,46*K,30*K,24*K),fill=(120,126,126),width=5*K); d.rounded_rectangle((23*K,8*K,38*K,30*K),5*K,fill=(34,36,38)); d.ellipse((26*K,11*K,32*K,17*K),fill=(196,58,44)); d.rectangle((35*K,18*K,40*K,24*K),fill=(70,74,76)); im.resize((64,64),Image.LANCZOS).save(RP+'textures/items/arsenal/commandes.png')
f=RP+'textures/item_texture.json'; j=lit(f); j['texture_data']['arsenal_commandes']={'textures':'textures/items/arsenal/commandes'}; ecrit(f,j)
ecrit(RP+'models/entity/tenu_commandes.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.tenu_commandes','texture_width':16,'texture_height':16},'bones':[{'name':'racine','pivot':[0,0,0]}]}]})
ecrit(RP+'attachables/commandes.json',{'format_version':'1.10.0','minecraft:attachable':{'description':{'identifier':'arsenal:commandes','materials':{'default':'entity_alphatest','enchanted':'entity_alphatest_glint'},'textures':{'default':'textures/items/arsenal/commandes','enchanted':'textures/misc/enchanted_item_glint'},'geometry':{'default':'geometry.arsenal.tenu_commandes'},'render_controllers':['controller.render.item_default']}}})
langue('fr_FR','item.arsenal:commandes','Commandes'); langue('en_US','item.arsenal:commandes','Controls'); print('v69 : conduite et commandes')
