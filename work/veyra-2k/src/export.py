"""Apply the 2K base color and round the front hair on each export."""

from geometry import *
import copy
import base64
from fringe import fit_fringe

out = D / "output"
out.mkdir(exist_ok=True)
png = (out / "Veyra-BaseColor-2K.png").read_bytes()
assert png[:8] == b"\x89PNG\r\n\x1a\n" and struct.unpack(">II", png[16:24]) == (
    2048,
    2048,
)


def pad(b, fill=b"\x00"):
    return b + fill * (-len(b) % 4)


def write(dest, j, b):
    j["buffers"][0]["byteLength"] = len(b)
    desc = pad(json.dumps(j, ensure_ascii=False, separators=(",", ":")).encode(), b" ")
    b = pad(b)
    dest.write_bytes(
        struct.pack("<4s4I", b"glTF", 2, 28 + len(desc) + len(b), len(desc), 0x4E4F534A)
        + desc
        + struct.pack("<I4s", len(b), b"BIN\x00")
        + b
    )


def change(src, dest, lining=False):
    j, old = glb(src)
    img = j["images"][0]
    v = j["bufferViews"][img["bufferView"]]
    h = v.get("byteOffset", 0)
    assert not any(old[h + v["byteLength"] :]) and all(
        vi is v or vi.get("byteOffset", 0) + vi["byteLength"] <= h
        for vi in j["bufferViews"]
    )
    data = old[:h] + png
    img["mimeType"] = "image/png"
    img["name"] = "Veyra-BaseColor-2K"
    v["byteLength"] = len(png)
    panels = coat_panels(j, data) if lining or src == game else None
    data, keep = fit_fringe(j, data)
    if panels is not None:
        assert not panels[~keep].any()
        data = line_coat(j, data, panels[keep], runtime=src == game)
        # The normal glTF texture remains usable independently of the runtime
        # projection. Keep one local, indexed copy in the two Three.js assets.
        data = attach_views(j, data)
    write(out / dest, j, data)
    new, jd = glb(out / dest)
    h = v["byteOffset"]
    assert new == j and jd[h : h + len(png)] == png
    source, _ = glb(src)
    for key in ("nodes", "skins", "animations", "samplers", "textures"):
        assert new.get(key) == source.get(key)
    for k, view in enumerate(source["bufferViews"]):
        if view.get("target") or k == img["bufferView"]:
            continue
        begin = view.get("byteOffset", 0)
        end = begin + view["byteLength"]
        start = new["bufferViews"][k]["byteOffset"]
        assert old[begin:end] == jd[start : start + view["byteLength"]]
    print(dest, len(jd), "bytes. Original rig and animation checks passed.", flush=True)


def attach_views(j, data):
    from scipy.spatial import cKDTree
    src = (D / "bake/hair48/veyra-views.bin").read_bytes()
    assert struct.unpack_from("<I",src,48*4)[0] == len(src)
    j["materials"][0].setdefault("extras", {})["nano48"] = base64.b64encode(src).decode()
    p = read(j,data)[0]
    basep = read(*glb(base))[0]
    rest = (p-p.min(0))/np.ptp(p,axis=0)*np.ptp(basep,axis=0)+basep.min(0)
    def faces(name):
        return np.fromfile(D / "bake" / name, "<f4").reshape(-1, 3, 9)
    body, fringe, lining = faces("geo.bin"), faces("fringe.bin"), faces("cuffs.bin")
    body = body[body[:,0,8]!=7]
    fringe[:,:,8] = 7
    mesh = np.concatenate((body,fringe,lining)).reshape(-1,9)
    dist, idx = cKDTree(mesh[:,:3]).query(rest)
    assert dist.max() < 0.00001
    ids = mesh[idx,8].astype(int)
    flags = np.zeros(len(p),dtype="<f4")
    flags[np.isin(ids,[2,15,19,21,24])] = 1
    # Keep the corrected crown on its fixed UVs. Fade the captured views
    # back in along the lower locks, below the brim (transfer.cpp).
    # The inner sheet and its tips (3, 6, 9, 23) stay on the fixed UV
    # material throughout. Projecting a view would reprint the cape here.
    hair = np.isin(ids, [5, 7, 8, 14, 22])
    y = 1024 - rest[hair, 1] * (2048 / 1.075)
    t = np.clip((y - 540) / 130, 0, 1)
    flags[hair] = t * t * (3 - 2 * t)
    flags[np.isin(ids,[0,25,26])] = 2
    flags[(ids==1)&(rest[:,1] < .285)] = 2
    data = pad(data)
    attr = len(j["accessors"])
    j["accessors"].append(dict(bufferView=len(j["bufferViews"]),count=len(flags),
                               componentType=5126,type="SCALAR"))
    j["bufferViews"].append(dict(buffer=0,byteOffset=len(data),
                                 byteLength=flags.nbytes,target=34962))
    j["meshes"][0]["primitives"][0]["attributes"]["_NANO"] = attr
    return data + flags.tobytes()


def coat_panels(j, data):
    _, _, uv, t = read(j, data)
    _, _, us, ts = read(*glb(base))
    charts = np.fromfile(D / "bake/charts.bin", "<i4")
    from scipy.spatial import cKDTree

    dist, ids = cKDTree(us[ts].mean(axis=1)).query(uv[t].mean(axis=1))
    assert dist.max() < 1e-5
    # Every garment triangle must match even if Blender rotated the vertex order.
    on = np.isin(charts[ids], [2, 4, 6, 8])
    assert on.sum() == np.isin(charts, [2, 4, 6, 8]).sum()
    return on


def lining_colors(p, ps):
    # Interpolate the same linear plum palette for both the game and the viewer.
    x, y, _ = ((p - p.min(0)) / np.ptp(p, axis=0) * np.ptp(ps, axis=0) + ps.min(0)).T
    fade = np.clip((-y - 0.004) * 4.3, 0, 1)
    value = (
        fade * 0.81 + np.clip(abs(x) * 3.9, 0, 1) * 0.15 + np.cos(x * 92 - 3 * y) * 0.04
    )
    rgb = np.array([76, 48, 86]) + np.clip(value, 0, 1)[:, None] * [47, 38, 44]
    return ((rgb / 255 + 0.055) / 1.055) ** 2.4


def line_coat(j, data, panels, runtime):
    p, n, uv, t = read(j, data)
    ps, _, _, _ = read(*glb(base))
    on = np.pad(panels, (0, len(t) - len(panels)))

    def append(values, kind, component=5126, idx=False):
        nonlocal data
        data = pad(data)
        offset = len(data)
        b = values.astype({5126: "<f4", 5123: "<u2", 5125: "<u4"}[component]).tobytes()
        data += b
        view = len(j["bufferViews"])
        j["bufferViews"].append(
            dict(
                buffer=0,
                byteOffset=offset,
                byteLength=len(b),
                target=34963 if idx else 34962,
            )
        )
        a = len(j["accessors"])
        j["accessors"].append(
            dict(bufferView=view, count=len(values), componentType=component, type=kind)
        )
        return a

    original = j["meshes"][0]["primitives"][0]
    colors = lining_colors(p, ps)
    if runtime:
        # Keep the entire figure in one double-sided draw for the procedural
        # actor and its skinned copies. Only coat backs use this attribute.
        assert not np.intersect1d(t[on], t[~on]).size
        colors[t[~on]] = 0
        original["attributes"]["_LINING"] = append(colors, "VEC3")
        return data

    side = copy.deepcopy(j["materials"][0])
    side["doubleSided"] = False
    side["name"] = "Veyra • Coat exterior"
    j["materials"].append(side)
    j["materials"].append(
        dict(
            name="Veyra • Violet lining",
            doubleSided=False,
            pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=0.86),
        )
    )
    linen = copy.deepcopy(original)
    outside = copy.deepcopy(original)
    outside["material"] = 1
    linen["material"] = 2
    itype = j["accessors"][original["indices"]]["componentType"]
    original["indices"] = append(t[~on].ravel(), "SCALAR", itype, True)
    outside["indices"] = append(t[on].ravel(), "SCALAR", itype, True)
    linen["indices"] = append(t[on][:, ::-1].ravel(), "SCALAR", itype, True)
    linen["attributes"]["NORMAL"] = append(-n, "VEC3")
    linen["attributes"]["COLOR_0"] = append(colors, "VEC3")
    j["meshes"][0]["primitives"] += [outside, linen]
    print("extra back-facing triangles for violet lining", int(on.sum()))
    return data


if __name__ == "__main__":
    change(base, "Veyra-Base-2K.glb")
    change(game, "Veyra-Rig-2K.glb")
    if "--quick" not in sys.argv:
        change(anim, "Veyra-Animated-2K.glb")
        change(anim, "Veyra-Violet-2K.glb", True)
