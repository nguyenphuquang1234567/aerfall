"""Project only depth-tested texels. Each surface sample has one owner."""

from princess import Model, View, Cam, read, write, thumb, OUT, job_image
from paint import HEAD, KEY, FACE_CHARTS
from layout import unwrap
from atlas import Atlas
from numba import njit
import cv2 as cv
import numpy as np


def prepare():
    m = unwrap(Model().parts())
    m.tex = np.full((4, 4, 3), [211, 176, 162], np.uint8)
    m.tag = np.isin(m.chart, FACE_CHARTS).astype(np.uint8)
    a = Atlas(m)
    a.flat = np.flatnonzero(a.used).astype("i")
    print("active texels", len(a.flat))
    return a


@njit(cache=True)
def apply(
    indices,
    xyz,
    norm,
    face,
    colors,
    scores,
    owners,
    M,
    axis,
    sc,
    depth,
    edge,
    rgb,
    mask,
    src,
    factor,
):
    h, w = depth.shape
    fy, fx = len(rgb) / h, rgb.shape[1] / w
    count = 0
    for idx in indices:
        if owners[idx] == 3:
            continue
        x, y, z = xyz[idx]
        if src == 3 and not face[idx]:
            continue
        if src != 3 and face[idx]:
            continue
        if src == 4 and (y < 0.522 or (y < 0.575 and abs(x) > 0.132)):
            continue
        X = M[0, 0] * x + M[0, 1] * y + M[0, 2] * z + M[0, 3]
        Y = M[1, 0] * x + M[1, 1] * y + M[1, 2] * z + M[1, 3]
        if X < 0.5 or X > w - 1.5 or Y < 0.5 or Y > h - 1.5:
            continue
        cosine = (
            norm[idx, 0] * axis[0] + norm[idx, 1] * axis[1] + norm[idx, 2] * axis[2]
        )
        if cosine < 0.033:
            continue
        px = int(X + 0.5)
        py = int(Y + 0.5)
        d = M[2, 0] * x + M[2, 1] * y + M[2, 2] * z + M[2, 3]
        if abs(depth[py, px] - d) > sc * (0.85 + 0.74 / max(0.12, cosine)):
            continue
        xx = (X + 0.5) * fx - 0.5
        yy = (Y + 0.5) * fy - 0.5
        a = int(xx)
        b = int(yy)
        clearance = mask[int(yy + 0.5), int(xx + 0.5)]
        if clearance < 1.3:
            continue
        visibility = min(1.0, (edge[py, px] + 1) * 0.27, 0.14 + clearance * 0.19)
        score = cosine * factor * visibility
        if src == 4:
            score *= min(1.0, max(0.0, (y - 0.522) / 0.043))
        if score < scores[idx]:
            continue
        u = xx - a
        v = yy - b
        for k in range(3):
            colors[idx, k] = int(
                ((1 - u) * rgb[b, a, k] + u * rgb[b, a + 1, k]) * (1 - v)
                + ((1 - u) * rgb[b + 1, a, k] + u * rgb[b + 1, a + 1, k]) * v
                + 0.5
            )
        scores[idx] = score
        owners[idx] = src
        count += 1
    return count


def plate(rgb, c):
    # Outside is solid grey, exclude it and its JPEG fringe.
    gray = np.percentile(rgb[:20:3, ::3], 50)
    lo, hi = rgb.min(2), rgb.max(2)
    mask = ((hi > gray + 23) | (lo < gray - 22) | ((hi - lo) > 24)).astype("uint8")
    mask = cv.morphologyEx(mask, cv.MORPH_CLOSE, np.ones((3, 3), "uint8"))
    return cv.distanceTransform(mask, cv.DIST_L2, 5)


def layer(a, c, pic, source, factor=1, include=None, indices=None):
    v = View(a.m, c, include)
    depth = v.depth
    hard = (
        cv.dilate(depth, np.ones((3, 3), "uint8"))
        - cv.erode(depth, np.ones((3, 3), "uint8"))
    ) > max(0.008, 8 * c.height / c.h)
    edge = cv.distanceTransform((~hard & v.visible).astype("uint8"), cv.DIST_L2, 5)
    mask = plate(pic, c)
    n = apply(
        a.flat if indices is None else indices,
        a.xyz.reshape(-1, 3),
        a.norm.reshape(-1, 3),
        a.tag.ravel(),
        a.rgb.reshape(-1, 3),
        a.q.ravel(),
        a.owner.ravel(),
        c.matrix(),
        c.axes()[2],
        c.height / c.h,
        depth,
        edge,
        pic,
        mask,
        source,
        factor,
    )
    print(c.name, n)


def save(a, name):
    np.savez(OUT / (name + ".npz"), rgb=a.rgb, q=a.q, owner=a.owner)


def restore(a, name):
    with np.load(OUT / (name + ".npz")) as data:
        for k in data.files:
            getattr(a, k)[:] = data[k]
    return a


def initial(a):
    for j, (c, pic) in enumerate(zip(KEY, np.hsplit(read(job_image("key")), 2))):
        layer(a, c, pic.copy(), j + 1, 1.33)
    layer(a, HEAD, read(job_image("portrait")), 4, 2.05)
    skin(a)
    save(a, "base")


def see(a, folder, angles=(0, 46, 85, 135, 180), body=True, head=True):
    a.dilate()
    for y in angles:
        if body:
            c = Cam("qa", y, 0, 1020, 1170, 1.975, (0, 0, 0))
            write(OUT / folder / f"b{y}.png", View(a.m, c).paint(a.rgb, (47, 45, 57)))
        if head:
            c = Cam("qa", y, 0, 990, 990, 0.465, (0, 0.744, 0.085))
            write(OUT / folder / f"h{y}.png", View(a.m, c).paint(a.rgb, (47, 45, 57)))


def skin(a):
    ids = a.tag == 1
    p = a.xyz[ids]
    pt = HEAD.project(p)
    pic = read(job_image("skin"))

    def sample(img):
        return np.concatenate(
            [
                cv.remap(img, block[:, None, :2], None, cv.INTER_LINEAR)[:, 0]
                for block in np.array_split(pt, 100)
            ]
        )

    x = np.abs(p[:, 0])
    f = np.clip((p[:, 2] - 0.14) * 120, 0, 1) * np.clip((0.086 - x) * 140, 0, 1)
    wt = np.clip((sample(plate(pic, HEAD)) - 3) * 0.08, 0, 1) * f
    under = np.array([255, 234, 224]) - 0.4 * np.clip(
        (0.151 - p[:, 2, None]) * 1850, 0, 39
    ) * np.array([0.2, 1, 0.8])
    a.rgb[ids] = np.uint8(under + (sample(pic) - under) * wt[:, None])
    a.q[ids] = 5
    a.owner[ids] = 3


if __name__ == "__main__":
    a = prepare()
    initial(a)
    see(a, "first")
