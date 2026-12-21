"""Project one registered face in bind space, respecting the T3 eye submeshes."""

import cv2 as cv
import numpy as np
from asset import OUT, report, thumb, write
from nemi import FACE, HAIR, SKIN
from raster import Cam, View


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def sample(img, xy, mode=cv.INTER_LINEAR):
    # remap's dimensions are int16, chunk long ribbons/texel vectors.
    return np.concatenate(
        [
            cv.remap(img, x.astype("f").reshape(-1, 1, 2), None, mode, borderMode=cv.BORDER_REPLICATE)[
                :, 0
            ]
            for x in np.array_split(xy, 1 + len(xy) // 30000)
        ]
    )


def landmarks(im):
    # Origin = centre of the orthographic face camera in mm.
    r, g, b = cv.split(im)
    w = im.shape[1]
    assert w == im.shape[0]
    t = ((np.arange(w) + 0.5) / w - 0.5) * FACE.height * 1000.0
    xx, yy = t[None, :], 1631 - t[:, None]
    eyes = []
    for s in [-1, 1]:
        region = (s * xx > 25) & (s * xx < 82) & (yy > 1591) & (yy < 1640)
        iris = region & (b.astype("i") - r > 31) & (b > 68)
        yi, xi = np.where(iris)
        l, rgt = np.percentile(t[xi], [1, 99])
        if not 27 < rgt - l < 44:
            raise ValueError("Iris width is out of registration range")
        eyes.append([float((l + rgt) / 2), float(rgt - l), float(1631 - np.percentile(t[yi], 99.5))])
    mouth = (abs(xx) < 38) & (yy > 1536) & (yy < 1575) & (g < 143)
    yi, xi = np.where(mouth)
    if len(xi) < 30:
        raise ValueError("No registered smile")
    lips = [(t[xi].min() + t[xi].max()) / 2, 1631 - (t[yi].min() + t[yi].max()) / 2]
    if abs(lips[0]) > 6 or abs(lips[1] - 1555) > 9:
        raise ValueError("Smile moved too far")
    return eyes, lips


def canonical(atlas, im):
    m = atlas.m
    eyes, lips = landmarks(im)
    print("Canonical eyes (x,width,lower y), mouth (mm)", eyes, lips)
    report(OUT / "landmarks.json", {"eyes": eyes, "mouth": lips})
    sel = atlas.used & m.front[atlas.ids]
    ids = atlas.ids[sel]
    xyz = atlas.samples(sel)
    x, y, z = xyz.T
    ax = abs(x)
    # Anchor each iris to its own geometry and shift the smile independently.
    pupil = np.array(eyes, "f")[(x > 0).astype("i")]
    eye = ramp(ax, 6, 32) * ramp(y, 1574, 1598) * ramp(y, 1666, 1641)
    mouth = ramp(y, 1585, 1564) * ramp(y, 1521, 1542) * ramp(ax, 50, 27)
    u = x + mouth * lips[0] + eye * (pupil[:, 0] - np.sign(x) * 53.7)
    v = y + mouth * (lips[1] - 1555.0) + eye * (pupil[:, 2] - 1596.0)
    u += eye * np.sign(x) * (ax - 53.7) * 0.052 * ramp(ax, 87, 70)
    # Taper into the original inward tilt while preserving single-source ink.
    v += ramp(y, 1649, 1660) * ramp(y, 1694, 1680) * (ramp(ax, 55, 15) * 6.0 - 1.0)
    coords = np.column_stack((u, 1631 - v)) * (len(im) / 291.0) + (len(im) - 1) * 0.5
    # The UV island is ~2 texels/mm. Band-limit to that footprint before sampling.
    img = cv.GaussianBlur(im, (0, 0), 1.05)
    color = sample(img, coords).astype("f")
    neutral = np.median(im[410:540, 940:1100], axis=(0, 1)).astype("f")
    w = ramp(ax, 103, 79) * ramp(y, 1514, 1535) * ramp(y, 1722, 1697)
    w *= ramp(ax, 83, 58) + (1 - ramp(ax, 83, 58)) * ramp(y, 1555, 1598)
    # Outer lash flicks cross from the actual lid mesh to cheek polygons.
    # The contour fade is for skin, never for dark brown lash pigment.
    wing = (
        (ax > 66)
        & (ax < 100)
        & (y > 1604)
        & (y < 1659)
        & (color[:, 0] < 142)
        & (color[:, 0] > color[:, 2] + 5)
    )
    w = np.maximum(w, (m.lash[ids] | wing).astype("f"))
    # Grey background around projected lash tips must not become skin.
    bg = (
        (color[:, 0] < 174)
        & (color[:, 2] > color[:, 0])
        & (color[:, 2] - color[:, 0] < 30)
        & (color[:, 0] > 96)
    )
    w[bg] = 0
    rgb = neutral + (color - neutral) * w[:, None]
    # Hide the iris on recessed surfaces but preserve the sliver of the lower lid
    # IN FRONT of the iris. Tangent discontinuities are common on this model.
    under = View(m, FACE, m.front)
    xy = FACE.project(xyz * 0.001)[:, :2]
    top = sample(under.depth, xy, cv.INTER_NEAREST)
    recessed = (top + 0.09 - z * 0.001) > 0.002
    eyeShell = (y > 1594) & (y < 1639) & (ax > 30) & (ax < 77) & ~m.iris[ids] & ~m.lash[ids]
    hidden = eyeShell & recessed & (rgb[:, 2] > rgb[:, 0] + 16) & (y < 1633) & (y > 1599)
    rgb[hidden] = [255, 250, 248]
    # Neutral shadow on inward-facing shell surfaces under the upper lid.
    rgb[hidden & (y > 1628)] = [235, 228, 235]
    # These concave sclera sheets are exposed on head turns. The frontal
    # projection also hits them through the lashes. Eliminate the second
    # eyelash and keep the narrow dark rim under the true upper lid.
    sclera = np.isin(m.chart[ids], [16, 41, 73, 115, 156, 246, 247, 289])
    gap = sclera & recessed & (y > 1597) & (y < 1636)
    shadow = ramp(y[gap], 1616, 1629)
    white = np.float32([255, 251, 249]) + np.float32([-44, -47, -31]) * shadow[:, None]
    feather = ramp(y[gap] + 0.23 * (ax[gap] - 76), 1635, 1628)
    rgb[gap] += (white - rgb[gap]) * feather[:, None]
    rim = (
        ramp(y + 0.009 * (ax - 54) ** 2, 1633.4, 1634.3)
        * ramp(ax, 24, 33)
        * ramp(ax, 84, 73)
        * ramp(y, 1641, 1637)
    )
    rgb[sclera] += (np.minimum(rgb[sclera], [45, 23, 27]) - rgb[sclera]) * rim[sclera, None]
    lash = m.lash[ids]
    outside = lash & (ax > 97)
    rgb[outside] = np.minimum(rgb[outside], np.float32([54, 29, 33]))
    upper = lash & (ax > 50) & (ax < 80) & (y > 1631) & (y < 1638) & (color[:, 0] < 153)
    rgb[upper] = np.minimum(rgb[upper], [50, 23, 30])
    rgb[(y > 1587) & (y < 1594) & (ax > 22) & (ax < 74) & (rgb[:, 0] < 185)] = [253, 223, 216]
    # Soft transition from the canonical plate to skin at the cheek contour.
    rgb[(y < 1589) & (ax > 42) & (rgb[:, 0] < 242)] = neutral
    rgb[(z < 39) & (ax > 72)] = [255, 223, 210]
    ear = (ax > 75) & (y < 1606) & (y > 1515)
    rgb[ear] += (
        (np.float32([255, 224, 212]) - rgb[ear])
        * ramp(ax[ear], 75, 105)[:, None]
        * ramp(y[ear], 1606, 1582)[:, None]
    )
    atlas.assign(sel, rgb, 1.0, 1, True)
    hair = atlas.used & (atlas.tag == HAIR)
    ink = atlas.rgb[hair].astype("f")
    r, g, b = ink.T
    # Reject baked eyebrows, skin, star and eyelashes on the actual hair islands.
    bad = (r - g > 3) | (g < 156) | (b - g > 4) | (g - b > 30)
    ink[bad] = [225, 235, 222]
    atlas.assign(hair, ink, 0.02, 0)
    neck = (
        atlas.used
        & (atlas.tag == SKIN)
        & ~sel
        & (atlas.xyz[:, :, 1] > 1.453)
        & (abs(atlas.xyz[:, :, 0]) < 0.065)
    )
    neckrgb = neutral + np.array([0, -12, -10]) * ramp(atlas.xyz[neck][:, 1], 1.50, 1.456)[:, None]
    atlas.assign(neck, neckrgb, 0.95, 1, True)
    return neutral


def diagnostics(atlas, root):
    m = atlas.m
    for a in [0, 42, -42, 78]:
        c = Cam(str(a), a, w=880, h=800, height=0.336, target=(0, 1.624, 0.067))
        v = View(m, c)
        write(root / f"head{a}.png", v.paint(atlas.rgb))
    v = View(m, FACE, m.front)
    write(root / "without-fringe.png", thumb(v.paint(atlas.rgb), 840))
