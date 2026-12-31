"""Load the fitted Meshy sword into Liora's animation scene.

The procedural design that provided the single image for Meshy is kept
below as build_reference(). Only the guide uses the original UV grid.
"""

from pathlib import Path

import bpy
from forge import Forge, fair

INK, INDIGO, SEA, WATER, FOAM, PEARL, EDGE, BRASS, GOLD, LIGHT, OPAL, NIGHT, CORD, JEWEL, STUD, INLAY = (
    range(16)
)
palette = [
    "101f30",
    "193750",
    "295670",
    "5495ab",
    "a4c8cc",
    "b7c9d7",
    "ebece3",
    "785035",
    "c8975c",
    "efce90",
    "6abcb7",
    "292334",
    "281f2d",
    "238b9a",
    "53a99e",
    "244b5a",
]

# The ridge on each primary is part of the section. There are no rods
# hovering over the faces, even at full extension.
VANE = [(-1, 0), (-0.89, 0.53), (-0.67, 0.76), (-0.15, 0.92), (-0.04, 1), (0.76, 0.58), (1, 0)]
BLADE = [
    (-1, 0),
    (-0.88, 0.48),
    (-0.61, 0.78),
    (-0.34, 0.97),
    (-0.25, 0.75),
    (-0.08, 0.82),
    (0, 0.98),
    (0.08, 0.82),
    (0.25, 0.75),
    (0.34, 0.97),
    (0.61, 0.78),
    (0.88, 0.48),
    (1, 0),
]


class Glass(Forge):
    hinge = 0
    surface = None

    def face(self, ids, chip, box=None, grid=None):
        self.faces.append(ids)
        for i in ids:
            s, t = self.surface.get(i, (0.5, 0.5)) if self.surface else (0.5, 0.5)
            self.uv.append(((chip + 0.04 + 0.92 * s) / 16, 1 - (self.hinge + 0.04 + 0.92 * t) / 4))

    def loft(self, rings, paint, **options):
        # Reuse the section coordinates on the reverse. Interpolation never
        # crosses a material or a hinge boundary, including on the end caps.
        base, n = len(self.verts), len(rings[0])
        if not options.get("turned"):
            self.surface = {}
            for row, ring in enumerate(rings):
                for col in range(n):
                    i = base + row * n + col
                    self.surface[i] = (min(col, n - col) * 2 / n, row / (len(rings) - 1))
                    # Flat facets meet at the lip of the fuller. Normals
                    # stay continuous along the length and around the belly.
                    if n == 24 and min(col, n - col) in (2, 3, 4, 6) and row:
                        self.sharp.add((i - n, i))
        super().loft(rings, paint, **options)
        self.surface = None

    def grip(self):
        # The raised bindings are turned into the shaft, with no hidden
        # caps. Keep the palm diameter and the glove origin unchanged.
        rows = [
            (-0.151, 0.008),
            (-0.139, 0.017),
            (-0.126, 0.021),
            (-0.117, 0.0215),
            (-0.109, 0.019),
            (-0.101, 0.016),
            (-0.096, 0.016),
            (-0.092, 0.020),
            (-0.088, 0.020),
            (-0.084, 0.016),
            (-0.077, 0.0154),
        ]
        bands = [GOLD, BRASS, INDIGO, GOLD, BRASS, INK, GOLD, LIGHT, BRASS, INK]
        for y in (-0.071, 0.063):
            rows.extend([(y, 0.0154), (y + 0.0011, 0.0164), (y + 0.003, 0.0164), (y + 0.0044, 0.0154)])
            bands.extend([CORD, BRASS, GOLD, BRASS])
        rows.extend(
            [
                (0.073, 0.016),
                (0.077, 0.020),
                (0.08, 0.021),
                (0.086, 0.021),
                (0.089, 0.019),
                (0.099, 0.024),
                (0.114, 0.029),
                (0.136, 0.026),
            ]
        )
        bands.extend([CORD, BRASS, LIGHT, GOLD, BRASS, INDIGO, GOLD, BRASS])
        self.lathe(rows, bands, 14)

    def edge(self):
        # Sample both silhouette rails. Spend loops on the rounded forte
        # and the long changing radius at the tip, not the straight section.
        stations = fair(
            [
                (0, 0.132, 0.024, 0.009),
                (0, 0.20, 0.047, 0.017),
                (0, 0.275, 0.058, 0.016),
                (0, 0.319, 0.058, 0.015),
                (0, 0.368, 0.045, 0.014),
                (0, 0.448, 0.041, 0.013),
                (0, 0.735, 0.036, 0.011),
                (0, 0.95, 0.031, 0.009),
                (0, 1.14, 0.022, 0.006),
                (0, 1.26, 0.012, 0.004),
                (0, 1.346, 0.00045, 0.00026),
            ],
            0.00047,
        )
        section = BLADE + [(x, -z) for x, z in BLADE[-2:0:-1]]
        self.loft(
            [[(w * x, y, t * z) for x, z in section] for _, y, w, t in stations],
            [EDGE, PEARL, SEA, LIGHT, INLAY, OPAL, OPAL, INLAY, LIGHT, SEA, PEARL, EDGE],
        )

    def guard(self, side):
        self.sweep(
            [
                (0.008, 0.14, 0.027, 0.021),
                (0.055, 0.113, 0.022, 0.018),
                (0.111, 0.136, 0.016, 0.014),
                (0.166, 0.149, 0.011, 0.010),
                (0.212, 0.13, 0.006, 0.005),
                (0.239, 0.103, 0.0006, 0.0005),
            ],
            [BRASS, LIGHT, GOLD, BRASS],
            side=side,
            tolerance=0.00037,
        )
        self.sweep(
            [
                (0.023, 0.119, 0.012, 0.011),
                (0.074, 0.094, 0.010, 0.007),
                (0.133, 0.097, 0.005, 0.004),
                (0.174, 0.139, 0.001, 0.001),
            ],
            [GOLD, INDIGO, SEA, LIGHT],
            side=side,
        )
        self.sweep(
            [
                (0.013, -0.102, 0.008, 0.009),
                (0.031, -0.134, 0.008, 0.006),
                (0.012, -0.17, 0.004, 0.004),
                (0, -0.203, 0.0005, 0.0004),
            ],
            [BRASS, GOLD, LIGHT, BRASS],
            side=side,
        )
        for face in (-1, 1):
            # Chased leaves continue from the bezel onto the blued steel.
            self.sweep(
                [
                    (0.016, 0.181, 0.009, 0.005, 0.023),
                    (0.038, 0.216, 0.007, 0.004, 0.016),
                    (0.034, 0.258, 0.005, 0.003, 0.015),
                    (0.009, 0.307, 0.003, 0.002, 0.015),
                    (0.002, 0.332, 0.0005, 0.0005, 0.015),
                ],
                [BRASS, GOLD, LIGHT, BRASS],
                side=side,
                face=face,
                tolerance=0.00039,
            )

    def vanes(self, side):
        for j in range(3):
            self.hinge = j + 1
            y = 0.136 + j * 0.023
            u = 0.317 - 0.044 * j
            v = 0.249 + 0.104 * j
            self.sweep(
                [
                    (0.028, y, 0.009, 0.009),
                    (0.088 - 0.007 * j, y + 0.01 + 0.029 * j, 0.021, 0.015),
                    (0.54 * u, v - 0.066 - 0.045 * j, 0.029 - 0.002 * j, 0.012),
                    (0.72 * u, v - 0.062 - 0.017 * j, 0.022, 0.009),
                    (0.89 * u, v - 0.042, 0.01, 0.004),
                    (u, v, 0.0005, 0.00032),
                ],
                [LIGHT, PEARL, INDIGO, GOLD, INLAY, EDGE],
                VANE,
                side=side,
                tolerance=0.00038,
            )
        self.hinge = 0

    def setting(self):
        # Turned stepped bezel and two domed, flush-set stones. A deep seat
        # surrounds the stone so the highlight never bleeds into the brass.
        rim = [
            (0.018, 0.051),
            (0.024, 0.05),
            (0.029, 0.046),
            (0.03, 0.04),
            (0.032, 0.036),
            (0.033, 0.034),
            (0.031, 0.029),
        ]
        self.lathe(
            [(-h, r) for h, r in reversed(rim)] + rim,
            [INK, LIGHT, GOLD, INDIGO, LIGHT, GOLD, BRASS, GOLD, LIGHT, INDIGO, GOLD, LIGHT, INK],
            28,
            (0, 0.151, 0),
            "z",
        )
        for face in (-1, 1):
            for y, r, z, sides, chip in [
                (0.151, 0.0305, 0.030, 24, JEWEL),
                (-0.134, 0.013, 0.017, 12, STUD),
                (0.325, 0.009, 0.015, 10, STUD),
            ]:
                arc = [(-0.2, 0.9), (0, 1), (0.32, 0.86), (0.51, 0.55), (0.595, 0.22)]
                self.lathe(
                    [(h * r * face, k * r) for h, k in arc[::face]],
                    [GOLD, chip, chip, chip][::face],
                    sides,
                    (0, y, z * face),
                    "z",
                    caps=(GOLD, chip)[::face],
                )


def build():
    path = Path(__file__).resolve().parents[2] / "public/assets/zephyr.glb"
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.import_scene.gltf(filepath=str(path), import_pack_images=True)
    obj = bpy.data.objects["Aster"]
    assert obj.type == "MESH" and len(obj.data.polygons) <= 7800
    return [obj]


def build_reference():
    bpy.ops.object.select_all(action="DESELECT")
    mat = bpy.data.materials.new("Honed silver, blued steel and tourmaline")
    bs = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    attr = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Enamel"
    mat.node_tree.links.new(attr.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Metallic"].default_value = 0.82
    bs.inputs["Roughness"].default_value = 0.31
    f = Glass(mat, 0.00054)
    f.grip()
    f.edge()
    for side in (-1, 1):
        f.guard(side)
        f.vanes(side)
    f.setting()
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
        filepath=str(Path("work/zephyr/meshy/Aster-guide.glb").resolve()),
        use_selection=True,
        export_animations=False,
        export_yup=True,
        export_materials="EXPORT",
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
    )
    return [obj]
