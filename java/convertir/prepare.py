#!/usr/bin/env python3
"""Transforme le pack Bedrock (pack/Arsenal_BP et Arsenal_RP) en ressources du mod Java.
   python3 convertir/prepare.py ../pack"""
import json, glob, os, re, shutil, subprocess, sys
from PIL import Image
P = os.path.abspath(sys.argv[1]); ICI = os.path.dirname(os.path.abspath(__file__)); RES = os.path.join(os.path.dirname(ICI), 'src/main/resources')
BP, RP = P + '/Arsenal_BP/', P + '/Arsenal_RP/'
L = lambda f: json.load(open(f, encoding='utf-8'))
# ce portage suit une version précise du pack : une autre peut utiliser des fonctions absentes du pont
veut = re.search(r'pack_version=(\d+)', open(os.path.join(os.path.dirname(ICI), 'gradle.properties')).read())[1]; a = L(BP + 'manifest.json')['header']['version'][0]
if str(a) != veut and '--force' not in sys.argv: sys.exit(f"Ce pack est en v{a}, la version Java recopie la v{veut}. Voir java/README.md, ou ajouter --force.")
RAC = os.path.dirname(os.path.dirname(ICI)); shutil.copyfile(RAC + '/LICENSE', RES + '/LICENSE_ARSENAL'); shutil.copyfile(RAC + '/CREDITS.md', RES + '/CREDITS_ARSENAL.md')
def js(f, o, **k):
    f = os.path.join(RES, f); os.makedirs(os.path.dirname(f), exist_ok=True); json.dump(o, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), **k)
for d in ('assets/arsenal', 'assets/minecraft', 'data/arsenal', 'arsenal_pack'): shutil.rmtree(os.path.join(RES, d), ignore_errors=True)
tous = lambda m: sorted(glob.glob(m, recursive=True))
# ---------- données lues telles quelles par le mod
geo = {}
for f in tous(RP + 'models/**/*.json'):
    for g in L(f)['minecraft:geometry']: geo[g['description']['identifier']] = g
anim, rc, ent, att, part = {}, {}, {}, {}, {}
for f in tous(RP + 'animations/*.json'): anim.update(L(f)['animations'])
for f in tous(RP + 'render_controllers/*.json'): rc.update(L(f)['render_controllers'])
for f in tous(RP + 'entity/*.json'): d = L(f)['minecraft:client_entity']['description']; ent[d['identifier']] = d
for f in tous(RP + 'attachables/*.json'): d = L(f)['minecraft:attachable']['description']; att[d['identifier']] = d
for f in tous(RP + 'particles/*.json'): d = L(f)['particle_effect']; part[d['description']['identifier']] = d
items = {}; blocs = {}; bent = {}
for f in tous(BP + 'items/*.json'): d = L(f)['minecraft:item']; items[d['description']['identifier']] = d
for f in tous(BP + 'blocks/*.json'): d = L(f)['minecraft:block']; blocs[d['description']['identifier']] = d
for f in tous(BP + 'entities/*.json'): d = L(f)['minecraft:entity']; bent[d['description']['identifier']] = d
terrain = {k: (v['textures'] if isinstance(v['textures'], str) else v['textures'][0] if isinstance(v['textures'], list) else v['textures']['path']) for k, v in L(RP + 'textures/terrain_texture.json')['texture_data'].items()}
terrain = {k: (v if isinstance(v, str) else v['path']) for k, v in terrain.items()}
sons_bloc = {k: v.get('sound', 'stone') for k, v in L(RP + 'blocks.json').items() if isinstance(v, dict)}
cat = tous(BP + 'item_catalog/*.json'); catalogue = L(cat[0]) if cat else {}
for n, o in dict(geometries=geo, animations=anim, controleurs=rc, entites=ent, attachables=att, particules=part, objets=items, blocs=blocs, creatures=bent, terrain=terrain, sons_bloc=sons_bloc, catalogue=catalogue).items(): js(f'arsenal_pack/{n}.json', o)
# ---------- textures
A = 'assets/arsenal/'
for f in tous(RP + 'textures/**/*'):
    e = os.path.splitext(f)[1].lower()
    if e not in ('.png', '.tga'): continue
    r = os.path.relpath(f, RP); 
    if '_mer' in r or '_normal' in r: continue
    assert re.fullmatch(r'[a-z0-9/._-]+', r), r
    o = os.path.join(RES, A, os.path.splitext(r)[0] + '.png'); os.makedirs(os.path.dirname(o), exist_ok=True)
    if e == '.png': shutil.copyfile(f, o)
    else: Image.open(f).convert('RGBA').save(o)
fb = {q['flipbook_texture']: q for q in L(RP + 'textures/flipbook_textures.json')}
for t, q in fb.items():
    a = {'frametime': q.get('ticks_per_frame', 1), 'interpolate': bool(q.get('blend_frames', True))}
    if 'frames' in q and isinstance(q['frames'], list): a['frames'] = q['frames']
    im = Image.open(os.path.join(RES, A, t + '.png')); a['width'] = a['height'] = im.width // q.get('replicate', 1) if False else im.width
    js(A + t + '.png.mcmeta', {'animation': a})
js('assets/minecraft/atlases/blocks.json', {'sources': [{'type': 'directory', 'source': 'blocks/arsenal', 'prefix': 'blocks/arsenal/'}, {'type': 'directory', 'source': 'items/arsenal', 'prefix': 'items/arsenal/'}]})
# ---------- objets : une icône plate, l'arme en main est dessinée par le mod
ic = {k: (v['textures'] if isinstance(v['textures'], str) else v['textures'][0]) for k, v in L(RP + 'textures/item_texture.json')['texture_data'].items()}
for k, d in items.items():
    i = d['components']['minecraft:icon']; i = i if isinstance(i, str) else i['textures']['default']
    js(A + f"models/item/{k.split(':')[1]}.json", {'parent': 'minecraft:item/generated', 'textures': {'layer0': 'arsenal:' + ic[i].replace('textures/', '', 1)}})
# ---------- sons
sd = L(RP + 'sounds/sound_definitions.json')['sound_definitions']; out = {}
for k, v in sd.items():
    l = []
    for s in v['sounds']:
        s = {'name': s} if isinstance(s, str) else s; q = {'name': 'arsenal:' + s['name'].replace('sounds/', '', 1)}
        if s.get('volume', 1) != 1: q['volume'] = s['volume']
        if isinstance(s.get('pitch', 1), (int, float)) and s.get('pitch', 1) != 1: q['pitch'] = s['pitch']
        if s.get('weight'): q['weight'] = s['weight']
        if s.get('stream'): q['stream'] = True
        q['attenuation_distance'] = int(v.get('max_distance') or 16); l.append(q)
    out[k.replace('arsenal.', '', 1)] = {'sounds': l}
js(A + 'sounds.json', out); js('arsenal_pack/sons.json', {k: {'cat': v.get('category', 'neutral'), 'min': v.get('min_distance') or 0, 'max': v.get('max_distance') or 16} for k, v in sd.items()})
for f in tous(RP + 'sounds/arsenal/*.ogg'): o = os.path.join(RES, A, os.path.relpath(f, RP)); os.makedirs(os.path.dirname(o), exist_ok=True); shutil.copyfile(f, o)
# ---------- langues
for l, j in (('fr_FR', 'fr_fr'), ('en_US', 'en_us')):
    t = {}
    for x in open(RP + f'texts/{l}.lang', encoding='utf-8-sig'):
        x = x.split('\t#')[0].rstrip('\r\n')
        if '=' in x and not x.startswith('#'): k, v = x.split('=', 1); t[k.strip()] = v
    for k in items: t['item.' + k.replace(':', '.')] = t.get('item.' + k, k)
    for k in blocs: t['block.' + k.replace(':', '.')] = t.get('tile.' + k + '.name', k)
    t['itemGroup.arsenal.objets'] = 'Arsenal'; js(A + f'lang/{j}.json', t)
if os.path.exists(RP + 'font/glyph_E4.png'):
    im = Image.open(RP + 'font/glyph_E4.png').convert('RGBA'); o = os.path.join(RES, A, 'textures/font/glyph_e4.png'); os.makedirs(os.path.dirname(o), exist_ok=True); im.save(o)
    js('assets/minecraft/font/default.json', {'providers': [{'type': 'bitmap', 'file': 'arsenal:font/glyph_e4.png', 'ascent': 8, 'height': 9, 'chars': [''.join(chr(0xE400 + 16 * r + c) for c in range(16)) for r in range(16)]}]})
# ---------- recettes
REN = {'minecraft:clay_ball': 'minecraft:clay_ball', 'minecraft:dye': 'minecraft:ink_sac'}
inc = lambda i: {'item': REN.get(i['item'], i['item'])} if 'item' in i else {'tag': i['tag'].replace('minecraft:planks', 'minecraft:planks')}
n = 0
for f in tous(BP + 'recipes/*.json'):
    j = L(f); k = os.path.basename(f)[:-5]
    if 'minecraft:recipe_shaped' in j:
        r = j['minecraft:recipe_shaped']; res = r['result'] if isinstance(r['result'], dict) else r['result'][0]
        js(f'data/arsenal/recipe/{k}.json', {'type': 'minecraft:crafting_shaped', 'category': 'equipment', 'pattern': r['pattern'], 'key': {a: inc(b if isinstance(b, dict) else {'item': b}) for a, b in r['key'].items()}, 'result': {'id': res['item'], 'count': res.get('count', 1)}}); n += 1
    elif 'minecraft:recipe_shapeless' in j:
        r = j['minecraft:recipe_shapeless']; res = r['result'] if isinstance(r['result'], dict) else r['result'][0]; g = []
        for i in r['ingredients']: g += [inc(i)] * i.get('count', 1)
        js(f'data/arsenal/recipe/{k}.json', {'type': 'minecraft:crafting_shapeless', 'category': 'equipment', 'ingredients': g, 'result': {'id': res['item'], 'count': res.get('count', 1)}}); n += 1
    else: print('recette ignorée', k, list(j))
butin = {os.path.relpath(f, BP): L(f) for f in tous(BP + 'loot_tables/**/*.json')}; js('arsenal_pack/butin.json', butin)
# ---------- scripts
subprocess.run(['node', ICI + '/scripts.mjs', RES + '/arsenal_pack/js', BP + 'scripts/main.js', ICI + '/bedrock'], check=True, cwd=ICI)
js('arsenal_pack/js/liste.json', sorted(os.path.basename(f) for f in glob.glob(RES + '/arsenal_pack/js/*.js')))
shutil.copyfile(ICI + '/bedrock/base.js', RES + '/arsenal_pack/base.js')
print(len(geo), 'modèles', len(anim), 'animations', len(items), 'objets', len(blocs), 'blocs', len(ent), 'entités', len(part), 'particules', n, 'recettes')
# ---------- sortes de dégâts : pas d'effet de la difficulté, comme sur Bedrock
for k, m in (('arme', 'mob'), ('explosion', 'explosion'), ('gaz', 'magic'), ('divers', 'generic')): js(f'data/arsenal/damage_type/{k}.json', {'message_id': m, 'scaling': 'never', 'exhaustion': 0.1})
js('data/minecraft/tags/damage_type/is_explosion.json', {'values': ['arsenal:explosion']}); js('data/minecraft/tags/damage_type/bypasses_armor.json', {'values': ['arsenal:gaz', 'arsenal:divers']})
# ---------- petites icônes de menu qui, sur Bedrock, viennent du jeu
from PIL import ImageDraw
def ico(n, f):
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); f(ImageDraw.Draw(im)); o = os.path.join(RES, A, f'textures/ui/java/{n}.png'); os.makedirs(os.path.dirname(o), exist_ok=True); im.save(o)
G_ = (58, 60, 64, 255); fl = [(2, 8), (8, 2), (8, 6), (14, 6), (14, 10), (8, 10), (8, 14)]
ico('fleche_g', lambda d: d.polygon(fl, fill=G_)); ico('fleche_d', lambda d: d.polygon([(15 - x, y) for x, y in fl], fill=G_)); ico('fleche_h', lambda d: d.polygon([(y, x) for x, y in fl], fill=G_))
ico('croix', lambda d: (d.line((3, 3, 12, 12), fill=(176, 32, 32, 255), width=3), d.line((12, 3, 3, 12), fill=(176, 32, 32, 255), width=3))); ico('tour', lambda d: (d.arc((2, 2, 13, 13), 40, 330, fill=G_, width=2), d.polygon([(10, 1), (15, 5), (10, 8)], fill=G_)))
