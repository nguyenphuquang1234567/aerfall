from geometry import *

a = np.load(D / "bake/geom.npz")
p, uv, t, lab = (a[key] for key in "p uv t lab".split())
q = p[t]
n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
n /= np.maximum(np.linalg.norm(n, axis=1)[:, None], 1e-12)
chart = np.fromfile(D / "bake/charts.bin", "i4")


def line(x, y, z=0, dr=2):
    a, b = [i for i in range(3) if i != dr]
    pt = np.array([x, y, z]) / 1000
    r = q[:, :, a]
    s = q[:, :, b]
    dx, dy = pt[a] - r[:, 0], pt[b] - s[:, 0]
    a, b = r[:, 1] - r[:, 0], r[:, 2] - r[:, 0]
    c, d = s[:, 1] - s[:, 0], s[:, 2] - s[:, 0]
    det = a * d - b * c
    u = (dx * d - dy * b) / np.where(det == 0, np.nan, det)
    v = (dy * a - dx * c) / np.where(det == 0, np.nan, det)
    tr = np.where((u >= 0) & (v >= 0) & (u + v <= 1))[0]
    dep = (
        (1 - u[tr] - v[tr]) * q[tr, 0, dr] + u[tr] * q[tr, 1, dr] + v[tr] * q[tr, 2, dr]
    )
    ix = dep.argsort()[::-1]
    print(
        "%4d %4d %4d |" % (x, y, z),
        " ".join(
            f"{int(lab[t[i, 0]])}:{int(chart[i])}({k * 1000:.1f},{n[i, dr]:.1f})"
            for i, k in zip(tr[ix], dep[ix])
        ),
    )


if __name__ == "__main__":
    for y in [-240, -155, -55, 0, 70]:
        for x in [0.5, 25, 66, 86, 115, 142, 170, 195]:
            line(x, y)
    for x in [21, 61, 83, 125, 168]:
        for z in [-100, 1, 70]:
            line(x, 0, z, 1)
    for y in [280, 290, 310, 314, 320, 328, 335, 345, 356]:
        line(26, y)
