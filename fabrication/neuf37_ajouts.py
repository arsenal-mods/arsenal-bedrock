# ================================================================ v37 : l'angle des engins est envoyé à part. Plus jamais affichés couchés au départ
_V="avangard balistique brahmos dague dark_eagle iskander m51 missile_tw noisetier ogive porteur sarmat scalp zircon missile_vol roquette_vol roquette_sol_vol intercepteur_haut".split(); _vus=set()
_AN={k:f for f in glob.glob(RP+'animations/*.json') for k in lit(f)['animations']}
for _n in _V:
    _f=BP+f'entities/{_n}.json'; _j=lit(_f); _j['minecraft:entity']['description'].setdefault('properties',{})['arsenal:pitch']={'type':'int','range':[-90,90],'default':0 if _n in('missile_vol','roquette_vol') else -90,'client_sync':True}; ecrit(_f,_j)
    _f=RP+f'entity/{_n}.entity.json'; _j=lit(_f); _d=_j['minecraft:client_entity']['description']; _s=_d['scripts']
    _s['pre_animation']=_s.get('pre_animation',[])+["v.pi=v.pi??q.property('arsenal:pitch');","v.pi=v.pi+(q.property('arsenal:pitch')-v.pi)*math.min(1.0,q.delta_time*11.0);"]; ecrit(_f,_j)
    for _a in _d['animations'].values():
        if _a in _vus: continue
        _g=lit(_AN[_a]); _r=_g['animations'][_a]['bones'].get('racine',{}).get('rotation')
        if not _r or 'target_x_rotation' not in str(_r[0]): continue
        _r[0]=_r[0].replace("(q.property('arsenal:droit')>0.5?-90.0:q.target_x_rotation)",'v.pi').replace('(v.dr>0.5?-90.0:q.target_x_rotation)','v.pi').replace('q.target_x_rotation','v.pi'); _vus.add(_a); ecrit(_AN[_a],_g)
print('angles envoyés à part :',len(_V),'engins,',len(_vus),'animations')
for _f in glob.glob(RP+'entity/*.json'):
    _d=lit(_f)['minecraft:client_entity']['description']
    if any(a in _vus for a in _d.get('animations',{}).values()): assert any('v.pi=' in x for x in _d['scripts'].get('pre_animation',[])),_f
