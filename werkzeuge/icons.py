#!/usr/bin/env python3
"""Zeichnet die App-Symbole: jadegrüner Grund, 30 Punkte (6 × 5), einige davon hell."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
GRUEN, HELL, BLASS = (47, 122, 101), (246, 244, 239), (92, 152, 133)
AN = {0, 1, 2, 3, 4, 6, 7, 8, 9, 12, 13}          # helle Punkte (gelernt)

for groesse in (180, 192, 512):
    s = 4 * groesse                                # vierfach zeichnen, dann glätten
    img = Image.new("RGB", (s, s), GRUEN)
    d = ImageDraw.Draw(img)
    spalten, zeilen = 6, 5
    abstand = s * 0.112
    r = s * 0.038
    x0 = s / 2 - abstand * (spalten - 1) / 2
    y0 = s / 2 - abstand * (zeilen - 1) / 2
    for i in range(spalten * zeilen):
        x, y = x0 + (i % spalten) * abstand, y0 + (i // spalten) * abstand
        d.ellipse([x - r, y - r, x + r, y + r], fill=HELL if i in AN else BLASS)
    img.resize((groesse, groesse), Image.LANCZOS).save(ROOT / f"icon-{groesse}.png", optimize=True)
    print(f"icon-{groesse}.png")
