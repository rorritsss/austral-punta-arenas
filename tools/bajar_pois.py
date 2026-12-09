"""Descarga puntos de interés y nombres de barrios de Punta Arenas (Overpass)."""
import json, urllib.request, urllib.parse, pathlib
URLS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
B = "(-53.195,-70.965,-53.115,-70.870)"
q = f"""
[out:json][timeout:120];
(
  nwr["tourism"~"museum|attraction|viewpoint|artwork|hotel|information"]["name"]{B};
  nwr["historic"]["name"]{B};
  nwr["amenity"~"place_of_worship|hospital|university|college|school|fuel|police|fire_station|bus_station|casino|townhall|theatre|cinema|marketplace|ferry_terminal|bank|restaurant|bar|pub|cafe|fast_food"]["name"]{B};
  nwr["shop"~"mall|supermarket|department_store"]["name"]{B};
  nwr["leisure"~"stadium|sports_centre|park"]["name"]{B};
  nwr["landuse"="cemetery"]{B};
  nwr["aeroway"="aerodrome"]{B};
  nwr["place"~"suburb|neighbourhood|quarter"]["name"]{B};
);
out center tags;
"""
import time
raw = None
for url in URLS * 2:
    try:
        req = urllib.request.Request(url, data=urllib.parse.urlencode({"data": q}).encode(),
                                     headers={"User-Agent": "map-game-prototype/0.1"})
        raw = urllib.request.urlopen(req, timeout=180).read()
        json.loads(raw); break
    except Exception as ex:
        print("falló", url, ex); raw = None; time.sleep(5)
pathlib.Path(__file__).resolve().parent.parent.joinpath("data", "pois_raw.json").write_bytes(raw)
print(len(json.loads(raw)["elements"]), "elementos")
