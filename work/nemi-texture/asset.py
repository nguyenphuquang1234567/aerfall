"""Read one textured indexed glTF primitive and change only its embedded albedo."""

import copy
import hashlib
import json
import os
import struct
from pathlib import Path

import cv2 as cv
import numpy as np

cv.setNumThreads(4)
ROOT = Path(__file__).resolve().parents[2]
OUT = Path(os.environ.get("TEXTURE_RUN", ROOT / "work/record/nemi/nb3")).resolve()
SRC = Path(os.environ.get("TEXTURE_SOURCE", ROOT / "public/assets/nemi.glb")).resolve()
OUT.mkdir(parents=True, exist_ok=True)


def digest(b):
    return hashlib.sha256(b).hexdigest()


def write(path, rgb):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.resolve() == SRC:
        raise ValueError("source is read-only")
    if not cv.imwrite(str(path), rgb[:, :, ::-1] if rgb.ndim == 3 else rgb):
        raise OSError(path)


def read(path):
    image = cv.imread(str(path), cv.IMREAD_COLOR)
    if image is None:
        raise ValueError(f"Cannot decode {path}")
    return image[:, :, ::-1].copy()


def report(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n")


def thumb(img, w=800):
    return cv.resize(img, (w, round(w * img.shape[0] / img.shape[1])), interpolation=cv.INTER_AREA)


class Asset:
    def __init__(self, path=SRC):
        self.path = Path(path)
        data = self.path.read_bytes()
        self.hash = digest(data)
        magic, version, n, j, kind = struct.unpack_from("<4sIII4s", data)
        assert (magic, version, n, kind) == (b"glTF", 2, len(data), b"JSON")
        d = self.doc = json.loads(data[20 : 20 + j])
        assert len(d["buffers"]) == len(d["meshes"]) == len(d["meshes"][0]["primitives"]) == 1
        assert len(d["images"]) == 1 and data[24 + j : 28 + j] == b"BIN\0"
        self.bin = data[28 + j : 28 + j + d["buffers"][0]["byteLength"]]
        prim = d["meshes"][0]["primitives"][0]
        assert prim.get("mode", 4) == 4
        mat = d["materials"][prim["material"]]["pbrMetallicRoughness"]["baseColorTexture"]
        if d["materials"][prim["material"]].get("alphaMode", "OPAQUE") != "OPAQUE":
            raise ValueError("Masked or transparent albedo requires a separate alpha-preserving profile")
        assert d["textures"][mat["index"]]["source"] == 0 and mat.get("texCoord", 0) == 0
        self.image = d["images"][0]["bufferView"]
        self.tex = cv.imdecode(np.frombuffer(self.view(self.image), np.uint8), cv.IMREAD_COLOR)[
            :, :, ::-1
        ].copy()
        self.xyz, self.n, self.uv = [
            self.attr(prim["attributes"][a]).copy() for a in ("POSITION", "NORMAL", "TEXCOORD_0")
        ]
        self.tri = self.attr(prim["indices"]).reshape(-1, 3).astype(np.int32)
        assert self.uv.min() >= -1e-5 and self.uv.max() <= 1.00001

    def view(self, i):
        v = self.doc["bufferViews"][i]
        a = v.get("byteOffset", 0)
        return self.bin[a : a + v["byteLength"]]

    def attr(self, i):
        a = self.doc["accessors"][i]
        assert "sparse" not in a
        v = self.doc["bufferViews"][a["bufferView"]]
        dtype = np.dtype({5126: "<f4", 5125: "<u4", 5123: "<u2", 5121: "u1"}[a["componentType"]])
        w = {"VEC3": 3, "VEC2": 2, "SCALAR": 1}[a["type"]]
        return np.ndarray(
            (a["count"], w),
            dtype,
            buffer=self.view(a["bufferView"]),
            offset=a.get("byteOffset", 0),
            strides=(v.get("byteStride", w * dtype.itemsize), dtype.itemsize),
        )

    def save(self, tex, path, *, alpha=None):
        path = Path(path)
        if path.resolve() in (SRC, self.path.resolve()):
            raise ValueError("source is read-only")
        assert tex.shape == (4096, 4096, 3) and tex.dtype == np.uint8
        path.parent.mkdir(parents=True, exist_ok=True)
        png = path.with_suffix(".png")
        if alpha is None:
            write(png, tex)
        else:
            # An opaque game material can still consume A as a separate data map.
            assert alpha.shape == tex.shape[:2] and alpha.dtype == np.uint8
            if not cv.imwrite(str(png), np.dstack((tex[:, :, ::-1], alpha))):
                raise OSError(png)
        d = copy.deepcopy(self.doc)
        v = d["bufferViews"][self.image]
        offset = v.get("byteOffset", 0)
        # Preserve other buffer views byte for byte, including interleaving and alignment.
        end = offset + v["byteLength"]
        size = len(self.bin)
        pre = self.bin[:offset] if size - end < 4 else self.bin
        pre += b"\0" * (-len(pre) % 4)
        payload = png.read_bytes()
        v.update(byteOffset=len(pre), byteLength=len(payload))
        d["images"][0]["mimeType"] = "image/png"
        binary = pre + payload
        d["buffers"][0]["byteLength"] = len(binary)
        binary += b"\0" * (-len(binary) % 4)
        j = json.dumps(d, separators=(",", ":")).encode()
        j += b" " * (-len(j) % 4)
        path.write_bytes(
            struct.pack("<4sIII4s", b"glTF", 2, 28 + len(j) + len(binary), len(j), b"JSON")
            + j
            + struct.pack("<I4s", len(binary), b"BIN\0")
            + binary
        )
        out = Asset(path)
        check = copy.deepcopy(out.doc)
        for key in ["buffers", "images"]:
            check[key] = self.doc[key]
        check["bufferViews"][self.image] = self.doc["bufferViews"][self.image]
        assert check == self.doc and np.array_equal(out.tex, tex)
        if alpha is not None:
            rgba = cv.imdecode(np.frombuffer(out.view(out.image), np.uint8), cv.IMREAD_UNCHANGED)
            assert np.array_equal(rgba[:, :, 3], alpha)
        assert digest(self.path.read_bytes()) == self.hash
        assert all(self.view(i) == out.view(i) for i in range(len(d["bufferViews"])) if i != self.image)
        report(
            path.with_suffix(".json"),
            {
                "sourceSHA256": self.hash,
                "outputSHA256": out.hash,
                "preservedBufferViews": {
                    i: digest(out.view(i)) for i in range(len(d["bufferViews"])) if i != self.image
                },
                "vertices": len(self.xyz),
                "triangles": len(self.tri),
                "joints": [len(s["joints"]) for s in d.get("skins", [])],
                "animationClips": len(d.get("animations", [])),
                "textureSHA256": digest(payload),
                "size": list(tex.shape[:2]),
            },
        )
