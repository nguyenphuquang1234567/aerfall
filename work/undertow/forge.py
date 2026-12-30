"""Hải Táng. Units are metres, Y up. One coloured mesh per moving part."""

from math import sin, cos, pi
from pathlib import Path
import bpy
from mathutils import Vector as V

ink = (0.008, 0.006, 0.032)
steel = (0.042, 0.03, 0.121)
purple = (0.163, 0.048, 0.352)
amethyst = (0.54, 0.178, 0.97)
pearl = (0.93, 0.85, 1.0)
glint = (0.74, 0.93, 1.0)
gold = (0.95, 0.403, 0.073)
sun = (1.0, 0.802, 0.352)
wine = (0.18, 0.004, 0.038)
red = (0.88, 0.019, 0.056)
heat = (1.0, 0.132, 0.046)
leather = (0.046, 0.009, 0.027)


def build():
    verts, faces, colors, objects = [], [], [], []

    def quad(ids, c):
        faces.append(ids)
        colors.append(c)

    def layer(rings, palette):
        offset = len(verts)
        n = len(rings[0])
        for k, ring in enumerate(rings):
            verts.extend(ring)
            if not k:
                continue
            for j in range(n):
                a = offset + (k - 1) * n + j
                b = offset + (k - 1) * n + (j + 1) % n
                c = palette[(k - 1) % len(palette)]
                quad((a, b, b + n, a + n), c[j % len(c)] if isinstance(c, list) else c)
        quad(tuple(offset + i for i in reversed(range(n))), ink)
        quad(
            tuple(offset + (len(rings) - 1) * n + i for i in range(n)),
            palette[-1] if not isinstance(palette[-1], list) else ink,
        )

    def roundbar(rows, c, axis="y", x=0, y=0, z=0, n=16):
        rings = []
        for h, r in rows:
            ring = []
            for j in range(n):
                a = j * 2 * pi / n
                u, v = r * cos(a), -r * sin(a)
                ring.append(
                    {
                        "y": (x + u, y + h, z + v),
                        "x": (x + h, y - u, z + v),
                        "z": (x + u, y - v, z + h),
                    }[axis]
                )
            rings.append(ring)
        layer(rings, c)

    def sweep(points, c, width=1, depth=1, z=0, shift=0):
        # Chiselled ridge, narrow bevel, dark fuller and bright cutting edge.
        shape = [
            (-1, 0),
            (-0.71, 0.56),
            (-0.57, 0.78),
            (-0.1, 1),
            (0.07, 0.84),
            (0.77, 0.59),
            (1, 0),
            (0.77, -0.59),
            (0.07, -0.84),
            (-0.1, -1),
            (-0.57, -0.78),
            (-0.71, -0.56),
        ]
        rings = []
        for i, (x, y, w, d) in enumerate(points):
            a, b = points[max(0, i - 1)], points[min(i + 1, len(points) - 1)]
            norm = V((b[1] - a[1], a[0] - b[0])).normalized()
            rings.append(
                [
                    (
                        x + norm.x * w * (v * width + shift),
                        y + norm.y * w * (v * width + shift),
                        z + u * d * depth,
                    )
                    for v, u in shape
                ]
            )
        layer(rings, [c + c[::-1]])

    def wire(points, r, c, n=8):
        rings = []
        for i, p in enumerate(points):
            tangent = (
                V(points[min(len(points) - 1, i + 1)]) - V(points[max(0, i - 1)])
            ).normalized()
            a = tangent.cross(V((0, 0, 1)))
            if a.length < 0.01:
                a = tangent.cross(V((0, 1, 0)))
            a.normalize()
            b = tangent.cross(a)
            rings.append(
                [
                    tuple(
                        V(p) + r * (cos(j * 2 * pi / n) * a + sin(j * 2 * pi / n) * b)
                    )
                    for j in range(n)
                ]
            )
        layer(rings, [c])

    def gem(x, y, z, r):
        for s in [-1, 1]:
            roundbar(
                [
                    (0, r),
                    (s * 0.16 * r, r * 1.07),
                    (s * 0.28 * r, r * 0.99),
                    (s * 0.31 * r, r * 0.8),
                    (s * 0.32 * r, r * 0.65),
                    (s * 0.53 * r, r * 0.48),
                    (s * 0.63 * r, r * 0.12),
                ],
                [ink, gold, sun, ink, [wine, heat, red, red], [red, heat, sun, red]],
                "z",
                x,
                y,
                s * z,
                12,
            )
            for k in range(4):
                a = k * pi * 0.5

                def v(h, w):
                    return (x + r * h * cos(a), y + r * h * sin(a), r * w, r * w * 0.56)

                sweep(
                    [
                        v(0.29, 0.012),
                        v(0.76, 0.136),
                        v(1.13, 0.21),
                        v(1.73 if k % 2 else 1.35, 0.005),
                    ],
                    [gold, sun, gold, sun, sun, gold],
                    z=s * (z + r * 0.41),
                )

    def finish(name):
        me = bpy.data.meshes.new(name)
        me.from_pydata([(x, -z, y) for x, y, z in verts], [], faces)
        me.update()
        attr = me.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
        for poly, c in zip(me.polygons, colors):
            for j in poly.loop_indices:
                attr.data[j].color = (*c, 1)
        obj = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(obj)
        mat = bpy.data.materials.get("Violet steel") or bpy.data.materials.new(
            "Violet steel"
        )
        mat.use_nodes = True
        if not mat.node_tree.nodes.get("Color Attribute"):
            color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
            color.layer_name = "Color"
            bs = mat.node_tree.nodes.get("Principled BSDF")
            mat.node_tree.links.new(color.outputs[0], bs.inputs[0])
            bs.inputs["Metallic"].default_value = 0.37
            bs.inputs["Roughness"].default_value = 0.29
        me.materials.append(mat)
        obj.select_set(True)
        objects.append(obj)
        verts.clear()
        faces.clear()
        colors.clear()

    def handle():
        roundbar(
            [
                (-0.134, 0.007),
                (-0.116, 0.029),
                (-0.099, 0.031),
                (-0.093, 0.022),
                (-0.087, 0.019),
                (0.081, 0.019),
                (0.087, 0.028),
                (0.099, 0.028),
                (0.109, 0.036),
            ],
            [gold, purple, sun, gold, leather, gold, sun, ink],
        )
        wire(
            [
                (0.019 * cos(i * 0.45), -0.088 + i * 0.00147, 0.019 * sin(i * 0.45))
                for i in range(116)
            ],
            0.0023,
            gold,
            5,
        )

    bpy.ops.object.select_all(action="DESELECT")
    handle()
    sweep(
        [
            (-0.008, 0.102, 0.026, 0.015),
            (-0.03, 0.26, 0.059, 0.022),
            (-0.036, 0.55, 0.064, 0.021),
            (-0.02, 0.79, 0.076, 0.018),
            (0.012, 1.02, 0.082, 0.018),
            (0.08, 1.21, 0.052, 0.013),
            (0.173, 1.34, 0.001, 0.001),
        ],
        [gold, ink, steel, amethyst, purple, glint],
    )
    sweep(
        [
            (-0.029, 0.101, 0.016, 0.026),
            (-0.072, 0.214, 0.054, 0.027),
            (-0.092, 0.344, 0.022, 0.022),
            (-0.16, 0.445, 0.001, 0.002),
        ],
        [gold, sun, purple, ink, steel, gold],
    )
    sweep(
        [
            (0.088, 0.092, 0.026, 0.024),
            (0.063, 0.232, 0.036, 0.024),
            (0.071, 0.391, 0.014, 0.014),
            (0.022, 0.58, 0.002, 0.002),
        ],
        [ink, amethyst, steel, purple, gold, sun],
    )
    sweep(
        [
            (-0.181, 0.201, 0.001, 0.002),
            (-0.098, 0.121, 0.04, 0.033),
            (0.01, 0.12, 0.047, 0.037),
            (0.141, 0.147, 0.029, 0.015),
            (0.205, 0.244, 0.001, 0.001),
        ],
        [sun, gold, ink, gold, purple, sun],
    )
    wire(
        [
            (0.128 * cos(i * 0.09), 0.006 + 0.116 * sin(i * 0.09), 0.005)
            for i in range(-16, 17)
        ],
        0.009,
        gold,
    )
    wire(
        [
            (
                0.105 * cos(i * 0.09),
                0.006 + 0.116 * sin(i * 0.09),
                0.018 * cos(i * 0.09),
            )
            for i in range(-16, 17)
        ],
        0.005,
        sun,
    )
    gem(0, 0.131, 0.028, 0.044)
    finish("Siren")
    handle()
    # Matchlock grapple gun. The barrel is the local X axis of the left palm.
    roundbar(
        [
            (-0.099, 0.028),
            (-0.04, 0.06),
            (0.092, 0.055),
            (0.11, 0.041),
            (0.32, 0.032),
            (0.344, 0.049),
            (0.37, 0.052),
            (0.384, 0.048),
            (0.389, 0.034),
            (0.386, 0.025),
        ],
        [gold, steel, gold, ink, gold, purple, sun, gold, ink],
        "x",
        y=0.111,
        n=32,
    )
    roundbar(
        [(0.105, 0.009), (0.127, 0.014), (0.309, 0.014), (0.322, 0.012)],
        [sun, gold, heat],
        "x",
        y=0.16,
        n=8,
    )
    sweep(
        [
            (-0.144, 0.205, 0.001, 0.001),
            (-0.064, 0.146, 0.033, 0.028),
            (0.066, 0.14, 0.045, 0.042),
            (0.154, 0.176, 0.003, 0.01),
        ],
        [gold, wine, ink, steel, gold, sun],
    )
    for s in [-1, 1]:
        sweep(
            [
                (0.058, 0.089, 0.023, 0.02),
                (0.212, 0.078, 0.027, 0.021),
                (0.31, 0.054, 0.018, 0.014),
                (0.426, 0.018, 0.001, 0.001),
            ],
            [sun, gold, steel, purple, amethyst, ink],
            z=s * 0.023,
        )
        wire(
            [
                (0.042, 0.018, s * 0.007),
                (0.118, 0.027, s * 0.007),
                (0.123, 0.078, s * 0.007),
            ],
            0.006,
            sun,
        )
    gem(0.033, 0.103, 0.049, 0.049)
    # Brass ferrules, proof marks and the tiny tracks of an astrolabe.
    brass = (0.74, 0.361, 0.108)
    for x, r in [(-.073, .046), (-.051, .058), (.095, .057), (.118,.046), (.289,.036), (.317,.037), (.364,.053)]:
        roundbar([(x-.006,r-.003),(x-.004,r),(x+.003,r),(x+.006,r-.003)],
                 [sun,brass,gold],"x",y=.111,n=24)
    for face in (-1,1):
        for radius in (.051, .054):
            wire([(.033+radius*cos(a*pi/24), .103+radius*sin(a*pi/24),
                   face*.069) for a in range(49)],.0013,brass,5)
        for i in range(12):
            a=pi*i/6
            wire([(.033+r*cos(a),.103+r*sin(a),face*.069) for r in (.044,.051)],.0011,glint,5)
        for flip in (-1,1):
            wire([(.114+i*.007, .111+flip*(.014+.007*sin(i*.47)),face*(.042-.00041*i))
                  for i in range(30)],.0016,brass,5)
        for i in range(6):
            x=.136+i*.027
            sweep([(x-.009,.111,.0001,.0002),(x,.111,.005,.003),
                   (x+.009,.111,.0001,.0002)],[glint,brass,brass,brass,brass,sun],z=face*(.044-i*.0013))
    finish("Matchlock")
    # The anchor is a giant version of the guard, with twin barbs and a star compass.
    sweep(
        [
            (0, -0.44, 0.01, 0.02),
            (0, 0.45, 0.39, 0.33),
            (0, 1.39, 0.49, 0.29),
            (0, 2.28, 0.26, 0.24),
            (0, 4.87, 0.19, 0.18),
            (0, 5.47, 0.34, 0.28),
            (0, 5.89, 0.22, 0.21),
            (0, 6.26, 0.01, 0.01),
        ],
        [sun, gold, steel, ink, purple, gold],
    )
    for s in [-1, 1]:

        def mirrored(points):
            return [(x * s, y, w, d) for x, y, w, d in points]

        sweep(
            mirrored(
                [
                    (0.03, 0.74, 0.36, 0.38),
                    (0.78, 0.722, 0.37, 0.345),
                    (1.52, 0.887, 0.41, 0.309),
                    (2.11, 1.175, 0.415, 0.275),
                    (2.54, 1.316, 0.253, 0.236),
                    (2.936, 1.985, 0.231, 0.131),
                    (3.21, 2.751, 0.01, 0.008),
                ]
            ),
            [glint, amethyst, steel, gold, ink, sun],
        )
        sweep(
            mirrored(
                [
                    (3.206, 2.749, 0.002, 0.003),
                    (2.91, 2.37, 0.203, 0.173),
                    (2.911, 2.171, 0.118, 0.124),
                    (2.768, 2.025, 0.004, 0.005),
                ]
            ),
            [gold, sun, steel, amethyst, purple, glint],
        )
        for h, w in [(1.34, 0.38), (1.58, 0.33), (1.71, 0.371)]:
            roundbar(
                [(h - 0.145, w * 0.87), (h + 0.034, w), (h + 0.074, w * 0.98)],
                [steel, gold] if h < 1.7 else [ink, sun],
                x=s * 2.425,
                n=8,
            )
        sweep(
            mirrored(
                [
                    (0.23, 1.23, 0.12, 0.19),
                    (0.693, 1.357, 0.19, 0.163),
                    (1.185, 1.73, 0.126, 0.104),
                    (1.45, 2.27, 0.007, 0.004),
                ]
            ),
            [sun, gold, steel, purple, ink, gold],
        )
        sweep(
            mirrored(
                [
                    (0.123, 5.123, 0.2, 0.2),
                    (0.74, 5.05, 0.186, 0.141),
                    (1.284, 4.858, 0.155, 0.118),
                    (1.68, 4.577, 0.003, 0.002),
                ]
            ),
            [gold, ink, purple, steel, gold, sun],
        )
        sweep(
            mirrored(
                [
                    (0.155, 3.07, 0.03, 0.09),
                    (0.35, 4.172, 0.094, 0.127),
                    (0.31, 4.961, 0.082, 0.112),
                    (0.215, 5.65, 0.01, 0.005),
                ]
            ),
            [gold, ink, amethyst, steel, purple, sun],
        )
        for front in [-1, 1]:
            wire(
                [
                    (s * x, y, front * z)
                    for x, y, z in [
                        (0.35, 1.02, 0.32),
                        (0.81, 0.72, 0.351),
                        (1.4, 0.87, 0.322),
                        (2.1, 1.184, 0.25),
                        (2.54, 1.46, 0.2),
                        (2.89, 1.98, 0.143),
                    ]
                ],
                0.023,
                sun,
            )
    wire(
        [
            (0.503 * cos(t * pi / 24), 6.17 + 0.531 * sin(t * pi / 24), 0)
            for t in range(49)
        ],
        0.12,
        gold,
        12,
    )
    for y, r in [(2.04, 0.32), (4.83, 0.29), (5.35, 0.38), (5.64, 0.25)]:
        roundbar(
            [
                (y - 0.102, r * 0.87),
                (y - 0.053, r),
                (y + 0.041, r),
                (y + 0.078, r * 0.83),
            ],
            [gold, ink, sun],
            n=12,
        )
    gem(0, 1.277, 0.33, 0.701)
    gem(0, 5.05, 0.28, 0.32)
    # The core is a compass rose with a suspended second scale.
    # Put the fine marks on both faces. The camera sees the back on a flank.
    for face in (-1,1):
        for radius,depth in [(.716,.534),(.762,.51),(.541,.596)]:
            wire([(radius*cos(j*pi/48),1.277+radius*sin(j*pi/48),face*depth)
                  for j in range(97)],.011,brass,6)
        for j in range(48):
            a=j*pi/24
            radius=.645 if j%3==0 else .685
            wire([(r*cos(a),1.277+r*sin(a),face*.55) for r in (radius,.727)],.008,sun,5)
        for mirror in (-1,1):
            for m in (-1,1):
                wire([(mirror*(.69+.073*j),.701+.0016*j*j+.0077*j+.155*m,
                       face*(.352-j*.004)) for j in range(21)],.0095,brass,5)
            for j in range(4):
                x=.848+.344*j
                y=.75+.046*j*j
                wire([(mirror*(x+.119*cos(i*pi/12)*(.183+.023*i)), y+.154*sin(i*pi/12)*(.183+.023*i),
                       face*(.353-.02*j)) for i in range(33)],.009,brass,5)
            wire([(mirror*x,y,face*z) for x,y,z in [(.112,2.13,.267),(.123,2.47,.241),
                   (.085,3.04,.225),(.073,4.05,.196),(.156,4.64,.188),(.113,4.85,.191)]],.013,brass,6)
            for j in range(4):
                y=2.78+.448*j
                wire([(mirror*x,y+b,face*(.262-.016*j)) for x,b in [(0,-.169),(.065,0),(0,.169)]],.011,brass,5)
    finish("Leviathan")
    bpy.ops.export_scene.gltf(
        filepath=str(Path("public/assets/undertow.glb").resolve()),
        use_selection=True,
        export_animations=False,
        export_yup=True,
        export_vertex_color="ACTIVE",
        export_materials="EXPORT",
    )
    return objects
