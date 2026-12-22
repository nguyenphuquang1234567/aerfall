"""Rebuild from the saved, verified Nano Banana jobs. No generation calls."""

import argparse
from princess import verify_job
from project import prepare, restore, initial
from fill import side, complete
from retouch import detail, brows
from polish import render, ramp
from tresses import restore_gold
from export import package
import cv2 as cv
import numpy as np


def sapphire(a):
    # Relative to the neutral front view in the design sheet, violet midtones
    # in the first GLB were approximately 6 degrees warmer in HSV.
    pick = (a.owner == 3) & (a.xyz[:, :, 1] > 0.668) & (a.xyz[:, :, 1] < 0.715)
    rgb = a.rgb[pick].reshape(-1, 1, 3)
    c = cv.cvtColor(rgb.astype("f") / 255, cv.COLOR_RGB2HSV)
    h, s, v = cv.split(c)
    w = ramp((h - 181) / 25) * ramp((292 - h) / 24) * ramp((s - 0.075) / 0.24)
    c[:, :, 0] = h - 6 * w
    c[:, :, 1] = np.minimum(1, s * (1 + 0.054 * w))
    a.rgb[pick] = np.rint(cv.cvtColor(c, cv.COLOR_HSV2RGB)[:, 0] * 255).astype("uint8")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument(
        "--resume",
        action="store_true",
        help="reuse the previous mesh fill and local edits",
    )
    args = cli.parse_args()
    for name in (
        "portrait",
        "skin",
        "key",
        "profiles",
        "sides",
        "quarters",
        "above",
        "lower",
        "locks",
    ):
        verify_job(name)
    a = prepare()
    if args.resume:
        restore(a, "adjusted")
    else:
        initial(a)
        side(a)
        complete(a)
        sel = detail(a)
        brows(a, sel)
        render(a)
    restore_gold(a)
    sapphire(a)
    package(a)
