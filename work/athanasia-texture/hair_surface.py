"""UV samples and a welded, hair-only surface graph. Never alter the actual mesh."""

import cv2 as cv
import numpy as np
from hair_guides import BANGS, OUT, Cam, model
from princess import digest
from raster import draw
from scipy import sparse


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True).clip(1e-7)


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def adjacency(xyz, t):
    a, b = t.ravel(), np.roll(t, 1, axis=1).ravel()
    d = np.linalg.norm(xyz[a] - xyz[b], axis=1)
    H = sparse.coo_matrix((1 / (0.002 + d), (a, b)), shape=(len(xyz),) * 2).tocsr()
    H = H + H.T
    S = sparse.diags(np.float32(1 / np.asarray(H.sum(axis=1)).ravel().clip(1e-7))) @ H
    return S.astype("f")


def diffuse(S, x, it):
    for _ in range(it):
        x = 0.4 * x + 0.6 * (S @ x)
    return x


def visibility(m, hair, p, n):
    # Estimate the thickness of the surrounding hair only. Shade valleys, not
    # the neighbouring jewels' or clothing's silhouettes.
    total = np.zeros(len(p), "f")
    weight = np.zeros_like(total)
    for k in range(58):
        cam = Cam(
            "ao",
            k * 137.507764,
            np.rad2deg(np.arcsin(2 * (k + 0.5) / 58 - 1)),
            736,
            736,
            1.23,
            (0, 0.46, -0.02),
        )
        dot = n @ cam.axes()[2]
        f = dot > 0.045
        pp = cam.project(p[f])
        ix, iy = np.rint(pp[:, :2]).astype("i").T
        d = draw(cam.project(m.xyz), m.tri, cam.w, cam.h, hair)[2][iy, ix] - pp[:, 2]
        dd = d - 0.0018 / dot[f]
        total[f] += dot[f] * step(0, 0.004, dd) * (1 - step(0.035, 0.125, dd))
        weight[f] += dot[f]
    return total / weight.clip(1)


def make(m, hair):
    # Rasterize both foreground and excluded charts in the final (earring-safe) atlas.
    v = np.column_stack([m.uv * 4096 - 0.5, np.ones(len(m.uv), "f")])
    ids, st, _ = draw(v, m.tri, 4096, 4096, np.ones(len(m.tri), bool))
    used = ids >= 0
    mask = used & hair[ids]
    texel = np.flatnonzero(mask).astype("i")
    face = ids[mask]
    bary = st[mask]
    bary = np.column_stack([1 - bary.sum(1), bary])
    del st
    # The nearest filled pixel owns each gutter. No dilation onto a neighbour.
    d, lab = cv.distanceTransformWithLabels(
        np.uint8(~used), cv.DIST_L2, 5, labelType=cv.DIST_LABEL_PIXEL
    )
    pad = (~used) & (d <= 10)
    pad[3694:4091, 2352:3667] = False
    dst = np.flatnonzero(pad).astype("i")
    src = np.flatnonzero(used).astype("i")[lab[pad] - 1]
    keep = mask.ravel()[src]
    dst, src = dst[keep], src[keep]
    del d, lab, used, ids
    tr = m.tri[hair]
    pts, inv = np.unique(m.xyz[tr].reshape(-1, 3), axis=0, return_inverse=True)
    inv = inv.ravel().astype("i")
    tri = inv.reshape(-1, 3)
    norms = np.zeros_like(pts)
    np.add.at(norms, inv, m.n[tr.ravel()])
    norms = unit(norms)
    S = adjacency(pts, tri)
    lookup = np.zeros((len(m.tri), 3), "i")
    lookup[hair] = tri
    corners = lookup[face]
    # Compute valley shape at three scales without ever crossing gaps
    # between two contiguous-looking tufts or across unrelated islands.
    normal = unit(diffuse(S, norms, 2))
    curv = []
    for it, mm in [(3, 1.6), (10, 4), (33, 10)]:
        field = np.sum((pts - diffuse(S, pts, it)) * normal, axis=1)
        field = diffuse(S, field, 2)
        curv.append(np.tanh(field * (1000 / mm)))
    occ = diffuse(S, visibility(m, hair, pts, norms), 4)
    stats = np.column_stack([occ, *curv])
    print(
        len(texel),
        "hair pixels,",
        len(pts),
        "surface points,",
        len(src),
        "gutter pixels",
    )
    print(
        "surface quantiles",
        np.round(np.percentile(stats, [1, 10, 25, 50, 75, 90, 99], axis=0), 3),
    )
    np.savez(
        OUT / "field.npz",
        texel=texel,
        face=face,
        bary=bary,
        pts=pts,
        norms=norms,
        normal=normal,
        tri=tri,
        corners=corners,
        stats=stats,
        dst=dst,
        src=src,
        mask=hair,
    )


class Surface:
    def __init__(self, m, rebuild=False):
        self.m = m
        hair = np.load(OUT / "hair.npy")
        if rebuild or not (OUT / "field.npz").exists():
            make(m, hair)
        with np.load(OUT / "field.npz") as f:
            self.__dict__.update({k: f[k] for k in f.files})
        assert np.array_equal(hair, self.mask)
        self.S = adjacency(self.pts, self.tri)
        self.p = self.sample(self.pts)
        self.n = unit(self.sample(self.norms))
        self.bangs = np.isin(m.chart[self.face], BANGS)

    def sample(self, x):
        return np.einsum("ij,ij...->i...", self.bary, x[self.corners])

    def fit(self, x, w, it=2):
        n = len(self.pts)

        def deposit(a):
            return sum(
                np.bincount(
                    self.corners[:, i], weights=self.bary[:, i] * a, minlength=n
                )
                for i in range(3)
            ).astype("f")

        mass = deposit(w)
        obs = deposit(w * x)
        return diffuse(self.S, obs, it) / diffuse(self.S, mass, it).clip(0.000001)

    def paste(self, color):
        tex = self.m.tex.copy().reshape(-1, 3)
        tex[self.texel] = np.rint(color).clip(0, 255).astype(np.uint8)
        tex[self.dst] = tex[self.src]
        return tex.reshape(self.m.tex.shape)


if __name__ == "__main__":
    m = model()
    field = Surface(m, True)
    print("fringe", field.bangs.sum(), "vertex verification", digest(m.xyz.tobytes()))
