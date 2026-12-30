"""Thiên Kính. Relief section filigree, parrying quillons and floating vanes.
The second UV coordinate encodes the hinge set for the runtime vertex shader.
"""

import bpy
from pathlib import Path
from forge import Forge, FIN

INK, INDIGO, SEA, WATER, FOAM, PEARL, EDGE, BRASS, GOLD, LIGHT, OPAL, NIGHT = range(12)
palette = [
    "121331",
    "22265c",
    "255ca4",
    "42bfec",
    "87f1fe",
    "d4e2f8",
    "fffaf5",
    "865539",
    "ebb370",
    "ffedbe",
    "73faff",
    "140f28",
]


class Glass(Forge):
    hinge = 0

    def face(self, ids, chip, box=None, grid=None):
        self.faces.append(ids)
        self.uv.extend(
            [((chip + 0.5) / 16, 1 - (0.125 + 0.25 * self.hinge))] * len(ids)
        )


def build():
    bpy.ops.object.select_all(action="DESELECT")
    mat = bpy.data.materials.new("Silver leaf, blue enamel and moonstone")
    bs = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    attr = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Enamel"
    mat.node_tree.links.new(attr.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Metallic"].default_value = 0.58
    bs.inputs["Roughness"].default_value = 0.24
    f = Glass(mat, 0.00055)
    # The palm grips a 31 mm braided shaft. Raised gold wire winds between wraps.
    f.lathe(
        [
            (-0.154, 0.007),
            (-0.131, 0.021),
            (-0.115, 0.023),
            (-0.101, 0.016),
            (-0.094, 0.02),
            (-0.086, 0.017),
            (-0.069, 0.015),
            (0.067, 0.015),
            (0.077, 0.019),
            (0.082, 0.022),
            (0.092, 0.019),
            (0.106, 0.028),
            (0.132, 0.028),
            (0.162, 0.011),
        ],
        [
            LIGHT,
            BRASS,
            INDIGO,
            GOLD,
            LIGHT,
            BRASS,
            INK,
            BRASS,
            LIGHT,
            INDIGO,
            GOLD,
            PEARL,
            SEA,
        ],
        16,
    )
    for j in range(11):
        f.lathe(
            [(0, 0.0151), (0.002, 0.0166), (0.005, 0.0162), (0.008, 0.0152)],
            [BRASS if j % 3 == 0 else INDIGO, GOLD if j % 3 == 0 else SEA, INK],
            12,
            (0, -0.073 + 0.013 * j, 0),
        )
    # Double bevel with a recessed dark channel and a fine central ridge.
    sec = [
        (-1, 0),
        (-0.91, 0.45),
        (-0.65, 0.71),
        (-0.28, 0.93),
        (-0.18, 0.77),
        (-0.095, 0.89),
        (0, 1),
        (0.095, 0.89),
        (0.18, 0.77),
        (0.28, 0.93),
        (0.65, 0.71),
        (0.91, 0.45),
        (1, 0),
    ]
    blade = [
        (0.135, 0.028, 0.011),
        (0.214, 0.047, 0.018),
        (0.332, 0.059, 0.015),
        (0.385, 0.044, 0.014),
        (0.62, 0.038, 0.012),
        (0.892, 0.033, 0.009),
        (1.137, 0.021, 0.006),
        (1.346, 0.00055, 0.00033),
    ]
    profile = sec + [(x, -y) for x, y in sec[-2:0:-1]]
    f.loft(
        [[(w * x, h, t * y) for x, y in profile] for h, w, t in blade],
        [EDGE, PEARL, SEA, INDIGO, INK, OPAL, FOAM, INK, INDIGO, WATER, FOAM, EDGE],
    )
    for side in (-1, 1):
        # Cross guard, negative space and opposing hooked tips.
        f.sweep(
            [
                (0.001, 0.134, 0.032, 0.022),
                (0.06, 0.119, 0.023, 0.018),
                (0.122, 0.145, 0.014, 0.012),
                (0.177, 0.142, 0.01, 0.009),
                (0.238, 0.106, 0.001, 0.001),
            ],
            [BRASS, LIGHT, GOLD, BRASS],
            side=side,
        )
        f.sweep(
            [
                (0.02, 0.132, 0.014, 0.013),
                (0.081, 0.104, 0.013, 0.009),
                (0.149, 0.105, 0.007, 0.005),
                (0.176, 0.135, 0.002, 0.001),
            ],
            [GOLD, INDIGO, SEA, LIGHT],
            side=side,
        )
        f.sweep(
            [
                (0.012, -0.099, 0.009, 0.01),
                (0.028, -0.139, 0.009, 0.007),
                (0.011, -0.171, 0.005, 0.005),
                (0, -0.203, 0.0007, 0.0007),
            ],
            [BRASS, GOLD, LIGHT, BRASS],
            side=side,
        )
        for face in (-1, 1):
            for j in range(2):
                h = 0.187 + 0.078 * j
                f.sweep(
                    [
                        (0.002, h - 0.031, 0.004, 0.003, 0.026),
                        (0.032, h + 0.025, 0.006, 0.004, 0.018),
                        (0.015, h + 0.066, 0.0035, 0.003, 0.017),
                        (0.001, h + 0.128, 0.0005, 0.0004, 0.016),
                    ],
                    [BRASS, GOLD, LIGHT, BRASS],
                    side=side,
                    face=face,
                )
        # Three independently hinged primaries, blue shadows between feathers.
        for j in range(3):
            f.hinge = j + 1
            h = 0.135 + j * 0.031
            ex = 0.317 - 0.044 * j
            ey = 0.246 + 0.104 * j
            path = [
                (0.034, h, 0.013, 0.01),
                (0.103 - j * 0.006, h + 0.013 + 0.024 * j, 0.026, 0.016),
                (ex * 0.64, ey - 0.057 - 0.035 * j, 0.028 - 0.003 * j, 0.011),
                (ex * 0.81, ey - 0.05, 0.014, 0.006),
                (ex, ey, 0.00065, 0.0004),
            ]
            f.sweep(path, [GOLD, FOAM, SEA, INDIGO, PEARL], FIN, side=side)
            for face in (-1, 1):
                f.sweep(
                    [
                        (
                            x,
                            y,
                            0.0034 if i < 4 else 0.0005,
                            0.0016 if i < 4 else 0.00035,
                            t + 0.0002,
                        )
                        for i, (x, y, w, t) in enumerate(path)
                    ],
                    [SEA, LIGHT, FOAM, SEA],
                    side=side,
                    face=face,
                )
        f.hinge = 0
    f.lathe(
        [
            (-0.034, 0.025),
            (-0.027, 0.046),
            (-0.019, 0.05),
            (0.019, 0.05),
            (0.027, 0.046),
            (0.034, 0.025),
        ],
        [LIGHT, GOLD, INDIGO, GOLD, LIGHT],
        8,
        (0, 0.151, 0),
        "z",
    )
    for face in (-1, 1):
        for y, r, z in [
            (0.151, 0.031, 0.032),
            (-0.137, 0.014, 0.016),
            (0.324, 0.008, 0.015),
        ]:
            facets = [
                (-r * 0.22 * face, r * 0.92),
                (0, r),
                (r * 0.35 * face, r * 0.82),
                (r * 0.6 * face, r * 0.45),
            ]
            chips = [GOLD, [SEA, WATER, FOAM, SEA], [FOAM, OPAL, WATER, PEARL]]
            f.lathe(
                facets[::face],
                chips[::face],
                8,
                (0, y, z * face),
                "z",
                caps=(GOLD, OPAL)[::face],
            )
    obj = f.finish("Aster", recess_radius=0.073)
    mesh = obj.data
    ao = mesh.color_attributes["Recess"]
    color = mesh.color_attributes.new(name="Enamel", type="BYTE_COLOR", domain="CORNER")
    for loop in mesh.loops:
        chip = int(mesh.uv_layers.active.data[loop.index].uv.x * 16)
        k = max(0.43, ao.data[loop.vertex_index].color[0])
        color.data[loop.index].color = (
            *[(v / 255) ** 2.2 * k for v in bytes.fromhex(palette[chip])],
            1,
        )
    mesh.color_attributes.remove(ao)
    mesh.color_attributes.active_color = color
    mesh.color_attributes.render_color_index = 0
    mesh.calc_loop_triangles()
    print("Aster triangles", len(mesh.loop_triangles))
    bpy.ops.export_scene.gltf(
        filepath=str(Path("public/assets/zephyr.glb").resolve()),
        use_selection=True,
        export_animations=False,
        export_yup=True,
        export_materials="EXPORT",
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
    )
    return [obj]
