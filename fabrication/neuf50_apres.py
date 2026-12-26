# ================================================================ v50 : la consigne en haut de l'écran, et le rayon doré qui montre où aller
def _p50():
    import math
    from PIL import ImageDraw, ImageFilter
    j=json.loads(open(BP+'entities/temoin.json').read().replace('"arsenal:temoin"','"arsenal:consigne"')); c=j['minecraft:entity']['components']
    c['minecraft:health']={'value':100,'max':100}; c['minecraft:boss']={'hud_range':55,'should_darken_sky':False}; c['minecraft:nameable']={'always_show':False,'allow_name_tag_renaming':False}; c.pop('minecraft:persistent',None); c.pop('minecraft:conditional_bandwidth_optimization',None); ecrit(BP+'entities/consigne.json',j)
    j=json.loads(open(RP+'entity/temoin.entity.json').read().replace('"arsenal:temoin"','"arsenal:consigne"')); d=j['minecraft:client_entity']['description']; d['geometry']={'default':'geometry.arsenal.consigne'}; d.pop('animations',None); d['scripts']={'should_update_bones_and_effects_offscreen':'0.0'}; ecrit(RP+'entity/consigne.entity.json',j)
    ecrit(RP+'models/entity/consigne.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':'geometry.arsenal.consigne','texture_width':16,'texture_height':16,'visible_bounds_width':1,'visible_bounds_height':1,'visible_bounds_offset':[0,0,0]},'bones':[{'name':'racine','pivot':[0,0,0]}]}]})
    # texture : à gauche un chevron net qui pointe vers le bas, à droite un rayon doux
    k=4; im=Image.new('RGBA',(64*k*2,64*k),(0,0,0,0)); g=ImageDraw.Draw(im); L=64*k
    def che(y,ep,al): g.polygon([(L*.16,L*y),(L*.5,L*(y+.30)),(L*.84,L*y),(L*.84,L*(y+ep)),(L*.5,L*(y+.30+ep)),(L*.16,L*(y+ep))],fill=(255,255,255,al))
    che(.12,.17,150); che(.40,.21,255)
    a=np.asarray(im.resize((128,64),Image.LANCZOS)).copy(); y,x=np.mgrid[0:64,0:64]; u=np.abs(x-31.5)/32.; v=y/63.; f=np.clip(np.exp(-(u/.16)**2)+.35*np.exp(-(u/.5)**2),0,1)*np.clip(v*1.15,0,1)**.8*(1-np.clip((v-.93)/.07,0,1)*.4); a[:,64:,:3]=255; a[:,64:,3]=(f*255).astype(np.uint8); Image.fromarray(a,'RGBA').save(RP+'textures/particle/guide.png')
    def part(n,uv,sz,face,off,col,vie):
        ecrit(RP+f'particles/{n}.json',{'format_version':'1.10.0','particle_effect':{'description':{'identifier':'arsenal:'+n,'basic_render_parameters':{'material':'particles_blend','texture':'textures/particle/guide'}},'components':{'minecraft:emitter_rate_instant':{'num_particles':1},'minecraft:emitter_lifetime_once':{'active_time':.05},'minecraft:emitter_shape_point':{'offset':off},'minecraft:particle_initial_speed':0,'minecraft:particle_lifetime_expression':{'max_lifetime':vie},'minecraft:particle_appearance_billboard':{'size':sz,'facing_camera_mode':face,'uv':{'texture_width':128,'texture_height':64,'uv':uv,'uv_size':[64,64]}},'minecraft:particle_appearance_tinting':{'color':col}}}})
    F='math.sin(math.min(1.0,variable.particle_age/variable.particle_lifetime)*180.0)'  # entre et sort en douceur : les passages se recouvrent
    part('guide',[0,0],['variable.taille*0.62','variable.taille*0.62'],'rotate_xyz',[0,0,0],[1,.78,.22,f'0.95*{F}'],.62)
    part('rayon_guide',[64,0],['0.16+variable.taille*0.16','variable.haut'],'lookat_y',[0,'variable.haut',0],[1,.80,.30,f'0.5*{F}'],.62)
    for _p in(BP,RP):
        for _l in('fr_FR','en_US'):
            _f=_p+f'texts/{_l}.lang'
            if os.path.exists(_f):
                _x=open(_f,encoding='utf-8').read()
                if 'entity.arsenal:consigne.name' not in _x: open(_f,'w',encoding='utf-8').write(_x.rstrip('\n')+'\nentity.arsenal:consigne.name=Consigne\n')
    print('v50 : consigne et repère')
_p50()
