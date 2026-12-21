"""Create a portable offline archive. Include only the signed-off inputs and outputs."""

from veyra import HERE, ROOT, ART, SOURCE, OUT
from asset import SRC, digest
from release import ANIMATED, DEST
from generate import verify_job
from zipfile import ZipFile, ZIP_DEFLATED
import json


def bundle():
    if OUT != ROOT / "work/record/veyra/nb3":
        raise ValueError("Set the default run for portable relative references")
    assert digest(SRC.read_bytes()) == SOURCE
    proof = json.loads((DEST / "verification.json").read_text())
    shared = HERE.parent / "nemi-texture"
    paths = [
        SRC,
        ANIMATED,
        ART,
        shared / "gemini.mjs",
        shared / "requirements.txt",
        HERE / "README.md",
    ]
    paths.extend(
        shared / (part + ".py")
        for part in [
            "asset",
            "atlas",
            "nemi",
            "raster",
            "consolidate",
            "generate",
            "fuse",
            "portrait",
            "sheets",
            "hair",
        ]
    )
    for pattern in [
        "*.mjs",
        "*.py",
        "*.html",
        "result/*.png",
        "result/*.glb",
        "result/*.json",
        "result/*.mp4",
    ]:
        paths.extend(HERE.glob(pattern))
    for name, expected in proof["jobs"].items():
        assert verify_job(name)["sha256"] == expected
        paths.extend((OUT / "jobs").glob(name + ".*"))
        paths.append(OUT / "jobs" / (name + "-preview.png"))
    paths.extend((OUT / "sheets").glob("*/*"))
    paths.extend((OUT / "refs/canonical").glob("*"))
    paths.extend((OUT / "compare").glob("*.png"))
    paths.extend(
        [
            OUT / s
            for s in [
                "review.json",
                "groups.bin",
                "game/validation.json",
                "landmarks.json",
                "uv-labels.png",
                "uv-regions.png",
                "views.png",
                "quality.png",
                "seams.json",
                "side-repair.json",
                "reverse.json",
                "refs/tips180/clay.png",
            ]
        ]
    )
    # Keep the cached sheet inputs and generate intermediate depth buffers on replay.
    target = OUT / "Veyra-NB3.zip"
    with ZipFile(target, "w", ZIP_DEFLATED, compresslevel=2) as z:
        for p in sorted(set(paths)):
            z.write(p, "Veyra-NB3/" + str(p.relative_to(ROOT)))
    with ZipFile(target) as z:
        if z.testzip() is not None:
            raise ValueError("Archive verification failed")
        print(target, len(z.infolist()), target.stat().st_size)


if __name__ == "__main__":
    bundle()
