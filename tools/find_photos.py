"""Lists public-domain / CC0 photo candidates on Wikimedia Commons and saves small previews.

    python tools/find_photos.py "search words" ["more words" ...]
"""
import json, os, sys, time, urllib.parse, urllib.request

OUT = os.path.join(os.path.dirname(__file__), "..", "scene-src", "thumbs")
UA = {"User-Agent": "site-image-research/1.0"}

def get(url, tries=4):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
        except Exception as e:
            if i == tries - 1: raise
            time.sleep(4 * (i + 1))

index = {}
ipath = os.path.join(OUT, "index.json")
if os.path.exists(ipath): index = json.load(open(ipath))
for term in sys.argv[1:]:
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "format": "json", "generator": "search", "gsrsearch": term + " filetype:bitmap",
        "gsrnamespace": 6, "gsrlimit": 40, "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": 330})
    d = json.loads(get(url))
    n = 0
    for p in sorted(d.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0)):
        ii = p["imageinfo"][0]
        lic = ii.get("extmetadata", {}).get("LicenseShortName", {}).get("value", "")
        if not (lic.startswith("CC0") or "Public domain" in lic or lic == "No restrictions"): continue
        if p["title"] in index or ii["width"] < 2000 or n >= 10: continue
        k = "t%03d" % len(index)
        try:
            open(os.path.join(OUT, k + ".jpg"), "wb").write(get(ii["thumburl"]))
        except Exception as e:
            print("thumb failed", p["title"], e); continue
        index[p["title"]] = {"k": k, "w": ii["width"], "h": ii["height"], "mb": round(ii["size"] / 1e6, 1), "lic": lic, "url": ii["url"]}
        n += 1
        time.sleep(1.2)
    print(term, "->", n)
    time.sleep(3)
json.dump(index, open(ipath, "w"), indent=1)
