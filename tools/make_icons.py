"""Genera los iconos de la app instalable (icons/*.png). Uso: python -I tools/make_icons.py"""
from PIL import Image, ImageDraw, ImageFont
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = next((f for f in ('C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf') if os.path.exists(f)), None)


def icono(n):
    img = Image.new('RGB', (n, n), '#5b5bd6')
    px = img.load()
    for y in range(n):                     # degradado diagonal morado
        for x in range(n):
            t = (x + y) / (2 * n)
            px[x, y] = (int(91 + 48 * t), int(91 + 1 * t), int(214 + 32 * t))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(FONT, int(n * 0.42)) if FONT else ImageFont.load_default()
    texto = 'EX'
    box = d.textbbox((0, 0), texto, font=f)
    d.text(((n - (box[2] - box[0])) / 2 - box[0], (n - (box[3] - box[1])) / 2 - box[1]), texto, fill='white', font=f)
    return img


os.makedirs(os.path.join(ROOT, 'icons'), exist_ok=True)
for nombre, n in (('icon-192.png', 192), ('icon-512.png', 512), ('apple-touch-icon.png', 180)):
    icono(n).save(os.path.join(ROOT, 'icons', nombre))
print('iconos listos')
