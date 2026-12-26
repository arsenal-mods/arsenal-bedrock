# ================================================================ v53 : la couleur du cœur suit de nouveau la base (elle restait bleue, d'où un violet dans les bases rouges)
def _coeur53():
    f=RP+'entity/reacteur.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']; P=d['scripts']['pre_animation']
    assert not any(x.startswith('v.co=') for x in P)
    P.append("v.co=v.ru>0.5?5.0:(v.fu>0.0?(math.sin(q.life_time*1100.0)>0.0?6.0:3.0):(v.et>2.5?4.0:(v.et>1.5?3.0:q.property('arsenal:theme'))));"); ecrit(f,j)
    print('v53 : couleur du cœur rétablie')
_coeur53()
