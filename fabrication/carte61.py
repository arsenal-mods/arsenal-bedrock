#!/usr/bin/env python3
"""Écran de la carte des pays : une simple table sombre et le cadre de la case choisie ; tout le reste est dessiné en jeu par des particules."""
import json, os
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RP = R + '/pack/Arsenal_RP/'; BP = R + '/pack/Arsenal_BP/'
CARTE = [-30, -16.2, 60, 33]  # gauche, bas, largeur, hauteur, en unités de l'écran (64 x 36, un seizième de bloc)
LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-'
# police de points 5 x 7 (+ jambage), colonne par colonne, bit 0 en haut
POLICE = dict(zip(LETTRES, [bytes.fromhex(h) for h in '''7e1111117e 7f49494936 3e41414122 7f4141221c 7f49494941 7f09090101 3e41415132 7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f0204027f
7f0408107f 3e4141413e 7f09090906 3e4151215e 7f09192946 4649494931 01017f0101 3f4040403f 1f2040201f 7f2018207f 6314081463 0304780403 6151494543
2054545478 7f48444438 3844444420 384444487f 3854545418 087e090102 0814545 4 7f08040478 00447d4000 2040443d00 007f102844 00417f4000 7c04180478
7c08040478 3844444438 7c14141408 081414187c 7c08040408 4854545420 043f444020 3c4040207c 1c2040201c 3c4030403c 4428102844 0c5050503c 4464544c44
3e5149453e 00427f4000 4261514946 2141454b31 1814127f10 2745454539 3c4a494930 0171090503 3649494936 064949291e 0808080808'''.replace('0814545 4', '085454543c').split()]))
def icones():
    """16 cases de 64 px par rangée, dessinées sur une grille de 16 points : 0 plein, 1 à 8 flèche (nord puis sens horaire), 9 base, 10 capitale, 11 assaut, 12 membre, puis les lettres"""
    im = Image.new('RGBA', (1024, 512)); N = (12, 13, 14, 255); W = (255, 255, 255, 255)
    def case(n, pts, col=W):
        g = Image.new('RGBA', (16, 16)); px = g.load()
        for x, y in pts:
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    if 0 <= x + a < 16 and 0 <= y + b < 16: px[x + a, y + b] = N
        for x, y in pts: px[x, y] = col
        im.paste(g.resize((64, 64), 0), (n % 16 * 64, n // 16 * 64))
    ImageDraw.Draw(im).rectangle((0, 0, 63, 63), fill=W)
    droit = [(x, y) for y in range(3, 13) for x in range(16) if abs(x - 7.5) <= (y - 2) * .5 and not (y > 9 and abs(x - 7.5) < (y - 9) * 1.2)]
    biais = [(x, y) for y in range(3, 13) for x in range(3, 13) if x - y >= -1 + (0 if x + y > 0 else 0) and not (x < 7 and y > 5)] ; biais = [(x, y) for x, y in biais if x + (12 - y) >= 6]
    tour = lambda l, k: l if k == 0 else tour([(15 - y, x) for x, y in l], k - 1)
    for k in range(4): case(1 + 2 * k, tour(droit, k)); case(2 + 2 * k, tour(biais, k))
    case(9, [(x, y) for x in range(4, 12) for y in range(4, 12) if x in (4, 5, 10, 11) or y in (4, 5, 10, 11)])
    case(10, [(x, y) for x in range(3, 13) for y in range(3, 13) if x in (3, 12) or y in (3, 12) or (6 <= x <= 9 and 6 <= y <= 9)])
    case(11, [(x, y) for x in range(2, 14) for y in range(2, 14) if abs(x - y) <= 1 or abs(x + y - 15) <= 1])
    case(12, [(x, y) for x in range(6, 10) for y in range(6, 10)])
    for n, c in enumerate(LETTRES): case(13 + n, [(x * 2 + 3 + a, y * 2 + 1 + b) for x, col in enumerate(POLICE[c]) for y in range(7) if col >> y & 1 for a in (0, 1) for b in (0, 1)])
    n = 13 + len(LETTRES)  # gisements : pétrole, métal, titane
    case(n, [(x, y) for x in range(16) for y in range(2, 14) if (abs(x - 7.5) <= (y - 1) * .45 if y < 8 else (x - 7.5) ** 2 + (y - 9) ** 2 <= 17)])
    case(n + 1, [(x, y) for x in range(2, 14) for y in range(5, 12) if abs(x - 7.5) <= 2.5 + (y - 5) * .6])
    case(n + 2, [(x, y) for x in range(2, 14) for y in range(2, 14) if abs(x - 7.5) + abs(y - 7.5) <= 6])
    return im
def js(f, o): json.dump(o, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__':
    T = RP + 'textures/entity/arsenal/'
    im = Image.new('RGBA', (64, 64)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 15, 15), fill=(9, 10, 10, 255)); d.rectangle((16, 0, 31, 15), fill=(44, 45, 42, 255)); d.rectangle((32, 0, 47, 15), fill=(23, 24, 23, 255))
    for i, c in enumerate(((214, 212, 200), (120, 168, 104), (186, 82, 66))): d.rectangle((i * 16, 16, i * 16 + 15, 31), fill=c + (255,))
    im.save(T + 'ecran_carte.png'); js(T + 'ecran_carte.texture_set.json', {"format_version": "1.16.100", "minecraft:texture_set": {"color": "ecran_carte", "metalness_emissive_roughness": [0, 255, 255]}})
    for f in ('ecran_carte_en.png', 'ecran_carte_en.texture_set.json'):
        if os.path.exists(T + f): os.remove(T + f)
    icones().save(RP + 'textures/particle/arsenal_carte.png')
    cube = lambda x, y, z, w, h, u, v: {"origin": [x, y, z], "size": [w, h, 0], "uv": {"north": {"uv": [u + 4, v + 4], "uv_size": [8, 8]}}}
    x, y, w, h = CARTE; bones = [{"name": "droit", "pivot": [0, 0, 0]}, {"name": "racine", "parent": "droit", "pivot": [0, 0, 0], "cubes": [cube(-130, -85, .4, 260, 170, 0, 0), cube(x - .22, y - .22, .1, w + .44, h + .44, 16, 0), cube(x, y, 0, w, h, 32, 0)]}]
    an = {"racine": {"rotation": ["0.0", "0.0", "0.0"]}}
    pos = ["v.cx", "v.cy", "0.0"]  # calculés dans pre_animation : le cadre glisse au lieu de sauter
    # cadre de la case choisie : un trait sombre dessous, un trait clair dessus ; trois couleurs, trois échelles
    for z, c in enumerate((3, 1.5, .75)):
        for k in range(3):
            n = f"s{z}{k}"; e = .17 if z < 2 else .13; m = c / 2 + e / 2; cs = []
            for ep, prof, u, v in ((e + .16, -.95, 0, 0), (e, -1.0, k * 16, 16)): cs += [cube(-m - ep / 2, -m - ep / 2, prof, 2 * m + ep, ep, u, v), cube(-m - ep / 2, m - ep / 2, prof, 2 * m + ep, ep, u, v), cube(-m - ep / 2, -m, prof, ep, 2 * m, u, v), cube(m - ep / 2, -m, prof, ep, 2 * m, u, v)]
            bones.append({"name": n, "parent": "racine", "pivot": [0, 0, 0], "cubes": cs}); an[n] = {"position": pos, "scale": f"q.property('arsenal:zoom')=={z}.0&&q.property('arsenal:ton')=={k}.0&&q.property('arsenal:sel')>0.0?(1.0+0.018*math.sin(q.life_time*260.0)+0.16*v.choc):0.0"}
    js(RP + 'models/entity/ecran_carte.geo.json', {"format_version": "1.12.0", "minecraft:geometry": [{"description": {"identifier": "geometry.arsenal.ecran_carte", "texture_width": 64, "texture_height": 64, "visible_bounds_width": 8, "visible_bounds_height": 6, "visible_bounds_offset": [0, 1, 0]}, "bones": bones}]})
    js(RP + 'animations/arsenal_e_ecran_carte.json', {"format_version": "1.8.0", "animations": {"animation.arsenal.entite.ecran_carte": {"loop": True, "bones": an}}})
    e = json.load(open(RP + 'entity/ecran_carte.entity.json')); c = e['minecraft:client_entity']['description']; c['textures'] = {"default": "textures/entity/arsenal/ecran_carte"}; c['render_controllers'] = ["controller.render.arsenal.entite"]
    c['scripts'] = {"initialize": ["v.cx=0.0;v.cy=0.0;v.choc=0.0;v.pret=0.0;v.ton=0.0;v.sel=0.0;"], "pre_animation": [
        "t.x=math.mod(q.property('arsenal:sel'),1024)*0.0625-32.0;t.y=math.floor(q.property('arsenal:sel')/1024)*0.0625-18.0;t.k=(v.pret<0.5||math.abs(t.x-v.cx)+math.abs(t.y-v.cy)>9.0)?1.0:math.min(1.0,q.delta_time*22.0);v.cx=v.cx+(t.x-v.cx)*t.k;v.cy=v.cy+(t.y-v.cy)*t.k;",
        "v.choc=(q.property('arsenal:ton')!=v.ton&&q.property('arsenal:sel')==v.sel)?1.0:v.choc*math.max(0.0,1.0-q.delta_time*7.0);v.ton=q.property('arsenal:ton');v.sel=q.property('arsenal:sel');v.pret=q.property('arsenal:sel')>0.0?1.0:0.0;"], "animate": ["vie"], "scale": "1"}
    js(RP + 'entity/ecran_carte.entity.json', e)
    f = RP + 'render_controllers/arsenal_ecran_carte.json'
    if os.path.exists(f): os.remove(f)
    e = json.load(open(BP + 'entities/ecran_carte.json')); p = lambda n: {"type": "int", "range": [0, n], "default": 0, "client_sync": True}
    e['minecraft:entity']['description']['properties'] = {"arsenal:sel": p(1048575), "arsenal:zoom": p(2), "arsenal:ton": p(2)}; js(BP + 'entities/ecran_carte.json', e)
    part = lambda n, uv: {"format_version": "1.10.0", "particle_effect": {"description": {"identifier": "arsenal:" + n, "basic_render_parameters": {"material": "particles_alpha", "texture": "textures/particle/arsenal_carte"}}, "components": {"minecraft:emitter_rate_instant": {"num_particles": 1}, "minecraft:emitter_lifetime_once": {"active_time": .05}, "minecraft:emitter_shape_point": {}, "minecraft:particle_initial_speed": 0, "minecraft:particle_lifetime_expression": {"max_lifetime": "variable.vie"}, "minecraft:particle_motion_dynamic": {"linear_acceleration": [0, 0, 0], "linear_drag_coefficient": 0.0}, "minecraft:particle_appearance_billboard": {"size": ["variable.w", "variable.h"], "facing_camera_mode": "rotate_xyz", "uv": {"texture_width": 1024, "texture_height": 512, "uv": uv[0], "uv_size": uv[1]}}, "minecraft:particle_appearance_tinting": {"color": ["variable.c.r", "variable.c.g", "variable.c.b", "variable.c.a"]}}}}
    js(RP + 'particles/carte_case.json', part('carte_case', ([16, 16], [32, 32]))); js(RP + 'particles/carte_icone.json', part('carte_icone', (["math.mod(variable.i,16.0)*64.0", "math.floor(variable.i/16.0)*64.0"], [64, 64])))
    open(BP + 'scripts/ecran_carte.js', 'w').write('// Fabriqué par fabrication/carte61.py : ne pas modifier à la main\nexport const CARTE = ' + json.dumps(CARTE) + ';\nexport const LETTRES = ' + json.dumps(LETTRES) + ';\n')
