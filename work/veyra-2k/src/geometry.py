from pathlib import Path
import sys, json, struct, hashlib
from collections import Counter
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

D = Path(__file__).resolve().parents[1]
base = D / "../meshy/veyra/veyra-base.glb"
game = D / "../meshy/veyra/editable/Veyra-Fitted.glb"
anim = D / "../meshy/veyra/editable/Veyra-Animated.glb"


def glb(f):
    b = f.read_bytes()
    assert b[:4] == b"glTF" and len(b) == struct.unpack_from("<I", b, 8)[0]
    l = struct.unpack_from("<I", b, 12)[0]
    j = json.loads(b[20 : 20 + l])
    assert b[24 + l : 28 + l] == b"BIN\0"
    return j, b[28 + l : 28 + l + j["buffers"][0]["byteLength"]]


def read(j, d):
    def attr(i):
        a = j["accessors"][i]
        b = j["bufferViews"][a["bufferView"]]
        typ = np.dtype(
            {5126: "<f4", 5125: "<u4", 5123: "<u2", 5121: "u1"}[a["componentType"]]
        )
        n = {"VEC3": 3, "VEC2": 2, "VEC4": 4, "SCALAR": 1}[a["type"]]
        return np.ndarray(
            (a["count"], n),
            typ,
            d,
            b.get("byteOffset", 0) + a.get("byteOffset", 0),
            strides=(b.get("byteStride", typ.itemsize * n), typ.itemsize),
        )

    p = j["meshes"][0]["primitives"][0]
    it = attr(p["indices"]).reshape(-1, 3)
    return tuple(
        attr(p["attributes"][a]) for a in ["POSITION", "NORMAL", "TEXCOORD_0"]
    ) + (it,)


def labels(pos, tri):
    x, c = np.unique(np.round(pos.astype(float), 5), axis=0, return_inverse=True)
    c = c.ravel()
    e = c[tri][:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
    k, l = connected_components(
        coo_matrix((np.ones(len(e)), e.T), shape=(len(x), len(x))), directed=False
    )
    return l[c]


def prep():
    (D / "bake").mkdir(exist_ok=True)
    raw, blob = glb(base)
    view = raw["bufferViews"][raw["images"][0]["bufferView"]]
    offset = view.get("byteOffset", 0)
    # Copy the original only for comparison in the offline viewer.
    (D / "bake/old.jpg").write_bytes(blob[offset : offset + view["byteLength"]])
    p, n, uv, t = read(raw, blob)
    P, N, U, T = read(*glb(game))
    print("range", uv.min(0), uv.max(0))
    # Import fitted part labels onto source by normalized position + nearest vertex.
    from scipy.spatial import cKDTree

    labs = labels(P, T)
    pk = (p - p.min(0)) / (p.max(0) - p.min(0)) * (P.max(0) - P.min(0)) + P.min(0)
    dist, ii = cKDTree(P).query(pk)
    print(
        "Distance to fitted model",
        np.percentile(dist, [0, 50, 99, 100]),
        len(np.unique(labs)),
    )
    print(
        "UV triangles match",
        Counter(map(tuple, np.round(uv[t].mean(axis=1), 4)))
        == Counter(map(tuple, np.round(U[T].mean(axis=1), 4))),
    )
    lab = labs[ii]
    assert (
        np.all(np.ptp(lab[t], axis=1) == 0)
        and dist.max() < 1e-5
        and len(np.unique(labs)) == 26
    )
    print(
        "part verts       xyz min             xyz max             centroid            projected x,y bounds"
    )
    for l in np.unique(lab):
        v = p[lab == l]
        u = v[:, [0, 1]] * [2048 / 1.075, -2048 / 1.075] + 1024
        print(
            "%2d %5d " % (l, len(v)),
            np.round(v.min(0), 4),
            np.round(v.max(0), 4),
            np.round(v.mean(0), 4),
            np.round(np.r_[u.min(0), u.max(0)]).astype(int),
        )
    tri_data = np.column_stack((p, uv, n, lab))[t].astype(np.float32)
    tri_data.tofile(D / "bake/geo.bin")
    np.savez(D / "bake/geom.npz", p=p, n=n, uv=uv, t=t, lab=lab)


if __name__ == "__main__":
    prep()
