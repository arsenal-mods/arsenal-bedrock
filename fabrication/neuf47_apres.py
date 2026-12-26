# ================================================================ v47 : allègement sans rien changer à l'image
import copy, hashlib
# ---- 1) un missile par modèle : la carte graphique ne reçoit plus que celui qui est montré, au lieu de tous avec les autres cachés
_M=r"q\.property\('arsenal:missile'\)"
def _vaut(c,m):
    """Condition de visibilité pour ce missile : True, False, ou None si elle dépend d'autre chose"""
    if c is True or c==1 or c in('1','1.0','true'): return True
    if c is False or c==0 or c in('0','0.0','false'): return False
    e=re.sub(_M,str(m),str(c)); e=re.sub(r"(math\.\w+|q\.\w+|query\.\w+|v\.\w+|variable\.\w+)(\('[^']*'\)|\([^()]*(\([^()]*\))?[^()]*\))?","X",e)
    P=[p.strip() for p in e.replace('(','').replace(')','').split('&&')]
    if '||' in e: return None
    r=True
    for p in P:
        k=re.fullmatch(r"(-?[\d.]+)\s*(==|<=|>=|<|>|!=)\s*(-?[\d.]+)",p)
        if not k: r=None if r else r; continue
        if not eval(p): return False
    return r
_GE={}
for _f in glob.glob(RP+'models/**/*.json',recursive=True):
    for g in lit(_f)['minecraft:geometry']: _GE[g['description']['identifier']]=g
_RF={}
for _f in glob.glob(RP+'render_controllers/*.json'):
    for k in lit(_f)['render_controllers']: _RF[k]=_f
_bil=[]
for _f in sorted(glob.glob(RP+'entity/*.entity.json')):
    _j=lit(_f); _d=_j['minecraft:client_entity']['description']; _n=_d['identifier'].split(':')[1]; ch=False
    if _n not in('silo','rampe','balistique','bombe_lourde'): continue
    for i,r in enumerate(_d['render_controllers']):
        nom=r if isinstance(r,str) else next(iter(r)); rj=lit(_RF[nom]); c=rj['render_controllers'][nom]; pv=c.get('part_visibility',[])
        if not c['geometry'].startswith('Geometry.') or not re.search(_M,json.dumps(pv).replace("\\'","'")): continue
        g=_GE[_d['geometry'][c['geometry'].split('.')[1]]]; B={b['name']:b for b in g['bones']}; vals=sorted({int(x) for x in re.findall(_M+r"\s*==\s*(\d+)",json.dumps(pv))}); hi=max(vals)
        noms=[]; GN=[]; vus={}
        for m in range(0,hi+1):
            garde=set()
            for b in B:
                v=True
                for x in pv:
                    for mo,co in x.items():
                        if re.fullmatch(re.escape(mo).replace(r'\*','.*'),b): v=_vaut(co,m)
                if v is not False and B[b].get('cubes'):
                    p=b
                    while p: garde.add(p); p=B[p].get('parent')
            os_=[b if b['name'] in garde else {k:v for k,v in b.items() if k!='cubes'} for b in g['bones']] # les os restent tous : les animations les retrouvent
            sig=json.dumps(sorted(garde)); n=sum(len(b.get('cubes',[])) for b in os_)
            if sig not in vus:
                k_=f"m{i}_{m}"; ident=f"geometry.arsenal.u.{_n}.{k_}"; GN.append({'description':{**g['description'],'identifier':ident},'bones':os_}); _d['geometry'][k_]=ident; vus[sig]=(k_,n)
            noms.append('Geometry.'+vus[sig][0])
        tot=sum(len(b.get('cubes',[])) for b in g['bones']); mx=max(x[1] for x in vus.values()); assert mx<tot,(_n,mx,tot)
        c=copy.deepcopy(c); c.setdefault('arrays',{})['geometries']={'Array.u':noms}; c['geometry']=f"Array.u[math.clamp(q.property('arsenal:missile'),0.0,{hi}.0)]"
        n2=f'controller.render.arsenal.u_{_n}_{i}'; ecrit(RP+f'render_controllers/arsenal_u_{_n}_{i}.json',{'format_version':'1.8.0','render_controllers':{n2:c}})
        open(RP+f'models/entity/u_{_n}_{i}.geo.json','w').write(json.dumps({'format_version':'1.16.0','minecraft:geometry':GN},separators=(',',':')))
        _d['render_controllers'][i]=n2 if isinstance(r,str) else {n2:r[nom]}; _bil.append((_n,tot,mx)); ch=True
    if ch: ecrit(_f,_j)
# ---- 2) le tremblement du filet : une seule fois par panneau au lieu de neuf
_f=RP+'animations/arsenal_e_filet_haut.json'; _t=open(_f).read(); _s="(math.sin(q.life_time*42.0+v.ph)*0.9+math.sin(q.life_time*71.0+v.ph*2.0)*0.5)"; assert _t.count(_s)==9; open(_f,'w').write(_t.replace(_s,'v.on'))
_f=RP+'entity/filet_haut.entity.json'; _j=lit(_f); _j['minecraft:client_entity']['description']['scripts']['pre_animation'].append('v.on='+_s[1:-1]+';'); ecrit(_f,_j)
# ---- 3) textures strictement identiques : une seule copie
_H={}
for _f in sorted(glob.glob(RP+'textures/blocks/**/*.png',recursive=True)+glob.glob(RP+'textures/entity/**/*.png',recursive=True)): 
    _i=Image.open(_f); _H.setdefault((os.path.dirname(_f),_i.size,_i.mode,hashlib.md5(_i.tobytes()).hexdigest(),os.path.exists(_f[:-4]+'.texture_set.json')),[]).append(_f)
_re={}; _mo=0
for k,L in _H.items():
    if len(L)<2 or k[4]: continue # les textures qui ont leurs propres matières gardent leur nom
    for f in L[1:]: _re[f[len(RP):-4]]=L[0][len(RP):-4]; _mo+=k[1][0]*k[1][1]*4/1e6
_bn={(os.path.dirname(a),os.path.basename(a)):os.path.basename(b) for a,b in _re.items()}
def _rem(v,dos):
    if isinstance(v,dict): return {k:_rem(x,dos) for k,x in v.items()}
    if isinstance(v,list): return [_rem(x,dos) for x in v]
    if isinstance(v,str): return _re.get(v) or (_bn.get((dos,v),v) if dos else v)
    return v
for _f in glob.glob(RP+'**/*.json',recursive=True):
    if '/models/' in _f or '/animations/' in _f or '/particles/' in _f: continue
    dos=os.path.dirname(_f[len(RP):]) if _f.endswith('.texture_set.json') else None; a=lit(_f); b=_rem(a,dos)
    if a!=b: ecrit(_f,b)
_reste=''.join(open(f).read() for f in glob.glob(RP+'**/*.json',recursive=True) if '/models/' not in f and '/animations/' not in f)+''.join(open(f).read() for f in glob.glob(BP+'**/*.js*',recursive=True))
_nb=0
for a in _re:
    if f'"{a}"' in _reste: print('gardée',a); continue
    os.remove(RP+a+'.png'); _nb+=1
print('v47 : missiles séparés',_bil,'| textures en double retirées',_nb,'soit',round(_mo,1),'Mo')
