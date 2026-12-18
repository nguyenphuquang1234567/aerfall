"""Prepare a game-only copy with corrected UVs. Original Meshy asset remains untouched."""

import io
from pathlib import Path
import numpy as np

from akame_weights import P, F, fac, label, rev, output, acc, prim, doc, end
from PIL import Image

glb = bytearray(output.read_bytes())
uv = acc(prim["attributes"]["TEXCOORD_0"], glb)
v = doc["bufferViews"][doc["images"][1]["bufferView"]]
off = end + 8 + v["byteOffset"]
img = np.asarray(
    Image.open(io.BytesIO(glb[off : off + v["byteLength"]])).convert("RGB")
)


def sample(uv):
    return img[
        (uv[..., 1] * len(img)).astype(int) % len(img),
        (uv[..., 0] * img.shape[1]).astype(int) % img.shape[1],
    ].astype(float)


ft = P[F].mean(1)
X, Y, Z = ft.T
island = label[fac[:, 0]]
uvf = uv[F]

# Distinguish highlights from projected flesh and white border, including the
# interpolation footprint at edges. Re-route only the affected UV triangles.
points = np.array([[i, j, 5 - i - j] for i in range(6) for j in range(6 - i)]) / 5
pixels = sample(points @ uvf)
r, g, b = pixels.transpose(2, 0, 1)
hair = ((island == 2) & (Y > 1.475) & (Z > 0.143)) | (
    (island == 7) & (Y > 1.31) & (Z > 0.13)
)
dirty = hair & (((r > 66) & (b < r + 6)) | (r > 110)).any(1)
clean = hair & ~dirty & (r.max(1) < 55) & (r.min(1) > 26) & (Z > 0.261) & (Y > 1.605)


def transfer(mask, donors):
    from scipy.spatial import cKDTree

    dst = np.flatnonzero(mask)
    src = np.flatnonzero(donors)
    ids = src[cKDTree(ft[src]).query(ft[dst])[1]]
    mapped = uvf[ids]
    uv[F[dst]] = mapped.mean(axis=1, keepdims=True) * 0.4 + mapped * 0.6
    print("remapped", len(dst), "triangles from", len(src), "donors")


transfer(dirty, clean)
# Projected fringe behind the physical locks, including the reflected tuft on each cheek.
face = (island == 8) & (Z > 0.213)
px, py, pz = (points @ P[F]).transpose(2, 0, 1)
marks = ((abs(px) > 0.038) & (py > 1.498) & (py < 1.525)) | (
    (abs(px) < 0.017) & (py > 1.521) & (py < 1.554)
)
protected = ((py >= 1.526) & (py <= 1.554) & (abs(px) > 0.0183)) | (
    (py > 1.554) & (py < 1.567) & (abs(px) > 0.021) & (abs(px) < 0.05)
)
transfer(
    face & (marks & (r < 195)).any(1) & ~protected.any(1),
    face & (r.min(1) > 239) & (g.min(1) > 195) & (b.min(1) > 181) & (Y < 1.556),
)
# Extend the undamaged central arc of each original brow across the
# baked silhouette behind the physical bangs. Leave the eyelids intact.
brow = (
    face
    & (abs(X) < 0.052)
    & (Y < 1.592)
    & ((py.min(1) > 1.552) | ((py.min(1) > 1.55) & (abs(X) < 0.032)))
)


def forehead(ids):
    vx, vy, _ = P[ids].T
    mm = abs(vx) * 1000
    h = vy * 1000
    # Follow the original arch, keep the glabella clear.
    yy = 1562.12 + (h - 1561.3 - 0.285 * (mm - 33) + 0.006 * (mm - 33) ** 2) * 1.21
    yy = np.where(mm < 19, yy - (19 - mm) * 2, yy)
    dy = (np.clip(yy, 1557.0, 1568.0) - 1560) * 0.000402
    dx = 0.00037 * (5 + np.clip((mm - 34) * 0.09, -1.5, 1.35))
    return np.array([0.9558 + dx - 0.05 * dy, 0.9632 + dy + 0.08 * dx]).T


ids = np.unique(F[brow & (abs(X) > 0.018)])
uv[ids] = forehead(ids)
transfer(
    brow & (abs(X) <= 0.018),
    face & (r.min(1) > 239) & (g.min(1) > 195) & (b.min(1) > 181) & (Y < 1.556),
)
# Verify that only UV words changed (including all embedded JPEGs, skin,
# animation and tangent streams), and never mutate the source GLB.
baseline = output.read_bytes()
verify = glb.copy()
key = prim["attributes"]["TEXCOORD_0"]
acc(key, verify)[:] = acc(key, baseline)
assert verify == baseline
changed = (uv != acc(key, baseline)).any(axis=1)
affected = np.unique(label[rev][changed])
assert set(affected) <= {2, 7, 8}
assert np.isfinite(uv).all()
print("Only UV changes:", changed.sum(), "corners. Islands:", affected)

Path("public/assets/akame-ritual.glb").write_bytes(glb)
