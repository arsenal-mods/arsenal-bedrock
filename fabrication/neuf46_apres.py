# ================================================================ v45 : des mouvements qui s'affichent vraiment
# FAIT établi sur les photos du vrai jeu (v34, v38) et la partie en v44 : AUCUN os d'entité n'a jamais bougé, même ceux qui ne lisent que q.life_time ;
# les textures et les morceaux cachés, choisis par le contrôleur de rendu, marchaient. Armes et joueur : animés normalement.
# Différence : nos entités ont leur custom_hit_test à 100 blocs de haut (pour ne pas être touchées). Le jeu ne calcule les os que de ce qu'il croit à l'écran.
# 1) zone de contact minuscule, mais à sa place ; 2) should_update_bones_and_effects_offscreen (comme le wagonnet de Mojang) ;
# 3) un fichier d'animation par entité, formes de valeurs vues chez Mojang ; 4) SECOURS : modèles déjà inclinés choisis par le contrôleur de rendu.
import copy
_FE=RP+'animations/arsenal_entites.json'; _TE=lit(_FE)['animations']; _ENT={}
for _f in sorted(glob.glob(RP+'entity/*.entity.json')): _j=lit(_f); _ENT[_j['minecraft:client_entity']['description']['identifier'].split(':')[1]]=(_f,_j)
# ---- 3) fichiers séparés
def _forme(v):
    if isinstance(v,dict): return {k:_forme(x) for k,x in v.items()}
    if isinstance(v,list) and any(isinstance(x,str) for x in v) and not all(isinstance(x,str) for x in v): return [x if isinstance(x,str) else repr(float(x)) for x in v]
    return v
_ecrits=set()
for _n,(_f,_j) in _ENT.items():
    _d=_j['minecraft:client_entity']['description']; A_={a:_forme(_TE[a]) for a in _d.get('animations',{}).values() if a in _TE and a not in _ecrits}
    if A_: _ecrits|=set(A_); ecrit(RP+f'animations/arsenal_e_{_n}.json',{'format_version':'1.8.0','animations':A_})
_reste={a:v for a,v in _TE.items() if a not in _ecrits}; os.remove(_FE)
# ---- 4) modèles de secours
_S46="q.property('arsenal:secours')"; _GEO={}; _RCS={}
for _f in glob.glob(RP+'models/**/*.json',recursive=True):
    for g in lit(_f).get('minecraft:geometry',[]): _GEO[g['description']['identifier']]=g
for _f in glob.glob(RP+'render_controllers/*.json'): _RCS.update(lit(_f)['render_controllers'])
_P=lambda n:f"q.property('arsenal:{n}')"
_FUS=['fusee',*[f'n{i}' for i in range(1,21)]]; _TT=['tubes',*[f't{i}' for i in range(1,13)]]
SEC46={ # objet : (os qui basculent, valeur en degrés, mini, maxi, pas, sens)
 'porte_zircon':(['tube'],_P('p_lev'),0,90,5,-1),'porte_lourd':(['tube'],_P('p_lev'),0,90,5,-1),'rampe':(['mat',*_FUS],_P('p_leve')+'*84.0',0,84,12,-1),
 'tourelle':(_TT,_P('p_x')+'*(1.0-'+_P('p_rl')+')',0,90,10,-1),'lrm_tour':(_TT,_P('p_x')+'*(1.0-'+_P('p_rl')+')',0,90,10,-1),'gatling_tour':(['tubes'],_P('p_x'),-10,90,10,-1),
 'canon_em':(['tube'],_P('p_x'),0,90,10,-1),'canon_tnt':(['berceau'],_P('p_x'),0,90,10,-1),'camera_mat':(['tete'],_P('p_x'),-90,30,10,-1)}
for _n in _ENT:
    if _n.startswith('piece_art_'): SEC46[_n]=(['canon'],_P('site'),-10,80,10,-1)
    b=json.dumps((_TE.get(_ENT[_n][1]['minecraft:client_entity']['description'].get('animations',{}).get('vie'),{}).get('bones',{}) or {}).get('racine',{}).get('rotation',''))
    if 'arsenal:pitch' in b: SEC46[_n]=(['racine'],_P('pitch'),-90,90,15 if len(json.dumps(_GEO[_ENT[_n][1]['minecraft:client_entity']['description']['geometry']['default']]))>40000 else 10,1)
def _joker(m,b): return re.fullmatch(re.escape(m).replace(r'\*','.*'),b) is not None
def _vis(rc,b):
    r=True
    for x in rc.get('part_visibility',[]):
        for m,v in x.items():
            if _joker(m,b): r=v
    return r
def _clone(d,i):
    """Le contrôleur i de cette entité, en copie à elle seule"""
    r=d['render_controllers'][i]; nom=r if isinstance(r,str) else next(iter(r)); c=copy.deepcopy(_RCS[nom]); return nom,(True if isinstance(r,str) else r[nom]),c
_arr=lambda c:{k:v for g in c.get('arrays',{}).get('geometries',{}).values() for k,v in enumerate(g)}
_poids=0; _nb=0
for _n,(M_,val,lo,hi,pas,sens) in SEC46.items():
    _f,_j=_ENT[_n]; _d=_j['minecraft:client_entity']['description']; RCN={}; GN=[]; liste=[]; K=int(round((hi-lo)/pas))+1
    idx=f"math.clamp(math.floor(({val}-({lo}.0))/{pas}.0+0.5),0.0,{K-1}.0)".replace('-(0.0)','').replace('-(-','+(').replace('+(90.0)','+90.0').replace('+(10.0)','+10.0')
    for i in range(len(_d['render_controllers'])):
        nom,cond,c=_clone(_d,i); m=re.match(r"Array\.\w+\[(.*)\]$",c['geometry']); GG=[x.split('.')[1] for x in next(iter(c['arrays']['geometries'].values()))] if m else [c['geometry'].split('.')[1]]; choix=m[1] if m else None
        bouge={}; 
        for g in GG:
            B={b['name']:b for b in _GEO[_d['geometry'][g]]['bones']}; dans=set()
            for b in B:
                p=b
                while p:
                    if p in M_: dans.add(b); break
                    p=B[p].get('parent')
            bouge[g]=(B,dans)
        tous=set().union(*[x[1] for x in bouge.values()])
        if not tous: liste.append(_d['render_controllers'][i]); continue
        pv=[*c.get('part_visibility',[{'*':True}])]; 
        for b in sorted(tous):
            v=_vis(c,b); pv.append({b:f'{_S46}<0.5' if v in(True,1,'1','1.0') else f'({v})&&{_S46}<0.5'})
        c2=copy.deepcopy(c); c['part_visibility']=pv; noms=[]
        for g in GG:
            B,dans=bouge[g]; garde=set(dans)
            for b in dans:
                p=B[b].get('parent')
                while p: garde.add(p); p=B[p].get('parent')
            for k in range(K):
                a=sens*(lo+k*pas); O=[]
                for b in _GEO[_d['geometry'][g]]['bones']:
                    if b['name'] not in garde: continue
                    q=copy.deepcopy(b)
                    if b['name'] not in dans: q.pop('cubes',None); q.pop('locators',None)
                    if b['name'] in M_ and b['name'] in dans and not (b.get('parent') in dans):
                        r=list(q.get('rotation',[0,0,0])); r[0]=round(r[0]+a,3); q['rotation']=r
                    O.append(q)
                ident=f'geometry.arsenal.sec.{_n}.{g}.{k}'; GN.append({'description':{**_GEO[_d['geometry'][g]]['description'],'identifier':ident},'bones':O}); _d['geometry'][f's_{g}_{k}']=ident; noms.append(f'Geometry.s_{g}_{k}')
        c2.setdefault('arrays',{})['geometries']={'Array.s':noms}; c2['geometry']=f"Array.s[{idx}]" if not choix or len(GG)==1 else f"Array.s[({choix})*{K}.0+{idx}]"
        n1=f'controller.render.arsenal.{_n}_v{i}'; n2=f'controller.render.arsenal.{_n}_s{i}'; RCN[n1]=c; RCN[n2]=c2
        liste+= [n1 if cond is True else {n1:cond},{n2:f'{_S46}>0.5' if cond is True else f'({cond})&&{_S46}>0.5'}]
    assert GN,_n; _d['render_controllers']=liste; ecrit(RP+f'render_controllers/arsenal_sec_{_n}.json',{'format_version':'1.8.0','render_controllers':RCN})
    _t=json.dumps({'format_version':'1.16.0','minecraft:geometry':GN},separators=(',',':')); open(RP+f'models/entity/sec_{_n}.geo.json','w').write(_t); _poids+=len(_t); _nb+=len(GN)
for _n,o,V in(('porte_blindee','ouvert',('vantail_g','vantail_d','verrou_g','verrou_d','volant')),('trappe','ouvert',('vantail_g','vantail_d'))): # portes : elles s'effacent
    _f,_j=_ENT[_n]; _d=_j['minecraft:client_entity']['description']; L=[]; RCN={}
    for i in range(len(_d['render_controllers'])):
        nom,cond,c=_clone(_d,i); pv=[*c.get('part_visibility',[{'*':True}])]; noms_=[b['name'] for g in _d['geometry'].values() for b in _GEO[g]['bones']]; par={b['name']:b.get('parent') for g in _d['geometry'].values() for b in _GEO[g]['bones']}
        def _dessous(b):
            while b:
                if b in V: return True
                b=par.get(b)
            return False
        for b in dict.fromkeys(x for x in noms_ if _dessous(x)): v=_vis(c,b); t=f"({_S46}<0.5||{_P(o)}<0.5)"; pv.append({b:t if v in(True,1,'1','1.0') else f'({v})&&{t}'})
        c['part_visibility']=pv; n1=f'controller.render.arsenal.{_n}_v{i}'; RCN[n1]=c; L.append(n1 if cond is True else {n1:cond})
    _d['render_controllers']=L; ecrit(RP+f'render_controllers/arsenal_sec_{_n}.json',{'format_version':'1.8.0','render_controllers':RCN}); SEC46[_n]=None
SEC46['antenne']=None
for _n in SEC46:
    _b=lit(BP+f'entities/{_n}.json'); _p=_b['minecraft:entity']['description'].setdefault('properties',{}); _p['arsenal:secours']={'type':'int','range':[0,1],'default':0,'client_sync':True}; assert len(_p)<=32,_n; ecrit(BP+f'entities/{_n}.json',_b)
# ---- le témoin : une flèche rouge qui tourne, pour savoir ce que le jeu affiche vraiment
_I=np.zeros((32,32,4),np.uint8); _I[:16]=(196,38,30,255); _I[16:]=(58,62,68,255); _I[::4,:,:3]=(_I[::4,:,:3]*.85).astype(np.uint8); Image.fromarray(_I,'RGBA').save(RP+'textures/entity/arsenal/temoin.png')
_c=lambda o,s,v:{'origin':o,'size':s,'uv':{f:{'uv':[2,v],'uv_size':[12,12]} for f in('north','south','east','west','up','down')}}
ecrit(RP+'models/entity/temoin.geo.json',{'format_version':'1.16.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.temoin','texture_width':32,'texture_height':32,'visible_bounds_width':4,'visible_bounds_height':4,'visible_bounds_offset':[0,1,0]},'bones':[{'name':'pied','pivot':[0,0,0],'cubes':[_c([-1,0,-1],[2,20,2],18),_c([-5,0,-5],[10,2,10],18)]},{'name':'fleche','pivot':[0,22,0],'cubes':[_c([-2,20,-8],[4,4,18],2),_c([-7,20,-10],[14,4,4],2),_c([-5,20,-13],[10,4,3],2),_c([-2.5,20,-16],[5,4,3],2)]}]}]})
ecrit(RP+'animations/arsenal_e_temoin.json',{'format_version':'1.8.0','animations':{'animation.arsenal.entite.temoin':{'loop':True,'bones':{'fleche':{'rotation':['0.0','q.life_time*200.0','0.0']}}}}})
ecrit(RP+'entity/temoin.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':'arsenal:temoin','materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/arsenal/temoin'},'geometry':{'default':'geometry.arsenal.temoin'},'animations':{'vie':'animation.arsenal.entite.temoin'},'scripts':{'animate':['vie']},'render_controllers':['controller.render.arsenal.entite']}}})
_b=lit(BP+'entities/gyrophare.json'); _b['minecraft:entity']['description']['identifier']='arsenal:temoin'; _b['minecraft:entity']['description'].pop('properties',None); _b['minecraft:entity']['components'].pop('minecraft:persistent',None); ecrit(BP+'entities/temoin.json',_b); _ENT['temoin']=(RP+'entity/temoin.entity.json',lit(RP+'entity/temoin.entity.json')); langue('entity.arsenal:temoin.name=Témoin d\'animation')
# ---- 1) et 2)
_h=0
for _n,(_f,_j) in _ENT.items():
    if _n=='player': continue
    _d=_j['minecraft:client_entity']['description']; _d.setdefault('scripts',{})['should_update_bones_and_effects_offscreen']='1.0'; ecrit(_f,_j)
    _q46=BP+f'entities/{_n}.json'
    if not os.path.exists(_q46): continue
    _b=lit(_q46); _t=_b['minecraft:entity']['components'].get('minecraft:custom_hit_test')
    if _t and any(x['pivot'][1]>=50 for x in _t['hitboxes']): _t['hitboxes']=[{'pivot':[0,0.1,0],'width':0.02,'height':0.02}]; ecrit(_q46,_b); _h+=1
print('v45 : animations séparées',len(_ecrits),'(sans entité :',len(_reste),'), zones de contact remises à leur place',_h,', secours :',len(SEC46),'objets,',_nb,'modèles,',_poids//1000,'Ko')
