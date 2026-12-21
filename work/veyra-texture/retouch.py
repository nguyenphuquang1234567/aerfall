"""Final local cleanup of the side seams, with the thin floating locks moved out of view."""

from veyra import Cam, View, HAIR, OUT
from sheets import sheet
from asset import write, read, report
from generate import verify_job, generate, job_image
from fuse import register
from portrait import ramp, sample
import numpy as np
import cv2 as cv


def crops(m):
    cams = [
        Cam("silk" + str(i), angle, 3, 1280, 1280, 0.475, (sign * 0.144, 1.46, -0.086))
        for i, (angle, sign) in enumerate([(-126, -1), (126, 1), (-27, -1), (27, 1)])
    ]
    show = np.isin(m.part, [3, 5, 6, 8, 9, 22, 23])
    return cams, show


def region(a):
    x, y, z = np.moveaxis(a.xyz, -1, 0)
    return (
        (a.tag == HAIR) & np.isin(a.m.part[a.ids], [3, 5]) & (abs(x) > 0.088) & (y > 1.285) & (y < 1.65)
    )


def guide(a):
    cams, show = crops(a.m)
    target = region(a)
    # Mark diagnosed cuts even when a camera scored well at those points.
    old = a.q[target]
    a.q[target] = np.minimum(0.42, old)
    refs = sheet(a, "silk", cams, 2, allow=show)
    a.q[target] = old
    return refs + [OUT / "jobs/lengths-preview.png"]


PROMPT = """Local correction of four tight crops of a silver-lavender anime hair material. Image 1 is the target 2x2 crop grid. Retouch in place with exact registration, KEEP the exact same cropped sections, scale, gray background, precise edges of every shape including where they exit the frame. Top row back left and back right, lower row front left and front right. The floating locks, fringe, face, hat and body are intentionally hidden, do not add them. Image 2 shows geometry. Image 3 is a repair map, white means leave alone, gray on the object means repair, black is background, never draw this mask. Image 4 shows color and design only. Turn the broken/pixelated painted fragments into single, continuous, elegant curving cel-color ribbons with slim tapered ends, long flowing strand accents, no patches or disconnected highlights. Keep large calm areas of pearly white-silver with pale wisteria. Preserve the muted lavender inside. Match the continuous original lock boundaries with restrained lilac shading and very fine sweeping lines. Clean exquisite Japanese anime game hair albedo. NO black/dark contours or shadows, no skin, no clothing or objects. No lighting, no text or frames. Output only image 1 retouched at exact original alignment."""


def refine(a, online=False):
    if online and not (OUT / "jobs/silk.receipt.json").exists():
        generate("silk", PROMPT, guide(a), "1:1", "4K")
    else:
        verify_job("silk")
    src = read(OUT / "sheets/silk/layout.png")
    img = read(job_image("silk"))
    cams, show = crops(a.m)
    zone = region(a)
    points = a.xyz[zone]
    ns = a.norm[zone]
    x, y, z = points.T
    scope = ramp(abs(x), 0.09, 0.133) * ramp(y, 1.29, 1.358) * ramp(y, 1.647, 1.58)
    scope *= ramp(z, 0.102, 0.036)
    winner = np.zeros_like(x)
    source = np.zeros_like(a.owner[zone])
    ink = a.rgb[zone].astype("f")
    samples = ink.copy()
    for i, c in enumerate(cams):

        def tile(im):
            h, w = np.array(im.shape[:2]) // 2
            row, col = divmod(i, 2)
            return im[row * h : row * h + h, col * w : col * w + w]

        v = View(a.m, c, show)
        r, conf = register(tile(src), tile(img), v.visible, OUT / "refs" / c.name, allow_identity=True)
        if i < 2:
            remove_duplicate_locks(a.m, c, r, v, show, conf)
        coords = c.project(points)
        u = np.rint(coords[:, 0]).astype(int).clip(0, c.w - 1)
        t = np.rint(coords[:, 1]).astype(int).clip(0, c.h - 1)
        front = ns @ c.axes()[2]
        # The exposed reverse side of the inner panel is visible only from the front.
        front = np.where(a.m.part[a.ids[zone]] == 3, -front, front)
        plane = ~((cv.dilate(v.depth, None) - cv.erode(v.depth, None)) > 0.008)
        margin = cv.distanceTransform((v.visible & plane).astype("uint8"), cv.DIST_L2, 5)
        weight = scope * ramp(front, 0.21, 0.58) * ramp(margin[t, u], 2, 9)
        weight *= ramp(abs(v.depth[t, u] - coords[:, 2]), 0.0022, 0.00052)
        weight *= ramp(np.minimum.reduce([u, t, c.w - 1 - u, c.h - 1 - t]), 0, 96)
        weight *= ramp(conf[t, u], 0.2, 0.79)
        pixels = sample(r, coords[:, :2], cv.INTER_CUBIC).astype("f")
        red, green, blue = pixels.T
        weight *= ramp(green, 114, 169) * ramp(blue - red, -8, 2) * ramp(blue - green, -3, 6)
        take = weight > winner
        winner[take] = weight[take]
        samples[take] = pixels[take]
        source[take] = i + 34
    a.rgb[zone] = np.round(ink + (samples - ink) * winner[:, None]).clip(0, 255).astype("uint8")
    active = winner > 0.5
    a.q[zone] = np.maximum(a.q[zone], winner)
    a.owner[zone] = np.where(active, source, a.owner[zone])
    print("side restoration", active.sum(), "of", len(ink))
    report(OUT / "side-repair.json", {"eligible": len(ink), "updated": int(active.sum())})
    a.dilate()


def remove_duplicate_locks(m, c, r, v, show, conf):
    # In the oblique plates Gemini restated the floating lock from the style
    # guide. Use the real geometry to mask it and bridge along the strand flow.
    actual = View(m, c, show | (m.part == 7) | (m.part == 14))
    layer = actual.visible & (m.part[actual.ids] == 7)
    layer = cv.dilate(layer.astype("uint8"), np.ones((49, 23), "uint8"), anchor=(11, 36)).astype(bool)
    center = actual.visible & (m.part[actual.ids] == 14)
    center = cv.dilate(center.astype("uint8"), np.ones((107, 187), "uint8")).astype(bool)
    conf[center] = 0
    margin = cv.distanceTransform(v.visible.astype("uint8"), cv.DIST_L2, 5)
    anchors = (~layer) & (margin >= 5) & (r[:, :, 1] > 135)
    rows = np.arange(c.h)[:, None]
    up = np.maximum.accumulate(np.where(anchors, rows, -1), axis=0)
    down = np.minimum.accumulate(np.where(anchors, rows, c.h)[::-1], axis=0)[::-1]
    gap = down - up
    valid = layer & (up >= 0) & (down < c.h) & (gap < 240)
    yy, xx = np.where(valid)
    start = up[yy, xx]
    end = down[yy, xx]
    t = (yy - start) / (end - start)
    ink = r[start, xx].astype("f")
    r[yy, xx] = np.round(ink + (r[end, xx] - ink) * t[:, None]).astype("uint8")
    conf[layer & ~valid] = 0
    write(OUT / "refs" / c.name / "reconciled.png", r)
