"""Embed an independent 4K base color without changing any source buffer view."""

import copy, struct, json
from princess import Model, GLB, RESULT, OUT, report, digest, write
from project import prepare, restore
import earrings
import hand_skin
import numpy as np
import cv2 as cv

TEX = RESULT / "Athanasia-BaseColor-4K.png"
ANIME = RESULT / "Athanasia-4K.glb"
LIT = RESULT / "Athanasia-4K-PBR.glb"


def clean(a):
    # Outliers due to subpixel visibility changes at ownership boundaries only.
    a.dilate()
    edge = cv.morphologyEx(a.owner, cv.MORPH_GRADIENT, np.ones((5, 5), "uint8")) != 0
    sel = edge & a.used & (a.owner != 3)
    med = cv.medianBlur(a.rgb, 3)[sel].astype("f")
    c = a.rgb[sel].astype("f")
    t = np.clip((np.abs(c - med).max(1) - 30) * 0.018, 0, 0.84)
    a.rgb[sel] = np.rint(c + (med - c) * t[:, None]).astype(np.uint8)
    hand_skin.bake(a)
    # Fill gutters all the way to their Voronoi bisectors. No background under mips.
    _, lab = cv.distanceTransformWithLabels(
        np.uint8(~a.used), cv.DIST_L2, 5, labelType=cv.DIST_LABEL_PIXEL
    )
    a.rgb[~a.used] = a.rgb[a.used][lab[~a.used] - 1]
    return a.rgb


def build(a, lit):
    m = a.m
    d = copy.deepcopy(m.doc)
    binary = bytearray(m.bin)

    def add(payload, **kw):
        binary.extend(b"\0" * (-len(binary) % 4))
        i = len(d["bufferViews"])
        d["bufferViews"].append(
            dict(buffer=0, byteOffset=len(binary), byteLength=len(payload), **kw)
        )
        binary.extend(payload)
        return i

    prim = d["meshes"][0]["primitives"][0]
    attr = prim["attributes"]
    uv = add(m.uv.astype("<f4").tobytes(), target=34962)
    attr["TEXCOORD_1"] = attr["TEXCOORD_0"]
    attr["TEXCOORD_0"] = len(d["accessors"])
    d["accessors"].append(
        dict(bufferView=uv, componentType=5126, count=len(m.xyz), type="VEC2")
    )
    img = add(TEX.read_bytes())
    tex = len(d["textures"])
    d["textures"].append(dict(source=len(d["images"])))
    d["images"].append(
        dict(name="Athanasia | 4K Base Color", bufferView=img, mimeType="image/png")
    )
    mat = d["materials"][prim["material"]]
    mat["pbrMetallicRoughness"]["baseColorTexture"] = dict(index=tex)
    mat["normalTexture"]["texCoord"] = 1
    mat["name"] = "Athanasia • " + ("Satin" if lit else "Illustration")
    if not lit:
        d.setdefault("extensionsUsed", []).append("KHR_materials_unlit")
        mat.setdefault("extensions", {})["KHR_materials_unlit"] = {}
    earrings.append(d, add, mat)
    d["buffers"][0]["byteLength"] = len(binary)
    binary += b"\0" * (-len(binary) % 4)
    head = json.dumps(d, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    dst = LIT if lit else ANIME
    dst.write_bytes(
        struct.pack(
            "<4sIII4s", b"glTF", 2, 28 + len(binary) + len(head), len(head), b"JSON"
        )
        + head
        + struct.pack("<I4s", len(binary), b"BIN\0")
        + binary
    )
    test = load(dst)
    assert all(test.view(i) == m.view(i) for i in range(len(m.doc["bufferViews"])))
    assert np.array_equal(test.uv, m.uv)
    assert np.array_equal(test.attr(attr["TEXCOORD_1"]), m.originalUV)
    assert np.array_equal(test.tex, a.rgb)
    accessory = test.doc["meshes"][0]["primitives"][1]
    pos, nrm, uv, idx = earrings.findings()
    for attr, expected in (("POSITION", pos), ("NORMAL", nrm), ("TEXCOORD_0", uv)):
        assert np.array_equal(test.attr(accessory["attributes"][attr]), expected)
    assert np.array_equal(test.attr(accessory["indices"]).ravel(), idx.ravel())
    assert test.doc["nodes"] == m.doc["nodes"] and test.doc.get(
        "animations"
    ) == m.doc.get("animations")
    assert digest(GLB.read_bytes()) == m.hash
    print("Verified", dst, dst.stat().st_size)


def load(dst):
    raw = dst.read_bytes()
    magic, ver, n, j, k = struct.unpack_from("<4sIII4s", raw)
    assert (magic, ver, n, k) == (b"glTF", 2, len(raw), b"JSON")
    m = Model.__new__(Model)
    m.doc = json.loads(raw[20 : 20 + j])
    m.bin = raw[28 + j :]
    p = m.doc["meshes"][0]["primitives"][0]
    attr = p["attributes"]
    m.xyz, m.n, m.uv = [
        m.attr(attr[k]).copy() for k in ("POSITION", "NORMAL", "TEXCOORD_0")
    ]
    m.tri = m.attr(p["indices"]).astype("i").reshape(-1, 3)
    mat = m.doc["materials"][p["material"]]
    info = mat["pbrMetallicRoughness"]["baseColorTexture"]
    assert info.get("texCoord", 0) == 0 and mat["normalTexture"]["texCoord"] == 1
    image = m.doc["images"][m.doc["textures"][info["index"]]["source"]]
    m.tex = cv.imdecode(
        np.frombuffer(m.view(image["bufferView"]), np.uint8), cv.IMREAD_COLOR
    )[:, :, ::-1].copy()
    return m


def package(a):
    earrings.repair(a)
    clean(a)
    earrings.charts(a)
    write(TEX, a.rgb)
    for lit in (False, True):
        build(a, lit)
    report(
        OUT / "verified.json",
        dict(
            source=a.m.hash,
            vertices=len(a.m.xyz) + len(earrings.findings()[0]),
            triangles=len(a.m.tri) + len(earrings.findings()[3]),
            originalVertices=len(a.m.xyz),
            originalTriangles=len(a.m.tri),
            size=a.rgb.shape,
            files={f.name: digest(f.read_bytes()) for f in (ANIME, LIT, TEX)},
            unchangedViews=[
                digest(a.m.view(i)) for i in range(len(a.m.doc["bufferViews"]))
            ],
        ),
    )


if __name__ == "__main__":
    package(restore(prepare(), "adjusted"))
