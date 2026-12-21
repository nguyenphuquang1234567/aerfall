"""Retexture another single-atlas GLB using a UV label map and a camera plan."""

import argparse
import json
import os
import re
from pathlib import Path

import cv2 as cv
import numpy as np
from asset import OUT, ROOT, SRC, Asset, digest, report, thumb, write
from atlas import Atlas
from consolidate import consolidate
from fuse import apply
from generate import generate, verify_job
from nemi import components
from raster import Cam, View
from sheets import sheet

GUIDANCE = """Retouch the exact borderless sheet in image 1 in place, preserving all silhouettes, views,
poses, colors, materials and design. Image 2 is corresponding unpainted shape. Image 3 indicates
where to improve existing color. Preserve white pixels, repair dark and medium grey,
ignore black background. Do not draw the mask. Return crisp premium cel anime base color.
No environment, light direction, cast shadow, text, new details or layout changes."""


def configure(m, a, config, labels):
    m.chart = components(m.uv, m.tri, np.ones(len(m.tri), bool))
    raw = cv.imread(str(labels), cv.IMREAD_UNCHANGED)
    if raw is None or raw.dtype != np.uint8 or raw.ndim != 2:
        raise ValueError("Expected 8-bit single-channel UV labels")
    sem = cv.resize(raw, (a.size, a.size), interpolation=cv.INTER_NEAREST)
    ids = {int(i) for i in np.unique(sem[a.used])}
    ranges = {int(k): np.array(v, np.int16) for k, v in config["rgbBounds"].items()}
    if 0 in ids or not ids.issubset(ranges):
        raise ValueError("Define all occupied regions and reserve 0 for background")
    a.sem = np.where(a.used, sem, 0).astype("uint8")
    m.palette = np.zeros((256, 3), np.uint8)
    limits = np.zeros((256, 2, 3), np.int16)
    for key, lohi in ranges.items():
        limits[key] = lohi
        m.palette[key] = lohi.mean(axis=0)

    def gate(s, rgb):
        return ((rgb >= limits[s, 0]) & (rgb <= limits[s, 1])).all(2)

    m.gate = gate
    # Propagate only into UV gutters so edge samples have the correct labels.
    a.dilate()
    dst, src = a.pad
    sem.flat[dst] = sem.flat[src]

    def region(v):
        return v.paint(sem, 0, cv.INTER_NEAREST)

    m.region = region
    center = m.uv[m.tri].mean(1)
    x, y = np.clip((center * a.size).astype(int), 0, a.size - 1).T
    m.tag = sem[y, x]
    write(OUT / "uv-labels.png", a.sem)


def run(profile, mode):
    if (
        not os.getenv("TEXTURE_SOURCE")
        or not os.getenv("TEXTURE_RUN")
        or OUT == (ROOT / "work/record/nemi/nb3").resolve()
    ):
        raise ValueError("Use TEXTURE_SOURCE and a separate TEXTURE_RUN")
    config = json.loads(profile.read_text())
    if mode == "generate" and (os.getenv("ALLOW_NB3") != "yes" or not os.getenv("GEMINI_API_KEY")):
        raise ValueError("Paid generation requires ALLOW_NB3=yes and GEMINI_API_KEY")
    m = Asset(SRC)
    labels = profile.parent / config["uvLabels"]
    identity = {
        "mesh": m.hash,
        "profile": digest(profile.read_bytes()),
        "labels": digest(labels.read_bytes()),
    }
    manifest = OUT / "profile.json"
    if manifest.exists() and json.loads(manifest.read_text()) != identity:
        raise ValueError("Input changed. Choose another run folder.")
    if manifest.exists() and (OUT / "jobs").exists() and mode != "replay":
        raise ValueError("Choose a fresh run folder to prepare or generate")
    if not manifest.exists() and (mode == "replay" or (OUT / "jobs").exists()):
        raise ValueError("Missing profile manifest")
    report(manifest, identity)
    m.xyz *= config.get("metersPerUnit", 1.0)
    m.tag = np.ones(len(m.tri), np.uint8)
    a = Atlas(m)
    configure(m, a, config, labels)
    source = 1
    seen = set()
    for stage in config["stages"]:
        name = stage["name"]
        if not re.fullmatch("[A-Za-z0-9_-]+", name) or name in seen:
            raise ValueError("Give each sheet a unique simple name")
        seen.add(name)
        cams = [Cam(name + str(i), **spec) for i, spec in enumerate(stage["cameras"])]
        cols = stage["columns"]
        if len(cams) % cols or not cams or source + len(cams) > 256:
            raise ValueError("Invalid grid or more than 255 views")
        if len({(c.w, c.h) for c in cams}) != 1:
            raise ValueError("Each tile must have the same dimensions")
        if stage.get("lock") and len(cams) != 1:
            raise ValueError("Use a single canonical view for a locked stage")
        allow = np.isin(m.tag, stage["show"]) if "show" in stage else np.ones(len(m.tri), bool)
        if mode != "replay":
            refs = sheet(a, name, cams, cols, allow=allow)
            if mode == "prepare":
                continue
            generate(
                name,
                GUIDANCE + " " + config.get("design", "") + " " + stage["prompt"],
                refs,
                stage["ratio"],
                stage.get("size", "4K"),
            )
        else:
            verify_job(name)
        apply(a, name, cams, cols, source, stage["paint"], allow)
        if stage.get("lock"):
            sel = a.owner == source
            if not np.any(sel):
                raise ValueError("No canonical samples passed the gates")
            a.protected[sel] = True
            a.q[sel] = 1.0
        source += len(cams)
    if mode == "prepare":
        return
    consolidate(a)
    m.save(a.rgb, OUT / "release" / SRC.name)
    for i, spec in enumerate(config.get("review", [])):
        v = View(m, Cam("view" + str(i), **spec))
        write(OUT / f"compare/view{i}.png", np.hstack([thumb(v.paint(t), 800) for t in (m.tex, a.rgb)]))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", type=Path)
    parser.add_argument("mode", choices=["prepare", "replay", "generate"])
    args = parser.parse_args()
    run(args.profile, args.mode)
