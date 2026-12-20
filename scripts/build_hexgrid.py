"""
Build src/data/hexgrid.generated.ts from district boundary GeoJSON.

Inputs: a checkout of https://github.com/udit-001/india-maps-data (geojson/states/*.geojson).
Output, for every hexagon: x, z, district index, weather-point slot, coast flag;
and 1-2 weather sample points (lon, lat) per district for the Open-Meteo requests.

Usage: python scripts/build_hexgrid.py /path/to/india-maps-data
"""
import json, math, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else "india-maps-data"

# Must match src/data/districts.ts (order = district index)
DISTRICTS = [
 # Tamil Nadu (0..37)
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
 # Kerala (38..51)
 ("Thiruvananthapuram",76.95,8.52),("Kollam",76.60,8.89),("Pathanamthitta",76.78,9.26),("Alappuzha",76.34,9.50),
 ("Kottayam",76.52,9.59),("Idukki",76.97,9.85),("Ernakulam",76.30,10.00),("Thrissur",76.21,10.52),
 ("Palakkad",76.65,10.78),("Malappuram",76.07,11.07),("Kozhikode",75.78,11.26),("Wayanad",76.08,11.69),
 ("Kannur",75.37,11.87),("Kasaragod",75.00,12.50),
 # Karnataka (52..81)
 ("Bengaluru Urban",77.59,12.97),("Bengaluru Rural",77.62,13.20),("Ramanagara",77.33,12.75),("Kolar",78.19,13.14),
 ("Chikkaballapura",77.82,13.55),("Tumakuru",77.04,13.60),("Mandya",76.81,12.58),("Mysuru",76.54,12.25),
 ("Chamarajanagara",77.02,11.98),("Kodagu",75.79,12.44),("Hassan",76.12,12.95),("Dakshina Kannada",75.26,12.82),
 ("Udupi",74.92,13.50),("Chikkamagaluru",75.68,13.46),("Shivamogga",75.20,14.05),("Davanagere",75.97,14.44),
 ("Chitradurga",76.57,14.31),("Ballari",76.44,15.05),("Haveri",75.42,14.78),("Uttara Kannada",74.66,14.76),
 ("Dharwad",75.15,15.34),("Gadag",75.66,15.51),("Koppal",76.14,15.64),("Raichur",76.89,16.11),
 ("Bagalkote",75.65,16.17),("Belagavi",74.76,16.19),("Vijayapura",75.96,16.88),("Yadgir",76.97,16.66),
 ("Kalaburagi",76.83,17.23),("Bidar",77.22,17.98),
 # Andhra Pradesh (82..107)
 ("Srikakulam",84.23,18.63),("Parvathipuram Manyam",83.48,18.75),("Vizianagaram",83.42,18.24),("Visakhapatnam",83.31,17.73),
 ("Anakapalli",82.77,17.58),("Alluri Sitharama Raju",82.32,18.03),("Kakinada",82.30,17.01),("East Godavari",81.72,17.03),
 ("Konaseema",82.05,16.57),("West Godavari",81.54,16.57),("Eluru",81.18,16.95),("Krishna",81.08,16.23),
 ("NTR",80.62,16.51),("Guntur",80.45,16.24),("Bapatla",80.44,15.88),("Palnadu",79.85,16.41),
 ("Prakasam",79.68,15.46),("Sri Potti Sriramulu Nellore",79.85,14.76),("Tirupati",79.42,13.63),("Chittoor",79.04,13.27),
 ("Annamayya",78.68,13.81),("YSR",78.58,14.71),("Nandyal",78.26,15.48),("Kurnool",77.81,15.60),
 ("Anantapuramu",77.63,14.85),("Sri Sathya Sai",77.73,14.09),
 # Telangana (108..140)
 ("Hyderabad",78.47,17.40),("Medchal Malkajgiri",78.55,17.52),("Ranga Reddy",78.42,17.15),("Sangareddy",77.94,17.80),
 ("Vikarabad",77.76,17.24),("Medak",78.24,17.96),("Siddipet",78.87,18.04),("Yadadri Bhuvanagiri",78.99,17.43),
 ("Nalgonda",79.05,16.89),("Suryapet",79.71,17.20),("Khammam",80.37,17.20),("Bhadradri Kothagudem",80.72,17.69),
 ("Mahabubabad",79.91,17.64),("Jangaon",79.28,17.73),("Warangal Urban",79.50,18.02),("Warangal Rural",79.70,17.92),
 ("Mulugu",80.31,18.22),("Jayashankar Bhupalapally",79.84,18.48),("Karimnagar",79.20,18.39),("Peddapalli",79.42,18.63),
 ("Rajanna Sircilla",78.75,18.41),("Jagtial",78.90,18.79),("Mancherial",79.46,19.04),("Komaram Bheem",79.37,19.35),
 ("Adilabad",78.55,19.50),("Nirmal",78.33,19.11),("Nizamabad",78.27,18.69),("Kamareddy",78.06,18.29),
 ("Mahabubnagar",77.99,16.77),("Narayanpet",77.58,16.70),("Wanaparthy",78.05,16.30),("Jogulamba Gadwal",77.82,16.07),
 ("Nagarkurnool",78.56,16.44),
]

ALIASES = {
    "Kancheepuram": "Kanchipuram",
    "Kanyakumari": "Kanniyakumari",
    "Thiruvallur": "Tiruvallur",
    "Thiruvarur": "Tiruvarur",
    "Thoothukkudi": "Thoothukudi",
    "Tirupathur": "Tirupattur",
    "Viluppuram": "Villupuram",
}
# Mayiladuthurai (2020) is not in the source: its area is still inside Nagapattinam's polygon.
SPLITS = {"Nagapattinam": ["Nagapattinam", "Mayiladuthurai"]}

# South India (5 states) projection centered inside the R=54 diorama sea disc
K, CX, CY = 6.2, 78.8, 13.8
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
    for f in json.load(open(f"{SRC}/geojson/states/{name}.geojson", encoding="utf-8"))["features"]:
        polys = rings(f["geometry"])
        xs = [p[0] for poly in polys for p in poly[0]]; ys = [p[1] for poly in polys for p in poly[0]]
        out.append((f["properties"].get("district"), polys, (min(xs), min(ys), max(xs), max(ys))))
    return out

ours = sum((load(s) for s in ["tamil-nadu", "kerala", "karnataka", "andhra-pradesh", "telangana"]), [])
others = sum((load(s) for s in ["maharashtra", "goa", "chhattisgarh", "odisha", "puducherry"]), [])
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
row = 0; z = -44.0
while z < 44:
    x = -44 + (w / 2 if row % 2 else 0)
    while x < 44:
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

# ensure every small urban district (e.g. Hyderabad, Chennai) has at least 1 hexagon
for d, (name, lon0, lat0) in enumerate(DISTRICTS):
    if not any(c[2] == d for c in cells):
        x0, z0 = P(lon0, lat0)
        nearest = min(cells, key=lambda c: (c[0] - x0) ** 2 + (c[1] - z0) ** 2)
        nearest[2] = d
        print("assigned nearest cell to tiny district:", name)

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

# weather sample points: 1-2 per district by size, spread with farthest-point seeds + k-means
points = []
for d, (name, lon0, lat0) in enumerate(DISTRICTS):
    mine = [c for c in cells if c[2] == d]
    assert mine, f"no cells for {name}"
    k = 1 if len(mine) < 18 else 2
    x0, z0 = P(lon0, lat0)
    seeds = [min(mine, key=lambda c: (c[0] - x0) ** 2 + (c[1] - z0) ** 2)[:2]]
    while len(seeds) < k:
        seeds.append(max(mine, key=lambda c: min((c[0] - s[0]) ** 2 + (c[1] - s[1]) ** 2 for s in seeds))[:2])
    for _ in range(8):
        groups = [[] for _ in seeds]
        for c in mine:
            groups[min(range(len(seeds)), key=lambda i: (c[0] - seeds[i][0]) ** 2 + (c[1] - seeds[i][1]) ** 2)].append(c)
        seeds = [[sum(c[0] for c in g) / len(g), sum(c[1] for c in g) / len(g)] if g else s for g, s in zip(groups, seeds)]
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
open("src/data/hexgrid.generated.ts", "w", encoding="utf-8").write("\n".join(out) + "\n")
xs = [c[0] for c in cells]; zs = [c[1] for c in cells]
max_r = max(math.hypot(c[0], c[1]) for c in cells)
print(f"districts: {len(DISTRICTS)}  cells: {len(cells)}  coast: {sum(c[4] for c in cells)}  points: {sum(len(p) for p in points)}")
print(f"bounds x:[{min(xs):.1f}, {max(xs):.1f}] z:[{min(zs):.1f}, {max(zs):.1f}] maxR:{max_r:.1f}")
small = sorted((sum(1 for c in cells if c[2] == d), DISTRICTS[d][0]) for d in range(len(DISTRICTS)))
print("smallest districts by hexagons:", small[:6])
