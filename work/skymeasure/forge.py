"""Build the three independently animated pieces in Blender. Positive Y in game points to the tip."""

import os
from itertools import pairwise
from math import cos, pi, sin

import bpy

gold = (1, 0.475, 0.072)
foil = (1, 0.86, 0.463)
edge = (0.84, 0.99, 0.98)
jade = (0.01, 0.54, 0.44)
blue = (0.009, 0.041, 0.08)
red = (0.63, 0.017, 0.022)
black = (0.04, 0.009, 0.028)


def build():
    objects = []

    def form(rings, colors, n=32, facets=0):
        i = len(vertices)
        for h, x, z, w, d in rings:
            for j in range(n):
                a = j * 2 * pi / n
                r = 1 + facets * cos(8 * a)
                vertices.append((x + w * r * sin(a), -z - d * r * cos(a), h))
        for j in range(n):
            for k in range(len(rings) - 1):
                a = i + n * k + j
                b = i + n * k + (j + 1) % n
                faces.append((a, b, b + n, a + n))
                paint.append(colors[k % len(colors)])

    def lathe(rows, c, n=32, facets=0):
        form([(h, 0, 0, r, r) for h, r in rows], c, n, facets)

    def seal(name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        attr = mesh.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
        for poly, c in zip(mesh.polygons, paint):
            for j in poly.loop_indices:
                attr.data[j].color = (*c, 1)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        mat = bpy.data.materials.get("Lacquer") or bpy.data.materials.new("Lacquer")
        mat.use_nodes = True
        if not mat.node_tree.nodes.get("Color Attribute"):
            nc = mat.node_tree.nodes.new("ShaderNodeVertexColor")
            nc.layer_name = "Color"
            bs = mat.node_tree.nodes.get("Principled BSDF")
            mat.node_tree.links.new(nc.outputs[0], bs.inputs[0])
            bs.inputs["Metallic"].default_value = 0.28
            bs.inputs["Roughness"].default_value = 0.305
        mesh.materials.append(mat)
        obj.select_set(True)
        objects.append(obj)
        vertices.clear()
        faces.clear()
        paint.clear()

    bpy.ops.object.select_all(action="DESELECT")
    vertices, faces, paint = [], [], []
    lathe(
        [
            (-0.996, 0.021),
            (-0.858, 0.021),
            (-0.848, 0.019),
            (-0.836, 0.018),
            (-0.756, 0.018),
            (-0.748, 0.018),
            (-0.608, 0.017),
            (-0.60, 0.017),
            (-0.302, 0.018),
            (-0.29, 0.019),
            (-0.22, 0.021),
            (-0.065, 0.021),
        ],
        [blue, gold, foil, red, gold, black, gold, red, foil, blue, jade],
    )
    for i in range(22):
        h = -0.84 + 0.026 * i
        lathe(
            [(h, 0.018), (h + 0.002, 0.019), (h + 0.004, 0.018)],
            [gold, black] if i % 5 == 0 else [black, red],
            16,
        )
    seal("LacqueredPole")
    # Split ridge, white jade cutting facets and a second pair of swept gold barbs.
    lathe(
        [
            (-0.56, 0.023),
            (-0.545, 0.037),
            (-0.506, 0.037),
            (-0.499, 0.029),
            (-0.468, 0.043),
            (-0.431, 0.064),
            (-0.404, 0.047),
            (-0.355, 0.021),
        ],
        [gold, blue, foil, red, gold, jade, blue],
        40,
        0.11,
    )
    profile = [
        (-0.405, 0.008, 0.01),
        (-0.341, 0.044, 0.022),
        (-0.297, 0.068, 0.028),
        (-0.257, 0.062, 0.022),
        (-0.159, 0.037, 0.017),
        (-0.061, 0.018, 0.012),
        (0, 0.0002, 0.001),
    ]
    for side in (-1, 1):
        for face in (-1, 1):
            for k, (lo, hi) in enumerate(
                zip([0, 0.17, 0.69, 0.79], [0.17, 0.69, 0.79, 1])
            ):
                for p, q in pairwise(profile):
                    i = len(vertices)
                    for (h, w, d), s in [(p, lo), (p, hi), (q, hi), (q, lo)]:
                        vertices.append((side * w * s, -face * d * (1 - s), h))
                    faces.append((i, i + 1, i + 2, i + 3)[:: side * face])
                    paint.append(
                        [
                            foil,
                            jade if side * face > 0 else (0.13, 0.89, 0.79),
                            blue,
                            edge,
                        ][k]
                    )
        for j in (0, 1):
            form(
                [
                    (y - 0.027 * j, x * side * (1 + 0.37 * j), 0, w * (1 - 0.28 * j), d)
                    for y, x, w, d in [
                        (-0.505, 0.012, 0.009, 0.01),
                        (-0.427, 0.059, 0.021, 0.023),
                        (-0.394, 0.098, 0.016, 0.016),
                        (-0.346, 0.112, 0.012, 0.013),
                        (-0.268, 0.093, 0.008, 0.009),
                        (-0.206, 0.086, 0.0001, 0.0001),
                    ]
                ],
                [gold, red, foil, gold, foil]
                if j == 0
                else [red, gold, blue, jade, foil],
                12,
            )
        form(
            [
                (-0.454, 0, side * 0.045, 0.005, 0.009),
                (-0.399, 0, side * 0.063, 0.029, 0.017),
                (-0.324, 0, side * 0.027, 0.001, 0.002),
            ],
            [foil, jade],
            10,
        )
    seal("JadePoint")
    lathe(
        [
            (0, 0.001),
            (0.006, 0.049),
            (0.027, 0.057),
            (0.05, 0.045),
            (0.068, 0.032),
            (0.104, 0.037),
            (0.136, 0.033),
            (0.15, 0.034),
            (0.174, 0.02),
            (0.186, 0.021),
        ],
        [jade, foil, gold, blue, jade, blue, foil, gold, blue],
        40,
        0.066,
    )
    seal("CloudCap")
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath("public/assets/skymeasure.glb"),
        use_selection=True,
        export_animations=False,
        export_yup=True,
        export_vertex_color="ACTIVE",
        export_materials="EXPORT",
    )
    return objects
