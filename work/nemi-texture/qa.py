"""Matched-cam renders. Metrics point the reviewer to problems, never decide beauty."""

import cv2 as cv
import numpy as np
from asset import OUT, report, thumb, write
from nemi import EYE, HAIR, SKIN
from raster import Cam, View


def review(a):
    cameras = [
        Cam("body" + str(yaw), yaw, 0, 1960, 2400, 2.084, (0, 0.992, 0))
        for yaw in [0, 45, 90, 138, 180, -138, -90, -45]
    ]
    cameras += [
        Cam("face" + str(yaw), yaw, 0, 1800, 1550, 0.318, (0, 1.618, 0.068))
        for yaw in [0, 36, -36, 68, -68]
    ]
    root = OUT / "compare"
    dest = OUT / "release"
    overview = []
    faces = []
    stats = []
    for c in cameras:
        head = c.name.startswith("face")
        v = View(a.m, c)
        sem = v.paint(a.sem, 0, cv.INTER_NEAREST)
        src = v.paint(a.owner, 0, cv.INTER_NEAREST)
        occluded = v.visible & (src == 0)
        bg = (94, 104, 129)
        before = v.paint(a.m.tex, bg)
        after = v.paint(a.rgb, bg)
        # No lighting here. These are matched albedo plates for judging baked shadows.
        r, g, b = cv.split(after.astype(np.int16))
        skin = (sem == SKIN) & (v.visible)
        hair = (sem == HAIR) & (v.visible)
        eye = (sem == EYE) & v.visible
        leak = (
            (skin & ((g > r + 7) | (b > r + 28)))
            | (hair & (r > g + 17))
            | (eye & (g > r + 18) & (g > b + 28))
        )
        # Ignore the one-pixel filtered border between two material IDs.
        inner = cv.erode(sem, np.ones((3, 3), "uint8")) == cv.dilate(sem, np.ones((3, 3), "uint8"))
        leak &= inner
        check = np.zeros_like(sem)
        check[occluded] = 80
        check[leak] = 255
        write(root / (c.name + "-inspect.png"), check)
        stats.append(
            {
                "camera": c.dump(),
                "visible": int(v.visible.sum()),
                "withoutSource": int(occluded.sum()),
                "possibleColorLeaks": int(leak.sum()),
                "unassignedLabels": int(((sem == 0) & v.visible).sum()),
            }
        )
        size = c.w // 2
        pair = np.hstack([thumb(x, size) for x in (before, after)])
        write(root / (c.name + ".png"), pair)
        if c.name == "body0":
            write(dest / "T-pose.png", pair)
        if c.name == "face0":
            write(dest / "Face.png", pair)
        if head:
            faces.append(thumb(after, 520))
        else:
            overview.append(thumb(after, 486))
        del v
    write(dest / "Turnaround.png", np.vstack([np.hstack(overview[:4]), np.hstack(overview[4:])]))
    write(dest / "Face-angles.png", np.hstack([faces[i] for i in [4, 2, 0, 1, 3]]))
    report(root / "inspection.json", stats)
