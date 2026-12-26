# ================================================================ BLOCS DE SOUDURE : un bloc remis en place arrive brûlant, puis refroidit
from PIL import ImageDraw
def bloc(nom,texte,lumiere,im):
    im.save(f'{RP}textures/blocks/arsenal/{nom}.png'); f=RP+'textures/terrain_texture.json'; t=lit(f); t['texture_data']['arsenal_'+nom]={'textures':['textures/blocks/arsenal/'+nom]}; ecrit(f,t)
    f=RP+'blocks.json'; b=lit(f); b['arsenal:'+nom]={'sound':'metal'}; ecrit(f,b)
    ecrit(f'{BP}blocks/{nom}.json',{'format_version':'1.21.100','minecraft:block':{'description':{'identifier':'arsenal:'+nom,'menu_category':{'category':'none'}},'components':{'minecraft:geometry':'minecraft:geometry.full_block','minecraft:material_instances':{'*':{'texture':'arsenal_'+nom,'render_method':'opaque','ambient_occlusion':False,'face_dimming':False}},'minecraft:display_name':f'tile.arsenal:{nom}.name','minecraft:destructible_by_mining':{'seconds_to_destroy':3},'minecraft:destructible_by_explosion':{'explosion_resistance':20},'minecraft:loot':'loot_tables/arsenal/rien.json','minecraft:map_color':'#D9642B','minecraft:light_emission':lumiere}}})
    langue(f'tile.arsenal:{nom}.name={texte}')
def langue(l):
    for d in(RP,BP):
        for f in glob.glob(d+'texts/*.lang'): open(f,'a').write(l+'\n')
rg=np.random.default_rng(11); g_=lambda c,s:Image.fromarray((np.array(c)+rg.normal(0,s,(32,32,1))+rg.normal(0,s*.8,(8,8,1)).repeat(4,0).repeat(4,1)).clip(0,255).astype(np.uint8))
bloc('bloc_chaud','Métal en fusion',12,g_((255,112,36),16)); bloc('bloc_tiede','Métal qui refroidit',5,g_((122,50,34),13))
# ================================================================ ENTITÉS DU CHANTIER ET DE LA RÉPARATION
BASE_E=lit(BP+'entities/drone_cam.json')
def entite_(nom,geo,anim,pre=(),scale='1',props=None,vis=None,mats=None,tex=None):
    j=json.loads(json.dumps(BASE_E)); d=j['minecraft:entity']['description']; d['identifier']='arsenal:'+nom; d['properties']={'arsenal:'+k:{'type':'int','range':[a,b],'default':c,'client_sync':True} for k,(a,b,c) in (props or {}).items()}
    if not d['properties']: d.pop('properties')
    ecrit(f'{BP}entities/{nom}.json',j); k='animation.arsenal.entite.'+nom; EA['animations'][k]=anim; rc='controller.render.arsenal.'+nom
    ecrit(f'{RP}render_controllers/arsenal_{nom}.json',{'format_version':'1.8.0','render_controllers':{rc:{'geometry':'Geometry.default','materials':mats or [{'*':'Material.default'}],'textures':['Texture.default'],'part_visibility':vis or [{'*':True}]}}})
    ecrit(f'{RP}entity/{nom}.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':'arsenal:'+nom,'materials':{'default':'entity_alphatest','eclat':'entity_emissive_alpha'},'textures':{'default':'textures/entity/arsenal/'+(tex or geo)},'geometry':{'default':'geometry.arsenal.'+geo},'animations':{'vie':k},'scripts':{'animate':['vie'],'scale':scale,**({'pre_animation':list(pre)} if pre else {})},'render_controllers':[rc]}}})
    langue(f'entity.arsenal:{nom}.name={nom}')
def geo_(nom,bones,w,h,bornes): ecrit(GEO(nom),{'format_version':'1.16.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.'+nom,'texture_width':w,'texture_height':h,'visible_bounds_width':bornes[0],'visible_bounds_height':bornes[1],'visible_bounds_offset':[0,1,0]},'bones':bones}]})
tx=lambda n:Image.open(f'{RP}textures/blocks/arsenal/{n}.png').convert('RGBA').resize((32,32),0)
# --- drone soudeur : le petit quadricoptère, sans sa charge
entite_('soudeur','vol_fpv',{'loop':True,'bones':{'racine':{'rotation':["math.clamp(q.modified_move_speed*26.0,0.0,24.0)+math.sin(q.life_time*170.0)*2.0",0.0,"math.sin(q.life_time*130.0)*3.0"],'position':[0.0,"math.sin(q.life_time*160.0)*0.4",0.0],'scale':"math.min(1.0,q.life_time*3.0)"},**{f'h{k}':{'rotation':[0.0,f"q.life_time*{2300 if k%2 else -2300}.0",0.0]} for k in(1,2,3,4)}}},scale='0.95',vis=[{'*':True},{'bobine':False}])
# --- plateforme de forage : une seule pièce qui descend, dalle, poutres, balises
im=Image.new('RGBA',(512,1024),(0,0,0,0)); dalle,lum,metal=tx('dalle_0'),tx('dalle_lum_0'),tx('metal')
for x in range(11):
    for z in range(7): im.paste(lum if x%4==1 and z%4==1 else dalle,(x*32,z*32))
    for z in range(11): im.paste(lum if x%4==1 and z%4==1 else dalle,(x*32,224+z*32))
b_=Image.new('RGBA',(352,32)); d_=ImageDraw.Draw(b_)
for x in range(352):
    for y in range(32): b_.putpixel((x,y),((226,172,44,255) if ((x+y)//16)%2 else (32,33,36,255)))
im.paste(b_,(0,576)); im.paste(metal.resize((64,64),0),(0,608)); im.paste(Image.new('RGBA',(32,32),(255,244,214,60)),(64,608)); im.save(RP+'textures/entity/arsenal/plateforme.png')
uv=lambda x,y,w,h:{'uv':[x+.04,y+.04],'uv_size':[w-.08,h-.08]}; ME,LA,BA=uv(0,608,64,64),uv(64,608,32,32),lambda n:uv(0,576,n,20)
pav=lambda o,s,**f:{'origin':o,'size':s,'uv':{k:(f.get(k) or ME) for k in('north','south','east','west','up','down')}}
def plat(nom,nx,nz,tx_,tz_,u):
    X,Z_=nx*tx_*16/2,nz*tz_*16/2; c=[pav([-X+i*tx_*16,-16,-Z_+j*tz_*16],[tx_*16,16,tz_*16],up=u,down=u) for i in range(nx) for j in range(nz)]
    for s in(-1,1):
        c+=[pav([-X+i*tx_*16,-18,s*Z_-(8 if s>0 else 0)],[tx_*16,21,8],north=BA(tx_*32),south=BA(tx_*32),up=BA(tx_*32)) for i in range(nx)]; c+=[pav([s*X-(8 if s>0 else 0),-18,-Z_+8+j*(2*Z_-16)/nz],[8,21,(2*Z_-16)/nz],east=BA(tz_*32),west=BA(tz_*32),up=BA(tz_*32)) for j in range(nz)]
    for k in range(5): z=-Z_+20+k*(2*Z_-40)/4; c.append(pav([-X+6,-30,z-5],[2*X-12,14,10]))
    for a in(-1,1):
        for b in(-1,1): c.append(pav([a*(X-12)-5,0,b*(Z_-12)-5],[10,40,10]))
    l=[{'origin':[a*(X-12)-7,40,b*(Z_-12)-7],'size':[14,8,14],'uv':{f:LA for f in('north','south','east','west','up','down')}} for a in(-1,1) for b in(-1,1)]
    return [{'name':nom,'parent':'racine','pivot':[0,0,0],'cubes':c},{'name':'lampe_'+nom,'parent':'racine','pivot':[0,0,0],'cubes':l}]
geo_('plateforme',[{'name':'racine','pivot':[0,0,0]},*plat('grande',2,3,11,7,uv(0,0,352,224)),*plat('petite',1,1,11,11,uv(0,224,352,352))],512,1024,(30,12))
entite_('plateforme','plateforme',{'loop':True,'bones':{'racine':{'position':["math.sin(q.life_time*2300.0)*0.25","math.sin(q.life_time*1900.0)*0.2",0.0]}}},props={'taille':(0,1,0)},vis=[{'*':True},{'grande':"q.property('arsenal:taille')>0"},{'lampe_grande':"q.property('arsenal:taille')>0"},{'petite':"q.property('arsenal:taille')<1"},{'lampe_petite':"q.property('arsenal:taille')<1"}],mats=[{'*':'Material.default'},{'lampe_*':'Material.eclat'}])
# --- module : la caisse tombe, plante ses quatre pieds, et disparaît quand le sol s'ouvre
im=Image.new('RGBA',(128,64),(0,0,0,0)); im.paste(tx('caisse').resize((64,64),0),(0,0)); im.paste(b_.crop((0,0,64,32)),(64,0)); im.paste(metal,(64,32)); im.paste(Image.new('RGBA',(16,16),(255,120,60,60)),(96,32)); im.save(RP+'textures/entity/arsenal/module_pose.png')
CA,BD,MT,LP=uv(0,0,64,64),uv(64,0,64,16),uv(64,32,32,32),uv(96,32,16,16); toutes=lambda u:{f:u for f in('north','south','east','west','up','down')}
bo=[{'name':'racine','pivot':[0,0,0]},{'name':'corps','parent':'racine','pivot':[0,8,0],'cubes':[{'origin':[-14,8,-14],'size':[28,26,28],'uv':toutes(CA)},{'origin':[-15,6,-15],'size':[30,3,30],'uv':toutes(BD)},{'origin':[-15,33,-15],'size':[30,3,30],'uv':toutes(BD)}]},{'name':'lampe','parent':'racine','pivot':[0,36,0],'cubes':[{'origin':[-3,36,-3],'size':[6,5,6],'uv':toutes(LP)}]}]
an={'racine':{'position':[0.0,"q.life_time<0.35?200.0*(1.0-math.pow(q.life_time/0.35,2.0)):math.abs(math.exp(-(q.life_time-0.35)*7.0)*math.sin((q.life_time-0.35)*900.0))*2.4",0.0]},'lampe':{'scale':"math.sin(q.life_time*720.0)>0.0?1.0:0.35"}}
for k,(a,b) in enumerate(((-1,-1),(1,-1),(-1,1),(1,1))):
    t=.8+k*.2; bo.append({'name':f'pied_{k}','parent':'racine','pivot':[a*14,14,b*14],'cubes':[{'origin':[a*14+(0 if a>0 else -14),11,b*14-2],'size':[14,4,4],'uv':toutes(MT)},{'origin':[a*26-3,0,b*14-3],'size':[6,14,6],'uv':toutes(MT)},{'origin':[a*26-5,-1,b*14-5],'size':[10,3,10],'uv':toutes(BD)}]})
    an[f'pied_{k}']={'position':[f"{-a*14}.0*(1.0-math.clamp((q.life_time-{t-.12:.2f})*12.0,0.0,1.0))" if a>0 else f"{14}.0*(1.0-math.clamp((q.life_time-{t-.12:.2f})*12.0,0.0,1.0))",f"12.0*(1.0-math.clamp((q.life_time-{t:.2f})*14.0,0.0,1.0))",0.0]}
geo_('module_pose',bo,128,64,(6,18)); entite_('module_pose','module_pose',{'loop':True,'bones':an},mats=[{'*':'Material.default'},{'lampe':'Material.eclat'}],vis=[{'*':True}])
ecrit(FE,EA)
# ================================================================ SCRIPTS, CONTRÔLES, ARCHIVE
for f in glob.glob(BP+'scripts/*.js'): os.remove(f)
for f in glob.glob(ROOT+'/src/*.js'): shutil.copy(f,BP+'scripts/'+os.path.basename(f))
for f in glob.glob(BP+'scripts/*.js'):
    for a_,c_ in re.findall(r'from "\./([a-z0-9_]+\.js)"|import "\./([a-z0-9_]+\.js)"',open(f).read()): assert os.path.exists(BP+'scripts/'+(a_ or c_)),('module manquant',f,a_ or c_)
ids_=lambda d,k:[lit(f)[k]['description']['identifier'] for f in glob.glob(d)]
E1,A1=ids_(RP+'entity/*.json','minecraft:client_entity'),ids_(RP+'attachables/*.json','minecraft:attachable'); assert not set(E1)&set(A1) and len(E1)==len(set(E1)),'nom partagé'
B1=ids_(BP+'entities/*.json','minecraft:entity'); assert set(B1)-{'minecraft:player'}<=set(E1),set(B1)-set(E1)
exec(open(ROOT+'/neuf34_fin.py').read())
zp=ROOT+'/Arsenal_v53.mcaddon'
if os.path.exists(zp): os.remove(zp)
with zipfile.ZipFile(zp,'w',zipfile.ZIP_DEFLATED) as zf:
    for base,_,files in os.walk(OUT):
        for f in files: zf.write(os.path.join(base,f),os.path.relpath(os.path.join(base,f),OUT))
print('v36 :',os.path.getsize(zp)//1024,'Ko,',len(B1),'entités')
