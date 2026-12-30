#!/usr/bin/env python3
"""v66 : ajoute au pack les trois camions, les cinq missiles et la pompe. Chaque nouvel engin part des fichiers d'un engin existant."""
import os, sys, json, glob, re, copy, shutil, subprocess
F0=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(F0); sys.path.insert(0,F0); RP=R+'/pack/Arsenal_RP/'; R66='/tmp/pack_avant66/Arsenal_RP/'; BP=R+'/pack/Arsenal_BP/'
lit=lambda f: json.load(open(f,encoding='utf-8'))
def ecrit(f,o): json.dump(o,open(f,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'),default=float)
import numpy as np
from PIL import Image
import camions40, missiles40, missiles66, engins66, finition34, rendu
camions40.X.RP=missiles40.X.RP=finition34.RP=RP; rendu.RP=RP
MER=[44,0,104]
def matiere(t): ecrit(RP+t+'.texture_set.json',{'format_version':'1.16.100','minecraft:texture_set':{'color':os.path.basename(t),'metalness_emissive_roughness':MER}})
# ---------- cloner
def cloner(a,b,quoi=None):
    """copie tous les fichiers propres à a, en remplaçant son nom ; et ses entrées dans les listes communes"""
    n=0
    for f in glob.glob(BP+'**/*',recursive=True)+glob.glob(RP+'**/*',recursive=True):
        base=os.path.basename(f)
        if not os.path.isfile(f) or not re.search(rf'(^|_|\b){a}(\.|_v|$)',base.replace('.entity','')) or '/scripts/' in f or base.endswith('.png') or 'missile40_' in base or '/texts/' in f: continue
        g=os.path.join(os.path.dirname(f),base.replace(a,b)); s=open(f,encoding='utf-8').read(); open(g,'w',encoding='utf-8').write(s.replace(a,b)); n+=1
    for f in(RP+'textures/item_texture.json',RP+'textures/terrain_texture.json'):
        j=lit(f); D=j['texture_data']
        for k in list(D):
            if re.search(rf'_{a}$',k): D[k.replace(a,b)]=json.loads(json.dumps(D[k]).replace(a,b))
        ecrit(f,j)
    for f in(RP+'blocks.json',RP+'sounds.json'):
        j=lit(f)
        def rec(o):
            if isinstance(o,dict):
                for k in list(o):
                    if k=='arsenal:'+a: o['arsenal:'+b]=json.loads(json.dumps(o[k]).replace(a,b))
                    else: rec(o[k])
        rec(j); ecrit(f,j)
    f=BP+'item_catalog/crafting_item_catalog.json'; j=lit(f)
    def rc(o):
        if isinstance(o,list):
            for i,x in enumerate(list(o)):
                if x=='arsenal:'+a and 'arsenal:'+b not in o: o.insert(o.index(x)+1,'arsenal:'+b)
                else: rc(x)
        elif isinstance(o,dict): [rc(v) for v in o.values()]
    rc(j); ecrit(f,j); print('clone',a,'→',b,n,'fichiers')
def langue(l,cle,v):
    for d in(BP,RP):
        f=d+f'texts/{l}.lang'; s=open(f,encoding='utf-8').read()
        if re.search(rf'^{re.escape(cle)}=',s,re.M): s=re.sub(rf'^{re.escape(cle)}=.*$',f'{cle}={v}',s,flags=re.M)
        else: s=s.rstrip('\n')+f'\n{cle}={v}\n'
        open(f,'w',encoding='utf-8').write(s)
def icone(n,geo_,tex,d,cache=(),r=38.,t=64):
    I=[]
    for fond in((0,0,0),(255,255,255)):
        S=rendu.Scene(); S.lumiere(set(),{}); S.lu=lambda k:1.12; rendu.GEO.clear(); rendu.entite(S,geo_,(0,0,0),tex,em=False,os_=lambda b:b not in cache); P=np.array(S.Q)[:,:12].reshape(-1,3); a,b=P.min(0),P.max(0); c=(a+b)/2; L=np.linalg.norm(b-a)/2; v=np.array(d,float); v/=np.linalg.norm(v); S.photo(tuple(c+v*L*4.2),tuple(c),'/tmp/ic.png',size=(224,224),fov=28,ss=2,fond=fond); I.append(np.array(Image.open('/tmp/ic.png').convert('RGB')).astype(float))
    al=np.clip(1-(I[1]-I[0]).mean(-1)/255,0,1); c=np.where(al[...,None]>.02,I[0]/np.maximum(al[...,None],.02),0); im=Image.fromarray(np.dstack([np.clip(c,0,255),al*255]).astype(np.uint8),'RGBA').rotate(r,expand=True,resample=Image.BICUBIC); im=im.crop(im.getbbox()); s=max(im.size); q=Image.new('RGBA',(s,s),(0,0,0,0)); q.paste(im,((s-im.width)//2,(s-im.height)//2)); q.resize((t,t),Image.LANCZOS).save(RP+f'textures/items/arsenal/{n}.png')
def boite(B):
    P=[(c['origin'],[a+s for a,s in zip(c['origin'],c['size'])]) for b in B for c in b.get('cubes',[])]; return [min(q[0][i] for q in P) for i in range(3)],[max(q[1][i] for q in P) for i in range(3)]
def tenu(n,modele,geo_,tex,cache=()):
    """en main : le grand modèle réduit à la place de celui du modèle d'origine ; le bras garde sa texture, collée dessous"""
    g=lit(RP+f'models/entity/tenu_{modele}.geo.json'); G=g['minecraft:geometry'][0]; D=G['description']; vus=[b for b in G['bones'] if b['name'].startswith('v_')]; a,b=boite(vus); garde=[b_ for b_ in G['bones'] if not b_['name'].startswith('v_')]
    M=lit(RP+f'models/entity/{geo_}.geo.json')['minecraft:geometry'][0]; W,H=M['description']['texture_width'],M['description']['texture_height']; cu=[c for q in M['bones'] if q['name'] not in cache for c in copy.deepcopy(q.get('cubes',[]))]; c0,c1=boite([{'cubes':cu}]); k=(b[2]-a[2])/(c1[2]-c0[2]); mil=[(u+v)/2 for u,v in zip(a,b)]; cen=[(u+v)/2 for u,v in zip(c0,c1)]; T=lambda v:[(v[i]-cen[i])*k+mil[i] for i in range(3)]
    im=Image.open(RP+tex+'.png').convert('RGBA'); vi=Image.open(RP+f'textures/entity/arsenal/tenu_{modele}.png').convert('RGBA'); ech=max(1,W/im.width); vieux_w,vieux_h=D['texture_width'],D['texture_height']; LW=max(W,vieux_w); A=Image.new('RGBA',(LW,H+vieux_h),(0,0,0,0)); A.paste(im.resize((W,H),Image.LANCZOS) if im.size!=(W,H) else im,(0,0)); A.paste(vi.resize((vieux_w,vieux_h)) if vi.size!=(vieux_w,vieux_h) else vi,(0,H))
    for c in cu:
        c['origin']=T(c['origin']); c['size']=[s*k for s in c['size']]
        if 'pivot' in c: c['pivot']=T(c['pivot'])
    for q in garde:
        for c in q.get('cubes',[]):
            for u in c['uv'].values(): u['uv']=[u['uv'][0],u['uv'][1]+H]
    G['bones']=garde[:]+[{'name':'v_corps','parent':'corps','pivot':mil,'cubes':cu}]; D.update(identifier=f'geometry.arsenal.tenu_{n}',texture_width=LW,texture_height=H+vieux_h); ecrit(RP+f'models/entity/tenu_{n}.geo.json',g); A.save(RP+f'textures/entity/arsenal/tenu_{n}.png'); matiere(f'textures/entity/arsenal/tenu_{n}')
# ---------- missiles
MIS={'yars':('sarmat',21,'Yars','Yars','3.4'),'kalibr':('brahmos',22,'Kalibr','Kalibr','2.4'),'nsm':('brahmos',23,'NSM','NSM','2.2'),'tomahawk':('brahmos',24,'Tomahawk','Tomahawk','2.5'),'bourevestnik':('brahmos',25,'Bourevestnik','Burevestnik','2.8')}
TM=missiles66.tous()
for n,(a,v,fr,en,ech) in MIS.items():
    cloner(a,n); missiles40.ecrire_(TM[n],RP); matiere('textures/entity/arsenal/missile40_'+n)
    f=RP+f'models/entity/missile40_{n}.geo.json'; j=lit(f); j['minecraft:geometry'][0]['description'].update(visible_bounds_width=22,visible_bounds_height=22,visible_bounds_offset=[0,1,0]); ecrit(f,j)
    f=RP+f'entity/{n}.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']
    if a!='sarmat': d['scripts']['scale']=ech
    ecrit(f,j); icone('m_'+n,'missile40_'+n,RP+f'textures/entity/arsenal/missile40_{n}.png',(1.6,.7,-.2)); tenu('m_'+n,'m_'+a,'missile40_'+n,'textures/entity/arsenal/missile40_'+n)
    langue('fr_FR',f'item.arsenal:m_{n}','Missile '+fr); langue('en_US',f'item.arsenal:m_{n}',en+' Missile')
# debout sur la rampe et dans le silo : les nouveaux s'ajoutent aux modèles déjà assemblés
def debout(ent,nums,k,yb,piv):
    nom=f'missiles40_{ent}'; f=RP+f'models/entity/{nom}.geo.json'; j=lit(f); G=j['minecraft:geometry'][0]; D=G['description']; im=Image.open(R66+f'textures/entity/arsenal/{nom}.png').convert('RGBA'); L,H=im.size; j=lit(R66+f'models/entity/{nom}.geo.json'); G=j['minecraft:geometry'][0]; D=G['description']; assert L==D['texture_width'] and H==D['texture_height'],(L,H,D)
    G['bones']=[b for b in G['bones'] if not re.fullmatch(r'(m_)?n2[1-5]',b['name'])]; x,y,h=0,H,0; pl=[]
    for n,v in nums:
        t=Image.open(RP+f'textures/entity/arsenal/missile40_{n}.png').convert('RGBA')
        if x+t.width>L: x=0; y+=h; h=0
        pl.append((n,v,t,x,y)); x+=t.width; h=max(h,t.height)
    A=Image.new('RGBA',(L,y+h),(0,0,0,0)); A.paste(im,(0,0))
    for n,v,t,px,py in pl:
        A.paste(t,(px,py)); B=TM[n].B; q=max(c['origin'][2]+c['size'][2] for z in B.values() for c in z['cubes']); cu=[]
        for z in TM[n].o:
            for c in B[z]['cubes']:
                c=copy.deepcopy(c); T=lambda w:[w[0]*k,(w[1]-2.)*k+yb,(w[2]-q)*k]; c['origin']=T(c['origin']); c['size']=[s*k for s in c['size']]
                if 'pivot' in c: c['pivot']=T(c['pivot'])
                for u in c['uv'].values(): u['uv']=[u['uv'][0]+px,u['uv'][1]+py]
                cu.append(c)
        G['bones']+=[{'name':f'n{v}','parent':'racine','pivot':piv},{'name':f'm_n{v}','parent':f'n{v}','pivot':[0,yb,0],'rotation':[-90,0,0],'cubes':cu}]
    D.update(texture_height=y+h); ecrit(f,j); A.save(RP+f'textures/entity/arsenal/{nom}.png')
    # en jeu, chaque missile a sa propre géométrie, choisie dans un tableau : on y ajoute les nouveaux
    p,uf={'rampe':(2,'arsenal_u_rampe_2'),'silo':(1,'arsenal_u_silo_1')}[ent]; f=RP+f'models/entity/u_{ent}_{p}.geo.json'; j=lit(f); GG=j['minecraft:geometry']; GG[:]=[q for q in GG if not re.search(rf'm{p}_2[1-5]$',q['description']['identifier'])]; mod=next(q for q in GG if q['description']['identifier'].endswith(f'm{p}_18'))
    for n,v in nums: q=copy.deepcopy(mod); q['description']['identifier']=f'geometry.arsenal.u.{ent}.m{p}_{v}'; q['bones']=[b for b in q['bones'] if '18' not in b['name']]+[b for b in G['bones'] if b['name'] in(f'n{v}',f'm_n{v}')]; GG.append(q)
    for q in GG: q['description']['texture_height']=y+h
    ecrit(f,j); f=RP+f'entity/{ent}.entity.json'; j=lit(f); gm=j['minecraft:client_entity']['description']['geometry']
    for n,v in nums: gm[f'm{p}_{v}']=f'geometry.arsenal.u.{ent}.m{p}_{v}'
    ecrit(f,j); f=RP+f'render_controllers/{uf}.json'; j=lit(f); C=list(j['render_controllers'].values())[0]; U=C['arrays']['geometries']['Array.u']; cles={v:f'Geometry.m{p}_{v}' for n,v in nums}; U[:]=[U[i] if i<21 and i<len(U) else cles.get(i,f'Geometry.m{p}_0') for i in range(26)]
    C['geometry']=re.sub(r',0\.0,\d+\.0\)',',0.0,25.0)',C['geometry']); V=C['part_visibility']; ex=json.dumps(next(q for q in V if 'n14' in q)['n14'])
    for n,v in nums: V[:]=[q for q in V if f'n{v}' not in q and f'm_n{v}' not in q]+[{f'n{v}':json.loads(ex.replace('14',str(v)))},{f'm_n{v}':json.loads(ex.replace('14',str(v)))}]
    ecrit(f,j); f=RP+f'entity/{ent}.entity.json'; a=list(lit(f)['minecraft:client_entity']['description']['animations'].values())[0]; fa=next(q for q in glob.glob(RP+'animations/*.json') if a in lit(q)['animations']); g=lit(fa); O=g['animations'][a]['bones']
    for n,v in nums: O[f'n{v}']=copy.deepcopy(O['n1'])
    ecrit(fa,g); f=BP+f'entities/{ent}.json'; j=lit(f); j['minecraft:entity']['description']['properties']['arsenal:missile']['range']=[0,25]; ecrit(f,j)
debout('rampe',[('kalibr',22),('nsm',23),('tomahawk',24)],.92,4.6,[0,3.6,5]); debout('silo',[(n,MIS[n][1]) for n in MIS],1.,3.4,[0,0,0])
# ---------- camions
CAM={'camion_iskander':('camion_zircon','porte_zircon','porte_iskander',engins66.iskander,'Lanceur Iskander-M','Iskander-M Launcher'),'camion_conteneur':('camion_zircon','porte_zircon','porte_conteneur',engins66.conteneur,'Camion au conteneur','Container Truck'),'camion_yars':('camion_lourd','porte_lourd','porte_yars',engins66.yars,'Lanceur mobile Yars','Yars Mobile Launcher')}
for n,(a,pa,pn,modele,fr,en) in CAM.items():
    m=modele(); camions40.livrer(m,RP); cloner(a,n); cloner(pa,pn)
    for l in('olive','desert','arctique','nuit'): matiere(f'textures/entity/arsenal/{m.n}_{l}')
    f=RP+f'entity/{pn}.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']; vg=d['geometry']['default'].split('.')[-1]; d['geometry']={k:'geometry.arsenal.'+m.n for k in d['geometry']}; d['textures']={k:t.replace(vg,m.n) for k,t in d['textures'].items()}
    an=list(d['animations'].values())[0]; fa=next(q for q in glob.glob(RP+'animations/*.json') if an in lit(q)['animations']); O=copy.deepcopy(lit(fa)['animations'][an]['bones']); d['animations']={'vie':f'animation.arsenal.entite.{pn}'}; ecrit(f,j)
    O={b:v for b,v in O.items() if b in m.B or b=='droit'}; ou="math.clamp(q.property('arsenal:p_lev')*0.0+q.property('arsenal:p_bqs')*1.6-0.35,0.0,1.0)"; ou=f"({ou})*({ou})*(3.0-2.0*({ou}))"
    if 'toit_d' in m.B: O['toit_d']={'rotation':['0.0','0.0',f"{ou}*-112.0"]}; O['toit_g']={'rotation':['0.0','0.0',f"{ou}*112.0"]}
    if n=='camion_iskander': # les missiles eux-mêmes : ils quittent le lanceur au tir, rien ne vole en morceaux
        for b,z in(('bouchon_a','p_zb'),('bouchon_b','p_za')): O[b]={'scale':f"q.property('arsenal:{z}')>0.02?0.0:1.0"}
    ecrit(RP+f'animations/arsenal_e_{pn}.json',{'format_version':'1.8.0','animations':{f'animation.arsenal.entite.{pn}':{'loop':True,'bones':O}}})
    icone(n,m.n,RP+f'textures/entity/arsenal/{m.n}_olive.png',(1.,.62,1.25),('lampe_r','lampe_v'),0.); tenu(n,a,m.n,f'textures/entity/arsenal/{m.n}_olive',('lampe_a','lampe_r'))
    for l,t in(('fr_FR',fr),('en_US',en)): langue(l,f'item.arsenal:{n}',t); langue(l,f'tile.arsenal:{n}.name',t)
    f=BP+f'entities/{pn}.json'; j=lit(f); j['minecraft:entity']['description']['properties']['arsenal:missile']['range']=[0,25]; ecrit(f,j)
# ---------- la pompe
m=engins66.pompe(); m.pous=.35; m.ecrit(RP); m._par={}
for r in m.R: m._par.setdefault(r[0][:2],[]).append(r)
camions40.peindre(m,RP,'olive'); os.replace(RP+'textures/entity/arsenal/pompe_olive.png',RP+'textures/entity/arsenal/pompe.png'); matiere('textures/entity/arsenal/pompe')
f=RP+'models/entity/pompe.geo.json'; j=lit(f); j['minecraft:geometry'][0]['description'].update(visible_bounds_width=8,visible_bounds_height=8,visible_bounds_offset=[0,2,0]); ecrit(f,j)
e=lit(RP+'entity/c4_colle.entity.json'); d=e['minecraft:client_entity']['description']; d.update(identifier='arsenal:pompe',textures={'default':'textures/entity/arsenal/pompe'},geometry={'default':'geometry.arsenal.pompe'},animations={'vie':'animation.arsenal.entite.pompe'},scripts={'animate':['vie'],'scale':'1.25','initialize':['v.a=0.0;v.w=0.0;'],
    'pre_animation':["v.w=v.w+((q.property('arsenal:etat')==1.0?64.0+24.0*q.property('arsenal:niveau'):0.0)-v.w)*math.min(1.0,q.delta_time*0.8);v.a=math.mod(v.a+v.w*q.delta_time,360.0);"]}); ecrit(RP+'entity/pompe.entity.json',e)
B="math.sin(v.a)"; ecrit(RP+'animations/arsenal_e_pompe.json',{'format_version':'1.8.0','animations':{'animation.arsenal.entite.pompe':{'loop':True,'bones':{'manivelle':{'rotation':['v.a','0.0','0.0']},'balancier':{'rotation':[f'{B}*14.0','0.0',"q.property('arsenal:etat')==2.0?4.0:0.0"]},'bielles':{'position':['0.0',f'{B}*-4.6','0.0'],'rotation':[f'{B}*-3.0','0.0','0.0']},'tige':{'position':['0.0',f'{B}*5.4','0.0']}}}}})
print('v66 : engins ajoutés')
