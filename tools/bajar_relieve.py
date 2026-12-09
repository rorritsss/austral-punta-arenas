"""Descarga elevación (tiles Terrarium, AWS Open Data: SRTM/GMTED) y semáforos/pasos de cebra (Overpass)."""
import math, json, io, time, pathlib, urllib.request, urllib.parse
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUTD = ROOT / "data" / "terreno"; OUTD.mkdir(parents=True, exist_ok=True)
S, W, N, E = -53.195, -70.965, -53.115, -70.870
Z = 14
def tile(lat, lon):
    n = 2 ** Z
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    return x, y
x0, y0 = tile(N, W); x1, y1 = tile(S, E)
for tx in range(x0, x1 + 1):
    for ty in range(y0, y1 + 1):
        f = OUTD / f"{Z}_{tx}_{ty}.png"
        if f.exists(): continue
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png"
        f.write_bytes(urllib.request.urlopen(url, timeout=60).read())
print("tiles", (x1 - x0 + 1) * (y1 - y0 + 1), "en", OUTD)

q = f"""[out:json][timeout:90];
(node["highway"="traffic_signals"]({S},{W},{N},{E});
 node["highway"="stop"]({S},{W},{N},{E});
 node["highway"="crossing"]["crossing"~"zebra|marked|traffic_signals|uncontrolled"]({S},{W},{N},{E});
 node["crossing_ref"="zebra"]({S},{W},{N},{E}););
out;"""
for url in ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter",
            "https://maps.mail.ru/osm/tools/overpass/api/interpreter"] * 2:
    try:
        req = urllib.request.Request(url, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": "map-game-prototype/0.1"})
        raw = urllib.request.urlopen(req, timeout=120).read(); json.loads(raw); break
    except Exception as ex:
        print("falló", url, ex); time.sleep(5)
(ROOT / "data" / "senales_raw.json").write_bytes(raw)
from collections import Counter
print(Counter(e["tags"].get("highway", "cruce") for e in json.loads(raw)["elements"]))
