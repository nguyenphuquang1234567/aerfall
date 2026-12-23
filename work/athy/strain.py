"""Inspect skin strain at actual runtime poses recorded by qa/athy/rig.mjs."""

from glb import *

a = GLB("public/assets/athanasia.glb")
p = a.a("POSITION")
idx = a.a("idx").reshape(-1, 3)
edges = np.unique(
    np.sort(np.stack([idx.ravel(), np.roll(idx, 1, axis=1).ravel()], axis=1), axis=1),
    axis=0,
)
length = np.linalg.norm(p[edges[:, 0]] - p[edges[:, 1]], axis=1)
i, j = edges[length > 0.0007].T
length = length[length > 0.0007]
w = a.a("WEIGHTS_0")
k = a.a("JOINTS_0")
assert np.allclose(w.sum(1), 1)
y = p[:, 1]
face = (abs(p[:, 0]) < 0.07) & (y > 0.59) & (p[:, 2] > 0.112)
assert np.all(k[face, 0] == 5) and np.all(w[face, 0] == 1)
data = json.loads(Path("work/record/athy/pose.json").read_text())
print("samples", len(data), "edges", len(i))

# Include both wrists and the ring of triangles where the old mesh was cut.
arm = (abs(p[:, 0]) > 0.55) & (abs(p[:, 0]) < 0.64) & (y > 0.34)
wrist = arm[i] & arm[j]
assert wrist.any()

# Match the cloth correction in actor.js before applying the bone matrices.
rest = np.linalg.inv(a.acc(a.doc["skins"][0]["inverseBindMatrices"]).reshape(-1, 4, 4))[:, 3, :3]
axis = rest[11] - rest[10]
axis /= np.linalg.norm(axis)
turn_weight = a.a("_SLEEVE").ravel() / 255
bell = turn_weight > 0
taper = turn_weight[bell, None]
local = p[bell] - rest[10]


def drape(turn):
    if not turn:
        return p
    points = p.copy()
    angle = taper * turn
    c = np.cos(angle)
    points[bell] = (
        rest[10] + local * c + np.cross(axis, local) * np.sin(angle)
        + (1 - c) * (local @ axis)[:, None] * axis
    )
    return points


for id in sorted({r[0] for r in data}):
    peak = 0
    wrist_peak = 0
    for name, t, transforms, turn in data:
        if name != id:
            continue
        m = np.array(transforms, dtype="f").reshape(-1, 4, 4)
        cloth = drape(turn)
        q = np.zeros_like(p)
        for l in range(4):
            z = m[k[:, l]]
            q += w[:, l, None] * (np.einsum("ni,nij->nj", cloth, z[:, :3, :3]) + z[:, 3, :3])
        ratio = np.linalg.norm(q[i] - q[j], axis=1) / length
        wrist_peak = max(wrist_peak, ratio[wrist].max())
        if ratio.max() > peak:
            peak = ratio.max()
            worst = (
                round(t, 2),
                np.round(p[i[ratio.argmax()]], 4),
                np.sum(ratio > 2.0),
                np.quantile(ratio, 0.999),
            )
    print(id, peak, worst, "wrist", wrist_peak)
    assert wrist_peak < 2, (id, wrist_peak)
