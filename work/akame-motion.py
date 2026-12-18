"""Bake two optional motion studies to a separate file. The game uses
the minimal akame-mixamo.glb and does not need these corrective shapes."""

import copy, json, struct
import numpy as np
from pathlib import Path
from akame_weights import (
    acc,
    save,
    buf,
    end,
    doc,
    skin,
    prim,
    invbind,
    rest,
    fixed,
    P,
    N,
    p,
    rev,
    ind,
    fac,
    shading,
    b,
    smooth,
    x,
    y,
    z,
    ax,
    part,
    hair,
    legs,
    skirt,
    cape,
    face,
)
from scipy.spatial.transform import Rotation, Slerp

from scipy.spatial import cKDTree


def animated(clip, rate=1, read=acc):
    nodes = doc["nodes"]
    times = read(clip["samplers"][0]["input"])
    samples = np.linspace(
        float(times[0, 0]), float(times[-1, 0]), (len(times) - 1) * rate + 1
    )
    locals = {i: {} for i in range(len(nodes))}
    for ch in clip["channels"]:
        s = clip["samplers"][ch["sampler"]]
        if ch["target"]["path"] == "weights":
            continue
        assert np.array_equal(read(s["input"]), times)
        t = ch["target"]
        track = read(s["output"])
        if rate > 1:
            if t["path"] == "rotation":
                track = Slerp(times.ravel(), Rotation.from_quat(track))(
                    samples
                ).as_quat()
            else:
                track = np.stack(
                    [np.interp(samples, times.ravel(), v) for v in track.T], axis=1
                )
        locals[t["node"]][t["path"]] = track
    world = np.zeros((len(nodes), len(samples), 4, 4))

    def visit(i, parent):
        h = nodes[i]
        m = world[i]
        for key in ["rotation", "translation", "scale"]:
            default = {
                "rotation": [0, 0, 0, 1],
                "translation": [0, 0, 0],
                "scale": [1, 1, 1],
            }
            locals[i].setdefault(key, np.array(h.get(key, default[key])))
        m[:, :3, :3] = (
            Rotation.from_quat(locals[i]["rotation"]).as_matrix() * locals[i]["scale"]
        )
        m[:, :3, 3] = locals[i]["translation"]
        m[:, 3, 3] = 1
        m[:] = parent @ m
        for j in h.get("children", []):
            visit(j, m)

    visit(25, np.eye(4))
    return (world[skin["joints"]].transpose(1, 0, 2, 3) @ invbind)[:, :, :3, :]


# segment through triangle using barycentric intersections
def cutoff(A, B):
    p0, p1, p2 = A.transpose(1, 0, 2)
    d1, d2 = p1 - p0, p2 - p0
    n = np.cross(d1, d2)
    s = ((B - p0[:, None]) * n[:, None]).sum(2)
    ok = (s.min(1) < 0) & (s.max(1) > 0)
    s = s[ok]
    q = B[ok]
    qq = np.roll(q, -1, axis=1)
    t = np.roll(s, -1, axis=1)
    w = np.where(s * t < 0, s / np.where(s == t, 1, s - t), 0)
    points = q + (qq - q) * w[:, :, None]
    inside = s * t < 0
    for k in range(3):
        a, b = A[ok, k], A[ok, (k + 1) % 3]
        inside &= ((points - a[:, None]) * np.cross(n[ok], b - a)[:, None]).sum(2) >= 0
    return np.flatnonzero(ok)[inside.any(1)]


def hits(pt, m, n):
    A = pt[fac[m]]
    B = pt[fac[n]]
    lo = A.min(1)
    hi = A.max(1)
    lb = B.min(1)
    hb = B.max(1)
    links = cKDTree((lo + hi) * 0.5).sparse_distance_matrix(
        cKDTree((lb + hb) * 0.5),
        ((hi - lo).max() + (hb - lb).max()) * 0.5,
        p=np.inf,
        output_type="coo_matrix",
    )
    a, c = links.row, links.col
    ok = ((lo[a] <= hb[c]) & (hi[a] >= lb[c])).all(1)
    a = a[ok]
    c = c[ok]
    k = np.union1d(cutoff(A[a], B[c]), cutoff(B[c], A[a]))
    return np.flatnonzero(m)[np.unique(a[k])]


checks = {
    "skirt-leg": (skirt, legs),
    "cape-leg": (cape, legs | part(12, 6)),
    "hair-boot": (hair, part(12, 6)),
    "sword-arm": (part(23), part(0, 24, 15, 4)),
    "hair-arm": (hair, part(0, 24, 15, 4)),
}

checks.update(
    {
        "hair-cape": (part(1, 2), cape),
        "hair-sword": (part(1, 2), part(23)),
        "cape-sword": (cape, part(23)),
        "skirt-sword": (skirt, part(23)),
    }
)


def change(mat):

    axis = mat[0, :, :3]
    mods = {}
    for s, i in ((1, 9), (-1, 13)):
        elbow = axis.T @ (mat[i + 1] @ np.r_[b[i + 1], 1] - mat[i] @ np.r_[b[i], 1])
        wrist = axis.T @ (mat[i + 2] @ np.r_[b[i + 2], 1] - mat[0] @ np.r_[b[0], 1])
        wind = smooth(0.0, -0.18, elbow[2])
        guard = smooth(0.035, 0.22, wrist[2])
        twist = Rotation.from_euler(
            "xyz",
            [
                -0.39 * wind,
                s * 0.29 * guard if s > 0 else 0,
                s * (0.18 * wind + (0.24 if s > 0 else 0.12)),
            ],
        ).as_matrix()
        delta = axis @ twist @ axis.T
        mods[i] = delta
    # Soften the high airborne knee before it rolls up through the belt.
    for i in [16, 20]:
        knee = axis.T @ (mat[i + 1] @ np.r_[b[i + 1], 1] - mat[i] @ np.r_[b[i], 1])
        amount = 0.32 * smooth(-0.16, 0.07, knee[1]) * smooth(0.08, 0.235, knee[2])
        delta = axis @ Rotation.from_euler("x", amount).as_matrix() @ axis.T
        mods[i] = delta
        shin = axis.T @ (
            mat[i + 2] @ np.r_[b[i + 2], 1] - mat[i + 1] @ np.r_[b[i + 1], 1]
        )
        flex = np.arccos(
            np.clip(knee @ shin / (np.linalg.norm(knee) * np.linalg.norm(shin)), -1, 1)
        )
        relax = 0.26 * smooth(-0.33, -0.04, shin[1]) + 0.38 * smooth(2.06, 2.79, flex)
        mods[i + 1] = axis @ Rotation.from_euler("x", -relax).as_matrix() @ axis.T
    return mods


def cloth(pos, tail, mane, front):
    out = pos.copy()
    for region, pivot, angle in [
        (
            cape,
            [0, 1.02, 0.092],
            tail * smooth(1.025, 0.912, y) * (1 - 0.98 * smooth(0.007, 0.21, z)),
        ),
        (part(1, 2), [0, 1.456, 0.056], mane * smooth(1.508, 1.346, y)),
        (skirt, [0, 0.996, 0.186], front * smooth(1.036, 0.865, y)),
    ]:
        q = pos[region] - pivot
        out[region] = Rotation.from_euler("x", angle[region, None]).apply(q) + pivot
    # Allow the side locks to clear the upper arm and the pleats to clear the knee.
    out[part(1, 2), 2] -= (
        0.082 * smooth(1.5, 1.455, y) * smooth(0.055, 0.112, ax) * smooth(1.08, 1.38, y)
    )[part(1, 2)]
    out[cape, 0] -= (
        0.111
        * smooth(0.11, 0.24, x)
        * smooth(1.017, 0.727, y)
        * smooth(-0.08, 0.088, z)
        * (1 - smooth(0.145, 0.23, z))
    )[cape]
    # Let the hem trail below the knees rather than pointing straight up.
    fall = tail * smooth(0.77, 0.395, y) * smooth(0.15, 0.5, tail)
    out[cape, 1] -= (0.246 * fall * (1 - smooth(0.0, 0.17, z)))[cape]
    out[cape, 2] -= (0.086 * fall * smooth(-0.15, 0.025, z))[cape]
    out[skirt, 2] += (
        0.013 * smooth(1.048, 0.986, y[skirt]) * smooth(0.14, 0.275, z[skirt])
    )
    out[skirt, 0] += 0.004 * smooth(1.048, 0.986, y[skirt]) * x[skirt] / 0.15
    return out


def append(a, kind, vertex=False):
    a = np.ascontiguousarray(a, dtype="<f4")
    idx = len(doc["accessors"])
    entry = dict(
        bufferView=len(doc["bufferViews"]), componentType=5126, type=kind, count=len(a)
    )
    if kind in ("VEC3", "SCALAR"):
        entry.update(min=a.min(0).tolist(), max=a.max(0).tolist())
    view = dict(buffer=0, byteOffset=len(binary), byteLength=a.nbytes)
    if vertex:
        view["target"] = 34962
    doc["bufferViews"].append(view)
    doc["accessors"].append(entry)
    binary.extend(a.tobytes())
    return idx


save()
binary = bytearray(buf[end + 8 :])
T = acc(prim["attributes"]["TANGENT"])
positions = P.copy()
normals = N.copy()
tangents = T.copy()
targets = []
for k, clip in enumerate(list(doc["animations"])):
    frames = animated(clip)
    adapted = copy.deepcopy(clip)
    adapted["name"] = "Akame " + clip["name"]
    doc["animations"].append(adapted)
    mods = [change(m) for m in frames]
    for index, parent in [(9, 8), (13, 12), (16, 0), (20, 0), (17, 16), (21, 20)]:
        ch = next(
            ch
            for ch in adapted["channels"]
            if ch["target"] == dict(node=skin["joints"][index], path="rotation")
        )
        sampler = adapted["samplers"][ch["sampler"]]
        basis = (frames[:, parent] @ rest[parent])[:, :, :3]
        # Apply the correction about the actual joint in its original parent frame.
        basis = basis / np.linalg.norm(basis, axis=1, keepdims=True)
        orig = acc(sampler["output"])
        delta = basis.transpose(0, 2, 1) @ np.stack([m[index] for m in mods]) @ basis
        q = (Rotation.from_matrix(delta) * Rotation.from_quat(orig)).as_quat()
        q[(q * orig).sum(1) < 0] *= -1
        sampler["output"] = append(q, "VEC4")
    # A pose-space correction for each gait. Defaults to zero in all other clips.
    pp = cloth(p, *([1.03, 0.46, -0.02] if k == 0 else [0.13, 0.08, 0]))
    assert np.array_equal(p[face], pp[face])
    P[:] = pp[rev]
    shading()
    targets.append(
        dict(
            POSITION=append(P - positions, "VEC3", True),
            NORMAL=append(N - normals, "VEC3", True),
            TANGENT=append(T[:, :3] - tangents[:, :3], "VEC3", True),
        )
    )
    P[:] = positions
    N[:] = normals
    T[:] = tangents
    vals = np.zeros((len(frames), 2))
    vals[:, k] = 1.0
    adapted["channels"].append(
        dict(target=dict(node=24, path="weights"), sampler=len(adapted["samplers"]))
    )
    adapted["samplers"].append(
        dict(
            input=adapted["samplers"][0]["input"],
            output=append(vals.reshape(-1, 1), "SCALAR"),
            interpolation="LINEAR",
        )
    )
prim["targets"] = targets
doc["meshes"][0].update(
    weights=[0.0, 0.0], extras=dict(targetNames=["Running drape", "Walking drape"])
)
doc["buffers"][0]["byteLength"] = len(binary)


def pack():
    j = json.dumps(doc, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    return (
        struct.pack("<4sIII4s", b"glTF", 2, len(j) + len(binary) + 28, len(j), b"JSON")
        + j
        + struct.pack("<I4s", len(binary), b"BIN\0")
        + binary
    )


file = Path("Akame-Mixamo-Motion.glb")
file.write_bytes(pack())
# Reopen the actual bytes, interpolate local transforms and test garment intersections.
final = file.read_bytes()
base = 28 + struct.unpack_from("<I", final, 12)[0]


def readback(index):
    return acc(index, final, base)


for k, clip in enumerate(doc["animations"][2:]):
    points = p + readback(targets[k]["POSITION"])[ind]
    frames = animated(clip, 2, readback)
    tests = {name: [] for name in checks}
    for i, m in enumerate(frames):
        matrix = (fixed @ m.reshape(len(fixed[0]), 12)).reshape(len(fixed), 3, 4)
        pt = (matrix[:, :, :3] * points[:, None]).sum(2) + matrix[:, :, 3]
        for name, (s, t) in checks.items():
            hit = hits(pt, s[fac].all(1), t[fac].all(1))
            if len(hit):
                tests[name].append((i, len(hit)))
    print(clip["name"], len(frames), "samples", tests, flush=True)
    assert not any(tests.values()), "Check clothing in " + clip["name"]
