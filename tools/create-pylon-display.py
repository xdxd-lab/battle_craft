"""Author and tessellate BattleCraft's fixed 輸送塔 in Blender (no add-ons).
Run from repository root:
  blender -b -t 2 --python-exit-code 1 --python tools/create-pylon-display.py
Pass -- <absolute .blend path> after the script to keep a Blender authoring scene.
"""
import bpy
import json
import math
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
QUALITY = (
    ("gold", 0xBA945D), ("gold_high", 0xE1BF81), ("gold_deep", 0x8F6840),
    ("metal", 0x303947), ("metal_rim", 0x4C5B68), ("inner", 0x252A36),
    ("gem_deep", 0x297ABD), ("gem_blue", 0x398ACE), ("gem_mid", 0x58AEDE),
    ("gem_light", 0x8ADAF3), ("gem_frost", 0xC2EDFF),
)
SIGNAL = (("cyan", 0x6BDDFC), ("white_blue", 0xA6EEFF), ("soft_blue", 0x43A8D4))
GROUPS = ("shell", "signal", "seat")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
slots = {}
for name, rgb in (*QUALITY, *SIGNAL, ("seat", 0xD9A66E)):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    b = mat.node_tree.nodes.get("Principled BSDF")
    channels = [(rgb >> d & 255) / 255 for d in (16, 8, 0)]
    linear = tuple(s / 12.92 if s <= 0.04045 else ((s + .055) / 1.055) ** 2.4 for s in channels)
    b.inputs["Base Color"].default_value = (*linear, 1)
    b.inputs["Metallic"].default_value = .34 if name.startswith("gold") else .14
    b.inputs["Roughness"].default_value = .43
    if name in {"cyan", "white_blue", "soft_blue", "seat"}:
        b.inputs["Emission Color"].default_value = (*linear, 1)
        b.inputs["Emission Strength"].default_value = .85
    slots[name] = mat
col = {name: bpy.data.collections.new(name) for name in GROUPS}
for c in col.values():
    scene.collection.children.link(c)

def mesh(group, name, points, faces, colors):
    """Accept Three.js coordinates; convert to native Blender XY ground plane."""
    m = bpy.data.meshes.new(name)
    m.from_pydata([(x, -z, y) for x, y, z in points], [], faces)
    m.update()
    keys = list(dict.fromkeys(colors))
    for key in keys:
        m.materials.append(slots[key])
    for p, key in zip(m.polygons, colors, strict=True):
        p.material_index = keys.index(key)
    o = bpy.data.objects.new(name, m)
    col[group].objects.link(o)
    return o

def tier(name, rows, bands, n=8, angle=math.pi / 8, cap=None):
    points = [(r * math.cos(angle + math.tau*i/n), y, r * math.sin(angle + math.tau*i/n))
              for y, r in rows for i in range(n)]
    faces, colors = [], []
    for j, band in enumerate(bands):
        names = [band] if isinstance(band, str) else band
        for i in range(n):
            k = (i+1) % n
            faces.append((j*n+k, j*n+i, (j+1)*n+i, (j+1)*n+k))
            colors.append(names[i % len(names)])
    if cap:
        faces.append(tuple((len(rows)-1)*n+i for i in reversed(range(n))))
        colors.append(cap)
    mesh("shell", name, points, faces, colors)

def claws():
    # Open inner side at the lower point to show the crystal above the cup.
    # Fin section: outer x, inner x, height, half depth, front bevel.
    rows = [(3.37, 1.81, .84, 1.06, .23),
            (3.49, 2.12, 1.57, .98, .21), (3.31, 2.05, 2.62, .89, .20),
            (2.96, 1.84, 3.54, .79, .16), (2.47, 1.54, 4.42, .63, .14),
            (2.04, 1.35, 5.34, .45, .12), (1.72, 1.38, 5.65, .31, .08)]
    for sign in [-1, 1]:
        points = []
        for outer, inner, y, d, b in rows:
            points += [(sign*x, y, z) for x, z in [
                (outer, -d + b),(outer-b,-d),(inner+b,-d),(inner,-d+b),
                (inner,d-b),(inner+b,d),(outer-b,d),(outer,d-b),
            ]]
        faces, colors = [], []
        for j in range(len(rows)-1):
            for i, mat in enumerate(["gold_high","gold","gold_deep","inner","gold","gold_high","gold","metal_rim"]):
                k = (i+1)%8
                f = (j*8+k,j*8+i,(j+1)*8+i,(j+1)*8+k)
                faces.append(tuple(reversed(f)) if sign==1 else f)
                colors.append(mat)
        top = tuple((len(rows)-1)*8+i for i in range(8))
        faces.append(tuple(reversed(top)) if sign==-1 else top)
        colors.append("gold_high")
        mesh("shell", "gold crystal retainer", points, faces, colors)
        for side in [-1,1]:
            yz = [(2.94,1.79,.883),(2.99,2.51,.915),(2.74,3.47,.81),
                  (2.34,4.32,.662),(1.94,5.17,.497)]
            points = [(sign*x+dx, y, side*z) for x,y,z in yz for dx in [-.095,.095]]
            faces = [(j*2,j*2+1,j*2+3,j*2+2) for j in range(len(yz)-1)]
            if side<0: faces = [tuple(reversed(f)) for f in faces]
            mesh("signal","conductor inset",points,faces,["soft_blue","cyan","cyan","white_blue"])

def gem():
    n = 6
    rows = [(1.45, .26, 0), (3.55, 1.45, .11), (5.09, 2.04, 0), (6.58, 1.79, .10), (8.46, .70, .08), (8.88, 0, 0)]
    points = [(r*math.cos(math.tau*i/n + a), y, r*math.sin(math.tau*i/n + a))
              for y,r,a in rows[:-1] for i in range(n)] + [(0, rows[-1][0], 0)]
    faces, colors = [], []
    bands = (("gem_deep", "gem_blue"), ("gem_blue","gem_mid"),
             ("gem_mid","gem_light"), ("gem_light","gem_frost"))
    for j, band in enumerate(bands):
        for i in range(n):
            k = (i+1) % n
            a,b,c,d = j*n+k, j*n+i, (j+1)*n+i, (j+1)*n+k
            faces += [(a,b,c),(a,c,d)]
            colors += [band[i%2],band[(i+1)%2] if j in (1,2) else band[i%2]]
    for i in range(n):
        faces.append((24+(i+1)%n,24+i,len(points)-1))
        colors.append("gem_frost" if i % 2==0 else "gem_light")
    faces.append(tuple(range(n)))
    colors.append("gem_deep")
    mesh("shell","levitating faceted crystal",points,faces,colors)

tier("recessed foundation",[(.205,4.09),(.31,4.23),(.62,3.89),(.76,3.64)],
     [("metal","metal_rim"), "metal",("metal_rim","metal")])
tier("alloy collar",[(.73,3.65),(1.11,3.47),(1.33,2.89),(1.39,2.52)],
     [("gold_deep", "gold"),("gold","gold_high"),"gold_deep"])
tier("crystal socket",[(1.35,2.59),(1.54,2.45),(1.60,2.10)], ["metal_rim","inner"], cap="inner")
claws()
gem()
def inlay(group, name, bottom, top, index, key, d0=.19, d1=.81):
    # Fit to the actual straight polygon face. Arc positions lifted loosely
    # over the collar looked like floating bits at near view in round one.
    a = math.pi/8 + index*math.tau/8
    b = a + math.tau/8
    def sample(u, v):
        y, r = ((1-v)*b0+v*t0 for b0,t0 in zip(bottom,top,strict=True))
        return (r*((1-u)*math.cos(a)+u*math.cos(b)),y+.006,
                r*((1-u)*math.sin(a)+u*math.sin(b)))
    points=[sample(u,v) for u,v in [(d1,.25),(d0,.25),(d0,.76),(d1,.76)]]
    mesh(group,name,points,[(0,1,2,3)],[key])

for i in range(8):
    # Broken light segments stay readable without a subpixel torus.
    inlay("signal","cup light", (1.54,2.45), (1.60,2.10), i,
          "cyan" if i%2==0 else "soft_blue")
    inlay("seat","seat flank light", (1.11,3.47),(1.33,2.89),i,"seat",.13,.87)

# Quantized unique points; loops keep palette index and use flat normals in WebGL.
# Authoring coordinates are rounded by 1/1000 unit, well below a pixel in play.
def export_collection(name):
    pal = [n for n, _ in QUALITY if name == 'shell'] or [n for n, _ in SIGNAL if name == 'signal'] or ["seat"]
    verts = []
    indices = {}
    faces = []
    for o in col[name].objects:
        obj = o.data
        obj.calc_loop_triangles()
        for f in obj.loop_triangles:
            ix = []
            for k in f.vertices:
                x,y,z = obj.vertices[k].co
                v=tuple(round(c*1000) for c in (x,z,-y))
                if v not in indices:
                    indices[v] = len(verts)//3
                    verts.extend(v)
                ix.append(indices[v])
            faces.extend((*ix,pal.index(obj.materials[f.material_index].name)))
    return [verts,faces]

preamble = "// Generated by tools/create-pylon-display.py. Original artwork; no external art assets.\n"
with (ROOT / "dev05-layout" / "pylon-mesh.generated.js").open("w") as f:
    f.write(preamble + "export const palette = " + json.dumps([[x for _,x in QUALITY],[x for _,x in SIGNAL]], separators=(",",":")) + ";\n")
    f.write("export default " + json.dumps([export_collection(group) for group in GROUPS], separators=(",",":"))+";\n")
if "--" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(pathlib.Path(sys.argv[sys.argv.index("--")+1]).resolve()))
