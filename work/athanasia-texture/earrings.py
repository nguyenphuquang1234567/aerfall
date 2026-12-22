"""Repair the two dangling earrings on this remesh, in millimetres.

The original drops keep all of their vertices. Their four UV islands get extra
space in the unused bottom strip of the color atlas. Each lobe gets a small stud
and a gold jump ring, in a separate primitive sharing that same base color.
"""

import numpy as np
import cv2 as cv
from raster import draw, interp

DROPS = (453, 1310, 846, 1008)
LOBES = (988, 564, 1789, 1448, 1721)
S, U = np.sin(np.deg2rad(51)), np.cos(np.deg2rad(51))


def sat(t):
    return np.clip(t, 0, 1)


def smooth(t):
    t = sat(t)
    return t * t * (3 - 2 * t)


def mix(a, b, w):
    return np.asarray(a) + (np.asarray(b) - a) * w[..., None]


def rgb(a):
    return np.rint(a.clip(0, 255)).astype("uint8")


def facet(x, y):
    # A small rose cut. Edge indices define alternating crown and pavilion facets.
    r = (abs(x) ** 1.36 + abs(y) ** 1.36) ** (1 / 1.36)
    theta = np.arctan2(y, x)
    k = np.floor((theta / np.pi + 1) * 8 + 0.5).astype(int) % 16
    light = smooth((0.48 - y) * 0.98)
    body = mix([33.0, 24.0, 70.0], [84.0, 132.0, 222.0], light)
    body = mix(body, [173, 229, 255], 0.89 * smooth((-y - 0.24) * 1.55))
    intensity = np.array(
        [
            0.20,
            -0.07,
            0.32,
            -0.20,
            0.06,
            -0.11,
            0.16,
            0.36,
            -0.14,
            0.08,
            -0.21,
            0.23,
            0.09,
            0.45,
            -0.18,
            0.21,
        ]
    )[k]
    cuts = smooth((r - 0.55 - 0.12 * np.cos(8 * theta)) / 0.026)
    body += cuts[..., None] * intensity[..., None] * [100, 112, 120]
    body = mix(body, [70, 88, 185], 0.42 * smooth((0.62 - r) * 9))
    body = mix(body, [21, 17, 61], 0.72 * smooth((r - 0.76) / 0.18))
    # Keep the catchlight stationary in the sapphire as the model turns.
    window = np.abs((x + 0.25) - 0.35 * (y - 0.24)) / 0.24 + np.abs(y - 0.24) / 0.46
    body = mix(body, [171, 219, 255], 0.52 * smooth((1.33 - window) / 0.05))
    body = mix(body, [245, 254, 255], 0.99 * smooth((0.86 - window) / 0.10))
    body = mix(
        body, [251, 255, 255], smooth((0.122 - np.hypot(x - 0.265, y + 0.34)) / 0.035)
    )
    body = mix(
        body,
        [210, 246, 255],
        0.93 * smooth((0.074 - np.hypot(x - 0.39, y - 0.03)) / 0.027),
    )
    return body, r


def pendant(p, n, s):
    x, y, z = p.T
    u = (x * s - 81) * U - (z - 116.5) * S + (0.54 if s == 1 else -0.02)
    v = y - 621.9
    gem, r = facet(u / 8.9, v / 14.85)
    # A thin dark ink line, inner lip, beveled champagne and rose gold rim.
    side = abs(n[:, 0] * s * S + n[:, 2] * U)
    gold = mix(
        [161.0, 77.0, 52.0],
        [255, 212, 135],
        sat(0.56 + 0.20 * np.sign(u * v) + 0.27 * np.cos(v * 0.54 + u * 0.38)),
    )
    gold = mix(gold, [255, 248, 201], smooth((0.09 - abs(r - 1.16)) / 0.07) * 0.86)
    gold = mix(gold, [131, 55, 47], smooth((r - 1.25) / 0.045) * 0.56)
    gold = mix(gold, [255, 201, 124], smooth((r - 1.31) / 0.035) * 0.85)
    gold = mix(
        gold, [255, 255, 231], 0.9 * smooth((1.55 - abs(v - 0.39 * u - 7.9)) / 0.98)
    )
    gold = mix(gold, [87, 38, 53], 0.87 * smooth((0.76 - side) / 0.42))
    gold = mix(gold, [83, 35, 49], smooth((1.09 - r) / 0.04))
    return rgb(mix(gold, gem, smooth((1.0 - r) / 0.033)))


def charts(a):
    m = a.m
    # Rotate each existing island in its own padded tile without changing any
    # of the coordinates used by the rest of the character or its normal map.
    if np.any(a.used[3694:4091, 2352:3667]):
        raise ValueError("Earring tiles intersect the color atlas")
    for j, chart in enumerate(DROPS):
        tri = m.tri[m.chart == chart].copy()
        verts = np.unique(tri)
        s = 1 if m.xyz[verts[0], 0] > 0 else -1
        local = m.originalUV[verts, ::-1] * 4096
        scale = 7.5
        span = np.ptp(local, axis=0) * scale
        offset = np.array([2368 + 251 * j, 3708])
        w, h = 244, 365
        xy = (local - local.min(0)) * scale + ([w, h] - span) / 2
        assert xy.min() > 8
        m.uv[verts] = (xy + offset) / 4096.0
        coords = np.ones((len(m.xyz), 3), dtype="f")
        coords[verts, :2] = xy - 0.5
        ids, st, _ = draw(coords, tri, w, h, np.ones(len(tri), bool))
        valid = ids >= 0
        p = interp(m.xyz, tri, ids, st)[valid] * 1000
        n = interp(m.n, tri, ids, st)[valid]
        surface = pendant(p, n, s)
        _, lab = cv.distanceTransformWithLabels(
            np.uint8(~valid), cv.DIST_L2, 5, labelType=cv.DIST_LABEL_PIXEL
        )
        x, y = offset
        a.rgb[y : y + h, x : x + w] = surface[lab - 1]
    # A dedicated, high-density stone for the solid stud and a normal-based
    # metal swatch for the thin gold rings, all within the same 4K texture.
    yi, xi = np.mgrid[:240, :246]
    x = (xi - 122.5) / 76
    y = (119.5 - yi) / 98
    gem, r = facet(x / 0.73, y / 0.74)
    border = mix(
        [128.0, 58.0, 40.0],
        [255, 224, 146],
        sat(0.50 + 0.4 * np.cos(6 * np.arctan2(y, x)) + 0.18 * y),
    )
    border = mix(border, [255, 249, 192], 0.9 * smooth((0.10 - abs(r - 1.19)) / 0.045))
    border = mix(border, [83, 37, 52], smooth((r - 1.26) / 0.05))
    border = mix(border, [76, 32, 50], smooth((1.09 - r) / 0.05))
    a.rgb[3710:3950, 3394:3640] = rgb(mix(border, gem, smooth((1 - r) / 0.035)))
    yi, xi = np.mgrid[:124, :246]
    x = (xi - 122.5) / 109
    y = (61.5 - yi) / 56
    t = y - 0.23 * x
    metal = mix([107.0, 49.0, 46.0], [249, 185, 99], smooth((t + 0.76) * 1.6))
    metal = mix(metal, [255, 251, 212], smooth((0.33 - abs(t - 0.45)) / 0.22))
    metal = mix(metal, [104, 45, 56], 0.85 * smooth((t - 0.7) / 0.32))
    metal = mix(metal, [255, 214, 129], smooth((0.14 - abs(t + 0.78)) / 0.1))
    metal = mix(metal, [80, 37, 47], smooth((abs(x) - 0.71) / 0.28))
    a.rgb[3960:4084, 3394:3640] = rgb(metal)


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True).clip(1e-9)


def findings():
    v, n, uv, faces = [], [], [], []
    for s in (-1, 1):
        front = np.array([s * S, 0, U])
        lateral = np.array([s * U, 0, -S])
        up = np.array([0.0, 1.0, 0.0])

        def vertex(pos, normal, st=None):
            if st is None:
                st = [3517 + 109 * (normal @ lateral), 4022 - 56 * (normal @ up)]
            v.append(pos / 1000.0)
            n.append(normal)
            uv.append(np.array(st) / 4096)
            return len(v) - 1

        def triangle(i, j, k):
            if np.dot(np.cross(v[j] - v[i], v[k] - v[i]), n[i] + n[j] + n[k]) < 0:
                j, k = k, j
            faces.append((i, j, k))

        def join(a, b):
            for j in range(len(b)):
                triangle(a[j - 1], a[j], b[j])
                triangle(a[j - 1], b[j], b[j - 1])

        # Separate measurements at the two ear surfaces in the supplied GLB.
        center = np.array(
            [s * (87.45 if s > 0 else 88.65), 655.0, 121.95 if s > 0 else 122.8]
        )
        angles = np.arange(24) * np.pi / 12
        prev = None
        for radius, depth, tilt in [
            (0.70, -4.0, -1.3),
            (0.97, -1.6, -0.26),
            (1, 0.2, 0.3),
            (0.84, 1.55, 0.88),
            (0.68, 1.95, 1.6),
            (0.41, 2.65, 3.5),
        ]:
            row = []
            for b in angles:
                x, y = [
                    np.sign(t) * abs(t) ** 1.46 * radius for t in (np.cos(b), np.sin(b))
                ]
                d = unit(lateral * np.cos(b) + up * np.sin(b) + front * tilt)
                row.append(
                    vertex(
                        center + lateral * x * 4.9 + up * y * 7.25 + front * depth,
                        d,
                        [3517 + 76 * x, 3830 - 98 * y],
                    )
                )
            if prev is not None:
                join(prev, row)
            else:
                back = row
            prev = row
        for ring, depth, sg in [(back, -4.0, -1), (prev, 2.95, 1)]:
            idx = vertex(center + depth * front, front * sg, [3517, 3830])
            for j in range(len(ring)):
                triangle(idx, ring[j - 1], ring[j])
        # A closed oval runs from inside the stud through the pointed cap of
        # each original drop. Its depth changes continuously across the gap.
        top = center - 5.2 * up + 0.05 * front
        foot = np.array([s * 81.5, 640.25 if s > 0 else 639.3, 116.95])
        axis = unit(top - foot)
        mid = (top + foot) * 0.5
        major = np.linalg.norm(top - foot) * 0.5
        width = 2.68
        hor = unit(np.cross(axis, front))
        plane = unit(np.cross(hor, axis))
        rows = []
        for theta in np.arange(32) * np.pi / 16:
            ct, st = np.cos(theta), np.sin(theta)
            p = mid + ct * axis * major + st * hor * width
            radial = unit(ct * axis * width + st * hor * major)
            row = []
            for phi in np.arange(10) * np.pi / 5:
                direction = radial * np.cos(phi) + plane * np.sin(phi)
                row.append(vertex(p + 0.90 * direction, direction))
            rows.append(row)
        for j in range(len(rows)):
            join(rows[j - 1], rows[j])
    return (
        np.array(v, "<f4"),
        np.array(n, "<f4"),
        np.array(uv, "<f4"),
        np.array(faces, "<u2"),
    )


def append(doc, add, mat):
    positions, normals, coords, faces = findings()

    def accessor(data, kind, component, **options):
        index = len(doc["accessors"])
        buf = add(data.tobytes(), target=34963 if kind == "SCALAR" else 34962)
        doc["accessors"].append(
            dict(
                bufferView=buf,
                componentType=component,
                count=len(data),
                type=kind,
                **options,
            )
        )
        return index

    attrs = dict(
        POSITION=accessor(
            positions,
            "VEC3",
            5126,
            min=positions.min(0).tolist(),
            max=positions.max(0).tolist(),
        ),
        NORMAL=accessor(normals, "VEC3", 5126),
        TEXCOORD_0=accessor(coords, "VEC2", 5126),
    )
    jewelry = {k: v for k, v in mat.items() if k not in ("normalTexture", "name")}
    jewelry["name"] = "Athanasia • Sapphire studs and gold links"
    doc["meshes"][0]["primitives"].append(
        dict(
            attributes=attrs,
            indices=accessor(faces.ravel(), "SCALAR", 5123),
            material=len(doc["materials"]),
        )
    )
    doc["materials"].append(jewelry)


def repair(a):
    from finish import harmonic

    # Remove the old projected blue dots on the lobes before fitting the studs.
    ids = a.used & np.isin(a.m.chart[a.ids], LOBES)
    normal = a.norm[ids]
    col = mix(
        [255.0, 222.0, 208.0],
        [219, 133, 121],
        0.75 * smooth(-normal[:, 1] * 0.96 + 0.163),
    )
    a.rgb[ids] = rgb(col)
    # Clean the outline of the front projection left behind on the inner hair.
    x, y, z = a.xyz.transpose(2, 0, 1)
    mark = (abs(abs(x) - 0.081) / 0.016 + abs(y - 0.623) / 0.033) < 1.05
    mark |= ((x + 0.074) / 0.006) ** 2 + ((y - 0.652) / 0.008) ** 2 < 1
    mask = (
        a.used
        & mark
        & (z < 0.07)
        & (z > -0.104)
        & np.isin(
            a.m.chart[a.ids],
            [21, 1276, 668, 523, 625, 1280, 920, 1523, 569, 1642, 1660],
        )
    )
    old = a.q
    a.q = np.where(mask, 0, 1).astype("f")
    harmonic(a)
    a.q = old
    print(
        "Retouched", int(mask.sum()), "hair texels and", int(ids.sum()), "lobe texels"
    )
