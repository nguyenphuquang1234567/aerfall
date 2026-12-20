"""Preserve the original mesh data and replace only the embedded base color."""

from geometry import *
import copy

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
    if lining:
        data = line_coat(j, data)
    write(out / dest, j, data)
    new, jd = glb(out / dest)
    assert new == j and jd[:h] == old[:h] and jd[h : h + len(png)] == png
    if not lining:
        for k in [
            "nodes",
            "accessors",
            "materials",
            "meshes",
            "skins",
            "animations",
            "samplers",
            "textures",
        ]:
            assert new.get(k) == glb(src)[0].get(k)
    print(
        dest,
        len(jd),
        "bytes. Unchanged source binary geometry and animation bytes:",
        h,
        flush=True,
    )


def line_coat(j, data):
    p, n, uv, t = read(j, data)
    ps, ns, us, ts = read(*glb(base))
    charts = np.fromfile(D / "bake/charts.bin", "<i4")
    from scipy.spatial import cKDTree

    dist, ids = cKDTree(us[ts].mean(axis=1)).query(uv[t].mean(axis=1))
    assert dist.max() < 1e-5
    # Every garment triangle must match even if Blender rotated the vertex order.
    on = np.isin(charts[ids], [2, 4, 6, 8])
    assert on.sum() == np.isin(charts, [2, 4, 6, 8]).sum()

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
    # Interpolate the muted plum lining palette over the back of the tails only.
    # Use identical position and skin accessors for both faces, so there is no seam or offset.
    x, y, z = (p - p.min(0)).T / np.ptp(p, axis=0)[:, None] * np.ptp(ps, axis=0)[
        :, None
    ] + ps.min(0)[:, None]
    fade = np.clip((-y - 0.004) * 4.3, 0, 1)
    value = (
        fade * 0.81 + np.clip(abs(x) * 3.9, 0, 1) * 0.15 + np.cos(x * 92 - 3 * y) * 0.04
    )
    rgb = np.array([76, 48, 86]) + np.clip(value, 0, 1)[:, None] * [47, 38, 44]
    c = ((rgb / 255 + 0.055) / 1.055) ** 2.4
    linen["attributes"]["COLOR_0"] = append(c, "VEC3")
    j["meshes"][0]["primitives"] += [outside, linen]
    print("extra back-facing triangles for violet lining", int(on.sum()))
    return data


if __name__ == "__main__":
    change(base, "Veyra-Base-2K.glb")
    change(game, "Veyra-Rig-2K.glb")
    if "--quick" not in sys.argv:
        change(anim, "Veyra-Animated-2K.glb")
        change(anim, "Veyra-Violet-2K.glb", True)
