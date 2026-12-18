"""Repair skin and shading streams. No geometry round-trip, no texture re-encoding."""

import json, struct, sys, hashlib
from pathlib import Path
import numpy as np
from scipy import sparse
from scipy.sparse import csgraph

source = (
    Path(sys.argv[1])
    if len(sys.argv) > 1
    else Path("../Meshy_AI_Anime_Girl_Rigged_20261218_animate.glb")
)
output = Path("public/assets/akame-mixamo.glb")
raw = source.read_bytes()
buf = bytearray(raw)
end = 20 + struct.unpack_from("<I", buf, 12)[0]
doc = json.loads(buf[20:end])


def acc(i, data=buf, start=end + 8):
    a = doc["accessors"][i]
    v = doc["bufferViews"][a["bufferView"]]
    col = {"SCALAR": 1, "VEC3": 3, "VEC4": 4, "MAT4": 16, "VEC2": 2}[a["type"]]
    typ = np.dtype(
        {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]]
    )
    return np.ndarray(
        (a["count"], col),
        typ,
        data,
        start + v.get("byteOffset", 0) + a.get("byteOffset", 0),
        (v.get("byteStride", col * typ.itemsize), typ.itemsize),
    )


prim = doc["meshes"][0]["primitives"][0]
P, N, J, W = [
    acc(prim["attributes"][k]) for k in ("POSITION", "NORMAL", "JOINTS_0", "WEIGHTS_0")
]
F = acc(prim["indices"]).reshape(-1, 3).astype(int)
skin = doc["skins"][0]
invbind = acc(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
rest = np.linalg.inv(invbind)
b = rest[:, :3, 3]
assert len(b) == 24
ori = np.zeros((len(P), len(b)))
np.add.at(ori, (np.arange(len(P))[:, None], J), W)
p, ind, rev = np.unique(P, axis=0, return_index=True, return_inverse=True)
rev = rev.ravel()
fac = rev[F]
a, c = np.concatenate((fac[:, [0, 1]], fac[:, [1, 2]], fac[:, [2, 0]])).T
G = sparse.csr_matrix((np.ones(len(a)), (a, c)), (len(p), len(p)))
G = G + G.T
G.data[:] = 1
n, label = csgraph.connected_components(G)
weight = ori[ind].copy()
assert (
    hashlib.sha256(raw).hexdigest()
    == "66b92156b1515c30d8abd8ce9770b57022b976cc66a1361aa307243b445c3370"
), "Region masks are for Akame T3 only"
# Regions on the sewn topology, in metres. The cape, skirt and thighs meet
# at the belt. Slice their graph below the belt before assigning leg sides.
x, y, z = p.T
ax = abs(x)


def smooth(a, b, q):
    t = np.clip((q - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def part(*numbers):
    return np.isin(label, numbers)


def islands(mask):
    _, ids = csgraph.connected_components(G[mask][:, mask])
    groups = np.full(len(p), -1)
    groups[mask] = ids
    return groups


lower = islands(part(5) & (y < 1.04))
cape, skirt, legs = [lower == j for j in range(3)]
assert [m.sum() for m in (cape, skirt, legs)] == [1128, 256, 646]
hair = part(1, 2, 7)
face = part(8) & ((y >= 1.477) | (z > 0.213))
belt = part(9, 10, 11, 13, 14, 18, 20, 21, 22, 23)
fixed = np.zeros_like(weight)


def mix(mask, *pairs):
    for bone, q in pairs:
        fixed[mask, bone] = np.broadcast_to(q, y.shape)[mask]


# Do not borrow headfront, arms, thighs or clavicles for long hair.
# Blend over the back, leaving the crown, bangs, temples and jaw rigid.
h = smooth(1.34, 1.497, y)
back = smooth(1.1, 1.39, y)
mix(part(1, 2), (5, h), (3, (1 - h) * back), (1, (1 - h) * (1 - back)))
locks = smooth(1.32, 1.50, y)
mix(part(7), (5, locks), (3, 1 - locks))
chin = np.maximum(smooth(1.428, 1.478, y), smooth(0.193, 0.216, z))
chin[face] = 1
neck = smooth(1.392, 1.45, y)
mix(part(8), (5, chin), (4, (1 - chin) * neck), (3, (1 - chin) * (1 - neck)))
# Collar and tie. Keep clavicle motion local to the shoulder seam.
base = smooth(1.096, 1.188, y)
ribs = smooth(1.156, 1.287, y)
upper = smooth(1.274, 1.38, y)
collar = smooth(1.397, 1.487, y) * (1 - smooth(0.028, 0.078, ax))


def clavicle(s):
    return 0.78 * smooth(0.024, 0.11, s * x) * smooth(1.307, 1.424, y)


l = clavicle(1)
r = clavicle(-1)
mix(
    (part(5) & (lower < 0)) | part(16, 17, 19),
    (0, 1 - base),
    (1, base * (1 - ribs)),
    (2, ribs * (1 - upper)),
    (3, upper * (1 - collar) * (1 - l - r)),
    (4, collar),
    (8, l * (1 - collar)),
    (12, r * (1 - collar)),
)
# Belt, sheath and pouches are rigid. The train eases onto the lower spine.
mix(belt | (lower >= 3), (0, 1))
flow = 1 - smooth(0.49, 1.05, y)
mix(cape, (0, 1 - flow), (1, flow))
# Front pleats follow the adjacent thigh while the waist stays pinned.
hem = (1 - smooth(0.874, 1.035, y)) * (0.72 + 0.25 * smooth(0.09, 0.235, z))
side = smooth(-0.145, 0.145, x)
mix(skirt, (0, 1 - hem), (16, hem * side), (20, hem * (1 - side)))
for s, shoulder, hip, arm, bracer, boot in [
    (1, 8, 16, 15, 24, 12),
    (-1, 12, 20, 4, 0, 6),
]:
    # The thigh and boot overlap below the knee. Use one continuous field
    # across each overlap, and keep the other leg completely out of it.
    knee = 1 - smooth(b[hip + 1, 1] - 0.078, b[hip + 1, 1] + 0.082, y)
    thigh = (1 - smooth(0.845, 1.035, y)) * (
        1 - (1 - smooth(0, 0.083, ax)) * smooth(0.85, 0.94, y)
    )
    thigh *= 1 - 0.072 * (1 - smooth(0.84, 1.037, y)) * smooth(
        0.703, 0.845, y
    ) * smooth(0.175, 0.263, z)
    ankle = 1 - smooth(0.084, 0.205, y)
    toe = smooth(0.266, 0.346, z) * (1 - smooth(0.055, 0.124, y))
    mix(
        (legs & (s * x >= 0)) | part(boot),
        (0, 1 - thigh),
        (hip, thigh - knee),
        (hip + 1, knee - ankle),
        (hip + 2, ankle - toe),
        (hip + 3, toe),
    )
    # Match the deltoid to the bodice at the armpit. The elbow skin and
    # vambrace overlap. Avoid inheriting wrist flexion into the forearm.
    cap = smooth(0.083, 0.182, ax)
    elbow = smooth(0.282, 0.389, ax)
    glove = smooth(0.535, 0.621, ax)
    clav = clavicle(s)
    mix(
        part(arm, bracer, bracer + 1 if s == 1 else 3),
        (2, (1 - upper) * (1 - cap)),
        (3, upper * (1 - clav) * (1 - cap)),
        (shoulder, clav * (1 - cap)),
        (shoulder + 1, cap - elbow),
        (shoulder + 2, elbow - glove),
        (shoulder + 3, glove),
    )
assert fixed.min() >= -1e-6
fixed = np.maximum(fixed, 0)
assert np.all(fixed.sum(1) > 0.98)
order = np.argsort(-fixed, axis=1, kind="stable")[:, :4]
val = np.take_along_axis(fixed, order, axis=1)
assert val.sum(1).min() > 0.98
val /= val.sum(1, keepdims=True)
J[:] = np.where(val > 0, order, 0)[rev]
W[:] = val[rev]
fixed[:] = 0
np.add.at(fixed, (np.arange(len(p))[:, None], J[ind]), W[ind])
assert np.max(abs(W.sum(1) - 1)) < 2e-6


# Corner-angle normals across UV splits. Do not round off a sharp folded
# edge or average the reverse side of a thin panel into its front.
def unit(v):
    return v / np.maximum(1.0e-15, np.linalg.norm(v, axis=-1, keepdims=True))


def shading():
    points = P[F].astype(float)
    u = unit(np.roll(points, -1, axis=1) - points)
    v = unit(np.roll(points, 1, axis=1) - points)
    angle = np.arccos(np.clip((u * v).sum(2), -1, 1))
    corner = np.cross(u[:, 0], v[:, 0])
    normal = unit(corner)
    # Join corners only through a shared edge passing the crease test.
    ids = np.arange(F.size).reshape(F.shape)
    q = fac.ravel()
    r = np.roll(fac, -1, axis=1).ravel()
    high = np.maximum(q, r)
    low = np.minimum(q, r)
    key = high.astype(np.int64) * len(p) + low
    sort = np.argsort(key)
    k = np.flatnonzero(np.diff(key[sort]) == 0)
    i, j = sort[k], sort[k + 1]
    allow = (q[i] == r[j]) & (
        (normal[i // 3] * normal[j // 3]).sum(1) > np.cos(np.radians(61))
    )
    i, j = i[allow], j[allow]
    nex = np.roll(ids, -1, axis=1).ravel()
    # Identical source indices already have one normal.
    e1 = F.ravel()[np.r_[i, j]]
    e2 = F.ravel()[nex[np.r_[j, i]]]
    _, groups = csgraph.connected_components(
        sparse.csr_matrix((np.ones(len(e1)), (e1, e2)), (len(P), len(P)))
    )
    total = np.zeros((groups.max() + 1, 3))
    np.add.at(
        total, groups[F].ravel(), (normal[:, None] * angle[:, :, None]).reshape(-1, 3)
    )
    fresh = unit(total)[groups]
    good = np.linalg.norm(fresh, axis=1) > 0.99
    N[good] = fresh[good]
    # Re-orthogonalize tangents in the existing UV frame, including handedness.
    tangent = acc(prim["attributes"]["TANGENT"])[:, :3]
    t = tangent.astype(float)
    t = t - (t * N).sum(1, keepdims=True) * N
    weak = np.linalg.norm(t, axis=1) < 1.0e-5
    t[weak] = np.cross(N[weak], np.eye(3)[np.argmin(abs(N[weak]), axis=1)])
    tangent[:] = unit(t)
    assert np.max(abs((tangent * N).sum(1))) < 1.0e-5


def save():
    flat = lambda: int(np.sum(np.ptp(N[F], axis=1).max(1) < 1e-5))
    before = flat()
    shading()
    # Check every byte outside the four accessors, including embedded clips.
    restored = bytearray(buf)
    for name in ["NORMAL", "TANGENT", "JOINTS_0", "WEIGHTS_0"]:
        attr = acc(prim["attributes"][name])
        assert attr.flags.c_contiguous
        offset = attr.ctypes.data - np.frombuffer(buf, "u1").ctypes.data
        restored[offset : offset + attr.nbytes] = raw[offset : offset + attr.nbytes]
    assert restored == raw
    output.write_bytes(buf)
    print(
        "unchanged except normals, tangents, joint indices, weights",
        len(raw),
        "flat",
        before,
        flat(),
    )
    for group, idx in [
        (hair, [8, 9, 12, 13, 16, 17, 20, 21]),
        (face, [3, 4, 8, 12]),
        (cape | belt, range(16, 24)),
        (legs & (x > 0), range(20, 24)),
        (legs & (x < 0), range(16, 20)),
    ]:
        assert not fixed[group][:, idx].any()
        print(
            "unrelated influences before/after",
            *[np.sum(w[group][:, idx].sum(1) > 1e-5) for w in (weight, fixed)]
        )


if __name__ == "__main__":
    save()
