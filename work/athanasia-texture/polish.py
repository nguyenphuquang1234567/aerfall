"""Corrections from the first on-model review. Coordinates are mesh local in metres."""

from finish import harmonic
from project import prepare, restore, see, save
from paint import FACE_CHARTS
import numpy as np


def ramp(t):
    v = np.clip(t, 0, 1)
    return v * v * (3 - 2 * v)


def mix(before, after, w):
    return before + (np.float32(after) - before) * w[..., None]


def clamp(c):
    return np.clip(np.rint(c), 0, 255).astype(np.uint8)


def jaw(a):
    sel = a.used & np.isin(a.m.chart[a.ids], FACE_CHARTS + [1568])
    p = a.xyz[sel] * 1000
    n = a.norm[sel]
    x, y, z = p.T
    x = np.abs(x)
    orig = a.rgb[sel].astype("f")
    # Follow the curve of the jaw into the neck including its underside.
    seam = np.interp(
        x,
        [0, 10, 20, 30, 40, 50, 60, 70, 81, 87],
        [169, 165.5, 159.8, 151, 142, 133, 125, 117, 108, 100],
    )
    edge = z - seam
    limit = ramp((0.85 - n[:, 1]) / 0.5) * ramp((668 - y) / 15)
    under = ramp((5 - edge) / 12) * limit
    blush = mix(np.float32([255, 232, 222]), [242, 185, 176], ramp((10 - edge) / 35))
    region = a.m.chart[a.ids[sel]] == 1568
    orig[region] = blush[region]
    orig = mix(orig, blush, under)
    line = 0.16 * np.exp(-np.square((edge + 2.6) / 4)) * limit * ramp((64 - x) / 30)
    orig = mix(orig, [151, 74, 72], line)
    a.rgb[sel] = clamp(orig)
    # Match the lower cheek into the column of the neck.
    sel = a.used & np.isin(a.m.chart[a.ids], [1550, 1423, 1855, 954])
    p = a.xyz[sel] * 1000
    tint = mix(np.float32([245, 193, 180]), [233, 174, 166], ramp((p[:, 1] - 583) / 21))
    a.rgb[sel] = clamp(mix(a.rgb[sel].astype("f"), tint, ramp((p[:, 1] - 587) / 9)))
    # Lobe and the tiny blue stone immediately above each pendant.
    sel = a.used & np.isin(a.m.chart[a.ids], [988, 564, 1789, 1448, 1721])
    p = a.xyz[sel] * 1000
    x, y, z = p.T
    x = np.abs(x)
    nx, ny, nz = a.norm[sel].T
    s = (x - 84) * 0.8 - (z - 118) * 0.6
    t = y - 652
    r = np.hypot(s * 0.84, t)
    base = mix(
        np.float32([255, 222, 208]), [219, 133, 121], 0.75 * ramp((-ny + 0.17) * 0.96)
    )
    base = mix(base, [128, 55, 48], ramp((6.1 - r) / 0.9))
    base = mix(base, [255, 201, 131], ramp((4.9 - r) / 0.8))
    base = mix(base, [77, 71, 124], ramp((4 - r) / 0.78))
    base = mix(base, [123, 176, 239], ramp((3.1 - r) / 1.5))
    base = mix(base, [250, 252, 255], ramp((1.6 - np.hypot(s + 0.7, t - 1.1)) / 0.92))
    a.rgb[sel] = clamp(base)


def dress(a):
    x, y, z = a.xyz.transpose(2, 0, 1)
    nx, ny, nz = a.norm.transpose(2, 0, 1)
    # Keep the front-view gold embroidery only at knee height. A second reflected
    # motif from an oblique view used to show through on the inside of the calf.
    s = (
        a.used
        & (y < -0.278)
        & (y > -0.750)
        & (z > -0.014)
        & (z < 0.17)
        & (np.abs(x) < 0.124)
    )
    py = y[s]
    normal = nz[s]
    band = ramp((py + 0.526) / 0.016) * ramp((-0.404 - py) / 0.02)
    c = a.rgb[s].astype("f")
    ivory = mix(
        np.float32([252, 237, 240]), [229, 197, 216], ramp((0.91 - normal) * 0.62)
    )
    ivory -= ramp((py + 0.361) / 0.09)[:, None] * np.float32([5, 14, 12])
    t = (1 - ramp((c[:, 0] - 145) / 65)) * 0.85
    light = mix(c, ivory, t)
    ink = np.maximum(0, c[:, 0] - c[:, 2])
    correct = np.maximum(ramp((ink - 23) / 21), 0.25)
    keep = band * ramp((normal + 0.23) / 0.75)
    sh = 1 - ramp((abs(py + 0.51) - 0.216) / 0.017)
    a.rgb[s] = clamp(mix(c, mix(light, ivory, correct * (1 - keep)), sh))
    # Stop projections of leg outlines and shoe bows on the train lining.
    s = a.used & (z < -0.136) & (nz > 0.04) & (y < -0.29)
    c = a.rgb[s].astype("f")
    target = mix(
        np.float32([209, 175, 194]), [185, 144, 169], ramp((0.9 - nz[s]) * 0.85)
    )
    weight = 1 - ramp((c[:, 0] - 136) / 48)
    a.rgb[s] = clamp(mix(c, target, weight))


def render(a):
    harmonic(a)
    jaw(a)
    dress(a)
    save(a, "adjusted")


if __name__ == "__main__":
    a = restore(prepare(), "bangs")
    render(a)
    see(a, "adjusted", [0, 28, -42, 40, 70, 92], body=False)
