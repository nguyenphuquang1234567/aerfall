from princess import Cam, View, Model, OUT, thumb, write, clay
import numpy as np


def mane(m):
    x, y, z = m.xyz[m.tri].mean(1).T
    x = np.abs(x)
    take = (z < 0.016) & (y > 0.236) & (y < 0.707) & (x < 0.386)
    take |= (y > 0.103) & (y < 0.422) & (x > 0.182) & (x < 0.406) & (z < 0.061)
    take |= (y > 0.105) & (y < 0.692) & (x < 0.29) & (z < -0.132)
    take |= (y > 0.149) & (y < 0.435) & (x > 0.111) & (x < 0.265) & (z < -0.019)
    take |= (y > 0.25) & (y < 0.426) & (x > 0.125) & (x < 0.359) & (z < 0.060)
    take |= np.isin(
        m.chart,
        [
            21,
            1276,
            668,
            1062,
            569,
            523,
            950,
            677,
            625,
            151,
            1280,
            1523,
            1642,
            1530,
            71,
            7,
            1021,
            1660,
            1595,
        ],
    )
    take &= ~np.isin(m.chart, [745, 1010, 1087, 1880, 1876])
    return take


HAIR_CAMS = [
    Cam("length" + str(y), y, 0, 1280, 1280, 0.875, (0, 0.398, -0.028))
    for y in [0, 180, 49, -49]
]


def masked(m):
    take = mane(m)
    imgs = []
    for cam in HAIR_CAMS:
        v = View(m, cam, take)
        imgs.append(clay(v))
    return np.vstack([np.hstack(imgs[:2]), np.hstack(imgs[2:])])


if __name__ == "__main__":
    m = Model().parts()
    c = masked(m)
    write(OUT / "refs/tresses.png", c)
    write(OUT / "tress.png", thumb(c, 810))


def scope(a):
    passed = mane(a.m)
    return a.used & passed[a.ids]


def review(a, name):
    pick = scope(a)
    a.dilate()
    vel = a.rgb.copy()
    vel[pick] = np.uint8(vel[pick] * np.float32([0.14, 0.95, 0.91]))
    for y in [20, 74, 141]:
        c = Cam("mask", y, 0, 890, 810, 0.79, (0, 0.39, -0.02))
        v = View(a.m, c)
        write(OUT / f"{name}-{y}.png", thumb(v.paint(vel, (49, 43, 55)), 580))


def restore_gold(a):
    from scipy.spatial import cKDTree

    zone = scope(a)
    x, y, z = a.xyz.transpose(2, 0, 1)
    # Keep the dress, pendant and bow boundary outside this pass.
    zone &= (
        ((y > 0.296) & (y < 0.578))
        | ((y > 0.25) & (y < 0.62) & (np.abs(x) > 0.168) & (z < 0))
        | np.isin(
            a.m.chart[a.ids],
            [
                21,
                1276,
                668,
                1062,
                569,
                523,
                950,
                677,
                625,
                151,
                1280,
                1523,
                1642,
                1530,
                71,
                7,
                1021,
                1660,
            ],
        )
    )
    zone &= (y < 0.60) | ((np.abs(x) < 0.132) & (z < 0.068))
    c = a.rgb[zone].astype("f")
    pos = a.xyz[zone] * 1000
    norm = a.norm[zone]
    q = a.q[zone]
    x, y, z = pos.T
    R, G, B = c.T
    inner = (z < 68) & (norm[:, 2] > -0.55) & (y > 330) & (y < 570)
    below = inner & (R < 177) & (G < 125) & (y > 405) & (y < 511) & (np.abs(x) > 105)
    bad = (R < 131) | (G - B < 2) | ((G - B < 13) & (R < 218)) | below
    clean = (R > 157) & (G - B > 14) & (G > 98) & (q > 0.26) & ~bad
    pts = np.column_stack((pos, norm * 2.7))
    pool = np.where(clean)[0][::3]
    dist, ind = cKDTree(pts[pool]).query(pts[bad], k=12, workers=4)
    w = 1 / (dist + 0.15) ** 2
    avg = (c[pool][ind] * w[:, :, None]).sum(1) / w.sum(1)[:, None]
    fade = np.clip((dist[:, 0] - 1.2) / 4, 0, 1)
    # Occluded streaks are replaced from the same nearby golden lock.
    val = avg + (np.array([228, 170, 116]) - avg) * fade[:, None] * 0.3
    c[bad] = val
    print("occlusion cleanup", int(bad.sum()), "of", len(c))
    a.rgb[zone] = np.uint8(np.clip(np.rint(c), 0, 255))
