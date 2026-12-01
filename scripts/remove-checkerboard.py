#!/usr/bin/env python3
"""
Retire le damier gris et blanc « de transparence » dessiné dans une image (.jpg, ou .png sans vraie
transparence) et produit un .webp à fond réellement transparent, recadré et redimensionné.

Usage (depuis la racine du projet) :
    python3 scripts/remove-checkerboard.py src/assets/illustrations/guide.jpg
    python3 scripts/remove-checkerboard.py src/assets/illustrations/*.jpg --shadow feet --size 640

Options :
    --size N         côté du carré final, en pixels (défaut 512)
    --shadow MODE    ombre refaite sous le dessin : tile (large, pour une île), feet (étroite, pour un
                     personnage), none (aucune, pour un emblème). Défaut : tile
    --no-crop        garde les marges d'origine au lieu de recadrer sur le dessin
    --keep-in-place  ne déplace pas l'original (par défaut il va dans art-originals/, hors du site)

Dépendances : Pillow et numpy (pip3 install pillow numpy).
L'original n'est jamais effacé. Un aperçu sur trois fonds de couleur est écrit dans le dossier
temporaire du système : ouvrez-le pour juger du résultat avant de garder l'image.
"""
import argparse
import shutil
import sys
import tempfile
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def shift(m, dy, dx):
    out = np.zeros_like(m)
    h, w = m.shape
    ys, yd = (slice(max(dy, 0), h + min(dy, 0)), slice(max(-dy, 0), h + min(-dy, 0)))
    xs, xd = (slice(max(dx, 0), w + min(dx, 0)), slice(max(-dx, 0), w + min(-dx, 0)))
    out[ys, xs] = m[yd, xd]
    return out


def dilate(m, r):
    for _ in range(r):
        m = m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)
    return m


def erode(m, r):
    return ~dilate(~m, r)


def propagate(seed, free):
    """Étend `seed` à tous les pixels de `free` qui lui sont reliés."""
    reach = seed & free
    while True:
        grown = (reach | shift(reach, 1, 0) | shift(reach, -1, 0) | shift(reach, 0, 1) | shift(reach, 0, -1)) & free
        if (grown == reach).all():
            return reach
        reach = grown


def drop_specks(mask, min_area):
    """Retire les fragments détachés plus petits que min_area (franges de damier)."""
    h, w = mask.shape
    seen = np.zeros_like(mask)
    out = mask.copy()
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        comp = [(y0, x0)]
        seen[y0, x0] = True
        queue = deque(comp)
        while queue:
            y, x = queue.popleft()
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    comp.append((ny, nx))
                    queue.append((ny, nx))
        if len(comp) < min_area:
            for y, x in comp:
                out[y, x] = False
    return out


def cut(path):
    """Renvoie l'image en RGBA, damier et ombre d'origine retirés."""
    img = Image.open(path)
    if img.mode in ("RGBA", "LA") or "transparency" in img.info:
        alpha = np.asarray(img.convert("RGBA"))[..., 3]
        if alpha.min() < 250:
            print(f"  {path.name} : déjà transparente, rien à retirer")
            return img.convert("RGBA")
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    spread = rgb.max(2) - rgb.min(2)

    # 1. Le damier : gris neutres, frontières entre carrés comprises, reliés au bord de l'image.
    checker = (spread <= 7) & (lum > 95)
    border = np.zeros_like(checker)
    border[0, :] = border[-1, :] = True
    border[:, 0] = border[:, -1] = True
    removed = propagate(border, checker)

    # 2. L'ombre portée violette et le halo bleuté, reliés au damier retiré. Le contour sombre
    #    du dessin et ses couleurs vives bloquent la propagation.
    shadow = (lum >= 62) & (lum < 175) & (spread <= 48) & (b >= r - 4)
    glow = (b > r + 10) & (lum > 150) & (spread <= 100)
    removed = propagate(dilate(removed, 1), checker | shadow | glow) | removed

    # 3. Frange mêlée de damier au bord du dessin : on grignote un pixel, on retire les éclats, on lisse.
    keep = drop_specks(erode(~removed, 1), 700)
    alpha = Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))
    a = np.clip((np.asarray(alpha).astype(np.float32) / 255 - 0.4) / 0.35, 0, 1)
    return Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8), "RGBA")


def add_shadow(art, mode):
    if mode == "none":
        return art
    a = np.asarray(art)[..., 3]
    ys, xs = np.nonzero(a > 40)
    if len(xs) == 0:
        return art
    x0, x1, y1 = xs.min(), xs.max(), ys.max()
    width = x1 - x0
    h, w = a.shape
    layer = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(layer)
    if mode == "feet":
        cx, rx, ry, cy = (x0 + x1) / 2, width * 0.34, h * 0.022, y1 - h * 0.01
    else:  # tile : large, un peu sous le dessin
        cx, rx, ry, cy = (x0 + x1) / 2, width * 0.46, h * 0.05, y1 + h * 0.035
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=90)
    layer = layer.filter(ImageFilter.GaussianBlur(h * 0.02))
    canvas = Image.new("RGBA", (w, h), (43, 29, 110, 0))
    canvas.putalpha(layer)
    canvas.alpha_composite(art)
    return canvas


def crop_square(img, margin=0.04):
    a = np.asarray(img)[..., 3]
    ys, xs = np.nonzero(a > 40)
    if len(xs) == 0:
        return img
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    side = int(max(x1 - x0, y1 - y0) * (1 + margin * 2))
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    box = (cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)
    return img.crop(box)  # les zones hors image restent transparentes


def preview(img, name):
    size = img.size[0]
    sheet = Image.new("RGB", (size * 3, size))
    for i, color in enumerate([(255, 0, 255), (240, 238, 255), (29, 22, 80)]):
        bg = Image.new("RGBA", img.size, color + (255,))
        bg.alpha_composite(img)
        sheet.paste(bg.convert("RGB"), (size * i, 0))
    out = Path(tempfile.gettempdir()) / f"{name}-apercu.png"
    sheet.save(out)
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("files", nargs="+", type=Path)
    p.add_argument("--size", type=int, default=512)
    p.add_argument("--shadow", choices=["tile", "feet", "none"], default="tile")
    p.add_argument("--no-crop", action="store_true")
    p.add_argument("--keep-in-place", action="store_true")
    args = p.parse_args()

    for path in args.files:
        if not path.is_file():
            print(f"Introuvable : {path}")
            continue
        print(f"{path.name} …")
        art = add_shadow(cut(path), args.shadow)
        if not args.no_crop:
            art = crop_square(art)
        else:
            side = max(art.size)
            sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
            sq.paste(art, ((side - art.size[0]) // 2, (side - art.size[1]) // 2))
            art = sq
        art = art.resize((args.size, args.size), Image.LANCZOS)
        out = path.with_suffix(".webp")
        if path.suffix.lower() != ".webp" and not args.keep_in_place:
            originals = Path("art-originals")
            originals.mkdir(exist_ok=True)
            shutil.move(str(path), originals / path.name)
            print(f"  original gardé dans {originals / path.name}")
        art.save(out, "WEBP", quality=92, method=6)
        print(f"  écrit {out} ({out.stat().st_size // 1024} Ko)\n  aperçu à ouvrir : {preview(art, path.stem)}")


if __name__ == "__main__":
    sys.exit(main())
