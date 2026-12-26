# ================================================================ v32
exec(open(ROOT+'/neuf32_coeur.py').read())
TT=lit(RP+'textures/terrain_texture.json'); BJ=lit(RP+'blocks.json'); EA=lit(FE)
# ---------------------------------------------------------------- 1. TROIS RÉSEAUX : gaine de tronc, câbles, conduits, tuyaux, colonne technique
def rond(n,c,cote=(1.22,.5)): # texture d'un tube : clair au milieu, sombre sur les bords
    a=np.ones((32,32,3))*np.array(c,float); v=np.sin(np.linspace(.35,math.pi-.2,32))[:,None,None]; a=a*(cote[1]+(cote[0]-cote[1])*v)+r2.normal(0,2,(32,32,1)); tex_(n,im_(a))
rond('res_jaune',(232,176,38)); rond('res_bleu',(44,122,206)); rond('res_orange',(214,104,34))
a=arete(fond_((146,152,156))); a[::8]*=.8; a[1::8]*=1.1; tex_('res_gaine',im_(a))
a=np.zeros((32,32,3)); a[:]=(24,27,31); a[12:20]=(255,206,70); tex_('res_voyant',im_(a))
RM={'*':MI_('sombre'),'metal':MI_('metal'),'sombre':MI_('sombre'),'jaune':MI_('res_jaune'),'bleu':MI_('res_bleu'),'orange':MI_('res_orange'),'gaine':MI_('res_gaine'),'voyant':{**MI_('res_voyant',ao=False),'face_dimming':False}}
def geoos(nom,os_,t=32): f=f'{RP}models/blocks/{nom}.geo.json' if os.path.isdir(RP+'models/blocks') else GEO(nom); ecrit(f,{'format_version':'1.16.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.'+nom,'texture_width':t,'texture_height':t,'visible_bounds_width':2,'visible_bounds_height':2,'visible_bounds_offset':[0,.5,0]},'bones':[{'name':n,'pivot':[0,0,0],**({'rotation':r} if r else {}),'cubes':c} for n,r,c in os_]}]})
# le tronc : gaine d'air, chemin de câbles à trois brins, tuyau d'eau, colliers ; il garde le nom de l'ancienne conduite
geoos('conduite',[('n',None,[pave([-7.4,9.6,-8],[6.2,5.6,16],'gaine'),pave([-7.7,9.3,-6.4],[6.8,6.2,1.2],'metal'),pave([-7.7,9.3,1.6],[6.8,6.2,1.2],'metal'),pave([-.2,12.4,-8],[4.2,.5,16],'sombre'),pave([.1,12.9,-8],[1.1,1.1,16],'jaune'),pave([1.4,12.9,-8],[1.1,1.1,16],'orange'),pave([2.7,12.9,-8],[1.1,1.1,16],'jaune'),pave([4.9,11.2,-8],[2.7,2.7,16],'bleu'),pave([4.5,10.8,-6.4],[3.5,3.5,1.2],'metal'),pave([4.5,10.8,1.6],[3.5,3.5,1.2],'metal'),pave([-.6,12,-6.2],[5,3.8,.8],'metal'),pave([-.6,12,1.8],[5,3.8,.8],'metal')])])
f=f'{BP}blocks/conduite.json'; j=lit(f); j['minecraft:block']['components']['minecraft:material_instances']=RM; ecrit(f,j)
BR=[('n',None),('e',[0,90,0]),('s',[0,180,0]),('w',[0,-90,0])]   # le bras est modelé vers le nord, puis tourné ; en jeu le +x du fichier regarde l'ouest
def bras32(nom,texte,noeud,bras_,bout=None,col=None):
    geoos(nom,[('c',None,noeud)]+[(n,None,[{**c,**({'pivot':[0,0,0],'rotation':r} if r else {})} for c in bras_]) for n,r in BR]+([('t',None,bout)] if bout else []))
    st={f'arsenal:{n}':[False,True] for n in 'nesw'+('t' if bout else '')}
    bloc28(nom,texte,{'identifier':'geometry.arsenal.'+nom,'bone_visibility':{n:f"q.block_state('arsenal:{n}')" for n in 'nesw'+('t' if bout else '')}},RM,col or {'origin':[-4,10,-4],'size':[8,6,8]},dur=1.2,res=6,tourne=False,states=st)
bras32('cable_courant','Chemin de câbles',[pave([-1.9,14.2,-1.9],[3.8,1.8,3.8],'metal')],[pave([-1.5,15.4,-8],[3,.6,7],'sombre'),pave([-1.2,14.6,-8],[1.,1.,7],'jaune'),pave([.2,14.6,-8],[1.,1.,7],'orange'),pave([-1.7,14.3,-5.4],[3.4,1.7,.7],'metal')])
bras32('cable_air',"Gaine d'air",[pave([-3.6,10.6,-3.6],[7.2,5.4,7.2],'gaine')],[pave([-3.2,11,-8],[6.4,5,5],'gaine'),pave([-3.6,10.6,-6.6],[7.2,5.4,1],'metal')])
bras32('cable_eau',"Tuyau d'eau",[pave([-1.8,12.6,-1.8],[3.6,3.4,3.6],'metal')],[pave([-1.2,13.2,-8],[2.4,2.4,7],'bleu'),pave([-1.7,12.8,-5.2],[3.4,3.2,.9],'metal')],[pave([-.7,10.4,-.7],[1.4,2.4,1.4],'metal'),pave([-2,9.8,-2],[4,.6,4],'orange')])
bloc28('colonne','Colonne technique','geometry.arsenal.colonne',RM,{'origin':[-8,0,2],'size':[16,16,6]},dur=4,res=16)
geob('colonne',[pave([-8,0,7],[16,16,1],'sombre'),pave([-7,0,2.6],[5,16,4.4],'gaine'),pave([-7.4,6.6,2.2],[5.8,1.4,5.2],'metal'),pave([-.6,0,4.6],[1.2,16,1.2],'jaune'),pave([1,0,4.6],[1.2,16,1.2],'orange'),pave([-1,3,4],[3.6,1,3],'metal'),pave([-1,11,4],[3.6,1,3],'metal'),pave([4,0,3.6],[3,16,3],'bleu'),pave([3.6,6.6,3.2],[3.8,1.4,4],'metal'),pave([-1,6,3.4],[3.6,3.4,3.4],'metal'),pave([-.2,7,3.2],[2,1.4,.3],'voyant')])
# ---------------------------------------------------------------- 1b. DÉFLAGRATION : la boule de feu du cœur, ses ondes, et la colonne qui sort en surface
def multi_(nom,geo,anim,props,vis_c,vis_l,vis_v,coul,pre=(),scale='1',lum=True):
    entite_(nom,geo,anim,pre=pre,scale=scale,props=props,vis=vis_c); f=f'{RP}entity/{nom}.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']; rc='controller.render.arsenal.'+nom
    d['materials']={'default':'entity_alphatest','eclat':'entity_emissive_alpha','voile':'entity_alphablend'}; d['textures']={'default':'textures/entity/arsenal/coeur32',**{f'c{i}':f'textures/entity/arsenal/coeur32_{i}' for i in range(7)}}; d['render_controllers']=([rc] if vis_c else [])+[rc+'_lum',rc+'_voile']; ecrit(f,j)
    A_c={'textures':{'Array.c':[f'Texture.c{i}' for i in range(7)]}}; g=f'{RP}render_controllers/arsenal_{nom}.json'; q=lit(g); 
    for k,v,m in(('_lum',vis_l,'eclat'),('_voile',vis_v,'voile')): q['render_controllers'][rc+k]={'arrays':A_c,'geometry':'Geometry.default','materials':[{'*':'Material.'+m}],'textures':[f'Array.c[{coul}]'],'part_visibility':[{'*':False},*v]}
    if not vis_c: del q['render_controllers'][rc]
    ecrit(g,q)
def sphere_(k,r,n=3): return [{**c,'origin':[c['origin'][0],c['origin'][1]-48,c['origin'][2]],'pivot':[0,0,0]} for c in boule(k,r,48.,n)]
def anneau_(k,r,h,e,n=24): w=2*r*math.tan(math.pi/n)*1.03; return [{**lum_(k,[-w/2,-h/2,r-e],[w,h,e]),'pivot':[0,0,0],'rotation':[0,a*360/n,0]} for a in range(n)]
B=[os0('racine',None),os0('l_a','racine',cubes=sphere_('blanc',9.))]
B+=[os0('v_h','racine',cubes=[{**lum_('voile',[-30,-30,0],[60,60,0]),'pivot':[0,0,0],'rotation':v} for v in([0,0,0],[0,45,0],[0,90,0],[0,135,0],[90,0,0],[45,0,0],[-45,0,0])])]
for i,(rx,rz) in enumerate(((0,0),(62,20),(-58,40))): B.append(os0(f'l_o{i}','racine',cubes=anneau_('blanc' if i==0 else 'vif',16.,.34 if i==0 else .22,.3),rot=[rx,0,rz]))
for i in range(14): # éclats en fusion projetés en étoile
    g_=np.random.default_rng(i); B.append(os0(f'l_e{i}','racine',cubes=[{**lum_('vif' if i%2 else 'blanc',[-.18,-.18,-.7],[.36,.36,1.4])}],rot=[float(g_.uniform(-70,40)),i*360/14+float(g_.uniform(-9,9)),0]))
geo_('deflagration',B,256,256,(60,60)); Tm='q.life_time'
an={'racine':{'scale':'v.g'},'l_a':{'scale':'math.sin(math.min(180.0,v.t*600.0))*0.55'},'v_h':{'scale':'v.r*(1.5-math.min(0.8,v.t*0.3))'}}
for i in range(3): an[f'l_o{i}']={'scale':[f'math.max(0.01,(v.t-{i*.09:.2f})*{(3.4,2.6,2.2)[i]})',1.0,f'math.max(0.01,(v.t-{i*.09:.2f})*{(3.4,2.6,2.2)[i]})']}
for i in range(14): g_=np.random.default_rng(i+90); v_=float(g_.uniform(26,58)); an[f'l_e{i}']={'position':[f"math.sin({round(i*360/14,1)})*v.e*{v_:.0f}",f"v.e*{float(g_.uniform(2,26)):.0f}-v.t*v.t*9.0",f"math.cos({round(i*360/14,1)})*v.e*{v_:.0f}"],'scale':'math.clamp(1.7-v.t*0.7,0.0,1.0)'}
multi_('deflagration','deflagration',{'loop':True,'bones':an},{'grand':(0,1,0)},None,[{'l_*':True},{'l_a':'v.t<0.29'},{'l_o*':'v.t<1.1'},{'l_e*':'v.t<2.4'}],[{'v_*':'v.t<2.8'}],'v.t<0.22?4:(v.t<0.75?6:(v.t<1.6?5:3))',
 pre=["v.t=q.life_time;","v.r=(1.0-math.exp(-v.t*4.6))*(v.t>1.7?math.max(0.0,1.0-(v.t-1.7)*0.85):1.0);","v.e=1.0-math.exp(-v.t*2.6);","v.g=q.property('arsenal:grand')>0?9.0:5.6;"])
# les flammes elles-mêmes sont des particules : de vraies images de feu, douces, tournées vers la caméra
def part_(nom,mat,tex,comp): ecrit(f'{RP}particles/{nom}.json',{'format_version':'1.10.0','particle_effect':{'description':{'identifier':'arsenal:'+nom,'basic_render_parameters':{'material':mat,'texture':'textures/particle/'+tex}},'components':{'minecraft:emitter_lifetime_once':{'active_time':.05},**{'minecraft:'+k:v for k,v in comp.items()}}}})
import feu32; feu32.planche().save(RP+'textures/particle/arsenal_feu_hd.png')
AG='variable.particle_age/variable.particle_lifetime'; R1='variable.particle_random_1'; R3='variable.particle_random_3'
FEU_UV=lambda r:{'texture_width':2048,'texture_height':512,'flipbook':{'base_UV':[0,f'{r*128}+math.floor(variable.particle_random_4*1.999)*128'],'size_UV':[128,128],'step_UV':[128,0],'frames_per_second':16,'max_frame':16,'stretch_to_lifetime':True,'loop':False}}
SPR=lambda t,uv=(0,0),mode='rotate_xyz':{'size':[t,t],'facing_camera_mode':mode,'uv':{'texture_width':256,'texture_height':128,'uv':list(uv),'uv_size':[32,32]}}
def feu_(n,forme,vit,vie,acc,drag,taille,teinte): return {'emitter_rate_instant':{'num_particles':n},**forme,'particle_initial_speed':vit,'particle_lifetime_expression':{'max_lifetime':vie},'particle_motion_dynamic':{'linear_acceleration':acc,'linear_drag_coefficient':drag,'rotation_drag_coefficient':.4},'particle_initial_spin':{'rotation':'math.random(0,360)','rotation_rate':'math.random(-70,70)'},'particle_appearance_billboard':{'size':[taille,taille],'facing_camera_mode':'rotate_xyz','uv':FEU_UV(0)},'particle_appearance_tinting':{'color':teinte}}
part_('coeur_feu','particles_blend','arsenal_feu_hd',feu_(46,{'emitter_shape_sphere':{'radius':'variable.taille*0.5','direction':'outwards'}},'variable.taille*math.random(1.2,6.5)','math.random(0.7,1.7)',[0,1.8,0],2.8,f'variable.taille*(0.5+{R1}*0.7)*(0.7+math.sqrt({AG})*1.1)',[1,f'1.0-{AG}*0.25',f'1.0-{AG}*0.45',f'math.min(1.0,3.2*(1.0-{AG}))']))
part_('brasier','particles_blend','arsenal_feu_hd',{'emitter_rate_instant':{'num_particles':4},'emitter_shape_box':{'offset':[0,'variable.taille*0.72',0],'half_dimensions':['variable.taille*1.2',.06,'variable.taille*1.2'],'direction':[0,1,0]},'particle_initial_speed':'math.random(0.05,0.35)','particle_lifetime_expression':{'max_lifetime':'math.random(0.7,1.5)'},'particle_motion_dynamic':{'linear_acceleration':[0,.25,0]},'particle_appearance_billboard':{'size':[f'variable.taille*(0.5+{R1}*0.3)',f'variable.taille*(0.62+{R1}*0.42)'],'facing_camera_mode':'rotate_y','uv':FEU_UV(2)},'particle_appearance_tinting':{'color':[1,1,1,.96]}})
part_('colonne_feu','particles_blend','arsenal_feu_hd',feu_(12,{'emitter_shape_sphere':{'radius':'variable.taille*0.3','direction':['math.random(-0.14,0.14)',1,'math.random(-0.14,0.14)']}},'variable.taille*math.random(7,17)','math.random(0.6,1.4)',[0,1.5,0],1.3,f'variable.taille*(0.5+{R1}*0.5)*(0.55+math.sqrt({AG})*1.7)',[1,f'1.0-{AG}*0.3',f'1.0-{AG}*0.5',f'math.min(1.0,2.6*(1.0-{AG}))']))
SINA=f'math.sin(180.0*{AG})'
part_('coeur_lueur','particles_add','arsenal',{'emitter_rate_instant':{'num_particles':1},'emitter_shape_point':{},'particle_initial_speed':0,'particle_lifetime_expression':{'max_lifetime':1.1},'particle_motion_dynamic':{},'particle_appearance_billboard':SPR('variable.taille*(0.92+0.08*math.sin(variable.particle_age*700.0))'),'particle_appearance_tinting':{'color':['variable.couleur.x','variable.couleur.y','variable.couleur.z',SINA+'*0.5']}})
part_('coeur_aspire','particles_add','arsenal',{'emitter_rate_instant':{'num_particles':34},'emitter_shape_sphere':{'radius':'variable.taille','surface_only':True,'direction':'inwards'},'particle_initial_speed':'variable.taille*math.random(1.7,2.5)','particle_lifetime_expression':{'max_lifetime':'math.random(0.34,0.5)'},'particle_motion_dynamic':{'linear_acceleration':[0,0,0]},'particle_appearance_billboard':{'size':[f'0.16+{R1}*0.3',.03],'facing_camera_mode':'lookat_direction','direction':{'mode':'derive_from_velocity','min_speed_threshold':.01},'uv':{'texture_width':256,'texture_height':128,'uv':[0,0],'uv_size':[32,32]}},'particle_appearance_tinting':{'color':['variable.couleur.x','variable.couleur.y','variable.couleur.z',f'math.min(1.0,{AG}*4.0)']}})
part_('coeur_onde','particles_add','arsenal',{'emitter_rate_instant':{'num_particles':2},'emitter_shape_point':{},'particle_initial_speed':0,'particle_lifetime_expression':{'max_lifetime':f'0.7+{R1}*0.4'},'particle_motion_dynamic':{},'particle_appearance_billboard':SPR(f'variable.taille*(0.3+math.sqrt({AG})*2.2)',(64,0),'emitter_transform_xz'),'particle_appearance_tinting':{'color':[1,.74,.42,f'0.9*(1.0-{AG})']}})
part_('cendre','particles_add','arsenal',{'emitter_rate_instant':{'num_particles':10},'emitter_shape_box':{'half_dimensions':['variable.taille','variable.taille*0.3','variable.taille'],'direction':['math.random(-0.6,0.6)',-.4,'math.random(-0.6,0.6)']},'particle_initial_speed':'math.random(0.4,1.6)','particle_lifetime_expression':{'max_lifetime':'math.random(3.0,6.5)'},'particle_motion_dynamic':{'linear_acceleration':['math.sin(variable.particle_age*90.0+variable.particle_random_2*360.0)*0.8',-.22,'math.cos(variable.particle_age*70.0+variable.particle_random_2*360.0)*0.8'],'linear_drag_coefficient':.5},'particle_appearance_billboard':SPR(f'0.03+{R1}*0.06',(32,0)),'particle_appearance_tinting':{'color':[1,f'0.35+{R1}*0.35',.12,f'math.min(1.0,3.0*(1.0-{AG}))*(0.6+0.4*math.sin(variable.particle_age*900.0+{R1}*360.0))']}})
# la gerbe de terre était restée un nuage gris de quinze blocs : ce sont maintenant des mottes qui volent et retombent
part_('gerbe_terre','particles_blend','arsenal',{'emitter_rate_instant':{'num_particles':16},'emitter_shape_box':{'half_dimensions':[1.6,.4,1.6],'direction':['math.random(-0.55,0.55)',1,'math.random(-0.55,0.55)']},'particle_initial_speed':'math.random(9,24)','particle_lifetime_expression':{'max_lifetime':'math.random(1.3,2.6)'},'particle_motion_dynamic':{'linear_acceleration':[0,-17,0],'linear_drag_coefficient':.35,'rotation_drag_coefficient':.2},'particle_initial_spin':{'rotation':'math.random(0,360)','rotation_rate':'math.random(-400,400)'},'particle_appearance_billboard':SPR(f'0.1+{R1}*0.3',(96,0)),'particle_appearance_tinting':{'color':[f'0.26+{R1}*0.12',f'0.19+{R1}*0.08','0.12',1]},'particle_appearance_lighting':{}})
g=RP+'particles/exp_boule.json'; j=lit(g); q=j['particle_effect']; q['description']['basic_render_parameters']['texture']='textures/particle/arsenal_feu_hd'; q['components']['minecraft:particle_appearance_billboard']['uv']=FEU_UV(0); ecrit(g,j)   # toutes les explosions profitent des nouvelles images
# ---------------------------------------------------------------- 1c. GYROPHARE : socle, coupole, réflecteur et deux faisceaux qui balaient la pièce
COULG=[3,5,0]  # rouge, ambre, bleu : images du cœur
B=[os0('racine',None),os0('pied','racine',cubes=[P.pave('sombre',[-3,-1.4,-3],[6,1.4,6]),P.pave('acier',[-2.4,-2.2,-2.4],[4.8,.8,4.8])]),os0('l_dome','racine',cubes=octo('vif',-6.6,4.4,2.5,lum_)+octo('vif',-7.6,1.,1.7,lum_)),os0('tour','racine',(0,-4,0)),os0('l_lampe','tour',(0,-4,0),[lum_('blanc',[-2.7,-5.8,-1.1],[5.4,2.6,2.2])])]
fx_=[]
for s in(-1,1):
    for a in(-9,0,9): fx_.append({**lum_('rai',[-7,-4.4,0],[14,0,78]),'pivot':[0,-4,0],'rotation':[(6+abs(a)*.4),(0 if s>0 else 180)+a,0]})
    fx_.append({**lum_('rai',[0,-10,2],[0,12,74]),'pivot':[0,-4,0],'rotation':[6,(0 if s>0 else 180),0]})
B.append(os0('v_rais','tour',(0,-4,0),fx_)); geo_('gyrophare',B,256,256,(12,4))
multi_('gyrophare','gyrophare',{'loop':True,'bones':{'racine':{'scale':"math.min(1.0,q.life_time*4.0)"},'tour':{'rotation':[0.0,"q.life_time*(q.property('arsenal:genre')==0?430.0:300.0)",0.0]}}},{'genre':(0,2,0)},[{'*':True},{'l_*':False},{'v_*':False}],[{'l_*':True}],[{'v_*':True}],"q.property('arsenal:genre')==0?3:(q.property('arsenal:genre')==1?5:0)")
# ---------------------------------------------------------------- 1d. rentrés sous terre, leurres, mâts et caméras ne sont plus dessinés du tout
for n,rcn in(('leurre','controller.render.arsenal.leurre'),('camera_mat','controller.render.arsenal.camera_mat'),('mat_brouilleur',None)):
    if rcn is None: # il partageait le contrôleur commun
        f=f'{RP}entity/{n}.entity.json'; j=lit(f); d=j['minecraft:client_entity']['description']; rcn='controller.render.arsenal.'+n; d['render_controllers']=[rcn]; ecrit(f,j); ecrit(f'{RP}render_controllers/arsenal_{n}.json',{'format_version':'1.8.0','render_controllers':{rcn:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':[{'*':True}]}}})
    ok=0
    for g_ in glob.glob(RP+'render_controllers/*.json'):
        j=lit(g_)
        if rcn not in j['render_controllers']: continue
        V=[]
        for e_ in j['render_controllers'][rcn]['part_visibility']: (k__,v_),=e_.items(); V.append({k__:'v.h>0.004' if v_ is True else v_ if v_ is False else f'v.h>0.004&&({v_})'})
        j['render_controllers'][rcn]['part_visibility']=V; ecrit(g_,j); ok=1
    assert ok,n
# ---------------------------------------------------------------- 2. CE QUI NE SERT PLUS
for n in('nappe','noyage','ecran_pix','ecran_cadre','ecran_etat','radar_mural','holo','holo_vif'):
    nu=[g for g in glob.glob(ROOT+'/src/*.js') if not g.endswith('plans.js') and re.search(r'["\']arsenal:'+n+r'["\']',open(g).read())]
    if nu and n not in('nappe','noyage'): print('encore cité :',n,[os.path.basename(x) for x in nu]); continue
    for g in (f'{BP}entities/{n}.json',f'{RP}entity/{n}.entity.json',f'{RP}render_controllers/arsenal_{n}.json'):
        if os.path.exists(g): os.remove(g)
def cites():
    t=''.join(open(g).read() for g in glob.glob(RP+'entity/*.json')+glob.glob(RP+'attachables/*.json')+glob.glob(RP+'render_controllers/*.json')+glob.glob(RP+'particles/*.json')+glob.glob(RP+'textures/*.json')); return t
T_c=cites(); n0=0
for g in glob.glob(RP+'textures/entity/arsenal/*.png'):
    k='textures/entity/arsenal/'+os.path.basename(g)[:-4]
    if f'"{k}"' not in T_c: im=Image.open(g); n0+=im.width*im.height*4; os.remove(g); print('image retirée :',os.path.basename(g))
for g in glob.glob(RP+'models/entity/*.geo.json'):
    k=lit(g)['minecraft:geometry'][0]['description']['identifier']
    if f'"{k}"' not in T_c and not any(f'"{k}"' in open(b).read() for b in glob.glob(BP+'blocks/*.json')): os.remove(g); print('modèle retiré :',os.path.basename(g))
print('images inutiles :',round(n0/1e6,1),'Mo')
for f in(f'{BP}manifest.json',f'{RP}manifest.json'):
    t=open(f).read().replace('v31','v32'); j=json.loads(t); j['header']['version']=[32,0,0]
    for m in j['modules']: m['version']=[32,0,0]
    for m in j.get('dependencies',[]):
        if 'uuid' in m: m['version']=[32,0,0]
    ecrit(f,j)
ecrit(RP+'textures/terrain_texture.json',TT); ecrit(RP+'blocks.json',BJ); ecrit(FE,EA)
