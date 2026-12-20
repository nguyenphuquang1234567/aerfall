"""Fit the fringe to the frontal Nano render and keep its original rig."""

from collections import defaultdict
from functools import lru_cache

import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.sparse.csgraph import laplacian
from scipy.optimize import minimize

from geometry import D, read
from cuffs import lining_mesh

# Measured along the outer ink of reference/Nano-Front-2K.jpg, shown at 3x in
# the 280x225 crop starting at (884,275). Keep the existing depth profile.
# Ease the corners of the central lock and leave the fine tips a little
# wider than a single sample of the 2K atlas before subdivision.
TRACE = {
    176: (167, 326),
    171: (165, 310),
    189: (167, 316),
    191: (170, 324),
    203: (183, 302),
    217: (201, 271),
    226: (223, 236),
    238: (245, 202),
    250: (266, 168),
    256: (283, 140),
    266: (293, 124),
    265: (291, 146),
    264: (290, 175),
    263: (292, 202),
    268: (296, 227),
    270: (301, 247),
    272: (306, 264),
    274: (311, 279),
    279: (317, 294),
    287: (322, 305),
    295: (324, 313),
    300: (331, 315),
    296: (329, 301),
    292: (324, 288),
    290: (322, 270),
    288: (320, 254),
    285: (319, 236),
    280: (318, 213),
    276: (318, 189),
    284: (317, 161),
    293: (325, 197),
    301: (334, 228),
    303: (345, 257),
    309: (357, 284),
    317: (373, 312),
    321: (392, 334),
    337: (413, 339),
    348: (433, 340),
    358: (451, 340),
    369: (471, 340),
    389: (467, 322),
    386: (461, 295),
    379: (457, 271),
    383: (455, 255),
    392: (466, 294),
    399: (478, 317),
    408: (489, 332),
    417: (496, 337),
    418: (501, 337),
    421: (498, 329),
    419: (495, 323),
    414: (492, 302),
    412: (491, 282),
    410: (491, 262),
    401: (491, 248),
    402: (535, 322),
    403: (518, 247),
    404: (520, 154),
    420: (541, 156),
    429: (562, 191),
    433: (582, 226),
    444: (602, 255),
    453: (622, 279),
    462: (642, 302),
    482: (659, 314),
    491: (662, 317),
    498: (670, 326),
    515: (675, 309),
    508: (673, 326),
    187: (175, 349),
    195: (183, 370),
    202: (191, 388),
    211: (199, 401),
    216: (207, 413),
    223: (217, 425),
    228: (228, 434),
    235: (239, 440),
    241: (245, 441),
    247: (249, 444),
    242: (243, 446),
    234: (223, 444),
    225: (210, 442),
    219: (197, 438),
    200: (181, 431),
    188: (166, 421),
    181: (154, 410),
    165: (143, 398),
    155: (131, 382),
    145: (119, 363),
    130: (111, 345),
    116: (105, 324),
    105: (101, 299),
    499: (665, 349),
    490: (657, 370),
    486: (649, 388),
    473: (641, 401),
    470: (633, 413),
    461: (623, 425),
    457: (612, 434),
    449: (601, 440),
    443: (595, 441),
    436: (591, 444),
    440: (597, 446),
    448: (617, 444),
    459: (630, 442),
    467: (643, 438),
    484: (659, 431),
    497: (674, 421),
    503: (686, 410),
    519: (697, 398),
    531: (709, 382),
    539: (721, 363),
    553: (729, 345),
    564: (735, 324),
    576: (739, 299),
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
        # The short lock at the right parting is only two edges long.
        weight = 0.105 if i == 402 else 0.125
        result[i] = points[i] + weight * (points[left] + points[right] - 2 * points[i])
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


def soften_tips(p, triangles):
    """Round the drawn silhouette in camera space on the existing head skin."""
    from scipy.interpolate import CubicSpline

    # Follow the outer boundary through the two levels of Loop splits.
    # 176 is the left temple. 171 is four refined edges towards the centre.
    edges = triangles[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
    sides, counts = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    boundary = defaultdict(list)
    for i, j in sides[counts == 1]:
        boundary[i].append(j)
        boundary[j].append(i)
    def follow(start, neighbour, count):
        path = [start, neighbour]
        while len(path) < count:
            path.append(next(i for i in boundary[path[-1]] if i != path[-2]))
        return path

    walks = (follow(176, j, 277) for j in boundary[176])
    ring = next(path for path in walks if path[4] == 171)
    assert ring[4] == 171 and ring[220] == 402
    target = p.copy()

    def trace(keys):
        k = np.array(keys, float)
        ids = np.arange(int(k[0, 0]), int(k[-1, 0]) + 1)
        target[np.array(ring)[ids], :2] = CubicSpline(k[:, 0], k[:, 1:], bc_type="natural")(ids)

    # Targets in the original 2048 px camera. Stagger the locks so the tips
    # sweep across the forehead instead of ending in a straight row.
    trace([
        (48, -43.2, 333.2), (56, -42, 349.8), (64, -39.3, 361.8),
        (72, -35.8, 369.8), (78, -33.1, 373.3), (82, -31.1, 374.2),
        (85, -29.95, 373.3), (90, -30.4, 370.2), (100, -32.7, 357.6),
        (108, -33.8, 345.3), (114, -34, 334.7), (116, -33.4, 333.3),
        (120, -30.7, 341), (128, -24.3, 359.6), (136, -14.8, 375.1),
        (140, -8.7, 380.4), (144, -2.4, 383.9), (150, 5.9, 386.35),
        (155, 10.65, 386.6), (158, 12.95, 384.95), (161, 13.3, 381.6),
        (166, 11.9, 372.9), (170, 11.55, 368.5), (172, 12.15, 367.8),
        (177, 16.1, 374.8), (182, 20.7, 379.6), (187, 24.4, 381.55),
        (191, 26.2, 381.8), (194, 27.25, 380.85), (197, 27, 378.9),
        (204, 24.7, 372.3), (211, 24.1, 364.6), (214, 24.65, 362.2),
        (216, 26.9, 363.05), (217, 30.0, 367.15), (218, 31.4, 368.4), (219, 32.65, 369.0),
        (220, 33.85, 368.95), (221, 34.95, 368.1), (222, 35.25, 366.7), (223, 35.05, 364.1),
        (224, 34, 355.7), (228, 34.3, 331.3)
    ])
    # At the temples the rim doubles back on itself at a different depth.
    # Ease the kink before it joins the longer front curl.
    trace([(0,-84.02,384.03), (4,-84.9,378.7), (7,-84.2,378.05),
           (10,-82.75,378.65), (13,-80.7,378.0), (16,-78.55,375), (20,-72.79,365.12)])
    trace([(248,67.3,367.9), (253,74,374.6), (257,78.5,377.85),
           (261,81.1,378.4), (265,83.6,378.4), (268,84.9,379.3),
           (271,84.55,382.2), (276,81.7,391.2)])

    # A longer, softer turn on both cheek curls.
    for i in [247, 436]:
        trail, other = (follow(i, j, 26) for j in boundary[i])
        if p[trail[12], 1] < p[other[12], 1]:
            trail, other = other, trail
        seq = other[:0:-1] + trail
        anchors = np.array([[-25,*np.abs(p[seq[0],:2])],[-18,69.2,414.8],[-10,63.8,418.8],
                            [-4,60.9,420.35],[0,60.05,421.55],[3,61.2,422.85],
                            [9,66.7,423.35],[17,75.6,420.6],[25,*np.abs(p[seq[-1],:2])]])
        curve = CubicSpline(anchors[:,0], anchors[:,1:], bc_type="natural")
        target[seq,:2] = curve(np.arange(-25,26)) * np.array([np.sign(p[i,0]), 1])

    # Let inner vertices follow the contour. Constrain the signed area of
    # every revised triangle against its original local tangent plane.
    a, b = sides.T
    w = 1 / np.maximum(np.linalg.norm(p[a] - p[b], axis=1), .3)
    graph = coo_matrix((w, (a, b)), shape=(len(p), len(p)))
    L = laplacian(graph + graph.T).tocsr()
    x, y, z = p.T
    # Pin the join to the side locks, including its split UV vertices.
    live = np.flatnonzero((y > 319) & (z > 80) & (np.abs(x) < 91))
    free = np.setdiff1d(live, list(boundary))
    shift = target - p
    shift[np.setdiff1d(np.arange(len(p)), live)] = 0
    shift[free] = spsolve(L[free][:, free], (-L @ shift)[free])
    touched = triangles[np.isin(triangles,live).any(axis=1)]
    u, v, w = p[touched].transpose(1,0,2)
    ref = np.cross(v-u, w-u)
    axis = ref / (ref*ref).sum(1)[:,None]
    stiff = np.where(np.isin(live, list(boundary)), 32., 1.)[:,None]
    def score(dx):
        q = p + shift
        dv = dx.reshape(-1,3)
        q[live] += dv
        a,b,c = q[touched].transpose(1,0,2)
        r = (np.cross(b-a,c-a)*axis).sum(1)
        err = np.minimum(0, r-.27)
        forces = axis * (500*err[:,None])
        grad = np.zeros_like(p)
        for idx, side in zip(touched.T,(b-c,c-a,a-b)):
            np.add.at(grad,idx,np.cross(side,forces))
        return .5*(dv**2*stiff).sum()+250*err.dot(err), (grad[live]+dv*stiff).ravel()
    out = minimize(score, np.zeros(len(live)*3), method="L-BFGS-B", jac=True,
                   options={"maxiter":350,"ftol":1e-10})
    result = p + shift
    result[live] += out.x.reshape(-1,3)
    u,v,w = result[touched].transpose(1,0,2)
    ratio = (np.cross(v-u,w-u)*axis).sum(1)
    assert ratio.min() > .12, ratio.min()
    return result


@lru_cache(maxsize=1)
def hairstyle():
    src = np.load(D / "bake/geom.npz")
    p, t, uv = src["p"], src["t"], src["uv"]
    source = np.flatnonzero(src["lab"][t[:, 0]] == 7)
    hair = t[source]
    points, indices = np.unique(p[hair].reshape(-1, 3), axis=0, return_inverse=True)
    assert len(points) == 686 and len(hair) == 1109
    scale = np.array([1, -1, 1]) * (2048 / 1.075)
    center = np.array([0, 1024, 0])
    cage = points * scale + center
    triangles = indices.reshape(-1, 3)

    edges = triangles[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
    graph = coo_matrix((np.ones(len(edges)), edges.T), shape=(len(cage), len(cage)))
    L = laplacian(graph + graph.T).tocsr()
    delta = np.zeros_like(cage)
    for i, (x, y) in TRACE.items():
        delta[i, :2] = [x / 3 - 140, y / 3 + 275] - cage[i, :2]
    # Give the swept left temple clearance over the brow. Smooth out
    # depth along the finer tips so they retain width in oblique views.
    depth = {
        171: 88.0, 189: 91.2, 191: 94.3, 203: 99.5, 217: 106.4,
        226: 113.4, 238: 120.8, 250: 128.9, 256: 134.5,
        295: 138.0, 300: 138.7, 321: 141.5, 369: 141.0, 389: 142.0,
        386: 143.0, 379: 144.0, 408: 136.0, 417: 134.0, 418: 133.8,
        421: 134.9, 419: 135.8, 402: 139.0, 403: 141.2,
    }
    for i, z in depth.items():
        delta[i, 2] = z - cage[i, 2]
    free = np.where(
        (~np.isin(np.arange(len(cage)), list(TRACE)))
        & (cage[:, 2] > 60)
        & (cage[:, 1] > 282)
        & (abs(cage[:, 0]) < 108)
    )[0]
    delta[free] = spsolve(L[free][:, free], (-L @ delta)[free])
    # The inner points must follow the traced edges without folding the cheek
    # tips. Penalise loss of oriented area in each triangle's local plane.
    def tri_normals(v):
        a, b, c = v[triangles].transpose(1, 0, 2)
        return np.cross(b - a, c - a)

    ref = tri_normals(cage)
    norm2 = (ref * ref).sum(axis=1)
    axis = ref / norm2[:, None]
    anchored = cage + delta
    selected = np.flatnonzero(np.linalg.norm(delta, axis=1) > 0)
    stiffness = np.where(np.isin(selected, list(TRACE)), 10.0, 1.0)[:, None]

    def score(offset):
        trial = anchored.copy()
        dv = offset.reshape(-1, 3)
        trial[selected] += dv
        a, b, c = trial[triangles].transpose(1, 0, 2)
        ratio = (np.cross(b - a, c - a) * axis).sum(axis=1)
        loss = np.minimum(ratio - 0.34, 0)
        normal = axis * loss[:, None] * 1800.0
        grad = np.zeros_like(trial)
        for index, side in zip(triangles.T, (b - c, c - a, a - b)):
            np.add.at(grad, index, np.cross(side, normal))
        return 0.5 * (stiffness * dv * dv).sum() + 900 * (loss * loss).sum(), (
            grad[selected] + stiffness * dv
        ).ravel()

    res = minimize(
        score,
        np.zeros(len(selected) * 3),
        method="L-BFGS-B",
        jac=True,
        options={"maxiter": 400, "ftol": 1e-10},
    )
    cage = anchored.copy()
    cage[selected] += res.x.reshape(-1, 3)
    ratio = (tri_normals(cage) * axis).sum(axis=1)
    assert ratio.min() > 0.12, ratio.min()

    # Keep the source triangle ID for visibility queries on the side locks.
    corners = np.dstack((uv[hair].astype(float), np.repeat(source[:, None], 3, axis=1)))
    for _ in range(2):
        cage, triangles, corners = refine(cage, triangles, corners)
    assert len(triangles) == 4079
    cage = soften_tips(cage, triangles)
    # Reject collapsed triangles after fitting the hair to the image.
    radii = np.linalg.norm(
        np.cross(
            cage[triangles[:, 1]] - cage[triangles[:, 0]],
            cage[triangles[:, 2]] - cage[triangles[:, 0]],
        ),
        axis=1,
    )
    assert np.min(radii) > 1e-5

    source = corners[:, 0, 2]
    assert np.all(corners[:, :, 2] == source[:, None])
    corners = corners[:, :, :2]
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
        source,
    )


def fit_fringe(j, data):
    """Replace the front hair and retain the original GLB's attribute layout."""
    old, origin, span, hair, smooth, coords, faces, _ = hairstyle()
    p, n, uv, tri = read(j, data)
    size = np.ptp(p, axis=0)
    offset = p.min(0)
    rest = (p - offset) / size * span + origin
    distance, _ = cKDTree(old).query(rest)
    on_hair = distance < 1.0e-6
    assert np.ptp(on_hair[tri].astype(int), axis=1).max() == 0
    keep = ~on_hair[tri[:, 0]]
    assert (~keep).sum() == 1109
    body_count = int((~on_hair).sum())
    remap = np.cumsum(~on_hair) - 1
    lining, inner, inner_uv, caps = lining_mesh()
    indices = np.vstack((remap[tri[keep]], faces + body_count,
                         caps + body_count + len(hair)))
    assert indices.max() <= np.iinfo(tri.dtype).max

    prim = j["meshes"][0]["primitives"][0]
    attrs = prim["attributes"]
    views = j["bufferViews"]
    accessors = j["accessors"]
    index = accessors[prim["indices"]]
    index["count"] = indices.size
    replace = {index["bufferView"]: indices.astype(tri.dtype).tobytes()}
    # Copy the original forearm skin weights, independently on either side.
    # Do not use a nearby finger, which would pull the lining when flexed.
    px = rest * (2048/1.075)
    sleeve = np.where((np.abs(px[:,0])>490) & (np.abs(px[:,0])<574)
                      & ((px[:,2] < -5) | (px[:,2] > 62) | (px[:,1] < 399))
                      & (px[:,1] < 470) & (px[:,1] > 80))[0]
    nearest = sleeve[cKDTree(rest[sleeve]).query(lining)[1]]
    assert np.all(rest[nearest,0]*lining[:,0]>0)
    rows = np.r_[np.where(~on_hair)[0], np.full(len(hair), np.argmax(on_hair)), nearest]
    values = {
        "POSITION": (np.vstack([hair,lining]) - origin) / span * size + offset,
        "NORMAL": np.vstack([smooth,inner]),
        "TEXCOORD_0": np.vstack([coords,inner_uv]),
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


if __name__ == "__main__":
    # The baker needs the final smoothed vertices to align the color and rim.
    _, _, _, p, n, uv, tri, source = hairstyle()
    packed = np.column_stack((p, uv, n, np.zeros(len(p))))[tri]
    packed[:, :, -1] = source[:, None]
    packed.astype("<f4").tofile(D / "bake/fringe.bin")
    p, n, uv, tri = lining_mesh()
    np.column_stack((p, uv, n, np.full(len(p), 26)))[tri].astype("<f4").tofile(
        D / "bake/cuffs.bin"
    )
