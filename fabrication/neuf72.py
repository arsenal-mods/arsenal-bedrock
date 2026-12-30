#!/usr/bin/env python3
"""v72 : les machines à leur taille réelle. L'échelle de chacune, les blocs invisibles qui la rendent solide, et la place qu'elle prend."""
import os, sys, math
F0=os.path.dirname(os.path.abspath(__file__)); __file__=F0+'/neuf66.py'
exec(open(F0+'/neuf66.py',encoding='utf-8').read().split('# ---------- missiles\n')[0])
import machines68, patine71
from rendu import Rx
# un derrick de 9 m, un groupe électrogène de chantier, une colonne de distillation, une presse de forge, un portique de quai
ECH={'foreuse':3.0,'generatrice':2.4,'raffinerie':3.4,'presse':2.0,'export':2.8}; PLAQUE=2.0; T={}
def grille(m,e):
    '''quels blocs la machine remplit : chaque cube est échantillonné tous les huitièmes de bloc'''
    C={}
    for n,b in m.B.items():
        if n in('rot','mobile','tapis') or n.startswith('voy_'): continue
        for c in b['cubes']:
            o,s=np.array(c['origin'],float),np.array(c['size'],float); k=[max(1,int(math.ceil(v*e/16*8))) for v in s]; A,B,D=np.meshgrid(*[(np.arange(q)+.5)/q for q in k],indexing='ij'); P=np.stack([A.ravel(),B.ravel(),D.ravel()],1)*s+o
            if 'rotation' in c: pv=np.array(c.get('pivot',o+s/2),float); P=(P-pv)@Rx(c['rotation']).T+pv
            W=np.stack([P[:,0]*e/16,(P[:,1]-PLAQUE)*e/16+.06,-P[:,2]*e/16],1)
            for q in np.unique(np.floor(np.stack([W[:,0]+.5,W[:,1],W[:,2]+.5],1)*8).astype(int),axis=0): C.setdefault(tuple(q//8),set()).add(tuple(q%8))
    return sorted(k for k,v in C.items() if 0<=k[1]<10 and len(v)>=60)
for n,g in machines68.TOUTES.items():
    e=ECH[n]; m=g(); m.d=7.; m.ecrit(RP); m._par={}; [m._par.setdefault(r[0][:2],[]).append(r) for r in m.R]; patine71.peindre(m,RP,'olive'); t=f'textures/entity/arsenal/{m.n}'; os.replace(RP+t+'_olive.png',RP+t+'.png')
    f=RP+f'models/entity/{m.n}.geo.json'; j=lit(f); j['minecraft:geometry'][0]['description'].update(visible_bounds_width=14,visible_bounds_height=14,visible_bounds_offset=[0,5,0]); ecrit(f,j)
    f=RP+f'entity/{m.n}.entity.json'; j=lit(f); j['minecraft:client_entity']['description']['scripts']['scale']=str(e); ecrit(f,j)
    L=grille(m,e); P=[c for b in m.B.values() for c in b['cubes']]; lx=max(abs(v) for c in P for v in(c['origin'][0],c['origin'][0]+c['size'][0])); lz=max(abs(v) for c in P for v in(c['origin'][2],c['origin'][2]+c['size'][2])); h=max(c['origin'][1]+c['size'][1] for c in P)
    rx,rz,H=[math.ceil(v*e/16-.55) for v in(lx,lz)]+[math.ceil((h-PLAQUE)*e/16)]; T[n]=dict(e=e,rx=rx,rz=rz,h=H,c=''.join(chr(97+x+12)+str(y)+chr(97+z+12) for x,y,z in L)); print(n,'échelle',e,'emprise',2*rx+1,'x',2*rz+1,'haut',H,'blocs',len(L),'texture',m.W,m.H)
    f=RP+f'animations/arsenal_e_{m.n}.json'; j=lit(f); list(j['animations'].values())[0]['bones']['racine']={'position':['0.0',str(round(-PLAQUE+.06*16/e,3)),'0.0']}; ecrit(f,j)   # le socle affleure
    f=BP+f'entities/{m.n}.json'; j=lit(f); C=j['minecraft:entity']['components']; w=round(2*min(lx,lz)*e/16*.94,2); C['minecraft:collision_box']={'width':w,'height':float(H)}; C['minecraft:custom_hit_test']={'hitboxes':[{'pivot':[0,H/2,0],'width':round(w*1.03,2),'height':float(H)}]}; ecrit(f,j)
open(BP+'scripts/machines_taille.js','w',encoding='utf-8').write('// Fabriqué par fabrication/neuf72.py. rx, rz : demi-emprise ; h : hauteur ; c : blocs solides, lettre x, chiffre y, lettre z, « m » au centre.\nexport const TAILLE = /** @type {Record<string, { e: number, rx: number, rz: number, h: number, c: string }>} */ ('+json.dumps(T)+');\n')
# ---------- le bloc invisible qui rend une machine solide
Image.new('RGBA',(16,16),(0,0,0,0)).save(RP+'textures/blocks/arsenal/appui.png') if os.path.isdir(RP+'textures/blocks/arsenal') else print('dossier de blocs ?')
ecrit(BP+'blocks/appui.json',{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':'arsenal:appui','menu_category':{'category':'none'}},'components':{'minecraft:geometry':'minecraft:geometry.full_block','minecraft:material_instances':{'*':{'texture':'arsenal_appui','render_method':'alpha_test','face_dimming':False,'ambient_occlusion':False}},'minecraft:collision_box':True,'minecraft:selection_box':False,'minecraft:light_dampening':0,'minecraft:destructible_by_mining':{'seconds_to_destroy':0.5},'minecraft:destructible_by_explosion':{'explosion_resistance':2.0}}}})
f=RP+'textures/terrain_texture.json'; j=lit(f); j['texture_data']['arsenal_appui']={'textures':'textures/blocks/arsenal/appui'}; ecrit(f,j); f=RP+'blocks.json'; j=lit(f); j['arsenal:appui']={'sound':'metal'}; ecrit(f,j)
langue('fr_FR','tile.arsenal:appui.name','Appui de machine'); langue('en_US','tile.arsenal:appui.name','Machine Support')
