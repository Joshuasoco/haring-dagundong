"""Build in an isolated Blender background process. Coordinates here are Y-up."""

import bpy, bmesh, sys, random
from math import sin, cos, pi, radians
from pathlib import Path
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

if not bpy.app.background:
    raise RuntimeError(
        "Use blender --background --factory-startup --python art/plaza.py"
    )
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(24)
R = random.random
batches = {}
wood = 0x84452B
oak = 0xC17F43
dark = 0x302029
stone = 0xC8AD86
bronze = 0xD99842
iron = 0x25242D
chrome = 0xB6CEDA
gold = 0xFFBB39
red = 0xDB202F
blue = 0x045B99
glass = 0x0A2234
warm = 0xFFB14C
white = 0xFFEFBB
tyre = 0x171421
metal = "Metal"
lit = "Lamp"
paint = "Enamel"


def batch(mat):
    if mat not in batches:
        bm = bmesh.new()
        bm.verts.layers.float_color.new("Color")
        batches[mat] = bm
    return batches[mat]


def place(bm, vs, p, c, rot=None):
    rgb = tuple(((c >> i & 255) / 255) ** 2.2 for i in (16, 8, 0)) + (1.0,)
    layer = bm.verts.layers.float_color.active
    for v in vs:
        if rot is not None:
            v.co = rot @ v.co
        v.co += Vector(p)
        v[layer] = rgb


def box(x, y, z, w, h, d, c, m="Timber", b=0, rot=None):
    bm = batch(m)
    vs = bmesh.ops.create_cube(bm, size=1)["verts"]
    bmesh.ops.scale(bm, vec=Vector((w, h, d)), verts=vs)
    if b:
        edges = list({e for v in vs for e in v.link_edges})
        result = bmesh.ops.bevel(
            bm,
            geom=edges + vs,
            offset=min(b, min(w, h, d) * 0.46),
            segments=2,
            affect="EDGES",
        )
        vs = [v for v in vs if v.is_valid] + list(result["verts"])
    place(bm, vs, (x, y, z), c, rot)


def rod(a, b, r, c, m="Timber", n=8, r2=None):
    bm = batch(m)
    v = Vector(b) - Vector(a)
    vs = bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=n,
        radius1=r,
        radius2=r if r2 is None else r2,
        depth=v.length,
    )["verts"]
    place(
        bm, vs, (Vector(a) + Vector(b)) * 0.5, c, v.to_track_quat("Z", "Y").to_matrix()
    )


def curve(pts, r, c, m="Timber", n=6):
    for a, b in zip(pts, pts[1:]):
        rod(a, b, r, c, m, n)


def profile(coords, z, d, c, m="Timber"):
    bm = batch(m)
    count = len(coords)
    vs = [bm.verts.new((x, y, t)) for t in [z, z + d] for x, y in coords]
    bm.faces.new(vs[:count][::-1])
    bm.faces.new(vs[count:])
    for i in range(count):
        j = (i + 1) % count
        bm.faces.new((vs[i], vs[j], vs[count + j], vs[count + i]))
    place(bm, vs, (0, 0, 0), c)


def save(name):
    # Vertex occlusion baked against all the parts of the assembled model.
    vertices = []
    polys = []
    for bm in batches.values():
        bm.verts.index_update()
        for f in bm.faces:
            polys.append([len(vertices) + v.index for v in f.verts])
        vertices.extend([v.co.copy() for v in bm.verts])
    tree = BVHTree.FromPolygons(vertices, polys)
    dirs = [
        Vector((cos(i * 2.4), sin(i * 2.4), 2 * (i + 0.5) / 16 - 1)).normalized()
        for i in range(16)
    ]
    for key, bm in batches.items():
        bm.normal_update()
        layer = bm.verts.layers.float_color.active
        if key != lit:
            for v in bm.verts:
                origin = v.co + v.normal * 0.009
                blocked = sum(
                    1
                    for ray in dirs
                    if ray.dot(v.normal) > 0.06
                    and tree.ray_cast(origin, ray, 0.68)[0] is not None
                )
                col = v[layer]
                for i in range(3):
                    col[i] *= max(0.24, 1 - blocked * 0.105)
        bm.transform(Matrix.Rotation(pi / 2, 4, "X"))
        mesh = bpy.data.meshes.new(name + "_" + key)
        bm.to_mesh(mesh)
        bm.free()
        mesh.color_attributes.active_color = mesh.color_attributes["Color"]
        ob = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.collection.objects.link(ob)
        mat = bpy.data.materials.get(key) or bpy.data.materials.new(key)
        if not mat.node_tree or not mat.node_tree.nodes.get("Vertex Color"):
            mat.use_nodes = True
            nodes = mat.node_tree.nodes
            tint = nodes.new("ShaderNodeVertexColor")
            tint.layer_name = "Color"
            bsdf = nodes.get("Principled BSDF")
            mat.node_tree.links.new(tint.outputs["Color"], bsdf.inputs["Base Color"])
            bsdf.inputs["Metallic"].default_value = 0.86 if key == metal else 0.04
            bsdf.inputs["Roughness"].default_value = (
                0.22 if key in (paint, metal) else 0.75
            )
        mesh.materials.append(mat)
    batches.clear()


# Polished stainless jeepney, with stepped fenders and a deep slotted grille.
box(0, 0.58, 0, 1.85, 0.29, 5.4, iron, b=0.1)
box(0, 1.02, -0.62, 2.23, 0.94, 4.5, red, paint, 0.09)
box(0, 1.19, 1.89, 1.37, 0.76, 1.77, blue, paint, 0.14)
box(0, 1.59, 1.98, 1.45, 0.1, 1.67, chrome, metal, 0.05)
box(0, 1.87, -0.7, 2.13, 0.91, 4.44, glass, metal, 0.12)
box(0, 2.38, -0.63, 2.41, 0.22, 4.84, blue, paint, 0.1)
box(0, 2.29, -0.63, 2.46, 0.072, 4.9, chrome, metal, 0.03)
box(0, 2.16, 1.645, 1.44, 0.27, 0.12, 0x361218, paint, 0.035)
box(0, 1.12, 2.817, 1.16, 0.93, 0.15, chrome, metal, 0.073)
box(0, 1.12, 2.897, 1.04, 0.81, 0.04, iron, paint, 0.015)
for i in range(-5, 6):
    box(i * 0.094, 1.12, 2.926, 0.045, 0.8, 0.074, chrome, metal, 0.018)
box(0, 0.56, 2.97, 2.52, 0.21, 0.24, chrome, metal, 0.062)
box(0, 0.52, 3.1, 0.52, 0.16, 0.023, gold)
box(0, 1.91, 1.57, 0.045, 0.81, 0.05, chrome, metal)
for i in range(-2, 3):
    rod((i * 0.42, 2.52, 1.62), (i * 0.42, 2.52, 1.77), 0.058, chrome, metal, 14)
    rod((i * 0.42, 2.52, 1.76), (i * 0.42, 2.52, 1.79), 0.041, warm, lit, 12)
    rod(
        (-1.06, 2.57, i * 0.89 - 0.65),
        (1.06, 2.57, i * 0.89 - 0.65),
        0.025,
        chrome,
        metal,
    )
for s in (-1, 1):
    for y, w, c, m in [
        (0.69, 0.08, chrome, metal),
        (0.88, 0.21, blue, paint),
        (1.09, 0.045, gold, metal),
        (1.4, 0.09, chrome, metal),
        (2.18, 0.054, red, paint),
        (2.62, 0.045, chrome, metal),
    ]:
        box(s * 1.126, y, -0.68, 0.07, w, 4.42, c, m, 0.019)
    for i in range(8):
        z = 1.49 - 0.603 * i
        box(s * 1.075, 1.835, z, 0.12, 0.83, 0.087, chrome, metal, 0.025)
        rod((s * 1.1, 2.46, z), (s * 1.1, 2.64, z), 0.021, chrome, metal)
    for j in range(16):
        z = -2.65 + j * 0.264
        rod((s * 1.157, 1.18, z), (s * 1.157, 1.34, z + 0.135), 0.038, gold, paint, 6)
    box(s * 1.16, 0.38, -0.25, 0.45, 0.12, 2.39, chrome, metal, 0.04)
    box(s * 0.95, 1.03, 2.47, 0.54, 0.63, 0.61, red, paint, 0.092)
    for radius, z, c, m in [
        (0.22, 2.81, chrome, metal),
        (0.183, 2.839, iron, metal),
        (0.155, 2.846, white, lit),
    ]:
        rod((s * 0.936, 1.09, z - 0.065), (s * 0.936, 1.09, z), radius, c, m, 32)
    rod((s * 0.93, 1.41, 2.56), (s * 0.93, 1.41, 2.65), 0.083, 0xFF6412, lit, 16)
    rod((s * 0.61, 0.48, 3.108), (s * 0.61, 0.92, 3.108), 0.056, chrome, metal)
    rod((s * 1.04, 1.63, 1.29), (s * 1.44, 1.91, 1.36), 0.023, chrome, metal)
    box(s * 1.44, 1.99, 1.36, 0.21, 0.34, 0.086, chrome, metal, 0.04)
    rod((s * 0.92, 1.53, 1.59), (s * 0.47, 1.93, 1.59), 0.013, iron)
    for z in [-1.85, 1.94]:
        for x, r, depth, c, m in [
            (1.03, 0.486, 0.42, tyre, "Rubber"),
            (1.25, 0.352, 0.052, chrome, metal),
            (1.29, 0.28, 0.04, iron, metal),
            (1.33, 0.172, 0.081, chrome, metal),
        ]:
            rod(
                (s * (x - depth / 2), 0.495, z),
                (s * (x + depth / 2), 0.495, z),
                r,
                c,
                m,
                36,
            )
        for j in range(10):
            a = j * pi / 5
            rod(
                (s * 1.31, 0.495 + 0.232 * cos(a), z + 0.232 * sin(a)),
                (s * 1.34, 0.495 + 0.232 * cos(a), z + 0.232 * sin(a)),
                0.036,
                bronze,
                metal,
            )
        for j in range(16):
            a = pi * (j + 0.5) / 16
            box(
                s * 1.045,
                0.49 + 0.595 * sin(a),
                z + 0.595 * cos(a),
                0.53,
                0.095,
                0.137,
                blue,
                paint,
                0.016,
                Matrix.Rotation(-a, 3, "X"),
            )
        curve(
            [
                (s * 1.318, 0.49 + 0.62 * sin(j * pi / 16), z + 0.62 * cos(j * pi / 16))
                for j in range(17)
            ],
            0.029,
            chrome,
            metal,
        )
save("Jeep")

# Bahay na bato, masonry ground floor, projecting upper storey and ventanillas.
box(0, 1.68, -3.04, 9.53, 3.36, 6, 0x806152)
box(0, 4.93, -2.75, 9.54, 3.2, 6.4, wood)
for i in range(10):
    x = -4.32 + i * 0.96
    for j in range(3):
        box(
            x,
            3.64 + 0.19 * j,
            0.49,
            0.94,
            0.174,
            0.1,
            random.choice([oak, wood, 0x985A38]),
        )
for x in [-3.2, 0, 3.2]:
    # Stone voussoirs and radial transom fan.
    box(x, 1.25, 0.027, 2.51, 2.42, 0.08, dark)
    for s in [-1, 1]:
        for i in range(6):
            box(
                x + s * 1.35,
                0.18 + i * 0.34,
                0.125,
                0.42,
                0.329,
                0.35,
                random.choice([stone, 0xB2987B, 0x9D7B66]),
                b=0.017,
            )
        for i in range(6):
            box(
                x + s * (0.1 + 0.184 * i),
                1,
                0.083,
                0.17,
                1.96,
                0.105,
                random.choice([wood, 0x573324, dark]),
            )
        for i in range(3):
            box(x + s * 0.55, 0.28 + i * 0.72, 0.157, 1.07, 0.093, 0.055, iron)
    for i in range(15):
        a = pi * i / 15
        b = pi * (i + 1) / 15 - 0.008

        def pos(r, t):
            return (x + r * cos(t), 1.99 + r * sin(t) * 0.84)

        profile(
            [pos(1.12, a), pos(1.56, a), pos(1.56, b), pos(1.12, b)],
            0.01,
            0.317,
            stone if i % 2 else 0xAF8567,
        )
        profile([(x, 1.99), pos(1.12, a), pos(1.12, b)], 0.031, 0.031, 0xE27930, lit)
        rod((x, 1.99, 0.097), (*pos(1.11, a), 0.097), 0.031, dark)
    box(x, 1.98, 0.13, 2.29, 0.11, 0.21, wood)
    for j in range(3):
        box(x, 0.08 + 0.113 * j, 0.54, 2.6, 0.12, 1.02 - 0.28 * j, stone, b=0.017)
for y, z, h, c in [
    (3.24, 0.36, 0.21, dark),
    (3.41, 0.54, 0.13, oak),
    (4.17, 0.6, 0.12, oak),
    (4.26, 0.6, 0.074, dark),
    (6.08, 0.6, 0.13, oak),
    (6.32, 0.71, 0.21, wood),
    (6.5, 0.9, 0.15, dark),
]:
    box(0, y, z, 9.8, h, 0.33, c)
for j in range(12):
    x = -4.4 + j * 0.8
    box(
        x,
        5.16,
        0.488,
        0.77,
        1.76,
        0.07,
        random.choice([0xFFBC59, 0xFFE0A3, 0xCD6E31, 0xE69951]),
        lit,
    )
    for i in range(-2, 3):
        box(x + i * 0.155, 5.16, 0.55, 0.023, 1.78, 0.045, wood)
    for i in range(-4, 5):
        box(x, 5.16 + i * 0.18, 0.55, 0.8, 0.025, 0.046, wood)
    box(x - 0.4, 5.16, 0.601, 0.078, 1.83, 0.14, dark)
    for i in range(4):
        u = x - 0.3 + i * 0.2
        rod((u, 3.49, 0.708), (u, 4.15, 0.708), 0.027, oak, m="Timber", n=6)
        rod((u, 3.69, 0.708), (u, 3.91, 0.708), 0.066, wood, n=6, r2=0.03)
    if j % 3 == 0:
        box(x - 0.34, 4.94, 0.618, 0.17, 3, 0.23, wood)
        rod((x - 0.34, 2.85, 0.21), (x - 0.34, 3.39, 0.88), 0.101, wood)
for s in [-1, 1]:
    rot = Matrix.Rotation(-s * 0.411, 3, "X")
    box(
        0,
        7.29,
        -2.55 + s * 2.05,
        10.1,
        0.18,
        4.56,
        0x76382E,
        rot=Matrix.Rotation(s * 0.411, 3, "X"),
    )
    for j in range(51):
        x = -5 + j * 0.2
        rod(
            (x, 8.28, -2.55),
            (x, 6.49, -2.55 + s * 4.21),
            0.089,
            random.choice([0xB14B32, 0x8A4333, 0x73332B]),
            n=6,
        )
        if s == 1 and j % 2 == 0:
            box(x, 6.32, 1.05, 0.134, 0.181, 1.28, wood)
            rod((x, 6.28, 1.57), (x, 6.02, 1.57), 0.093, oak, n=6, r2=0.021)
save("Casa")


# Faceted paper panes, punched frame and two fringed tails.
def tip(i):
    a = i * pi / 5
    r = 0.81 if i % 2 == 0 else 0.352
    return Vector((r * sin(a), r * cos(a), 0))


for i in range(10):
    a, b = tip(i), tip(i + 1)
    for s in (-1, 1):
        peak = Vector((0, 0, s * 0.26))
        bm = batch(lit)
        vs = [bm.verts.new(v) for v in (a, b, peak)]
        bm.faces.new(vs)
        place(bm, vs, (0, 0, 0), white if i % 2 else 0xFF9F29)
        rod(a, peak, 0.014, red, paint)
    rod(a, b, 0.023, red, paint)
curve(
    [(0.527 * sin(i * pi / 32), 0.527 * cos(i * pi / 32), -0.018) for i in range(65)],
    0.023,
    gold,
    lit,
)
for s in [-1, 1]:
    for j in range(7):
        x = s * 0.47 + (j - 3) * 0.036
        curve(
            [
                (s * 0.47, -0.64, 0),
                (x, -0.84, 0.01),
                (x + s * 0.143, -1.43 + R() * 0.28, 0.1 * R()),
            ],
            0.018,
            red if j % 2 else warm,
            lit,
        )
rod((0, 0.81, 0), (0, 1.53, 0), 0.015, iron)
save("Parol")

# Curved, folded tropical leaves, in a fluted terracotta jar.
for y, r, rt, h in [
    (0, 0.255, 0.33, 0.15),
    (0.15, 0.33, 0.46, 0.43),
    (0.58, 0.46, 0.44, 0.15),
    (0.73, 0.48, 0.48, 0.068),
]:
    rod((0, y, 0), (0, y + h, 0), r, 0xBD6234, n=24, r2=rt)
for j in range(38):
    a = j * 2.4
    height = 0.54 + R() * 1.21
    rad = 0.26 + R() * 0.74
    spread = Vector((sin(a), 0, cos(a)))
    tangent = Vector((cos(a), 0, -sin(a)))
    leaf = random.choice([0x25755A, 0x38704B, 0x719027, 0x416929])
    for k in range(6):

        def pt(t, s):
            return (
                spread * rad * t
                + Vector(
                    (
                        0,
                        0.73
                        + height * (1.92 * t - 1.22 * t * t)
                        - abs(s) * 0.075 * sin(pi * t),
                        0,
                    )
                )
                + tangent * s * (0.012 + 0.125 * sin(pi * t))
            )

        for s in (-1, 1):
            bm = batch("Leaves")
            vs = [
                bm.verts.new(pt(t, u))
                for t, u in [(k / 6, 0), (k / 6, s), ((k + 1) / 6, s), ((k + 1) / 6, 0)]
            ]
            bm.faces.new(vs)
            place(bm, vs, (0, 0, 0), leaf)
save("Palisade")

# Octagonal belfry and carved stone frontispiece.
for y, h, r, rt, c in [
    (0, 8, 3.6, 3.4, stone),
    (8, 0.52, 3.9, 3.85, oak),
    (8.5, 4.4, 3.1, 3, 0xBA8A64),
    (13, 0.45, 3.6, 3.6, stone),
    (13.45, 3.8, 2.65, 2.55, stone),
    (17.25, 0.45, 3.1, 3.1, oak),
    (17.7, 1.48, 3.1, 1.64, 0x357274),
    (19.18, 2.7, 1.64, 0.13, 0x23696A),
]:
    rod((0, y, 0), (0, y + h, 0), r, c, n=8, r2=rt)
for i in range(8):
    a = pi * (i + 0.5) / 4
    for y, r in [(10.64, 2.92), (15.28, 2.49)]:
        rot = Matrix.Rotation(a, 3, "Y")
        box(r * sin(a), y, r * cos(a), 1.27, 2.44, 0.28, dark, rot=rot)
        box(
            (r + 0.15) * sin(a),
            y,
            (r + 0.15) * cos(a),
            0.93,
            2.04,
            0.12,
            warm,
            lit,
            rot=rot,
        )
        for side in [-1, 1]:
            t = a + side * 0.316
            rod(
                ((r + 0.35) * sin(t), y - 1.98, (r + 0.35) * cos(t)),
                ((r + 0.35) * sin(t), y + 1.98, (r + 0.35) * cos(t)),
                0.21,
                stone,
            )
box(0, 22.44, 0, 0.18, 2.81, 0.18, gold, lit)
box(0, 22.98, 0, 1.78, 0.18, 0.18, gold, lit)
save("Belfry")

dest = Path(sys.argv[-1]).resolve()

bpy.ops.export_scene.gltf(
    filepath=str(dest) + ".glb",
    export_format="GLB",
    export_vertex_color="MATERIAL",
    export_all_vertex_colors=False,
    export_yup=True,
)

for ob in bpy.context.scene.objects:
    ob.location.x = {"Casa": -10, "Jeep": 0, "Palisade": 3, "Parol": 5, "Belfry": 12}[
        ob.name.split("_")[0]
    ]
    if ob.name.startswith("Parol"):
        ob.location.z = 2
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        area.spaces.active.shading.color_type = "VERTEX"
        area.spaces.active.region_3d.view_distance = 29
bpy.ops.wm.save_as_mainfile(filepath=str(dest) + ".blend", compress=True)
