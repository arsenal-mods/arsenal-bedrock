# ================================================================ v33
exec(open(ROOT+'/neuf33_tnt.py').read())
for f in(f'{BP}manifest.json',f'{RP}manifest.json'):
    j=json.loads(open(f).read().replace('v32','v33')); j['header']['version']=[33,0,0]
    for m in j['modules']: m['version']=[33,0,0]
    for m in j.get('dependencies',[]):
        if 'uuid' in m: m['version']=[33,0,0]
    ecrit(f,j)
