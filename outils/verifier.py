#!/usr/bin/env python3
"""Contrôle le pack : JSON lisibles, versions accordées, textures, sons et modèles présents."""
import glob, json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BP = R + '/pack/Arsenal_BP/'; RP = R + '/pack/Arsenal_RP/'; mal = []
def lit(f):
    try: return json.load(open(f, encoding='utf-8'))
    except Exception as e: mal.append(f'JSON illisible {os.path.relpath(f, R)} : {e}'); return {}
J = {f: lit(f) for d in (BP, RP) for f in glob.glob(d + '**/*.json', recursive=True)}
b, r = J[BP + 'manifest.json'], J[RP + 'manifest.json']; v = b['header']['version']
if r['header']['version'] != v or any(d['version'] != v for m in (b, r) for d in m['dependencies'] if 'uuid' in d): mal.append('versions des deux manifestes différentes')
m = re.search(r'VERSION = (\d+)', open(BP + 'scripts/langue.js', encoding='utf-8').read())
if not m or int(m[1]) != v[0]: mal.append('VERSION de langue.js différente du manifeste')
# la version se lit dans la description des deux packs, et l'historique commence par elle
for n, q in (('BP', b), ('RP', r)):
    if not q['header']['description'].startswith(f'v{v[0]}.{v[1]} - '): mal.append(f'{n} : la description du pack ne commence pas par v{v[0]}.{v[1]}')
    if any(o['version'] != v for o in q['modules']): mal.append(f"{n} : version d'un module différente du manifeste")
h = re.search(r'^## v([\d.]+)', open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'CHANGELOG.md'), encoding='utf-8').read(), re.M)
if not h or h[1] != (f'{v[0]}.{v[1]}' if v[1] else str(v[0])): mal.append("CHANGELOG.md ne commence pas par cette version")
if b['header']['uuid'] != '9aa02069-68f5-5b4f-b8a4-d2420386e700' or r['header']['uuid'] != '57c14c30-a382-52a8-b738-b60accb231ae': mal.append('identifiant de pack changé : les mondes existants ne se mettraient plus à jour')
img = lambda t: any(os.path.exists(RP + t + e) for e in ('.png', '.tga', '.jpg'))
geo = {g['description']['identifier'] for f, j in J.items() if '/models/' in f for g in j.get('minecraft:geometry', [])}
for f, j in J.items():
    d = (j.get('minecraft:client_entity') or j.get('minecraft:attachable') or {}).get('description') if isinstance(j, dict) else None
    if not d or d['identifier'] == 'minecraft:player': continue
    mal += [f"{d['identifier']} : texture absente {t}" for t in d.get('textures', {}).values() if 'arsenal' in t and not img(t)]
    mal += [f"{d['identifier']} : modèle absent {g}" for g in d.get('geometry', {}).values() if 'arsenal' in g and g not in geo]
for n, s in J[RP + 'sounds/sound_definitions.json']['sound_definitions'].items():
    for x in s['sounds']:
        x = x if isinstance(x, str) else x['name']
        if 'arsenal' in x and not os.path.exists(RP + x + '.ogg'): mal.append(f'son absent {n} : {x}')
for l in ('fr_FR', 'en_US'):
    if not os.path.exists(f'{RP}texts/{l}.lang'): mal.append('langue absente ' + l)
# un objet tenu en main et une entité au même identifiant : le jeu donne à l'entité le modèle de main (MCPE-171081)
qui = lambda c: {j[c]['description']['identifier'] for j in J.values() if isinstance(j, dict) and c in j}
mal += [f'{i} : objet tenu et entité ont le même identifiant' for i in qui('minecraft:attachable') & qui('minecraft:client_entity')]
print(f"version {'.'.join(map(str, v))}, {len(J)} fichiers JSON, {len(mal)} problème(s)"); print('\n'.join(mal[:60])); sys.exit(bool(mal))
