"""Progressive guide sheets. Each sheet consumes the earlier textured surface."""

from paint import DESIGN, STYLE, study
from princess import SHEET, job_image, OUT, Cam, generate, verify_job, read, write
from project import prepare, restore
import cv2 as cv
import numpy as np

import sys

PROFILES = [
    Cam("p" + str(y), y, p, 1344, 1344, 0.50, (0, 0.736, 0.080))
    for y, p in [(74, 0), (-74, 0), (128, 22), (-128, 22)]
]
SIDES = [
    Cam("s" + str(y), y, p, 1176, 1568, 2.04, (0, 0, 0))
    for y, p in [(68, -3), (-68, -3), (117, 6), (-117, 6)]
]
THREEQ = [
    Cam("quarter" + str(y), y, p, 1392, 1392, 2.05, (0, 0, 0))
    for y, p in [(34, 0), (-34, 0), (146, -6), (-146, -6)]
]
HIGH = [
    Cam("above" + str(y), y, 42, 1456, 1456, 1.845, (0, -0.06, 0))
    for y in [35, -35, 147, -147]
]
LOW = [
    Cam("lift" + str(y), y, -27, 1456, 1456, 2.03, (0, 0, 0))
    for y in [30, -30, 146, -146]
]
SETS = {
    "quarters": (
        THREEQ,
        "1:1",
        "side",
        """Four full body T pose THREE QUARTER views slightly turned from the front across the top row and from behind on the bottom row. Resolve and continue the ornate white and gold lace and piping elegantly, matching the fabric tiers. The unfinished gray section between the short white front ruffles and her legs is the pleated satin lining of her ballgown, very pale cool strawberry milk pink. Inside the dress all lining is uninterrupted pinkish ivory pleated satin. Long beautiful flowing buttery blonde hair visible behind both arms. Ensure all the visible lower third of her hair is also blonde. Paint all the intricate details. Her stockings are a very pale blush. Do not leave any fragments of gray clay visible inside the character.""",
    ),
    "above": (
        HIGH,
        "1:1",
        "quarters",
        """Four HIGH ANGLE views exactly as seen on the template looking DOWN on the same character. Her arms stay outstretched and horizontal. Complete the upper surfaces of the hands, sleeves, top of the golden blonde hair, braid, back and skirt. Continue exact golden embroidery, white ruffles and edge accents. Preserve the unusual top view, clean flawless fine linework. Blend smoothly with the existing colors and motif placement of image 2.""",
    ),
    "lower": (
        LOW,
        "1:1",
        "quarters",
        """Four foreshortened camera views of a fully clothed doll with a long fluted gown, looking slightly upwards, in T pose. Maintain EXACT shapes in clay. Complete the blonde ringlets behind the arms, palms, fluted sleeve interiors, shoe soles, bottom of dress. Fill every gap in existing texture including all interior of the flared dress with opaque pale pink pleated satin lining, no extra gold or details there. She wears opaque ivory white tights with a single thin gold emblem band at the knee. Burgundy heels with dark aubergine soles. Match previous colors. No anatomy changes.""",
    ),
    "profiles": (
        PROFILES,
        "1:1",
        "base",
        """Four HEAD closeups, two on the top row (left and right profiles, looking slightly towards you) and two views from rear left and rear right slightly from above on the bottom row. Respect exact position, crop, profile, face and hair silhouette, including tiara. Finish the clean natural golden side locks, continuous crown braid swept back, star-like shine on glossy golden hair, symmetric ruby ribbon loops, earrings and collar, keep exposed skin perfectly clean and unshadowed. Connect the blond braid from front to back around the head passing just above the bows. Do not invent details on the nape. Keep the exact hair contours of the mesh and no additional strands or props.""",
    ),
    "sides": (
        SIDES,
        "3:4",
        "base",
        """Four FULL BODY views of the exact same character. Top left and right are foreshortened T poses from near profile, lower left and right are the views from slightly above, from behind. Preserve every limb, finger, shape of skirt, shoe, lock and tiara. Retain the exact foreshortening of the arms and pale hands. Ensure the white trim is continuous along the side seams. Both layers of the overskirt in back are burgundy with gold filigree and gold satin ribbon border. White ruffles along the sides. The whole lowest layer is pink-white. Stockings pure ivory, no patterns except the knee accent.""",
    ),
}


def progressive(name):
    cams, ratio, previous, details = SETS[name]
    dest = OUT / "refs" / name
    dest.mkdir(parents=True, exist_ok=True)
    if job_image(name).exists():
        verify_job(name)
        return
    a = restore(prepare(), previous)
    a.dilate()
    grays, partial = [], []
    for c in cams:
        v, d = study(a.m, c)
        g = read(d / "clay.png")
        color = v.paint(a.rgb)
        q = cv.remap(a.q, v.uv * 4096 - 0.5, None, cv.INTER_LINEAR)
        t = (np.clip((q - 0.06) * 2.0, 0, 1) * v.visible)[:, :, None]
        grays.append(g)
        partial.append(np.uint8(g + (color.astype("f") - g) * t))

    def sheet(path, items):
        write(
            path,
            np.vstack([np.hstack(items[i : i + 2]) for i in range(0, len(items), 2)]),
        )
        return path

    guide = sheet(dest / "geometry.png", grays)
    prev = sheet(dest / "previous.jpg", partial)
    prompt = (
        STYLE
        + """IMAGE 1 is a 2x2 grid of four exact clay views to colorize in place. IMAGE 2 shows the same four cameras with my partially painted color texture so far; use that as a guide to color continuity. Completely paint ALL missing gray parts, repair fragmented and stretched details from the partial bake, match the illustrated original. Keep all four panels in precisely the original geometry, register to IMAGE 1. IMAGE 3 shows finished front and back, IMAGE 4 is her face, IMAGE 5 is her original character design sheet. """
        + details
        + DESIGN
        + """ Return exactly one filled sheet of four matched views like Image 1, same margins, charcoal background. No outlines where there is no detail. Do not draw dividers."""
    )
    generate(
        name,
        prompt,
        [
            guide,
            prev,
            job_image("key").with_name("key-preview.png"),
            job_image("portrait").with_name("portrait-preview.png"),
            SHEET,
        ],
        ratio,
        "4K",
    )


if __name__ == "__main__":
    for n in sys.argv[1:]:
        progressive(n)
