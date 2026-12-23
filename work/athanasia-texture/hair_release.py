"""Bake onto the released 4K and rigged assets, preserving all non-albedo views."""

import argparse
import base64
import copy
import json
import shutil
import struct

import numpy as np
from export import ANIME, LIT, TEX
from hair_bake import finish_edges, pigment
from hair_guides import BEFORE, GAME, OUT, ROOT, model, verify_job, write
from hair_mask import SKIN
from hair_project import JOBS
from hair_seams import reconcile
from hair_surface import Surface
from princess import digest, read, report

FILES = [ANIME, LIT, GAME, TEX]


def snapshot():
    BEFORE.mkdir(exist_ok=True, parents=True)
    for file in FILES:
        if not (BEFORE / file.name).exists():
            shutil.copy2(file, BEFORE / file.name)


def unpack(buf):
    magic, version, n, j, kind = struct.unpack_from("<4sIII4s", buf, 0)
    assert (magic, version, n, kind) == (b"glTF", 2, len(buf), b"JSON")
    doc = json.loads(buf[20 : 20 + j])
    return doc, buf[28 + j : 28 + j + doc["buffers"][0]["byteLength"]]


def extract(doc, bin, i):
    v = doc["bufferViews"][i]
    off = v.get("byteOffset", 0)
    return bin[off : off + v["byteLength"]]


def image(doc):
    attrs = doc["materials"][0]["pbrMetallicRoughness"]["baseColorTexture"]
    assert attrs.get("texCoord", 0) == 0
    im = doc["images"][doc["textures"][attrs["index"]]["source"]]
    assert im["mimeType"] == "image/png"
    return im["bufferView"]


def change(buf, png, previous):
    source, binary = unpack(buf)
    i = image(source)
    assert extract(source, binary, i) == previous
    doc = copy.deepcopy(source)
    v = doc["bufferViews"][i]
    a = v.get("byteOffset", 0)
    b = a + v["byteLength"]
    last = b == len(binary)
    end = b if last else b + (-b % 4)
    raw = png if last else png + b"\0" * (-len(png) % 4)
    v["byteLength"] = len(png)
    for j, view in enumerate(doc["bufferViews"]):
        if j != i and view.get("byteOffset", 0) >= end:
            view["byteOffset"] += len(raw) - (end - a)
    out = binary[:a] + raw + binary[end:]
    doc["buffers"][0]["byteLength"] = len(out)
    out += b"\0" * (-len(out) % 4)
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    result = (
        struct.pack(
            "<4sIII4s", b"glTF", 2, 28 + len(header) + len(out), len(header), b"JSON"
        )
        + header
        + struct.pack("<I4s", len(out), b"BIN\0")
        + out
    )
    test, data = unpack(result)
    assert extract(test, data, i) == png
    for j in range(len(source["bufferViews"])):
        if j != i:
            assert extract(test, data, j) == extract(source, binary, j)
    for key in source:
        if key not in ("bufferViews", "buffers"):
            assert test[key] == source[key], key
    return result


def replace(path, b):
    temp = path.with_suffix(path.suffix + ".new")
    temp.write_bytes(b)
    temp.replace(path)


def build():
    for name in JOBS:
        verify_job(name)
    s = Surface(model())
    tex = finish_edges(s, s.paste(pigment(s)))
    allowed = ~np.load(OUT / "protected.npy")
    seams = reconcile(s, tex, allowed)
    # Audit every pixel in addition to the visible face, ear and hand charts.
    scope = np.zeros(4096**2, bool)
    scope[s.texel[allowed]] = True
    assert not np.any(scope[s.texel[np.isin(s.m.chart[s.face], SKIN)]])
    assert not np.any(scope[s.texel[np.abs(s.p[:, 0]) > 0.43]])
    scope[s.dst] = scope[s.src]
    # Forbidden edge pixels keep their original padding as well.
    assert (
        tex.reshape(-1, 3)[s.texel[~allowed]]
        == s.m.tex.reshape(-1, 3)[s.texel[~allowed]]
    ).all()
    tex.reshape(-1, 3)[~scope] = s.m.tex.reshape(-1, 3)[~scope]
    changed = (tex != s.m.tex).any(2).ravel()
    assert not (changed & ~scope).any()
    assert np.array_equal(tex[3694:4091, 2352:3667], s.m.tex[3694:4091, 2352:3667])
    write(OUT / TEX.name, tex)
    write(OUT / "hair-scope.png", scope.reshape(4096, 4096).astype("uint8") * 255)
    previous = (BEFORE / TEX.name).read_bytes()
    png = (OUT / TEX.name).read_bytes()
    results = {TEX.name: digest(png)}
    for file in FILES[:3]:
        b = change((BEFORE / file.name).read_bytes(), png, previous)
        (OUT / file.name).write_bytes(b)
        results[file.name] = digest(b)
    result = {
        "size": list(tex.shape),
        "hairTexels": int(allowed.sum()),
        "painted": int(changed[s.texel].sum()),
        "gutters": int(changed[s.dst].sum()),
        "other": int((changed & ~scope).sum()),
        "seams": seams,
        "inputFiles": {f.name: digest((BEFORE / f.name).read_bytes()) for f in FILES},
        "files": results,
    }
    report(OUT / "hair-verified.json", result)
    print(result)


def install():
    info = json.loads((OUT / "hair-verified.json").read_text())
    installed = OUT / "hair-installed.json"
    last = json.loads(installed.read_text())["files"] if installed.exists() else {}

    def guarded(f):
        return digest(f.read_bytes()) in (
            info["inputFiles"][f.name],
            info["files"][f.name],
            last.get(f.name),
        )

    # Allow a repeat install, but refuse to clobber independent work.
    for f in FILES:
        assert guarded(f), f
        assert digest((OUT / f.name).read_bytes()) == info["files"][f.name]
    old = base64.b64encode(GAME.read_bytes())
    new = base64.b64encode((OUT / GAME.name).read_bytes())
    tag = b'"./assets/athanasia.glb":{"type":"model/gltf-binary","base64":"'
    packed = [f for f in ROOT.glob("Aerfall.assets-*.js") if tag in f.read_bytes()]
    if packed:
        assert len(packed) == 1
        filename = packed[0]
        data = filename.read_bytes()
        assert data.count(tag + old + b'"') == 1
        replace(filename, data.replace(tag + old + b'"', tag + new + b'"'))
        assert filename.read_bytes().replace(tag + new + b'"', tag + old + b'"') == data
    for f in FILES:
        replace(f, (OUT / f.name).read_bytes())
        assert digest(f.read_bytes()) == info["files"][f.name]
    assert np.array_equal(read(TEX), read(OUT / TEX.name))
    report(installed, info)
    print("Installed and verified", *info["files"])


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("action", choices=["snapshot", "build", "install"])
    {"snapshot": snapshot, "build": build, "install": install}[
        cli.parse_args().action
    ]()
