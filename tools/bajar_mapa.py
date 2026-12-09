"""Descarga calles, edificios, agua y áreas verdes de Punta Arenas desde OpenStreetMap (Overpass)."""
import json, sys, urllib.request, urllib.parse, pathlib

# bbox: sur, oeste, norte, este (centro + barrios principales + costanera)
BBOX = (-53.195, -70.965, -53.115, -70.870)
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "osm_raw.json"

q = f"""
[out:json][timeout:180];
(
  way["highway"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["building"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["natural"~"water|coastline|wood|scrub|beach"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["leisure"~"park|pitch|garden|playground"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["landuse"~"grass|forest|cemetery|industrial|meadow|recreation_ground"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["amenity"="parking"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["man_made"="pier"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["waterway"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
);
out geom tags;
"""
data = urllib.parse.urlencode({"data": q}).encode()
req = urllib.request.Request("https://overpass-api.de/api/interpreter", data=data,
                             headers={"User-Agent": "map-game-prototype/0.1"})
with urllib.request.urlopen(req, timeout=240) as r:
    raw = r.read()
OUT.write_bytes(raw)
print("ok", len(raw)//1024, "KB", len(json.loads(raw)["elements"]), "elementos")
