"""Use only Athy's isolated hair surfaces as structural controls for Nano Banana 3."""

import sys

import numpy as np
from export import load
from locks import FRINGE
from princess import (
    OUT,
    ROOT,
    Cam,
    View,
    clay,
    generate,
    job_image,
    thumb,
    verify_job,
    write,
)

BEFORE = OUT / "pre-hair"
BASE = "Athanasia-4K.glb"
GAME = ROOT / "public/assets/athanasia.glb"
BANGS = FRINGE + [522]


def model():
    m = load(BEFORE / BASE)
    # Both 4K GLBs still carry the original Meshy layout on channel 1.
    current = m.uv
    m.uv = m.attr(
        m.doc["meshes"][0]["primitives"][0]["attributes"]["TEXCOORD_1"]
    ).copy()
    m.parts()
    m.uv = current
    return m


def cams(name, n):
    if name == "silkFringe":
        return [
            Cam(str(y), y, p, n, n, 0.302, (0, 0.753, 0.151))
            for y, p in [(0, 0), (0, 50), (58, 0), (-58, 0)]
        ]
    if name == "silkCap":
        return [
            Cam(
                str(y),
                y,
                p,
                n,
                n,
                0.417,
                (0, 0.722, 0.037) if p < 35 else (0, 0.756, 0.037),
            )
            for y, p in [(180, 7), (0, 87), (85, 19), (-85, 19)]
        ]
    if name == "silkWaves":
        return [
            Cam(str(y), y, p, n, n, 0.916, (0, 0.449, -0.027))
            for y, p in [(180, 0), (0, 0), (116, 0), (-116, 0)]
        ]
    if name == "silkInside":
        return [
            Cam(str(y), y, p, n, n, 0.903, (0, 0.423, -0.045))
            for y, p in [(48, 0), (-48, 0), (151, -26), (-151, -26)]
        ]
    if name == "silkTemples":
        return [
            Cam("temple", side * angle, 7, n, n, 0.144, (side * 0.136, 0.785, 0.069))
            for side, angle in [(1, 66), (-1, 66), (1, 106), (-1, 106)]
        ]
    raise ValueError(name)


def region(m, name):
    if name == "silkFringe":
        return np.isin(m.chart, BANGS)
    if name == "silkTemples":
        x, y, z = m.xyz[m.tri].mean(1).T * 1000
        return (
            np.load(OUT / "temple.npy")
            & (y > 710)
            & (abs(x) > 70)
            & (z > 5)
            & (z < 151)
            & (abs(x) < 164)
        )
    return np.load(OUT / "genmask.npy")


def sheet(m, name, allowed, n=1536):
    views = [clay(View(m, cam, allowed)) for cam in cams(name, n)]
    return np.vstack([np.hstack(views[:2]), np.hstack(views[2:])])


PROMPT = """Repaint the exact GRAY sculpt in the first image in place, as a 4K cel-anime hair texture sheet for a Japanese fantasy RPG. All four orthographic panels show the SAME hair from different angles. Registration is crucial. Keep the exact 2x2 arrangement, camera angles, precise sculpt silhouettes, positions, scale and empty spaces of image one, pixel for pixel. Trace every existing shallow furrow faithfully and follow only the wide locks already modeled in gray from root to tip. Borders and cutouts must stay exactly in place. No added masses or displaced contours. Color every gray lock, including inner faces. Leave background #3a3a3a uniform. No lines dividing panels.
Luxurious luminous champagne blonde, very clean large graphic shapes, buttery gold #ffdfa2 smoothly turning into honey-apricot #efb976. Warm muted caramel only deep in valleys. Use a few very graceful tapered gleams in creamy vanilla along each curved ridge, subtle polished pearlescent sheen, clear cel value steps with softly graded interiors. Two or three graphic values per lock. Extremely smooth controlled curves, soft and luminous, confident high-end anime illustration. Sparse tone-on-tone flowing accents only. No dark outlines, black strokes, stray strands, fibrous strokes, tiny lines, static, texture grain, realistic hair, pure white patches, grey shadows, directional light, rim light, AO or hard cast shadows. NO ribbons, tiara, accessories, braids, ornaments, face or facial features, neck, scalp skin, eyes, eyebrows, text or logos. Only color in the sculpted surface. """
TASK = {
    "silkTemples": """The clay shows two tiny temple twists close-up, each seen from two angles. The only braid is the EXACT vertical three interlocked pairs of rounded lobes in the middle of each panel. Color just these six existing lobes like overlapping folded satin locks of hair with graceful honey-gold creases and a buttery vanilla taper on each crest. The wider smooth mass on each side sweeps inwards exactly as sculpted. Respect the scale, the side cutouts, framing and asymmetry of every patch. No other knots or details anywhere.""",
    "silkFringe": """These are isolated curved bangs. Follow each tip and its gap precisely. A single delicate interrupted band of stylized satin highlights sits across the upper third of the bangs, broken by each lobe. Keep all margins clean. Every element is hair only, floating on the flat dark gray field.""",
    "silkCap": """The top left is the smooth back of the head, the top right looks straight down on the parting, the lower two are the profiles. Hair sweeps away from the central part along the round skull. The hair cap finishes in a softly rolled smooth edge, simply following the clay ridge. No braid or band on it! Respect the crop where lengths continue off the edge.""",
    "silkWaves": """Long falling sheets, rear, inside and two side views. Respect every curl's exact shape. At the back the wide center folds go almost vertically from roots to tips, gently swelling at mid-length exactly as shown. Do not introduce S-curls where the model has straight strands. Keep a quiet unbraided crown and soft curved sheen at the broadest swell of the waves. The top right view is of the INSIDE of the locks with a satin honey gradient, no head inside.""",
    "silkInside": """Both inner surfaces of the long hair, then low rear 3/4 views showing underside of tips. Every face is hair. Paint the inner sides a warm soft honey. Keep the luminosity and shape continuity along the waves. Tips are curled and separated exactly as shown. Do not add any extra curls, parts or braids.""",
}


def guide(m, name, allow):
    f = OUT / "refs" / (name + ".png")
    plate = sheet(m, name, allow)
    write(f, plate)
    write(OUT / (name + "-guide.png"), thumb(plate, 920))
    return f


def request(name, f):
    if job_image(name).exists():
        return verify_job(name)
    text = PROMPT + TASK[name]
    if name == "silkTemples":
        text = text.replace("braids, ", "").replace("4K cel", "2K cel")
    refs = [f]
    if name != "silkFringe":
        text += " The second image is ONLY a color key for the champagne hair and cel painting style. Do not copy its shapes or layout. Output the four shapes of the first image only."
        refs.append(OUT / "jobs/silkFringe-preview.png")
    generate(name, text, refs, "1:1", "2K" if name == "silkTemples" else "4K")


if __name__ == "__main__":
    m = model()
    for name in sys.argv[2:]:
        if sys.argv[1] == "send" and job_image(name).exists():
            verify_job(name)
            continue
        mask = region(m, name)
        path = guide(m, name, mask)
        if sys.argv[1] == "send":
            request(name, path)
