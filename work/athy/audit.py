"""Verify the released model, facial detail and stereo sound bank."""

from glb import GLB, base, np
from hashlib import sha256
from pathlib import Path
from scipy.io import wavfile

a = GLB("public/assets/athanasia.glb")
original = GLB(base)
p = a.a("POSITION")
print("joints", len(a.doc["skins"][0]["joints"]))
for key in ("POSITION", "NORMAL", "TEXCOORD_0"):
    src = np.vstack([original.a(key, i) for i in (0, 1)])
    assert np.array_equal(a.a(key), src)
    print(key, "max diff", np.max(abs(a.a(key) - src)))
for i in range(2):
    print(
        i,
        a.a("POSITION", i).shape,
        len(a.a("idx", i)) // 3,
        np.unique(a.a("JOINTS_0", i)).size,
        "sum bounds",
        np.min(a.a("WEIGHTS_0", i).sum(1)),
        np.max(a.a("WEIGHTS_0", i).sum(1)),
    )
    assert np.isfinite(a.a("NORMAL", i)).all()
    assert a.a("idx", i).max() < len(a.a("POSITION", i))
    assert np.allclose(a.a("WEIGHTS_0", i).sum(1), 1)
    assert a.a("JOINTS_0", i).max() < 59
face = (abs(p[:, 0]) < 0.07) & (p[:, 1] > 0.59) & (p[:, 2] > 0.112)
assert np.all(a.a("WEIGHTS_0")[face, 0] == 1)
assert np.all(a.a("JOINTS_0")[face, 0] == 5)


def faces(idx):
    f = idx.reshape(-1, 3)
    return {tuple(t) for t in f[face[f].all(1)]}


hi = faces(a.a("idx"))
lo = faces(a.acc(a.doc["meshes"][0]["extras"]["farIndex"]))
print("face", face.sum(), len(hi), len(lo), len(hi ^ lo))
assert hi == lo

# Check both hand levels in bind pose, including the small closed cuff tubes.
hand = a.a("POSITION", 1)
normal = a.a("NORMAL", 1)
joint, weight = a.a("JOINTS_0", 1), a.a("WEIGHTS_0", 1)
far = a.acc(a.doc["meshes"][0]["extras"]["farHandIndex"])
for indices in (a.a("idx", 1), far):
    tri = indices.reshape(-1, 3)
    assert set(joint[tri][weight[tri] > 0]) == {10, 11, 14, 15, *range(29, 59)}
    edges = np.stack((tri, np.roll(tri, 1, axis=1)), axis=-1).reshape(-1, 2)
    # Each directed edge must have exactly one opposite partner.
    pairs = set(map(tuple, edges))
    assert len(pairs) == len(edges) and all((v, u) in pairs for u, v in pairs)
    x, y, z = hand[tri].transpose(1, 0, 2)
    assert (np.sum(np.cross(y - x, z - x) * normal[tri].mean(1), axis=1) > 0).all()
    print("hands", len(tri), "triangles", np.unique(tri).size, "referenced vertices")

im = a.doc["images"][0]
bv = a.doc["bufferViews"][im["bufferView"]]
png = a.data[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]]
print(sha256(png).hexdigest())
assert png == base.with_name("Athanasia-BaseColor-4K.png").read_bytes()
print("size", Path("public/assets/athanasia.glb").stat().st_size)
audio = []
for p in Path("public/sfx").glob("at_*.wav"):
    hz, d = wavfile.read(p)
    assert d.shape[1] == 2 and hz == 32000
    audio.append(
        (
            p.stem,
            len(d) / hz,
            np.max(abs(d.astype(float))) / 32768,
            np.mean((d.astype(float) / 32768) ** 2) ** 0.5,
        )
    )
assert len(audio) == 48 and all(0 < take[2] < 1 for take in audio)
print(
    len(audio),
    sum(r[1] for r in audio),
    max(audio, key=lambda r: r[2]),
    min(audio, key=lambda r: r[3]),
)
