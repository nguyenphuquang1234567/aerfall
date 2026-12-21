"""Veyra profile for the production rig, coordinates in bind-space metres."""

import sys, os
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE.parent / "nemi-texture"))
os.environ.setdefault("TEXTURE_SOURCE", str(ROOT / "public/assets/veyra.glb"))
os.environ.setdefault("TEXTURE_RUN", str(ROOT / "work/record/veyra/nb3"))

import numpy as np
import cv2 as cv
from asset import Asset, OUT, write, thumb
from nemi import components
from raster import Cam, View
from generate import generate

SOURCE = "c263204ff80352667d875bfdf5d8c2a338f468092ad453d11d78bc8c9c554393"
ART = ROOT / "work/art/veyra-reference.png"
FACE = Cam("canonical", 0, 0, 2048, 2048, 0.274, (0, 1.652, 0.09))
BG, FACE_SKIN, EYES, HAIR, FRINGE, HAT, BOW, METAL, CLOTH, TRIM, SKIN, TIGHTS, BOOT, GEM = range(14)
PALETTE = np.uint8(
    [
        [0, 0, 0],
        [253, 197, 174],
        [31, 173, 214],
        [149, 127, 218],
        [187, 250, 179],
        [51, 72, 185],
        [188, 63, 179],
        [240, 150, 70],
        [81, 101, 118],
        [240, 207, 83],
        [226, 139, 132],
        [82, 59, 136],
        [154, 98, 81],
        [250, 70, 155],
    ]
)


def profile():
    m = Asset()
    if m.hash != SOURCE:
        raise ValueError("Veyra asset does not match calibrated UV islands")
    valid = np.ones(len(m.tri), bool)
    part = m.part = components(m.xyz, m.tri, valid)
    chart = m.chart = components(m.uv, m.tri, valid)
    tag = np.full(len(part), CLOTH, np.uint8)
    tag[np.isin(part, [0, 25])] = SKIN
    tag[np.isin(part, [3, 5, 6, 7, 8, 9, 14, 22, 23])] = HAIR
    tag[np.isin(chart, [192, 213])] = FRINGE
    tag[np.isin(chart, [156, 168, 221])] = FACE_SKIN
    tag[part == 2] = HAT
    tag[np.isin(part, [19, 21])] = BOW
    tag[np.isin(part, [15, 24, 20])] = METAL
    tag[part == 11] = TIGHTS
    tag[np.isin(part, [12, 16])] = BOOT
    m.front = tag == FACE_SKIN
    m.palette = PALETTE
    m.tag = tag
    return m


def eye_mask(x, y):
    return (np.abs(x) > 0.020) & (np.abs(x) < 0.089) & (y > 1.608) & (y < 1.651)


def face_job(m):
    v = View(m, FACE, m.front)
    p = v.interpolate(m.xyz)
    sem = np.where(v.visible, np.where(eye_mask(p[:, :, 0], p[:, :, 1]), EYES, FACE_SKIN), BG).astype(
        "uint8"
    )
    dest = OUT / "refs/canonical"
    v.export(dest, sem)
    guide = v.paint(m.tex)
    # Strip the painted shadow of the old fringe, leaving landmarks intact.
    r, g, b = cv.split(guide.astype("f"))
    y = p[:, :, 1]
    clear = v.visible & (y > 1.622) & (g > 167) & (r < 246) & (g > r - 40)
    guide[clear] = [255, 238, 229]
    write(dest / "guide.png", guide)
    write(dest / "preview.png", thumb(guide, 640))
    return generate(
        "portrait",
        """Render one pristine Japanese anime game FACE base color texture by restoring exactly the first square reference. Fix illustration sharpness, shading accidents and stray hair shadows only. Second image shows the same geometry for alignment. Preserve the exact size, crop, location, expression, gaze and identity of Veyra. Keep this isolated face layer with ears and original flat top cutoff against the same solid gray. No hair, no bangs, no hat, no clothing, no border. Entire forehead and both temples are unbroken warm porcelain with NO outlines or imprinted hair shadows. Two complete delicate thin tapered light gray-violet softly curved eyebrows. Retain the original narrow almond shaped slightly half-lidded violet eyes, exact same size, slightly upturned tips, intimate fine plum ink upper lash contours in clean sharp swept points, pale fine lower lashes and subtle upper eyelid folds. Her irises are beautiful lustrous amethyst with dark violet top to luminous orchid-lavender at bottom, precise dark limbal rings, centered dark pupils, small bright matching white catchlights and delicate internal sparkle. Maintain her confident, calm, knowing expression with original tiny closed smile, tiny soft nose, extremely subtle even peach blush. No open mouth. Do not enlarge eyes, do not change the face shape. Polished elegant theatrical anime art, clean controlled fine lines. Flat local colors only, no external lighting, no cast shadows, no outer silhouette contour, no 3D volume shading. Output the same square layout as image 1.""",
        [dest / "guide.png", dest / "clay.png"],
    )


def zones(tags, points, rgb):
    sel = tags.copy()
    r, g, b = np.moveaxis(rgb.astype(np.int16), -1, 0)
    x, y, z = np.moveaxis(points, -1, 0)
    sel[(tags == FACE_SKIN) & eye_mask(x, y) & (z > 0.028)] = EYES
    sel[(tags == TIGHTS) & (r > 138) & (g > 110) & (r > b - 4)] = SKIN
    sel[(tags == HAT) & (b > g + 20) & (r > g + 12) & (y > 1.705) & (r > 72)] = BOW
    on_garment = np.isin(tags, [CLOTH, HAT, BOOT, BOW])
    sel[on_garment & (r > 108) & (r >= b + 2) & (r > g + 5)] = TRIM
    sel[
        (tags == CLOTH)
        & (np.abs(x) < 0.021)
        & (y > 1.408)
        & (y < 1.462)
        & (z > 0.107)
        & (r > g + 22)
        & (b > g + 27)
    ] = GEM
    return sel


def region(v):
    mask = zones(v.mesh.tag[v.ids], v.interpolate(v.mesh.xyz), v.paint(v.mesh.tex))
    mask[~v.visible] = 0
    return mask


def gate(sem, c):
    r, g, b = cv.split(c.astype("i"))
    lavender = (b > g + 3) & (b >= r - 3) & (r > g - 2) & (r - g < 40) & (b - g < 52) & (g > 111)
    dark = (g < 101) & (b >= r - 5) & (b >= g + 2) & (b - g < 45) & (r < 115) & (g > 12)
    return (
        (np.isin(sem, [HAIR, FRINGE]) & lavender)
        | (np.isin(sem, [CLOTH, HAT, TIGHTS, BOOT]) & dark)
        | ((sem == SKIN) & (r >= 183) & (r > g + 4) & (g >= b - 10))
        | ((sem == BOW) & (b > g + 14) & (r > g + 9) & (g < 143) & (r < 177))
        | (np.isin(sem, [METAL, TRIM]) & (r >= 110) & (g > 70) & (b < r - 3) & (r > g + 4))
        | ((sem == GEM) & (b > g + 26) & (r > g + 17))
    )


def new_atlas():
    from atlas import Atlas

    m = profile()
    m.region = region
    m.gate = gate
    a = Atlas(m)
    a.rgb = cv.resize(m.tex, (a.size, a.size), interpolation=cv.INTER_CUBIC)
    a.sem = a.tag.copy()
    for start in range(0, a.size, 256):
        s = slice(start, start + 256)
        a.sem[s] = zones(a.tag[s], a.xyz[s], a.rgb[s])
    write(OUT / "uv-labels.png", a.sem)
    write(OUT / "uv-regions.png", m.palette[a.sem])
    return a


def portrait(a):
    from portrait import sample, ramp
    from asset import read, report
    from generate import job_image

    im = read(job_image("portrait"))
    sel = a.m.front[a.ids] & a.used
    xyz = a.xyz[sel]
    x, y, z = xyz.T * 1000
    ax = abs(x)
    # Measure the two irises independently in the generated plate before resampling.
    r, g, b = cv.split(im.astype("i"))
    row, col = np.indices(r.shape, dtype="f")
    px = (col + 0.5 - len(im) / 2) * 274 / len(im)
    py = 1652 - (row + 0.5 - len(im) / 2) * 274 / len(im)
    centers = []
    for sign in [-1, 1]:
        iris = (
            (b > g + 43)
            & (b > r - 12)
            & (sign * px > 26)
            & (sign * px < 76)
            & (py > 1609)
            & (py < 1639)
        )
        lo, hi = np.percentile(px[iris], [1, 99])
        if not 20 < hi - lo < 37:
            raise ValueError("Check iris shape and scale")
        centers.append([float((lo + hi) / 2), float(np.percentile(py[iris], 1))])
    report(OUT / "landmarks.json", dict(irisCentersAndBaseMM=centers))
    print("eyes", centers)
    anchor = np.float32(centers)[(x > 0).astype(int)]
    eye = ramp(ax, 11, 30) * ramp(ax, 86, 65) * ramp(y, 1595, 1610) * ramp(y, 1658, 1642)
    u = x + eye * (anchor[:, 0] - np.sign(x) * 47.65)
    v = y + eye * (anchor[:, 1] - 1612.6)
    coords = np.column_stack((u, 1652 - v)) * (len(im) / 274) + (len(im) - 1) * 0.5
    plate = sample(cv.GaussianBlur(im, (0, 0), 0.82), coords).astype("f")
    neutral = np.median(im[370:580, 760:1260], axis=(0, 1))
    # Only sample the frontal region; the ear decoration on the flat reference
    # otherwise projects a second time onto the cheek when the camera turns.
    front = ramp(z, 14, 43) * ramp(y, 1534, 1556) * ramp(y, 1774, 1742)
    front *= ramp(ax, 83, 76) + (1 - ramp(ax, 83, 76)) * ramp(y, 1619, 1633) * ramp(ax, 87, 84)
    # Reject both the gray background and its antialiased boundary at the jaw.
    features = ((y > 1604) & (y < 1669) & (ax < 86)) | ((ax < 25) & (y > 1557))
    front *= np.where(features, 1.0, ramp(plate[:, 0], 237, 252))
    front *= np.where(y < 1600, ramp(z, 35, 61), 1.0)
    ink = neutral + (plate - neutral) * front[:, None]
    ear = ramp(ax, 78, 100)
    ink += ear[:, None] * np.float32([-7, -21, -17])
    ink += ramp(y, 1568, 1537)[:, None] * np.float32([-14, -31, -28])
    a.assign(sel, ink, 1.0, 1, True)
    a.dilate()


def look(a, folder):
    for c in [
        Cam("face" + str(yaw), yaw, 0, 798, 714, 0.337, (0, 1.632, 0.06)) for yaw in [0, 46, -65]
    ] + [
        Cam("back", 180, -8, 896, 920, 0.961, (0, 1.39, -0.16)),
        Cam("full", 0, 0, 898, 1104, 2.04, (0, 0.98, 0)),
    ]:
        write(OUT / folder / (c.name + ".png"), View(a.m, c).paint(a.rgb))


if __name__ == "__main__":
    atlas = new_atlas()
    portrait(atlas)
    look(atlas, "stage1")
