"""Round the open contour of Veyra's bangs in the 2K exports."""

from collections import defaultdict
from functools import lru_cache

import numpy as np
from scipy.spatial import cKDTree

from geometry import D, read

# Control cage in the original 2048px front camera, relative to the centerline.
# Indices refer to the 686 distinct positions of the front hair in veyra-base.
# X,Y describe the sweep. Z is depth, in the same units as the projection.
GUIDES = {
    # Left temple. Blend the jagged seam between the two locks into a shallow fold.
    176: (-88.8, 378.5, 86.7),
    171: (-90, 372.2, 85.4),
    189: (-85.7, 372.5, 89.8),
    191: (-82.9, 375.1, 92.5),
    203: (-79.3, 375.6, 96.5),
    217: (-76, 372, 101),
    226: (-71, 362.4, 107),
    238: (-63.7, 350.2, 115),
    250: (-55.2, 337.6, 126),
    # Left parting and fine strand.
    256: (-48.7, 328.4, 134),
    266: (-43, 324, 139),
    265: (-42.3, 330.5, 141),
    264: (-42.1, 336.8, 142.3),
    263: (-41.5, 343, 143.5),
    268: (-40.7, 350, 144),
    270: (-39.7, 357, 144.2),
    272: (-38.4, 363, 143.4),
    274: (-36.8, 369, 142),
    279: (-35.1, 374.5, 140.7),
    287: (-33.6, 380, 139.2),
    295: (-31.8, 384.2, 137.5),
    300: (-27.9, 384.1, 139.2),
    296: (-29.3, 379.4, 141.6),
    292: (-31, 374, 143.4),
    290: (-32.4, 368.7, 144.7),
    288: (-33.5, 363, 146.1),
    285: (-34.4, 357.5, 146.8),
    280: (-35.1, 350.7, 147),
    276: (-35.3, 344, 146.7),
    284: (-33.8, 340.7, 146.6),
    293: (-30.6, 344.4, 147.8),
    # Broad central lock. Give the lower hem a continuous arc.
    301: (-28.2, 352.5, 147.8),
    303: (-25, 361.4, 147),
    309: (-21.1, 370.3, 146),
    317: (-16.7, 378.4, 144.6),
    321: (-11.1, 385, 143.2),
    337: (-3, 388.6, 143.3),
    348: (4.1, 390, 143.4),
    358: (10.2, 390.3, 142.7),
    369: (18.6, 389.2, 140.4),
    389: (25.5, 385.6, 137.4),
    386: (24.9, 378.2, 140.2),
    379: (23.8, 371, 143.4),
    # Right parting, thin strand and temple.
    383: (24.9, 364.8, 144.1),
    392: (28.7, 368.8, 142.7),
    399: (32.1, 375.7, 140.2),
    408: (35.4, 381, 137.7),
    417: (37.8, 383.5, 134.7),
    418: (40.7, 383.4, 133.1),
    421: (41.4, 381.6, 133),
    419: (40.5, 377.8, 135),
    414: (38.4, 371, 137.2),
    412: (36.8, 365, 139.4),
    410: (35.1, 357.2, 141.7),
    401: (33.9, 345.3, 143.5),
    402: (34, 333.7, 143.2),
    403: (34.5, 324, 142.2),
    404: (35.2, 315.4, 139.2),
    420: (41, 324.5, 135.5),
    429: (49.9, 339, 130),
    433: (57.6, 353.2, 122.3),
    444: (64.9, 366, 114),
    453: (69.6, 373.2, 107.9),
    462: (74.4, 376.9, 102.3),
    482: (79.4, 377, 96.3),
    491: (82.8, 375, 93.4),
    498: (86, 372.5, 89),
    515: (90, 372.2, 85.4),
    508: (88.8, 378.5, 86.7),
    # Turn the two narrow cheek tips back toward the face.
    241: (-63.9, 418.7, 102.5),
    247: (-61.5, 421.3, 104.7),
    242: (-63.4, 422.9, 102.2),
    243: (-63.1, 421.1, 103.1),
    443: (63.9, 418.7, 102.5),
    436: (61.5, 421.3, 104.7),
    440: (63.4, 422.9, 102.2),
    441: (63.1, 421.1, 103.1),
}


def refine(points, triangles, uv):
    """Do a local Loop subdivision pass, splitting shared edges on both sides."""
    neighbors = defaultdict(set)
    opposite = defaultdict(list)
    for a, b, c in triangles:
        for i, j, k in ((a, b, c), (b, c, a), (c, a, b)):
            neighbors[i].add(j)
            neighbors[j].add(i)
            opposite[tuple(sorted((i, j)))].append(k)
    boundary = defaultdict(list)
    for (a, b), across in opposite.items():
        if len(across) == 1:
            boundary[a].append(b)
            boundary[b].append(a)

    def in_fringe(i):
        x, y, z = points[i]
        return abs(x) < 109 and 303 < y < 428 and z > 60

    active = {i for i in boundary if in_fringe(i)}
    edges = triangles[:, [[0, 1], [1, 2], [2, 0]]]
    marked = set()
    for tri, sides in zip(triangles, edges):
        if any(i in active for i in tri):
            marked.update(tuple(sorted(e)) for e in sides)
    result = list(points)
    for i in active:
        left, right = boundary[i]
        result[i] = 0.75 * points[i] + 0.125 * (points[left] + points[right])
    for i, ring in neighbors.items():
        if i not in boundary and any(v in active for v in ring):
            weight = 3 / 8 if len(ring) > 3 else 9 / 16
            result[i] = (1 - weight) * points[i] + weight * points[list(ring)].mean(0)

    splits = {}
    for edge in sorted(marked):
        a, b = edge
        v = (points[a] + points[b]) * 0.5
        across = opposite[edge]
        if len(across) == 2:
            v = 0.75 * v + 0.125 * points[across].sum(0)
        splits[edge] = len(result)
        result.append(v)

    faces, coords = [], []
    for tri, sides, tex in zip(triangles, edges, uv):
        mid = [splits.get(tuple(sorted(e))) for e in sides]
        count = sum(v is not None for v in mid)
        if not count:
            faces.append(tri)
            coords.append(tex)
            continue
        # Rotate the triangle so the split edges start at corner zero.
        start = next(
            i
            for i in range(3)
            if mid[i] is not None and (count == 3 or mid[i - 1] is None)
        )
        corners = list(tri) + mid
        texcoords = np.vstack([tex, (tex + np.roll(tex, -1, axis=0)) * 0.5])
        if count == 1:
            pieces = [(0, 3, 2), (3, 1, 2)]
        elif count == 2:
            pieces = [(0, 3, 2), (3, 1, 4), (3, 4, 2)]
        else:
            pieces = [(0, 3, 5), (1, 4, 3), (2, 5, 4), (3, 4, 5)]
        for piece in pieces:
            ids = [(v + start) % 3 + (3 if v >= 3 else 0) for v in piece]
            faces.append([corners[v] for v in ids])
            coords.append(texcoords[ids])
    return np.array(result), np.array(faces), np.array(coords)


@lru_cache(maxsize=1)
def hairstyle():
    src = np.load(D / "bake/geom.npz")
    p, t, uv = src["p"], src["t"], src["uv"]
    hair = t[src["lab"][t[:, 0]] == 7]
    points, indices = np.unique(p[hair].reshape(-1, 3), axis=0, return_inverse=True)
    assert len(points) == 686 and len(hair) == 1109
    scale = np.array([1, -1, 1]) * (2048 / 1.075)
    center = np.array([0, 1024, 0])
    cage = points * scale + center
    for i, xyz in GUIDES.items():
        cage[i] = xyz
    triangles = indices.reshape(-1, 3)
    corners = uv[hair].astype(float)
    for _ in range(2):
        cage, triangles, corners = refine(cage, triangles, corners)

    positions = (cage - center) / scale
    a, b, c = positions[triangles].transpose(1, 0, 2)
    cross = np.cross(b - a, c - a)
    normals = np.zeros_like(positions)
    for col in triangles.T:
        np.add.at(normals, col, cross)
    normals /= np.linalg.norm(normals, axis=1, keepdims=True)
    # Split UV seams only after calculating the smooth normals.
    vertices, remap = np.unique(
        np.column_stack((triangles.ravel(), corners.reshape(-1, 2))),
        axis=0,
        return_inverse=True,
    )
    ids = vertices[:, 0].astype(int)
    return (
        points,
        p.min(0),
        np.ptp(p, 0),
        positions[ids],
        normals[ids],
        vertices[:, 1:],
        remap.reshape(-1, 3),
    )


def fit_fringe(j, data):
    """Replace the front hair and retain the original GLB's attribute layout."""
    old, origin, span, hair, smooth, coords, faces = hairstyle()
    p, n, uv, tri = read(j, data)
    size = np.ptp(p, axis=0)
    offset = p.min(0)
    distance, _ = cKDTree(old).query((p - offset) / size * span + origin)
    on_hair = distance < 1.0e-6
    assert np.ptp(on_hair[tri].astype(int), axis=1).max() == 0
    keep = ~on_hair[tri[:, 0]]
    assert (~keep).sum() == 1109
    body_count = int((~on_hair).sum())
    remap = np.cumsum(~on_hair) - 1
    indices = np.vstack((remap[tri[keep]], faces + body_count))
    assert indices.max() <= np.iinfo(tri.dtype).max

    prim = j["meshes"][0]["primitives"][0]
    attrs = prim["attributes"]
    views = j["bufferViews"]
    accessors = j["accessors"]
    index = accessors[prim["indices"]]
    index["count"] = indices.size
    replace = {index["bufferView"]: indices.astype(tri.dtype).tobytes()}
    rows = np.r_[np.where(~on_hair)[0], np.full(len(hair), np.argmax(on_hair))]
    values = {
        "POSITION": (hair - origin) / span * size + offset,
        "NORMAL": smooth,
        "TEXCOORD_0": coords,
    }
    for key, num in attrs.items():
        acc = accessors[num]
        view_id = acc["bufferView"]
        view = views[view_id]
        stride = view.get("byteStride", view["byteLength"] // len(p))
        assert stride * len(p) == view["byteLength"]
        if view_id not in replace:
            raw = np.ndarray((len(p), stride), "u1", data, view["byteOffset"])
            replace[view_id] = bytearray(raw[rows].tobytes())
        start = acc.get("byteOffset", 0)
        acc["count"] = len(rows)
        if key in ("JOINTS_0", "WEIGHTS_0"):
            # The whole fringe is rigidly bound to the same head joint.
            width = 4 if key == "JOINTS_0" else 16
            skin = np.ndarray(
                (len(p), width),
                "u1",
                data,
                view["byteOffset"] + start,
                strides=(stride, 1),
            )
            assert (skin[on_hair] == skin[on_hair][0]).all()
            continue
        val = values[key]
        arr = np.ndarray(
            (len(rows), val.shape[1]),
            "<f4",
            replace[view_id],
            start,
            strides=(stride, 4),
        )
        arr[body_count:] = val
        if "min" in acc:
            acc["min"], acc["max"] = arr.min(0).tolist(), arr.max(0).tolist()

    # Copy non-mesh views (including all clips and bind matrices) verbatim.
    result = bytearray()
    for i in sorted(range(len(views)), key=lambda k: views[k].get("byteOffset", 0)):
        v = views[i]
        begin = v.get("byteOffset", 0)
        block = replace[i] if i in replace else data[begin : begin + v["byteLength"]]
        result.extend(bytes(-len(result) % 4))
        v.update(byteOffset=len(result), byteLength=len(block))
        result.extend(block)
    return bytes(result), keep
