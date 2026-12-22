"""Harmonic completion on welded surface adjacency for occluded texels."""

import numpy as np
from numba import njit
import scipy.sparse as sp


@njit(cache=True)
def gather(n, tri, uv, t, q, rgb):
    masses = np.zeros(n)
    colors = np.zeros((n, 3))
    for y in range(t.shape[0]):
        for x in range(t.shape[1]):
            if t[y, x] < 0 or q[y, x] < 0.08:
                continue
            f = tri[t[y, x]]
            a, b = uv[y, x]
            for i in range(3):
                weight = 1 - a - b if i == 0 else a if i == 1 else b
                w = weight * weight * min(1.0, q[y, x]) ** 1.45
                j = f[i]
                masses[j] += w
                for k in range(3):
                    colors[j, k] += rgb[y, x, k] * w
    return colors, masses


@njit(cache=True)
def spread(values, tri, uv, t, q, rgb):
    for y in range(t.shape[0]):
        for x in range(t.shape[1]):
            if t[y, x] < 0 or q[y, x] > 0.22:
                continue
            i, j, k = tri[t[y, x]]
            a, b = uv[y, x]
            s = min(1.0, max(0.0, (q[y, x] - 0.022) / 0.195))
            for c in range(3):
                f = values[i, c] * (1 - a - b) + values[j, c] * a + values[k, c] * b
                rgb[y, x, c] = min(
                    255.0, max(0.0, (1 - s) * f + s * rgb[y, x, c] + 0.5)
                )


def harmonic(a):
    m = a.m
    verts, tie = np.unique(m.xyz, axis=0, return_inverse=True)
    tri = tie.ravel()[m.tri].astype("i")
    n = len(verts)
    colors, mass = gather(n, tri, a.st, a.ids, a.q, a.rgb)
    edges = np.vstack([tri[:, (0, 1)], tri[:, (1, 2)], tri[:, (2, 0)]])
    i, j = edges.T
    w = 0.003 / (0.002 + np.linalg.norm(verts[i] - verts[j], axis=1))
    adj = sp.coo_matrix((w, (i, j)), shape=(n, n)).tocsr()
    adj = adj + adj.T
    graph = sp.csgraph.laplacian(adj).tocsr()
    # The extra weak term fixes the null space of a completely hidden component.
    known = mass >= 0.38
    unknown = ~known
    colors[known] /= mass[known, None]
    sub = graph[unknown][:, unknown] + sp.diags(mass[unknown] * 5 + 1e-6)
    rhs = (
        5 * colors[unknown]
        - graph[unknown][:, known] @ colors[known]
        + 1e-6 * np.float64([202, 154, 130])
    )
    colors[unknown] = sp.linalg.spsolve(sub.tocsc(), rhs)
    print(
        "welded points",
        n,
        "solved",
        unknown.sum(),
        "texels under occlusion",
        np.sum(a.used & (a.owner == 0)),
    )
    spread(colors, tri, a.st, a.ids, a.q, a.rgb)
    return colors, tri
