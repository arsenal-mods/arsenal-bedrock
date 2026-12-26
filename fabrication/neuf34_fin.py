# ================================================================ v35 : dernière main, juste avant l'archive
import importlib, finition34; importlib.reload(finition34); finition34.finir(); exec(open(ROOT+'/neuf40_apres.py').read()); finition34.ecrans(); finition34.icones(); exec(open(ROOT+'/neuf43_apres.py').read()); exec(open(ROOT+'/neuf44_apres.py').read()); exec(open(ROOT+'/neuf45_apres.py').read()); exec(open(ROOT+'/neuf46_apres.py').read()); exec(open(ROOT+'/neuf47_apres.py').read()); exec(open(ROOT+'/neuf48_apres.py').read()); exec(open(ROOT+'/neuf49_apres.py').read()); exec(open(ROOT+'/neuf50_apres.py').read()); exec(open(ROOT+'/neuf51_apres.py').read()); exec(open(ROOT+'/neuf52_apres.py').read()); exec(open(ROOT+'/neuf53_apres.py').read())
for n,v in(('arsenal_feu',[0,220,255]),('arsenal_feu_hd',[0,230,255]),('arsenal',[0,170,255]),('arsenal_fumee',[0,0,255]),('arsenal_chargeurs',[150,0,110]),('arsenal_douilles',[235,0,80])): finition34.jeu('textures/particle/'+n,v)
ecrit(RP+'pbr/global.json',{'format_version':'1.21.40','minecraft:pbr_fallback_settings':{'blocks':{'global_metalness_emissive_roughness_subsurface':[0,0,255,0]},'actors':{'global_metalness_emissive_roughness_subsurface':[0,0,230,0]},'particles':{'global_metalness_emissive_roughness_subsurface':[0,60,255,0]},'items':{'global_metalness_emissive_roughness_subsurface':[0,0,200,0]}}})
j=lit(RP+'local_lighting/local_lighting.json'); L_4=j['minecraft:local_light_settings']; L_4.update({f'arsenal:{n}':{'light_color':c,'light_type':'static_light'} for n,c in(('dalle_lum','#DFF4FF'),('lisere','#CFEFFF'),('lisere_a','#FFB45A'),('lisere_r','#FF5A48'),('plafond_ambre','#FFB04A'),('generateur','#E6F4FF'),('bloc_chaud','#FF7A2A'))}); ecrit(RP+'local_lighting/local_lighting.json',j)
for d_ in(BP,RP):
    j=json.loads(open(d_+'manifest.json').read().replace('v33','v53')); j['header']['version']=[53,0,0]; j['metadata']={**j.get('metadata',{}),'product_type':'addon'}
    for m in j['modules']: m['version']=[53,0,0]
    for m in j.get('dependencies',[]):
        if 'uuid' in m: m['version']=[53,0,0]
    if d_==RP: j['capabilities']=['pbr']
    ecrit(d_+'manifest.json',j)
finition34.poids()
