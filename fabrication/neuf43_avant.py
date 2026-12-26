# ================================================================ v43 : camions pilotés par le serveur, mât radar, ventilateur ; mur d'écrans sur une vraie grille
for _n in('porte_zircon','porte_lourd'):
    _f=BP+f'entities/{_n}.json'; _j=lit(_f); _P=_j['minecraft:entity']['description']['properties']
    for k in('bq','lvl'): _P['arsenal:'+k]={'type':'float','range':[0.0,1.0],'default':0.0,'client_sync':True}
    ecrit(_f,_j)
    _f=RP+f'entity/{_n}.entity.json'; _j=lit(_f); _d=_j['minecraft:client_entity']['description']; _L=_d['scripts']['pre_animation']; _r=[]
    for x in _L:
        if x.startswith('v.et_='): continue
        if x.startswith('v.bq='): _r+=["v.bqc=q.property('arsenal:bq');","v.bq=math.clamp((v.bq??v.bqc)+(v.bqc-(v.bq??v.bqc))*math.clamp(q.delta_time*9.0,0.0,1.0),v.bqc-0.12,v.bqc+0.12);"]; continue
        if x.startswith('v.lvl='): _r+=["v.lvc=q.property('arsenal:lvl');","v.lvl=v.lvc>=1.0?1.0:math.clamp((v.lvl??v.lvc)+(v.lvc-(v.lvl??v.lvc))*math.clamp(q.delta_time*9.0,0.0,1.0),v.lvc-0.03,v.lvc+0.03);"]; continue
        _r.append(x)
    assert any('v.lvc' in x for x in _r),_n; _d['scripts']['pre_animation']=_r; ecrit(_f,_j)
    _a=_d['animations']['vie']; _p=next(f for f in glob.glob(RP+'animations/*.json') if _a in lit(f)['animations']); _g=lit(_p); _O=_g['animations'][_a]['bones']
    _O.update({'mat_a':{'position':[0.0,'v.bqs*13.0',0.0]},'mat_b':{'position':[0.0,'v.bqs*11.0',0.0]},'parabole':{'rotation':[0.0,'q.life_time*(v.bq>0.02?150.0:0.0)',0.0]},'ventilo':{'rotation':[0.0,"q.life_time*(q.property('arsenal:etat')>0.5?900.0:140.0)*(1.0-q.property('arsenal:hs'))",0.0]}})
    if _n=='porte_lourd': _O['bouchon_a']={'position':[0.0,'52.0*v.z2','v.z2*-150.0+v.z2*v.z2*110.0'],'rotation':['v.z2*620.0','v.z2*210.0',0.0],'scale':'v.z2>1.25?0.0:1.0'}
    ecrit(_p,_g)
# mur d'écrans : colonnes de 6,32 m de large, hautes comme le grand écran, bords et milieux alignés
_f=next(f for f in glob.glob(RP+'models/entity/*.json') if '"geometry.arsenal.petits_ecrans"' in open(f).read()); _j=lit(_f); _g=next(g for g in _j['minecraft:geometry'] if g['description']['identifier']=='geometry.arsenal.petits_ecrans'); _c=[c for b in _g['bones'] for c in b.get('cubes',[])]; _k=6.32/5.3
for c in _c:
    o,s=c['origin'],c['size']; m=o[0]+s[0]/2; q=math.copysign(1,m); x=q*7.94*16+(m-q*8.1*16)*_k; h=s[1]*_k; w=s[0]*_k; c['origin']=[round(x-w/2,3),round((o[1]+s[1]/2)*_k-h/2,3),o[2]]; c['size']=[round(w,3),round(h,3),s[2]]
_gr=max(_c,key=lambda c:c['size'][0]*c['size'][1]); _ec=min(_c,key=lambda c:c['size'][0]*c['size'][1]); _cy=(-12.3225+15.138)*16; _os=next(b for b in _g['bones'] if b.get('cubes'))
def _fond(w,h,z,mod,noir):
    c=json.loads(json.dumps(mod)); c['origin']=[round(7.94*16-w/2,3),round(_cy-h/2,3),z]; c['size']=[w,h,0]
    if noir:
        for u in c['uv'].values(): a,b=u['uv'],u['uv_size']; u['uv']=[min(a[0],a[0]+b[0])+8,min(a[1],a[1]+b[1])+8]; u['uv_size']=[1.5,1.5]
    return c
_os['cubes']+=[_fond(101.12,56.88,.4,_gr,False),_fond(98.3,54.1,.3,_ec,True)]; _g['description'].update(visible_bounds_width=26,visible_bounds_height=10); ecrit(_f,_j)
print('v43 : camions et mur d écrans')
