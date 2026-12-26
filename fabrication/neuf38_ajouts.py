# ================================================================ v38 : sons du Zircon et du BrahMos
_p=RP+'sounds/sound_definitions.json'; _j=lit(_p); _d=_j['sound_definitions']
_m=json.loads(json.dumps(_d['arsenal.hs_zircon']))
for _n,_k in(('hs_zircon',3),('hs_zircon_loin',3),('hs_ras',1),('hs_ras_loin',1)):
    _r=json.loads(json.dumps(_m)); _r['sounds']=[{**_m['sounds'][0],'name':f'sounds/arsenal/{_n}_{_i}'} for _i in range(_k)]; _d['arsenal.'+_n]=_r
    for _i in range(_k): shutil.copy(ROOT+f'/sons/{_n}_{_i}.ogg',RP+f'sounds/arsenal/{_n}_{_i}.ogg')
ecrit(_p,_j); print('sons v38 en place')
