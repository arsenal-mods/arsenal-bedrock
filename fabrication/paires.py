"""Quelle texture habille quelle géométrie : vérifié par la découpe elle-même (aucun morceau ne doit tomber dans le vide)."""
import json,glob,os,collections,numpy as np
from PIL import Image
RP='/opt/arsenal/fabrication/out/Arsenal_RP/'
def rects(g):
    for b in g['bones']:
        for c in b.get('cubes',[]):
            for f,u in (c['uv'].items() if isinstance(c['uv'],dict) else ()): yield b,c,f,u
def paires():
    liens=collections.defaultdict(set)
    for f in glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json'):
        j=json.load(open(f)); d=(j.get('minecraft:client_entity') or j.get('minecraft:attachable'))['description']
        for g in d['geometry'].values(): liens[g.replace('geometry.arsenal.','')]|={t for t in d['textures'].values() if t.startswith('textures/entity/arsenal')}
    out=collections.defaultdict(list); rate=[]; al={}
    for n,ts in sorted(liens.items()):
        p=RP+f'models/entity/{n}.geo.json'
        if not os.path.exists(p): continue
        g=json.load(open(p))['minecraft:geometry'][0]; tw,th=g['description']['texture_width'],g['description']['texture_height']; R={tuple(np.round([min(u['uv'][0],u['uv'][0]+u['uv_size'][0]),min(u['uv'][1],u['uv'][1]+u['uv_size'][1]),abs(u['uv_size'][0]),abs(u['uv_size'][1])],3)) for *_,u in rects(g)}
        ok=[]
        for t in ts:
            if t not in al: al[t]=np.array(Image.open(RP+t+'.png').convert('RGBA'))[...,3]
            a=al[t]; H,W=a.shape
            if abs(W/tw-H/th)>1e-6: continue
            k=W/tw; bad=0
            for x,y,w,h in R:
                x0,y0,x1,y1=int(round((x+min(.3,w*.2))*k)),int(round((y+min(.3,h*.2))*k)),int(np.ceil((x+w)*k-.3)),int(np.ceil((y+h)*k-.3)); q=a[y0:max(y0+1,y1),x0:max(x0+1,x1)]
                bad+=(q.size==0 or (q>0).mean()<.5)
            if bad<=.02*len(R): ok.append(t); out[t].append(n)
        if not ok: rate.append((n,len(R),sorted(ts)[:3]))
    return out,rate,al
if __name__=='__main__':
    o,r,al=paires(); print(len(o),'textures reliées'); print('sans texture sûre',r); tous={f'textures/entity/arsenal/{os.path.basename(f)[:-4]}' for f in glob.glob(RP+'textures/entity/arsenal/*.png')}; print('textures seules',sorted(x.split('/')[-1] for x in tous-set(o)))
    print([(k.split('/')[-1],v) for k,v in list(o.items())[:60:3]])
    b=0
    for f in glob.glob(RP+'textures/entity/arsenal/*.png'):
        a=np.array(Image.open(f).convert('RGBA'))[...,3]; y=np.where(a.any(1))[0]; x=np.where(a.any(0))[0]; b+=(y.max()+1)*(a.shape[1])*4/1e6
    print('après rognage en hauteur : ',b,'Mo')
