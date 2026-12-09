"""Builds the three greenhouse layers seen through the empty hexagon windows, from real photos.

    python tools/fetch_photos.py     (once: downloads the photos into scene-src/photos/)
    python tools/make_scene.py

Writes public/scene/far.webp (the glass dome, fading down into the waterfall), mid.webp (palms cut
out of their sky) and near.webp (fern fronds cut out of a black background). The page moves the
three at different speeds. All photos are public domain or CC0; see scene-src/photos/SOURCES.txt.

Everything is washed towards a pale green and slightly blurred on purpose: the scene is a quiet
backdrop and must not pull the eye from the tiles.
"""
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "scene-src", "photos")
CUT = os.path.join(ROOT, "scene-src", "cutouts")
OUT = os.path.join(ROOT, "public", "scene")
S = 2  # layers are laid out on a 1400-wide plan and written S times that size
W = 1400 * S
WASH = (214, 232, 222)  # the pale green everything fades towards


def photo(key):
    return Image.open(os.path.join(SRC, key + ".jpg")).convert("RGB")


def fit_width(im, w):
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def wash(im, amount, blur=0.0):
    """Lowers contrast by mixing towards WASH; keeps any transparency."""
    rgba = im.convert("RGBA")
    a = rgba.getchannel("A")
    rgb = Image.blend(rgba.convert("RGB"), Image.new("RGB", im.size, WASH), amount)
    if blur:
        # blur colour and alpha together so cut edges stay soft, not haloed
        pre = np.asarray(rgb, np.float32) * (np.asarray(a, np.float32)[..., None] / 255)
        pre = np.asarray(Image.fromarray(pre.astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)), np.float32)
        a = a.filter(ImageFilter.GaussianBlur(blur))
        an = np.maximum(np.asarray(a, np.float32)[..., None] / 255, 1e-3)
        rgb = Image.fromarray(np.clip(pre / an, 0, 255).astype(np.uint8))
    rgb.putalpha(a)
    return rgb


def cut_model(key):
    """Cuts the main subject out with the rembg background-removal model (cached on disk)."""
    os.makedirs(CUT, exist_ok=True)
    dst = os.path.join(CUT, key + ".png")
    if os.path.exists(dst):
        return Image.open(dst).convert("RGBA")
    from rembg import new_session, remove
    global _session
    try:
        _session
    except NameError:
        _session = new_session("u2net")
    out = remove(photo(key), session=_session, post_process_mask=True).convert("RGBA")
    out.save(dst)
    return out


def cut_sky(key):
    """Cuts foliage out of a bright or blue sky by colour, for photos the model handles badly."""
    im = photo(key)
    a = np.asarray(im, np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-3)
    white = np.clip((mx - 0.72) / 0.18, 0, 1) * np.clip((0.22 - sat) / 0.12, 0, 1)
    blue = np.clip((b - np.maximum(r, g) - 0.02) / 0.08, 0, 1) * np.clip((mx - 0.45) / 0.2, 0, 1)
    alpha = 1 - np.maximum(white, blue)
    out = im.convert("RGBA")
    out.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)))
    return out


def cut_black(key):
    """Cuts lit leaves out of a black background: brightness becomes opacity."""
    im = photo(key)
    a = np.asarray(im, np.float32) / 255
    alpha = np.clip((a.max(-1) - 0.07) / 0.16, 0, 1)
    out = im.convert("RGBA")
    out.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
    return out


def feather(im, left, top, right, bottom):
    """Fades the picture out towards its edges (fractions of its size), so no photo border shows."""
    w, h = im.size
    x = np.arange(w) / w
    y = np.arange(h) / h
    fx = np.clip(x / max(left, 1e-6), 0, 1) * np.clip((1 - x) / max(right, 1e-6), 0, 1)
    fy = np.clip(y / max(top, 1e-6), 0, 1) * np.clip((1 - y) / max(bottom, 1e-6), 0, 1)
    ramp = np.outer(fy, fx) ** 1.3
    a = np.asarray(im.getchannel("A"), np.float32) * ramp
    out = im.copy()
    out.putalpha(Image.fromarray(a.astype(np.uint8)))
    return out


def trim(im):
    box = im.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    return im.crop(box) if box else im


def place(canvas, im, x, y, width, flip=False, turn=0):
    x, y, width = x * S, y * S, width * S
    im = fit_width(im, width)
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if turn:
        im = im.rotate(turn, expand=True, resample=Image.BICUBIC)
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    layer.paste(im, (round(x), round(y)))  # may hang over the edge
    canvas.alpha_composite(layer)


def far():
    H = 1600 * S
    dome = fit_width(photo("t000"), 1500 * S).crop((50 * S, 0, 1450 * S, 1000 * S))
    fall = fit_width(photo("t007"), W)
    img = Image.new("RGB", (W, H), WASH)
    img.paste(dome, (0, 0))
    y0 = H - fall.height
    mask = Image.new("L", fall.size, 255)
    ramp = np.clip((np.arange(fall.height) / (300.0 * S)), 0, 1) * 255  # fade in over the top of the photo
    mask = Image.fromarray(np.repeat(ramp[:, None], W, 1).astype(np.uint8))
    img.paste(fall, (0, y0), mask)
    wash(img, 0.5, blur=1.0).convert("RGB").save(os.path.join(OUT, "far.webp"), quality=80, method=6)


def mid(palms):
    H = 2100 * S
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    a, b = palms
    # (palm, left, top, width, mirrored)
    for im, x, y, w, flip in [(b, 820, 250, 640, False), (a, -120, 520, 700, False), (a, 760, 1080, 760, True), (b, -60, 1350, 600, True)]:
        place(img, im, x, y, w, flip)
    wash(img, 0.36, blur=0.7).save(os.path.join(OUT, "mid.webp"), quality=68, method=6)


def near(fern):
    H = 2700 * S
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    # fronds reaching in from both edges, top to bottom: (left, top, width, mirrored, turned)
    for x, y, w, flip, turn in [(-330, -80, 900, False, 0), (900, 420, 860, True, 14), (-380, 980, 940, False, -18),
                                (860, 1500, 900, True, -8), (-300, 2020, 860, False, 10), (980, 2250, 760, True, 0)]:
        place(img, fern, x, y, w, flip, turn)
    wash(img, 0.22, blur=1.6).save(os.path.join(OUT, "near.webp"), quality=70, method=6)


# ---------- The drawn version: Ernst Haeckel's fern plates and old fern prints ----------
DRAWN = os.path.join(ROOT, "public", "scene-drawn")


def part(key, x0, y0, x1, y1):
    """A piece of a picture, given as fractions of its size."""
    im = photo(key)
    return im.crop((round(im.width * x0), round(im.height * y0), round(im.width * x1), round(im.height * y1)))


def cut_paper(im, paper=0.70, ink=0.45):
    """Cuts a drawing off its pale paper: the darker the ink, the more solid."""
    lum = np.asarray(im.convert("L"), np.float32) / 255
    alpha = np.clip((paper - lum) / (paper - ink), 0, 1)
    out = im.convert("RGBA")
    out.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
    return out


def cut_print(im, colour=(52, 88, 68)):
    """A white fern printed on black becomes a flat green silhouette."""
    lum = np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
    alpha = np.clip((lum - 0.3) / 0.25, 0, 1)
    out = Image.new("RGBA", im.size, colour + (0,))
    out.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
    return out


def drawn():
    os.makedirs(DRAWN, exist_ok=True)
    # far: the tree-fern forest, whole
    forest = fit_width(part("t031", 0.095, 0.136, 0.842, 0.870), W)
    wash(forest, 0.5, blur=0.6).convert("RGB").save(os.path.join(DRAWN, "far.webp"), quality=78, method=6)
    # mid: the staghorn ferns, lifted off their paper
    stag = cut_paper(part("t030", 0.125, 0.14, 0.825, 0.845))
    img = Image.new("RGBA", (W, 2100 * S), (0, 0, 0, 0))
    place(img, stag, 60, 120, 1280)
    place(img, stag, 150, 1050, 1100, flip=True)
    wash(img, 0.3, blur=0.5).save(os.path.join(DRAWN, "mid.webp"), quality=50, method=6)
    # near: fern fronds as silhouettes, reaching in from the edges
    a = trim(cut_print(part("t046", 0.07, 0.03, 0.93, 0.935)))
    b = trim(cut_print(part("t047", 0.14, 0.06, 0.88, 0.965)))
    img = Image.new("RGBA", (W, 2700 * S), (0, 0, 0, 0))
    for im, x, y, w, flip, turn in [(a, -260, -120, 620, False, -62), (b, 960, 380, 520, True, 58), (b, -240, 1000, 560, False, -70),
                                    (a, 900, 1480, 640, True, 66), (a, -280, 2000, 600, False, -55), (b, 1000, 2260, 500, True, 64)]:
        place(img, im, x, y, w, flip, turn)
    wash(img, 0.25, blur=1.2).save(os.path.join(DRAWN, "near.webp"), quality=62, method=6)
    print("drawn scene written to", os.path.abspath(DRAWN))


def small():
    """Small copies (about 160 KB together) that the page shows until the full layers have loaded."""
    for name in ("far", "mid", "near"):
        img = Image.open(os.path.join(OUT, name + ".webp"))
        img = img.resize((480, round(img.height * 480 / img.width)), Image.LANCZOS)
        img.save(os.path.join(OUT, name + "-small.webp"), quality=35, alpha_quality=40, method=6)


if __name__ == "__main__":
    import sys

    if "--small" in sys.argv:
        small()
        sys.exit()

    if "--drawn" in sys.argv:
        drawn()
        sys.exit()
    os.makedirs(OUT, exist_ok=True)
    # The palms are keyed out of their sky by colour: the rembg model (cut_model) kept the trunks
    # and dropped the fronds on these two photos.
    a = cut_sky("t008")
    a = feather(a, 0.12, 0.02, 0.12, 0.4)
    b = cut_sky("t009")
    b = b.crop((round(b.width * 0.36), round(b.height * 0.08), b.width, round(b.height * 0.86)))
    b = feather(b, 0.22, 0.05, 0.06, 0.4)
    palms = [a, b]
    far()
    mid(palms)
    near(trim(cut_black("t011")))
    small()
    print("scene written to", os.path.abspath(OUT))
