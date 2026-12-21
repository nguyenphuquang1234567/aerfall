"""Reconcile view boundaries on the bind surface, keeping fine original design marks."""

from veyra import OUT, HAIR, FRINGE, HAT, BOW, TRIM, METAL, CLOTH, GEM, SKIN, TIGHTS, BOOT, View
import cv2 as cv
import numpy as np
from asset import read, report, write
from hair import sample_field
from portrait import ramp
from consolidate import seam_pairs
from fuse import project
from pipeline import plans


def reverse_shell(a):
    # Part 3 is a second curtain underneath the outer hair. Its normals point
    # into the neighbouring curtain. Test the other side only in remaining gaps.
    m = a.m
    inside = m.part == 3
    open_uv = (a.owner == 0) & a.used & inside[a.ids]
    reverse = -a.norm
    lock = ~open_uv
    eligible = np.arange(256) == HAIR
    updates = []
    for i, (name, cams, _, show, *rest) in enumerate(plans(m)):
        if name not in ("lengths", "curls"):
            continue
        for k, c in enumerate(cams):
            if abs(c.yaw) > 85:
                continue
            v = View(m, c, show)
            folder = OUT / "refs" / c.name
            sem = cv.imread(str(folder / "semantic.png"), 0)
            img = read(folder / "aligned.png")
            quality = cv.imread(str(folder / "flow-quality.png"), 0).astype("f") / 255
            mask = (sem == HAIR) & inside[v.ids] & m.gate(sem, img)
            quality[~mask] = 0
            edge = np.minimum(1, cv.distanceTransform(mask.astype("uint8"), cv.DIST_L2, 5) * 0.22)
            stats = project(
                a.xyz,
                reverse,
                a.ids,
                a.rgb,
                a.q,
                a.owner,
                lock,
                a.sem,
                inside,
                c.matrix(),
                v.ids,
                v.depth,
                sem,
                img,
                quality,
                edge,
                2 + 4 * i + k,
                0.82,
                eligible,
            )
            updates.append(dict(view=c.name, written=stats[-1]))
    print("inner hair", updates)
    report(OUT / "reverse.json", dict(views=updates, filled=int((open_uv & (a.owner != 0)).sum())))


def coverage(a):
    edge = cv.dilate(a.owner, None) != cv.erode(a.owner, None)
    return cv.distanceTransform((~edge & (a.owner != 0)).astype("uint8"), cv.DIST_L2, 5)


def u8(c):
    return np.rint(c).clip(0, 255).astype("uint8")


def silver(a, base, width):
    # Keep outer silk and the softer lavender inner curtain separate even at
    # interpenetrations. Use an interpolated dye only for weak observations.
    part = a.m.part[a.ids]
    for sel, cell in [
        ((a.tag == FRINGE), 0.00175),
        ((a.tag == HAIR) & (part != 3), 0.004),
        ((a.tag == HAIR) & (part == 3), 0.004),
    ]:
        p = a.xyz[sel]
        old = base[sel].astype("f")
        obs = a.rgb[sel].astype("f")
        q = a.q[sel]
        g = obs[:, 1]
        inside = part[sel][0] == 3
        threshold = 144 if inside else 161
        support = ramp(g, threshold, threshold + 27) * ramp(q, 0.1, 0.64)
        if not np.any(support > 0.2):
            raise ValueError("Missing hair material")
        dye, density = sample_field(p, obs, support, cell)
        fallback = np.median(obs[support > 0.27], axis=0).astype("f")
        # Preserve lower value pockets between the overlapping scrolls.
        prior = fallback + (old - fallback) * ramp(old[:, 1], 128, 174)[:, None] * 0.63
        dye = prior + (dye - prior) * ramp(density, 0.003, 0.18)[:, None]
        interior = ramp(width[sel], 0.1, 4) * ramp(q, 0.15, 0.57)
        # Never extend a silhouette line along a hidden strand or across a
        # winner boundary. Fine lavender ink survives on supported interiors.
        light = ramp(g, threshold - 2, threshold + 33)
        retain = interior + (1 - interior) * light * ramp(q, 0.15, 0.59) * 0.58
        retain *= ramp(g, 110, 138) + 0.28 * (1 - ramp(g, 110, 138))
        retain *= 1.0 - ramp(p[:, 1], 1.19, 1.06) * ramp(g, 164, 125) * 0.7
        result = dye + (obs - dye) * retain[:, None]
        if inside:
            # The inner surface is softly shaded. Suppress isolated fragments
            # of the back-view seam and discontinuous strokes against skin.
            result = dye + (result - dye) * ramp(g, 135, 174)[:, None]
        else:
            # Preserve the original artist's tapered lilac edge where it
            # coincides with the same mesh outline. Do not dilate the line.
            outline = ramp(old[:, 1], 177, 98) * (0.35 + 0.23 * ramp(p[:, 1], 1.28, 1.57))
            outline *= ramp(p[:, 1], 1.005, 1.105)
            accent = np.maximum(old, np.float32([141, 119, 152]))
            result += (np.minimum(accent, result) - result) * outline[:, None]
            result += np.clip((result[:, 1:2] - 225) * 0.105, -6, 1)
        a.rgb[sel] = u8(result)
    a.dilate()


def costume(a, base, width):
    # Keep original edges of inlaid trim, especially the two moons, laces and
    # lining. On the cloth blend a bounded color correction over the old folds.
    for label in (CLOTH, HAT, BOW, SKIN, TIGHTS, BOOT, TRIM, GEM, METAL):
        selected = a.sem == label
        if not selected.any():
            continue
        observed = a.rgb[selected].astype("f")
        old = base[selected].astype("f")
        q = a.q[selected]
        diff = observed - old
        strong = q > 0.68
        if not strong.any():
            continue
        offset = np.median(diff[strong][::5], axis=0).astype("f").clip(-8, 8)
        seam = ramp(width[selected], 0, 7)
        strength = ramp(q, 0.18, 0.73) * (0.22 + 0.78 * seam)
        # High contrast transitions with unmatched edge geometry are unreliable.
        d = np.max(np.abs(diff - offset), axis=1)
        strength *= 1 - 0.82 * ramp(d, 22, 55)
        if label in (CLOTH, HAT, BOOT, TIGHTS):
            strength *= 0.78
            offset *= 0.7
        if label in (TRIM, METAL, GEM):
            strength *= 0.60
            offset *= 0.42
        if label == HAT:
            # Shadows of the hanging bow must not become a second ribbon.
            strength *= 0.54
        a.rgb[selected] = u8(old + offset + (diff - offset) * strength[:, None])


def finish(a):
    original = cv.resize(a.m.tex, (a.size, a.size), interpolation=cv.INTER_CUBIC)
    face = a.rgb[a.protected].copy()
    reverse_shell(a)
    width = coverage(a)
    silver(a, original, width)
    costume(a, original, width)
    registered_strands(a)
    neck(a)
    u, v = seam_pairs(a)
    rgb = a.rgb.reshape(-1, 3)
    q = a.q.ravel()
    d = np.abs(rgb[u].astype("f") - rgb[v]).mean(axis=1)
    for src, dst in [(u, v), (v, u)]:
        ok = (q[dst] < 0.76) & (q[dst] <= q[src]) & ~a.protected.ravel()[dst] & (d < 36)
        k = dst[ok]
        rgb[k] = u8(rgb[k] * 0.55 + rgb[src[ok]] * 0.45)
    assert np.array_equal(a.rgb[a.protected], face)
    a.dilate()
    write(OUT / "views.png", a.owner)
    write(OUT / "quality.png", u8(a.q * 255))
    report(
        OUT / "seams.json",
        dict(
            pairs=len(d),
            meanBefore=float(d.mean()),
            meanAfter=float(np.abs(rgb[u].astype("f") - rgb[v]).mean()),
        ),
    )


def registered_strands(a):
    """Restore ink where a near-white highlight punctured the lavender mask."""
    from portrait import sample

    m = a.m
    stages = plans(m)
    for job, index, charts in [
        (1, 0, [192, 213, 85, 201]),
        (2, 0, [27]),
        (2, 1, [128, 157, 85, 201]),
        (2, 2, [128, 157, 85, 201]),
    ]:
        _, cams, _, show, *_ = stages[job]
        c = cams[index]
        v = View(m, c, show)
        image = read(OUT / "refs" / c.name / "aligned.png")
        region = np.isin(m.chart[v.ids], charts) & v.visible
        # Exclude outlines at overlaps even when both surfaces are HAIR.
        edge = cv.dilate(v.depth, None) - cv.erode(v.depth, None) > 0.012
        valid = region & ~edge
        distance = cv.distanceTransform(valid.astype("uint8"), cv.DIST_L2, 5)
        texels = a.used & np.isin(m.chart[a.ids], charts)
        p = a.xyz[texels]
        hit = c.project(p)
        ix = np.rint(hit[:, 0]).astype(int).clip(0, c.w - 1)
        iy = np.rint(hit[:, 1]).astype(int).clip(0, c.h - 1)
        q = a.norm[texels] @ c.axes()[2]
        weight = ramp(q, 0.26, 0.72) * ramp(distance[iy, ix], 0.7, 5)
        weight *= ramp(np.abs(hit[:, 2] - v.depth[iy, ix]), 0.003, 0.00075)
        weight *= ramp(np.minimum.reduce([ix, iy, c.w - 1 - ix, c.h - 1 - iy]), 0, 40)
        if index in (1, 2):
            weight *= ramp(np.abs(a.norm[texels][:, 2]), 0.63, 0.31)
        if job == 2 and index == 0:
            weight *= ramp(p[:, 1], 1.69, 1.59)
        color = sample(image, hit[:, :2], cv.INTER_CUBIC).astype("f")
        r, g, b = color.T
        weight *= ramp(g, 74, 95) * ramp(b - r, -8, 1)
        weight *= ramp(b - g, -2, 5)
        # Roll the darkest fragments of crossing contours into the lilac
        # ink range. This preserves hue and avoids gaps in narrow strokes.
        color += (5 * np.logaddexp(0, (116 - g) / 5))[:, None]
        prev = a.rgb[texels].astype("f")
        a.rgb[texels] = u8(prev + (color - prev) * weight[:, None])
        source = 2 + job * 4 + index
        a.owner[texels] = np.where(weight > 0.52, source, a.owner[texels])
        a.q[texels] = np.maximum(a.q[texels], weight)


def neck(a):
    # Small neck charts contain a black silhouette of the former jaw. Keep
    # the hidden collar itself. Relight only the short strip of visible skin.
    sel = a.used & np.isin(a.m.chart[a.ids], [102, 172])
    x, y, z = a.xyz[sel].T
    width = ramp(z, 0.018, 0.03) * ramp(y, 1.525, 1.531)
    skin = np.float32([226, 182, 184]) + ramp(y, 1.55, 1.53)[:, None] * np.float32([10, 14, 11])
    old = a.rgb[sel].astype("f")
    a.rgb[sel] = u8(old + (skin - old) * width[:, None])
    a.sem[sel] = np.where(width > 0.5, SKIN, a.sem[sel])
