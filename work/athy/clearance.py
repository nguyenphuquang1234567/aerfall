"""Check the posed stockings and shoes against both skirt LODs from qa/athy/posture.mjs."""

import json
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from glb import GLB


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


def intersects(a, b):
    # Cull by enclosing spheres, then check both sets of edges exactly.
    ca, ra = bounds(a)
    cb, rb = bounds(b)
    candidates = cKDTree(ca).query_ball_point(cb, rb + ra.max())
    i = np.concatenate(candidates).astype(int)
    if not len(i):
        return False
    j = np.repeat(np.arange(len(b)), [len(r) for r in candidates])
    near = np.linalg.norm(ca[i] - cb[j], axis=1) <= ra[i] + rb[j]
    first, second = a[i[near]], b[j[near]]
    return crosses(first, second) or crosses(second, first)


g = GLB("public/assets/athanasia.glb")
p, ids, weights = g.a("POSITION"), g.a("JOINTS_0"), g.a("WEIGHTS_0")
x, y, z = p.T
stocking = ((ids >= 16) & (ids <= 23) & (weights > 0)).any(1)
levels = []
for index in [g.a("idx"), g.acc(g.doc["meshes"][0]["extras"]["farIndex"])]:
    tri = index.reshape(-1, 3)
    # Exclude the welded attachment high inside the bodice.
    leg = stocking[tri].all(1) & (y[tri].max(1) < -0.075)
    skirt = ~stocking[tri].any(1) & (y[tri].min(1) < 0.13)
    levels.append((tri[leg], tri[skirt]))
    assert leg.sum() > 4000 and skirt.sum() > 50000

# Reproduce the train and the two front panels from src/athy/actor.js.
hem = smooth(0.06, 0.82, -y) * np.maximum(smooth(0.14, 0.36, abs(x)), 1 - smooth(-0.14, 0.008, z))
lace = (smooth(0.174, 0.21, z) * smooth(0.01, 0.27, -y)
        * (1 - smooth(0.48, 0.7, -y)) * (1 - smooth(0.17, 0.38, abs(x))))
assert not lace[stocking].any()
side = smooth(-0.125, 0.125, x)
poses = json.loads(Path("work/record/athy/drape.json").read_text())
assert poses
for name, t, (wind, clock), (left, right), skin in poses:
    matrices = np.asarray(skin, dtype="f").reshape(-1, 4, 4)
    q = np.zeros_like(p)
    for j in range(4):
        m = matrices[ids[:, j]]
        q += weights[:, j, None] * (np.einsum("ni,nij->nj", p, m[:, :3, :3]) + m[:, 3, :3])
    reach = lace * (right + (left - right) * side)
    wave = np.sin(17 * x + 8 * y + clock * 9)
    q[:, 0] += hem * wind * 0.047 * np.sin(7 * y + clock * 6) + 2.8 * x * reach
    q[:, 1] += hem * wind * (0.24 + 0.059 * wave) + 0.21 * reach
    q[:, 2] += -hem * wind * (0.23 + 0.067 * wave) + 0.68 * reach
    assert np.isfinite(q).all()
    for legs, cloth in levels:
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
