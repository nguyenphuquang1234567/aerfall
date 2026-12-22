from finish import harmonic
from princess import read, job_image
import numpy as np
from locks import FRINGE, ANGLES
from project import layer, save, prepare, restore, see
from scipy.spatial import cKDTree


def detail(a):
    """Use the isolated hair plates only. Brows stay on the underlying face."""
    chosen = np.isin(a.m.chart, FRINGE)
    if np.any(chosen & (a.m.tag == 1)):
        raise ValueError("Fringe and face charts overlap")
    select = a.used & chosen[a.ids]
    idx = np.flatnonzero(select).astype("i")
    a.q[select] = 0
    a.owner[select] = 0
    imgs = [
        p.copy()
        for row in np.vsplit(read(job_image("locks")), 2)
        for p in np.hsplit(row, 2)
    ]
    for i, (cam, p, weight) in enumerate(zip(ANGLES, imgs, [1.75, 0.86, 1, 1])):
        layer(a, cam, p, i + 25, weight, chosen, idx)
    # Retain the pure hair palette on the undersides of the locks.
    v = a.rgb[select].astype("f")
    q = a.q[select]
    p = a.xyz[select]
    good = (q > 0.14) & (v[:, 0] > 155) & (v[:, 1] - v[:, 2] > 13)
    hidden = (q < 0.08) | (v[:, 0] < 117) | (v[:, 1] - v[:, 2] < 3)
    _, near = cKDTree(p[good][::3]).query(p[hidden], k=8, workers=4)
    v[hidden] = v[good][::3][near].mean(1) * 0.42 + np.float32([240, 187, 128]) * 0.58
    a.rgb[select] = np.uint8(v)
    a.q[select] = np.maximum(0.35, q)
    a.owner[select & (a.owner == 0)] = 29


if __name__ == "__main__":
    a = restore(prepare(), "lower")
    detail(a)
    save(a, "bangs")
    harmonic(a)
    see(a, "fifth", [0, 27, 62, -40, 87], body=False)
