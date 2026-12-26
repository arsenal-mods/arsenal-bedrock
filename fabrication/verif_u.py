import json,glob,re,sys
def charge(o):
    RP=o+'/Arsenal_RP/';R={};G={}
    for f in glob.glob(RP+'render_controllers/*.json'): R.update(json.load(open(f))['render_controllers'])
    for f in glob.glob(RP+'models/**/*.json',recursive=True):
        for g in json.load(open(f))['minecraft:geometry']: G[g['description']['identifier']]=g
    return RP,R,G
def ev(c,m):
    if isinstance(c,(bool,int,float)): return bool(c)
    e=re.sub(r"q\.property\('arsenal:missile'\)",str(m),c); e=re.sub(r"q\.property\('arsenal:[a-z_0-9]+'\)",'0',e); e=e.replace('q.life_time','1.0').replace('q.anim_time','1.0').replace('math.','M.').replace('&&',' and ').replace('||',' or ')
    e=re.sub(r'!(?!=)',' not ',e)
    class M: floor=staticmethod(lambda x:x//1); mod=staticmethod(lambda a,b:a%b); clamp=staticmethod(lambda a,b,c:max(b,min(c,a))); sin=staticmethod(lambda x:0)
    return bool(eval(e,{'M':M,'v':type('v',(),{})}))
def vue(o,n,m):
    RP,R,G=o; d=json.load(open(RP+f'entity/{n}.entity.json'))['minecraft:client_entity']['description']; S=[]
    for r in d['render_controllers']:
        k=r if isinstance(r,str) else next(iter(r))
        if '_s0' in k or '_s1' in k: continue
        c=R[k]; g=c['geometry']
        a=re.match(r'Array\.(\w+)\[(.*)\]$',g)
        if a:
            l=c['arrays']['geometries']['Array.'+a[1]]; 
            if 'missile' in a[2]: g=l[min(m,len(l)-1)]
            else: g=l[0]
        geo=G[d['geometry'][g.split('.')[1]]]
        for b in geo['bones']:
            v=True
            for x in c.get('part_visibility',[]):
                for p,q in x.items():
                    if re.fullmatch(re.escape(p).replace(r'\*','.*'),b['name']): v=ev(q,m)
            if v: S+= [(b['name'],json.dumps(q)) for q in b.get('cubes',[])]
    return sorted(S)
A=charge('/opt/arsenal/fabrication/out');B=charge(sys.argv[1]);bad=0
for n in('silo','rampe','balistique','bombe_lourde'):
    L=[]
    for m in range(0,21):
        a,b=vue(A,n,m),vue(B,n,m); L.append(len(b)); bad+=a!=b
    print(n,L)
print('différences',bad)
