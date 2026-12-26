# ================================================================ v40 : les anciens missiles debout quittent la rampe et le silo (les nouveaux arrivent après la dernière main)
for _n in('vol_rampe','vol_rampe2','vol_silo','vol_silo2'):
    _p=RP+f'models/entity/{_n}.geo.json'; _j=lit(_p); _g=_j['minecraft:geometry'][0]
    for b in _g['bones']:
        if b['name']=='fusee' or re.fullmatch(r'n\d+',b['name']): b.pop('cubes',None)
    ecrit(_p,_j)
