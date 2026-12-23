"""Resolve painted values in object space, with a single highlight source per lock."""

import sys

import numpy as np
from hair_guides import OUT, Cam, View, model, write
from hair_project import JOBS
from hair_surface import Surface, step, unit

# Conditional R and B values measured from the four NB3 plates, harmonized
# so a turn across a UV seam never changes the champagne hue.
RAMP = np.float32(
    [
        [154, 91, 61],
        [183, 117, 78],
        [203, 141, 93],
        [219, 160, 108],
        [233, 181, 126],
        [245, 200, 144],
        [252, 214, 157],
        [255, 224, 167],
        [255, 232, 185],
        [255, 243, 209],
        [255, 250, 226],
    ]
)


def palette(t):
    return np.stack([np.interp(t, RAMP[:, 1], col) for col in RAMP.T], axis=1).astype(
        "f"
    )


def observations(s):
    # Directional observations of a common base shade. A soft roll-off
    # prevents a second camera's line from showing through a solid lock.
    x, y, _z = s.p.T
    cap = step(0.615, 0.758, y)
    total = np.zeros(len(x), "f")
    mass = np.zeros_like(total)
    glint = np.zeros_like(total)
    clearest = np.zeros_like(total)
    with np.load(OUT / "observations.npz") as src:
        assert np.array_equal(s.mask, src["mask"])
        for j, name in enumerate(JOBS):
            for i in range(4):
                k = name + str(i)
                ix, g, q = [src[k + tag] for tag in "igq"]
                if j == 0:
                    priority = [2.55, 0.62, 0.95, 0.95][i]
                elif j == 1:
                    priority = cap[ix] * [2.25, 1.33, 1.14, 1.14][i]
                elif j == 2:
                    priority = (1 - cap[ix]) * [2.0, 1.94, 1.03, 1.03][i]
                elif j == 4:
                    side = (
                        step(0.09, 0.129, abs(x[ix]))
                        * step(0.854, 0.812, y[ix])
                        * step(0.724, 0.762, y[ix])
                    )
                    priority = side * [2.9, 2.9, 1.25, 1.25][i]
                else:
                    priority = (1 - cap[ix]) * [1.02, 1.02, 0.72, 0.72][i]
                vote = q * priority
                weight = vote**3
                # One primary highlight plate per anatomical sector. Secondary
                # views supply the lower-frequency pigment of turned surfaces.
                allow = [(0,), (0, 2, 3), (0, 1, 2, 3), (), (0, 1)][j]
                if i in allow:
                    light = step(225, 245, g)
                    glint[ix] += weight * light
                total[ix] += np.clip(g, 119, 225) * weight
                mass[ix] += weight
                clearest[ix] = np.maximum(clearest[ix], q * np.minimum(1.0, priority))
    shade = total / mass.clip(1e-8)
    glint /= mass.clip(1e-8)
    confidence = step(0.11, 0.64, clearest)
    print(
        "support",
        np.round(np.percentile(clearest, [5, 25, 50, 75, 95]), 3),
        int((confidence > 0.5).sum()),
    )
    return shade, glint, confidence


def finish_edges(s, tex):
    c = s.m.chart[s.face]
    # Remain conservative at the tip of the tiara and inside bow knots.
    x, y, z = s.p.T * 1000
    x = abs(x)
    # Guard material boundaries in the few charts spanning two surfaces.
    _R, G, B = s.m.tex.reshape(-1, 3)[s.texel].astype("f").T
    band = np.isin(c, [1609, 1155, 1838, 1805, 330, 1365, 1245, 1723])
    lock = band & (y > 870.5 - 0.00378 * x * x) & (z > 105 - 0.0025 * x * x) & (z < 150)
    lock |= (
        np.isin(c, [1062, 1010, 1270, 1595])
        & (y > 610)
        & (y < 735)
        & (z > 13)
        & (x > 144)
        & (x < 203)
        & (G - B < 9)
    )
    lock |= (y > 748) & (y < 785) & (z < 30) & (x > 151) & (G - B < 9)
    lock |= np.isin(c, [352, 574, 1230]) & (y < 749) & (G - B < 12)
    lock &= ~(band & (x > 128) & (y < 812))
    lock &= ~((c == 1270) & (y < 619) & (z < 38))
    lock &= ~((c == 1062) & (s.p[:, 0] < -0.159) & (y < 630) & (z < 45))
    ribbon = np.isin(c, [546, 950, 1010]) & (x > 182) & (y > 611) & (y < 660) & (z < 23)
    lock[ribbon] = (
        (c[ribbon] == 1010) & (y[ribbon] > 641) & (x[ribbon] < 202) & (z[ribbon] > 13)
    )
    np.save(OUT / "protected.npy", lock)
    color = tex.reshape(-1, 3)
    color[s.texel[lock]] = s.m.tex.reshape(-1, 3)[s.texel[lock]]
    color[s.dst] = color[s.src]
    return tex


def pigment(s):
    tone, gloss, trust = observations(s)
    x, y, z = s.p.T
    occ, k1, k2, k3 = s.sample(s.stats).T
    nx, _ny, nz = unit(s.sample(s.normal)).T
    inner = (
        step(0.09, -0.13, abs(x) - 0.20)
        * step(0.68, 0.54, y)
        * step(-0.19, -0.028, z)
        * step(-0.55, 0.65, nz)
    )
    bang = s.bangs.astype("f")
    # Extend only the tone across UV cuts in the surface graph; never the
    # dark stroke or a highlight. The back layer stays warmer behind the neck.
    prior = 216 - 36 * inner - 21 * step(0.20, 0.038, y) - 14 * occ + 4 * bang
    residual = np.clip(tone - prior, -54, 13)
    base = s.fit(residual * trust, 0.22 + 0.78 * trust, 4)
    field = prior + s.sample(base)
    obs = field + np.clip(tone - field, -42, 20)
    albedo = field + (obs - field) * trust
    curvature = 0.4 * k1 + 0.4 * k2 + 0.2 * k3
    valley = step(0.06, -0.65, curvature)
    # Broad light planes and gentle warm contact colour, independent of view.
    # Give the swept sculpted sides of each lock their own cel falloff.
    # These contours turn around the mesh, never around a camera cut.
    tip = step(0.23, 0.05, y)
    turn = step(0.68, 0.05, abs(s.n[:, 2]))
    curl = step(0.095, 0.202, abs(x)) * step(0.65, 0.41, y)
    crease = step(0.35, -0.49, curvature)
    shadow = step(0.02, 0.36, occ)
    deep = step(0.08, 0.49, occ)
    fringe = step(0.122, 0.165, z) * step(0.636, 0.698, y)
    fold = step(0.64, -0.025, s.n[:, 2])
    cap = step(0.675, 0.748, y)
    value = (
        0.855 * albedo
        + 0.145 * prior
        + 8 * curvature
        - 13 * crease
        - 12 * valley
        - 19 * shadow
        - 12 * deep
    )
    value -= turn * (16 + 8 * curl) * (1 - cap)
    value -= fold * fringe * 30
    value -= step(0.15, 0.03, abs(s.n[:, 2])) * 6 * fringe
    value -= step(0.63, 0.2, y) * 2 + tip * 8
    value -= step(0.008, 0.16, occ) * cap * 9
    value += 9 * step(0.42, 0.23, y) * step(0.148, 0.216, y) * step(-0.09, -0.18, z)
    value -= (
        11
        * step(0.32, 0.45, y)
        * step(0.6, 0.52, y)
        * step(0.06, 0.13, abs(x))
        * step(-0.025, 0.084, z)
        * step(0.20, 0.1, abs(x))
    )
    value -= 7 * step(0.867, 0.842, y) * step(0.69, 0.812, y)
    value -= (
        10
        * step(0.355, 0.54, abs(nx))
        * step(0.705, 0.79, y)
        * step(0.125, 0.145, abs(x))
    )
    value -= (
        step(0.68, 0.62, y) * step(0.045, 0.162, abs(x)) * step(0.20, 0.11, abs(x)) * 6
    )

    # Suppress a transverse stripe in the rear guide while retaining its
    # large cel shapes. The fold normal determines which side stays warm.
    back = step(-0.039, -0.173, z) * step(0.635, 0.5, y)
    hollow = np.exp(-(((y - 0.273) / 0.054) ** 2)) * back
    value += hollow * np.clip(219 - value, 0, 48) * 0.65 * step(-0.16, -0.81, nz)
    value += 5 * step(0.65, 0.84, y) - 5 * step(0.13, 0.04, y)
    # Narrow warm value breaks wrap the sculpt's ridges at every UV cut.
    # Use a blend of the smooth and detailed normals on the detailed fringe.
    regular = unit(0.45 * s.n + 0.55 * unit(s.sample(s.normal)))
    a, _b, d = regular.T
    ridge = step(0.43, 0.74, abs(a))
    value -= (6 * ridge + 8 * step(0.72, 0.91, abs(a))) * back
    value -= step(0.38, 0.08, abs(s.n[:, 2])) * (15 * fringe + 6 * step(0.63, 0.42, y))
    value -= 9 * step(0.29, 0.12, d) * fringe
    value -= 9 * step(0.22, 0.47, occ) * step(0.678, 0.749, y)
    # Silky cool-gold underplanes in the long locks, peach at their tips.
    value -= 6 * step(0.07, 0.32, abs(x)) * step(0.48, 0.18, y)
    value -= 8 * step(0.1, 0.48, occ) * inner
    value -= 4.5 * step(0.38, 0.16, curvature) * step(0.54, 0.34, y)
    value += 2.4 * step(0.1, 0.56, curvature) * step(0.7, 0.4, y)

    sheen = gloss * trust * step(0.61, 0.08, occ)
    shoulder = step(221, 230, value)
    value = np.minimum(value, 221.5 + 3.5 * shoulder)
    value += sheen * (246.5 - value)
    # Keep abrupt cel turns legible without drawing an extra strand.
    value -= 5.5 * step(193, 178, value) * step(113, 149, value)
    value += 3.3 * step(205, 215, value) * step(225, 210, value)
    value = np.maximum(102 + 9 * step(0.66, 0.36, y), value)
    rgb = palette(value)
    rgb[:, 0] -= step(185, 115, value) * 7
    rgb[:, 2] += step(178, 116, value) * 9
    return rgb


def preview(m, tex, tag):
    views = [
        (0, 0, 0.46, 0.735, 0.055),
        (180, 0, 0.977, 0.47, -0.04),
        (0, 0, 1.0, 0.48, -0.025),
        (-145, 8, 0.94, 0.48, -0.04),
        (46, 0, 0.52, 0.715, 0.045),
        (-70, 34, 0.52, 0.71, 0.017),
        (0, 84, 0.52, 0.717, 0.036),
        (86, -4, 1.0, 0.496, 0.02),
        (168, -14, 0.57, 0.244, -0.13),
    ]
    for k, (yaw, pitch, ht, mid, z) in enumerate(views):
        cam = Cam("qa", yaw, pitch, 1110, 1110, ht, (0, mid, z))
        v = View(m, cam)
        write(OUT / f"{tag}{k}.png", v.paint(tex, (48, 39, 54)))


if __name__ == "__main__":
    m = model()
    s = Surface(m)
    tex = finish_edges(s, s.paste(pigment(s)))
    tag = sys.argv[1]
    write(OUT / (tag + ".png"), tex)
    preview(m, tex, tag)
