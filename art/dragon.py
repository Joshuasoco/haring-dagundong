"""Blender 5.2. Run in a fresh background session with -- <output stem>."""

import bpy, sys, random
from math import sin, cos, pi, floor
from mathutils import Vector, Quaternion
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(27)
dest = Path(sys.argv[-1]).resolve()
V, F, colors, groups, materials = [], [], [], {}, []
jade, sea, dark, ink = "227d79", "44b3a1", "10384a", "070e1b"
ivory, brass, ruby, wine = "f2dfad", "ce9850", "b53625", "531831"


def xyz(x, y, z):
    return x, -z, y


def weight(i, name, amount):
    if amount > 0:
        groups.setdefault(name, []).append((i, amount))


def vertex(p, color, light, bone):
    i = len(V)
    V.append(xyz(*p))
    colors.append(
        [min(1, (int(color[k : k + 2], 16) / 255) ** 2.2 * light) for k in (0, 2, 4)]
        + [1]
    )
    if bone == "spine":
        u = min(21, max(0, (-p.x - 4) / 4))
        n = floor(u)
        weight(i, "Vertebra" + str(n), 1 - u + n)
        weight(i, "Vertebra" + str(n + 1), u - n)
    elif bone in ("Silk", "Frill", "Beard"):
        t = min(1, max(0, (abs(p.x) - (10 if bone == "Silk" else 5)) / 8))
        parent = dict(Silk="Skull", Frill="Skull", Beard="Jaw")[bone]
        weight(i, bone, t)
        weight(i, parent, 1 - t)
    else:
        weight(i, bone, 1)


# Each profile is a series of cross sections in game coordinates.
def form(color, knots, depth=1, bone="Skull", sides=10, steps=3, finish=0, ridge=0):
    path = [Vector(k[:3]) for k in knots]
    radii = [k[3] for k in knots]
    length = (len(path) - 1) * steps
    last = Vector((0, 0, 1))
    for i in range(length + 1):
        k = min(len(path) - 2, i // steps)
        a, b, c, d = (
            path[max(0, k - 1)],
            path[k],
            path[k + 1],
            path[min(len(path) - 1, k + 2)],
        )
        t = i / steps - k
        m, n = (c - a) * 0.5, (d - b) * 0.5
        q = 3 * (c - b) - 2 * m - n
        w = 2 * (b - c) + m + n
        center = b + t * (m + t * (q + t * w))
        tangent = (m + 2 * t * q + 3 * t * t * w).normalized()
        up = last.cross(tangent).normalized()
        last = tangent.cross(up).normalized()
        r = max(0.008, radii[k] * (1 - t) + radii[k + 1] * t)
        start = len(V)
        for j in range(sides):
            angle = 2 * pi * j / sides
            grain = 1 + ridge * cos(5 * angle + i * 0.22)
            p = center + r * grain * (up * cos(angle) + last * depth * sin(angle))
            lit = (
                (0.68 + 0.32 * i / length)
                * (0.82 + 0.22 * cos(angle))
                * (1 + ridge * rng.uniform(-2, 2))
            )
            vertex(p, color, lit, bone)
            if i:
                h, l = start + j, start + (j + 1) % sides
                F.append((h - sides, l - sides, l, h))
                materials.append(finish)
        if i in (0, length):
            cap = list(range(start, start + sides))
            F.append(cap if i else cap[::-1])
            materials.append(finish)


def oval(color, x, y, z, w, h, d, tilt=0, finish=0, bone="Skull"):
    form(
        color,
        [
            (x + w * sin(a) * cos(tilt), y + w * sin(a) * sin(tilt), z, h * cos(a))
            for a in [(k / 10 - 0.5) * pi for k in range(11)]
        ],
        d / h,
        bone,
        16,
        1,
        finish,
    )


# Paired head plates, nasal bridge and flared muzzle.
form(
    dark,
    [
        (-10, 0, 0, 0),
        (-7, 0.2, 0, 4),
        (-4, 0.3, 0, 5.4),
        (0, 0.7, 0, 4.4),
        (3, 1.4, 0, 1.9),
        (5, 2, 0, 0),
    ],
    0.92,
)
form(
    jade,
    [
        (-6, 2, 0, 0),
        (-3, 2.4, 0, 3.5),
        (0, 2.8, 0, 2.7),
        (3, 2, 0, 1.95),
        (6, 1.48, 0, 1.4),
        (9, 1.9, 0, 1.8),
        (11, 2.4, 0, 2.25),
        (12.7, 2.8, 0, 1.55),
        (13.3, 3, 0, 0),
    ],
    1.33,
    sides=18,
)
form(
    dark,
    [
        (-4, -1, 0, 0),
        (0, -1.25, 0, 2.7),
        (3, -1.6, 0, 1.7),
        (7, -1.45, 0, 1.12),
        (10, -1, 0, 1.2),
        (12, 0.1, 0, 0.12),
    ],
    1.63,
    "Jaw",
)
form(
    "bb4951",
    [(0, -0.8, 0, 0.2), (3, -0.55, 0, 0.65), (7, -0.56, 0, 0.52), (10, -0.32, 0, 0.05)],
    3,
    "Jaw",
)
for s in (-1, 1):
    # The gum lines curve up at the nose. Each tusk hooks back toward the throat.
    for sign, bone in [(1, "Skull"), (-1, "Jaw")]:
        line = [
            (x, sign * y + max(0, x - 8) ** 2 * 0.04, z * s, r)
            for x, y, z, r in [
                (0, 0.2, 2, 0.5),
                (3, 0.35, 2.28, 0.41),
                (7, 0.42, 1.92, 0.29),
                (10, 0.32, 2.15, 0.42),
                (11.8, 0.32, 1.44, 0.2),
            ]
        ]
        form(wine, line, 1, bone)
        form(
            brass,
            [(x, y + sign * 0.37, z + s * 0.24, r * 0.75) for x, y, z, r in line],
            1,
            bone,
            finish=1,
        )
        for i in range(8):
            x = 2 + i * 1.24 + (0.46 if sign < 0 else 0)
            h = (2.98 if i == 6 else 1.9 if i == 1 else rng.uniform(0.76, 1.36)) * (
                1 if sign > 0 else 0.67
            )
            y = 0.44 * sign + max(0, x - 8) ** 2 * 0.04
            z = s * (1.9 if sign > 0 else 1.44)
            r = 0.28 + 0.103 * h
            form(
                ivory,
                [
                    (x, y, z, r),
                    (x - 0.06, y - sign * h * 0.54, z, r * 0.6),
                    (x - 0.28 * h, y - sign * h, z, 0),
                ],
                1,
                bone,
                8,
                3,
            )
    oval(dark, 11, 3.1, s * 1.72, 1.85, 1.2, 1.23, 0.34)
    oval(brass, 11.42, 3.48, s * 2.72, 0.99, 0.57, 0.32, 0.51, 1)
    oval(ink, 11.47, 3.49, s * 2.91, 0.79, 0.38, 0.29, 0.51)
    # Slit pupil sits below a hooded lid.
    oval(ink, -0.1, 2.27, 4.05 * s, 2.72, 1.62, 0.93, -0.34)
    oval("ff9b12", 0.17, 2.21, 4.84 * s, 1.56, 0.86, 0.51, -0.36, 2)
    oval(ink, 0.58, 2.1, 5.29 * s, 0.34, 0.82, 0.21, 0.12)
    oval("fff5bc", 0.94, 2.38, 5.38 * s, 0.25, 0.22, 0.16, 0, 0)

    def side(col, pts, **kw):
        form(col, [(x, y, z * s, r) for x, y, z, r in pts], **kw)

    side(
        sea,
        [
            (2.7, 2, 3.65, 0),
            (1.1, 3.15, 4.7, 0.75),
            (-1.8, 4.34, 4.35, 1.18),
            (-5.2, 5.03, 4, 0.72),
            (-8, 7.4, 4, 0),
        ],
    )
    side(
        brass,
        [
            (2.6, 1.9, 4.2, 0),
            (0.9, 2.8, 5.33, 0.31),
            (-2, 3.77, 5.26, 0.42),
            (-5, 4.62, 4.7, 0.21),
            (-7.7, 6.9, 4, 0),
        ],
        finish=1,
    )
    side(
        jade,
        [
            (1.9, 1.42, 4.2, 0),
            (-0.8, 1.04, 4.72, 0.43),
            (-3, 1.65, 4.96, 0.65),
            (-6, 3.1, 4.7, 0),
        ],
    )
    side(
        brass,
        [
            (2, 1.32, 4.1, 0),
            (3.4, 1.8, 3.15, 0.33),
            (6, 1.4, 2.01, 0.15),
            (9, 2.44, 2.58, 0),
        ],
        finish=1,
    )
    for i in range(4):
        y = 0.58 - i * 1.21
        side(
            [jade, sea, jade, dark][i],
            [
                (0.5 - i * 0.48, y, 3.35, 0.1),
                (-3, y - 0.42, 4.5, 1.12),
                (-6, y + 0.1, 4.5, 0.85),
                (-10 - i * 0.84, y + 2 - i * 0.68, 4, 0),
            ],
            depth=0.57,
        )
    # Forked antlers with ridged grain and metal root bands.
    h = 1 if s < 0 else -1

    def horn(pts, **kw):
        side(ivory, [(x, y + 0.46 * max(0, -x - 4), z, r) for x, y, z, r in pts], **kw)

    horn(
        [
            (-2, 4, 2, 1.49),
            (-5, 6.7, 3, 1.1),
            (-9, 8 + h, 4, 0.93),
            (-14, 10 + h, 4, 0.62),
            (-17, 13 + h, 3, 0.33),
            (-17.8, 15 + h, 3, 0),
        ],
        ridge=0.085,
        sides=16,
        steps=5,
    )
    horn(
        [
            (-8.5, 7.86 + h, 4, 0.9),
            (-9.4, 10 + h, 4, 0.64),
            (-8.3, 13 + h, 3, 0.26),
            (-8.7, 14 + h, 3, 0),
        ],
        ridge=0.057,
    )
    horn([(-13, 9.8 + h, 4, 0.59), (-16, 9.9 + h, 5, 0.35), (-20, 11 + h, 5, 0)])
    side(
        brass,
        [(-3.7, 5.65, 2.6, 1.42), (-4.4, 6.3, 2.8, 1.36), (-4.6, 6.4, 3, 1.14)],
        finish=1,
    )
    # Curved locks with fine guard hairs. Keep the tips separated in profile.
    for i in range(20):
        a = i / 19
        y = 4.6 - 9.1 * a
        span = rng.uniform(13, 19) + 2 * sin(pi * a)
        wave = rng.uniform(-0.75, 0.75)
        width = rng.uniform(0.77, 1.31)
        z = 2.28 + 1.34 * sin(pi * a) + rng.uniform(-0.47, 0.47)

        def lock(offset, thickness):
            pts = []
            for k in range(9):
                u = k / 8
                fan = (1 - 2 * a) * sin(pi * 0.72 * u) * 4.7
                curl = (1.3 + wave) * sin(2 * pi * u + 3.6 * a) * u + 2.8 * u**5
                height = y + fan + curl + offset * (0.25 + u)
                length = span * (1 + 0.11 * offset)
                r = width * thickness * (sin(pi * u) ** 0.72) * (1 - 0.55 * u)
                pts.append(
                    (
                        -3.3 - length * u,
                        height,
                        z + sin(pi * u) * 1.43 + abs(offset) * 0.35,
                        r,
                    )
                )
            return pts

        side(
            ["9b2423", "601733", "cf4221", "852136"][i % 4],
            lock(0, 1),
            bone="Frill",
            depth=0.64,
            sides=8,
            steps=2,
            finish=3,
        )
        for offset in (-0.68, 0.56):
            pts = lock(offset, 0.106)
            side(
                "ed9341" if i % 3 == 0 else "ef5726",
                [(x, y, z + 3.1 * r, r) for x, y, z, r in pts],
                bone="Frill",
                sides=4,
                steps=2,
                finish=3,
            )
    # Gilded scallops and luminous flecks follow the cheek plates.
    for i in range(4):
        y = 0.58 - i * 1.21
        side(
            brass,
            [
                (-1.7 - i * 0.24, y - 0.33, 4.94, 0),
                (-3, y - 0.8, 5.1, 0.108),
                (-6, y - 0.36, 4.95, 0.15),
                (-9 - i * 0.8, y + 1.28 - i * 0.55, 4.35, 0),
            ],
            finish=1,
        )
        for j in range(3):
            oval(
                "aaf1c8",
                -3.5 - j * 1.13,
                y - 0.26 + 0.16 * j,
                5.11 * s,
                0.26 - 0.045 * j,
                0.116,
                0.14,
                0.18,
                1,
            )
    side(
        ivory,
        [
            (1.8, 1.3, 4.11, 0),
            (0.2, 1.1, 4.86, 0.128),
            (-1.65, 1.66, 5.25, 0.14),
            (-4, 3.16, 4.92, 0),
        ],
        finish=1,
    )
    side(
        brass,
        [
            (-2, 4.74, 4.96, 0),
            (-4, 5.31, 4.69, 0.26),
            (-6, 6.67, 4.51, 0.12),
            (-7, 8, 4, 0),
        ],
        finish=1,
    )
    side(
        brass,
        [
            (10.4, 2.8, 2.9, 0.38),
            (13, 1.6, 4, 0.26),
            (17, -3, 5, 0.19),
            (22, -4, 6, 0.14),
            (26, 0, 6, 0.09),
            (25, 2, 6, 0),
        ],
        bone="Silk",
        finish=1,
        steps=6,
    )
    side(
        ivory,
        [
            (10, 3, 3, 0.27),
            (12.5, 4.9, 4, 0.18),
            (17, 6, 5, 0.14),
            (21, 5.2, 6, 0.11),
            (24, 7.7, 7, 0),
        ],
        bone="Silk",
        steps=6,
    )
    for i in range(6):
        side(
            [ruby, brass, wine][i % 3],
            [
                (8 - i, -2, 1, 0.65),
                (5 - i, -3.2, 2, 0.68),
                (1 - i, -5 - i * 0.4, 2, 0.39),
                (-6 - i, -4.5 - i * 0.8, 1, 0),
            ],
            bone="Beard",
        )
for i in range(5):
    x = 7 - i * 1.96
    y = 2.66 + i * 0.73
    form(
        brass,
        [(x + 1, y, 0, 0.01), (x, y + 0.4, 0, 0.6), (x - 1.4, y + 1.6, 0, 0.01)],
        1.6,
        finish=1,
    )


# Staggered rows of overlapping relief scales follow the skinned neck.
def radius(u):
    return 4.88 * (1 - max(0, u) ** 1.45) + 0.04


form(
    dark,
    [(-4 - 84 * i / 32, 0, 0, radius(i / 32)) for i in range(33)],
    bone="spine",
    sides=18,
)
for i in range(44):
    u = i / 44
    x = -4 - 84 * u
    r = radius(u)
    for j in range(18):
        a = 2 * pi * (j + (i % 2) * 0.5) / 18
        color = (
            "c9955a" if cos(a) < -0.74 else [jade, "176769", "235563", sea][(i + j) % 4]
        )
        # Radial scale plates with raised centres and a tapered free edge.
        base = len(V)
        for dx, span, bulge in [
            (1.8, 0.06, 0.93),
            (0.42, 0.26, 1.055),
            (-1, 0.21, 1.11),
            (-2.4, 0.085, 1.13),
            (-2.65, 0.01, 1.105),
        ]:
            for k in range(5):
                b = a + span * (k - 2) / 2
                size = radius(min(1, u - dx / 84)) * (bulge - 0.026 * abs(k - 2))
                vertex(
                    Vector((x + dx, size * cos(b), size * sin(b))),
                    ("81ddc5" if cos(a) > -0.74 else "f1d79e") if dx < -2.3 else color,
                    (1.45 - 0.32 * abs(k - 2)) * (0.8 if dx > 0 else 1.14),
                    "spine",
                )
        for row in range(4):
            for k in range(4):
                n = base + row * 5 + k
                F.append((n, n + 5, n + 6, n + 1))
                materials.append(0)
    form(
        brass if i % 4 == 0 else ruby,
        [
            (x, 0.91 * r, 0, 0.32 * r),
            (x - 1, 1.28 * r, 0, 0.24 * r),
            (x - 4, 1.61 * r, 0, 0),
        ],
        0.65,
        "spine",
        7,
        3,
    )

rig = bpy.data.armatures.new("Moon serpent")
actor = bpy.data.objects.new("Lunar", rig)
bpy.context.collection.objects.link(actor)
bpy.context.view_layer.objects.active = actor
bpy.ops.object.mode_set(mode="EDIT")
for name, pos, parent in [
    ("Skull", (0, 0, 0), None),
    ("Jaw", (0, 0, 0), "Skull"),
    ("Frill", (-5, 0, 0), "Skull"),
    ("Silk", (10, 3, 0), "Skull"),
    ("Beard", (-4, -4, 0), "Jaw"),
] + [
    ("Vertebra" + str(i), (-4 - i * 4, 0, 0), "Vertebra" + str(i - 1) if i else None)
    for i in range(22)
]:
    b = rig.edit_bones.new(name)
    b.head = xyz(*pos)
    b.tail = b.head + Vector((0, 0, 1))
    if parent:
        b.parent = rig.edit_bones[parent]
bpy.ops.object.mode_set(mode="OBJECT")
mesh = bpy.data.meshes.new("Celestial")
mesh.from_pydata(V, [], F)
obj = bpy.data.objects.new("Dragon", mesh)
bpy.context.collection.objects.link(obj)
obj.parent = actor
obj.modifiers.new("Skin", "ARMATURE").object = actor
for name, weights in groups.items():
    group = obj.vertex_groups.new(name=name)
    for i, w in weights:
        group.add([i], w, "REPLACE")
attr = mesh.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="POINT")
for i, c in enumerate(colors):
    attr.data[i].color = c
for name, m, r in [
    ("Scales", 0.2, 0.43),
    ("Gilt", 0.64, 0.3),
    ("Iris", 0, 0.24),
    ("Mane", 0.18, 0.35),
]:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bs = nodes.get("Principled BSDF")
    bs.inputs["Metallic"].default_value = m
    bs.inputs["Roughness"].default_value = r
    col = nodes.new("ShaderNodeVertexColor")
    col.layer_name = "Pigment"
    mat.node_tree.links.new(col.outputs[0], bs.inputs["Base Color"])
    mesh.materials.append(mat)
for i, p in enumerate(mesh.polygons):
    p.material_index = materials[i]
    p.use_smooth = True
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        space = area.spaces.active
        space.shading.color_type = "VERTEX"
        space.region_3d.view_rotation = Quaternion((1, 0, 0), pi / 2)
        space.region_3d.view_distance = 42
        space.overlay.show_overlays = False
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(dest) + ".blend", compress=True)
bpy.ops.export_scene.gltf(
    filepath=str(dest) + ".glb",
    export_format="GLB",
    export_vertex_color="MATERIAL",
    export_animations=False,
)
