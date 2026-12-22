from pathlib import Path
import sys, os, struct, json

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE.parent / "nemi-texture"))
os.environ.setdefault("TEXTURE_RUN", str(ROOT / "work/record/athanasia/nb3"))
from asset import Asset, read, write, report, thumb, OUT, digest
from raster import Cam, View
from nemi import components
from generate import generate, job_image, verify_job
import cv2 as cv
import numpy as np

DL = Path(os.getenv("PRINCESS_INPUT", Path.home() / "Downloads"))
GLB = DL / "Meshy_AI_Anime_Princess_300k_Poly_20261222_generate_remesh_tri.glb"
ART = DL / "Princess with magical.png"
SHEET = DL / "Bảng thiết kế nhân vật Athanasia hoàng gia.png"
RESULT = HERE / "result"


class Model:
    view = Asset.view
    attr = Asset.attr

    def __init__(self):
        raw = GLB.read_bytes()
        self.hash = digest(raw)
        # The chart numbers and metric corrections belong to this remesh only.
        if (
            self.hash
            != "23ff9d2b534739e032613db36908d72c0a30252df86df2e8f3e6fc91c5b5a197"
        ):
            raise ValueError(
                "Different source mesh. Adapt chart selections and use a new cache."
            )
        j = struct.unpack_from("<I", raw, 12)[0]
        self.doc = json.loads(raw[20 : 20 + j])
        self.bin = raw[28 + j : 28 + j + self.doc["buffers"][0]["byteLength"]]
        pr = self.doc["meshes"][0]["primitives"][0]
        self.xyz, self.n, self.uv = [
            self.attr(pr["attributes"][k]).copy()
            for k in ("POSITION", "NORMAL", "TEXCOORD_0")
        ]
        self.tri = self.attr(pr["indices"]).reshape(-1, 3).astype(np.int32)

    def parts(self):
        for label in ("xyz", "uv"):
            dst = OUT / (label + ".npy")
            if not dst.exists():
                np.save(
                    dst,
                    components(
                        getattr(self, label), self.tri, np.ones(len(self.tri), bool)
                    ),
                )
            setattr(self, "part" if label == "xyz" else "chart", np.load(dst))
        return self


def clay(v):
    n = v.interpolate(v.mesh.n @ v.cam.axes().T)
    lum = 141 + np.clip(n @ np.float32([-0.45, 0.55, 0.6]), -0.88, 1) * 96
    d = v.depth
    for i in [2, 5, 10, 20, 40]:
        far = cv.dilate(d, np.ones((i, i), "uint8"))
        lum -= (
            np.minimum(1, np.maximum(far - d, 0) * v.cam.h / v.cam.height / i * 0.7)
            * 10
        )
    lum[~v.visible] = 58
    return cv.cvtColor(np.uint8(lum.clip(0, 255)), cv.COLOR_GRAY2RGB)


if __name__ == "__main__":
    m = Model().parts()
    print(
        "hash",
        m.hash,
        "uv",
        m.uv.min(0),
        m.uv.max(0),
        "mat",
        m.doc["images"],
        m.doc["textures"],
    )
    for key in ["part", "chart"]:
        labels = getattr(m, key)
        print(key, len(np.unique(labels)))
        values, cnt = np.unique(labels, return_counts=True)
        lo = np.full((len(values), 3), 1e4)
        hi = -lo
        np.minimum.at(lo, labels, m.xyz[m.tri].min(1))
        np.maximum.at(hi, labels, m.xyz[m.tri].max(1))
        with open(OUT / (key + ".txt"), "w") as f:
            for i in np.argsort(-cnt):
                print(
                    i, cnt[i], *np.rint(np.r_[lo[i], hi[i]] * 1000).astype(int), file=f
                )
    for yaw in [0, 90, 180]:
        v = View(m, Cam("inspect", yaw, 0, 1160, 1380, 1.97, (0, 0, 0)))
        write(OUT / f"clay{yaw}.png", thumb(clay(v), 850))
        for key in ("part", "chart"):
            table = np.random.default_rng(3).integers(
                38, 245, (getattr(m, key).max() + 1, 3), dtype=np.uint8
            )
            img = table[getattr(m, key)[v.ids]]
            img[~v.visible] = 30
            write(OUT / f"{key}{yaw}.png", thumb(img, 770))
