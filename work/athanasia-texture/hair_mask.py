"""Isolate the continuous locks, excluding Athy's ears, face, tiara and bows."""

import sys

import cv2 as cv
import numpy as np
from hair_guides import BANGS, BEFORE, model
from paint import FACE_CHARTS
from princess import OUT, ROOT, Cam, View, write
from scipy import sparse
from scipy.sparse.csgraph import breadth_first_order, connected_components, maximum_flow

sys.path.insert(0, str(ROOT / "work/athy"))
# The shared rasterizer must be on the import path before loading earrings.
from earrings import DROPS, LOBES
from glb import GLB

SKIN = (
    FACE_CHARTS
    + [1568, 1518, 578, 1423, 1550, 1855, 1876, 1880, 747]
    + list(DROPS + LOBES)
)
CROWN = [1788, 890, 1805, 1838, 693, 410, 965, 1261, 1723, 928, 517, 1481, 1570]


def cut(m):
    # Map game indices back to the original triangle numbers. The game also
    # has closed ankle caps, two studs and two small gold hoops.
    rig = GLB(BEFORE / "athanasia.glb")
    gt = rig.a("idx").reshape(-1, 3)
    assert np.array_equal(m.xyz, rig.a("POSITION")[: len(m.xyz)])
    assert np.array_equal(m.uv, rig.a("TEXCOORD_0")[: len(m.xyz)])
    runs = np.cumsum(np.fromfile(ROOT / "src/athy/locks.bin", "<u4"))
    head = np.searchsorted(runs, np.arange(len(gt)), side="right") % 2 == 1
    key = np.array([1, 2**20, 2**40], dtype="int64")
    keys = gt @ key
    order = np.argsort(keys)
    ref = m.tri @ key
    hit = order[np.searchsorted(keys[order], ref).clip(max=len(order) - 1)]
    upper = (keys[hit] == ref) & head[hit]
    assert np.sum(keys[hit] != ref) == 15
    return upper


def connections(m):
    xyz, units = np.unique(m.xyz, axis=0, return_inverse=True)
    tri = units.ravel()[m.tri]
    pair = np.sort(
        np.column_stack([tri.ravel(), np.roll(tri, 1, axis=1).ravel()]), axis=1
    )
    key = pair[:, 0] * len(xyz) + pair[:, 1]
    order = np.argsort(key)
    ix = np.flatnonzero(np.diff(key[order]) == 0)
    l, r = order[ix] // 3, order[ix + 1] // 3
    a, b = pair[order[ix]].T
    return l, r, np.linalg.norm(xyz[a] - xyz[b], axis=1)


def isolate(m, temples=True):
    head = cut(m)
    x, y, z = m.xyz[m.tri].mean(1).T * 1000
    x = abs(x)
    c = m.chart
    uv = m.uv[m.tri].mean(1) * 4096 - 0.5
    R, G, B = (
        cv.remap(m.tex, uv.reshape(1000, -1, 2), None, cv.INTER_LINEAR)
        .reshape(-1, 3)
        .astype("f")
        .T
    )
    hue = G - B
    gold = (R > 130) & (hue > 11) & (G > 77) & (R >= G)
    rich = (R > 176) & (hue > 17) & (G > 116)
    score = np.where(gold, 60, -60)
    score[rich] = 140
    score[(R < 135) & (G < 80)] = -100
    score[(y < 557) & head] = 2500
    score[head & (z < -20)] = 2500
    score[(z < 20) & (x < 125) & head & (y > 645)] = 2500
    score[(y > 752) & (z < 24) & (x < 125)] = 2500
    score[(x < 84) & (z > 6) & (y < 660)] = -4000
    score[(z > 85) & (x < 98) & (y < 714)] = -4000
    score[np.isin(c, SKIN + CROWN)] = -10000
    score[(y > 879) | ((y > 833) & (z > 76) & (G < 147) & (hue < 16))] = -10000
    score[np.isin(c, BANGS)] = 10000
    score[~head] = -10000
    # The physics split intentionally leaves some welded tufts on the dress.
    # Follow the actual lock through those joins, and behind both earrings.
    continuous = [
        21,
        1276,
        1280,
        668,
        625,
        523,
        298,
        350,
        530,
        919,
        1270,
        1530,
        1523,
        1660,
        967,
        1711,
        1417,
        475,
    ]
    score[np.isin(c, continuous)] = 2000
    score[
        np.isin(c, [1595, 1642, 1062, 1629, 1822, 1895, 784, 224, 678, 1389]) & gold
    ] = 600
    if temples:
        # The two narrow sculpted temple plaits belong to the hair. At their
        # base, an old red projection intruded from the separate satin bow.
        twisted = np.isin(
            c,
            [
                1155,
                1609,
                1887,
                1892,
                734,
                1018,
                574,
                352,
                1136,
                1230,
                1023,
                118,
                631,
                1020,
            ],
        )
        score[twisted & (y < 813) & (y > 746)] = 3500
        score[np.isin(c, [734, 1018, 1887, 1892, 1136, 1230, 574, 1023])] = 3500
        score[(x > 198) & (z < 12) & (y > 572) & (y < 689) & head] = 3000
        score[np.isin(c, [1010, 1062]) & (y < 592) & (x > 175) & (z < 52)] = 2500
    n = len(c)
    l, r, length = connections(m)
    w = (
        np.rint(
            (1 - np.clip(abs(hue[l] - hue[r]) / 65, 0, 0.82))
            * np.clip(length / 0.005, 0.55, 2.4)
            * 88
        ).astype("i")
        + 1
    )
    src, dst = np.flatnonzero(score > 0), np.flatnonzero(score < 0)
    row = np.r_[l, r, np.full(len(src), n), dst]
    col = np.r_[r, l, src, np.full(len(dst), n + 1)]
    graph = sparse.coo_matrix(
        (np.r_[w, w, score[src], -score[dst]], (row, col)), shape=(n + 2, n + 2)
    ).tocsr()
    residual = graph - maximum_flow(graph, n, n + 1).flow
    residual.eliminate_zeros()
    take = np.zeros(n + 2, bool)
    take[breadth_first_order(residual, n, directed=True, return_predecessors=False)] = (
        True
    )
    take = take[:n]
    active = take[l] == take[r]
    group = connected_components(
        sparse.coo_matrix(
            (np.ones(active.sum()), (l[active], r[active])), shape=(n, n)
        ),
        directed=False,
    )[1]
    size = np.bincount(group)[group]
    take[(size < 10) & ~np.isin(c, BANGS)] = False
    assert not take[np.isin(c, SKIN)].any()
    print(
        "head",
        head.sum(),
        "hair",
        take.sum(),
        "fringe",
        take[np.isin(c, BANGS)].sum(),
        "low",
        y[take].min(),
    )
    np.save(OUT / "head.npy", head)
    return take


def review(m, take):
    for yaw, pitch, ht, mid, z in [
        (0, 0, 1, 0.49, 0),
        (180, 0, 1, 0.49, 0),
        (76, 0, 1, 0.49, 0),
        (-47, 0, 0.445, 0.738, 0.052),
        (34, 56, 0.51, 0.738, 0.052),
        (132, 0, 0.48, 0.728, 0.052),
        (0, 0, 0.45, 0.74, 0.052),
    ]:
        v = View(m, Cam("test", yaw, pitch, 1050, 1120, ht, (0, mid, z)))
        a = v.paint(m.tex, (45, 40, 54))
        q = v.visible & take[v.ids]
        a[q] = np.uint8(a[q] * np.float32([0.16, 0.88, 0.7]) + [0, 0, 62])
        write(OUT / f"mask{yaw}{'h' if ht < 0.7 else ''}.png", a)


if __name__ == "__main__":
    m = model()
    np.save(OUT / "genmask.npy", isolate(m, False))
    hair = isolate(m)
    np.save(OUT / "temple.npy", hair)
    # Recover the small wedges of root hair below the tiara. These charts
    # are split at the metal band in texel space after projection.
    x, y, z = m.xyz[m.tri].mean(1).T * 1000
    band = np.isin(m.chart, [1609, 1155, 1838, 1805, 330, 1365, 1245, 1723])
    hair |= band & (abs(x) > 48) & (z > 74) & (y < 879 - 0.0038 * x * x) & (y > 803)
    hair &= ~np.isin(m.chart, [1075, 745, 842, 1087, 546])
    # Narrow overspray on the lock behind each ribbon tip. These mixed
    # triangles are clipped precisely below the satin at final texel density.
    hair |= (m.chart == 1062) & (x < -156) & (y > 593) & (y < 639) & (z > 25) & (z < 52)
    hair |= (
        np.isin(m.chart, [546, 950, 1010])
        & (x > 182)
        & (y > 617)
        & (y < 655)
        & (z < 23)
    )
    np.save(OUT / "hair.npy", hair)
    review(m, hair)
