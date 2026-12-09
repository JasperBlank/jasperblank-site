"""Draws the site logo: "JB" on a paper tile in a sandstone frame, the same flat-top hexagon the
front page is built from.

    python tools/make_logo.py

Writes public/JB_logo.png (1024 px, transparent corners) by letting Chrome draw a small page, so
the letters are set in Barlow, the site's own font.
"""
import math
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, "node_modules", "@fontsource", "barlow", "files", "barlow-latin-700-normal.woff2")
OUT = os.path.join(ROOT, "public", "JB_logo.png")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

S = 1024
FRAME = "hsl(32 17% 57%)"  # Sandstone theme: the frame
SIDE = "hsl(32 20% 44%)"  # its shaded side, so the tile stands up from the page
PAPER = "#faf5ec"
INK = "#2a2018"
THICK = 44  # height of the side under the tile
RIM = 58  # width of the sandstone frame around the paper


def hexagon(cx, cy, r):
    return " ".join(f"{cx + r * math.cos(k * math.pi / 3):.1f},{cy + r * math.sin(k * math.pi / 3):.1f}" for k in range(6))


def page():
    r = 470  # corner to centre; leaves room for the rounded outline
    cy = (S - THICK) / 2
    outer = hexagon(S / 2, cy, r)
    inner = hexagon(S / 2, cy, r - RIM)
    font = "file:///" + FONT.replace("\\", "/")
    return f"""<!doctype html><meta charset="utf-8">
<style>
@font-face {{ font-family: B; src: url("{font}") format("woff2"); font-weight: 700; }}
html, body {{ margin: 0; background: transparent; }}
svg {{ display: block; }}
text {{ font: 700 560px B; letter-spacing: -10px; }}
</style>
<svg width="{S}" height="{S}" viewBox="0 0 {S} {S}">
  <g stroke-linejoin="round" stroke-width="56">
    <polygon points="{outer}" transform="translate(0 {THICK})" fill="{SIDE}" stroke="{SIDE}"/>
    <polygon points="{outer}" fill="{FRAME}" stroke="{FRAME}"/>
    <polygon points="{inner}" fill="{PAPER}" stroke="{PAPER}" stroke-width="30"/>
  </g>
  <text x="{S / 2}" y="{cy + 193}" text-anchor="middle" fill="{INK}">JB</text>
</svg>"""


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "logo.html")
        with open(src, "w", encoding="utf-8") as f:
            f.write(page())
        subprocess.run(
            [CHROME, "--headless=new", "--hide-scrollbars", "--default-background-color=00000000",
             f"--window-size={S},{S}", "--virtual-time-budget=3000", "--allow-file-access-from-files",
             f"--screenshot={sys.argv[1] if len(sys.argv) > 1 else OUT}", "file:///" + src.replace("\\", "/")],
            check=True, stderr=subprocess.DEVNULL,
        )
    print("logo written")
