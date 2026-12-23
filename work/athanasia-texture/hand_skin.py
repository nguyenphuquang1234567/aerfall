"""Bake skin in the original hand pose, continuous across UV cuts and both LODs."""

import numpy as np


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (np.asarray(b) - a) * t[:, None]


def nail(c, u, v, facing):
    # Rounded nail bed, pearl edge and a small highlight. The coordinates
    # follow the finger so the underside cannot pick up a second nail.
    r = (abs(u) ** 2.6 + abs(v) ** 2.6) ** (1 / 2.6)
    rim = smooth(1.32, 0.91, r) * smooth(0.15, 0.58, facing)
    c = mix(c, [224, 151, 145], 0.45 * rim)
    bed = mix([253, 202, 191], [255, 226, 211], smooth(-0.85, 0.6, u))
    shine = np.exp(-(((u - 0.08) / 0.46) ** 2 + ((v - 0.41) / 0.2) ** 2))
    bed = mix(bed, [255, 247, 229], np.maximum(shine, smooth(0.5, 0.79, u)))
    return mix(c, bed, smooth(1.03, 0.71, r) * smooth(0.18, 0.52, facing))


def skin(p, n):
    # Millimetres in the bind mesh. +Y is the back of either hand, +Z the thumb.
    x, y, z = p.T
    x = abs(x)
    nx, ny, nz = n.T
    nx = nx * np.sign(p[:, 0])
    palm = smooth(0.56, -0.85, ny)
    c = mix([255, 235, 224], [254, 218, 204], palm)
    # Warmth at the thenar pad and knuckles, without a cast shadow from
    # one particular view. The game supplies the changing light direction.
    pad = np.exp(-(((x - 645) / 37) ** 2 + ((z - 139) / 26) ** 2))
    knuckles = np.exp(-((x - 696) / 19) ** 2) * smooth(152, 142, z)
    c = mix(c, [251, 184, 173], 0.29 * pad + 0.22 * knuckles)
    # Shape the heel of the palm and the soft crease at the thumb pad.
    fold = z - (108 + 0.022 * (x - 625) ** 2)
    roll = palm * np.exp(-((x - 646) / 25) ** 2)
    c = mix(c, [241, 158, 150], 0.31 * roll * np.exp(-(fold / 3.7) ** 2))
    c = mix(c, [255, 240, 223], 0.42 * roll * np.exp(-((fold - 9) / 8) ** 2))
    # Each pair of fingers shares a strip of vertices on the remesh. Follow
    # the three valleys from web to fingertip with a tapered, soft crease.
    for root, end, start_z, end_z in (
        (700, 768, 88, 89.6),
        (705, 783, 107.4, 110.3),
        (706, 779, 127, 131.6),
    ):
        d = z - np.interp(x, [root, end], [start_z, end_z])
        reach = smooth(root - 9, root + 9, x) * smooth(end + 1, end - 12, x)
        softness = 0.29 * np.exp(-(d / 4.4) ** 2) + 0.54 * np.exp(-(d / 1.35) ** 2)
        c = mix(c, [213, 139, 134], reach * softness)
    # Fingertip centres and half-widths measured on the two matching hands.
    for tip, mid, width, slope in (
        (770, 79.5, 5.1, 0.02),
        (784, 99.6, 5.6, 0.02),
        (788, 120.1, 5.9, 0.04),
        (780, 141.2, 5.6, 0.1),
    ):
        u = x - (tip - 10)
        v = z - (mid + slope * u)
        blush = np.exp(-((u / 17) ** 2 + (v / 10) ** 2))
        c = mix(c, [251, 179, 168], 0.43 * blush)
        c = nail(c, u / 8, v / width, ny)
    # The thumbnail turns outward relative to the other nails.
    dx, dy, dz = x - 691, y - 449, z - 177
    u = 0.78 * dx - 0.31 * dy + 0.54 * dz
    v = 0.58 * dx + 0.69 * dy - 0.45 * dz
    c = mix(c, [251, 183, 174], 0.42 * smooth(656, 693, x) * smooth(149, 164, z))
    c = nail(c, u / 8.7, v / 6.6, -0.23 * nx + 0.66 * ny + 0.72 * nz)
    # Fade into the deep cuff only. Keep the exposed wrist the same hue
    # as the palm instead of baking a hard boundary at the wrist joint.
    c = mix(c, [242, 184, 174], smooth(599, 471, x))
    return mix(c, [188, 132, 141], smooth(20, -30, x - y))


def bake(a):
    # Seed islands beyond the hem, or on the narrow cylinder inside the
    # bell. Cloth overlaps the forearm in X but never shares these charts.
    m = a.m
    x, y, z = m.xyz[m.tri].mean(axis=1).T
    tip = abs(x) > 0.585
    wrist = (abs(x) > 0.529) & (np.hypot(y - 0.477, z - 0.100) < 0.031)
    charts = np.unique(m.chart[(y > 0.36) & (tip | wrist)])
    faces = np.isin(m.chart, charts)
    assert len(charts) == 34 and faces.sum() == 3219, "Unexpected hand UV layout"
    # The cuff runs diagonally, from x=422 at the heel to x=482 on
    # top. Include the small islands ending inside the cuff on each side.
    faces |= np.isin(m.chart, [1827, 899, 1856])
    mask = a.used & faces[a.ids]
    p, n = a.xyz[mask] * 1000, a.norm[mask]
    n = n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-6)
    x, y, z = p.T
    x = abs(x)
    r = np.hypot(y - 477, z - 100)
    outward = ((y - 477) * n[:, 1] + (z - 100) * n[:, 2]) / r.clip(1)
    visible = smooth(0.03, 0.48, outward) * smooth(-40, -29, x - y)
    weight = np.maximum(visible * smooth(43, 40, r), smooth(486, 499, x))
    assert np.all(r[(weight > 0) & (x < 585)] < 43)
    c = mix(a.rgb[mask].astype(float), skin(p, n), weight)
    a.rgb[mask] = np.rint(c).clip(0, 255).astype(np.uint8)
    mask[mask] = weight > 0
    return mask
