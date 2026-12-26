"""Pose the Gentle head in Blender rest coordinates. All measurements in mm."""

import numpy as np


def ease(start, end, v):
    u = np.clip((v - start) / (end - start), 0, 1)
    return u * u * (3 - 2 * u)


def facial_keys(basis, part):
    # Measured rims of the two eye sockets on the 15K quad head, mirrored
    # across the bridge of the nose. The bases of the lashes are on the skin.
    X, Y, Z = basis.T
    x = np.abs(X)
    depth = -Y
    knots = [16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 44, 48, 52, 56, 60, 62, 64, 66, 68, 70, 74, 80, 84]
    top = np.interp(
        x,
        knots,
        [
            1511,
            1512,
            1515,
            1517.8,
            1519.8,
            1521.5,
            1522.7,
            1523.8,
            1525,
            1526.7,
            1527.8,
            1528.7,
            1528.7,
            1528.5,
            1528.3,
            1527.7,
            1527,
            1526,
            1524.8,
            1523.7,
            1522,
            1522,
            1524.8,
            1526,
        ],
    )
    bottom = np.interp(
        x,
        knots,
        [
            1511,
            1512,
            1510,
            1507.5,
            1505,
            1503.4,
            1502,
            1501,
            1500.7,
            1500.5,
            1500.6,
            1500.5,
            1500.7,
            1501.3,
            1502.6,
            1504.7,
            1506.6,
            1508.8,
            1511.7,
            1515,
            1519,
            1522,
            1524.8,
            1526,
        ],
    )
    iris = np.isin(part, [3, 4, 5, 10, 12])
    brow = np.isin(part, [1, 9])
    fold = np.isin(part, [2, 8])
    left = X > 0
    t = (x - 43) / 27
    line = 1507.9 + 6.45 * t * t + 2.4 * t
    target = np.minimum(np.maximum(line, bottom - 1.6), top + 0.55)
    # Slide each rim across the cornea. Keep the iris rigid until it is
    # fully occluded by the front of the lid.
    masks = (
        ((part == 0) | (part == 11) | fold | brow) * ease(43, 65, depth) * ease(13, 22, x) * ease(86, 75, x)
    )
    du = Z - top
    lift = target - bottom + 0.62
    lower = Z + lift * ease(1482, 1499, Z)
    edge = target - 0.82 + 0.51 * np.clip(du, 0, 8) + 0.215 * np.maximum(0, du - 8)
    upper = edge + (Z - edge) * ease(1542, 1550, Z)
    mix = ease(-1.5, 1.0, Z - (top + bottom) * 0.5)
    blinkZ = masks * ((upper - Z) * mix + (lower - Z) * (1 - mix))
    arc = 98.6 - 0.083 * x - 0.00275 * x * x
    blinkD = (
        masks
        * ease(1485, 1501, Z)
        * ease(1556, 1538, Z)
        * (np.maximum(0, arc - depth) * ease(73, 91, depth) + mix * 1.35)
    )
    # The fine crease is a separate strip. The same distribution on the
    # painted layer and the strip keeps their contours aligned.
    blinkD[fold] = 0.92

    def delta(xx=0, dd=0, zz=0):
        q = np.zeros_like(basis)
        q[:, 0] = xx
        q[:, 1] = -dd
        q[:, 2] = zz
        return q

    poses = {}
    for side, mask in [("Left", left), ("Right", ~left)]:
        poses["eyeBlink" + side] = delta(dd=blinkD * mask, zz=blinkZ * mask)
    # Look along the curvature of the eye. Depth compensation keeps iris,
    # catchlight and pupil seated together on the curved white.
    poses["lookRight"] = delta(iris * 5.7, -iris.astype(float) * np.sign(X) * 1.11)
    poses["lookUp"] = delta(dd=0.23 * iris, zz=iris * 4.0)
    # The colour atlas includes a brow-shaped shadow directly behind each brow.
    low = np.interp(x, [16, 25, 42, 57, 78], [1532, 1542, 1546, 1547, 1547])
    forehead = (
        (part == 0)
        * ease(52, 70, depth)
        * ease(12, 23, x)
        * ease(86, 72, x)
        * ease(low, 1551, Z)
        * ease(1586, 1558, Z)
    )
    brow = brow.astype(float) + forehead
    poses["browDown"] = delta(zz=brow * (-4.6 + 6.8 * t) + fold * (-1.8 + 1.8 * t))
    poses["browRaise"] = delta(zz=brow * (6.0 - 2.9 * t) + fold * (2.18 - 1.7 * t))
    poses["browSoft"] = delta(zz=brow * (-1.0 - 6.5 * t) + fold * (-0.2 - 1.81 * t))
    # The resting lip split is narrow. Move its corners with the surrounding
    # cheek and the inner mouth pieces instead of changing only the lip line.
    lips = ease(36, 13, x) * ease(1444, 1464, Z) * ease(1492, 1473, Z) * ease(61, 88, depth)
    rim = (x / 14) ** 1.55
    for side, mask in [("Left", left), ("Right", ~left)]:
        poses["mouthSmile" + side] = delta(xx=mask * lips * X * 0.25, zz=mask * lips * (rim * 4.8 - 0.1))
    poses["mouthFrown"] = delta(xx=-X * lips * 0.12, zz=lips * (0.55 - 3.9 * rim))
    sep = ease(1464.8, 1466.96, Z)
    jaw = lips * ease(14, 3, x) * (10.3 * sep - 8.1)
    poses["jawOpen"] = delta(xx=X * lips * 0.092, zz=jaw)
    return poses
