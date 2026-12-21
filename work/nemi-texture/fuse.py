"""Register views, visibility-test each UV sample, update a confidence/ownership atlas."""

import json

import cv2 as cv
import numpy as np
from asset import OUT, read, report, write
from generate import job_image
from nemi import (
    BAND,
    BOW,
    DRESS,
    HAIR,
    HAT,
    LINEN,
    ORNAMENT,
    SHOE,
    SKIN,
    TIGHTS,
    TRIM,
    region,
    semantics,
)
from numba import njit
from portrait import ramp
from raster import View


def register(reference, proposal, visible, d, *, allow_identity=False):
    h, w = reference.shape[:2]
    proposal = cv.resize(proposal, (w, h), interpolation=cv.INTER_AREA)
    scale = min(1, 1152 / max(h, w))

    def signal(rgb):
        # Preserve contrast of navy-on-black edges as well as very pale hair on skin.
        lum = cv.cvtColor(rgb, cv.COLOR_RGB2GRAY)
        small = cv.resize(lum, (round(w * scale), round(h * scale)), interpolation=cv.INTER_AREA)
        return cv.GaussianBlur(small, (5, 5), 0.95)

    ref, gen = signal(reference), signal(proposal)
    # Establish an affine fit using tracks that survive a reverse trip.
    corners = cv.goodFeaturesToTrack(ref, 2000, 0.0005, 7, blockSize=9)
    lk = {
        "winSize": (27, 27),
        "maxLevel": 3,
        "criteria": (cv.TERM_CRITERIA_COUNT | cv.TERM_CRITERIA_EPS, 30, 0.01),
    }
    if corners is None or len(corners) < 8:
        raise ValueError("Not enough landmarks")
    matched, status, e = cv.calcOpticalFlowPyrLK(ref, gen, corners, None, **lk)
    back, rstatus, _ = cv.calcOpticalFlowPyrLK(gen, ref, matched, None, **lk)
    x, y = corners[:, 0], matched[:, 0]
    good = (
        (status.ravel() == 1)
        & (rstatus.ravel() == 1)
        & (e.ravel() < 32)
        & (np.linalg.norm(back[:, 0] - x, axis=1) < 2.3)
        & (np.linalg.norm(y - x, axis=1) < 48)
    )
    x, y = x[good], y[good]
    if len(x) < 6:
        raise ValueError(f"Too few consistent tracks for {d}")
    A, _ok = cv.estimateAffinePartial2D(x, y, ransacReprojThreshold=4.0) if len(x) >= 6 else (None, None)
    if A is None or abs(A[0, 0] - 1) > 0.045 or abs(A[0, 1]) > 0.032 or max(abs(A[:, 2])) > 35:
        A = np.eye(2, 3, dtype="f")
    delta = y - (x @ A[:, :2].T + A[:, 2])
    keep = np.linalg.norm(delta, axis=1) < 13
    # Smooth only the displacement field. The neutral prior anchors empty areas.
    kernel = 36.0
    fy, fx = np.indices(ref.shape, dtype="f")
    basis = np.zeros((*ref.shape, 3), "f")
    for (px, py), vec in zip(x[keep], delta[keep]):
        basis[round(py), round(px)] = [vec[0], vec[1], 1]
    smooth = cv.GaussianBlur(basis, (0, 0), kernel)
    residual = smooth[:, :, :2] / (smooth[:, :, 2:] + 0.00012)
    grid = np.dstack([fx, fy])
    f = (grid @ A[:, :2].T + A[:, 2] - grid + residual).astype("f")
    err = np.clip(3.2 - 2000 * smooth[:, :, 2], 0.6, 3.2)

    def pixel_grid(hw):
        y, x = np.indices(hw, dtype="f")
        return np.dstack((x, y))

    flowpx = cv.resize(f, (w, h)) / scale
    norm = np.linalg.norm(flowpx, axis=2)
    limit = max(w, h) * 0.048
    warp = pixel_grid((h, w)) + flowpx * np.minimum(1, limit / np.maximum(norm, 1e-5))[:, :, None]
    aligned = cv.remap(proposal, warp, None, cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE)
    confidence = cv.resize(1.0 / (1 + (err / 7) ** 2), (w, h)) * (1 - ramp(norm, limit * 0.7, limit))
    # Penalize local distortion even in regions of low photometric error.
    xx = cv.Sobel(warp, cv.CV_32F, 1, 0, scale=0.125)
    yy = cv.Sobel(warp, cv.CV_32F, 0, 1, scale=0.125)
    jac = xx[:, :, 0] * yy[:, :, 1] - xx[:, :, 1] * yy[:, :, 0]
    confidence *= ramp(jac, 0.38, 0.81) * ramp(jac, 2.0, 1.22)

    def mae(rgb):
        return float(cv.absdiff(rgb, reference)[visible].mean())

    before, after = mae(proposal), mae(aligned)
    # A well registered sheet can be harmed by optical flow chasing newly inked lines.
    # Keep its camera coordinates only if the feature tracks also support identity.
    if allow_identity and before < 14 and after > before and np.percentile(norm[visible], 95) < 6:
        aligned = proposal
        after = before
        confidence *= 1 - ramp(norm, 2, 9)
        A = np.eye(2, 3, dtype="f")
        norm.fill(0)
    if after > before * 1.05 or after > 65:
        raise ValueError(f"{d}: reject misaligned tile ({before:.1f} -> {after:.1f})")
    report(
        d / "registration.json",
        {
            "tracks": len(x),
            "inliers": int(keep.sum()),
            "affine": A.tolist(),
            "beforeMAE": before,
            "afterMAE": after,
            "p95MotionPx": float(np.percentile(norm[visible], 95)),
            "meanFlowConfidence": float(confidence[visible].mean()),
        },
    )
    write(d / "aligned.png", aligned)
    write(d / "flow-quality.png", np.uint8(255 * confidence))
    return aligned, confidence.astype("f")


def material_gate(sem, c):
    """Independent target and source gates; ambiguous pixels defer to another camera."""
    r, g, b = cv.split(c.astype(np.int16))
    navy = (b >= r + 4) & (r < 85) & (g < 82) & (b < 136)
    return (
        (np.isin(sem, [DRESS, HAT]) & navy)
        | ((sem == SKIN) & (r > 191) & (r - g >= 5) & (b > 115))
        | ((sem == BAND) & (r > 148) & (r - g > 41) & (g > b + 22))
        | ((sem == ORNAMENT) & (r > 155) & (g > 112) & (r >= b))
        | ((sem == HAIR) & (g > 92) & (g >= r - 4) & (g >= b - 1) & (g - b < 41) & (g - r < 45))
        | ((sem == LINEN) & (r > 148) & (g > 122) & (b > 100) & (r >= b) & (r - g < 43) & (g - b < 41))
        | ((sem == TIGHTS) & (r < 90) & (g < 75) & (b < 116) & (b >= g))
        | ((sem == BOW) & (r > 100) & (r > g + 39) & (g > b + 8))
        | ((sem == TRIM) & (r > 164) & (g > 97) & (g > b + 24))
        | ((sem == SHOE) & (r >= g) & (r < 190) & (b < 108) & (r > b + 4))
    )


def masks(atlas):
    m = atlas.m
    sem = atlas.tag.copy()
    for start in range(0, atlas.size, 256):
        s = slice(start, start + 256)
        sem[s] = semantics(sem[s], atlas.xyz[s], m.tex[s])
    atlas.sem = sem
    write(OUT / "uv-semantic.png", m.palette[sem])
    write(OUT / "uv-labels.png", sem)


@njit(cache=True)
def project(
    xyz,
    norm,
    ids,
    tex,
    q,
    owner,
    lock,
    sem,
    allow,
    cam,
    viewIds,
    depth,
    regions,
    aligned,
    reg,
    edge,
    source,
    angleWeight,
    eligible,
):
    h, w = viewIds.shape
    updates = 0
    visible = 0
    rejected = 0
    for j in range(ids.shape[0]):
        for i in range(ids.shape[1]):
            tri = ids[j, i]
            if tri < 0 or not allow[tri] or lock[j, i] or q[j, i] >= 0.76:
                continue
            zone = sem[j, i]
            if not eligible[zone]:
                continue
            nx, ny, nz = norm[j, i]
            facing = cam[2, 0] * nx + cam[2, 1] * ny + cam[2, 2] * nz
            if facing < 0.13:
                continue
            x, y, z = xyz[j, i]
            a = cam[0, 0] * x + cam[0, 1] * y + cam[0, 2] * z + cam[0, 3]
            b = cam[1, 0] * x + cam[1, 1] * y + cam[1, 2] * z + cam[1, 3]
            u, v = round(a), round(b)
            if u < 1 or v < 1 or u >= w - 1 or v >= h - 1:
                continue
            d = cam[2, 0] * x + cam[2, 1] * y + cam[2, 2] * z + cam[2, 3]
            # Adjacent triangles are permitted only within a slope-scaled pixel footprint.
            diff = abs(depth[v, u] - d)
            tol = 0.0004 + 0.00098 / max(0.25, facing)
            same = viewIds[v, u] == tri
            if not same and diff > tol:
                continue
            visible += 1
            if zone != regions[v, u] or reg[v, u] < 0.035:
                rejected += 1
                continue
            weight = (
                (0.12 + 0.88 * facing)
                * angleWeight
                * (0.43 + 0.57 * reg[v, u])
                * (0.35 + 0.65 * edge[v, u])
            )
            if not same:
                weight *= 0.92
            weight = min(1.0, weight)
            prev = q[j, i]
            if weight < max(0.095, prev * 1.08):
                continue
            # Winner selection, except for a narrow confidence transition between
            # close colors. Never average edges from conflicting views.
            left, top = int(a), int(b)
            sx, sy = a - left, b - top
            c0, c1, c2 = 0.0, 0.0, 0.0
            total = 0.0
            for dy in range(2):
                for dx in range(2):
                    px, py = left + dx, top + dy
                    if (
                        regions[py, px] != zone
                        or reg[py, px] < 0.035
                        or abs(depth[py, px] - d) > 2 * tol
                    ):
                        continue
                    k = (sx if dx else 1 - sx) * (sy if dy else 1 - sy)
                    total += k
                    c0 += aligned[py, px, 0] * k
                    c1 += aligned[py, px, 1] * k
                    c2 += aligned[py, px, 2] * k
            if total < 0.15:
                continue
            rgb = (c0 / total, c1 / total, c2 / total)
            delta = 0.0
            for k in range(3):
                delta = max(delta, abs(rgb[k] - float(tex[j, i, k])))
            mix = 1.0
            if prev > 0.09 and delta < 19 and weight < prev + 0.22:
                mix = weight**2 / (prev**2 + weight**2)
            for k in range(3):
                tex[j, i, k] = round(rgb[k] * mix + float(tex[j, i, k]) * (1 - mix))
            q[j, i] = weight
            owner[j, i] = source
            updates += 1
    return visible, rejected, updates


def apply(atlas, name, cams, cols, source, allowed, allow=None, boost=1.0):
    m = atlas.m
    d = OUT / "sheets" / name
    layout = json.loads((d / "layout.json").read_text())
    assert (
        cols == layout["columns"]
        and json.loads(json.dumps([c.dump() for c in cams])) == layout["cameras"]
    )
    src = read(d / "layout.png")
    gen = read(job_image(name))
    eligible = np.isin(np.arange(256), allowed)
    if allow is None:
        allow = np.ones(len(m.tri), bool)
    summary = []
    for i, c in enumerate(cams):
        row, col = divmod(i, cols)
        rows = len(cams) // cols

        def cut(im, row=row, col=col, rows=rows):
            h, w = im.shape[:2]
            return im[row * h // rows : (row + 1) * h // rows, col * w // cols : (col + 1) * w // cols]

        v = View(m, c, allow)
        sub = OUT / "refs" / c.name
        sem = getattr(m, "region", region)(v)
        if not (sub / "camera.json").exists():
            v.export(sub, sem)
        if json.loads((sub / "camera.json").read_text()) != json.loads(json.dumps(c.dump())):
            raise ValueError("Conflicting camera in " + str(sub))
        aligned, conf = register(
            cut(src), cut(gen), v.visible, sub, allow_identity=getattr(m, "allow_identity", False)
        )
        mask = getattr(m, "gate", material_gate)(sem, aligned) & np.isin(sem, allowed)
        conf[~mask] = 0
        edge = cv.distanceTransform(mask.astype("uint8"), cv.DIST_L2, 5)
        edge = np.minimum(edge * 0.22, 1.0)
        write(sub / "eligible.png", mask.astype("uint8") * 255)
        stats = project(
            atlas.xyz,
            atlas.norm,
            atlas.ids,
            atlas.rgb,
            atlas.q,
            atlas.owner,
            atlas.protected,
            atlas.sem,
            allow,
            c.matrix(),
            v.ids,
            v.depth,
            sem,
            aligned,
            conf,
            edge,
            source + i,
            boost,
            eligible,
        )
        print(c.name, stats)
        summary.append(
            {
                "camera": c.name,
                "source": source + i,
                "tested": stats[0],
                "rejected": stats[1],
                "written": stats[2],
            }
        )
    report(d / "writes.json", summary)
    atlas.dilate()
    return summary


BODY = [SKIN, DRESS, LINEN, BOW, TRIM, SHOE, TIGHTS, HAT, BAND, ORNAMENT]
