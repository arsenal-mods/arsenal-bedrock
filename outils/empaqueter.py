#!/usr/bin/env python3
"""Fabrique le .mcaddon à partir de pack/ : python3 outils/empaqueter.py [dossier de sortie]"""
import json, os, sys, zipfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = os.path.join(R, 'pack')
S = sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, 'dist'); os.makedirs(S, exist_ok=True)
v = json.load(open(os.path.join(P, 'Arsenal_BP', 'manifest.json'), encoding='utf-8'))['header']['version']
nom = os.path.join(S, f"Arsenal_Bedrock_v{v[0] if not any(v[1:]) else '.'.join(map(str, v if v[2] else v[:2]))}.mcaddon"); n = 0
with zipfile.ZipFile(nom, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for d in ('Arsenal_BP', 'Arsenal_RP'):
        for r, ds, fs in os.walk(os.path.join(P, d)):
            ds.sort()
            for f in sorted(fs):
                p = os.path.join(r, f); i = zipfile.ZipInfo(os.path.relpath(p, P).replace(os.sep, '/'), (2026, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16
                z.writestr(i, open(p, 'rb').read()); n += 1
print(nom, f'{n} fichiers, {os.path.getsize(nom) / 1e6:.1f} Mo')
