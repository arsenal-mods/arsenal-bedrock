# ================================================================ v28 : VENTILATION, CONSOLES, CŒUR CASSABLE, ASCENSEUR, PORTE BLINDÉE, OBJETS
from PIL import ImageFont, ImageFilter
for d_ in(RP,BP):
    m_=lit(d_+'manifest.json'); m_['header']['version']=[28,0,0]; m_['header']['description']=m_['header']['description'].replace('v27','v28')
    for x_ in m_['modules']: x_['version']=[28,0,0]
    for x_ in m_.get('dependencies',[]):
        if x_.get('uuid'): x_['version']=[28,0,0]
    ecrit(d_+'manifest.json',m_)
TT=lit(RP+'textures/terrain_texture.json'); BJ=lit(RP+'blocks.json'); r2=np.random.default_rng(28)
def tex_(n,im): im.convert('RGBA').save(f'{RP}textures/blocks/arsenal/{n}.png'); TT['texture_data']['arsenal_'+n]={'textures':['textures/blocks/arsenal/'+n]}
def fond_(c,s=2.2,n=32): return (np.ones((n,n,3))*np.array(c,float)+np.linspace(5,-5,n)[:,None,None]+r2.normal(0,s,(n,n,1))+r2.normal(0,s*.7,(n//4,n//4,1)).repeat(4,0).repeat(4,1))
im_=lambda a: Image.fromarray(a.clip(0,255).astype(np.uint8))
def arete(a): a[-1]*=.62; a[:,-1]*=.62; a[0]*=1.13; a[:,0]*=1.13; return a
MI_=lambda t,m='opaque',ao=True,fd=True:{'texture':'arsenal_'+t,'render_method':m,'ambient_occlusion':ao,'face_dimming':fd}
ROT_={'north':[0,0,0],'west':[0,90,0],'south':[0,180,0],'east':[0,270,0]}
def bloc28(nom,texte,geom,mats,col=True,dur=5,res=20,lum=0,comp=None,tourne=True,states=None,perms=None):
    desc={'identifier':'arsenal:'+nom,'menu_category':{'category':'construction'}}
    if tourne: desc['traits']={'minecraft:placement_direction':{'enabled_states':['minecraft:cardinal_direction'],'y_rotation_offset':180}}
    if states: desc['states']=states
    ecrit(f'{BP}blocks/{nom}.json',{'format_version':'1.21.100','minecraft:block':{'description':desc,'components':{'minecraft:geometry':geom,'minecraft:material_instances':mats,'minecraft:display_name':f'tile.arsenal:{nom}.name','minecraft:collision_box':col,'minecraft:selection_box':col,'minecraft:destructible_by_mining':{'seconds_to_destroy':dur} if dur else False,'minecraft:destructible_by_explosion':{'explosion_resistance':res} if res else False,'minecraft:light_emission':lum,'minecraft:light_dampening':0 if geom!='minecraft:geometry.full_block' else 15,'minecraft:loot':'loot_tables/arsenal/rien.json','minecraft:map_color':'#7A8088',**(comp or {})},
      'permutations':(perms or [])+([{'condition':f"q.block_state('minecraft:cardinal_direction') == '{k}'",'components':{'minecraft:transformation':{'rotation':v}}} for k,v in ROT_.items()] if tourne else [])}})
    BJ['arsenal:'+nom]={'sound':'metal'}; langue(f'tile.arsenal:{nom}.name={texte}')
F6=('north','south','east','west','up','down')
def u6(fs,u,v,w,h,mi=None): return {f:{'uv':[u,v],'uv_size':[w,h],**({'material_instance':mi} if mi else {})} for f in fs}
def pave(o,s,mi,k=2,**plus): return {'origin':o,'size':s,'uv':{**u6(('north','south'),0,0,s[0]*k,s[1]*k,mi),**u6(('east','west'),0,0,s[2]*k,s[1]*k,mi),**u6(('up','down'),0,0,s[0]*k,s[2]*k,mi),**plus.get('uv',{})},**{a:b for a,b in plus.items() if a!='uv'}}
def geob(nom,cubes,t=32): ecrit(f'{RP}models/blocks/{nom}.geo.json' if os.path.isdir(RP+'models/blocks') else GEO(nom),{'format_version':'1.16.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.'+nom,'texture_width':t,'texture_height':t,'visible_bounds_width':2,'visible_bounds_height':2,'visible_bounds_offset':[0,.5,0]},'bones':[{'name':'n','pivot':[0,0,0],'cubes':cubes}]}]})
# --- bouche d'aération : plafond percé de lames ; prise d'air dehors ; armoire à filtres ; bouton d'alerte
a=arete(fond_((150,155,152))); a[4:28,4:28]=(24,26,29)
for y in range(5,27,4): a[y:y+2,5:27]=(118,124,126); a[y+2,5:27]=(60,64,67)
for x,y in((2,2),(28,2),(2,28),(28,28)): a[y:y+2,x:x+2]=(70,72,74)
tex_('bouche',im_(a)); a=arete(fond_((150,155,152))); a[4:28:4,4:28:4]*=.6; tex_('bouche_cote',im_(a))
bloc28('bouche',"Bouche d'aération",'minecraft:geometry.full_block',{'*':MI_('bouche_cote'),'down':MI_('bouche',ao=False)},dur=6,res=30,tourne=False)
a=arete(fond_((92,102,86))); a[6:27,3:29]=(20,22,24)
for y in range(7,26,4): a[y:y+2,4:28]=(104,114,98); a[y+2,4:28]=(48,54,46)
tex_('prise_air',im_(a)); a=arete(fond_((84,94,78))); yy,xx=np.mgrid[0:32,0:32]; m=((xx+yy)//4)%2==0; a[:4][m[:4]]=(214,166,44); a[:4][~m[:4]]=(30,31,34); tex_('prise_air_toit',im_(a))
geob('prise_air',[pave([-7,0,-7],[14,12,14],'*'),pave([-8,12,-8],[16,2,16],'toit'),pave([-8,0,-8],[16,1,16],'toit')])
bloc28('prise_air',"Prise d'air",'geometry.arsenal.prise_air',{'*':MI_('prise_air'),'toit':MI_('prise_air_toit')},{'origin':[-8,0,-8],'size':[16,14,16]},dur=5,res=12)
a=arete(fond_((58,64,70),2,64)); d=None; im=im_(a); d=ImageDraw.Draw(im)
for x in(6,24,42): d.rectangle([x,8,x+15,46],fill=(206,206,196)); [d.line([x,y,x+15,y],fill=(150,150,142)) for y in range(10,46,3)]; d.rectangle([x,8,x+15,12],fill=(64,150,92)); d.rectangle([x+5,46,x+10,49],fill=(30,32,36))
d.rectangle([6,53,58,59],fill=(8,14,12)); d.rectangle([7,54,46,58],fill=(90,230,140)); tex_('filtre_face',im.resize((64,64)))
geob('filtre',[pave([-8,0,-2],[16,16,10],'cote',uv=u6(('north',),0,0,64,64,'face'))],64)
bloc28('filtre',"Filtres à air",'geometry.arsenal.filtre',{'*':MI_('metal'),'cote':MI_('metal'),'face':MI_('filtre_face',ao=False,fd=False)},{'origin':[-8,0,-2],'size':[16,16,10]},dur=0,res=0,lum=4,comp={'arsenal:filtre':{}})
im=im_(fond_((196,34,26),3)); d=ImageDraw.Draw(im); d.ellipse([3,3,28,28],fill=(238,52,38),outline=(120,16,12)); d.ellipse([8,6,20,14],fill=(255,140,120)); tex_('alerte_bouton',im)
geob('alerte',[pave([-8,0,-3],[16,10,10],'metal'),pave([-6,10,-3],[12,2,9],'jaune'),pave([-4,12,-2],[8,3,7],'bouton',uv=u6(('up',),0,0,32,32,'bouton'))])
im=im_(fond_((214,166,44),3)); d=ImageDraw.Draw(im); [d.polygon([(x,0),(x+6,0),(x-26,32),(x-32,32)],fill=(30,31,34)) for x in range(0,64,12)]; tex_('alerte_jaune',im)
bloc28('alerte',"Bouton d'alerte générale",'geometry.arsenal.alerte',{'*':MI_('metal'),'metal':MI_('metal'),'jaune':MI_('alerte_jaune'),'bouton':MI_('alerte_bouton',ao=False,fd=False)},{'origin':[-8,0,-4],'size':[16,15,12]},dur=5,res=30,lum=6,comp={'arsenal:alerte':{}})
# --- le réacteur se casse à la pioche ; le script compte les coups et ne laisse jamais disparaître le bloc
j=lit(BP+'blocks/reacteur.json'); j['minecraft:block']['components']['minecraft:destructible_by_mining']={'seconds_to_destroy':2.6}; ecrit(BP+'blocks/reacteur.json',j)
# --- huit nouvelles consoles
P28=[('DEFCON',(255,86,64)),('Électricité',(255,214,84)),('Portes et secteurs',(120,220,170)),('Air et incendie',(110,226,240)),('Communications',(190,170,255)),('Incidents',(255,170,96)),('État de la base',(120,240,130)),('Satellite',(130,190,255))]
def ecran28(i):
    n,C=P28[i]; S=4; im=Image.new('RGB',(64*S,40*S),(5,11,13)); d=ImageDraw.Draw(im); D=tuple(int(v*.36) for v in C); w=S; cx,cy=20*S,21*S; d.rectangle([2*S,2*S,62*S,38*S],outline=D,width=w); P=lambda *l:[(cx+x*S,cy+y*S) for x,y in l]
    if i==0:
        for k in range(5): d.rectangle([cx-13*S,cy+(10-k*5)*S,cx+(-3+k*4)*S,cy+(13.4-k*5)*S],fill=[(80,220,120),(150,220,90),(250,200,70),(255,140,60),(255,70,60)][k])
    if i==1: d.polygon(P((3,-14),(-9,3),(-1,3),(-4,14),(9,-4),(1,-4)),fill=C)
    if i==2: d.rectangle([cx-11*S,cy-13*S,cx-1*S,cy+13*S],fill=C); d.rectangle([cx+1*S,cy-13*S,cx+11*S,cy+13*S],fill=D); d.ellipse([cx-5*S,cy-1.5*S,cx-2*S,cy+1.5*S],fill=(5,11,13))
    if i==3:
        for k in range(3): b=k*2.0944; d.polygon([(cx+np.sin(b+t)*r*S,cy-np.cos(b+t)*r*S) for t,r in((0,2),(-.5,8),(-.15,14),(.45,13),(.5,6))],fill=C)
        d.ellipse([cx-3*S,cy-3*S,cx+3*S,cy+3*S],fill=(5,11,13),outline=C,width=w)
    if i==4: d.polygon(P((-13,-4),(-6,-4),(3,-12),(3,12),(-6,4),(-13,4)),fill=C); [d.arc([cx+(3-r)*S,cy-r*S,cx+(3+r)*S,cy+r*S],-42,42,fill=C,width=w*2) for r in(6,11)]
    if i==5: d.polygon(P((0,-14),(14,11),(-14,11)),fill=C); d.rectangle([cx-1.4*S,cy-6*S,cx+1.4*S,cy+3*S],fill=(5,11,13)); d.rectangle([cx-1.4*S,cy+5.4*S,cx+1.4*S,cy+8.2*S],fill=(5,11,13))
    if i==6: d.line(P((-14,0),(-7,0),(-3,-11),(3,11),(7,0),(14,0)),fill=C,width=w*2)
    if i==7: d.rectangle([cx-3*S,cy-4*S,cx+3*S,cy+4*S],fill=C); d.rectangle([cx-14*S,cy-3*S,cx-5*S,cy+3*S],fill=D,outline=C,width=w); d.rectangle([cx+5*S,cy-3*S,cx+14*S,cy+3*S],fill=D,outline=C,width=w); d.arc([cx-9*S,cy+3*S,cx+9*S,cy+15*S],200,340,fill=C,width=w)
    for k,l in enumerate((22,16,19,12,17)): d.rectangle([38*S,(9+k*5)*S,(38+l)*S,(11+k*5)*S],fill=D if k%2 else tuple(int(v*.7) for v in C))
    return im.resize((64,40),Image.LANCZOS)
for i in range(8): tex_(f'poste_{8+i}',ecran28(i))
j=lit(BP+'blocks/pupitre.json'); B_=j['minecraft:block']; B_['description']['states']['arsenal:poste']=list(range(16)); mod_=next(p for p in B_['permutations'] if 'arsenal:poste' in p['condition'])
for i in range(8,16):
    q=json.loads(json.dumps(mod_)); q['condition']=f"q.block_state('arsenal:poste') == {i}"; q['components']['minecraft:material_instances']['ecran']['texture']=f'arsenal_poste_{i}'; B_['permutations'].insert(0,q)
ecrit(BP+'blocks/pupitre.json',j)
ecrit(RP+'textures/terrain_texture.json',TT); ecrit(RP+'blocks.json',BJ)
# --- cabine d'ascenseur : quatre parois qui montent du sol, des lumières qui défilent, puis les parois redescendent
def tuile(l,n=64):
    im=Image.new('RGBA',(256,256),(0,0,0,0))
    for (x,y),t in l: im.paste(t,(x,y))
    return im
def paroi():
    im=im_(fond_((104,112,120),2,64)).convert('RGBA'); d=ImageDraw.Draw(im)
    for x in(0,21,42,63): d.line([x,0,x,63],fill=(62,68,74))
    for y in range(6,64,14): [d.rectangle([x+3,y,x+4,y+1],fill=(58,62,68)) for x in(0,21,42)]
    d.rectangle([0,56,63,63],fill=(44,48,53)); return im
hz=Image.new('RGBA',(64,16)); 
for x in range(64):
    for y in range(16): hz.putpixel((x,y),((226,172,44,255) if ((x+y)//8)%2 else (32,33,36,255)))
T_=tuile([((0,0),paroi()),((64,0),tx('dalle_0').resize((64,64),0)),((0,64),hz),((0,96),Image.new('RGBA',(32,32),(190,235,255,70))),((64,64),tx('plafond_0').resize((64,64),0)),((64,128),Image.new('RGBA',(64,64),(236,250,255,60)))])
T_.save(RP+'textures/entity/arsenal/cabine.png'); UV=lambda x,y,w,h:{'uv':[x+.05,y+.05],'uv_size':[w-.1,h-.1]}
def cube_(o,s,u,**k): return {'origin':o,'size':s,'uv':{f:k.get(f,u) for f in F6}}
PA,DA_,HZ,LU,PL_,TU=UV(0,0,64,64),UV(64,0,64,64),UV(0,64,64,16),UV(0,96,32,32),UV(64,64,64,64),UV(64,128,64,64)
W=21; os_=[{'name':'racine','pivot':[0,0,0]},{'name':'sol','parent':'racine','pivot':[0,0,0],'cubes':[cube_([-W,0,-W],[2*W,1,2*W],HZ,up=DA_)]},
 {'name':'murs','parent':'racine','pivot':[0,0,0],'cubes':[cube_([-W,0,-W],[2*W,46,2],PA),cube_([-W,0,W-2],[2*W,46,2],PA),cube_([-W,0,-W+2],[2,46,2*W-4],PA),cube_([W-2,0,-W+2],[2,46,2*W-4],PA)]},
 {'name':'toit','parent':'murs','pivot':[0,46,0],'cubes':[cube_([-W,46,-W],[2*W,2,2*W],PL_)]},{'name':'lampe_toit','parent':'murs','pivot':[0,45,0],'cubes':[cube_([-8,45.2,-8],[16,1,16],TU)]}]
for k in range(4): os_.append({'name':f'lampe_{k}','parent':'murs','pivot':[0,0,0],'cubes':[cube_([a*(W-2.6)-(0 if a<0 else .0)-(.3 if a>0 else 0),0,-13],[.3,1.6,26],LU) for a in(-1,1)]+[cube_([-13,0,a*(W-2.6)-(.3 if a>0 else 0)],[26,1.6,.3],LU) for a in(-1,1)]})
geo_('cabine',os_,256,256,(4,5)); an={'murs':{'scale':[1.0,"math.max(0.02,v.h)",1.0]},'racine':{'position':["v.v*math.sin(q.life_time*2600.0)*0.12",0.0,"v.v*math.sin(q.life_time*2100.0)*0.12"]}}
for k in range(4): an[f'lampe_{k}']={'position':[0.0,f"math.mod(v.d+{k*12}.0+4800.0,48.0)-1.0",0.0],'scale':"v.v>0.05?1.0:0.0"}
entite_('cabine','cabine',{'loop':True,'bones':an},pre=["v.h=math.clamp((v.h??0.0)+(q.property('arsenal:ouvre')>0.5?-2.4:2.4)*q.delta_time,0.0,1.0);","v.v=math.clamp((v.v??0.0)+(q.property('arsenal:sens')!=0&&v.h>0.95?1.6:-3.0)*q.delta_time,0.0,1.0);","v.d=math.mod((v.d??0.0)+q.property('arsenal:sens')*v.v*190.0*q.delta_time,48.0);"],props={'ouvre':(0,1,0),'sens':(-1,1,0)},mats=[{'*':'Material.default'},{'lampe_*':'Material.eclat'}])
# --- porte blindée du bunker : deux vantaux épais, des verrous qui sortent, un cadre d'acier
def vantail():
    im=im_(fond_((74,80,84),2.4,64)).convert('RGBA'); d=ImageDraw.Draw(im); d.rectangle([0,0,63,63],outline=(40,43,46),width=2); d.rectangle([6,6,57,42],outline=(50,54,58),width=2); d.rectangle([8,8,55,40],fill=(88,95,100)); d.line([8,24,55,24],fill=(58,62,66),width=2)
    for x in range(10,56,11): [d.ellipse([x,y,x+3,y+3],fill=(150,156,160)) for y in(11,34)]
    im.paste(hz.crop((0,0,60,12)),(2,48)); return im
T_=tuile([((0,0),vantail()),((64,0),im_(fond_((52,56,60),2,64)).convert('RGBA')),((0,64),hz),((0,96),Image.new('RGBA',(32,32),(255,70,50,60))),((32,96),Image.new('RGBA',(32,32),(90,255,140,60))),((128,0),im_(fond_((150,156,160),2,64)).convert('RGBA'))]); T_.save(RP+'textures/entity/arsenal/porte_blindee.png')
VA,SO_,RO,VE,AC=UV(0,0,64,64),UV(64,0,64,64),UV(0,96,32,32),UV(32,96,32,32),UV(128,0,64,64)
os_=[{'name':'racine','pivot':[0,0,0]},{'name':'cadre','parent':'racine','pivot':[0,0,0],'cubes':[cube_([-28,48,-9],[56,5,18],HZ),cube_([-29,0,-9],[4.6,53,18],SO_),cube_([24.4,0,-9],[4.6,53,18],SO_)]}]
for n,sg in(('g',-1),('d',1)):
    x0=0 if sg>0 else -24; os_.append({'name':'vantail_'+n,'parent':'racine','pivot':[0,0,0],'cubes':[cube_([x0,0,-5],[24,48,10],SO_,north=VA,south=VA),cube_([x0+(2 if sg>0 else 14),19,-6.4],[8,8,12.8],AC)]})
    os_.append({'name':'verrou_'+n,'parent':'vantail_'+n,'pivot':[0,0,0],'cubes':[cube_([x0+(-3 if sg>0 else 21),y,-2],[6,4,4],AC) for y in(9,34)]})
os_+=[{'name':'lampe_r','parent':'cadre','pivot':[0,0,0],'cubes':[cube_([-4,49.4,-9.6],[8,2.4,19.2],RO)]},{'name':'lampe_v','parent':'cadre','pivot':[0,0,0],'cubes':[cube_([-4,49.4,-9.6],[8,2.4,19.2],VE)]}]
geo_('porte_blindee',os_,256,256,(6,5))
g_o="math.clamp((v.o-0.28)/0.72,0.0,1.0)"
entite_('porte_blindee','porte_blindee',{'loop':True,'bones':{'racine':{'rotation':[0.0,"q.property('arsenal:face')*90.0",0.0]},'vantail_g':{'position':["v.s*-22.5","v.o>0.0&&v.o<1.0?math.sin(q.life_time*2400.0)*0.15:0.0",0.0]},'vantail_d':{'position':["v.s*22.5","v.o>0.0&&v.o<1.0?math.sin(q.life_time*2100.0)*0.15:0.0",0.0]},'verrou_g':{'position':["math.clamp(v.o*4.0,0.0,1.0)*-5.0",0.0,0.0]},'verrou_d':{'position':["math.clamp(v.o*4.0,0.0,1.0)*5.0",0.0,0.0]}}},
 pre=["v.o=math.clamp((v.o??q.property('arsenal:ouvert'))+(q.property('arsenal:ouvert')>0.5?0.95:-0.95)*q.delta_time,0.0,1.0);",f"v.g={g_o};","v.s=v.g*v.g*(3.0-2.0*v.g);"],props={'ouvert':(0,1,0),'face':(0,3,0),'verrou':(0,1,0)},vis=[{'*':True},{'lampe_r':"q.property('arsenal:verrou')>0||q.property('arsenal:ouvert')<1"},{'lampe_v':"q.property('arsenal:verrou')<1&&q.property('arsenal:ouvert')>0"}],mats=[{'*':'Material.default'},{'lampe_*':'Material.eclat'}])
# --- bloc invisible mais solide derrière les vantaux : se perce comme une porte
j=lit(BP+'blocks/calage.json'); j['minecraft:block']['description']['identifier']='arsenal:blindage_porte'; c_=j['minecraft:block']['components']; c_['minecraft:display_name']='tile.arsenal:blindage_porte.name'; c_['minecraft:destructible_by_mining']={'seconds_to_destroy':22}; c_['minecraft:destructible_by_explosion']={'explosion_resistance':90}; ecrit(BP+'blocks/blindage_porte.json',j); BJ['arsenal:blindage_porte']={'sound':'metal'}; ecrit(RP+'blocks.json',BJ); langue('tile.arsenal:blindage_porte.name=Porte blindée')
ecrit(FE,EA)
# --- objets : extincteur, cartouche de filtre, télécommande orbitale
IT=lit(RP+'textures/item_texture.json')
def objet28(nom,texte,pile,dessin):
    S=4; im=Image.new('RGBA',(64*S,64*S),(0,0,0,0)); d=ImageDraw.Draw(im); dessin(d,S); m=im.split()[3].filter(ImageFilter.MaxFilter(9)); f=Image.new('RGBA',im.size,(18,20,24,255)); f.putalpha(m); f.alpha_composite(im); f=f.resize((64,64),Image.LANCZOS); f.save(f'{RP}textures/items/arsenal/{nom}.png')
    IT['texture_data']['arsenal_'+nom]={'textures':'textures/items/arsenal/'+nom}
    ecrit(f'{BP}items/{nom}.json',{'format_version':'1.21.100','minecraft:item':{'description':{'identifier':'arsenal:'+nom,'menu_category':{'category':'equipment'}},'components':{'minecraft:icon':'arsenal_'+nom,'minecraft:max_stack_size':pile,'minecraft:display_name':{'value':'item.arsenal:'+nom},'minecraft:hand_equipped':True,'minecraft:can_destroy_in_creative':False}}}); langue(f'item.arsenal:{nom}={texte}')
def d_ext(d,S):
    R=lambda x0,y0,x1,y1,c,r=2: d.rounded_rectangle([x0*S,y0*S,x1*S,y1*S],r*S,fill=c)
    R(20,20,42,60,(196,34,28),6); R(22,22,27,58,(232,84,70),2); R(37,22,41,58,(140,20,18),2); R(21,34,41,46,(236,232,220),0); R(24,37,38,39,(40,42,46),0); R(24,41,34,43,(120,122,126),0); R(27,12,35,20,(150,156,162),1); R(22,7,44,12,(44,47,52),1); R(24,3,40,7,(196,34,28),1)
    d.arc([36*S,10*S,58*S,40*S],-90,95,fill=(34,36,40),width=4*S); R(43,36,51,50,(34,36,40),2); R(41,48,53,54,(70,74,80),1)
def d_fil(d,S):
    d.rounded_rectangle([12*S,8*S,52*S,56*S],4*S,fill=(222,220,208)); 
    for y in range(12,54,4): d.line([12*S,y*S,52*S,y*S],fill=(168,166,154),width=S)
    d.rectangle([12*S,8*S,52*S,15*S],fill=(58,148,88)); d.rectangle([12*S,49*S,52*S,56*S],fill=(58,148,88)); d.rectangle([12*S,8*S,17*S,56*S],fill=(255,255,255,70)); d.ellipse([24*S,26*S,40*S,42*S],fill=(44,48,52)); d.ellipse([28*S,30*S,36*S,38*S],fill=(110,226,240))
def d_orb(d,S):
    d.rounded_rectangle([16*S,18*S,48*S,60*S],5*S,fill=(52,56,62)); d.rounded_rectangle([19*S,21*S,45*S,37*S],2*S,fill=(8,18,20)); d.ellipse([26*S,23*S,38*S,35*S],outline=(255,120,60),width=S*2); d.line([32*S,21*S,32*S,37*S],fill=(255,120,60),width=S); d.line([24*S,29*S,40*S,29*S],fill=(255,120,60),width=S)
    d.ellipse([24*S,41*S,40*S,57*S],fill=(190,30,24)); d.ellipse([27*S,43*S,36*S,49*S],fill=(255,120,100)); d.rectangle([40*S,4*S,43*S,18*S],fill=(150,156,162)); d.ellipse([38*S,2*S,45*S,9*S],fill=(255,120,60))
objet28('extincteur','Extincteur',1,d_ext); objet28('cartouche_filtre','Cartouche de filtre à air',16,d_fil); objet28('telecommande_orbitale','Télécommande orbitale (essai)',1,d_orb)
ecrit(RP+'textures/item_texture.json',IT)
def recette(nom,n,ing): ecrit(f'{BP}recipes/{nom}.json',{'format_version':'1.21.0','minecraft:recipe_shapeless':{'description':{'identifier':'arsenal:'+nom},'tags':['crafting_table'],'ingredients':[{'item':i,'count':c} for i,c in ing],'unlock':[{'item':ing[0][0]}],'result':{'item':'arsenal:'+nom,'count':n}}})
recette('extincteur',1,[('minecraft:iron_ingot',3),('minecraft:water_bucket',1),('minecraft:red_dye',1)]); recette('cartouche_filtre',2,[('minecraft:charcoal',2),('minecraft:paper',4),('minecraft:iron_ingot',1)])
f=BP+'item_catalog/crafting_item_catalog.json'; j=lit(f); g=next(g for c in j['minecraft:crafting_items_catalog']['categories'] for g in c['groups'] if any('outil' in str(i) for i in g['items'])); g['items']+=['arsenal:extincteur','arsenal:cartouche_filtre','arsenal:telecommande_orbitale']; ecrit(f,j)
