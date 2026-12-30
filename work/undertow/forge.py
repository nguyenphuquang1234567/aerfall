"""Hải Táng. One rigid mesh per socket, in game coordinates (Y up, metres)."""

import subprocess
import tempfile
from itertools import pairwise
from math import cos, sin, sqrt, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree

# Palette order in inlay.mjs. The last three chips are cut stone.
INK, BLUED, BLUE, STEEL, OXIDE, HONED, EDGE, SILVER = range(8)
BRONZE, BRASS, GOLD, SUN, DIAL, DEEP, GLASS, ICE = range(8, 16)
SABRE, WAVE, LOCK, STEM, BRAID = range(16, 21)
STRIPS = ((128, 128), (256, 256), (512, 256), (768, 128), (896, 128))

# Half-sections run from spine to edge. Each control is offset and relief
# relative to that station's half-width and half-thickness.
KEEL = [
    (-1, 0),
    (-0.94, 0.53),
    (-0.81, 0.89),
    (-0.72, 0.81),
    (0.14, 0.84),
    (0.22, 1),
    (0.66, 0.59),
    (0.925, 0.186),
    (1, 0),
]
FIN = [(-1, 0), (-0.915, 0.48), (-0.71, 0.87), (0.06, 1), (0.72, 0.58), (1, 0)]
RIDGE = [(-1, 0), (-0.77, 0.58), (-0.1, 1), (0.72, 0.66), (1, 0)]
GILT = [BRONZE, BRASS, BRASS, GOLD]
FEATHER = [GOLD, BRASS, BLUED, STEEL, SILVER]


def fair(points, tolerance):
    """Round the control cage, then bound chord error on both silhouette rails.

    Test the outside edges as well as the centre. Otherwise an almost straight
    but rapidly widening blade loses its curved belly during simplification.
    """
    curve = list(points)
    for _ in range(3):
        finer = [curve[0]]
        for a, b in pairwise(curve):
            for t in (0.25, 0.75):
                finer.append(tuple(u + (v - u) * t for u, v in zip(a, b)))
        curve = finer + [curve[-1]]
    rails = []
    for i, (x, y, w, h, *depth) in enumerate(curve):
        a, b = curve[max(i - 1, 0)], curve[min(i + 1, len(curve) - 1)]
        v = V((b[1] - a[1], a[0] - b[0])).normalized()
        z = depth[0] if depth else 0
        rails.append((V((x - w * v.x, y - w * v.y, z)), V((x + w * v.x, y + w * v.y, z)), V((x, y, z + h))))

    def refine(start, end):
        far, split = tolerance, None
        for j in range(3):
            a, b = rails[start][j], rails[end][j]
            ab = b - a
            inv = 1 / max(1e-15, ab.length_squared)
            for i in range(start + 1, end):
                offset = rails[i][j] - a
                error = (offset - ab * max(0, min(1, offset.dot(ab) * inv))).length
                if error > far:
                    far, split = error, i
        if split is None:
            return [start]
        return refine(start, split) + refine(split, end)

    return [curve[i] for i in refine(0, len(curve) - 1)] + [curve[-1]]


def forged_metal():
    # Pack the original pixels in both the editable file and the GLB.
    with tempfile.TemporaryDirectory() as folder:
        color_path = Path(folder) / "Engraving.png"
        metal_path = Path(folder) / "Forged.png"
        subprocess.run(["node", Path(__file__).with_name("inlay.mjs"), color_path, metal_path], check=True)
        atlas = bpy.data.images.load(str(color_path))
        metal = bpy.data.images.load(str(metal_path))
        metal.colorspace_settings.name = "Non-Color"
        for image in (atlas, metal):
            image.pack()
            image.filepath_raw = "//" + image.name
    mat = bpy.data.materials.new("Black steel and chased brass")
    tree = mat.node_tree
    bs = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    color = tree.nodes.new("ShaderNodeTexImage")
    color.image = atlas
    color.location = (-520, 350)
    # Multiply the crevice shade into the plate, preserving it as vertex
    # colour in glTF. Mirrored trim can share UVs and still sit in shadow.
    shade = tree.nodes.new("ShaderNodeVertexColor")
    shade.layer_name = "Recess"
    shade.location = (-535, 565)
    blend = tree.nodes.new("ShaderNodeMixRGB")
    blend.location = (-207, 410)
    blend.blend_type = "MULTIPLY"
    blend.inputs[0].default_value = 1
    tree.links.new(color.outputs[0], blend.inputs[1])
    tree.links.new(shade.outputs[0], blend.inputs[2])
    tree.links.new(blend.outputs[0], bs.inputs["Base Color"])
    orm = tree.nodes.new("ShaderNodeTexImage")
    orm.image = metal
    orm.location = (-520, 10)
    channels = tree.nodes.new("ShaderNodeSeparateColor")
    channels.location = (-215, 10)
    tree.links.new(orm.outputs[0], channels.inputs[0])
    tree.links.new(channels.outputs[1], bs.inputs["Roughness"])
    tree.links.new(channels.outputs[2], bs.inputs["Metallic"])
    return mat


def recess(mesh, radius):
    """Bake soft contact shadows across the assembled rigid components."""
    mesh.calc_loop_triangles()
    tree = BVHTree.FromPolygons(
        [v.co for v in mesh.vertices], [t.vertices for t in mesh.loop_triangles], all_triangles=True
    )
    # Cosine-weighted hemisphere. Fixed pattern keeps rebuilds deterministic.
    rays = []
    count = 48
    for i in range(count):
        t = (i + 0.5) / count
        a = i * 2.39996323
        rays.append(V((sqrt(t) * cos(a), sqrt(t) * sin(a), sqrt(1 - t))))
    shade = []
    for v in mesh.vertices:
        align = v.normal.to_track_quat("Z", "Y")
        source = v.co + v.normal * (radius * 0.003)
        blocked = 0
        for ray in rays:
            depth = tree.ray_cast(source, align @ ray, radius)[3]
            if depth is not None:
                blocked += (1 - depth / radius) ** 2
        shade.append(max(0.19, 1 - 1.18 * blocked / count))
    attr = mesh.color_attributes.new(name="Recess", type="BYTE_COLOR", domain="POINT")
    for point, k in zip(attr.data, shade):
        point.color = (k, k, k, 1)


class Forge:
    def __init__(self, material, tolerance=0.0006):
        self.tolerance = tolerance
        self.material = material
        self.verts, self.faces, self.uv, self.sharp = [], [], [], set()

    def face(self, ids, chip, box=None, grid=None):
        self.faces.append(ids)
        if chip < SABRE:
            # Fold adjacent quads onto the same small patch of solid colour.
            # Shared corners keep identical UVs, so the GLB can reuse vertices.
            if grid is not None:
                row, col = grid
                u, v = (-2 if row % 2 else 2), (-2 if col % 2 else 2)
                offsets = ((u, v), (u, -v), (-u, -v), (-u, v))
            else:
                angles = (tau * j / len(ids) for j in range(len(ids)))
                offsets = ((2 * cos(a), 2 * sin(a)) for a in angles)
            self.uv.extend(((64 * chip + 32 + u) / 1024, 1 - (64 + v) / 1024) for u, v in offsets)
            return
        y, h = STRIPS[chip - SABRE]
        a, b, c, d = box
        for u, v in ((a, c), (a, d), (b, d), (b, c)):
            self.uv.append(((8 + u * 1008) / 1024, 1 - (y + 8 + v * (h - 16)) / 1024))

    def loft(self, rings, paint, *, loop=False, turned=False, caps=(INK, INK)):
        """Join profiles, preserving hard edges across the bevels only."""
        base = len(self.verts)
        n, m = len(rings[0]), len(rings)
        for ring in rings:
            self.verts.extend(ring)
        length = [0]
        for i in range(1, m):
            length.append(length[-1] + (V(rings[i][0]) - V(rings[i - 1][0])).length)
        for k in range(m if loop else m - 1):
            i, h = base + k * n, base + (k + 1) % m * n
            for j in range(n):
                a, b = j, (j + 1) % n
                box = None
                if turned:
                    col = paint[k]
                    if isinstance(col, list):
                        col = col[j % len(col)]
                    if col == BRAID:
                        # Continuous grain from the lower ferrule to the guard.
                        u = (rings[k][0][1] + 0.084) / 0.16
                        v = (rings[k + 1][0][1] + 0.084) / 0.16
                        box = (u, v, j / n, (j + 1) / n)

                else:
                    col = paint[j if j < n // 2 else n - 1 - j]
                    box = (length[k] / length[-1], length[k + 1] / length[-1], 0, 1)
                    if j >= n // 2:
                        box = (*box[:2], 1, 0)
                    # Retain a crisp step only along the recessed fuller.
                    if n == 16 and min(j, n - j) in (3, 4, 5):
                        self.sharp.add(tuple(sorted((i + a, h + a))))
                self.face((i + a, i + b, h + b, h + a), col, box, grid=(k, j))
        if not loop:
            for end, col in zip((base, base + (m - 1) * n), caps):
                self.face(tuple(range(end, end + n)), col)
                for j in range(n):
                    self.sharp.add(tuple(sorted((end + j, end + (j + 1) % n))))

    def lathe(self, rows, paint, n=12, center=(0, 0, 0), axis="y", loop=False, caps=(INK, INK)):
        x, y, z = center
        rings = []
        for h, r in rows:
            ring = []
            for j in range(n):
                a = tau * j / n
                u, v = r * cos(a), r * sin(a)
                if axis == "x":
                    ring.append((x + h, y + u, z + v))
                elif axis == "y":
                    ring.append((x + u, y + h, z + v))
                else:
                    ring.append((x + u, y + v, z + h))
            rings.append(ring)
        self.loft(rings, paint, loop=loop, turned=True, caps=caps)

    def sweep(self, points, paint, section=RIDGE, *, side=1, face=1, tolerance=None):
        points = fair(points, tolerance or self.tolerance)
        assert len(paint) == len(section) - 1
        shape = section + [(u, -d) for u, d in section[-2:0:-1]]
        rings = []
        for i, (x, y, w, d, *offset) in enumerate(points):
            a, b = points[max(0, i - 1)], points[min(len(points) - 1, i + 1)]
            norm = V((b[1] - a[1], a[0] - b[0])).normalized()
            base = offset[0] if offset else 0
            rings.append(
                [(side * (x + norm.x * w * u), y + norm.y * w * u, face * (base + d * v)) for u, v in shape]
            )
        self.loft(rings, paint, caps=(paint[0], paint[-1]))

    def finish(self, name, recess_radius=None):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x, -z, y) for x, y, z in self.verts], [], self.faces)
        mesh.update()
        uv = mesh.uv_layers.new(name="Inlay")
        uv.data.foreach_set("uv", [f for pair in self.uv for f in pair])
        for edge in mesh.edges:
            edge.use_edge_sharp = edge.key in self.sharp
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        bm.normal_update()
        for e in bm.edges:
            if e.calc_face_angle(0) > 1.02:
                e.smooth = False
        for f in bm.faces:
            f.smooth = True
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        recess(mesh, recess_radius or {"Siren": 0.073, "Matchlock": 0.056, "Leviathan": 0.77}[name])
        mesh.materials.append(self.material)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.select_set(True)
        return obj

    def grip(self, pistol=False):
        base = len(self.verts)
        bends = (
            [(-0.074, 0.021), (-0.064, 0.022), (-0.054, 0.022), (-0.042, 0.021), (-0.032, 0.0205)]
            if pistol
            else []
        )
        collar = (
            [(0.065, 0.021)] if pistol else [(0.076, 0.0205), (0.081, 0.024), (0.085, 0.029), (0.092, 0.03)]
        )
        self.lathe(
            [
                (-0.129, 0.007),
                (-0.124, 0.021),
                (-0.117, 0.0285),
                (-0.11, 0.032),
                (-0.103, 0.032),
                (-0.098, 0.028),
                (-0.094, 0.025),
                (-0.089, 0.023),
                (-0.084, 0.0205),
                *bends,
                *collar,
            ],
            [
                GOLD,
                BLUED,
                BRASS,
                SUN,
                BLUE,
                GOLD,
                BRONZE,
                GOLD,
                BRAID,
                *([BRAID] * len(bends)),
                *([] if pistol else [BRONZE, GOLD, BLUED]),
            ],
            16,
            caps=(BRONZE, INK),
        )
        if pistol:
            # Keep the palm cylinder and rake just the heel of the grip.
            for i in range(base, len(self.verts)):
                x, y, z = self.verts[i]
                heel = min(1, max(0, (-y - 0.032) / 0.074))
                heel = heel * heel * (3 - 2 * heel)
                self.verts[i] = (
                    x * (1 + 0.39 * heel) - 0.034 * heel,
                    y + 0.22 * x * heel,
                    z * (1 + 0.1 * heel),
                )

    def compass(self, x, y, r, depth, n):
        # Recessed scale and a shallow convex lens in a rolled bezel.
        # Keep the narrow bezel proud of the glass. No separate wire ticks.
        face = [
            (0, 0.935),
            (0.045, 0.986),
            (0.101, 1),
            (0.159, 0.973),
            (0.183, 0.932),
            (0.191, 0.889),
            (0.16, 0.838),
            (0.146, 0.665),
            (0.187, 0.632),
            (0.192, 0.59),
            (0.164, 0.554),
            (0.237, 0.414),
            (0.271, 0.23),
            (0.285, 0.096),
        ]
        metals = [BRONZE, BRASS, BRASS, GOLD, BRASS, INK, DIAL, BRONZE, GOLD, INK, DEEP, GLASS, GLASS]
        # The small dials retain a rounded glass and a recess but use fewer
        # steps across the edge. Preserve the larger ring count around the rim.
        if r < 0.05:
            face = [
                (0, 0.958),
                (0.113, 1),
                (0.187, 0.906),
                (0.16, 0.838),
                (0.14, 0.65),
                (0.193, 0.589),
                (0.178, 0.553),
                (0.247, 0.356),
                (0.285, 0.097),
            ]
            metals = [BRONZE, BRASS, GOLD, DIAL, GOLD, INK, DEEP, GLASS]
        rim = [(depth + r * h, r * w) for h, w in face]
        self.lathe(
            [(-h, w) for h, w in reversed(rim)] + rim,
            metals[::-1] + [BLUED] + metals,
            n,
            (x, y, 0),
            "z",
            caps=(GLASS, GLASS),
        )


def siren(f):
    f.grip()
    # The live edge is one uninterrupted convex grind, receding to a needle tip.
    f.sweep(
        [
            (-0.006, 0.108, 0.029, 0.014),
            (-0.022, 0.19, 0.047, 0.017),
            (-0.038, 0.358, 0.052, 0.017),
            (-0.043, 0.613, 0.055, 0.015),
            (-0.034, 0.82, 0.061, 0.014),
            (-0.014, 0.996, 0.068, 0.012),
            (0.021, 1.121, 0.065, 0.011),
            (0.072, 1.231, 0.044, 0.008),
            (0.137, 1.308, 0.015, 0.004),
            (0.173, 1.34, 0.00052, 0.0004),
        ],
        [STEEL, BRASS, INK, SABRE, GOLD, STEEL, HONED, SILVER],
        KEEL,
        tolerance=0.00028,
    )
    # A single swept knuckle bow, a recurved quillon and two curved ribs
    # form a pierced shell. They wrap the hand in depth, not just in profile.
    f.sweep(
        [
            (0.004, -0.109, 0.012, 0.016),
            (0.06, -0.1, 0.008, 0.011),
            (0.109, -0.06, 0.008, 0.015),
            (0.125, 0.006, 0.011, 0.022),
            (0.12, 0.069, 0.022, 0.044),
            (0.085, 0.103, 0.032, 0.053),
            (0.016, 0.112, 0.031, 0.048),
            (-0.059, 0.111, 0.021, 0.034),
            (-0.101, 0.099, 0.017, 0.021),
            (-0.127, 0.078, 0.018, 0.017),
            (-0.142, 0.076, 0.006, 0.008),
        ],
        [BRONZE, BRASS, STEEL, BRASS, GOLD],
        FIN,
        tolerance=0.00035,
    )
    for s in (-1, 1):
        f.sweep(
            [
                (0.034, -0.103, 0.005, 0.008, 0.011),
                (0.087, -0.061, 0.006, 0.008, 0.028),
                (0.093, -0.005, 0.006, 0.008, 0.049),
                (0.067, 0.048, 0.009, 0.011, 0.057),
                (0.025, 0.088, 0.023, 0.013, 0.049),
                (-0.021, 0.124, 0.019, 0.016, 0.035),
                (-0.079, 0.149, 0.009, 0.012, 0.019),
                (-0.12, 0.145, 0.004, 0.005, 0.008),
            ],
            GILT,
            face=s,
        )
        f.sweep(
            [
                (0.117, 0.031, 0.004, 0.006, 0.0079),
                (0.099, 0.064, 0.011, 0.013, 0.036),
                (0.055, 0.093, 0.019, 0.014, 0.045),
                (0.002, 0.122, 0.031, 0.019, 0.042),
                (-0.043, 0.168, 0.029, 0.019, 0.022),
                (-0.067, 0.218, 0.02, 0.014, 0.013),
                (-0.082, 0.312, 0.009, 0.008, 0.008),
                (-0.076, 0.398, 0.0009, 0.001, 0.004),
            ],
            [BRASS, GOLD, BLUED, BLUE, BRASS],
            FIN,
            face=s,
        )
        f.sweep(
            [
                (0.067, 0.118, 0.019, 0.016, 0.029),
                (0.061, 0.159, 0.024, 0.012, 0.019),
                (0.028, 0.201, 0.016, 0.011, 0.013),
                (0.002, 0.267, 0.012, 0.007, 0.011),
                (-0.009, 0.34, 0.002, 0.002, 0.01),
            ],
            [GOLD, STEEL, BLUE, BRASS],
            face=s,
        )
    f.sweep(
        [
            (-0.034, 0.116, 0.021, 0.024),
            (-0.073, 0.142, 0.018, 0.016),
            (-0.132, 0.151, 0.013, 0.011),
            (-0.155, 0.189, 0.009, 0.009),
            (-0.139, 0.236, 0.001, 0.001),
        ],
        GILT,
    )
    f.compass(0, 0.122, 0.038, 0.063, 24)


def matchlock(f):
    f.grip(pistol=True)
    # The barrel turns back inside itself from the gilded lip to the bore.
    # Keep the firing point at (.390, .111, 0), just forward of the lip.
    f.lathe(
        [
            (-0.111, 0.013),
            (-0.098, 0.031),
            (-0.081, 0.047),
            (-0.065, 0.054),
            (-0.057, 0.055),
            (-0.048, 0.06),
            (-0.041, 0.06),
            (-0.036, 0.057),
            (0.078, 0.057),
            (0.084, 0.06),
            (0.093, 0.06),
            (0.098, 0.054),
            (0.112, 0.046),
            (0.116, 0.048),
            (0.12, 0.048),
            (0.126, 0.043),
            (0.287, 0.036),
            (0.294, 0.041),
            (0.299, 0.041),
            (0.305, 0.038),
            (0.322, 0.038),
            (0.338, 0.049),
            (0.345, 0.055),
            (0.351, 0.056),
            (0.355, 0.054),
            (0.368, 0.054),
            (0.373, 0.056),
            (0.381, 0.056),
            (0.389, 0.048),
            (0.389, 0.041),
            (0.385, 0.037),
            (0.387, 0.034),
            (0.387, 0.029),
            (0.381, 0.026),
            (0.31, 0.024),
        ],
        [
            BRONZE,
            STEEL,
            BLUE,
            BLUED,
            GOLD,
            SUN,
            BRONZE,
            BLUED,
            BRASS,
            GOLD,
            SUN,
            STEEL,
            BRONZE,
            GOLD,
            BRASS,
            BLUE,
            BRASS,
            SUN,
            GOLD,
            BLUED,
            STEEL,
            STEEL,
            EDGE,
            BLUE,
            BLUED,
            BLUED,
            STEEL,
            EDGE,
            STEEL,
            INK,
            BRASS,
            GOLD,
            BRONZE,
            INK,
        ],
        n=36,
        axis="x",
        center=(0, 0.111, 0),
        caps=(STEEL, INK),
    )
    # Barrel rib, front bead and harpoon guide.
    f.sweep(
        [
            (0.061, 0.152, 0.012, 0.022),
            (0.112, 0.162, 0.012, 0.017),
            (0.153, 0.161, 0.008, 0.014),
            (0.281, 0.153, 0.007, 0.011),
            (0.329, 0.153, 0.012, 0.011),
            (0.354, 0.167, 0.012, 0.008),
            (0.362, 0.171, 0.002, 0.004),
        ],
        [GOLD, BLUED, STEEL, BRASS],
    )
    f.lathe(
        [(0.151, 0.007), (0.159, 0.008), (0.164, 0.004)], [GOLD, EDGE], 8, (0.306, 0, 0), caps=(INK, SILVER)
    )
    # The scrolled butt sweeps behind the heel of the glove.
    f.sweep(
        [
            (-0.028, -0.108, 0.019, 0.024),
            (-0.049, -0.099, 0.018, 0.024),
            (-0.061, -0.088, 0.015, 0.018),
            (-0.059, -0.076, 0.012, 0.014),
            (-0.043, -0.059, 0.009, 0.013),
            (-0.031, -0.044, 0.006, 0.009),
            (-0.021, -0.022, 0.001, 0.004),
        ],
        [BRASS, SUN, BLUED, BLUE, GOLD],
        FIN,
    )
    for s in (-1, 1):
        f.sweep(
            [
                (-0.051, -0.109, 0.01, 0.006, 0.025),
                (-0.028, -0.09, 0.014, 0.007, 0.022),
                (-0.008, -0.071, 0.009, 0.006, 0.022),
                (-0.003, -0.047, 0.002, 0.003, 0.02),
            ],
            [GOLD, BLUE, BLUED, SUN],
            face=s,
        )
    f.sweep(
        [
            (-0.01, 0.033, 0.014, 0.016),
            (-0.034, 0.065, 0.027, 0.031),
            (-0.07, 0.081, 0.025, 0.035),
            (-0.104, 0.086, 0.009, 0.022),
            (-0.123, 0.101, 0.002, 0.003),
        ],
        GILT,
    )
    # Swan neck and steel frizzen stand clear of the lock plate.
    f.sweep(
        [
            (-0.02, 0.103, 0.022, 0.02),
            (-0.049, 0.145, 0.017, 0.022),
            (-0.093, 0.169, 0.012, 0.017),
            (-0.096, 0.193, 0.014, 0.017),
            (-0.071, 0.21, 0.014, 0.015),
            (-0.049, 0.198, 0.011, 0.012),
            (-0.039, 0.175, 0.006, 0.009),
        ],
        [BRONZE, STEEL, BLUE, GOLD],
        tolerance=0.00021,
    )
    f.sweep(
        [
            (-0.084, 0.184, 0.009, 0.013),
            (-0.11, 0.192, 0.009, 0.01),
            (-0.127, 0.212, 0.008, 0.012),
            (-0.145, 0.217, 0.0008, 0.001),
        ],
        GILT,
        tolerance=0.00023,
    )
    f.sweep(
        [
            (-0.055, 0.18, 0.005, 0.009),
            (-0.016, 0.163, 0.012, 0.018),
            (0.013, 0.164, 0.012, 0.018),
            (0.042, 0.185, 0.008, 0.011),
            (0.075, 0.191, 0.002, 0.004),
        ],
        [BRONZE, STEEL, BLUE, BRASS],
        tolerance=0.00029,
    )
    f.sweep(
        [
            (0.016, 0.018, 0.003, 0.006),
            (0.041, 0.018, 0.003, 0.006),
            (0.065, 0.01, 0.004, 0.008),
            (0.084, 0.012, 0.005, 0.009),
            (0.094, 0.015, 0.005, 0.009),
            (0.102, 0.021, 0.006, 0.009),
            (0.11, 0.029, 0.006, 0.009),
            (0.114, 0.038, 0.007, 0.01),
            (0.113, 0.055, 0.009, 0.011),
            (0.094, 0.078, 0.011, 0.012),
        ],
        GILT,
    )
    # The fingertip curls from local x=.040 to .030 at the shot.
    f.sweep(
        [
            (0.064, 0.071, 0.008, 0.008),
            (0.053, 0.055, 0.007, 0.009),
            (0.045, 0.044, 0.005, 0.008),
            (0.043, 0.034, 0.004, 0.007),
            (0.049, 0.026, 0.003, 0.006),
            (0.058, 0.022, 0.002, 0.004),
        ],
        [BRONZE, SUN, BRASS, BRONZE],
    )
    # Dark underlug and split grapple. An engraved plate on each cheek
    # follows the taper of the bore, with a fine frame on either side.
    f.sweep(
        [
            (0.082, 0.082, 0.012, 0.024),
            (0.144, 0.072, 0.019, 0.029),
            (0.235, 0.066, 0.014, 0.026),
            (0.297, 0.057, 0.009, 0.024),
            (0.366, 0.021, 0.001, 0.001),
        ],
        [BRONZE, BLUED, STEEL, GOLD],
    )
    for s in (-1, 1):
        f.sweep(
            [
                (0.087, 0.111, 0.029, 0.011, 0.039),
                (0.122, 0.111, 0.038, 0.016, 0.037),
                (0.16, 0.111, 0.033, 0.013, 0.033),
                (0.249, 0.111, 0.03, 0.012, 0.03),
                (0.289, 0.111, 0.031, 0.012, 0.032),
                (0.326, 0.111, 0.026, 0.009, 0.033),
            ],
            [BRASS, SUN, INK, LOCK, INK, GOLD, BRASS, BLUED],
            KEEL,
            face=s,
        )
        f.sweep(
            [
                (0.081, 0.079, 0.018, 0.011, 0.036),
                (0.156, 0.071, 0.022, 0.014, 0.028),
                (0.236, 0.057, 0.024, 0.015, 0.024),
                (0.302, 0.036, 0.021, 0.012, 0.022),
                (0.367, 0.02, 0.012, 0.008, 0.019),
                (0.425, 0.017, 0.001, 0.001, 0.014),
            ],
            [GOLD, SUN, BLUED, OXIDE, EDGE],
            FIN,
            face=s,
        )
        f.sweep(
            [
                (0.05, 0.099, 0.018, 0.01, 0.038),
                (0.016, 0.111, 0.049, 0.021, 0.05),
                (-0.05, 0.12, 0.038, 0.014, 0.049),
                (-0.086, 0.107, 0.017, 0.014, 0.039),
                (-0.105, 0.087, 0.003, 0.003, 0.014),
            ],
            [BRONZE, GOLD, BLUED, BLUE, BRASS],
            FIN,
            face=s,
        )
        for x, y, z, r in [
            (-0.057, 0.131, 0.056, 0.013),
            (0.244, 0.054, 0.031, 0.008),
            (0.331, 0.104, 0.04, 0.008),
        ]:
            f.lathe(
                [(s * z, r * 0.8), (s * (z + 0.006), r), (s * (z + 0.01), r * 0.63)],
                [GOLD, SUN],
                14,
                (x, y, 0),
                "z",
                caps=(INK, BLUE),
            )
    f.compass(0.022, 0.111, 0.041, 0.065, 32)


def leviathan(f):
    # Spine, chisel point and the tall inset panel seen behind the rider.
    f.sweep(
        [
            (0, -0.44, 0.008, 0.013),
            (0, -0.12, 0.214, 0.2),
            (0, 0.17, 0.34, 0.298),
            (0, 0.64, 0.454, 0.35),
            (0, 1.32, 0.55, 0.34),
            (0, 1.91, 0.368, 0.31),
            (0, 2.24, 0.274, 0.25),
            (0, 2.73, 0.221, 0.218),
            (0, 3.38, 0.201, 0.205),
            (0, 4.18, 0.224, 0.204),
            (0, 4.64, 0.288, 0.239),
            (0, 5.06, 0.349, 0.328),
            (0, 5.47, 0.235, 0.251),
            (0, 5.84, 0.108, 0.158),
            (0, 5.97, 0.014, 0.03),
        ],
        [GOLD, STEEL, BLUE, BLUED, STEEL, INK, BLUE, GOLD],
        KEEL,
    )
    for face in (-1, 1):
        f.sweep(
            [
                (0, 1.89, 0.153, 0.062, 0.282),
                (0, 2.23, 0.207, 0.067, 0.224),
                (0, 2.67, 0.159, 0.052, 0.206),
                (0, 3.38, 0.144, 0.049, 0.19),
                (0, 4.16, 0.158, 0.056, 0.195),
                (0, 4.64, 0.209, 0.068, 0.224),
                (0, 4.97, 0.12, 0.06, 0.299),
            ],
            [BRASS, SUN, INK, STEM, GOLD, BRASS, BLUE, STEEL],
            KEEL,
            face=face,
        )
    # Turned shoulders. Top stays at 1.784 above the local origin
    # throughout the planted interval, i.e. 5.964 above the training floor.
    for s in (-1, 1):
        f.lathe(
            [
                (0.994, 0.181),
                (1.18, 0.297),
                (1.25, 0.348),
                (1.302, 0.371),
                (1.345, 0.39),
                (1.38, 0.366),
                (1.49, 0.33),
                (1.624, 0.372),
                (1.672, 0.392),
                (1.722, 0.392),
                (1.756, 0.378),
                (1.784, 0.362),
            ],
            [BLUED, BRASS, GOLD, SUN, BRONZE, BLUED, BLUE, BRASS, GOLD, SUN, STEEL],
            24,
            (s * 2.425, 0, 0),
            caps=(INK, BLUED),
        )
        # Rising crescent with one continuous silver edge, carved scales,
        # a forked barb, and a space under the smaller return hook.
        f.sweep(
            [
                (0.063, 0.758, 0.354, 0.374),
                (0.449, 0.677, 0.38, 0.371),
                (0.797, 0.642, 0.388, 0.362),
                (1.147, 0.666, 0.417, 0.359),
                (1.477, 0.72, 0.421, 0.342),
                (1.809, 0.825, 0.41, 0.325),
                (2.106, 0.966, 0.396, 0.305),
                (2.406, 1.198, 0.353, 0.282),
                (2.533, 1.326, 0.33, 0.27),
                (2.65, 1.473, 0.293, 0.242),
                (2.749, 1.625, 0.264, 0.221),
                (2.83, 1.788, 0.228, 0.198),
                (2.962, 2.16, 0.195, 0.167),
                (3.062, 2.506, 0.119, 0.112),
                (3.21, 2.864, 0.008, 0.008),
            ],
            [STEEL, SUN, BRASS, WAVE, EDGE, OXIDE, STEEL, SILVER],
            KEEL,
            side=s,
        )
        f.sweep(
            [
                (2.681, 1.485, 0.038, 0.104),
                (2.941, 1.934, 0.204, 0.214),
                (2.984, 2.258, 0.241, 0.198),
                (2.806, 2.501, 0.153, 0.14),
                (2.449, 2.568, 0.091, 0.078),
                (2.089, 2.429, 0.005, 0.008),
            ],
            [SILVER, STEEL, BLUED, STEEL, BRASS],
            FIN,
            side=s,
            tolerance=0.0035,
        )
        f.sweep(
            [
                (0.329, 1.107, 0.181, 0.247),
                (0.75, 1.256, 0.16, 0.175),
                (1.133, 1.291, 0.123, 0.14),
                (1.429, 1.529, 0.097, 0.091),
                (1.555, 1.921, 0.041, 0.055),
                (1.458, 2.187, 0.006, 0.008),
            ],
            FEATHER,
            FIN,
            side=s,
        )
        # Pierced knees under a rounded stock. Keep open space near the boot.
        f.sweep(
            [
                (0.046, 5.05, 0.233, 0.241),
                (0.49, 5.15, 0.205, 0.202),
                (1.084, 5.157, 0.188, 0.169),
                (1.524, 4.96, 0.142, 0.133),
                (1.771, 4.657, 0.078, 0.091),
                (1.83, 4.42, 0.005, 0.009),
            ],
            [BRASS, GOLD, INK, STEM, STEEL, BLUE, STEEL, SILVER],
            KEEL,
            side=s,
        )
        f.sweep(
            [
                (0.104, 3.294, 0.029, 0.08),
                (0.247, 3.898, 0.069, 0.097),
                (0.503, 4.48, 0.083, 0.107),
                (0.881, 4.87, 0.117, 0.121),
                (1.342, 5.018, 0.048, 0.072),
            ],
            [BRASS, STEEL, BLUED, BRASS],
            side=s,
        )
        for face in (-1, 1):
            f.sweep(
                [
                    (0.136, 1.24, 0.121, 0.131, 0.486),
                    (0.505, 1.002, 0.146, 0.131, 0.37),
                    (0.851, 0.996, 0.083, 0.089, 0.252),
                    (1.381, 1.217, 0.006, 0.012, 0.066),
                ],
                [BRASS, GOLD, BLUED, STEEL],
                side=s,
                face=face,
            )
            f.sweep(
                [
                    (2.251, 1.093, 0.083, 0.063, 0.257),
                    (2.578, 1.414, 0.12, 0.091, 0.264),
                    (2.832, 1.817, 0.077, 0.071, 0.207),
                    (2.925, 2.133, 0.06, 0.078, 0.172),
                    (2.784, 2.382, 0.016, 0.028, 0.116),
                ],
                GILT,
                side=s,
                face=face,
            )
        f.lathe(
            [
                (-0.409, 0.068),
                (-0.401, 0.104),
                (-0.379, 0.139),
                (-0.338, 0.146),
                (0.338, 0.146),
                (0.379, 0.139),
                (0.401, 0.104),
                (0.409, 0.068),
            ],
            [BLUE, BRASS, GOLD, BLUED, GOLD, BRASS, BLUE],
            20,
            (2.425 * s, 1.49, 0),
            "z",
            caps=(STEEL, STEEL),
        )
    # Closed annulus with a recessed blued channel. The chain passes
    # through its upper lip at (0,6.61,0), clear of the shoulder clamps.
    f.lathe(
        [
            (-0.053, 0.642),
            (0.053, 0.642),
            (0.107, 0.604),
            (0.127, 0.568),
            (0.121, 0.545),
            (0.119, 0.47),
            (0.13, 0.444),
            (0.094, 0.395),
            (-0.094, 0.395),
            (-0.13, 0.444),
            (-0.119, 0.47),
            (-0.121, 0.545),
            (-0.127, 0.568),
            (-0.107, 0.604),
        ],
        [BLUE, BRASS, GOLD, SUN, BLUED, EDGE, GOLD, BRONZE, GOLD, EDGE, BLUED, SUN, GOLD, BRASS],
        64,
        (0, 6.17, 0),
        "z",
        loop=True,
    )
    for y, r in [(2.212, 0.323), (4.663, 0.329), (5.575, 0.308)]:
        f.lathe(
            [
                (-0.122, 0.78 * r),
                (-0.086, 0.979 * r),
                (-0.06, r),
                (0.054, r),
                (0.079, 0.978 * r),
                (0.122, r * 0.78),
            ],
            [BRASS, SUN, BLUED, GOLD, BRONZE],
            24,
            (0, y, 0),
        )
    f.compass(0, 5.05, 0.322, 0.31, 28)
    f.compass(0, 1.277, 0.742, 0.529, 56)


def build():
    bpy.ops.object.select_all(action="DESELECT")
    material = forged_metal()
    objects = []
    for name, method in [("Siren", siren), ("Matchlock", matchlock), ("Leviathan", leviathan)]:
        forge = Forge(material, 0.005 if name == "Leviathan" else 0.00048)
        method(forge)
        objects.append(forge.finish(name))
    bpy.ops.export_scene.gltf(
        filepath=str(Path("public/assets/undertow.glb").resolve()),
        use_selection=True,
        export_animations=False,
        export_yup=True,
        export_materials="EXPORT",
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
    )
    return objects
