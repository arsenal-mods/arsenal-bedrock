import json,glob,re,sys,os
RP=sys.argv[1]; os.chdir(RP)
G={}
for f in glob.glob('models/**/*.json',recursive=True):
    for g in json.load(open(f)).get('minecraft:geometry',[]):
        faces=sum(6 if not isinstance(c['uv'],dict) else len(c['uv']) for b in g.get('bones',[]) for c in b.get('cubes',[]))
        G[g['description']['identifier']]=(sum(len(b.get('cubes',[])) for b in g.get('bones',[])),len(g.get('bones',[])),faces,f)
R={}
for f in glob.glob('render_controllers/*.json'): R.update(json.load(open(f))['render_controllers'])
A={}
for f in glob.glob('animations/*.json'): A.update(json.load(open(f)).get('animations',{}))
C={}
for f in glob.glob('animation_controllers/*.json'): C.update(json.load(open(f)).get('animation_controllers',{}))
def mol(a): return sum(1 for b in a.get('bones',{}).values() for v in b.values() for s in ([v] if isinstance(v,str) else v if isinstance(v,list) else [json.dumps(v)]) if isinstance(s,str) and not re.fullmatch(r'-?[\d.]+',s))
E={}
for f in glob.glob('entity/*.json'):
    d=json.load(open(f))['minecraft:client_entity']['description']; n=d['identifier'].replace('arsenal:',''); L=[]
    for r in d['render_controllers']:
        k=r if isinstance(r,str) else next(iter(r)); cond='' if isinstance(r,str) else r[k]
        c=R.get(k)
        if not c: L.append((k,cond,0,0,0)); continue
        g=c['geometry']; ids=[]
        m=re.match(r'(?i)geometry\.(\w+)',g)
        if m: ids=[d['geometry'].get(m[1])]
        else: ids=[d['geometry'].get(x.split('.',1)[1]) for a in c.get('arrays',{}).get('geometries',{}).values() for x in a]
        ids=[G[i] for i in ids if i in G]; b=max(ids,key=lambda x:x[0]) if ids else (0,0,0,'')
        L.append((k,cond,*b[:3]))
    an=d.get('scripts',{}).get('animate',[]); m=0
    for a in an:
        k=a if isinstance(a,str) else next(iter(a)); v=d['animations'].get(k)
        if v in A: m+=mol(A[v])
        elif v in C:
            m+=max([sum(mol(A.get(d['animations'].get(x if isinstance(x,str) else next(iter(x)),''),{})) for x in s.get('animations',[])) for s in C[v]['states'].values()] or [0])
    m+=sum(x.count(';') for x in d.get('scripts',{}).get('pre_animation',[]))
    E[n]=(L,m,d)
if __name__=='__main__':
    inv=[json.loads(l) for l in open(sys.argv[2]) if l.startswith('{"')]
    for I in inv[:3]:
        T=[]
        for n,(a,b) in I.items():
            if n not in E: continue
            L,m,_=E[n]; nor=[x for x in L if 'secours' not in str(x[1])]; T.append((b*sum(x[2] for x in nor),n,b,sum(x[2] for x in nor),sum(x[3] for x in nor),len(L),m))
        T.sort(reverse=True); print('TOTAL cubes',sum(t[0] for t in T),'os',sum(t[2]*t[4] for t in T),'formules',sum(t[2]*t[6] for t in T),'objets',sum(t[2] for t in T))
        for t in T[:22]: print('  %-18s x%-3d cubes %5d (=%6d) os %3d RC %2d formules %4d'%(t[1],t[2],t[3],t[0],t[4],t[5],t[6]))
