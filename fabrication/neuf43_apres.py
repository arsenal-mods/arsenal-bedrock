# ================================================================ v43 : toutes les animations se réparent seules, et les objets fixes restent droits
# 1) une variable gardée d'une image à l'autre est relue avec un contrôle : si elle n'est pas un vrai nombre, elle repart de sa valeur de départ
def _phrases(x):
    o=['']; p=0
    for c in x:
        p+=(c=='{')-(c=='}')
        if c==';' and p==0: o.append('')
        else: o[-1]+=c
    return [y.strip()+';' for y in o if y.strip()]
def _defauts(x):
    '''toutes les lectures (v.x??defaut) d'une phrase'''
    r=[]
    for m in re.finditer(r'(v\.\w+)\?\?',x):
        i=m.end(); p=0; j=i
        while j<len(x):
            c=x[j]
            if c=='(' : p+=1
            elif c==')':
                if p==0: break
                p-=1
            elif p==0 and (c in ';,}?:<>=&|*/+' or (c=='-' and j>i)): break
            j+=1
        r.append((m.group(1),x[i:j]))
    return r
_so=0
for _f in sorted(glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json')):
    if os.path.basename(_f).startswith('player'): continue
    _j=lit(_f); _d=(_j.get('minecraft:client_entity') or _j.get('minecraft:attachable'))['description']; _s=_d.get('scripts',{}); _L=_s.get('pre_animation')
    if not _L: continue
    _o=[]; _vu=set()
    for x in [y for z in _L for y in _phrases(z)]:
        if x.startswith('v.tps='): x='v.tps=q.delta_time>0.0?math.min(q.delta_time,0.1):0.0;'
        else:
            for v,d in _defauts(x):
                if v in _vu: continue
                _vu.add(v); _o.append(f'{v}=(({v}??({d}))>-999999.0&&({v}??({d}))<999999.0)?({v}??({d})):({d});'); _so+=1
        _o.append(x); m=re.match(r'(v\.\w+)=',x); m and _vu.add(m.group(1))
    _s['pre_animation']=_o; ecrit(_f,_j)
# 2) le jeu ajoute l'angle du corps de l'entité, qui peut dériver : on l'enlève pour tout ce qui est posé
FIXES=('gyrophare deflagration porte_blindee cabine organe borne_tp barriere canon_em camera_mat reacteur trappe mat_brouilleur leurre leurre_radar rampe tourelle antenne gatling_tour lrm_tour silo porte_zircon porte_lourd table_tac centre_tour '
 'ecran_vif cadre_vif petits_ecrans etat_vif radar_vif table_vif holo_base holo_petite panneau_eau panneau_def panneau_dc bandeau ecran_pix ecran_cadre ecran_etat ecran_radar radar_mural holo holo_vif c4_colle cable_pose guidage_pose bouclier rayon canon_tnt faisceau relais').split()+['piece_art_'+k for k in pieces44.F]+['filet_haut']
QUARTS=('module_pose','plateforme'); _an={k:f for f in glob.glob(RP+'animations/*.json') for k in lit(f)['animations']}; _geo={}
for f in glob.glob(RP+'models/entity/*.json'):
    for g in lit(f)['minecraft:geometry']: _geo[g['description']['identifier']]=f
_dg=set(); _da=set()
for _n in(*FIXES,*QUARTS):
    _f=RP+f'entity/{_n}.entity.json'
    if not os.path.exists(_f): print('absent',_n); continue
    _d=lit(_f)['minecraft:client_entity']['description']; e='-q.body_y_rotation' if _n in FIXES else '-q.body_y_rotation+math.round(q.body_y_rotation/90.0)*90.0'
    for i in set(_d['geometry'].values()):
        if i in _dg: continue
        _dg.add(i); p=_geo[i]; j=lit(p)
        for g in j['minecraft:geometry']:
            if g['description']['identifier']!=i or any(b['name']=='droit' for b in g['bones']): continue
            for b in g['bones']:
                if not b.get('parent'): b['parent']='droit'
            g['bones'].insert(0,{'name':'droit','pivot':[0.0,0.0,0.0]})
        ecrit(p,j)
    assert _d.get('animations'),_n
    for a in set(_d['animations'].values()):
        if a in _da: continue
        _da.add(a); j=lit(_an[a]); j['animations'][a].setdefault('bones',{})['droit']={'rotation':[0.0,e,0.0]}; ecrit(_an[a],j)
print('v43 : variables qui se réparent seules',_so,'; objets redressés',len(_da))
