"""Check hip and leg deformation and skirt clearance in qa/athy/posture.mjs poses."""

import json
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from glb import GLB
from leg_weights import leg_surface


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def dot(a, b):
    return np.einsum("ij,ij->i", a, b)


def crosses(edge_tri, face_tri):
    # Segment/triangle intersection in barycentric coordinates, for all
    # three edges. The two sets of faces have no shared vertices.
    a, b, c = face_tri.transpose(1, 0, 2)
    u, v = b - a, c - a
    for i in range(3):
        start = edge_tri[:, i]
        ray = edge_tri[:, (i + 1) % 3] - start
        h = np.cross(ray, v)
        det = dot(h, u)
        inv = np.divide(1, det, out=np.zeros_like(det), where=abs(det) > 1e-14)
        s = start - a
        q = np.cross(s, u)
        r, t, d = dot(s, h) * inv, dot(ray, q) * inv, dot(q, v) * inv
        if ((r >= 0) & (t >= 0) & (r + t <= 1) & (d > 0) & (d < 1)).any():
            return True
    return False


def bounds(tri):
    center = tri.mean(1)
    return center, np.linalg.norm(tri - center[:, None], axis=2).max(1)


def intersects(a, b, shared_surface=None):
    # Cull by enclosing spheres, then check both sets of edges exactly.
    ca, ra = bounds(a)
    cb, rb = (ca, ra) if shared_surface is not None else bounds(b)
    candidates = cKDTree(ca).query_ball_point(cb, rb + ra.max())
    i = np.concatenate(candidates).astype(int)
    if not len(i):
        return False
    j = np.repeat(np.arange(len(b)), [len(r) for r in candidates])
    if shared_surface is not None:
        keep = i < j
        i, j = i[keep], j[keep]
    near = np.linalg.norm(ca[i] - cb[j], axis=1) <= ra[i] + rb[j]
    i, j = i[near], j[near]
    if shared_surface is not None:
        # Faces meeting along a vertex or a split UV seam are neighbours.
        adjacent = (shared_surface[i, :, None] == shared_surface[j, None, :]).any((1, 2))
        i, j = i[~adjacent], j[~adjacent]
    first, second = a[i], b[j]
    return crosses(first, second) or crosses(second, first)


g = GLB("public/assets/athanasia.glb")
p, ids, weights = g.a("POSITION"), g.a("JOINTS_0"), g.a("WEIGHTS_0")
x, y, z = p.T
stocking = leg_surface(p, g.a("idx"))
# Select by surface, not by assigned bone. A thigh vertex accidentally
# painted entirely onto the pelvis must still be part of this test.
shaft = []
for side, femur in [(1, 16), (-1, 20)]:
    rows = np.flatnonzero(stocking & (side * x > 0) & (y >= -0.25) & (y <= 0.010))
    assert len(rows) > 200 and y[rows].max() > 0
    loose = (ids[rows, 0] != femur) | (weights[rows, 0] != 1)
    assert not loose.any(), f"{loose.sum()} thigh vertices do not follow femur {femur}"
    shaft.append((rows, femur))
levels = []
hips = []
for index in [g.a("idx"), g.acc(g.doc["meshes"][0]["extras"]["farIndex"])]:
    tri = index.reshape(-1, 3)
    leg = stocking[tri].all(1)
    skirt = ~stocking[tri].any(1) & (y[tri].min(1) < 0.13)
    levels.append((tri[leg], tri[skirt]))
    assert leg.sum() > 4000 and skirt.sum() > 50000
    # Include the entire transition and the faces joining it to the torso.
    patch = tri[stocking[tri].any(1) & (y[tri].min(1) > -0.26)]
    a, b, c = p[patch].transpose(1, 0, 2)
    normal = np.cross(b - a, c - a)
    assert np.all(np.linalg.norm(normal, axis=1) > 0)
    _, welded = np.unique(p[patch.ravel()], axis=0, return_inverse=True)
    hips.append((patch, normal, welded.reshape(patch.shape)))

# Match the radius correction in the vertex shader, using the relative
# rotation of the thigh and shin from the exported skin matrices.
bind = -g.acc(g.doc["skins"][0]["inverseBindMatrices"]).reshape(-1, 4, 4)[:, 3, :3]
knees = {}
for thigh in (16, 20):
    m = (ids[:, :2].min(1) == thigh) & (ids[:, :2].max(1) == thigh + 1)
    knees[thigh] = np.flatnonzero(m & (weights[:, 1] > 0) & (weights[:, 2] == 0))


def correct(matrices):
    src = p.copy()
    for thigh, rows in knees.items():
        knee = thigh + 1
        relative = matrices[thigh, :3, :3] @ matrices[knee, :3, :3].T
        v = Rotation.from_matrix(relative).as_quat()[:3]
        blend = 4 * weights[rows, 0] * weights[rows, 1]
        radius = np.sqrt(1 - blend * (v @ v))
        offset = p[rows] - bind[knee]
        src[rows] += np.cross(np.cross(v, offset), v) * (blend / (radius * (1 + radius)))[:, None]
    return src


# Follow fixed material rings through the pose. Cutting horizontally in
# world space would mistake a tilted cylinder for a wider one.
def rings(faces):
    start, end, coeff, group = [], [], [], []
    for side in (-1, 1):
        a = faces[(x[faces] * side > 0).all(1)]
        b = np.roll(a, -1, axis=1)
        for h in np.arange(-0.01, -0.701, -0.01):
            hits = (y[a] > h) != (y[b] > h)
            i, j = a[hits], b[hits]
            assert len(i) > 4 and len(i) % 2 == 0
            group.append(len(i) // 2)
            start.extend(i)
            end.extend(j)
            coeff.extend((h - y[i]) / (y[j] - y[i]))
    u, v = np.array(start), np.array(end)
    factors = np.array(coeff)[:, None]
    first = np.cumsum([0] + group[:-1])

    def area(q):
        a, b = (q[u] + (q[v] - q[u]) * factors).reshape(-1, 2, 3).transpose(1, 0, 2)
        center = np.add.reduceat(a + b, first, axis=0) / (2 * np.array(group)[:, None])
        c = np.repeat(center, group, axis=0)
        fan = np.linalg.norm(np.cross(a - c, b - c), axis=1) * 0.5
        return np.add.reduceat(fan, first)

    reference = area(p)
    return lambda q: np.max(np.abs(area(q) / reference - 1))


# Area alone misses compression along the leg. Track the same material
# on the thigh, knee and calf throughout the clip. Weld UV seams for
# finding open edges, then close each end with a fan in the posed mesh.
_, seam, weld = np.unique(p, axis=0, return_index=True, return_inverse=True)


def segments(faces):
    triangles = seam[weld[faces]]
    mid = y[triangles].mean(1)
    parts = []
    for sign in (1, -1):
        leg = (x[triangles] * sign > 0).all(1)
        for high, low in [(-0.01, -0.263), (-0.263, -0.455), (-0.455, -0.70)]:
            t = triangles[leg & (mid <= high) & (mid > low)]
            edges = np.stack((t, np.roll(t, -1, axis=1)), axis=-1).reshape(-1, 2)
            _, first, count = np.unique(np.sort(edges, axis=1), axis=0,
                                        return_index=True, return_counts=True)
            rim = edges[first[count == 1]]
            assert count.max() == 2 and np.array_equal(np.sort(rim[:, 0]), np.sort(rim[:, 1]))
            assert np.all(np.minimum(abs(y[rim] - low), abs(y[rim] - high)) < 0.05)
            top = y[rim].mean(1) > (high + low) / 2
            assert top.any() and not top.all()
            parts.append((t, rim[top], rim[~top]))

    def volume(q):
        values = []
        for faces, top, bottom in parts:
            a, b, c = q[faces].astype(float).transpose(1, 0, 2)
            v = dot(a, np.cross(b, c)).sum()
            for rim in (top, bottom):
                a, b = q[rim].astype(float).transpose(1, 0, 2)
                v -= np.cross(a, b).sum(0) @ a.mean(0)
            values.append(v / 6)
        return np.array(values)

    reference = volume(p)
    assert np.all(reference > 0)
    return lambda q: np.abs(volume(q) / reference - 1)


section_error = [rings(legs) for legs, _ in levels]
volume_error = [segments(legs) for legs, _ in levels]
worst = [0.0, 0.0]
volume_drift = np.zeros((2, 6))
drift = 0.0

# Reproduce the train and the two front panels from src/athy/actor.js.
hem = smooth(0.06, 0.82, -y) * np.maximum(smooth(0.14, 0.36, abs(x)), 1 - smooth(-0.14, 0.008, z))
lace = (smooth(0.174, 0.195, z) * smooth(-0.096, 0.226, -y)
        * (1 - smooth(0.48, 0.7, -y)) * (1 - smooth(0.17, 0.38, abs(x))))
assert not lace[stocking].any()
side = smooth(-0.125, 0.125, x)
poses = json.loads(Path("work/record/athy/drape.json").read_text())
assert poses and any(name == "foil" for name, *_ in poses)
for name, t, (wind, clock), (left, right), skin, *fall in poses:
    matrices = np.asarray(skin, dtype="f").reshape(-1, 4, 4)
    src = correct(matrices)
    q = np.zeros_like(p)
    for j in range(4):
        m = matrices[ids[:, j]]
        q += weights[:, j, None] * (np.einsum("ni,nij->nj", src, m[:, :3, :3]) + m[:, 3, :3])
    reach = lace * (right + (left - right) * side)
    wave = np.sin(17 * x + 8 * y + clock * 9)
    q[:, 0] += hem * wind * 0.047 * np.sin(7 * y + clock * 6) + 2.8 * x * reach
    q[:, 1] += hem * wind * (0.24 + 0.059 * wave) + 0.21 * reach
    q[:, 2] += -hem * wind * (0.23 + 0.067 * wave) + 0.68 * reach
    if fall and fall[0] > .36:
        # Mirror the falling train and floor contact in src/athy/defeat.js.
        age, transform = fall
        m = np.asarray(transform).reshape(4, 4)
        fold = smooth(.36, .89, age)
        skirt = np.isin(ids[:, 0], [0, 26]) & ~np.isin(ids, [16, 20]).any(1)
        belt = (smooth(.025, .088, y) * (1 - smooth(.12, .184, y))
                * (1 - smooth(.044, .137, z)) * (1 - smooth(.12, .191, abs(x))))
        fabric = np.maximum(.42 * belt, skirt * (1 - smooth(-.017, .117, y)))
        cover = p @ m[:3, :3] + m[3, :3]
        knee = smooth(.08, .26, -y) * (1 - smooth(.43, .59, -y))
        front = smooth(.15, .27, z) * (1 - smooth(.16, .4, abs(x)))
        cover += m[2, :3] * (front * (.076 + .089 * knee) * fold)[:, None]
        q += (cover - q) * fabric[:, None] * fold
        sink = np.maximum(0, -.939 - q[:, 1])
        q[:, 0] += x * .64 * sink
        q[:, 1] = np.maximum(-.95, q[:, 1] + sink * .99)
        q[:, 2] -= .18 * sink
    assert np.isfinite(q).all()
    for rows, femur in shaft:
        m = matrices[femur]
        rigid = p[rows] @ m[:3, :3] + m[3, :3]
        error = np.linalg.norm(q[rows] - rigid, axis=1).max()
        assert error < 1e-6, f"Thigh separated from femur during {name} at {t:.3f}s"
        drift = max(drift, error)
    for k_lod, (legs, cloth) in enumerate(levels):
        # A skin fold can turn a triangle inside out without touching cloth.
        # Compare the geometric normal to its expected skinned direction.
        patch, normal, welded = hips[k_lod]
        surface = q[patch]
        a, b, c = surface.transpose(1, 0, 2)
        rotation = np.einsum("fij,fijab->fab", weights[patch], matrices[ids[patch], :3, :3])
        expected = np.einsum("fi,fij->fj", normal, rotation)
        assert np.all(dot(expected, np.cross(b - a, c - a)) > 0), (
            f"Hip or thigh face flipped during {name} at {t:.3f}s, LOD {k_lod}"
        )
        assert not intersects(surface, surface, welded), (
            f"Hip or thigh self-intersection during {name} at {t:.3f}s, LOD {k_lod}"
        )
        if name == "foil":
            worst[k_lod] = max(worst[k_lod], section_error[k_lod](q))
            volume_drift[k_lod] = np.maximum(volume_drift[k_lod], volume_error[k_lod](q))
        # Discard panels lying entirely outside the posed legs' bounding box.
        a = q[legs]
        lo, hi = a.min(axis=(0, 1)), a.max(axis=(0, 1))
        mask = np.ones(len(cloth), dtype=bool)
        for k in (0, 2, 1):
            v = q[:, k][cloth]
            mask &= (v.max(1) >= lo[k]) & (v.min(1) <= hi[k])
        if mask.any() and intersects(a, q[cloth[mask]]):
            raise AssertionError(f"{name} at {t:.3f}s, {len(cloth)} cloth faces")
print(f"No leg/skirt intersections across {len(poses)} poses at both detail levels")
print(f"No inverted or intersecting hip or thigh faces. Maximum thigh drift {drift:.3g} model units")
print("Gambit maximum section area change, near and far", [f"{v:.3%}" for v in worst])
print("Gambit maximum thigh, knee and calf volume changes", [
    f"{v:.3%}" for v in volume_drift.reshape(-1, 3).max(0)
])
assert max(worst) < 0.005, "Stocking section collapsed at one or both detail levels"
assert volume_drift.max() < 0.005, "Leg segment volume changed by more than 0.5%"
