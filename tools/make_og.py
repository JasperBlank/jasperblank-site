"""Draws the picture shown when the site is shared (LinkedIn, WhatsApp, Slack): public/og-image.png,
1200 x 630, in the front page's style: the sandstone frame with greenhouse windows, and one wide
paper tile holding the logo, name and introduction.

    python tools/make_og.py        (after make_scene.py and make_logo.py: it uses their pictures)
"""
import math
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = os.path.join(ROOT, "node_modules", "@fontsource", "barlow", "files")
OUT = os.path.join(ROOT, "public", "og-image.png")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
W, H = 1200, 630
R = 118  # corner to centre of one window in the frame
GAP = 16

url = lambda p: "file:///" + p.replace("\\", "/")


def hexagon(cx, cy, r):
    return "M" + "L".join(f"{cx + r * math.cos(k * math.pi / 3):.1f} {cy + r * math.sin(k * math.pi / 3):.1f}" for k in range(6)) + "Z"


def page():
    dx, dy = 1.5 * R, math.sqrt(3) * R
    r = R - GAP / math.sqrt(3)
    holes = ""
    for c in range(-1, 8):
        for rw in range(-1, 4):
            holes += hexagon(W / 2 + (c - 3) * dx, H / 2 + (rw - 1) * dy + (dy / 2 if c % 2 else 0), r)
    # the tile: a hexagon stretched sideways
    x0, x1, y0, y1, slant = 120, W - 120, 62, H - 82, 150
    tile = f"{x0},{(y0 + y1) / 2} {x0 + slant},{y0} {x1 - slant},{y0} {x1},{(y0 + y1) / 2} {x1 - slant},{y1} {x0 + slant},{y1}"
    return f"""<!doctype html><meta charset="utf-8">
<style>
@font-face {{ font-family: B; src: url("{url(os.path.join(FILES, 'barlow-latin-700-normal.woff2'))}") format("woff2"); font-weight: 700; }}
@font-face {{ font-family: B; src: url("{url(os.path.join(FILES, 'barlow-latin-400-normal.woff2'))}") format("woff2"); font-weight: 400; }}
html, body {{ margin: 0; }}
body {{ position: relative; width: {W}px; height: {H}px; overflow: hidden; background: #d6e8de; font-family: B; color: #2a2018; }}
.far, .mid {{ position: absolute; left: 0; width: {W}px; }}
.far {{ top: -60px; }}
.mid {{ top: -40px; }}
svg {{ position: absolute; inset: 0; }}
.text {{ position: absolute; inset: {y0}px {x0 + 50}px {H - y1}px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }}
.text img {{ width: 124px; height: 124px; margin-bottom: 2px; }}
h1 {{ margin: 0; font: 700 92px/1.05 B; letter-spacing: -1px; }}
p {{ margin: 12px 0 0; color: #6f5f50; font: 400 30px/1.3 B; }}
.site {{ margin-top: 14px; color: #b0560a; font: 700 24px/1 B; letter-spacing: 1.5px; text-transform: uppercase; }}
</style>
<img class="far" src="{url(os.path.join(ROOT, 'public', 'scene', 'far.webp'))}">
<img class="mid" src="{url(os.path.join(ROOT, 'public', 'scene', 'mid.webp'))}">
<svg width="{W}" height="{H}">
  <path d="M0 0H{W}V{H}H0Z{holes}" fill="hsl(32 17% 57%)" fill-rule="evenodd" stroke="hsl(32 22% 69%)" stroke-width="2"/>
  <g stroke-linejoin="round" stroke-width="26">
    <polygon points="{tile}" transform="translate(0 16)" fill="hsl(32 22% 80%)" stroke="hsl(32 22% 80%)"/>
    <polygon points="{tile}" transform="translate(0 30)" fill="none" stroke="rgb(0 0 0 / 0.12)" stroke-width="30"/>
    <polygon points="{tile}" transform="translate(0 16)" fill="hsl(32 22% 80%)" stroke="hsl(32 22% 80%)"/>
    <polygon points="{tile}" fill="#faf5ec" stroke="#faf5ec"/>
  </g>
</svg>
<div class="text">
  <img src="{url(os.path.join(ROOT, 'public', 'JB_logo.png'))}">
  <h1>Jasper Blank</h1>
  <p>Robotics engineer moving into AI safety. I research how<br>AI models work on the inside and where their values come from.</p>
  <div class="site">jasperblank.com</div>
</div>"""


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "og.html")
        with open(src, "w", encoding="utf-8") as f:
            f.write(page())
        subprocess.run(
            [CHROME, "--headless=new", "--hide-scrollbars", f"--window-size={W},{H}", "--virtual-time-budget=4000",
             "--allow-file-access-from-files", f"--screenshot={sys.argv[1] if len(sys.argv) > 1 else OUT}", url(src)],
            check=True, stderr=subprocess.DEVNULL,
        )
    print("preview image written")
