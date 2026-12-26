# ================================================================ v40 : plus aucun angle ne peut rester bloqué. Vu dans le vrai jeu : une seule valeur invalide à la première image, et tout lissage non borné restait à zéro
_AX={'tourelle':11,'gatling_tour':13,'lrm_tour':13,'camera_mat':6,'canon_em':2.2,'canon_tnt':9}
def _suit(x,but,K,lim,tour,d0='0.0'):
    '''suit une valeur : la cible exacte, plus un retard borné qui fond tout seul'''
    e=f'math.mod((v.p{x}??v.b{x})-v.b{x}+900.0,360.0)-180.0' if tour else f'(v.p{x}??v.b{x})-v.b{x}'
    return [f'v.b{x}={but};',f'v.d{x}={e};',f'v.p{x}=v.b{x};',f'v.l{x}=math.clamp(((v.l{x}??({d0}))+v.d{x})*(1.0-math.clamp(q.delta_time*{K},0.0,1.0)),-{lim},{lim});',f'v.{x}=v.b{x}+v.l{x};']
def _coupe(x):   # sépare les phrases, sans toucher à ce qui est entre accolades
    o=['']; p=0
    for c in x:
        p+=(c=='{')-(c=='}')
        if c==';' and p==0: o.append('')
        else: o[-1]+=c
    return o
_lim=lambda a,e:'72000.0' if '72000' in e else '900.0' if a.endswith('v') else '360.0'
_nb=_ps=0
for _f in sorted(glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json')):
    _j=lit(_f); _d=(_j.get('minecraft:client_entity') or _j.get('minecraft:attachable'))['description']; _s=_d.get('scripts',{}); _L=_s.get('pre_animation')
    if not _L: continue
    _n=os.path.basename(_f).split('.')[0]; _L=[y.strip()+';' for x in _L for y in _coupe(x) if y.strip()]; _o=[]; _vu={}
    if _n in _AX:
        K=_AX[_n]; i=next(i for i,x in enumerate(_L) if x.startswith('v.y=v.y??')); _L=[x for x in _L if not re.match(r'v\.[xy]=',x)]
        _L[i:i]=_suit('y',"q.property('arsenal:cap')",K,45.0 if K>3 else 180.0,1)+_suit('x',"q.property('arsenal:site')",K,30.0 if K>3 else 90.0,0,"90.0-v.bx" if _n=='canon_em' else '0.0')
    if _n=='train':
        for a,b,K,t in(('c',"q.property('arsenal:cap')",4,1),('pe',"q.property('arsenal:pente')",3,0)):
            i=next(i for i,x in enumerate(_L) if x.startswith(f'v.{a}=v.{a}??')); _L=[x for x in _L if not x.startswith(f'v.{a}=')]; _L[i:i]=_suit(a,b,K,60.0,t)
    if any('v.pi=v.pi??' in x for x in _L):   # engins en vol : l'angle natif du jeu ; tout droit tant qu'il n'est pas arrivé
        dr=0 if _n in('missile_vol','roquette_vol') else -90; _L=[x for x in _L if not x.startswith('v.pi=')]; _L.insert(0,f'v.pi=(q.target_x_rotation==0.0&&q.life_time<1.0)?{dr}.0:q.target_x_rotation;'); _ps+=1
    for x in _L:
        m=re.match(r'(v\.\w+)=(.*);$',x) if '{' not in x else None
        if m:
            a,e=m.groups(); moi=re.search(re.escape(a)+r'(?!\w)',e); _vu.setdefault(a,bool(moi)); z=e.replace('??','')
            if _vu[a] and '?' not in z and re.search(r'[+*]',z) and not re.match(r'math\.clamp\(',e): e=f'math.clamp({e},-{_lim(a,e)},{_lim(a,e)})'; _nb+=1
            x=f'{a}={e};'
        _o.append(x)
    if any('q.delta_time' in x for x in _o): _o=['v.tps=math.clamp(q.delta_time,0.0,0.1);']+[x.replace('q.delta_time','v.tps') for x in _o]
    _s['pre_animation']=_o; ecrit(_f,_j)
print('lissages bornés :',_nb,'; engins à angle natif :',_ps)
assert not any(re.search(r"\bv\.pi=v\.pi",open(f).read()) for f in glob.glob(RP+'entity/*.json'))
# ---- lasers et canon : une particule tendue d'un point à l'autre, plus aucun angle à transmettre
for _n,_c,_uv in(('laser',[[1,.32,.22,1],[1,.12,.06,0]],0),('laser_em',[[.55,.86,1,1],[.3,.6,1,0]],0)):
    for _p,_l,_a in(('',1.,1.),('_halo',4.2,.34)):
        q=[[*c[:3],c[3]*_a] for c in _c]
        ecrit(RP+f'particles/{_n}{_p}.json',{'format_version':'1.10.0','particle_effect':{'description':{'identifier':f'arsenal:{_n}{_p}','basic_render_parameters':{'material':'particles_add','texture':'textures/particle/arsenal_rayon'}},'components':{'minecraft:emitter_rate_instant':{'num_particles':1},'minecraft:emitter_lifetime_once':{'active_time':.05},'minecraft:emitter_shape_point':{'direction':['variable.direction.x','variable.direction.y','variable.direction.z']},'minecraft:particle_initial_speed':.02,'minecraft:particle_lifetime_expression':{'max_lifetime':'variable.duree'},'minecraft:particle_motion_dynamic':{},'minecraft:particle_appearance_billboard':{'size':['variable.demi',f'variable.epais*{_l}*(0.82+math.sin(variable.particle_age*2300.0)*0.18)*math.clamp((variable.particle_lifetime-variable.particle_age)*9.0,0.0,1.0)'],'facing_camera_mode':'lookat_direction','direction':{'mode':'derive_from_velocity','min_speed_threshold':.01},'uv':{'texture_width':64,'texture_height':32,'uv':[1,1],'uv_size':[62,30]}},'minecraft:particle_appearance_tinting':{'color':{'gradient':{'0.0':q[0],'0.7':q[0],'1.0':q[1]},'interpolant':'variable.particle_age/variable.particle_lifetime'}}}}})
_a=np.abs((np.arange(32)+.5)/16-1); _b=np.clip(1-_a,0,1); _c=np.clip(_b**1.5*.9+np.exp(-(_a/.16)**2),0,1); _i=np.zeros((32,64,4),np.uint8); _i[...,:3]=(255*_c[:,None,None]); _i[...,3]=(255*_c)[:,None]; _x=np.minimum(np.arange(64)+1,64-np.arange(64))/5.; _i=(_i*np.clip(_x,0,1)[None,:,None]).astype(np.uint8)
Image.fromarray(_i,'RGBA').save(RP+'textures/particle/arsenal_rayon.png')
