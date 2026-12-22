"""Rig the two thighs as rigid shafts between the hip sockets and knees."""

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components


# In bind space the thighs join at y=0.048, the sockets sit at y=0.0848
# and the surface joins the dress above y=0.11.
WAIST = 0.107
SHAFT_TOP = 0.010
KNEE_TOP = -0.2515


def leg_surface(pos, indices):
    """Trace the surface from the shoes to the waist, independent of old weights."""
    # Match split vertices across UV seams without changing the rendered mesh.
    points, weld = np.unique(pos, axis=0, return_inverse=True)
    faces = weld[indices.reshape(-1, 3)]
    i, j = faces.ravel(), np.roll(faces, -1, axis=1).ravel()
    below = points[:, 1] < WAIST
    edge = below[i] & below[j]
    graph = csr_matrix(
        (np.ones(edge.sum(), dtype=bool), (i[edge], j[edge])), shape=(len(points), len(points))
    )
    _, groups = connected_components(graph, directed=False)
    legs = np.isin(groups[weld], np.unique(groups[points[:, 1] < -0.923]))
    assert not legs[pos[:, 1] >= WAIST].any()
    assert np.max(pos[legs & (pos[:, 1] > KNEE_TOP), 2]) < 0.174
    return legs


def ramp(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fit_legs(pos, indices, joints, weights):
    x, y, _ = pos.T
    leg = leg_surface(pos, indices)
    # Every vertex on a visible thigh follows one femur. Below the shaft,
    # preserve the stocking transition over the kneecap and the boot rig.
    m = leg & (y <= SHAFT_TOP) & (y > -0.558)
    knee = ramp(KNEE_TOP, -0.3835, y[m])
    thigh = np.where(x[m] > 0, 16, 20)
    zero = np.zeros_like(thigh)
    links = np.stack([zero, thigh, thigh + 1, zero], axis=1)
    blend = np.stack([zero, 1 - knee, knee, zero], axis=1)
    order = np.argsort(-blend, axis=1, kind="stable")
    joints[m] = np.take_along_axis(links, order, axis=1)
    weights[m] = np.take_along_axis(blend, order, axis=1)

    # Distribute rotation around the sockets. Limit the slope at mid-blend
    # and taper each side into the shared pelvis before the thighs meet.
    m = leg & (y > SHAFT_TOP)
    h = y[m]
    t = (WAIST - h) / (WAIST - SHAFT_TOP)
    hip = 0.72 * t + 0.28 * t * t * (3 - 2 * t)
    hip *= 1 - ramp(SHAFT_TOP, 0.058, h) * (1 - ramp(0, 0.044, abs(x[m])))

    # Restore the existing torso influences gradually at the welded waist.
    # A hard cutoff there would invert faces when the torso turns.
    rows = np.arange(len(h))
    mix = np.zeros((len(h), int(joints.max()) + 1), dtype=weights.dtype)
    np.add.at(mix, (rows[:, None], joints[m]), weights[m])
    mix[:, [0, 16, 20]] = 0
    torso = np.clip((h - 0.059) / (WAIST - 0.059), 0, 1)
    mix *= (torso * (1 - hip))[:, None]
    mix[rows, np.where(x[m] > 0, 16, 20)] = hip
    mix[:, 0] = 1 - mix.sum(1)
    order = np.argsort(-mix, axis=1, kind="stable")[:, :4]
    joints[m] = order
    chosen = np.take_along_axis(mix, order, axis=1)
    weights[m] = chosen / chosen.sum(1)[:, None]
