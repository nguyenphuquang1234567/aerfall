"""Geometric contact tests on the two finished GLBs, independent of the camera."""

from princess import Model
from export import load, ANIME, LIT
from earrings import LOBES
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import numpy as np


def intersects(a, b):
    # Test actual edge segments against triangles after an AABB broad phase.
    aa = np.vstack([a[:, [i, (i + 1) % 3]] for i in range(3)])
    lo, hi = aa.min(1), aa.max(1)
    hits = 0
    for triangle in b:
        ids = ((hi >= triangle.min(0)) & (lo <= triangle.max(0))).all(1)
        if not ids.any():
            continue
        p, stop = aa[ids].transpose(1, 0, 2)
        d = stop - p
        e1, e2 = triangle[1:] - triangle[0]
        h = np.cross(d, e2)
        det = h @ e1
        inv = np.divide(1.0, det, out=np.zeros_like(det), where=np.abs(det) > 1e-10)
        s = p - triangle[0]
        u = np.einsum("ij,ij->i", s, h) * inv
        q = np.cross(s, e1)
        v = np.einsum("ij,ij->i", d, q) * inv
        t = (q @ e2) * inv
        hits += int(np.sum((u > 0) & (v > 0) & (u + v < 1) & (t > 0) & (t < 1)))
    return hits


def verify(file):
    original = Model().parts()
    body = load(file)
    for key in ["xyz", "tri", "n"]:
        assert np.array_equal(getattr(original, key), getattr(body, key))
    prim = body.doc["meshes"][0]["primitives"][1]
    p = body.attr(prim["attributes"]["POSITION"]).astype("d") * 1000
    t = body.attr(prim["indices"]).reshape(-1, 3)
    # Each edge has exactly two oppositely wound incident triangles.
    edges = np.stack((t.ravel(), np.roll(t, -1, axis=1).ravel()), 1)
    assert len(np.unique(edges, axis=0)) == len(edges)
    assert np.array_equal(np.unique(edges, axis=0), np.unique(edges[:, ::-1], axis=0))
    graph = coo_matrix(
        (np.ones(t.size), (t.ravel(), np.roll(t, 1, axis=1).ravel())),
        shape=(len(p), len(p)),
    )
    count, comp = connected_components(graph, directed=False)
    assert count == 4
    result = []
    for s, part in ((-1, 2), (1, 3)):
        parts = [
            p[t[comp[t[:, 0]] == j]]
            for j in range(count)
            if p[comp == j, 0].mean() * s > 0
        ]
        ring, stud = sorted(parts, key=lambda a: a[:, :, 1].mean())
        lobe = body.xyz[body.tri[np.isin(original.chart, LOBES)]].astype("d") * 1000
        drop = body.xyz[body.tri[original.part == part]].astype("d") * 1000
        result.append(
            [
                intersects(one, two) + intersects(two, one)
                for one, two in [(lobe, stud), (stud, ring), (ring, drop)]
            ]
        )
    print(file.name, "intersections per side (ear/stud, stud/link, link/drop)", result)
    assert min(map(min, result)) > 0
    return result


if __name__ == "__main__":
    for file in (ANIME, LIT):
        verify(file)
