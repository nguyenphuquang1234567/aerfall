"""Separate the geometric fringe to avoid baked ears and eye corners on the hair."""

import numpy as np
from princess import Model, Cam, View, OUT, clay, write, thumb, job_image, generate
from paint import STYLE

FRINGE = [
    1540,
    1378,
    1542,
    1802,
    1180,
    1708,
    1263,
    1090,
    169,
    290,
    1233,
    966,
    910,
    901,
    520,
    1757,
    254,
    1226,
    303,
    1132,
    936,
    680,
    464,
    484,
    613,
    1042,
    390,
    816,
    1196,
    1620,
    202,
    218,
    1503,
    1806,
    555,
    1016,
    98,
    77,
    679,
    1600,
    388,
    880,
    1557,
]
ANGLES = [
    Cam("fringe" + str(y), y, p, 1400, 1400, 0.309, (0, 0.742, 0.147))
    for y, p in [(0, 0), (0, 49), (61, 0), (-61, 0)]
]


def isolate(m):
    take = np.isin(m.chart, FRINGE)
    c = []
    for cam in ANGLES:
        v = View(m, cam, take)
        c.append(clay(v))
    return np.vstack([np.hstack(c[:2]), np.hstack(c[2:])])


if __name__ == "__main__":
    m = Model().parts()
    guide = isolate(m)
    write(OUT / "refs/locks.png", guide)
    write(OUT / "fringe.png", thumb(guide, 750))


def generate_locks():
    return generate(
        "locks",
        STYLE
        + """This is a special texture pass for the GOLDEN BANGS ONLY. Exact 2x2 grid on solid charcoal gray. Paint the four isolated pieces of sculpted golden bangs from different angles EXACTLY as positioned in the clay guide in Image 1. In image 2 you can see how the character's hair is finished in the complete picture. Copy the precise buttery pale golden base, honey-cream tips, elegant tapered golden cinnamon outlines following the mesh boundaries, soft delicate warm gradients, and one band of fine, pearly pale vanilla cel-anime sparkle highlights across the mid-upper strands. Keep clean, sparse, shiny and extremely precise like the reference. No dirt, no gray areas on hair, no extra stray strands. Paint the hair panel alone without face or eyebrows or eyes. The remaining canvas must be solid plain gray, including the negative spaces between and under strands. Preserve exact gaps, shapes and tips of the original hair. No bows, jewels, face, clips, tiara, jewelry or objects. Do not include anything other than the 4 patches of isolated fringe in image 1, same size, positions, no panel dividers.""",
        [OUT / "refs/locks.png", job_image("portrait")],
        "1:1",
        "4K",
    )
