"""Retarget the supplied Meshy skeleton into the illustration's original model space."""

from glb import *
from leg_weights import fit_legs
from hand_weights import fit_hands, sleeve_turn
import argparse
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra, connected_components
from hashlib import sha256
import subprocess

src = GLB(base)
tmp = Path("work/record/athy")
tmp.mkdir(parents=True, exist_ok=True)
p = src.a("POSITION")


def retarget(rigged):
    k = 1.7 / np.ptp(p[:, 1])
    offset = (rigged.a("POSITION") - p * k).mean(0, dtype="f8")
    assert np.array_equal(src.a("idx"), rigged.a("idx"))
    assert np.max(abs(src.a("TEXCOORD_1") - rigged.a("TEXCOORD_0"))) < 1e-6
    assert np.max(abs(rigged.a("POSITION") - p * k - offset)) < 1e-6
    s = rigged.doc["skins"][0]
    nodes = rigged.doc["nodes"]
    names = [nodes[i]["name"].replace("mixamorig:", "") for i in s["joints"]]
    joints = (
        np.linalg.inv(rigged.acc(s["inverseBindMatrices"]).reshape(-1, 4, 4))[:, 3, :3] - offset
    ) / k
    parent = {
        s["joints"].index(child): i
        for i, n in enumerate(s["joints"])
        for child in nodes[n].get("children", [])
    }
    for i, (name, xyz, up) in enumerate(
        [
            ("LeftCurl", [0.15, 0.51, -0.08], 3),
            ("RightCurl", [-0.15, 0.51, -0.08], 3),
            ("Train", [0, 0.17, 0], 0),
            ("LeftDrop", [0.081, 0.645, 0.117], 5),
            ("RightDrop", [-0.081, 0.645, 0.117], 5),
        ]
    ):
        parent[len(names)] = up
        names.append(name)
        joints = np.vstack((joints, xyz))

    def ease(a, b, x):
        u = np.clip((x - a) / (b - a), 0, 1)
        return u * u * (3 - 2 * u)

    # Weld only for computing the mask. The long curls behind the shoulders are
    # welded to the sleeves in places. Follow the surface, not just distance in XYZ.
    v, u = np.unique(p, axis=0, return_inverse=True)
    tr = u[src.a("idx")].reshape(-1, 3)
    i, j = tr.ravel(), np.roll(tr, 1, 1).ravel()
    graph = csr_matrix((np.linalg.norm(v[i] - v[j], axis=1), (i, j)), shape=(len(v), len(v)))
    _, groups = connected_components(graph, directed=False)
    x, y, z = v.T
    X = abs(x)

    def dist(m):
        return dijkstra(graph, directed=False, indices=np.nonzero(m)[0], min_only=True)

    arm = dist(((X > 0.413) & (y > 0.25)) | ((X > 0.198) & (y > 0.415) & (y < 0.535) & (z > 0.068)))
    other = dist(
        (X < 0.105) | (z < -0.002) | (y < 0.27) | (y > 0.55) | ((X < 0.38) & (y < 0.40) & (z < 0.058))
    )
    blend = ease(-0.094, 0.117, np.minimum(other, 2) - np.minimum(arm, 2)) * ease(0.116, 0.259, X)
    # Retain the Meshy forearm, hand and foot influences in the articulated areas.
    # Repaint the collar, hair, skirt and head. Never bend the illustrated face.
    x, y, z = p.T
    X = abs(x)
    w = np.zeros((len(p), len(names)), dtype="f")
    seed = np.zeros_like(w)
    np.add.at(seed, (np.arange(len(p))[:, None], rigged.a("JOINTS_0")), rigged.a("WEIGHTS_0"))
    for side, start in [(1, 8), (-1, 12)]:
        armseed = seed[:, start : start + 4].copy()
        armseed[:, 0] = 0
        armseed[:, 1] += np.maximum(0, 1 - armseed.sum(1))
        wrist = ease(0.565, 0.63, X)
        elbow = ease(0.285, 0.398, X)
        fitted = np.stack([np.zeros_like(x), 1 - elbow, elbow - wrist, wrist], axis=1)
        w[:, start : start + 4] = (0.74 * fitted + 0.26 * armseed) * (blend[u] * (x * side > 0))[
            :, None
        ]
    body = 1 - w.sum(1)
    head = ease(0.412, 0.674, y)
    # Let the shoulder carry the lace below the jaw. Reducing the accidental
    # head influence here stops a backward guard from stretching the epaulette.
    head *= 1 - ease(0.11, 0.185, X) * ease(0.731, 0.504, y) * ease(-0.084, 0.08, z)
    head = np.maximum(head, ease(0.547, 0.59, y) * ease(0.03, 0.099, z) * ease(0.17, 0.101, X))
    neck = ease(0.49, 0.579, y) * (1 - head) * ease(-0.035, 0.064, z) * ease(0.135, 0.07, X)
    curl = ease(-0.211, 0.346, y) * np.maximum(
        ease(0.101, -0.155, z), ease(0.074, 0.298, X) * ease(0.218, -0.059, z)
    )
    upper = ease(0.165, 0.425, y)
    mid = ease(0.024, 0.265, y)
    train = ease(0.185, -0.70, y) * np.maximum(ease(0.073, 0.16, X), ease(0.022, -0.026, z))
    # Follow each boot up to the hem by connectivity. The two tiny rosettes
    # were welded together by the remesher, leaving a bridge at the ankle.
    below = (v[i, 1] < -0.084) & (v[j, 1] < -0.084)
    _, parts = connected_components(
        csr_matrix((np.ones(below.sum()), (i[below], j[below])), shape=graph.shape), directed=False
    )
    shoe = np.isin(parts[u], np.unique(parts[v[:, 1] < -0.923]))
    # The stockings continue under the overskirt almost to the waist. Weight
    # the entire visible chain before the thigh meets the hidden bodice.
    boot = ease(-0.087, -0.231, y) * shoe
    # Isolate the hidden thigh from the long curls behind the skirt.
    curl[shoe] = 0
    train *= 1 - boot
    w[:, 5] = head * body
    w[:, 4] = neck * body * (1 - curl)
    w[:, 24] = body * (1 - head) * curl * ease(-0.155, 0.155, x)
    w[:, 25] = body * (1 - head) * curl * ease(0.155, -0.155, x)
    rest = body * (1 - head - neck) * (1 - curl)
    w[:, 3] = rest * upper
    w[:, 2] = rest * (1 - upper) * mid
    w[:, 26] = rest * (1 - upper) * (1 - mid) * train
    hips = rest * (1 - upper) * (1 - mid) * (1 - train)
    for sign, leg in [(1, 17), (-1, 21)]:
        # Align the pivot with the two cross-sections of the stocking. The
        # source rig had its right ankle about 3 cm behind the left one.
        joints[leg - 1] = [sign * .063, .0848, .094]
        joints[leg] = [sign * .059, -.3575, .091]
        joints[leg + 1] = [sign * .051, -.791, .068]
        lower = ease(-0.282, -0.439, y)
        heel = ease(-0.717, -0.824, y)
        part = hips * boot * (x * sign > 0)
        w[:, leg - 1] = part * (1 - lower)
        w[:, leg] = part * (lower - heel)
        w[:, leg + 1] = part * heel
    w[:, 0] = np.maximum(0, 1 - w.sum(1))
    for sign, idx in [(1, 27), (-1, 28)]:
        sel = np.isin(groups[u], [2, 3]) & (x * sign > 0)
        w[sel] = 0
        w[sel, idx] = 1
    # Identical bind points on a UV seam need bit-identical weights.
    _, first = np.unique(u, return_index=True)
    w = w[first]
    # Relax the repaired weights across welded neighbours. Keep all rigid areas fixed.
    adj = graph.copy()
    adj.data[:] = 1 / np.maximum(0.00065, adj.data) ** 1.7
    avg = adj.multiply(1 / np.maximum(1, adj.sum(axis=1))).tocsr()
    fixed = (w[:, 5] == 1) | (w[:, 27] == 1) | (w[:, 28] == 1) | (v[:, 1] < -0.58)
    for _ in range(22):
        if _ == 7:
            fixed |= shoe[first]
        nxt = 0.60 * w + 0.40 * (avg @ w)
        nxt[fixed] = w[fixed]
        w = nxt
    w = w[u]
    # Keep any influence propagated over the hidden seam on the pelvis.
    # No upper-body motion should reach the stocking in a standing pose.
    w[shoe, 0] += w[shoe, 1:16].sum(1) + w[shoe, 24:].sum(1)
    w[shoe, 1:16] = 0
    w[shoe, 24:] = 0
    face = (groups[u] == 0) & (X < 0.098) & (y > 0.59) & (z > 0.105)
    assert w[face, 5].min() == 1
    print(
        "face vertices",
        face.sum(),
        "original head weight range",
        seed[face, 5].min(),
        seed[face, 5].max(),
    )
    w = np.vstack([w, np.eye(len(names), dtype="f")[np.full(len(pos) - len(p), 5)]])
    ji = np.argsort(-w, axis=1)[:, :4].astype("u1")
    # Fade out the last influence at a four-joint tie to avoid a discontinuity
    # when adjacent vertices prefer different fourth bones.
    weights = np.take_along_axis(w, ji, axis=1)
    cutoff = np.partition(w, -5, axis=1)[:, -5, None]
    weights *= ease(0.0, np.maximum(cutoff, 0.00001), weights - cutoff)
    weights /= weights.sum(1)[:, None]
    fit_legs(pos, tri, ji, weights)
    return names, parent, joints, ji, weights


def combine(key):
    return np.vstack([src.a(key, h) for h in (0, 1)])


pos = combine("POSITION")
uv = combine("TEXCOORD_0")
normal = combine("NORMAL")
tri = np.concatenate((src.a("idx").ravel(), len(p) + src.a("idx", 1).astype("u4").ravel()))
# Keep every original hand triangle, including the skin inside the bell sleeves.
tri = tri.reshape(-1, 3)
xyz = pos[tri]
join = (
    (xyz[:, :, 0].min(1) < 0)
    & (xyz[:, :, 0].max(1) > 0)
    & (xyz[:, :, 1].max(1) < -0.5)
    & (xyz[:, :, 2].min(1) > 0.009)
)
assert join.sum() == 15
_, u = np.unique(p, axis=0, return_inverse=True)
caps = []
for sign in [1, -1]:
    boundary = {}
    corner = {}
    for face in tri[join]:
        for a, b in zip(face, np.roll(face, 1)):
            if pos[a, 0] * sign > 0 and pos[b, 0] * sign > 0:
                corner[u[b]] = b
                boundary[u[b]] = u[a]
    loop = [next(iter(boundary))]
    while boundary:
        loop.append(boundary.pop(loop[-1]))
    assert loop[0] == loop[-1]
    loop = [corner[i] for i in loop]
    for k in range(1, len(loop) - 2):
        caps.append([loop[0], loop[k], loop[k + 1]])
tri = np.vstack((tri[~join], np.array(caps, dtype=tri.dtype))).ravel()
assert np.isfinite(pos).all() and np.isfinite(uv).all() and np.isfinite(normal).all()
assert tri.max() < len(pos) and np.abs(np.linalg.norm(normal, axis=1) - 1).max() < 0.001
assert uv.min() >= 0 and uv.max() <= 1
# For a hand edit the released asset already contains the fitted body rig.
# This also works on machines without the separate Meshy source file.
parser = argparse.ArgumentParser()
parser.add_argument("--reuse-skin", type=Path, metavar="GLB")
reuse = parser.parse_args().reuse_skin
if reuse:
    old = GLB(reuse)
    assert np.array_equal(old.a("POSITION"), pos)
    nodes = old.doc["nodes"][:29]
    names = [node["name"] for node in nodes]
    parent = {child: i for i, node in enumerate(nodes) for child in node.get("children", []) if child < 29}
    skin = old.doc["skins"][0]
    joints = np.linalg.inv(old.acc(skin["inverseBindMatrices"]).reshape(-1, 4, 4))[:29, 3, :3]
    ji, weights = old.a("JOINTS_0").copy(), old.a("WEIGHTS_0").copy()
else:
    names, parent, joints, ji, weights = retarget(GLB(rig))
joints = fit_hands(pos, tri, names, parent, joints, ji, weights)
assert np.allclose(weights.sum(1), 1) and weights.min() >= 0
print("joint totals", (ji.shape, weights.shape))
# A second index set references the same buffers and atlas.
for key, a in [("xyz", pos), ("tri", tri), ("nrm", normal), ("uv", uv)]:
    a.tofile(tmp / key)
subprocess.run(["node", "work/athy/lod.mjs"], check=True)
lod = np.fromfile(tmp / "lod", "<u4")
out = Path("public/assets/athanasia.glb")
d = dict(
    asset={"version": "2.0", "generator": "Aerfall · Meshy bind retarget"},
    scene=0,
    scenes=[dict(nodes=[0, len(names)])],
    meshes=[],
    nodes=[],
    skins=[],
    materials=src.doc["materials"][:1],
    textures=[dict(source=0)],
    images=[],
    buffers=[],
    bufferViews=[],
    accessors=[],
    extensionsUsed=["KHR_materials_unlit"],
)
mat = d["materials"][0]
del mat["normalTexture"]
mat["pbrMetallicRoughness"]["baseColorTexture"]["index"] = 0
blob = bytearray()


def view(data, **opts):
    blob.extend(b"\0" * (-len(blob) % 4))
    d["bufferViews"].append(dict(buffer=0, byteOffset=len(blob), byteLength=len(data), **opts))
    blob.extend(data)
    return len(d["bufferViews"]) - 1


def acc(a, kind, target=34962, **opts):
    i = view(a.tobytes(), **({"target": target} if target else {}))
    d["accessors"].append(
        dict(
            bufferView=i,
            type=kind,
            count=len(a),
            componentType={"u1": 5121, "u2": 5123, "u4": 5125, "f4": 5126}[a.dtype.str[1:]],
            **opts,
        )
    )
    return len(d["accessors"]) - 1


for i, n in enumerate(names):
    node = dict(name=n, translation=(joints[i] - (joints[parent[i]] if i else 0)).tolist())
    kids = [c for c, t in parent.items() if t == i]
    if kids:
        node["children"] = kids
    d["nodes"].append(node)
ibm = np.tile(np.eye(4, dtype="f"), (len(names), 1, 1))
ibm[:, 3, :3] = -joints
d["skins"].append(
    dict(
        joints=list(range(len(names))),
        inverseBindMatrices=acc(ibm, "MAT4", None),
        skeleton=0,
    )
)
attrs = dict(
    POSITION=acc(pos, "VEC3", min=pos.min(0).tolist(), max=pos.max(0).tolist()),
    NORMAL=acc(normal, "VEC3"),
    TEXCOORD_0=acc(uv, "VEC2"),
    JOINTS_0=acc(ji, "VEC4"),
    WEIGHTS_0=acc(weights, "VEC4"),
    _SLEEVE=acc(sleeve_turn(pos, tri, ji), "SCALAR", normalized=True),
)
d["nodes"].append(dict(name="Athanasia", mesh=0, skin=0))
d["meshes"].append(
    dict(
        primitives=[dict(attributes=attrs, indices=acc(tri, "SCALAR", 34963), material=0)],
        extras=dict(farIndex=acc(lod, "SCALAR", 34963)),
    )
)
png = base.with_name("Athanasia-BaseColor-4K.png").read_bytes()
assert png in src.data
d["images"].append(dict(mimeType="image/png", bufferView=view(png)))
d["buffers"].append(dict(byteLength=len(blob)))
blob.extend(b"\0" * (-len(blob) % 4))
h = json.dumps(d, separators=(",", ":")).encode()
h += b" " * (-len(h) % 4)
out.write_bytes(
    struct.pack("<4sIII4s", b"glTF", 2, len(h) + len(blob) + 28, len(h), b"JSON")
    + h
    + struct.pack("<I4s", len(blob), b"BIN\0")
    + blob
)
check = GLB(out)
assert png in check.data
for key in ["POSITION", "TEXCOORD_0", "NORMAL"]:
    assert np.array_equal(combine(key), check.a(key))
assert np.array_equal(tri, check.a("idx").ravel())
print(out, len(blob), len(tri) // 3, len(lod) // 3, sha256(png).hexdigest())
