"""Relieve lejano para el horizonte: cerros del oeste (Reserva Nacional Magallanes, Cerro Mirador ~600 m)
y la costa de Tierra del Fuego al otro lado del Estrecho. Tiles Terrarium z11 (AWS Open Data) -> game/lejano.js"""
import math, json, pathlib, urllib.request
import numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
TD = ROOT / "data" / "terreno_lejano"; TD.mkdir(parents=True, exist_ok=True)
S, W, N, E = -53.45, -71.35, -52.90, -69.95
Z = 11
LAT0, LON0 = -53.16260, -70.90810
KX = math.cos(math.radians(LAT0)) * 111320.0; KY = 110540.0
def tile(lat, lon):
    n = 2 ** Z
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
x0, y0 = tile(N, W); x1, y1 = tile(S, E)
tiles = {}
for tx in range(x0, x1 + 1):
    for ty in range(y0, y1 + 1):
        f = TD / f"{Z}_{tx}_{ty}.png"
        if not f.exists():
            f.write_bytes(urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png", timeout=60).read())
        tiles[(tx, ty)] = np.asarray(Image.open(f).convert("RGB"), dtype=np.float64)
def elev(lat, lon):
    n = 2 ** Z * 256
    px = (lon + 180) / 360 * n; py = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    ix, iy = int(px), int(py)
    t = tiles.get((ix // 256, iy // 256))
    if t is None: return 0.0
    r, g, b = t[iy % 256, ix % 256]
    return r * 256 + g + b / 256 - 32768
STEP = 400.0
xa, xb = (W - LON0) * KX, (E - LON0) * KX
ya, yb = -(N - LAT0) * KY, -(S - LAT0) * KY
w = int((xb - xa) / STEP) + 1; h = int((yb - ya) / STEP) + 1
z = []
for j in range(h):
    for i in range(w):
        x, y = xa + i * STEP, ya + j * STEP
        z.append(round(max(-5.0, elev(LAT0 - y / KY, LON0 + x / KX)), 0))
out = {"x0": round(xa, 1), "y0": round(ya, 1), "step": STEP, "w": w, "h": h, "z": z}
(ROOT / "game" / "lejano.js").write_text("window.LEJANO=" + json.dumps(out, separators=(",", ":")) + ";", encoding="utf8")
zz = np.array(z).reshape(h, w)
print(f"lejano {w}x{h} ({w*STEP/1000:.0f}x{h*STEP/1000:.0f} km), max {zz.max():.0f} m, tiles {len(tiles)}")
