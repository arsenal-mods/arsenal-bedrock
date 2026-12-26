"""Cherche les variables Molang utilisées mais jamais définies (modèle figé ou mauvaise couleur en jeu)."""
import json,glob,re,sys,os
R=(sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/pack/Arsenal_RP').rstrip('/')+'/'
L=lambda f:json.load(open(f,encoding='utf-8'))
RC={};AN={};AC={}
for f in glob.glob(R+'render_controllers/*.json'): RC.update(L(f)['render_controllers'])
for f in glob.glob(R+'animations/*.json'): AN.update(L(f).get('animations',{}))
for f in glob.glob(R+'animation_controllers/*.json'): AC.update(L(f).get('animation_controllers',{}))
n=0
for f in sorted(glob.glob(R+'entity/*.json')+glob.glob(R+'attachables/*.json')):
    j=L(f);d=(j.get('minecraft:client_entity') or j.get('minecraft:attachable'))['description'];t=json.dumps(d)
    for r in d.get('render_controllers',[]):
        for k in ([r] if isinstance(r,str) else r): t+=json.dumps(RC.get(k,''))
        if isinstance(r,dict): t+=json.dumps(r)
    todo=list(d.get('animations',{}).values())+[v for x in d.get('animation_controllers',[]) for v in x.values()]
    for a in todo: t+=json.dumps(AN.get(a,''))+json.dumps(AC.get(a,''))
    t=t.lower().replace('variable.','v.')
    ass=set(re.findall(r'\bv\.(\w+)\s*=(?!=)',t)); use=set(re.findall(r'\bv\.(\w+)',t))
    m={v for v in use-ass if not re.search(r'v\.'+v+r'\s*\?\?',t)}
    if m and 'player' not in f: n+=1; print(os.path.basename(f),sorted(m)[:12])
print('modèles avec variable jamais définie',n)

sys.exit(bool(n))
