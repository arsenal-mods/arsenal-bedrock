#!/usr/bin/env bash
# Refabrique tout le pack à partir de fabrication/base_out. Linux ou WSL, une quinzaine de minutes.
# Besoin de : python3 (numpy, scipy, pillow), gcc.
set -euo pipefail
RACINE="$(cd "$(dirname "$0")/.." && pwd)"
if [ "$(readlink -f /opt/arsenal 2>/dev/null || true)" != "$RACINE" ]; then
  if [ -w /opt ]; then ln -sfn "$RACINE" /opt/arsenal; else sudo ln -sfn "$RACINE" /opt/arsenal; fi
fi
cd /opt/arsenal/fabrication
for c in cuire rast; do gcc -O3 -march=native -ffast-math -shared -fPIC -o "$c.so" "$c.c" -lm; done
rm -rf out Arsenal_*v*.mcaddon
python3 neuf34.py
rm -rf ../pack.neuf && cp -a out ../pack.neuf
rm -rf ../pack && mv ../pack.neuf ../pack
echo "Pack refabriqué dans pack/. Pour l'archive : python3 outils/empaqueter.py"
