"""Nemi T3. Offline verified replay by default. Run from the project root."""

import argparse
import json
import os

import numpy as np
from asset import OUT, Asset, read, report, write
from atlas import Atlas
from consolidate import consolidate
from fuse import BODY, apply, masks
from generate import eyes, face, job_image, verify_job
from hair import clean_hair
from nemi import BAND, EYE, HAIR, HAT, ORNAMENT, SKIN, charts, face_ref, profile
from portrait import canonical, diagnostics
from raster import Cam
from repair import badge_and_collar, finish, hat_prior, islands
from sheets import (
    CROWN,
    HAIR_CAMS,
    OBLIQUE,
    PRIMARY,
    SIDES,
    angles,
    details,
    details_plan,
    hair,
    hat,
    hat_mask,
    primary,
    supplement,
)

JOBS = ("face", "iris", "key", "locks", "side", "angle", "hat", "details")
SIDE_PROMPT = "Two opposite strict SIDE VIEWS next to each other. Both hands point directly at camera (foreshortened). Do not turn the characters. Keep the nose/chin silhouette, sleeve and hand location and orientation, soles, apricot band width, hat tilt, and original simplicity of the boots."


def verify():
    info = {}
    for name in JOBS:
        receipt = verify_job(name)
        image = read(job_image(name))
        if max(image.shape[:2]) < (1900 if name in ["face", "iris"] else 3700):
            raise ValueError("Low resolution response " + name)
        info[name] = {
            "resolution": list(image.shape[1::-1]),
            "model": receipt["modelVersion"],
            "sha256": receipt["sha256"],
            "usage": receipt["usage"],
        }
    report(OUT / "generation.json", info)


def frozen_cameras(name):
    table = json.loads((OUT / "sheets" / name / "layout.json").read_text())
    return [
        Cam(**{k: v for k, v in row.items() if k in Cam.__dataclass_fields__})
        for row in table["cameras"]
    ]


def build(fresh=False):
    mesh = charts(profile(Asset()))
    if fresh:
        if (
            not os.environ.get("TEXTURE_RUN")
            or os.getenv("ALLOW_NB3") != "yes"
            or not os.getenv("GEMINI_API_KEY")
        ):
            raise ValueError(
                "Set a separate TEXTURE_RUN, ALLOW_NB3=yes and GEMINI_API_KEY for a new paid run."
            )
        if (OUT / "jobs").exists() or (OUT / "release").exists():
            raise ValueError(
                "Choose a new TEXTURE_RUN. Existing responses must remain paired with their inputs."
            )
        face_ref(profile(Asset()))
        face()
        eyes()
    else:
        verify()
        if not (OUT / "refs/canonical/depth.npy").exists():
            from nemi import FACE, region
            from raster import View

            original = profile(Asset())
            v = View(original, FACE, original.front)
            v.export(OUT / "refs/canonical", region(v))
            del v
    a = Atlas(mesh)
    canonical(a, read(job_image("iris")))
    a.dilate()
    masks(a)
    # A landed facial plate is immutable through every later view.
    protected = a.protected.copy()
    anchor = a.rgb[protected].copy()
    if fresh:
        primary(a)
    apply(a, "key", PRIMARY, 2, 2, BODY)
    if fresh:
        hair(a)
    show = np.isin(mesh.tag, [HAIR, EYE, SKIN]) | (mesh.chart == 219)
    apply(a, "locks", HAIR_CAMS, 2, 4, [HAIR, ORNAMENT], show, 1.08)
    if fresh:
        supplement(a, "side", SIDES, 2, "1:1", "4K", SIDE_PROMPT)
    apply(a, "side", SIDES, 2, 8, BODY)
    if fresh:
        angles(a)
    apply(a, "angle", OBLIQUE, 2, 10, BODY)
    hat_prior(a)
    if fresh:
        hat(a)
    apply(a, "hat", CROWN, 2, 14, [BAND, HAT, ORNAMENT], hat_mask(mesh), 1.04)
    allow = mesh.xyz[mesh.tri, 1].mean(1) < 1.49
    if fresh:
        cams = details_plan(a)
        details(a, cams, allow)
        verify()
    else:
        # Replay must follow the actual input sheet, even if the scoring changes.
        cams = frozen_cameras("details")
    apply(a, "details", cams, 2, 18, BODY, allow, 1.10)
    if not np.array_equal(anchor, a.rgb[protected]):
        raise AssertionError("Protected face changed")
    badge_and_collar(a)
    islands(a)
    coverage = consolidate(a)
    finish(a)
    clean_hair(a)
    # Exclude only the small neck transition below the face.
    write(OUT / "uv-labels.png", a.sem)
    face_core = protected & (a.xyz[:, :, 1] > 1.505)
    if not np.array_equal(a.rgb[face_core], anchor[face_core[protected]]):
        raise AssertionError("Canonical face was overwritten by a local repair")
    assert coverage["covered"] == sum(
        coverage[k] for k in ("projectionAndRegionSeeds", "edgeFill", "materialFill")
    )
    dest = OUT / "release"
    mesh.save(a.rgb, dest / "Nemi.glb")
    diagnostics(a, OUT / "compare")
    write(OUT / "refs/canonical/final-plate.png", read(job_image("iris")))
    from qa import review

    review(a)
    return dest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--generate",
        action="store_true",
        help="Submit 8 metered calls to Google using a new TEXTURE_RUN",
    )
    mode.add_argument(
        "--verify", action="store_true", help="Verify cached prompts, images and inputs offline"
    )
    mode.add_argument(
        "--replay", action="store_true", help="Rebuild from the verified stored responses (default)"
    )
    opt = parser.parse_args()
    if opt.verify:
        verify()
    else:
        print(build(opt.generate))


if __name__ == "__main__":
    main()
