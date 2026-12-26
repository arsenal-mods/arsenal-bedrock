import json,glob,re,os
RP='out/Arsenal_RP/'; A={}
for f in glob.glob(RP+'animations/*.json'): A.update(json.load(open(f))['animations'])
RC={}
for f in glob.glob(RP+'render_controllers/*.json'): RC.update(json.load(open(f))['render_controllers'])
V=r'v\.\w+'
def analyse(d):
    s=d['scripts']; pre=s.get('pre_animation',[]); out=json.dumps([A[a] for a in d['animations'].values() if a in A])+json.dumps(s.get('scale',''))+json.dumps([RC[r] if isinstance(r,str) else r for r in d['render_controllers']])
    P=[re.match(r'(v\.\w+)=(.*);$',x) for x in pre]; ko=[x for x,m in zip(pre,P) if not m or '{' in x]; P=[m.groups() for x,m in zip(pre,P) if m and '{' not in x]; pers=set(); ecr=set()
    for v,e in P:
        pers|={u for u in re.findall(V,e) if u not in ecr}; ecr.add(v)
    sale=set(pers); ch=True
    while ch:
        ch=False
        for v,e in P:
            if v not in sale and set(re.findall(V,e))&sale: sale.add(v); ch=True
    return P,pers,sale,sorted(sale&set(re.findall(V,out))),out,ko
if __name__=='__main__':
    for f in sorted(glob.glob(RP+'entity/*.entity.json')):
        d=json.load(open(f))['minecraft:client_entity']['description']; n=d['identifier'].split(':')[1]; P,pers,sale,pub,out,ko=analyse(d); tx='target_x' in out+json.dumps(d['scripts']); b=f'out/Arsenal_BP/entities/{n}.json'
        bp=json.load(open(b))['minecraft:entity']['description'].get('properties',{}) if os.path.exists(b) else {}
        if pub or tx or pers or ko: print(f'{n:18} p{len(bp):2} pers{len(pers):2} pub{len(pub):2}', ' '.join(p[2:] for p in pub),'<PITCH>' if tx else '',f'KO{len(ko)}' if ko else '',d['scripts'].get('initialize','') or '')
