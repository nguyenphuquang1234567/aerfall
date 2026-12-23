"""Check the installed 4K, both game LODs and the local viewer after packaging."""

import base64
import json

import cv2 as cv
import numpy as np
from hair_guides import BEFORE, GAME, OUT, ROOT, model
from hair_mask import GLB
from hair_release import FILES, LIT, TEX, extract, image, unpack
from princess import RESULT, digest, read


def check_assets():
    record = json.loads((OUT / "hair-installed.json").read_text())
    original = read(BEFORE / TEX.name)
    changed = (read(TEX) != original).any(2)
    mask = cv.imread(str(OUT / "hair-scope.png"), 0)
    assert mask.shape == changed.shape == (4096, 4096)
    assert not changed[mask == 0].any()
    assert changed.sum() == record["painted"] + record["gutters"]
    assert digest(TEX.read_bytes()) == record["files"][TEX.name]
    print("Changed within hair and its padding", changed.sum(), "outside", 0)
    for f in FILES[:3]:
        old = (BEFORE / f.name).read_bytes()
        new = f.read_bytes()
        assert digest(old) == record["inputFiles"][f.name]
        assert digest(new) == record["files"][f.name]
        a, src = unpack(old)
        b, dst = unpack(new)
        assert image(a) == image(b)
        assert extract(b, dst, image(b)) == TEX.read_bytes()
        assert len(a["bufferViews"]) == len(b["bufferViews"])
        for j in range(len(a["bufferViews"])):
            if j != image(a):
                assert extract(a, src, j) == extract(b, dst, j)
        for k in a.keys() | b.keys():
            if k not in ("buffers", "bufferViews"):
                assert a[k] == b[k]
        print(f.name, "only base color changed")


def check_light():
    # A fragment can only lie within the range of each linear expression
    # across the 3 vertices. Bound the whole shader region conservatively.
    rig = GLB(GAME)
    m = model()
    hair = np.load(OUT / "hair.npy")
    positions = rig.a("POSITION")
    inside = np.zeros(len(positions), bool)
    inside[m.tri[hair]] = True
    inside[m.tri[~hair]] = False
    far = rig.doc["meshes"][0]["extras"]["farIndex"]
    for ix in (rig.a("idx"), rig.acc(far)):
        tri = ix.reshape(-1, 3)
        xyz = positions[tri]
        y, z = xyz[:, :, 1], xyz[:, :, 2]
        region = (
            (y.max(1) > 0.125)
            & (y.min(1) < 0.625)
            & ((-z).max(1) > 0.015)
            & ((y - z).max(1) > 0.345)
        )
        print(
            "LOD",
            len(tri),
            "triangles in lighting region",
            region.sum(),
            "nonhair vertices",
            (~inside[tri[region]]).sum(),
        )
        assert region.any() and inside[tri[region]].all()


def check_offline():
    page = (RESULT / "Athanasia-3D.html").read_bytes()
    for tag, f in [(b"model", LIT), (b"model-game", GAME)]:
        data = base64.b64encode(f.read_bytes())
        assert b'id="' + tag + b'">' + data + b"</script>" in page
    assert (ROOT / "dist/assets/athanasia.glb").read_bytes() == GAME.read_bytes()
    key = b'"./assets/athanasia.glb":{"type":"model/gltf-binary","base64":"'
    assert (
        sum(
            key + data + b'"' in f.read_bytes()
            for f in ROOT.glob("Aerfall.assets-*.js")
        )
        == 1
    )
    assert b"lightLocks" in (ROOT / "Aerfall.html").read_bytes()
    print("Offline viewer, game payload and build verified")


if __name__ == "__main__":
    check_assets()
    check_light()
    check_offline()
