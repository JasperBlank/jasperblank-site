"""Downloads the public-domain photos the greenhouse scene is cut from, into scene-src/photos/.

    python tools/fetch_photos.py

Needs scene-src/thumbs/index.json from tools/find_photos.py. Writes SOURCES.txt beside the photos
with each one's title, licence and Wikimedia Commons page.
"""
import json
import os
import time
import urllib.parse
import urllib.request

ROOT = os.path.join(os.path.dirname(__file__), "..", "scene-src")
WANT = {"t000", "t007", "t008", "t009", "t011", "t030", "t031", "t046", "t047"}  # photos, then drawings

idx = json.load(open(os.path.join(ROOT, "thumbs", "index.json"), encoding="utf-8"))
out = os.path.join(ROOT, "photos")
os.makedirs(out, exist_ok=True)
credits = []
for title, m in idx.items():
    if m["k"] not in WANT:
        continue
    url = m["url"]  # the full-size original
    dst = os.path.join(out, m["k"] + ".jpg")
    page = "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"))
    credits.append("%s  %s  (%s)  %s" % (m["k"], title, m["lic"], page))
    if os.path.exists(dst) and os.path.getsize(dst) > 900000:
        print(m["k"], "already here", flush=True)
        continue
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "site-image-research/1.0"})
            data = urllib.request.urlopen(req, timeout=180).read()
            open(dst, "wb").write(data)
            print(m["k"], title, m["lic"], len(data) // 1024, "KB", flush=True)
            break
        except Exception as e:
            print(m["k"], "retry", attempt, e, flush=True)
            time.sleep(6 * (attempt + 1))
    time.sleep(3)
open(os.path.join(out, "SOURCES.txt"), "w", encoding="utf-8").write("\n".join(credits) + "\n")
print("done", flush=True)
