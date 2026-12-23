"""Articulate the original painted hands without cutting either wrist."""

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from leg_weights import ramp


# Knuckle rows in thousandths of a model unit. The four fingers touch on the
# scan. Blend across the shared strips instead of trying to pull them apart.
DIGITS = {
    "Index": [(701, 474, 138), (736, 473, 139), (757, 473, 140)],
    "Middle": [(705, 475, 118), (744, 474, 119), (766, 474, 120)],
    "Ring": [(702, 474, 98), (739, 473, 98), (760, 473, 98)],
    "Pinky": [(693, 471, 78), (724, 470, 79), (746, 470, 80)],
    "Thumb": [(642, 459, 137), (659, 454, 154), (678, 451, 169)],
}


def surface(pos, tri, start):
    # Merge UV seams for the graph only. Beyond the cuff, cloth and skin
    # overlap in X but are disjoint when traced along their triangle edges.
    points, weld = np.unique(pos, axis=0, return_inverse=True)
    faces = weld[tri.reshape(-1, 3)]
    x, y, _ = points.T
    faces = faces[((abs(x) > start) & (y > 0.26))[faces].all(1)]
    i, j = faces.ravel(), np.roll(faces, 1, axis=1).ravel()
    edges = np.linalg.norm(points[i] - points[j], axis=1)
    return points, weld, csr_matrix((edges, (i, j)), shape=(len(points), len(points)))


def sleeve_turn(pos, tri, ji):
    points, weld, graph = surface(pos, tri, 0.49)
    labels = connected_components(graph, directed=False)[1]
    inner = labels[weld] == labels[points[:, 0].argmax()]
    x = pos[:, 0]
    twist = ramp(0.294, 0.400, x) * np.isin(ji[:, 0], [9, 10, 11])
    twist[inner] *= 1 - ramp(0.49, 0.601, x[inner])
    assert not twist[x > 0.601].any()
    return np.round(255 * twist).astype("u1")


def fit_hands(pos, tri, names, parent, joints, ji, weights):
    points, weld, graph = surface(pos, tri, 0.60)
    x, y, z = points.T
    x = abs(x)
    # The thumb tip passes very close to the index. Trace around the web
    # instead of letting the index pull on the far side of the thumb.
    def distance(seed):
        ids = np.flatnonzero((x > 0.60) & (y > 0.4) & seed)
        return dijkstra(graph, directed=False, indices=ids, min_only=True)

    palm = distance((x < 0.62) | (z < 0.12) | ((x > 0.682) & (z < 0.152)))
    tip = distance((z > 0.156) & (x > 0.663))
    opposition = ramp(-0.033, 0.038, np.minimum(palm, 1) - np.minimum(tip, 1))
    for side, sign in [("Left", 1), ("Right", -1)]:
        wrist = names.index(side + "Hand")
        mask = (pos[:, 0] * sign > 0.61) & (pos[:, 1] > 0.4)
        x, y, z = (pos[mask] * [sign * 1000, 1000, 1000]).T
        skin = np.zeros((len(x), 16))
        thumb = opposition[weld[mask]]
        across = np.clip((138 - z) / 20, 0, 3)
        lookup = [wrist]
        for col, (digit, row) in enumerate(DIGITS.items()):
            prev = wrist
            for i, point in enumerate(row):
                parent[len(names)] = prev
                prev = len(names)
                names.append(side + digit + str(i + 1))
                joints = np.vstack((joints, np.array(point) * [sign, 1, 1] * 0.001))
                lookup.append(prev)
            if digit == "Thumb":
                influence = thumb
                a = ramp(620, 659, x)
                b = ramp(644, 674, x)
                c = ramp(665, 690, x)
            else:
                influence = (1 - thumb) * np.maximum(0, 1 - abs(across - col))
                u, v, w = (p[0] for p in row)
                a = ramp(u - 21, u + 20, x)
                b = ramp(v - 15, v + 14, x)
                c = ramp(w - 11, w + 11, x)
            skin[:, 0] += influence * (1 - a)
            skin[:, 1 + 3 * col : 4 + 3 * col] = influence[:, None] * np.stack((a - b, b - c, c), 1)

        # Keep the original forearm transition through the base of the palm.
        old = (weights[mask] * (ji[mask] == wrist - 1)).sum(1)
        old = np.minimum(old, 1 - ramp(616, 644, x))
        skin *= 1 - old[:, None]
        skin = np.column_stack((skin, old))
        lookup.append(wrist - 1)
        order = np.argsort(-skin, axis=1)[:, :4]
        chosen = np.take_along_axis(skin, order, axis=1)
        ji[mask] = np.array(lookup)[order]
        weights[mask] = chosen / chosen.sum(1)[:, None]
    return joints
