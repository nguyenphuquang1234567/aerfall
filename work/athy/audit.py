"""Verify the released model, facial detail and stereo sound bank."""

from glb import GLB, base, np
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from PIL import Image
from scipy.io import wavfile

a = GLB("public/assets/athanasia.glb")
original = GLB(base)
p = a.a("POSITION")
print("joints", len(a.doc["skins"][0]["joints"]))
for key in ("POSITION", "NORMAL", "TEXCOORD_0"):
    src = np.vstack([original.a(key, i) for i in (0, 1)])
    assert np.array_equal(a.a(key), src)
    print(key, "max diff", np.max(abs(a.a(key) - src)))
assert len(a.parts) == 1
for i in range(len(a.parts)):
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


# Require the original hand faces at both levels, including every edge
# crossing the former cut. UV duplicates must move together as the palm turns.
def hand_faces(indices):
    tri = indices.reshape(-1, 3)
    region = (abs(p[:, 0]) > 0.581) & (p[:, 1] > 0.34)
    return tri[region[tri].any(1)]


reference = hand_faces(original.a("idx"))
joint, weight, twist = a.a("JOINTS_0"), a.a("WEIGHTS_0"), a.a("_SLEEVE")
assert not twist[abs(p[:, 0]) > 0.601].any()
_, first, weld = np.unique(p, axis=0, return_index=True, return_inverse=True)
for indices in (a.a("idx"), a.acc(a.doc["meshes"][0]["extras"]["farIndex"])):
    tri = hand_faces(indices)
    assert set(map(tuple, tri)) == set(map(tuple, reference))
    used = np.unique(tri)
    assert set(joint[used][weight[used] > 0.0001]) == {10, 11, 14, 15, *range(29, 59)}
    for arr in (joint, weight, twist):
        assert np.array_equal(arr[used], arr[first[weld[used]]])
    # After welding texture seams, each wrist edge must have both faces.
    welded = weld[indices.reshape(-1, 3)]
    wrist = (abs(p[first, 0]) > 0.55) & (p[first, 1] > 0.34)
    welded = welded[wrist[welded].any(1)]
    edges = np.stack((welded, np.roll(welded, 1, axis=1)), axis=-1).reshape(-1, 2)
    edges = edges[wrist[edges].any(1)]
    pairs = set(map(tuple, edges))
    assert len(pairs) == len(edges) and all((v, u) in pairs for u, v in pairs)
    print("original hand faces", len(tri), "paired edges", len(edges) // 2)


im = a.doc["images"][0]
bv = a.doc["bufferViews"][im["bufferView"]]
png = a.data[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]]
print(sha256(png).hexdigest())
assert png == base.with_name("Athanasia-BaseColor-4K.png").read_bytes()
assert png in original.data
assert png in GLB(base.with_name("Athanasia-4K-PBR.glb")).data

# Measure the unlit atlas at triangle centres. The previous projected
# finger outlines reached 60 or less in green on both hands. Check the wrist
# and palm on matching sides so the softer palm tint stays intentional.
with Image.open(BytesIO(png)) as image:
    assert image.size == (4096, 4096)
    rgb = np.asarray(image)
xyz = p[reference].mean(axis=1)
ny = a.a("NORMAL")[reference, 1].mean(axis=1)
uv = (a.a("TEXCOORD_0")[reference].mean(axis=1) * 4096).astype(int)
samples = rgb[uv[:, 1], uv[:, 0]]
for side, sign in (("Left", 1), ("Right", -1)):
    x = sign * xyz[:, 0]
    hand = x > 0.585
    assert hand.sum() > 1200 and samples[hand, 1].min() >= 128, side
    wrist = hand & (x < 0.615)
    palm = (x > 0.630) & (x < 0.690) & (xyz[:, 2] < 0.140)
    for direction in (-1, 1):
        facing = ny * direction > 0.6
        w = np.median(samples[wrist & facing], axis=0)
        h = np.median(samples[palm & facing], axis=0)
        print(side, "wrist and hand RGB", w, h)
        assert np.max(abs(w - h)) <= 12, side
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
