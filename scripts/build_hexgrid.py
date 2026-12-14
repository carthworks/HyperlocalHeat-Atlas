"""
Build src/data/hexgrid.generated.ts from district boundary GeoJSON.

Inputs: a checkout of https://github.com/udit-001/india-maps-data (geojson/states/*.geojson).
Output, for every hexagon: x, z, district index, weather-point slot, coast flag;
and 2-4 weather sample points (lon, lat) per district for the Open-Meteo requests.

Usage: python3 scripts/build_hexgrid.py /path/to/india-maps-data
"""
import json, math, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else "india-maps-data"

# Must match src/data/districts.ts (order = district index)
DISTRICTS = [
 ("Chennai",80.27,13.08),("Tiruvallur",79.91,13.14),("Kanchipuram",79.70,12.83),("Chengalpattu",79.97,12.69),
 ("Vellore",79.13,12.92),("Ranipet",79.33,12.93),("Tirupattur",78.57,12.50),("Krishnagiri",78.21,12.52),
 ("Dharmapuri",78.16,12.13),("Tiruvannamalai",79.07,12.23),("Villupuram",79.49,11.94),("Kallakurichi",78.96,11.74),
 ("Cuddalore",79.75,11.75),("Salem",78.15,11.66),("Namakkal",78.17,11.22),("Erode",77.72,11.34),
 ("Nilgiris",76.70,11.41),("Coimbatore",76.96,11.02),("Tiruppur",77.34,11.11),("Karur",78.08,10.96),
 ("Perambalur",78.88,11.23),("Ariyalur",79.08,11.14),("Tiruchirappalli",78.70,10.80),("Thanjavur",79.14,10.79),
 ("Tiruvarur",79.64,10.77),("Nagapattinam",79.84,10.77),("Mayiladuthurai",79.65,11.10),("Pudukkottai",78.82,10.38),
 ("Dindigul",77.98,10.36),("Madurai",78.12,9.93),("Theni",77.48,10.01),("Sivaganga",78.48,9.85),
 ("Ramanathapuram",78.83,9.37),("Virudhunagar",77.96,9.58),("Tenkasi",77.31,8.96),("Tirunelveli",77.70,8.71),
 ("Thoothukudi",78.13,8.76),("Kanniyakumari",77.43,8.18),
 ("Thiruvananthapuram",76.95,8.52),("Kollam",76.60,8.89),("Pathanamthitta",76.78,9.26),("Alappuzha",76.34,9.50),
 ("Kottayam",76.52,9.59),("Idukki",76.97,9.85),("Ernakulam",76.30,10.00),("Thrissur",76.21,10.52),
 ("Palakkad",76.65,10.78),("Malappuram",76.07,11.07),("Kozhikode",75.78,11.26),("Wayanad",76.08,11.69),
 ("Kannur",75.37,11.87),("Kasaragod",75.00,12.50),
]
ALIASES = {"Kancheepuram":"Kanchipuram","Kanyakumari":"Kanniyakumari","Thiruvallur":"Tiruvallur",
           "Thiruvarur":"Tiruvarur","Thoothukkudi":"Thoothukudi","Tirupathur":"Tirupattur","Viluppuram":"Villupuram"}
# Mayiladuthurai (2020) is not in the source: its area is still inside Nagapattinam's polygon.
SPLITS = {"Nagapattinam": ["Nagapattinam", "Mayiladuthurai"]}

K, CX, CY = 11, 77.6, 10.8
CL = math.cos(math.radians(CY))
P = lambda lon, lat: ((lon - CX) * K * CL, -(lat - CY) * K)
U = lambda x, z: (x / (K * CL) + CX, -z / K + CY)
idx = {n: i for i, (n, _, _) in enumerate(DISTRICTS)}

def rings(geom):
    polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
    return [[(tuple(map(tuple, r))) for r in poly] for poly in polys]

def in_ring(lon, lat, ring):
    c = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][:2]; xj, yj = ring[j][:2]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c

def in_polys(lon, lat, polys):
    for poly in polys:
        if in_ring(lon, lat, poly[0]) and not any(in_ring(lon, lat, h) for h in poly[1:]):
            return True
    return False

def load(name):
    out = []
    for f in json.load(open(f"{SRC}/geojson/states/{name}.geojson"))["features"]:
        polys = rings(f["geometry"])
        xs = [p[0] for poly in polys for p in poly[0]]; ys = [p[1] for poly in polys for p in poly[0]]
        out.append((f["properties"].get("district"), polys, (min(xs), min(ys), max(xs), max(ys))))
    return out

ours = load("tamil-nadu") + load("kerala")
others = sum((load(s) for s in ["karnataka", "andhra-pradesh", "puducherry"]), [])
names = {ALIASES.get(n, n) for n, _, _ in ours}
missing = [n for n, _, _ in DISTRICTS if n not in names and n not in sum(SPLITS.values(), [])]
assert not missing, f"unmatched districts: {missing}"

def find(lon, lat, feats):
    for n, polys, (a, b, c, d) in feats:
        if a <= lon <= c and b <= lat <= d and in_polys(lon, lat, polys):
            return n
    return None

r = 0.62; w = math.sqrt(3) * r; vs = 1.5 * r
cells = []
row = 0; z = -36.0
while z < 36:
    x = -36 + (w / 2 if row % 2 else 0)
    while x < 36:
        lon, lat = U(x, z)
        n = find(lon, lat, ours)
        if n:
            n = ALIASES.get(n, n)
            if n in SPLITS:
                n = min(SPLITS[n], key=lambda m: (DISTRICTS[idx[m]][1] - lon) ** 2 + (DISTRICTS[idx[m]][2] - lat) ** 2)
            cells.append([x, z, idx[n]])
        x += w
    z += vs; row += 1

key = lambda x, z: (round(x * 20), round(z * 20))
nb = [(w, 0), (-w, 0), (w / 2, vs), (-w / 2, vs), (w / 2, -vs), (-w / 2, -vs)]

# fill slivers: an empty grid spot with 5-6 land neighbours is a gap between district
# shapes in the source data, not real sea; give it the most common neighbouring district
by_key = {key(c[0], c[1]): c for c in cells}
filled = 0
for c in list(cells):
    for dx, dz in nb:
        x, z = c[0] + dx, c[1] + dz
        if key(x, z) in by_key: continue
        around = [by_key.get(key(x + ex, z + ez)) for ex, ez in nb]
        around = [n for n in around if n]
        if len(around) >= 5:
            dist = max(set(n[2] for n in around), key=lambda d: sum(1 for n in around if n[2] == d))
            cell = [x, z, dist]; cells.append(cell); by_key[key(x, z)] = cell; filled += 1
print("filled sliver gaps:", filled)

# coast: a neighbour position that is in no state's land at all (so it is sea)
have = {key(c[0], c[1]) for c in cells}
for c in cells:
    coast = False
    for dx, dz in nb:
        if key(c[0] + dx, c[1] + dz) in have: continue
        lon, lat = U(c[0] + dx, c[1] + dz)
        if not find(lon, lat, others) and not find(lon, lat, ours):
            coast = True; break
    c.append(1 if coast else 0)

# weather sample points: 2-4 per district by size, spread with farthest-point seeds + k-means
points = []
for d, (name, lon0, lat0) in enumerate(DISTRICTS):
    mine = [c for c in cells if c[2] == d]
    assert mine, f"no cells for {name}"
    k = 2 if len(mine) < 25 else 3 if len(mine) < 60 else 4
    x0, z0 = P(lon0, lat0)
    seeds = [min(mine, key=lambda c: (c[0] - x0) ** 2 + (c[1] - z0) ** 2)[:2]]
    while len(seeds) < k:
        seeds.append(max(mine, key=lambda c: min((c[0] - s[0]) ** 2 + (c[1] - s[1]) ** 2 for s in seeds))[:2])
    for _ in range(8):
        groups = [[] for _ in seeds]
        for c in mine:
            groups[min(range(len(seeds)), key=lambda i: (c[0] - seeds[i][0]) ** 2 + (c[1] - seeds[i][1]) ** 2)].append(c)
        seeds = [[sum(c[0] for c in g) / len(g), sum(c[1] for c in g) / len(g)] if g else s for g, s in zip(groups, seeds)]
    # snap each point to its nearest hexagon so it is always on land in the district
    snapped = [min(mine, key=lambda c: (c[0] - s[0]) ** 2 + (c[1] - s[1]) ** 2)[:2] for s in seeds]
    for c in mine:
        c.insert(3, min(range(len(snapped)), key=lambda i: (c[0] - snapped[i][0]) ** 2 + (c[1] - snapped[i][1]) ** 2))
    points.append([[round(v, 3) for v in U(*s)] for s in snapped])

out = ["// Generated by scripts/build_hexgrid.py from district boundaries in",
       "// https://github.com/udit-001/india-maps-data (no licence stated; check before commercial use).",
       "// Do not edit by hand. Each cell: [x, z, districtIndex, weatherPointSlot, coast(0|1)].",
       f"export const HEX_CELL_DATA: ReadonlyArray<readonly [number, number, number, number, number]> = {json.dumps([[round(c[0],3), round(c[1],3), c[2], c[3], c[4]] for c in cells], separators=(',', ':'))};",
       "/** Weather sample points per district (lon, lat), indexed like DISTRICTS. */",
       f"export const DISTRICT_POINTS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = {json.dumps(points, separators=(',', ':'))};"]
open("src/data/hexgrid.generated.ts", "w").write("\n".join(out) + "\n")
print(f"cells: {len(cells)}  coast: {sum(c[4] for c in cells)}  points: {sum(len(p) for p in points)}")
small = sorted((sum(1 for c in cells if c[2] == d), DISTRICTS[d][0]) for d in range(len(DISTRICTS)))
print("smallest districts by hexagons:", small[:6])
