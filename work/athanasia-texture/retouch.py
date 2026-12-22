from finish import harmonic
from princess import read, job_image
import cv2 as cv
import numpy as np
from locks import FRINGE, ANGLES
from project import layer, save, prepare, restore, see
from paint import HEAD
from scipy.spatial import cKDTree


def detail(a):
    chosen = np.isin(a.m.chart, FRINGE)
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
    return select


def brows(a, sel):
    p = a.xyz[sel]
    n = a.norm[sel]
    x = np.abs(p[:, 0])
    y = p[:, 1]
    uv = HEAD.project(p)
    img = read(job_image("skin"))
    g = np.concatenate(
        [
            cv.remap(img, b[:, None, :2], None, cv.INTER_LINEAR)[:, 0]
            for b in np.array_split(uv, 36)
        ]
    )
    # A translucent painted trace over the front fringe, as on the source design.
    w = (
        np.clip((y - 0.723) * 320, 0, 1)
        * np.clip((0.755 - y) * 180, 0, 1)
        * np.clip((0.080 - x) * 175, 0, 1)
    )
    w *= (
        np.clip((n[:, 2] + 0.07) * 2.4, 0, 1)
        * np.clip((p[:, 2] - 0.155) * 120, 0, 1)
        * np.clip((221.0 - g[:, 1]) / 74, 0, 1)
        * np.clip((g[:, 0] * 1.0 - g[:, 2] - 30) / 25, 0, 1)
    )
    color = a.rgb[sel].astype("f")
    a.rgb[sel] = np.uint8(color + 0.74 * w[:, None] * (g - color))


if __name__ == "__main__":
    a = restore(prepare(), "lower")
    s = detail(a)
    brows(a, s)
    save(a, "bangs")
    harmonic(a)
    see(a, "fifth", [0, 27, 62, -40, 87], body=False)
