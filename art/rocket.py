"""Create the reusable first-person festival rocket and its brass socket."""

import bpy, sys
from math import sin, cos, pi
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
dest = Path(sys.argv[-1]).resolve()


def material(name, color, metal, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    return m


gold = material("Brass", (0.98, 0.5, 0.105), 0.71, 0.25)
red = material("Enamel", (0.72, 0.025, 0.025), 0.18, 0.27)
night = material("Lacquer", (0.012, 0.044, 0.074), 0.26, 0.29)
ivory = material("Pearl", (1, 0.81, 0.42), 0.24, 0.26)
parts = []


def mesh(vertices, faces, mat, smooth=False):
    data = bpy.data.meshes.new(mat.name)
    data.from_pydata(vertices, [], faces)
    data.materials.append(mat)
    for f in data.polygons:
        f.use_smooth = smooth
    ob = bpy.data.objects.new(mat.name, data)
    bpy.context.collection.objects.link(ob)
    parts.append(ob)


def lathe(mat, profile):
    v, f = [], []
    for i, (z, r) in enumerate(profile):
        for j in range(48):
            a = j * pi / 24
            v.append((r * cos(a), r * sin(a), z))
            if i:
                n = 48 * i + j
                b = 48 * i + (j + 1) % 48
                f.append((n - 48, b - 48, b, n))
    mesh(v, f, mat, True)


def band(z, r, w, mat=gold):
    lathe(
        mat,
        [(z - w, r - 0.02), (z - 0.68 * w, r), (z + 0.68 * w, r), (z + w, r - 0.02)],
    )


def finish(name):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    parts[0].name = name
    parts.clear()


lathe(red, [(-0.56, 0), (-0.56, 0.216), (-0.51, 0.228), (0.72, 0.228), (0.74, 0)])
lathe(
    night,
    [(0.69, 0), (0.7, 0.35), (0.79, 0.33), (1.14, 0.128), (1.36, 0.018), (1.38, 0)],
)
for z in [-0.51, -0.4, 0.48, 0.61]:
    band(z, 0.242, 0.023)
for z, r in [(0.72, 0.36), (0.815, 0.322), (1.146, 0.133)]:
    band(z, r, 0.024)
lathe(gold, [(1.18, 0.115), (1.36, 0.044), (1.44, 0)])
# The twelve compass points wrap around the enamel, with a raised ivory centre.
for i in range(4):
    a = i * pi / 2

    def wrap(u, z, r):
        return (r * sin(a + u / r), -r * cos(a + u / r), z)

    for radius, mat, z0 in [(0.162, gold, 0.06), (0.076, ivory, 0.06)]:
        v = [wrap(0, z0, 0.252 if mat == gold else 0.261)]
        for j in range(24):
            t = pi * j / 12
            r = radius * (0.28 if j % 2 else 1 if j % 6 == 0 else 0.68)
            v.append(
                wrap(
                    sin(t) * r, z0 + cos(t) * r * 1.94, 0.235 if mat == gold else 0.249
                )
            )
        mesh(v, [(0, 1 + (j + 1) % 24, 1 + j) for j in range(24)], mat)
    for mat, offset in [(gold, 0), (night, 0.025)]:
        pts = [
            (0.212, -0.12 - offset),
            (0.381 - offset, -0.565),
            (0.39 - offset, -0.78 + offset),
            (0.212, -0.56),
        ]
        mesh(
            [
                wrap(u, z, r)
                for u in [-0.019 - offset * 0.2, 0.019 + offset * 0.2]
                for r, z in pts
            ],
            [(0, 1, 2, 3), (7, 6, 5, 4)]
            + [(j, (j + 1) % 4, (j + 1) % 4 + 4, j + 4) for j in range(4)],
            mat,
        )
lathe(gold, [(-0.92, 0.08), (-0.55, 0.16)])
finish("Rocket")
lathe(
    night,
    [
        (-4, 0.32),
        (-1.15, 0.32),
        (-1.09, 0.39),
        (-0.88, 0.39),
        (-0.83, 0.34),
        (-0.83, 0.17),
        (-1.1, 0.15),
        (-1.2, 0),
    ],
)
for z in [-1.86, -1.68, -1.54, -1.4, -1.27]:
    band(z, 0.345, 0.035)
for z in [-1.08, -0.89]:
    band(z, 0.41, 0.044)
finish("Socket")
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        area.spaces.active.region_3d.view_distance = 6
bpy.ops.wm.save_as_mainfile(filepath=str(dest) + ".blend", compress=True)
bpy.ops.export_scene.gltf(
    filepath=str(dest) + ".glb", export_format="GLB", export_animations=False
)
