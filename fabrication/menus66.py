#!/usr/bin/env python3
"""Habillage des menus : cadre sombre, onglets à gauche, lignes et cartes. Écrit ui/server_form.json, ses textures et les icônes.
Un menu habillé porte §0§1 (avec onglets) ou §0§2 (sans) dans son titre ; sans marque, le menu du jeu ne change pas.
Dans un bouton : §0§a onglet, §0§b onglet ouvert, §0§c carte de gauche, §0§d carte de droite, §0§e ligne entière, §0§f retour ;
§0§g §0§h §0§i tuile de chiffre (trois colonnes), §0§k jauge : son image est la barre remplie."""
import json, os, math
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RP = R + '/pack/Arsenal_RP/'; T = RP + 'textures/ui/arsenal/menu/'
RVB = [(88, 116, 186), (176, 70, 60), (88, 152, 84), (200, 174, 78), (176, 98, 152), (196, 122, 56), (84, 154, 160), (126, 86, 156)]; TEINTES = '9cae d6b5'.replace(' ', '')
os.makedirs(T, exist_ok=True)
def js(f, o): json.dump(o, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
# ---------- textures à bords fixes
def plaque(nom, fond, bord=None, haut=None, coin=1, n=16):
    im = Image.new('RGBA', (n, n), fond); d = ImageDraw.Draw(im)
    if bord: d.rectangle((0, 0, n - 1, n - 1), outline=bord)
    if haut: d.line((1, 1, n - 2, 1), fill=haut)
    if coin:
        for x in (0, n - 1):
            for y in (0, n - 1): im.putpixel((x, y), (0, 0, 0, 0))
    im.save(T + nom + '.png'); js(T + nom + '.json', {"nineslice_size": 3, "base_size": [n, n]})
plaque('fond', (18, 20, 21, 246), (52, 56, 57, 255), (30, 33, 34, 255)); plaque('tete', (27, 30, 31, 255), None, None, 0); plaque('cote', (13, 15, 16, 255), None, None, 0)
plaque('carte', (31, 34, 35, 255), (43, 47, 48, 255), (39, 43, 44, 255)); plaque('carte_survol', (46, 51, 52, 255), (128, 134, 130, 255), (58, 64, 64, 255)); plaque('carte_appui', (24, 26, 27, 255), (92, 97, 95, 255))
plaque('onglet', (0, 0, 0, 0), None, None, 0); plaque('onglet_survol', (30, 33, 34, 255), None, None, 0); plaque('onglet_ouvert', (37, 41, 42, 255), None, None, 0); plaque('trait', (214, 212, 200, 255), None, None, 0); plaque('filet', (46, 50, 51, 255), None, None, 0)
plaque('puce', (20, 22, 23, 255), (38, 42, 43, 255)); plaque('tuile', (28, 32, 33, 255), (45, 50, 51, 255), (58, 64, 64, 255)); plaque('tuile_survol', (42, 48, 49, 255), (128, 134, 130, 255), (150, 156, 150, 255))
def relief(w, h, graine):
    '''courbes de niveau, comme sur une carte d'état-major'''
    import numpy as np
    y, x = np.mgrid[0:h, 0:w].astype(float); g = np.random.default_rng(graine); z = np.zeros((h, w))
    for _ in range(9): cx, cy, r, a = g.uniform(0, w), g.uniform(-h * .3, h * 1.3), g.uniform(40, 150), g.uniform(-1, 1.6); z += a * np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r))
    t = np.abs(np.mod(z * 9, 1) - .5); return np.clip(1 - (0.5 - t) * 0 - (.5 - np.abs(np.mod(z * 9 + .5, 1) - .5)) / .10, 0, 1)
def motif(nom, w, h, graine, base, bas, force):
    import numpy as np
    c = relief(w, h, graine); f = np.linspace(0, 1, h)[:, None, None]; g = np.linspace(.25, 1, w)[None, :]; a = np.array(base, float) * (1 - f) + np.array(bas, float) * f; a = a + (c * g * force)[..., None]; im = np.dstack([np.clip(a, 0, 255) * np.ones((h, w, 1)), np.full((h, w), 255.)]); Image.fromarray(im.astype('uint8'), 'RGBA').save(T + nom + '.png')
motif('entete', 744, 60, 4, (34, 38, 39), (24, 27, 28), 26)
def lueur(nom, c):
    im = Image.new('RGBA', (128, 8)); 
    for x in range(128):
        for y in range(8): im.putpixel((x, y), c + (int(118 * (1 - x / 127) ** 2.1),))
    im.save(T + nom + '.png')
ORANGE = (206, 104, 44); lueur('lueur', ORANGE); plaque('arsenal', ORANGE + (255,), None, None, 0)
for i, c in enumerate(RVB): lueur(f'lueur{i}', c)
# les jauges : 21 images, de vide à pleine, crantées
def barre(nom, k, c):
    W, H = 240, 10; im = Image.new('RGBA', (W, H), (13, 15, 16, 255)); d = ImageDraw.Draw(im); n = round((W - 4) * k)
    for x in range(n):
        f = .72 + .28 * x / (W - 4); u = tuple(int(v * f) for v in c); d.line((2 + x, 2, 2 + x, H - 3), fill=u + (255,)); im.putpixel((2 + x, 2), tuple(min(255, int(v * 1.28)) for v in u) + (255,)); im.putpixel((2 + x, H - 3), tuple(int(v * .72) for v in u) + (255,))
    for q in range(1, 10): d.line((2 + (W - 4) * q // 10, 2, 2 + (W - 4) * q // 10, H - 3), fill=(13, 15, 16, 255))
    d.rectangle((0, 0, W - 1, H - 1), outline=(58, 63, 64, 255)); im.save(T + nom + '.png')
for t, c in (('v', (104, 172, 92)), ('o', (214, 146, 56)), ('r', (196, 70, 54)), ('b', (92, 140, 184))):
    for k in range(21): barre(f'i_jauge_{t}{k}', k / 20, c)
for i, c in enumerate(RVB): plaque(f'pays{i}', c + (255,), None, None, 0)
# ---------- icônes : traits clairs, dessinés grand puis réduits
K = 16; C = (222, 220, 210, 255); D = (142, 146, 142, 255)
def icone(nom, f):
    im = Image.new('RGBA', (32 * K, 32 * K)); d = ImageDraw.Draw(im); s = lambda *p: [v * K for v in p]
    class P:
        def l(self, *p, w=2.4, c=C): q = [(p[i] * K, p[i + 1] * K) for i in range(0, len(p), 2)]; d.line(q, fill=c, width=int(w * K), joint='curve'); [d.ellipse((x - w * K / 2, y - w * K / 2, x + w * K / 2, y + w * K / 2), fill=c) for x, y in q]
        def r(self, a, b, x, y, w=2.4, c=C, plein=None): d.rounded_rectangle(s(a, b, x, y), radius=K * 1.5, outline=c, width=int(w * K), fill=plein)
        def e(self, a, b, x, y, w=2.4, c=C, plein=None): d.ellipse(s(a, b, x, y), outline=c, width=int(w * K), fill=plein)
        def p(self, *p, c=C): d.polygon([(p[i] * K, p[i + 1] * K) for i in range(0, len(p), 2)], fill=c)
        def a(self, a, b, x, y, u, v, w=2.4, c=C): d.arc(s(a, b, x, y), u, v, fill=c, width=int(w * K))
    f(P()); im.resize((32, 32), Image.LANCZOS).save(T + 'i_' + nom + '.png')
I = {}
def ic(f): I[f.__name__] = f; return f
@ic
def accueil(p): p.l(4, 16, 16, 5, 28, 16); p.l(8, 15, 8, 27, 24, 27, 24, 15); p.r(13, 19, 19, 27, c=D)
@ic
def carte(p): p.l(4, 8, 12, 5, 20, 8, 28, 5, 28, 24, 20, 27, 12, 24, 4, 27, 4, 8); p.l(12, 5, 12, 24, c=D, w=1.8); p.l(20, 8, 20, 27, c=D, w=1.8)
@ic
def coffre(p): p.r(4, 8, 28, 26); p.l(4, 15, 28, 15, c=D); p.r(13.5, 12.5, 18.5, 18.5, plein=C)
@ic
def banque(p): p.l(4, 12, 16, 5, 28, 12, 4, 12); [p.l(x, 15, x, 23, c=D) for x in (8, 13.3, 18.7, 24)]; p.l(4, 27, 28, 27)
@ic
def diplomatie(p): p.l(8, 28, 8, 4); p.p(9, 5, 26, 5, 21, 10.5, 26, 16, 9, 16)
@ic
def voyage(p): p.e(9, 4, 23, 18); p.p(9.6, 13.5, 22.4, 13.5, 16, 27); p.e(13.4, 8.4, 18.6, 13.6, c=(18, 20, 21, 255), plein=(18, 20, 21, 255))
@ic
def membres(p): p.e(7, 6, 15, 14); p.a(3, 17, 19, 33, 180, 360); p.e(19, 8, 26, 15, c=D); p.a(17, 18, 30, 31, 235, 360, c=D)
@ic
def recherche(p): p.l(12, 4, 20, 4); p.l(13.5, 5, 13.5, 13, 6, 26, 26, 26, 18.5, 13, 18.5, 5); p.l(10, 20, 22, 20, c=D)
@ic
def classement(p): p.r(4, 17, 11, 27, c=D); p.r(12.5, 6, 19.5, 27); p.r(21, 13, 28, 27, c=D)
@ic
def historique(p): p.e(4, 4, 28, 28); p.l(16, 9, 16, 16.5, 21, 19)
@ic
def gouverner(p): p.l(5, 9, 27, 9); p.l(5, 16, 27, 16); p.l(5, 23, 27, 23); [p.e(x - 3, y - 3, x + 3, y + 3, plein=C) for x, y in ((11, 9), (21, 16), (14, 23))]
@ic
def usine(p): p.l(4, 27, 4, 14, 11, 18, 11, 14, 18, 18, 18, 14, 28, 19, 28, 27, 4, 27); p.l(23, 14, 23, 6, c=D)
@ic
def objectifs(p): p.e(4, 4, 28, 28); p.e(10, 10, 22, 22, c=D); p.e(14, 14, 18, 18, plein=C)
@ic
def ventes(p): p.l(4, 6, 8, 6, 11, 20, 25, 20, 28, 10, 9.5, 10); p.e(10, 23, 15, 28, c=D); p.e(20, 23, 25, 28, c=D)
@ic
def conseil(p): p.l(16, 5, 16, 27); p.l(6, 10, 26, 10); p.a(2, 12, 11, 22, 0, 180); p.a(21, 12, 30, 22, 0, 180); p.l(6, 10, 2.5, 17, c=D, w=1.6); p.l(6, 10, 10.5, 17, c=D, w=1.6); p.l(26, 10, 21.5, 17, c=D, w=1.6); p.l(26, 10, 29.5, 17, c=D, w=1.6); p.l(11, 27, 21, 27)
@ic
def faction(p): p.l(16, 4, 27, 8, 26, 18, 16, 28, 6, 18, 5, 8, 16, 4); p.l(16, 10, 16, 21, c=D)
@ic
def guerre(p): p.l(6, 6, 25, 25); p.l(26, 6, 7, 25); p.l(20, 26, 26, 20, c=D); p.l(6, 20, 12, 26, c=D)
@ic
def ajouter(p): p.e(4, 4, 28, 28, c=D); p.l(16, 10, 16, 22); p.l(10, 16, 22, 16)
@ic
def sortir(p): p.l(18, 5, 6, 5, 6, 27, 18, 27, c=D); p.l(13, 16, 27, 16); p.l(22, 11, 27, 16, 22, 21)
@ic
def argent(p): p.e(4, 4, 28, 28); p.a(11.5, 9.5, 20.5, 16.5, 100, 350, w=2.2); p.a(11.5, 15.5, 20.5, 22.5, -80, 170, w=2.2); p.l(16, 7, 16, 25, w=1.8, c=D)
@ic
def petrole(p): p.p(16, 3, 24, 16, 8, 16); p.e(7, 11, 25, 29, plein=C); p.a(11, 15, 21, 25, 90, 180, c=(18, 20, 21, 255), w=2)
@ic
def frontiere(p): [p.l(*q) for q in ((5, 12, 5, 5, 12, 5), (20, 5, 27, 5, 27, 12), (27, 20, 27, 27, 20, 27), (12, 27, 5, 27, 5, 20))]; p.e(13, 13, 19, 19, c=D, plein=D)
@ic
def missile(p): p.p(16, 2, 20.5, 9, 20.5, 22, 11.5, 22, 11.5, 9); p.p(11.5, 16, 6, 24, 11.5, 22, c=D); p.p(20.5, 16, 26, 24, 20.5, 22, c=D); p.l(16, 25, 16, 29, c=D)
@ic
def copier(p): p.r(5, 5, 20, 20, c=D); p.r(12, 12, 27, 27, plein=(24, 27, 28, 255))
@ic
def remplir(p): p.r(5, 5, 27, 27); [p.r(x, y, x + 6, y + 6, w=1, plein=C) for x in (9, 17) for y in (9, 17)]
@ic
def vider(p): p.r(5, 5, 27, 27, c=D); p.l(11, 11, 21, 21); p.l(21, 11, 11, 21)
@ic
def tourner(p): p.a(6, 6, 26, 26, -60, 220); p.p(24, 2, 27, 12, 17, 9)
@ic
def niveau(p): p.l(6, 20, 16, 10, 26, 20); p.l(6, 27, 16, 17, 26, 27, c=D)
@ic
def puissance(p): p.p(18, 3, 7, 18, 15, 18, 13, 29, 25, 13, 17, 13)
@ic
def etat(p): p.l(16, 4, 27, 8, 26, 18, 16, 28, 6, 18, 5, 8, 16, 4); p.l(11, 15, 15, 19, 21, 11)
@ic
def metal(p): p.p(8, 12, 24, 12, 29, 24, 3, 24); p.l(9, 15, 23, 15, c=(18, 20, 21, 255), w=1.4)
@ic
def uranium(p): p.e(4, 4, 28, 28, c=D); [p.a(7, 7, 25, 25, a, a + 60, w=7) for a in (0, 120, 240)]; p.e(13, 13, 19, 19, plein=C)
for n, f in I.items(): icone(n, f)
# ---------- l'écran
A = lambda **k: k
fond = lambda t, layer=1, **k: {"type": "image", "texture": "textures/ui/arsenal/menu/" + t, "layer": layer, "size": ["100%", "100%"], **k}
coin = {"anchor_from": "top_left", "anchor_to": "top_left"}
TX = {"binding_name": "#form_button_text", "binding_type": "collection", "binding_collection_name": "form_buttons"}
a_la = lambda *m: "(not ((#form_button_text" + ''.join(f" - '{x}'" for x in m) + ") = #form_button_text))"
vis = lambda e: {"binding_type": "view", "source_property_name": e, "target_property_name": "#visible"}
titre_a = lambda *m: "(not ((#title_text" + ''.join(f" - '{x}'" for x in m) + ") = #title_text))"
titre_sans = lambda *m: "((#title_text" + ''.join(f" - '{x}'" for x in m) + ") = #title_text)"
TT = {"binding_name": "#title_text"}
def bouton(d, h, p, dedans): # le jeu change la face tout seul : normale, survolée, enfoncée
    return {"$pressed_button_name": "button.form_button_click", "size": ["100%", "100%"], "$button_bindings": [{"binding_type": "collection_details", "binding_collection_name": "form_buttons"}],
            "controls": [{"default": fond(d)}, {"hover": fond(h)}, {"pressed": fond(p)}, *dedans]}
def image(t, x): return {"icone": {"type": "image", "size": [t, t], "offset": [x, 0], "anchor_from": "left_middle", "anchor_to": "left_middle", "layer": 5, "bindings": [
    {"binding_name": "#form_button_texture", "binding_name_override": "#texture", "binding_type": "collection", "binding_collection_name": "form_buttons"},
    {"binding_name": "#form_button_texture_file_system", "binding_name_override": "#texture_file_system", "binding_type": "collection", "binding_collection_name": "form_buttons"},
    vis("(not ((#texture = '') or (#texture = 'loading')))")]}}
puce = lambda t, x: {"puce": {"type": "image", "texture": "textures/ui/arsenal/menu/puce", "size": [t, t], "offset": [x, 0], "anchor_from": "left_middle", "anchor_to": "left_middle", "layer": 3, "bindings": [
    {"binding_name": "#form_button_texture", "binding_name_override": "#texture", "binding_type": "collection", "binding_collection_name": "form_buttons"}, vis("(not ((#texture = '') or (#texture = 'loading')))")]}}
texte = lambda x, w, ech, **k: {"texte": {"type": "label", "text": "#form_button_text", "size": [w, "default"], "offset": [x, 0], "anchor_from": "left_middle", "anchor_to": "left_middle", "layer": 5, "color": [0.9, 0.9, 0.87], "font_scale_factor": ech, "line_padding": 1, "shadow": False, "bindings": [TX], **k}}
def pile(modele, titre="@server_form.ars_rien"): return {"type": "stack_panel", "orientation": "vertical", "size": ["100%", "100%c"], **coin, "collection_name": "form_buttons", "factory": {"name": "buttons", "control_ids": {"button": modele, "label": "@server_form.ars_rien", "header": titre, "divider": "@server_form.ars_rien"}},
                         "bindings": [{"binding_name": "#form_button_contents", "binding_name_override": "#collection_length"}]}
def frame(large, cote):
    tete = 30; W = '100%'
    contenu = {"type": "panel", "size": [f"100% - {cote + 14}px", f"100% - {tete + 12}px"], "anchor_from": "top_left", "anchor_to": "top_left", "offset": [cote + 8, tete + 7], "layer": 3, "controls": [{"defile@common.scrolling_panel": {**coin, "$show_background": False, "size": ["100%", "100%"], "$scrolling_content": "server_form.ars_contenu", "$scroll_size": [4, "100% - 2px"], "$scrolling_pane_size": ["100%", "100%"], "$scrolling_pane_offset": [0, 0], "$scroll_bar_right_padding_size": [0, 0]}}]}
    c = [{"fond": fond('fond')}, {"tete": {**fond('entete', 2, **coin), "size": ["100% - 2px", tete], "offset": [1, 1]}}, {"filet": {**fond('filet', 3, **coin), "size": ["100% - 2px", 1], "offset": [1, tete + 1]}}]
    c += [{f"lueur{i}": {**fond(f'lueur{i}', 3, **coin), "size": [150, tete], "offset": [1, 1], "bindings": [TT, vis(titre_a('§' + TEINTES[i]))]}} for i in range(8)]
    c += [{"lueur": {**fond('lueur', 3, **coin), "size": [150, tete], "offset": [1, 1], "bindings": [TT, vis(titre_sans(*['§' + t for t in TEINTES]))]}}, {"arsenal": {**fond('arsenal', 4, **coin), "size": [3, tete], "offset": [1, 1], "bindings": [TT, vis(titre_sans(*['§' + t for t in TEINTES]))]}}]
    c += [{f"couleur{i}": {**fond(f'pays{i}', 4, **coin), "size": [3, tete], "offset": [1, 1], "bindings": [TT, vis(titre_a('§' + TEINTES[i]))]}} for i in range(8)]
    c += [{"titre": {"type": "label", "text": "#title_text", "layer": 5, "size": ["100% - 90px", "default"], "max_size": ["100% - 90px", 14], "offset": [13, 10], **coin, "font_scale_factor": 1.25, "color": [0.95, 0.94, 0.9], "shadow": True, "bindings": [TT]}},
          {"retour": {"type": "panel", "size": [54, 16], "anchor_from": "top_right", "anchor_to": "top_right", "offset": [-26, 8], "layer": 6, "controls": [{"pile@server_form.ars_pile_retour": {}}]}},
          {"fermer@common.button": {"$pressed_button_name": "button.menu_exit", "size": [16, 16], "anchor_from": "top_right", "anchor_to": "top_right", "offset": [-7, 8], "layer": 6, "controls": [{"default": fond('carte')}, {"hover": fond('carte_survol')}, {"pressed": fond('carte_appui')}, {"croix": {"type": "label", "text": "x", "size": ["default", "default"], "layer": 5, "color": [0.8, 0.8, 0.77], "offset": [0, -1], "shadow": False}}]}},
          {"contenu": contenu}]
    if cote: c += [{"cote": {**fond('cote', 2, **coin), "size": [cote, f"100% - {tete + 3}px"], "offset": [1, tete + 2]}}, {"onglets": {"type": "panel", "size": [cote, f"100% - {tete + 7}px"], "offset": [1, tete + 5], **coin, "layer": 3, "controls": [{"pile@server_form.ars_pile_onglets": {}}]}}]
    return {"type": "panel", "variables": [{"requires": "$pocket_screen", "$ars_taille": [min(312, large), 200]}, {"requires": "(not $pocket_screen)", "$ars_taille": [large, 230]}], "size": "$ars_taille", "anchor_from": "center", "anchor_to": "center", "layer": 2, "anims": ["@server_form.ars_entree"], "controls": c}
def ligne(h, marques, x, w, ech, t): return {"type": "panel", "size": ["100%", h + 3], "bindings": [TX, vis(a_la(*marques))], "controls": [{"b@common.button": {**bouton('carte', 'carte_survol', 'carte_appui', [puce(t + 6, 3), image(t, 6), texte(x, w, ech)]), "size": ["100%", h], "anchor_from": "top_middle", "anchor_to": "top_middle"}}]}
F = {"namespace": "server_form",
     "main_screen_content": {"type": "panel", "size": [0, 0], "controls": [{"server_form_factory": {"type": "factory", "control_ids": {"long_form": "@server_form.ars_long", "custom_form": "@server_form.ars_saisie"}}}]},
     "ars_entree": {"anim_type": "offset", "easing": "out_expo", "duration": 0.24, "from": [0, 7], "to": [0, 0]},
     "ars_rien": {"type": "panel", "size": [0, 0]},
     "ars_long": {"type": "panel", "size": [372, 230], "controls": [{"classique@server_form.long_form": {"bindings": [TT, vis(titre_sans('§0§1', '§0§2'))]}},
                  {"onglets@server_form.ars_grand": {"bindings": [TT, vis(titre_a('§0§1'))]}}, {"simple@server_form.ars_petit": {"bindings": [TT, vis(titre_a('§0§2'))]}}]},
     "ars_grand": frame(372, 98), "ars_petit": frame(272, 0),
     "ars_pile_onglets": pile("@server_form.ars_onglet"), "ars_pile_retour": pile("@server_form.ars_retour"), "ars_pile_lignes": pile("@server_form.ars_ligne", "@server_form.ars_titre"), "ars_titre": {"type": "panel", "size": ["100%", 15], "controls": [{"texte": {"type": "label", "text": "#form_button_text", "size": ["100% - 4px", "default"], "offset": [2, 2], "anchor_from": "left_middle", "anchor_to": "left_middle", "layer": 5, "color": [0.75, 0.74, 0.68], "font_scale_factor": 0.95, "bindings": [TX]}}]}, "ars_pile_gauche": pile("@server_form.ars_gauche"), "ars_pile_droite": pile("@server_form.ars_droite"),
     "ars_onglet": {"type": "panel", "size": ["100%", 13], "bindings": [TX, vis(a_la('§0§a', '§0§b'))], "controls": [{"b@common.button": bouton('onglet', 'onglet_survol', 'onglet_ouvert', [
         {"ouvert": {**fond('onglet_ouvert', 2), "bindings": [TX, vis(a_la('§0§b'))]}}, {"trait": {**fond('trait', 3), "size": [2, "100%"], "anchor_from": "left_middle", "anchor_to": "left_middle", "bindings": [TX, vis(a_la('§0§b'))]}}, image(9, 8), texte(22, "100% - 24px", .9)])}]},
     "ars_retour": {"type": "panel", "size": ["100%", 16], "bindings": [TX, vis(a_la('§0§f'))], "controls": [{"b@common.button": bouton('carte', 'carte_survol', 'carte_appui', [texte(0, "100%", .9, text_alignment="center")])}]},
     "ars_ligne": ligne(25, ['§0§e'], 30, "100% - 36px", .9, 17), "ars_gauche": ligne(29, ['§0§c'], 27, "100% - 30px", .9, 16), "ars_droite": ligne(29, ['§0§d'], 27, "100% - 30px", .9, 16),
     **{f"ars_pile_t{i}": pile(f"@server_form.ars_t{i}") for i in range(3)}, "ars_pile_jauges": pile("@server_form.ars_jauge"),
     **{f"ars_t{i}": {"type": "panel", "size": ["100%", 36], "bindings": [TX, vis(a_la(m))], "controls": [{"b@common.button": {**bouton('tuile', 'tuile_survol', 'carte_appui', [
         {"icone": {**image(11, 0)["icone"], "anchor_from": "top_right", "anchor_to": "top_right", "offset": [-5, 5], "alpha": 0.75}}, texte(7, "100% - 12px", 1.0, line_padding=2)]), "size": ["100%", 33], "anchor_from": "top_middle", "anchor_to": "top_middle"}}]} for i, m in enumerate(('§0§g', '§0§h', '§0§i'))},
     "ars_jauge": {"type": "panel", "size": ["100%", 30], "bindings": [TX, vis(a_la('§0§k'))], "controls": [{"b@common.button": {**bouton('tuile', 'tuile_survol', 'carte_appui', [
         {"texte": {**texte(7, "100% - 14px", .9)["texte"], "anchor_from": "top_left", "anchor_to": "top_left", "offset": [7, 5]}}, {"barre": {**image(0, 0)["icone"], "size": ["100% - 14px", 6], "anchor_from": "bottom_left", "anchor_to": "bottom_left", "offset": [7, -5]}}]), "size": ["100%", 27], "anchor_from": "top_middle", "anchor_to": "top_middle"}}]},
     "ars_contenu": {"type": "stack_panel", "orientation": "vertical", "size": ["100% - 3px", "100%c"], **coin, "controls": [
         {"texte": {"type": "panel", "size": ["100%", "100%c + 7px"], "bindings": [{"binding_name": "#form_text"}, vis("(not (#form_text = ' '))")], "controls": [{"corps": {"type": "label", "text": "#form_text", "size": ["100% - 2px", "default"], "offset": [1, 1], **coin, "color": [0.86, 0.86, 0.83], "line_padding": 1.5, "shadow": False}}]}},
         {"tuiles": {"type": "stack_panel", "orientation": "horizontal", "size": ["100%", "100%cm"], "controls": [q for i in range(3) for q in ([{f"v{i}": {"type": "panel", "size": [3, 1]}}] if i else []) + [{f"t{i}": {"type": "panel", "size": ["33.33% - 2px", "100%c"], **coin, "controls": [{f"pile@server_form.ars_pile_t{i}": {}}]}}]]}},
         {"jauges@server_form.ars_pile_jauges": {}},
         {"colonnes": {"type": "stack_panel", "orientation": "horizontal", "size": ["100%", "100%cm"], "controls": [{"g": {"type": "panel", "size": ["50% - 1.5px", "100%c"], **coin, "controls": [{"pile@server_form.ars_pile_gauche": {}}]}}, {"vide": {"type": "panel", "size": [3, 1]}}, {"d": {"type": "panel", "size": ["50% - 1.5px", "100%c"], **coin, "controls": [{"pile@server_form.ars_pile_droite": {}}]}}]}},
         {"lignes@server_form.ars_pile_lignes": {}}]},
     "ars_saisie": {"type": "panel", "size": [272, 230], "controls": [{"classique@server_form.custom_form": {"bindings": [TT, vis(titre_sans('§0§1', '§0§2'))]}}, {"neuf": {"type": "panel", "size": [272, 226], "layer": 2, "bindings": [TT, vis(titre_a('§0§1', '§0§2'))], "controls": [
         {"fond": fond('fond')}, {"tete": {**fond('tete', 2, **coin), "size": ["100% - 2px", 26], "offset": [1, 1]}}, {"filet": {**fond('filet', 3, **coin), "size": ["100% - 2px", 1], "offset": [1, 27]}},
         {"titre": {"type": "label", "text": "#title_text", "layer": 5, "size": ["100% - 40px", "default"], "max_size": ["100% - 40px", 14], "offset": [12, 9], **coin, "font_scale_factor": 1.15, "color": [0.95, 0.94, 0.9], "bindings": [TT]}},
         {"fermer@common.button": {"$pressed_button_name": "button.menu_exit", "size": [16, 16], "anchor_from": "top_right", "anchor_to": "top_right", "offset": [-6, 6], "layer": 6, "controls": [{"default": fond('carte')}, {"hover": fond('carte_survol')}, {"pressed": fond('carte_appui')}, {"croix": {"type": "label", "text": "x", "size": ["default", "default"], "layer": 5, "color": [0.8, 0.8, 0.77], "offset": [0, -1]}}]}},
         {"zone": {"type": "panel", "size": ["100% - 16px", "100% - 38px"], "offset": [8, 32], **coin, "layer": 3, "controls": [{"defile@server_form.custom_form_panel": {}}]}}]}}]},
     }
os.makedirs(RP + 'ui', exist_ok=True); js(RP + 'ui/server_form.json', F); print('ui', len(json.dumps(F)), 'icônes', len(I))
