"""Convierte data/osm_raw.json en game/map.js (metros locales, listo para el juego).

- Proyecta lat/lon a metros (x este, y sur) con origen en la Plaza de Armas.
- Calles con ancho por categoría + grafo para tráfico.
- Edificios reales de OSM + relleno procedural de casas donde OSM no tiene
  (Punta Arenas está poco mapeada en edificios).
- Mar del Estrecho como polígono a partir de la línea de costa.
"""
import json, math, random, pathlib
import numpy as np
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "osm_raw.json"
OUT = ROOT / "game" / "map.js"

LAT0, LON0 = -53.16260, -70.90810          # Plaza Muñoz Gamero
KX = math.cos(math.radians(LAT0)) * 111320.0
KY = 110540.0
random.seed(7)

def P(pt):
    return (round((pt["lon"] - LON0) * KX, 1), round(-(pt["lat"] - LAT0) * KY, 1))

ROAD_W = {  # ancho en metros
    "trunk": 14, "trunk_link": 8, "primary": 12, "primary_link": 8,
    "secondary": 11, "secondary_link": 8, "tertiary": 9, "tertiary_link": 7,
    "residential": 7.5, "unclassified": 7, "living_street": 6.5, "service": 4.5,
    "track": 4, "raceway": 8,
    "pedestrian": 4, "footway": 2.2, "path": 2, "cycleway": 2.2, "steps": 2.5,
}
DRIVABLE = {"trunk", "trunk_link", "primary", "primary_link", "secondary", "secondary_link",
            "tertiary", "tertiary_link", "residential", "unclassified", "living_street"}
AREA_KIND = {
    ("natural", "water"): "water", ("natural", "wood"): "wood", ("natural", "scrub"): "wood",
    ("natural", "beach"): "beach", ("leisure", "park"): "park", ("leisure", "garden"): "park",
    ("leisure", "playground"): "park", ("leisure", "pitch"): "pitch",
    ("landuse", "grass"): "grass", ("landuse", "meadow"): "grass", ("landuse", "forest"): "wood",
    ("landuse", "cemetery"): "cemetery", ("landuse", "industrial"): "industrial",
    ("landuse", "recreation_ground"): "park", ("amenity", "parking"): "parking",
    ("man_made", "pier"): "pier",
}

els = json.loads(RAW.read_text(encoding="utf8"))["elements"]
roads, buildings, areas, rivers, coast = [], [], [], [], []
for e in els:
    t = e.get("tags", {})
    g = e.get("geometry")
    if not g or len(g) < 2:
        continue
    pts = [P(p) for p in g]
    if "highway" in t and t["highway"] in ROAD_W:
        if t.get("area") == "yes":
            continue
        roads.append({"k": t["highway"], "n": t.get("name", ""), "p": pts,
                      "o": 1 if t.get("oneway") == "yes" else 0,
                      **({"b": 1} if t.get("bridge") in ("yes", "viaduct") else {})})
    elif "building" in t:
        lv = t.get("building:levels")
        try:
            lv = float(lv) if lv else None
        except ValueError:
            lv = None
        buildings.append({"p": pts[:-1] if pts[0] == pts[-1] else pts, "lv": lv,
                          "n": t.get("name", ""), "t": t["building"]})
    elif t.get("natural") == "coastline":
        coast.append(pts)
    elif "waterway" in t:
        # cauces de Punta Arenas (MOP/DOH + Street View): Las Minas canalizado con muros de hormigón,
        # ~11 m de ancho y ~2.8 m bajo la calle; La Mano en zanjón con taludes; esteros más chicos.
        nm = t.get("name", "")
        low = nm.lower()
        if "minas" in low:   w, dep, kind = 11, 2.8, "canal"
        elif "mano" in low:  w, dep, kind = 6, 3.0, "zanjon"
        elif t["waterway"] == "river": w, dep, kind = 7, 2.0, "zanjon"
        elif t["waterway"] in ("stream", "ditch"): w, dep, kind = 3, 1.3, "zanjon"
        else: w, dep, kind = 3, 0.8, "zanjon"
        rivers.append({"p": pts, "w": w, "d": dep, "t": kind, "n": nm,
                       **({"u": 1} if t.get("tunnel") in ("yes", "culvert") else {})})
    else:
        for (k, v), kind in AREA_KIND.items():
            if t.get(k) == v:
                if kind == "pier" and pts[0] != pts[-1]:
                    roads.append({"k": "pier", "n": t.get("name", "Muelle"), "p": pts, "o": 0})
                else:
                    areas.append({"k": kind, "p": pts})
                break

# --- Mar: unir la costa (sur->norte, agua a la derecha = este) y cerrar hacia el este
coast.sort(key=lambda c: -c[0][1])  # empieza el más al sur (y mayor)
line = list(coast[0])
for c in coast[1:]:
    line += c[1:]
xs = [p[0] for p in line]
far_e = max(xs) + 4000
sea = line + [(far_e, line[-1][1] - 3000), (far_e, line[0][1] + 3000)]

# --- Límites
allx = [p[0] for r in roads for p in r["p"]]
ally = [p[1] for r in roads for p in r["p"]]
minx, maxx, miny, maxy = min(allx) - 100, max(allx) + 100, min(ally) - 100, max(ally) + 100

# --- Grilla de ocupación (2 m) para rellenar casas
CELL = 2.0
W = int((maxx - minx) / CELL) + 1
H = int((maxy - miny) / CELL) + 1
img = Image.new("L", (W, H), 0)
dr = ImageDraw.Draw(img)
def g(p):
    return ((p[0] - minx) / CELL, (p[1] - miny) / CELL)
dr.polygon([g(p) for p in sea], fill=255)
for a in areas:
    if a["k"] in ("water", "park", "pitch", "cemetery", "beach", "parking", "wood"):
        if len(a["p"]) >= 3:
            dr.polygon([g(p) for p in a["p"]], fill=255)
for b in buildings:
    if len(b["p"]) >= 3:
        dr.polygon([g(p) for p in b["p"]], fill=255)
for r in roads:
    if r["k"] in ("footway", "path", "cycleway", "steps"):
        continue   # veredas mapeadas aparte: no bloquean casas
    w = ROAD_W.get(r["k"], 4)
    pad = 3.0 if r["k"] in DRIVABLE else 0.8   # vereda
    dr.line([g(p) for p in r["p"]], fill=255, width=max(1, int((w + 2 * pad) / CELL)), joint="curve")
for rv in rivers:
    dr.line([g(p) for p in rv["p"]], fill=255, width=int((rv["w"] + 4) / CELL))
occ = np.array(img) > 0

def rect_free(cx, cy, ux, uy, hw, hd):
    """rect centrado en (cx,cy), eje u (a lo largo de la calle), semiancho hw, semiprof hd"""
    vx, vy = -uy, ux
    for i in (-1, -0.5, 0, 0.5, 1):
        for j in (-1, -0.5, 0, 0.5, 1):
            gx = int((cx + ux * hw * i + vx * hd * j - minx) / CELL)
            gy = int((cy + uy * hw * i + vy * hd * j - miny) / CELL)
            if gx < 0 or gy < 0 or gx >= W or gy >= H or occ[gy, gx]:
                return False
    return True

def mark(poly):
    d2 = ImageDraw.Draw(img)
    d2.polygon([g(p) for p in poly], fill=255)

def poly_of(cx, cy, ux, uy, hw, hd):
    vx, vy = -uy, ux
    return [(round(cx + ux * a * hw + vx * b * hd, 1), round(cy + uy * a * hw + vy * b * hd, 1))
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

# Cerca de edificios reales = zona urbana. Usamos una grilla de 150 m para saber dónde hay ciudad.
urban = set()
for b in buildings:
    x, y = b["p"][0]
    urban.add((int(x // 150), int(y // 150)))
def is_urban(x, y):
    i, j = int(x // 150), int(y // 150)
    return any((i + a, j + c) in urban for a in (-2, -1, 0, 1, 2) for c in (-2, -1, 0, 1, 2))

proc = []
FILL = {"residential", "living_street", "tertiary", "secondary", "primary", "unclassified"}
for r in roads:
    if r["k"] not in FILL:
        continue
    w = ROAD_W[r["k"]]
    pts = r["p"]
    for a, b2 in zip(pts, pts[1:]):
        dx, dy = b2[0] - a[0], b2[1] - a[1]
        L = math.hypot(dx, dy)
        if L < 8:
            continue
        ux, uy = dx / L, dy / L
        s = 4.0
        while s < L - 4:
            hw = random.uniform(3.5, 5.5)
            hd = random.uniform(4.5, 7.5)
            for side in (1, -1):
                for setback in (3.2, 5.5):
                    off = w / 2 + setback + hd
                    cx = a[0] + ux * s + (-uy) * off * side
                    cy = a[1] + uy * s + (ux) * off * side
                    if not is_urban(cx, cy):
                        break
                    if rect_free(cx, cy, ux, uy, hw + 0.6, hd + 0.6):
                        poly = poly_of(cx, cy, ux, uy, hw, hd)
                        proc.append(poly)
                        mark(poly)
                        gx0, gy0 = int((cx - minx) / CELL), int((cy - miny) / CELL)
                        rr = int((max(hw, hd) + 1) / CELL) + 1
                        x0, y0 = max(0, gx0 - rr), max(0, gy0 - rr)
                        x1, y1 = min(W, gx0 + rr), min(H, gy0 + rr)
                        occ[y0:y1, x0:x1] = np.array(img.crop((x0, y0, x1, y1))) > 0
                        break
            s += 2 * 5.5 + 1.0

# --- Plantas REALES de edificios (Overture Maps: Google Open Buildings + Microsoft ML + OSM).
# Si existen, reemplazan el relleno procedural. Las casas chicas rectangulares conservan techo a dos aguas.
OV = ROOT / "data" / "edificios_overture.json"
if OV.exists():
    ov = json.loads(OV.read_text(encoding="utf8"))["edificios"]
    vimg = Image.new("L", (W, H), 0); vdr = ImageDraw.Draw(vimg)
    for r in roads:
        if r["k"] in DRIVABLE:
            vdr.line([g(p) for p in r["p"]], fill=255, width=max(1, int(ROAD_W[r["k"]] * 0.8 / CELL)), joint="curve")
    vocc = np.array(vimg) > 0
    proc, extra, descart = [], 0, 0
    # plazas, parques y canchas: ahí la detección automática inventa "casas" (monumentos, copas de árboles)
    def _pip(x, y, p):
        c = False; j = len(p) - 1
        for i in range(len(p)):
            if (p[i][1] > y) != (p[j][1] > y) and x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]: c = not c
            j = i
        return c
    verdes = [(min(q[0] for q in a["p"]), min(q[1] for q in a["p"]), max(q[0] for q in a["p"]), max(q[1] for q in a["p"]), a["p"])
              for a in areas if a["k"] in ("park", "pitch") and len(a["p"]) >= 3]
    en_verde = 0
    # entre la Costanera del Estrecho y el mar no hay casas (paseo, ciclovía y playa)
    def _dens(pts, st=10.0):
        out = []
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            n = max(1, int(math.hypot(bx - ax, by - ay) / st))
            out += [(ax + (bx - ax) * k / n, ay + (by - ay) * k / n) for k in range(n)]
        return out + [pts[-1]]
    costa_np = np.array(_dens(line))
    dmar = lambda x, y: float(np.min(np.hypot(costa_np[:, 0] - x, costa_np[:, 1] - y)))
    cost_pts = [q for r in roads if "Costanera del Estrecho" in r["n"] for q in _dens(r["p"])]
    cost_np = np.array(cost_pts); cost_d = np.array([dmar(x, y) for x, y in cost_pts])
    en_costa = 0
    for o in ov:
        if o["s"] == "OpenStreetMap":
            continue  # ya están como edificios OSM (con nombre)
        pts = [P({"lon": x, "lat": y}) for x, y in o["p"]]
        if len(pts) > 3 and pts[0] == pts[-1]:
            pts = pts[:-1]
        if len(pts) < 3:
            continue
        ar = abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))) / 2
        if ar < 12:
            continue
        cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
        gx, gy = int((cx - minx) / CELL), int((cy - miny) / CELL)
        if not (0 <= gx < W and 0 <= gy < H) or vocc[gy, gx]:
            descart += 1; continue  # huella mal detectada sobre la calzada
        if any(x0 <= cx <= x1 and y0 <= cy <= y1 and _pip(cx, cy, pp) for x0, y0, x1, y1, pp in verdes):
            en_verde += 1; continue
        dd = np.hypot(cost_np[:, 0] - cx, cost_np[:, 1] - cy); k = int(np.argmin(dd))
        if dd[k] < 110 and dmar(cx, cy) < cost_d[k] + 3:
            en_costa += 1; continue
        if len(pts) == 4 and ar < 260:
            # casa: lado largo primero para que la cumbrera vaya a lo largo
            d01 = math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]); d12 = math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1])
            if d01 < d12: pts = pts[1:] + pts[:1]
            proc.append(pts)
        else:
            buildings.append({"p": pts, "lv": o["f"], "n": "", "t": "yes"}); extra += 1
    print(f"Overture: casas a dos aguas {len(proc)}, otros edificios {extra}, descartados sobre calles {descart}, en plazas/parques {en_verde}, entre Costanera y mar {en_costa}")

# --- Alturas / colores. Investigación: "la ciudad de los techos rojos" (techos metálicos pintados
# de rojo; desde 1970 aparecen otros colores), casas de madera con tinglado y techo a dos aguas;
# centro con palacios neoclásicos de piedra y mansardas oscuras; galpones de zinc gris (Zona Franca).
ROOFS = ["#a83a30", "#8f2e27", "#b8503f",            # 0-2 rojos (mayoría)
         "#4f7a4a", "#3f6a8a", "#8a8f94",            # 3 verde, 4 azul, 5 zinc gris
         "#5b4a42", "#3f444c", "#b9823c", "#6d3f5c"]   # 6 café, 7 pizarra (mansarda), 8 ocre, 9 burdeo
ROOF_W = [26, 14, 8, 10, 9, 14, 6, 3, 5, 5]
WALLS = ["#e9e2cf", "#f2efe6", "#e8d68f", "#a9c6d8", "#b9d4b4", "#e4b9a0",   # tinglado pastel
         "#d8cbb0", "#c9c2b6", "#b8aa92", "#9ea3a8",                         # 6-8 piedra/estuco, 9 galpón
         "#c94f3d", "#5f8fa8"]                                               # 10-11 colores fuertes
WALL_W = [14, 12, 8, 8, 6, 6, 0, 0, 0, 0, 3, 3]
CENTRO = 480   # radio del casco histórico (m)

def area_of(poly):
    return abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(poly, poly[1:] + poly[:1]))) / 2

def bmeta(poly, lv, real, ind):
    area = area_of(poly)
    cx = sum(p[0] for p in poly) / len(poly); cy = sum(p[1] for p in poly) / len(poly)
    centro = math.hypot(cx, cy) < CENTRO
    if lv is None:
        if area > 1500: lv = random.choice([1, 2, 2, 3]) if not centro else random.choice([2, 3, 4])
        elif area > 400: lv = random.choice([1, 2, 2, 3])
        else: lv = random.choice([1, 1, 1, 2])
        if centro: lv += random.choice([0, 1, 1, 2])
    h = round(min(lv, 12) * 3.0 + random.uniform(0.5, 1.5), 1)
    if real and centro and area > 150:          # palacios / edificios del centro
        c, w = random.choice([7, 7, 5, 6, 0]), random.choice([6, 7, 8, 1])
    elif ind or area > 2500:                    # galpones, zona franca, supermercados
        c, w = random.choice([5, 5, 0, 4]), 9
    else:
        c = random.choices(range(len(ROOFS)), ROOF_W)[0]
        w = random.choices(range(len(WALLS)), WALL_W)[0]
    return h, c, w

# zonas industriales (para galpones)
ind_polys = [a["p"] for a in areas if a["k"] == "industrial" and len(a["p"]) >= 3]
def in_poly(x, y, p):
    c = False; j = len(p) - 1
    for i in range(len(p)):
        if (p[i][1] > y) != (p[j][1] > y) and x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]:
            c = not c
        j = i
    return c
def is_ind(poly):
    x = sum(p[0] for p in poly) / len(poly); y = sum(p[1] for p in poly) / len(poly)
    return any(in_poly(x, y, ip) for ip in ind_polys)

B = []
for b in buildings:
    if len(b["p"]) < 3:
        continue
    h, c, w = bmeta(b["p"], b["lv"], True, is_ind(b["p"]))
    B.append({"p": b["p"], "h": h, "c": c, "w": w, **({"n": b["n"]} if b["n"] else {})})
for poly in proc:
    h, c, w = bmeta(poly, None, False, False)
    B.append({"p": poly, "h": h, "c": c, "w": w, "x": 1})

# --- Árboles: plazas, parques, bandejones (Colón, Bulnes, España, Independencia) y cipreses del cementerio
rimg = Image.new("L", (W, H), 0); rdr = ImageDraw.Draw(rimg)
for r in roads:
    rdr.line([g(p) for p in r["p"]], fill=255, width=max(1, int((ROAD_W.get(r["k"], 4) + 1.5) / CELL)), joint="curve")
for bb in B:
    rdr.polygon([g(p) for p in bb["p"]], fill=255)
rocc = np.array(rimg) > 0
TREES = []
DENS = {"park": 1 / 160, "cemetery": 1 / 45, "wood": 1 / 60, "grass": 1 / 900}
for a in areas:
    d = DENS.get(a["k"])
    if not d or len(a["p"]) < 3:
        continue
    xs = [p[0] for p in a["p"]]; ys = [p[1] for p in a["p"]]
    n = int(area_of(a["p"]) * d)
    n = min(n, 3000)
    tries = 0
    while n > 0 and tries < n * 4 + 20:
        tries += 1
        x = random.uniform(min(xs), max(xs)); y = random.uniform(min(ys), max(ys))
        if not in_poly(x, y, a["p"]):
            continue
        gx, gy = int((x - minx) / CELL), int((y - miny) / CELL)
        if 0 <= gx < W and 0 <= gy < H and rocc[gy, gx]:
            continue
        kind = 1 if a["k"] == "cemetery" or random.random() < 0.12 else 0   # 1 = ciprés
        TREES.append([round(x, 1), round(y, 1), kind, round(random.uniform(0.8, 1.3), 2)])
        n -= 1

# --- Puntos de interés y barrios
POI_CAT = [
    ("tourism", "museum", "museo"), ("tourism", "attraction", "hito"), ("tourism", "viewpoint", "mirador"),
    ("tourism", "artwork", "hito"), ("historic", "castle", "palacio"), ("historic", "memorial", "monumento"),
    ("historic", "monument", "monumento"), ("historic", "building", "hito"), ("historic", "tomb", "monumento"),
    ("historic", "wreck", "hito"), ("historic", "ruins", "hito"),
    ("amenity", "place_of_worship", "iglesia"), ("amenity", "hospital", "hospital"), ("amenity", "police", "carabineros"),
    ("amenity", "fire_station", "bomberos"), ("amenity", "university", "educacion"), ("amenity", "college", "educacion"),
    ("amenity", "bus_station", "bus"), ("amenity", "cinema", "cine"), ("amenity", "theatre", "cine"),
    ("amenity", "townhall", "gobierno"), ("amenity", "marketplace", "tienda"), ("amenity", "casino", "cine"),
    ("amenity", "fuel", "bencina"), ("shop", "mall", "mall"), ("shop", "department_store", "tienda"),
    ("shop", "supermarket", "super"), ("leisure", "stadium", "estadio"), ("leisure", "sports_centre", "deporte"),
    ("leisure", "park", "plaza"), ("landuse", "cemetery", "cementerio"),
    ("amenity", "restaurant", "comida"), ("amenity", "cafe", "comida"), ("amenity", "fast_food", "comida"),
    ("amenity", "bar", "comida"), ("amenity", "pub", "comida"), ("tourism", "hotel", "hotel"),
]
POIS, BARRIOS = [], []
praw = ROOT / "data" / "pois_raw.json"
if praw.exists():
    seen = set()
    for e in json.loads(praw.read_text(encoding="utf8"))["elements"]:
        t = e.get("tags", {})
        ll = e.get("center") or ({"lat": e["lat"], "lon": e["lon"]} if "lat" in e else None)
        if not ll:
            continue
        x, y = P(ll)
        name = t.get("name", "")
        if t.get("place") in ("suburb", "neighbourhood", "quarter"):
            BARRIOS.append({"n": name, "x": x, "y": y}); continue
        cat = next((c for k, v, c in POI_CAT if t.get(k) == v), None)
        if not cat:
            continue
        if cat == "cementerio" and not name:
            continue
        key2 = (name, round(x / 30), round(y / 30))
        if key2 in seen:
            continue
        seen.add(key2)
        POIS.append({"n": name, "c": cat, "x": x, "y": y})

# --- Relieve: grilla de alturas (m) cada 25 m desde tiles Terrarium (AWS Open Data)
DEM = None
TDIR = ROOT / "data" / "terreno"
if TDIR.exists() and any(TDIR.iterdir()):
    tiles = {}
    for tf in TDIR.glob("*.png"):
        z_, tx, ty = map(int, tf.stem.split("_"))
        tiles[(tx, ty)] = np.asarray(Image.open(tf).convert("RGB"), dtype=np.float64)
    ZT = z_
    def elev(lat, lon):
        n = 2 ** ZT * 256
        px = (lon + 180) / 360 * n
        py = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
        def at(ix, iy):
            t = tiles.get((ix // 256, iy // 256))
            if t is None: return 0.0
            r, g_, b_ = t[iy % 256, ix % 256]
            return r * 256 + g_ + b_ / 256 - 32768
        ix, iy = int(px), int(py); fx, fy = px - ix, py - iy
        return (at(ix, iy) * (1 - fx) * (1 - fy) + at(ix + 1, iy) * fx * (1 - fy)
                + at(ix, iy + 1) * (1 - fx) * fy + at(ix + 1, iy + 1) * fx * fy)
    STEP = 25.0
    DW = int((maxx - minx) / STEP) + 2; DH = int((maxy - miny) / STEP) + 2
    grid = []
    for j in range(DH):
        for i in range(DW):
            x = minx + i * STEP; y = miny + j * STEP
            lat = LAT0 - y / KY; lon = LON0 + x / KX
            grid.append(max(0.0, elev(lat, lon)))
    # suavizado 3x3 (el SRTM tiene ruido de ~1-2 m)
    gA = np.array(grid).reshape(DH, DW)
    pad = np.pad(gA, 1, mode="edge")
    gA = sum(pad[1 + dj:DH + 1 + dj, 1 + di:DW + 1 + di] for dj in (-1, 0, 1) for di in (-1, 0, 1)) / 9
    # el mar queda en 0
    sea_mask = Image.new("L", (DW, DH), 0)
    ImageDraw.Draw(sea_mask).polygon([((p[0] - minx) / STEP, (p[1] - miny) / STEP) for p in sea], fill=255)
    seaM = np.array(sea_mask) > 0
    gA[seaM] = 0
    # el SRTM (30 m) es tosco en la orilla: limitar la tierra cercana al mar a una rampa suave
    # (la Costanera es plana y el centro sube ~3-5 % hacia el oeste). Distancia al mar por chamfer.
    INF = 1e9
    dist = np.where(seaM, 0.0, INF)
    d1, d2 = STEP, STEP * 1.4142
    for _ in range(2):
        for j in range(DH):
            for i in range(DW):
                if dist[j, i] == 0: continue
                v = dist[j, i]
                if i > 0: v = min(v, dist[j, i - 1] + d1)
                if j > 0:
                    v = min(v, dist[j - 1, i] + d1)
                    if i > 0: v = min(v, dist[j - 1, i - 1] + d2)
                    if i < DW - 1: v = min(v, dist[j - 1, i + 1] + d2)
                dist[j, i] = v
        for j in range(DH - 1, -1, -1):
            for i in range(DW - 1, -1, -1):
                if dist[j, i] == 0: continue
                v = dist[j, i]
                if i < DW - 1: v = min(v, dist[j, i + 1] + d1)
                if j < DH - 1:
                    v = min(v, dist[j + 1, i] + d1)
                    if i < DW - 1: v = min(v, dist[j + 1, i + 1] + d2)
                    if i > 0: v = min(v, dist[j + 1, i - 1] + d2)
                dist[j, i] = v
    land = ~seaM
    rampa = 2.0 + np.maximum(0, dist - STEP * 0.5) * 0.045
    gA[land] = np.clip(gA[land], 2.0, np.maximum(rampa[land], 2.0))
    DEM = {"x0": minx, "y0": miny, "step": STEP, "w": DW, "h": DH, "z": [round(v, 1) for v in gA.flatten().tolist()]}
    print(f"relieve: {DW}x{DH}, min {gA.min():.0f} m, max {gA.max():.0f} m, centro {gA[int(-miny/STEP), int(-minx/STEP)]:.0f} m")

# --- Semáforos, PARE y pasos de cebra
SIGNALS = []
sraw = ROOT / "data" / "senales_raw.json"
if sraw.exists():
    for e in json.loads(sraw.read_text(encoding="utf8"))["elements"]:
        t = e.get("tags", {}); x, y = P(e)
        k = {"traffic_signals": "S", "stop": "P"}.get(t.get("highway"), "C")
        SIGNALS.append([x, y, k])

# --- Grafo de calles para tráfico (nodos compartidos por coordenada)
key = lambda p: (round(p[0], 1), round(p[1], 1))
nid, nodes, edges = {}, [], []
def node(p):
    k = key(p)
    if k not in nid:
        nid[k] = len(nodes); nodes.append(k)
    return nid[k]
for r in roads:
    if r["k"] not in DRIVABLE:
        continue
    ids = [node(p) for p in r["p"]]
    for a, b in zip(ids, ids[1:]):
        if a != b:
            edges.append((a, b, 1 if r["o"] else 0))

out = {
    "origin": [LAT0, LON0], "bounds": [minx, miny, maxx, maxy],
    "roads": roads, "buildings": B, "areas": [a for a in areas if len(a["p"]) >= 3],
    "rivers": rivers, "sea": sea, "roadW": ROAD_W, "drivable": sorted(DRIVABLE),
    "roofs": ROOFS, "walls": WALLS, "trees": [t for t in TREES if not any((t[0]-p["x"])**2+(t[1]-p["y"])**2 < 110 for p in POIS if p["c"] in ("monumento","hito"))], "pois": POIS, "barrios": BARRIOS, "graph": {"n": nodes, "e": edges}, "dem": DEM, "signals": SIGNALS,
}
OUT.write_text("window.MAP=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";", encoding="utf8")
print(f"calles {len(roads)}  edificios OSM {len(buildings)}  procedurales {len(proc)}  "
      f"areas {len(areas)}  árboles {len(TREES)}  pois {len(POIS)}  barrios {len(BARRIOS)}  nodos {len(nodes)}  aristas {len(edges)}  "
      f"tamaño {(maxx-minx)/1000:.1f}x{(maxy-miny)/1000:.1f} km  -> {OUT.stat().st_size//1024} KB")
