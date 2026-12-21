"""Export original game rig + a separate, clip-bearing GLB with its own extra sleeve faces."""

from veyra import HERE, ROOT, OUT, HAIR, FRINGE, FACE_SKIN, EYES, Cam, View
from asset import Asset, write, thumb, report
from raster import draw
from generate import verify_job
from pipeline import plans
import numpy as np
import cv2 as cv
import json

DEST = (HERE if OUT == ROOT / "work/record/veyra/nb3" else OUT) / "result"
ANIMATED = ROOT / "work/veyra-2k/output/Veyra-Animated-2K.glb"


def export(a):
    m = a.m
    rgba = cv.imdecode(np.frombuffer(m.view(m.image), np.uint8), cv.IMREAD_UNCHANGED)
    assert rgba.shape == (2048, 2048, 4)
    alpha = cv.resize(rgba[:, :, 3], (4096, 4096), interpolation=cv.INTER_NEAREST)
    m.save(a.rgb, DEST / "Veyra.glb", alpha=alpha)
    write(DEST / "Veyra-BaseColor.png", a.rgb)
    # The other asset includes extra wrist faces. Retain its own arm paint
    # in precisely those UVs, leaving the common atlas identical on both rigs.
    alt = Asset(ANIMATED)
    assert alt.hash == "ed289a20d6abcab6cc60c3ff392d04cb1baf023972d124856ccb3c3e80d6360e"
    assert (
        m.doc["nodes"] == alt.doc["nodes"]
        and m.doc["skins"][0]["joints"] == alt.doc["skins"][0]["joints"]
    )

    def binds(model):
        bid = model.doc["skins"][0]["inverseBindMatrices"]
        return model.view(model.doc["accessors"][bid]["bufferView"])

    assert binds(m) == binds(alt)
    uv = np.column_stack([alt.uv * a.size - 0.5, np.ones(len(alt.uv), "f")])
    ids = draw(uv, alt.tri, a.size, a.size, np.ones(len(alt.tri), bool))[0]
    assert np.all(ids[a.used] >= 0)
    extra = (ids >= 0) & ~a.used
    pad = cv.dilate(extra.astype("uint8"), np.ones((9, 9), "uint8")).astype(bool) & ~a.used
    tex = a.rgb.copy()
    tex[pad] = cv.resize(alt.tex, (a.size, a.size), interpolation=cv.INTER_CUBIC)[pad]
    alt.save(tex, DEST / "Veyra-Animated.glb")
    # A preview-only per-triangle switch. Never edit a model or embed debug labels.
    group = np.select(
        [np.isin(m.part, [2, 15, 19, 21, 24]), np.isin(m.tag, [HAIR, FRINGE])], [1, 2], 0
    ).astype("uint8")
    group.tofile(OUT / "groups.bin")
    jobs = ["portrait"] + [p[0] for p in plans(m)] + ["silk"]
    receipts = {name: verify_job(name) for name in jobs}
    assert all(rec["modelVersion"] == "gemini-nano-banana-3" for rec in receipts.values())
    report(
        DEST / "verification.json",
        dict(
            jobs={k: v["sha256"] for k, v in receipts.items()},
            model=receipts["portrait"]["modelVersion"],
            extraUVPixels=int(extra.sum()),
            alphaExact=np.array_equal(alpha[::2, ::2], rgba[:, :, 3]),
            clips=[clip["name"] for clip in alt.doc["animations"]],
            eyes=json.loads((OUT / "landmarks.json").read_text()),
            reverse=json.loads((OUT / "reverse.json").read_text()),
            sideRepair=json.loads((OUT / "side-repair.json").read_text()),
            seams=json.loads((OUT / "seams.json").read_text()),
        ),
    )
    assert all(p.is_file() for p in [DEST / "Veyra.glb", DEST / "Veyra-Animated.glb"])
    print("Released both rigs into", DEST)


def inspect(a):
    checks = []
    for name, yaws, pitch, w, h, height, point in [
        ("body", [0, -45, -90, -135, 180, 135, 90, 45], 0, 1536, 1920, 2.073, (0, 0.98, 0)),
        ("face", [0, -37, 38, -70, 70], -2, 1600, 1380, 0.332, (0, 1.63, 0.06)),
        ("head", [0, -44, 44, 180], 0, 1440, 1360, 0.435, (0, 1.62, 0.034)),
        ("hair", [0, -57, -124, 180, 124, 57], 0, 1472, 1600, 0.938, (0, 1.405, -0.085)),
        ("tips", [147, 180, -147], -25, 1520, 1250, 0.528, (0, 1.182, -0.208)),
        ("skin", [0, -45, 45], 0, 1400, 1360, 0.295, (0, 1.644, 0.071)),
    ]:
        frames = []
        for yaw in yaws:
            c = Cam(name + str(yaw), yaw, pitch, w, h, height, point)
            mask = ~np.isin(a.m.part, [2, 15, 19, 21, 24]) if name in ("head", "hair") else None
            if name == "skin":
                mask = a.m.front
            v = View(a.m, c, mask)
            bg = (82, 78, 104)
            pair = np.hstack([thumb(v.paint(tex, bg), w // 2) for tex in [a.m.tex, a.rgb]])
            write(OUT / "compare" / (c.name + ".png"), pair)
            if name in ("head", "face", "tips") and yaw in (0, 180):
                write(DEST / (c.name + ".png"), pair)
            frames.append(thumb(pair[:, w // 2 :], 448))
            sem = v.paint(a.sem, 0, cv.INTER_NEAREST)
            view = v.paint(a.owner, 0, cv.INTER_NEAREST)
            color = v.paint(a.rgb, bg).astype("i")
            hair = np.isin(sem, [HAIR, FRINGE])
            inside = cv.erode(hair.astype("uint8"), np.ones((5, 5), "uint8")) > 0
            risk = inside & ((color[:, :, 1] < 103) | (color[:, :, 0] > color[:, :, 2] + 6))
            eyes = (sem == EYES) | (sem == FACE_SKIN)
            face = eyes & (view != 1)
            write(OUT / "defects" / (c.name + ".png"), (risk | face).astype("uint8") * 255)
            if c.name == "tips180":
                v.export(OUT / "refs" / "tips180", sem)
            checks.append(
                dict(
                    camera=c.dump(),
                    visible=int(v.visible.sum()),
                    possibleHairLeaks=int(risk.sum()),
                    foreignFaceSource=int(face.sum()),
                    withoutView=int((v.visible & (view == 0)).sum()),
                )
            )
        if name in ("hair", "body"):
            n = len(yaws) // 2
            write(DEST / (name + ".png"), np.vstack([np.hstack(frames[:n]), np.hstack(frames[n:])]))
        if name == "head":
            write(DEST / "portrait.png", np.hstack(frames))
    report(OUT / "review.json", checks)
