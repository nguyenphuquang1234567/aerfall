"""Measure the new painted plates only where the sampled lock is visible."""

import cv2 as cv
import numpy as np
from hair_guides import OUT, cams, job_image, model, verify_job
from hair_guides import region as control
from hair_surface import Surface, step
from princess import read, report
from raster import draw

JOBS = ("silkFringe", "silkCap", "silkWaves", "silkInside", "silkTemples")


def align(ref, ink):
    # Subpixel boundary registration on signed distance fields. Bound the
    # displacement so an invented contour can't pull the next lock over.
    def sdf(mask):
        a = cv.resize(mask.astype("f"), (512, 512), interpolation=cv.INTER_AREA)
        b = np.uint8(a > 0.5)
        sd = cv.distanceTransform(b, cv.DIST_L2, 5) - cv.distanceTransform(
            1 - b, cv.DIST_L2, 5
        )
        return np.uint8(np.clip(128 + sd * 12, 0, 255))

    flow = cv.calcOpticalFlowFarneback(
        sdf(ref), sdf(ink), None, 0.5, 3, 31, 4, 7, 1.55, 0
    )
    flow = cv.GaussianBlur(flow, (0, 0), 4)
    mag = np.linalg.norm(flow, axis=2, keepdims=True)
    scale = ref.shape[0] / 512
    gain = scale * np.minimum(1, 2.6 / mag.clip(0.001))
    xy = cv.resize(flow * gain, ref.shape, interpolation=cv.INTER_CUBIC)
    xy[..., 0] += np.arange(ref.shape[0], dtype="f")
    xy[..., 1] += np.arange(ref.shape[0], dtype="f")[:, None]
    return xy


def plate(s, cam, raw, allow, zone):
    n = cam.h
    _, _, d = draw(cam.project(s.m.xyz), s.m.tri, n, n, allow)
    fg = d > -1
    red, green, blue = raw.transpose(2, 0, 1).astype("f")
    ink = (red > 135) & (green > 75) & (red - blue > 34) & (green - blue > 10)
    ink = cv.morphologyEx(ink.astype("uint8"), cv.MORPH_CLOSE, np.ones((7, 7), "uint8"))
    uv = align(fg, ink)

    def reg(img, mode=cv.INTER_LINEAR):
        return cv.remap(img, uv, None, mode)

    solid = reg(ink, cv.INTER_NEAREST) > 0
    iou = np.sum(solid & fg) / np.sum(solid | fg)
    # No projection from a dark keyline along a picture-space silhouette.
    # Retain the broad planes and the crisp, light cel accents in the paint.
    base = cv.morphologyEx(
        green, cv.MORPH_CLOSE, cv.getStructuringElement(cv.MORPH_ELLIPSE, (9, 9))
    )
    green = reg(cv.GaussianBlur(np.maximum(green, base - 11), (0, 0), 1.13))
    strong = (cv.dilate(d, None) - cv.erode(d, None)) > max(0.0037, cam.height / n * 8)
    solid[:7] = solid[-7:] = False
    solid[:, :7] = solid[:, -7:] = False
    clear = cv.distanceTransform(np.uint8(solid & fg & ~strong), cv.DIST_L2, 5)
    axis = cam.axes()[2]
    nz = s.n @ axis
    px, py, pz = cam.project(s.p).T
    ids = np.flatnonzero(
        zone & (nz > 0.14) & (px >= 1) & (px < n - 2) & (py >= 1) & (py < n - 2)
    )
    i, j = np.rint(px[ids]).astype("i"), np.rint(py[ids]).astype("i")
    close = abs(pz[ids] - d[j, i]) < (cam.height / n) * (0.85 + 0.72 / nz[ids])
    ids = ids[close]
    i, j = i[close], j[close]
    edge = step(1, 14, clear[j, i])
    ss = nz[ids]
    quality = edge * step(0.17, 0.56, ss) * np.maximum(0.01, ss)
    # Bilinear sampling at floating point centres, after depth testing.
    x, y = px[ids], py[ids]
    i, j = x.astype("i"), y.astype("i")
    dx, dy = x - i, y - j
    tint = ((1 - dx) * green[j, i] + dx * green[j, i + 1]) * (1 - dy) + (
        (1 - dx) * green[j + 1, i] + dx * green[j + 1, i + 1]
    ) * dy
    keep = (quality > 0.001) & (tint > 80)
    return ids[keep], tint[keep], quality[keep], float(iou)


def capture(s):
    data = {"mask": s.mask}
    records = {}
    for name in JOBS:
        rec = verify_job(name)
        image = read(job_image(name))
        n = 1024 if name == "silkTemples" else 2048
        assert image.shape == (2 * n, 2 * n, 3)
        pieces = [p.copy() for row in np.vsplit(image, 2) for p in np.hsplit(row, 2)]
        bangs = name == "silkFringe"
        region = control(s.m, name)
        zone = s.bangs if bangs else ~s.bangs
        if name == "silkTemples":
            zone = zone & region[s.face]
        if name == "silkCap":
            zone = zone & (s.p[:, 1] > 0.59)
        stats = []
        for i, (c, panel) in enumerate(zip(cams(name, n), pieces)):
            ix, g, q, iou = plate(s, c, panel, region, zone)
            print(name, i, len(ix), round(iou, 4))
            stats.append({"iou": round(iou, 5), "samples": len(ix), "camera": c.dump()})
            k = name + str(i)
            data[k + "i"] = ix.astype("i")
            data[k + "g"] = g.astype("f")
            data[k + "q"] = q.astype("f")
        records[name] = {
            "model": rec["model"],
            "responseId": rec["responseId"],
            "sha256": rec["sha256"],
            "panels": stats,
        }
    np.savez(OUT / "observations.npz", **data)
    report(OUT / "plates.json", records)


if __name__ == "__main__":
    capture(Surface(model()))
