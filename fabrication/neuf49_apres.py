# ================================================================ v49 : campagne solo. Radar et mât que l'on peut détruire, dossier de campagne
import colorsys
def _clone(src,dst,boite,titre_):
    j=json.loads(open(BP+f'entities/{src}.json').read().replace(f'"arsenal:{src}"',f'"arsenal:{dst}"')); c=j['minecraft:entity']['components']
    for k in('minecraft:cannot_be_attacked','minecraft:persistent','minecraft:custom_hit_test','minecraft:damage_sensor','minecraft:conditional_bandwidth_optimization'): c.pop(k,None)
    c['minecraft:collision_box']={'width':boite[0],'height':boite[1]}; c['minecraft:custom_hit_test']={'hitboxes':[{'width':boite[0],'height':boite[1],'pivot':[0,boite[1]/2,0]}]}; ecrit(BP+f'entities/{dst}.json',j)
    j=json.loads(open(RP+f'entity/{src}.entity.json').read().replace(f'"arsenal:{src}"',f'"arsenal:{dst}"')); ecrit(RP+f'entity/{dst}.entity.json',j)
    return f'entity.arsenal:{dst}.name={titre_}'
_L=[_clone('mat_brouilleur','camp_mat',(1.6,7.0),'Brouilleur'),_clone('antenne','camp_radar',(3.0,4.6),'Station radio')]
# --- le dossier : le manuel, couverture en carton kraft, étiquette blanche barrée de rouge
def _kraft(a):
    f=a[...,:3].astype(np.float32); r,g,b=f[...,0],f[...,1],f[...,2]; L=(f@np.array([.3,.59,.11],np.float32)); mx=f.max(-1); mn=f.min(-1); sat=(mx-mn)/np.maximum(mx,1)
    olive=(g>=r*.92)&(g>b*1.12)&(sat>.12); orange=(r>g*1.35)&(sat>.45); jaune=(r>g*1.02)&(g>b*1.7)&(sat>.5)&~orange
    k=L/95.; out=f.copy(); out[olive]=(np.stack([178*k,142*k,96*k],-1))[olive]; out[orange]=(np.stack([L*1.55,L*1.5,L*1.38],-1))[orange]; out[jaune]=(np.stack([L*1.02,L*.22,L*.18],-1))[jaune]
    a=a.copy(); a[...,:3]=np.clip(out,0,255).astype(np.uint8); return a
for _d in(RP+'textures/entity/arsenal/',RP+'textures/items/arsenal/'): Image.fromarray(_kraft(np.asarray(Image.open(_d+'manuel.png').convert('RGBA'))),'RGBA').save(_d+'dossier_campagne.png')
_s=lit(RP+'textures/entity/arsenal/manuel.texture_set.json'); _s['minecraft:texture_set']['color']='dossier_campagne'; ecrit(RP+'textures/entity/arsenal/dossier_campagne.texture_set.json',_s)
_a=lit(RP+'attachables/manuel.json'); _q=_a['minecraft:attachable']['description']; _q['identifier']='arsenal:dossier_campagne'; _q['textures']['default']='textures/entity/arsenal/dossier_campagne'; ecrit(RP+'attachables/dossier_campagne.json',_a)
_i=json.loads(open(BP+'items/manuel.json').read().replace('arsenal:manuel','arsenal:dossier_campagne').replace('arsenal_manuel','arsenal_dossier_campagne')); ecrit(BP+'items/dossier_campagne.json',_i)
_t=lit(RP+'textures/item_texture.json'); _t['texture_data']['arsenal_dossier_campagne']={'textures':'textures/items/arsenal/dossier_campagne'}; ecrit(RP+'textures/item_texture.json',_t)
_c=lit(BP+'item_catalog/crafting_item_catalog.json')
for _k in _c['minecraft:crafting_items_catalog']['categories']:
    for _g in _k.get('groups',[]):
        if 'arsenal:manuel' in _g['items'] and 'arsenal:dossier_campagne' not in _g['items']: _g['items'].insert(_g['items'].index('arsenal:manuel')+1,'arsenal:dossier_campagne')
ecrit(BP+'item_catalog/crafting_item_catalog.json',_c)
_r=json.loads(open(BP+'recipes/manuel.json').read()); 
def _rem(o): 
    if isinstance(o,dict): return {k:_rem(v) for k,v in o.items()}
    if isinstance(o,list): return [_rem(v) for v in o]
    return o.replace('arsenal:manuel','arsenal:dossier_campagne') if isinstance(o,str) else o
_r=_rem(_r); _r['minecraft:recipe_shaped']['key']['B']={'item':'minecraft:paper'}; _r['minecraft:recipe_shaped']['pattern']=['BB','BP']; ecrit(BP+'recipes/dossier_campagne.json',_r); print('v49 recette',json.dumps(_r)[:420])
_L.append('item.arsenal:dossier_campagne=Dossier de campagne')
for _p in(BP,RP):
    for _l in('fr_FR','en_US'):
        _f=_p+f'texts/{_l}.lang'
        if not os.path.exists(_f): continue
        _x=open(_f,encoding='utf-8').read(); _x=_x.rstrip('\n')+'\n'+'\n'.join(q for q in _L if q.split('=')[0]+'=' not in _x)+'\n'; open(_f,'w',encoding='utf-8').write(_x)
# --- uniforme sombre pour l'équipe rouge : on distingue ses équipiers des ennemis au premier coup d'œil
def _sombre(a):
    f=a[...,:3].astype(np.float32); r,g,b=f[...,0],f[...,1],f[...,2]; L=f@np.array([.3,.59,.11],np.float32); mx=f.max(-1); mn=f.min(-1); sat=(mx-mn)/np.maximum(mx,1)
    vert=(g>=r*.9)&(g>b*1.08)&(sat>.1)&(mx<150); sable=(r>=g)&(g>b*1.15)&(sat>.2)&(mx<190)&(r<g*1.3); o=f.copy(); o[vert]=(np.stack([L*.52+9,L*.55+10,L*.63+13],-1))[vert]; o[sable]=(np.stack([L*.5+8,L*.47+8,L*.45+8],-1))[sable]
    a=a.copy(); a[...,:3]=np.clip(o,0,255).astype(np.uint8); return a
_z=RP+'textures/entity/arsenal/sentinelle_'; Image.fromarray(_sombre(np.asarray(Image.open(_z+'u.png').convert('RGBA'))),'RGBA').save(_z+'n.png'); _s=lit(_z+'u.texture_set.json'); _s['minecraft:texture_set']['color']='sentinelle_n'; ecrit(_z+'n.texture_set.json',_s)
_e=lit(RP+'entity/escorte.entity.json'); _e['minecraft:client_entity']['description']['textures']['ennemi']='textures/entity/arsenal/sentinelle_n'; ecrit(RP+'entity/escorte.entity.json',_e)
_w=lit(RP+'render_controllers/arsenal_escorte.json'); _v=_w['render_controllers']['controller.render.arsenal.escorte']; _v['arrays']={'textures':{'Array.tenue':['Texture.default','Texture.ennemi']}}; _v['textures']=["Array.tenue[q.property('arsenal:equipe')==2]"]; ecrit(RP+'render_controllers/arsenal_escorte.json',_w)
print('v49 : uniforme sombre')
