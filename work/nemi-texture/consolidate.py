"""UV-space geodesic hole expansion and conditionally coupled chart boundaries."""

import numpy as np
from asset import OUT, report, write
from numba import njit


def seam_pairs(a):
    m = a.m
    _, weld = np.unique(np.rint(m.xyz * 1e5).astype("i"), axis=0, return_inverse=True)
    v = m.tri.ravel()
    b = m.tri[:, [1, 2, 0]].ravel()
    ij = np.stack([v, b], axis=1)
    ij[weld[v] > weld[b]] = ij[weld[v] > weld[b], ::-1]
    key = weld[ij[:, 0]] * len(weld) + weld[ij[:, 1]]
    order = np.argsort(key)
    matched = np.where(np.diff(key[order]) == 0)[0]
    lines = m.uv[ij[order[np.column_stack([matched, matched + 1])]]] * a.size
    # Skip interior edges that already share the same texture coordinates.
    lines = lines[np.abs(lines[:, 0] - lines[:, 1]).max((1, 2)) > 0.51]
    count = np.maximum(
        2, np.ceil(np.linalg.norm(lines[:, :, 1] - lines[:, :, 0], axis=2).max(1))
    ).astype("i")
    idx = np.repeat(np.arange(len(lines)), count)
    t = (np.arange(len(idx)) + 0.5 - np.repeat(np.cumsum(count) - count, count)) / count[idx]
    xy = lines[idx, :, 0] + (lines[idx, :, 1] - lines[idx, :, 0]) * t[:, None, None]
    uv = np.clip(xy.astype("i"), 0, a.size - 1)
    u, v = (uv[:, :, 1] * a.size + uv[:, :, 0]).T
    valid = (a.sem.flat[u] == a.sem.flat[v]) & (a.sem.flat[u] > 0) & (u != v)
    return u[valid], v[valid]


@njit(cache=True)
def spread(rgb, sem, chart, owner, w, adj_from, adj_to):
    # Push reliable boundary colors down the UV chart. Limit graph distance:
    # do not stretch a single strand or fold across a large unobserved patch.
    distance = np.full(len(owner), 255, np.uint8)
    queue = np.empty(len(owner), np.int32)
    tail = 0
    for i in range(len(owner)):
        if owner[i]:
            distance[i] = 0
    for j in range(len(adj_from)):
        i, t = adj_from[j], adj_to[j]
        if distance[i] == 0 and distance[t] == 255:
            rgb[t] = rgb[i]
            distance[t] = 1
            queue[tail] = t
            tail += 1
    for i in range(w, len(owner) - w):
        if sem[i] == 0 or distance[i] != 255:
            continue
        for t in (i - 1, i + 1, i - w, i + w):
            if abs(i % w - t % w) > 1:
                continue
            if distance[t] == 0 and sem[t] == sem[i] and chart[t] == chart[i]:
                rgb[i] = rgb[t]
                distance[i] = 1
                queue[tail] = i
                tail += 1
                break
    cur = 0
    while cur < tail:
        i = queue[cur]
        cur += 1
        if distance[i] >= 10:
            continue
        for t in (i - 1, i + 1, i - w, i + w):
            if t < 0 or t >= len(owner) or distance[t] != 255:
                continue
            if abs(i % w - t % w) > 1:
                continue
            if sem[i] != sem[t] or chart[i] != chart[t]:
                continue
            distance[t] = distance[i] + 1
            rgb[t] = rgb[i]
            queue[tail] = t
            tail += 1
    return distance


def consolidate(a):
    u, v = seam_pairs(a)
    ink = a.rgb.reshape(-1, 3)
    conf = a.q.ravel()
    chart = a.m.chart[a.ids].ravel()
    zone = a.sem.ravel()
    owner = a.owner.ravel()
    used = zone != 0
    dist = spread(ink, zone, chart, owner, a.size, np.r_[u, v], np.r_[v, u])
    # Large, fully hidden islands receive a robust material prior from the
    # accepted observations. Interpolate only pixels *without* a direct source.
    colors = {}
    for key in np.unique(zone[used]):
        good = (zone == key) & (conf > 0.53) & (owner > 0)
        if not good.any():
            good = (zone == key) & (owner > 0)
        if not good.any():
            raise ValueError(f"No material reference for class {key}")
        rgb = np.median(ink[good][::3], axis=0)
        colors[int(key)] = rgb.tolist()
        target = np.where((zone == key) & (dist > 3))[0]
        if not len(target):
            continue
        alpha = np.clip((dist[target].astype("f") - 3) / 8, 0, 1)
        ink[target] = np.round(rgb * alpha[:, None] + ink[target] * (1 - alpha[:, None]))
    # Equalise only low-confidence seam pairs and do not smear ink across a
    # material boundary. Never change locked or directly observed face samples.
    before = np.abs(ink[u].astype("f") - ink[v]).mean(1)
    for src, dst in ((u, v), (v, u)):
        ok = (~a.protected.ravel()[dst]) & (conf[dst] < 0.76) & (conf[src] >= conf[dst]) & (before < 48)
        idx = dst[ok]
        mix = np.where(conf[src[ok]] > 0.76, 0.8, 0.44)[:, None]
        ink[idx] = np.round(ink[idx] * (1 - mix) + ink[src[ok]] * mix)
    after = np.abs(ink[u].astype("f") - ink[v]).mean(1)
    ink[~used] = [30, 34, 66]
    a.dilate()
    info = {
        "covered": int(used.sum()),
        "projectionAndRegionSeeds": int(((owner > 0) & used).sum()),
        "edgeFill": int(((dist > 0) & (dist <= 10)).sum()),
        "materialFill": int(((dist == 255) & used).sum()),
        "seamSamples": len(u),
        "meanSeamDelta": [
            float(before.mean()) if len(u) else None,
            float(after.mean()) if len(u) else None,
        ],
        "materialMedians": colors,
    }
    report(OUT / "coverage.json", info)
    print(info)
    write(OUT / "confidence.png", np.uint8(a.q * 255))
    write(OUT / "ownership.png", a.owner)
    write(OUT / "uv-semantic.png", a.m.palette[a.sem])
    write(OUT / "holes.png", np.uint8((used & (owner == 0)).reshape(a.ids.shape)) * 255)
    return info
