"""Fit only the two forehead charts in existing Veyra exports."""
import json
import struct

import numpy as np
from scipy.spatial import cKDTree

from geometry import D, glb, read
from fringe import hairstyle

out = D / "bake/soft-fringe/staged"
out.mkdir(exist_ok=True, parents=True)
_, origin, span, hair, normals, coords, faces, parents = hairstyle()
charts = np.fromfile(D / "bake/charts.bin", "<i4")[parents.astype(int)]
ids = np.unique(faces[np.isin(charts, [39, 57])])
assert len(ids) == 1985
atlas = (out / "Veyra-BaseColor-2K.png").read_bytes()


def patch_mesh(path):
    j, src = glb(path)
    data = bytearray(src)
    pos, normal, uv, tri = read(j, data)
    dist, vertex = cKDTree(uv).query(coords[ids])
    assert dist.max() < 1e-6 and len(np.unique(vertex)) == len(ids)
    selected = np.isin(tri, vertex)
    # Some vertices on the shared seam have a duplicate with another UV.
    assert np.all(selected.all(1) == selected.any(1))
    target = (hair[ids] - origin) / span * np.ptp(pos, axis=0) + pos.min(0)
    displacement = np.linalg.norm(pos[vertex] - target, axis=1)
    assert displacement.max() < 0.018
    moved = displacement > 2e-7
    pos[vertex[moved]] = target[moved]
    normal[vertex] = normals[ids]
    print(path.name, int(moved.sum()), "moved vertices")
    # Preserve the original GLB, including its independent game texture.
    if path.name == "veyra.glb":
        raw = bytearray(path.read_bytes())
        start = 28 + struct.unpack_from("<I", raw, 12)[0]
        raw[start:start + len(data)] = data
        (out / path.name).write_bytes(raw)
        return
    view = j["bufferViews"][j["images"][0]["bufferView"]]
    start = view["byteOffset"]
    stop = (start + view["byteLength"] + 3) & ~3
    if stop > len(data):
        stop = len(data)
    new = atlas + bytes(-len(atlas) % 4)
    delta = len(new) - (stop - start)
    data[start:stop] = new
    view["byteLength"] = len(atlas)
    for v in j["bufferViews"]:
        if v.get("byteOffset", 0) >= stop:
            v["byteOffset"] += delta
    j["buffers"][0]["byteLength"] = len(data)
    meta = json.dumps(j, ensure_ascii=False, separators=(",", ":")).encode()
    meta += b" " * (-len(meta) % 4)
    header = struct.pack("<4s4I", b"glTF", 2, 28 + len(meta) + len(data), len(meta), 0x4E4F534A)
    (out / path.name).write_bytes(header + meta + struct.pack("<I4s", len(data), b"BIN\0") + data)


for path in sorted((D / "output").glob("Veyra-*-2K.glb")):
    patch_mesh(path)
patch_mesh(D / "../../public/assets/veyra.glb")
