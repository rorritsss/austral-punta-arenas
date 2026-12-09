"""Plantas reales de edificios de Punta Arenas desde Overture Maps (incluye OSM + Microsoft/Google ML footprints).
Guarda data/edificios_overture.json con polígonos lon/lat, altura y pisos si existen."""
import duckdb, json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
S, W, N, E = -53.195, -70.965, -53.115, -70.870
con = duckdb.connect()
for ext in ("httpfs", "spatial"):
    con.execute(f"INSTALL {ext}; LOAD {ext};")
con.execute("SET s3_region='us-west-2';")
# la última versión publicada
rels = con.execute("SELECT DISTINCT regexp_extract(file, 'release/([^/]+)/', 1) r FROM glob('s3://overturemaps-us-west-2/release/*/theme=buildings/type=building/*') ORDER BY r DESC LIMIT 1").fetchall()
rel = rels[0][0]
print("release", rel, file=sys.stderr)
q = f"""
SELECT ST_AsGeoJSON(geometry) g, height, num_floors, class, subtype,
       sources[1].dataset AS fuente
FROM read_parquet('s3://overturemaps-us-west-2/release/{rel}/theme=buildings/type=building/*', hive_partitioning=1)
WHERE bbox.xmin > {W} AND bbox.xmax < {E} AND bbox.ymin > {S} AND bbox.ymax < {N}
"""
rows = con.execute(q).fetchall()
out = []
for g, h, nf, cl, st, src in rows:
    gj = json.loads(g)
    if gj["type"] == "Polygon": rings = [gj["coordinates"][0]]
    elif gj["type"] == "MultiPolygon": rings = [p[0] for p in gj["coordinates"]]
    else: continue
    for r in rings:
        out.append({"p": [[round(x, 7), round(y, 7)] for x, y in r], "h": h, "f": nf, "c": cl, "s": src})
p = ROOT / "data" / "edificios_overture.json"
p.write_text(json.dumps({"release": rel, "edificios": out}, separators=(",", ":")), encoding="utf8")
from collections import Counter
print(len(out), "edificios", p.stat().st_size // 1024, "KB", Counter(o["s"] for o in out).most_common(5), "con altura:", sum(1 for o in out if o["h"]))
