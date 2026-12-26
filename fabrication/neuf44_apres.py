# ================================================================ v44 : icônes photographiées sur les modèles
def _tx44(e): return RP+list(lit(RP+f'entity/{e}.entity.json')['minecraft:client_entity']['description']['textures'].values())[0]+'.png'
for _n in pieces44.F: _icone('art_'+_n,'char_'+_n,_tx44('piece_art_'+_n),(1.,.62,1.25),('lampe_a',),0.)
_icone('obus_artillerie','char_obus_art',_tx44('obus_art'),(1.6,.7,-.2),(),38.)
print('v44 : icônes')
