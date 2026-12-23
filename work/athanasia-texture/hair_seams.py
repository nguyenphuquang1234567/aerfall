"""Match samples along welded cuts, keeping the non-hair side immutable."""

import numpy as np
from scipy import sparse


def pairs(s):
    source = s.m.tri[s.mask]
    t = s.tri
    weld = np.column_stack((t.ravel(), np.roll(t, -1, axis=1).ravel()))
    edge = np.column_stack((source.ravel(), np.roll(source, -1, axis=1).ravel()))
    rev = weld[:, 0] > weld[:, 1]
    edge[rev] = edge[rev, ::-1]
    key = weld.min(1).astype(np.int64) * len(s.pts) + weld.max(1)
    ix = key.argsort()
    pos = np.flatnonzero(np.diff(key[ix]) == 0)
    l, r = edge[ix[pos]], edge[ix[pos + 1]]
    mask = (l != r).any(1)
    return s.m.uv[np.stack([l[mask], r[mask]], 1)] * 4096 - 0.5


def sample(s, shift):
    edges = pairs(s)
    n = (
        np.ceil(1.7 * np.linalg.norm(edges[:, :, 1] - edges[:, :, 0], axis=2).max(1))
        .clip(2, 100)
        .astype(int)
    )
    k = np.repeat(np.arange(len(n)), n)
    t = ((np.arange(len(k)) - (np.cumsum(n) - n)[k] + shift) / n[k])[:, None, None]
    xy = edges[k, :, 0] * (1 - t) + edges[k, :, 1] * t
    p = np.floor(xy).astype("i")
    uv = xy - p
    a = p[:, :, 1] * 4096 + p[:, :, 0]
    col = (a[:, :, None] + np.int32([0, 1, 4096, 4097])).reshape(-1, 8)
    x, y = uv.transpose(2, 0, 1)
    wt = np.stack([(1 - x) * (1 - y), x * (1 - y), (1 - x) * y, x * y], axis=2)
    wt[:, 1] *= -1
    return col, wt.reshape(-1, 8)


def measure(tex, col, wt):
    diff = (tex.reshape(-1, 3)[col] * wt[:, :, None]).sum(1)
    err = np.max(abs(diff), 1)
    return {
        "count": len(err),
        "median": round(float(np.median(err)), 2),
        "p95": round(float(np.percentile(err, 95)), 2),
        "p99": round(float(np.percentile(err, 99)), 2),
        "maximum": round(float(err.max()), 2),
        "above10": int((err > 10).sum()),
    }


def reconcile(s, tex, allow):
    col, wt = sample(s, 0.5)
    check, cw = sample(s, 0.17)
    print("before", measure(s.m.tex, check, cw), "unmatched", measure(tex, check, cw))
    # Fit the two bilinear footprints rather than blurring both islands.
    # Prefer changing the empty gutter before moving an interior texel.
    scale = np.zeros(4096**2, "f")
    scale[s.texel[allow]] = 0.48
    scale[s.dst[allow[np.searchsorted(s.texel, s.src)]]] = 1
    valid = ((scale[col] > 0) | (abs(wt) < 0.003)).all(1)
    col = col[valid]
    wt = wt[valid]
    rows = np.repeat(np.arange(len(col)), 8)
    uniq, indices = np.unique(col.ravel(), return_inverse=True)
    B = sparse.coo_matrix(
        (wt.ravel(), (rows, indices.ravel())), shape=(len(col), len(uniq))
    ).tocsr()
    w = scale[uniq] ** 2
    color = tex.reshape(-1, 3)
    old = color[uniq].astype("f")
    now = old.copy()
    normalization = np.maximum(0.18, np.asarray(abs(B).sum(axis=0)).ravel())
    for _ in range(16):
        update = B.T @ (B @ now)
        now -= (w[:, None] * update + 0.018 * (now - old)) * (
            0.84 / normalization[:, None]
        )
        now = np.clip(now, old - 17, old + 17)
    color[uniq] = np.rint(now.clip(0, 255)).astype("uint8")
    info = measure(tex, check, cw)
    print("matched", info)
    return info
