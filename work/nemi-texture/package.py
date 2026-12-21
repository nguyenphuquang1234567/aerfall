"""Create a portable result folder and an offline replay bundle. No API access."""

import json
import shutil
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from asset import OUT, ROOT, SRC, digest
from run import JOBS, verify

FILES = (
    "Nemi.glb",
    "Nemi.png",
    "Nemi.json",
    "T-pose.png",
    "Face.png",
    "Face-angles.png",
    "Turnaround.png",
    "game-front.png",
    "game-portrait.png",
    "game-angled.png",
    "game-closed.png",
    "game-casting.png",
    "game-hat.png",
    "gameplay.png",
    "Nemi-motion.mp4",
)


def pack():
    if OUT != ROOT / "work/record/nemi/nb3" or SRC != ROOT / "public/assets/nemi.glb":
        raise ValueError("Use the verified Nemi default run for the release bundle.")
    verify()
    folder = Path(__file__).resolve().parent
    dest = folder / "result"
    dest.mkdir(exist_ok=True)
    proof = json.loads((OUT / "release/Nemi.json").read_text())
    if proof["sourceSHA256"] != digest(SRC.read_bytes()):
        raise ValueError("Source changed")
    if proof["outputSHA256"] != digest((OUT / "release/Nemi.glb").read_bytes()):
        raise ValueError("Output changed")
    for name in FILES:
        shutil.copy2(OUT / "release" / name, dest / name)
    bundle = OUT / "Nemi-NB3.zip"
    inputs = [
        SRC,
        ROOT / "work/art/nemi.png",
        *folder.glob("*.py"),
        *folder.glob("*.mjs"),
        folder / "inspect.js",
        folder / "example.json",
        folder / "requirements.txt",
        folder / "review.html",
        folder / "README.md",
        *[dest / name for name in FILES],
    ]
    for name in JOBS:
        inputs.extend((OUT / "jobs").glob(name + ".*"))
        inputs.append(OUT / "jobs" / (name + "-preview.png"))
    for path in sorted((OUT / "sheets").glob("*/*")):
        if path.is_file():
            inputs.append(path)
    for name in ["guide.png", "clay.png", "camera.json", "final-plate.png"]:
        inputs.append(OUT / "refs/canonical" / name)
    for name in [
        "game/validation.json",
        "coverage.json",
        "landmarks.json",
        "generation.json",
        "defects.json",
        "uv-labels.png",
        "compare/inspection.json",
    ]:
        inputs.append(OUT / name)
    with ZipFile(bundle, "w", ZIP_DEFLATED, compresslevel=3) as z:
        for p in sorted(set(inputs)):
            z.write(p, "Nemi-NB3/" + str(p.relative_to(ROOT)))
    with ZipFile(bundle) as z:
        if z.testzip() is not None:
            raise ValueError("Archive verification failed")
        print(bundle, len(z.infolist()), bundle.stat().st_size)


if __name__ == "__main__":
    pack()
