from pathlib import Path
import struct, json, numpy as np


class GLB:
    def __init__(self, p):
        b = Path(p).read_bytes()
        n = struct.unpack_from("<I", b, 12)[0]
        self.doc = json.loads(b[20 : 20 + n])
        self.data = b[28 + n :]
        self.parts = [q for m in self.doc["meshes"] for q in m["primitives"]]

    def acc(self, i):
        a = self.doc["accessors"][i]
        v = self.doc["bufferViews"][a["bufferView"]]
        dtype = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]]
        s = {"VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16, "SCALAR": 1}[a["type"]]
        return np.ndarray(
            (a["count"], s),
            dtype,
            buffer=self.data,
            offset=v.get("byteOffset", 0) + a.get("byteOffset", 0),
            strides=(
                v.get("byteStride", s * np.dtype(dtype).itemsize),
                np.dtype(dtype).itemsize,
            ),
        )

    def a(self, k, i=0):
        p = self.parts[i]
        return self.acc(p["indices"] if k == "idx" else p["attributes"][k])


base = Path("work/athanasia-texture/result/Athanasia-4K.glb")
rig = Path.home() / "Downloads/Meshy_AI_Rigged_Princess_300k_20261222_animate.glb"
if __name__ == "__main__":
    a, b = GLB(base), GLB(rig)
    print(
        b.parts,
        b.doc.get("skins"),
        [k.get("name") for k in b.doc.get("animations", [])],
    )
    for i, n in enumerate(b.doc["nodes"]):
        print(
            i,
            n.get("name"),
            n.get("children"),
            np.round(n.get("translation", []), 4),
            np.round(n.get("rotation", []), 3),
            n.get("scale", ""),
            n.get("mesh", ""),
        )
    for s in ["POSITION", "NORMAL", "TEXCOORD_0", "idx", "JOINTS_0", "WEIGHTS_0"]:
        x = b.a(s)
        print(s, x.shape, x.min(0), x.max(0))
        if s in ["POSITION", "NORMAL", "TEXCOORD_0", "idx"]:
            y = a.a("TEXCOORD_1" if s == "TEXCOORD_0" else s)
            print(
                "same",
                y.shape,
                np.array_equal(x, y),
                np.max(abs(x - y)) if x.shape == y.shape else "",
            )
    print(
        "rest",
        np.round(
            np.linalg.inv(b.acc(b.doc["skins"][0]["inverseBindMatrices"]).reshape(-1, 4, 4))[
                :, 3, :3
            ],
            4,
        ),
    )
