# ================================================================ v45 : plus aucune mémoire côté affichage
# PREUVE (photos du vrai jeu, v34 et v38, comparées à la sauvegarde) : toute variable Molang gardée d'une image à l'autre finit à 0 et y reste ;
# q.target_x_rotation vaut toujours 0 ; ce qui se lit directement (q.property, q.life_time) marche.
# Ici, chaque variable « à mémoire » quitte le client : ses formules sont traduites en JavaScript (scripts/poses.js), le serveur les calcule
# vingt fois par seconde (vivant.js) et envoie le résultat dans une propriété arsenal:p_*, lue telle quelle dans l'animation.
import anal45; importlib.reload(anal45)
_NB={}
for _f in glob.glob(RP+'entity/*.entity.json'):
    for a in lit(_f)['minecraft:client_entity']['description']['animations'].values(): _NB[a]=_NB.get(a,0)+1
_JS={}; _SAUF=('player','cable_pose'); _AN=lambda :{k:f for f in glob.glob(RP+'animations/*.json') for k in lit(f)['animations']}
_af=_AN(); _AJ={f:lit(f) for f in set(_af.values())}; _RF={k:f for f in glob.glob(RP+'render_controllers/*.json') for k in lit(f)['render_controllers']}
def _sub(o,fn):
    if isinstance(o,dict): return {k:_sub(v,fn) for k,v in o.items()}
    if isinstance(o,list): return [_sub(v,fn) for v in o]
    return fn(o) if isinstance(o,str) else o
_neg=lambda s:re.sub(r'(\?\?|[?<>=&|:]=?)\s*-(\d+(?:\.\d+)?)',r'\1(0.0-\2)',s) if isinstance(s,str) else s
def _js(e): # molang -> JavaScript
    e=re.sub(r"q(?:uery)?\.property\('arsenal:(\w+)'\)",r'P.\1',e); e=e.replace('q.life_time','t').replace('query.life_time','t').replace('q.delta_time','D')
    e=re.sub(r'math\.(\w+)',lambda m:'M.'+m[1],e); e=re.sub(r'\bv\.(\w+)',r'V.\1',e); assert not re.search(r'\b(q|query|temp|variable)\.',e),e; return re.sub(r'(?<![\w.])(\d+)\.0(?!\d)',r'\1',e)
_PITCH=re.compile(r"\(q\.target_x_rotation==0\.0&&q\.life_time<1\.0\)\?-?[\d.]+:q\.target_x_rotation|q\.target_x_rotation"); _fait={}
for _f in sorted(glob.glob(RP+'entity/*.entity.json')):
    _j=lit(_f); _d=_j['minecraft:client_entity']['description']; _n=_d['identifier'].split(':')[1]
    if _n=='player' or not os.path.exists(BP+f'entities/{_n}.json'): continue
    _s=_d['scripts']; _anims=[a for a in _d['animations'].values() if a in _af]; _bp=lit(BP+f'entities/{_n}.json'); _pr=_bp['minecraft:entity']['description'].setdefault('properties',{})
    if _n in('ecran_radar','radar_mural'): # curseurs : la valeur envoyée, sans lissage
        _s['pre_animation']=[re.sub(r'^v\.(cx|cy|lx|ly)=.*;$',lambda m:f"v.{m[1]}=v.{dict(cx='tx',cy='ty',lx='ux',ly='uy')[m[1]]};",x) for x in _s['pre_animation']]; _vu=set(); _s['pre_animation']=[x for x in _s['pre_animation'] if not(x in _vu or _vu.add(x))]
    P,pers,sale,pub,out,ko=anal45.analyse({**_d,'animations':_d['animations']}) if False else (None,)*6
    # analyse sur les fichiers tels qu'ils sont maintenant
    anal45.A={k:v for q in _AJ.values() for k,v in q['animations'].items()}; anal45.RC={k:lit(f)['render_controllers'][k] for k,f in _RF.items()}
    P,pers,sale,pub,out,ko=anal45.analyse(_d); DAT=set(); rx='target_x_rotation' in out or 'target_x_rotation' in json.dumps(_s); e={}
    if _n=='cable_pose': # la coupure est datée par le serveur ; le reste se calcule sans mémoire
        L=[x for x in _s['pre_animation'] if not re.match(r'v\.(cp|cp_z|c)=',x) and not x.startswith('v.nf_=')]; L=[x.replace('v.nf_',"q.property('arsenal:neuf')") for x in L]; L.insert(0,"v.c=q.property('arsenal:p_c');"); _s['pre_animation']=L; _pr['arsenal:p_c']={'type':'float','range':[0.0,20.0],'default':0.0,'client_sync':True}
        e={'p':['coupe'],'v':['c'],'f':'if(P.coupe>.5)V.cp??=t;else V.cp=undefined;V.c=V.cp===undefined?0:Math.min(20,t-V.cp+.01);'}
    elif pers:
        Q=[(v,x) for v,x in P if v in sale]; need=set(re.findall(r'v\.\w+',' '.join(x for _,x in Q))); ch=True; K=set(sale)
        while ch:
            ch=False
            for v,x in P:
                if v in need and v not in K: K.add(v); need|=set(re.findall(r'v\.\w+',x)); ch=True
        S=[(v,x.replace('math.min(v.tps,0.033)','v.tps')) for v,x in P if v in K and not re.match(r'\(\(v\.\w+\?\?.*-999999',x)]
        DAT={p for p in pub if re.search(r'q\.life_time-\(?'+re.escape(p)+r'\b',out)} # instants : on envoie l'âge, les horloges du jeu et du serveur diffèrent
        cor=''.join(_js(f'{v}={x};') for v,x in S)+''.join(f'V.{p[2:]}_a=M.clamp(t-V.{p[2:]},0,30);' for p in sorted(DAT)); props=sorted(set(re.findall(r'P\.(\w+)',cor))); e={'p':props,'v':[p[2:]+('_a' if p in DAT else '') for p in pub],'f':cor}
        for p in pub: _pr['arsenal:p_'+p[2:]+('_a' if p in DAT else '')]={'type':'float','range':[-100000.0,100000.0],'default':0.0,'client_sync':True}
        rest={v for v in K if v not in sale and re.search(re.escape(v)+r'\b',out+json.dumps([x for u,x in P if u not in sale and u not in K]))}|{v for v in set(re.findall(r'v\.\w+',out)) if v not in sale}
        ch=True # ce que le client garde : seulement ce qui sert encore, et rien qui dépende d'une mémoire
        while ch:
            ch=False
            for v,x in P:
                if v in rest:
                    for u in re.findall(r'v\.\w+',x):
                        if u not in rest: assert u not in sale,(_n,v,u); rest.add(u); ch=True
        _s['pre_animation']=[f'{v}={x};' for v,x in P if v in rest and v not in sale]
        if not _s['pre_animation']: _s.pop('pre_animation')
    rep=lambda s:_neg(_PITCH.sub("q.property('arsenal:pitch')",s)) if isinstance(s,str) else s
    pubs={p for p in (pub if pers and _n!='cable_pose' else [])}
    def ages(s):
        for p in DAT:
            z=re.escape(p); g=f"q.property('arsenal:p_{p[2:]}_a')"; s=re.sub(r'q\.life_time-\(?'+z+r'\b\)?',lambda m:g+(')' if m[0].count(')')>m[0].count('(') else ''),s); s=re.sub(r'q\.life_time>\('+z+r'\)',g+'>0.0',s); s=re.sub(r'q\.life_time<\('+z+r'\)\+3\.0',g+'<3.0',s); assert not re.search(z+r'\b',s),s
        return s
    lire0=lambda s:re.sub(r'\bv\.(\w+)',lambda m:f"q.property('arsenal:p_{m[1]}')" if 'v.'+m[1] in pubs else m[0],s) if isinstance(s,str) else s
    lire=lambda s:lire0(ages(s)) if isinstance(s,str) else s
    if rx: _pr['arsenal:pitch']={'type':'float','range':[-90.0,90.0],'default':float(_pr.get('arsenal:pitch',{}).get('default',0)),'client_sync':True}
    for a in _anims:
        k=_af[a]; o=_AJ[k]['animations'][a]; z=json.dumps(sorted(pubs)); 
        if a in _fait: assert _fait[a]==z,(a,_n); continue
        _fait[a]=z; o['bones']=_sub(o['bones'],lambda s:lire(rep(s)))
    if 'pre_animation' in _s: _s['pre_animation']=[rep(x) for x in _s['pre_animation']]
    # une simple copie de propriété se lit directement dans le mouvement : rien ne passe par une variable
    _al={}
    for x in _s.get('pre_animation',[]):
        m=re.match(r"(v\.\w+)=(q\.property\('arsenal:\w+'\));$",x)
        if m and sum(y.startswith(m[1]+'=') for y in _s['pre_animation'])==1 and _n!='cable_pose': _al[m[1]]=m[2]
    if _al and all(_NB[a]==1 for a in _anims) and not any(re.search(r'\bv\.',json.dumps(lit(_RF[r if isinstance(r,str) else next(iter(r))])['render_controllers'][r if isinstance(r,str) else next(iter(r))])) for r in _d['render_controllers'] if (r if isinstance(r,str) else next(iter(r))) in _RF):
        fn=lambda s:re.sub(r'\bv\.\w+',lambda m:_al.get(m[0],m[0]),s) if isinstance(s,str) else s
        for a in _anims: _AJ[_af[a]]['animations'][a]['bones']=_sub(_AJ[_af[a]]['animations'][a]['bones'],fn)
        _s['pre_animation']=[fn(x) for x in _s['pre_animation'] if x.split('=')[0] not in _al]; _s['scale']=fn(_s.get('scale','1')); _d['render_controllers']=[r if isinstance(r,str) else {k:fn(v) for k,v in r.items()} for r in _d['render_controllers']]
        if not _s['pre_animation']: _s.pop('pre_animation')
    if 'scale' in _s: _s['scale']=lire(rep(_s['scale']))
    _d['render_controllers']=[r if isinstance(r,str) else {k:lire(rep(v)) for k,v in r.items()} for r in _d['render_controllers']]
    for r in _d['render_controllers']:
        r=r if isinstance(r,str) else next(iter(r)); f=_RF.get(r)
        if f and pubs and re.search(r'\bv\.\w',json.dumps(lit(f)['render_controllers'][r])): q=lit(f); q['render_controllers'][r]=_sub(q['render_controllers'][r],lire); ecrit(f,q)
    if rx: e.setdefault('p',[]); e.setdefault('v',[]); e.setdefault('f',''); e['rx']=1
    if e: _JS[_n]=e
    assert len(_pr)<=32,(_n,len(_pr)); 
    if not _pr: _bp['minecraft:entity']['description'].pop('properties')
    ecrit(BP+f'entities/{_n}.json',_bp); ecrit(_f,_j)
for f,j in _AJ.items(): ecrit(f,j)
_t="// Écrit à la fabrication par neuf45_apres.py : les formules à mémoire de chaque objet, calculées par le serveur\nconst R=Math.PI/180;\n/** Fonctions de Molang, en degrés */\nconst M={sin:(a)=>Math.sin(a*R),cos:(a)=>Math.cos(a*R),atan2:(a,b)=>Math.atan2(a,b)/R,sqrt:(a)=>Math.sqrt(Math.max(0,a)),abs:Math.abs,floor:Math.floor,round:Math.round,ceil:Math.ceil,exp:Math.exp,pow:Math.pow,min:Math.min,max:Math.max,mod:(a,b)=>a%b,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),random:(a=0,b=1)=>a+Math.random()*(b-a)};\n/** p : propriétés lues, v : valeurs envoyées, f : le calcul (P propriétés, V mémoire, t âge, D pas), rx : inclinaison à recopier */\n/** @type {Record<string, { p: string[], v: string[], rx?: number, f: (P: any, V: any, t: number, D: number) => void }>} */\nexport const POSES={\n"+''.join(f' "arsenal:{n}":{{p:{json.dumps(e["p"])},v:{json.dumps(e["v"])},{"rx:1," if e.get("rx") else ""}f:(P,V,t,D)=>{{{e["f"]}}}}},\n' for n,e in _JS.items())+"};\n"
open(BP+'scripts/poses.js','w').write(_t); open(ROOT+'/src/poses.js','w').write(_t)
print('v45 : poses calculées par le serveur,',len(_JS),'objets,',sum(len(e['v']) for e in _JS.values()),'valeurs')
