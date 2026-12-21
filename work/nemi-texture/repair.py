import json

import cv2 as cv
import numpy as np
from asset import OUT, read
from nemi import BAND, BOW, DRESS, EYE, HAIR, HAT, LINEN, ORNAMENT, SKIN, TIGHTS, TRIM
from portrait import ramp, sample
from raster import Cam, View


def band_mask(xyz):
    x, y, z = xyz.T * 1000
    # Plane through apricot ribbon texels, fitted on the source T3 UV islands.
    return y + 0.05839647 * x - 0.4853267 * z - 1784.534


def hat_prior(a):
    sel = a.used & (a.tag == HAT)
    label = a.m.chart[a.ids[sel]]
    dist = band_mask(a.xyz[sel])
    brim = np.isin(label, [6, 109, 102, 117, 174, 183, 191, 199, 203])
    is_band = (dist > -28) & (dist < 27) & ~brim
    ink = a.rgb[sel]
    sem = a.sem[sel]
    bad = np.where(is_band, sem != BAND, sem != HAT)
    ink[bad & is_band] = [249, 152, 81]
    ink[bad & ~is_band] = [30, 36, 74]
    a.rgb[sel] = ink
    a.sem[sel] = np.where(is_band, BAND, HAT)
    weight = a.q[sel]
    weight[bad] = 0.015
    a.q[sel] = weight
    owner = a.owner[sel]
    owner[bad] = 0
    a.owner[sel] = owner
    a.dilate()


def badge_and_collar(a):
    """High-resolution local transfers on tiny, internally patterned materials.
    Only one projected plate per ornament, selected using its physical chart."""
    m = a.m
    pin = (a.tag == ORNAMENT) & (a.xyz[:, :, 1] > 1.75)

    # Restore the actual printed graphic on the front, not the silhouette outline.
    def transfer(sel, cam, restrict):
        v = View(m, cam, restrict)
        xyz = a.xyz[sel]
        uv = cam.project(xyz)
        ink = sample(read(OUT / "refs" / cam.name / "aligned.png"), uv[:, :2]).astype("f")
        eye = sample(v.depth, uv[:, :2], cv.INTER_NEAREST)
        valid = (
            (abs(eye - uv[:, 2]) < 0.0025)
            & (uv[:, 0] > 1)
            & (uv[:, 1] > 1)
            & (uv[:, 0] < cam.w - 2)
            & (uv[:, 1] < cam.h - 2)
        )
        return ink, valid

    from sheets import CROWN, hat_mask

    ink, valid = transfer(pin, CROWN[2], hat_mask(m))
    r, g, b = ink.T
    ok = valid & (r - g < 61) & (r >= b - 12) & ((r > 156) | (b > 26))
    values = np.tile(np.float32([255, 243, 225]), (len(ink), 1))
    values[ok] = ink[ok]
    a.assign(pin, values, 0.98, 16, True)
    star = (a.tag == ORNAMENT) & (a.xyz[:, :, 1] < 1.75)
    starink = a.rgb[star].astype("f")
    ok = (starink[:, 0] > 172) & (starink[:, 1] > 115) & (starink[:, 1] - starink[:, 2] > 31)
    starink[~ok] = [255, 210, 104]
    a.assign(star, starink, 0.96, 4, True)

    cam = Cam(
        **{
            k: v
            for k, v in json.loads((OUT / "refs/collar/camera.json").read_text()).items()
            if k in Cam.__dataclass_fields__
        }
    )
    collar = (
        a.used
        & ~a.protected
        & (a.xyz[:, :, 1] > 1.306)
        & (a.xyz[:, :, 1] < 1.471)
        & (abs(a.xyz[:, :, 0]) < 0.135)
        & (a.xyz[:, :, 2] > 0.023)
    )
    ink, valid = transfer(collar, cam, m.xyz[m.tri, 1].mean(1) < 1.49)
    r, g, b = ink.T
    coords = a.xyz[collar]
    x, y, z = coords.T
    ribbon = (r > g + 38) & (b < 105) & (abs(x) < 0.079) & (z > 0.082)
    ivory = (
        (r >= g) & (g >= b) & (r > 142) & (b > 96) & (y > 1.33) & (x**2 + (y - 1.455) ** 2 < 0.138**2)
    )
    dress = (b > r + 5) & (r < 80)
    # Ignore isolated old-class flecks at garment boundaries in this repair window.
    valid &= (ivory | ribbon | dress) & ((a.q[collar] < 0.76) | (a.sem[collar] == BOW))
    idx = np.flatnonzero(collar)[valid]
    a.rgb.reshape(-1, 3)[idx] = ink[valid]
    a.owner.flat[idx] = 18
    a.q.flat[idx] = 0.93
    a.sem.flat[idx] = np.where(ribbon[valid], BOW, np.where(ivory[valid], LINEN, DRESS))
    a.dilate()


def islands(a):
    # These disconnected chart groups are complete materials on the T3 rig.
    # A bow decal on the blouse, or collar on the dress, doubles in side view.
    m = a.m
    island = m.chart[a.ids]

    def area(charts):
        return a.used & np.isin(island, charts)

    def reassign(mask, zone):
        a.sem[mask] = zone
        a.owner[mask] = 0
        a.q[mask] = 0

    bow = area([43, 54, 61, 66, 106, 110, 123, 136, 144, 148, 153, 194, 242, 244, 252, 255, 262, 296])
    collar = area([133, 261])
    body = area([2, 9, 75])
    neck = area([56, 241]) & (a.xyz[:, :, 1] < 1.504)
    y = a.xyz[:, :, 1]
    x = abs(a.xyz[:, :, 0])
    reassign(
        body & (x < 0.126) & (y > 1.29) & (y < 1.459) & (a.sem != DRESS) & (a.xyz[:, :, 2] > 0.04), DRESS
    )
    reassign(collar & (a.sem != LINEN), LINEN)
    reassign(bow & (a.sem != BOW), BOW)
    reassign(area([27, 80, 85, 192]) & (y > 0.25) & (a.sem != TIGHTS), TIGHTS)
    # Explicitly remove apron-colored fragments on the underside of the brim.
    brim = area([6, 109])
    reassign(brim & (a.sem != HAT), HAT)
    # Some faces of the bent crown are inside-out. Reject ink from the hat interior.
    suspect = area([12, 0, 17, 161]) & (a.sem == HAT) & (a.owner == 15) & (y > 1.8)
    reassign(suspect, HAT)
    reassign((a.tag == HAIR) & (a.sem != HAIR), HAIR)
    # The white UV iris shell is a different layer from the blue iris disc.
    reassign((a.sem == EYE) & ~a.protected, SKIN)
    # Smooth skin transition on the neck, extending the acquired forehead color.
    light = np.median(a.rgb[a.protected & (x < 0.015) & (y > 1.69) & (y < 1.71)], axis=0)
    a.assign(neck, light + np.array([0, -14, -11]) * ramp(y[neck], 1.5, 1.45)[:, None], 1.0, 1, True)
    # Restrict the printed ribbon to the actual bow mesh, including its tails.
    cam = json.loads((OUT / "refs/collar/camera.json").read_text())
    M = np.array(cam["worldToPixelDepth"])
    uv = a.xyz[bow] @ M[:, :3].T + M[:, 3]
    ink = sample(read(OUT / "refs/collar/aligned.png"), uv[:, :2])
    good = (ink[:, 0] > 92) & (ink[:, 0].astype("i") - ink[:, 1] > 41) & (ink[:, 1] > ink[:, 2])
    colors = a.rgb[bow]
    palette = np.median(ink[good], axis=0)
    colors[~good] = palette
    colors[good] = ink[good]
    a.assign(bow, colors, 0.98, 18, True)
    # Keep original topology holes visible to the QA pass rather than synthesizing geometry.
    a.dilate()


def finish(a):
    """Local outlier cleanup in bind space for the T3 atlas only."""
    m = a.m
    island = m.chart[a.ids]
    y = a.xyz[:, :, 1]
    x = abs(a.xyz[:, :, 0])
    z = a.xyz[:, :, 2]
    rr, gg, _bb = cv.split(a.rgb)
    # The fitted garment borders and rubber sole belong to the mesh, not the
    # shadows projected by the surrounding skin, ankle and hand.
    boot = a.used & (y < 0.151)
    sole = boot & (y < 0.023 - 0.042 * z)
    sole_ink = a.rgb[boot & (y < 0.012) & (rr < 61) & (gg < 54)]
    rubber = np.median(sole_ink, axis=0)
    a.rgb[sole] = (
        rubber + np.float32([10, 7, 5]) * ramp(y[sole] + 0.042 * z[sole], 0.008, 0.021)[:, None]
    )
    collar = a.used & np.isin(island, [133, 261])
    c = a.rgb[collar].astype("f")
    base = np.float32([255, 247, 235])
    c = np.where(
        ((c[:, 0] < 218) | (c[:, 0] - c[:, 1] > 31) | (c[:, 1] - c[:, 2] > 32))[:, None], base, c
    )
    a.rgb[collar] = np.round(c * 0.78 + base * 0.22)
    bib = a.used & np.isin(island, [2, 9]) & (x < 0.061) & (y > 1.427) & (z > 0)
    a.rgb[bib] = base
    blouse = a.used & np.isin(island, [2, 9]) & (x < 0.071) & (y < 1.404) & (y > 1.31) & (z > 0.07)
    # Fade repairs out across the dark fabric, without a rectangular patch.
    col = a.rgb[blouse].astype("f")
    soft = ramp(x[blouse], 0.071, 0.053) * ramp(y[blouse], 1.31, 1.334) * ramp(y[blouse], 1.404, 1.397)
    cloth = np.median(
        a.rgb[(a.sem == DRESS) & (y > 1.31) & (y < 1.388) & (z > 0.066) & (x > 0.071)], axis=0
    )
    a.rgb[blouse] = np.round(col + soft[:, None] * (cloth - col) * 0.98)
    wrist = a.used & (x > 0.54) & (x < 0.606) & (y > 1.34) & (y < 1.47)
    cuff = wrist & (x > 0.549) & (x < 0.601)
    a.rgb[cuff & (rr > 80)] = [30, 34, 68]
    # Suppress reverse projection from the dark interior of the double-sided
    # hat. Use the surrounding front panel's color and fit only the damaged zone.
    crown = a.used & (a.sem == HAT) & (x < 0.137) & (z > 0.008) & (y > 1.798)
    dist = band_mask(a.xyz[crown])
    alpha = ramp(dist, 23, 41) * ramp(dist, 139, 72) * ramp(x[crown], 0.137, 0.087)
    inc = a.rgb[crown].astype("f")
    target = np.median(inc[(dist > 58) & (dist < 106) & (inc[:, 2] > 58)], axis=0)
    a.rgb[crown] = np.round(inc + (target - inc) * alpha[:, None] * 0.90)
    # A gap in the front exposes chart 17 on the back. Match the adjacent
    # navy dye there as well. The actual opening must stay in the source mesh.
    back = a.used & (island == 17) & (a.sem == HAT)
    d = band_mask(a.xyz[back])
    tint = ramp(d, 33, 70) * ramp(d, 197, 158) * ramp(a.xyz[back, 0], 0.065, -0.023)
    inc = a.rgb[back].astype("f")
    a.rgb[back] = np.round(inc + (target - inc) * tint[:, None] * 0.93)
    # Preserve a saturated continuous gold border. No transferred fold should
    # cut through the narrow piping or leave a gold echo under the skirt.
    trim = (a.sem == TRIM) & (y > 0.80) & (y < 0.95)
    a.rgb[trim] = np.round(a.rgb[trim] * 0.45 + np.float32([255, 199, 104]) * 0.55)
    # A small dark mark on the pin is intentional (eyes and mouth).
    pin = (a.tag == ORNAMENT) & (y > 1.75)
    cam = json.loads((OUT / "refs/pin/camera.json").read_text())
    proj = np.array(cam["worldToPixelDepth"])
    uv = a.xyz[pin] @ proj[:, :3].T + proj[:, 3]
    px = sample(read(OUT / "refs/pin/aligned.png"), uv[:, :2])
    mid = ((uv[:, 0] - 810) / 125) ** 2 + ((uv[:, 1] - 752) / 103) ** 2 < 1
    # Restrict to printed marks, keeping the ivory rim and ears.
    dark = mid & (px[:, 0] < 171) & (px[:, 1] < 143)
    a.rgb.reshape(-1, 3)[np.flatnonzero(pin)[dark]] = px[dark]
    a.dilate()
