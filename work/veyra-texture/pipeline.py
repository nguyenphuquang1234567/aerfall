"""Progressive character bake. No remote work without explicit flags."""

from veyra import (
    OUT,
    ART,
    HAIR,
    FRINGE,
    HAT,
    BOW,
    TRIM,
    BOOT,
    METAL,
    GEM,
    SKIN,
    CLOTH,
    TIGHTS,
    Cam,
    new_atlas,
    portrait,
    face_job,
    look,
)
import argparse
import numpy as np
from asset import write
from generate import generate, verify_job
from sheets import sheet
from fuse import apply

BODY = [HAT, BOW, TRIM, BOOT, METAL, GEM, SKIN, CLOTH, TIGHTS]
LOCKS = [HAIR, FRINGE]
STYLE = """Restore a locked albedo sheet of Veyra, an adult sorceress from a premium Japanese anime action RPG. Image 1 is the absolute layout. Trace all the existing silhouettes, keep all positions, poses, angles, proportions, sizes, crops, gaps and solid gray background EXACTLY as in image 1. Output one matching borderless sheet. Image 2 is calibrated gray clay geometry for registration ONLY. Image 3 is the confidence mask, WHITE is finished, keep it intact, gray on the model needs polish, black is background. Do not draw this mask. Only retouch image 1. Resolve blurry seams, smears and noise into fine, precise tapered linework, lavish but disciplined animated feature film cel details, clean and readable shapes. Keep local colors, intentional gradients and cel folds, no scene lighting, no cast shadows, bloom or rim light. No added symbols, no embroidery, no new ornaments, no costume changes. No text, frames or dividers. """
GARMENT = """Maintain the existing smoky deep aubergine charcoal outfit with violet lining and exact single soft antique champagne-gold piping on the hem, high collar, capelet and bell sleeves. Small gold crescent details on the skirt corners. Preserve the single faceted amethyst oval brooch, crossed belts and square buckles, stockings and ankle boots with their very fine laces. Keep the wide drooping witch hat with its plum band and bow, one gold star on the band and tiny hanging crescent. Fine fabric folds with subtle violet bounce color. Leave the face and pearl lilac hair alone. """
SILVER = """Retouch ONLY THE HAIR in these four precisely registered 2x2 views of the same sorceress. The hat and body are hidden on purpose. No clothing, accessories, new locks, ornaments or background elements. Leave her face, eyebrows, expression and eyes exactly as supplied. Retain the original luminous silver hair tinged with pale wisteria, pearly light and warm white highlights, cool soft lilac cel gradients within the overlapping strands. Elegant pointed sweeping arcs of silky color separation following the sculpted volumes, finer delicate intermittent strands flowing with the locks, intentional graded light shapes, little clusters of broken fine silvery highlights. Clear shapes at a distance and refined hand-drawn detail up close. No coarse lines, no dark or black contours, no smudging, no gray tips, no new shapes outside the original hair. Maintain the precise airy asymmetrical fringe, face-framing wisps and flowing long lengths. """


def grid(name, views, size, height, target):
    return [
        Cam(name + str(i), yaw, pitch, size, size, height, target)
        for i, (yaw, pitch) in enumerate(views)
    ]


def plans(m):
    bare = m.front | np.isin(m.tag, LOCKS)
    hat = np.isin(m.part, [2, 15, 19, 21, 24])
    crown = [
        Cam("crown" + str(i), yaw, pitch, 1408, 1408, height, center)
        for i, (yaw, pitch, height, center) in enumerate(
            [
                (9, 68, 0.823, (0, 1.754, 0)),
                (169, -63, 0.83, (0, 1.745, 0)),
                (29, 12, 0.43, (0.09, 1.715, 0.146)),
                (-49, 16, 0.773, (0, 1.75, 0)),
            ]
        )
    ]
    details = [
        Cam("details" + str(i), yaw, pitch, 1280, 1280, height, center)
        for i, (yaw, pitch, height, center) in enumerate(
            [
                (0, 1, 0.425, (0, 1.36, 0.09)),
                (-11, 5, 0.442, (0, 1.205, 0.086)),
                (0, 64, 0.5, (-0.598, 1.387, 0.022)),
                (28, 12, 0.477, (0, 0.204, 0.036)),
            ]
        )
    ]
    return [
        (
            "key",
            [
                Cam("key" + str(i), yaw, 0, 1728, 2304, 2.09, (0, 0.98, 0))
                for i, yaw in enumerate([0, 180])
            ],
            BODY,
            None,
            "3:2",
            GARMENT
            + "Image 1 has two matching T-poses, front left and rear right. Repaint BOTH. Image 4 is the original character illustration for color, design and artistic quality only. Retain all of image 1 including fingertips and soles.",
            ART,
        ),
        (
            "fringe",
            grid("fringe", [(0, 0), (-51, 3), (51, -6), (174, 17)], 1536, 0.443, (0, 1.618, 0.04)),
            LOCKS,
            bare,
            "1:1",
            SILVER
            + "Close portraits cropped at the shoulders. Prioritize gorgeous detailed fine fringe, soft lilac at the roots, luminous streaks of pearl, outer wisps, tapered curved side locks. Upper left front view, upper right and lower left angled portraits and lower right rear. Match the original design.",
            None,
        ),
        (
            "lengths",
            grid("lengths", [(180, 0), (-84, 4), (84, 4), (0, -7)], 1536, 0.915, (0, 1.405, -0.077)),
            LOCKS,
            bare,
            "1:1",
            SILVER
            + "Top left shows the long hair from the BACK, top right and lower left the sides, bottom right is front. Prioritize the flowing hair below chin level. Carry the richness of the approved crown and bangs in image 4 through the natural waves and tapering curls, with subtle luminous pale lavender ribbons of reflected color running gracefully down each sculpted lock from root to tip. No abrupt color changes across lengths. Respect the existing negative spaces and precise ends of each curl, bright even at their tips, subtle lavender underside, never black. Do not simply copy the flat blurry placeholder strokes on the lower back.",
            OUT / "jobs/fringe-preview.png",
        ),
        (
            "curls",
            grid(
                "curls", [(-136, -24), (136, -26), (-36, 18), (36, 18)], 1408, 0.775, (0, 1.316, -0.162)
            ),
            LOCKS,
            bare,
            "1:1",
            SILVER
            + "This sheet has four angled close-ups of the LOWER hair ends, looking up at the back then down at the front. The crown or face may be cropped out, keep those crops precisely. Only clean defects and fill incomplete regions on the long hair. Image 4 shows finished colors at other angles. Complete the underside of the sculpted strands in pale muted lilac, trace out each delicate lock and restore the soft pearl ends of the curls. No sharp black, dark gray or harsh contour marks.",
            OUT / "jobs/lengths-preview.png",
        ),
        (
            "quarters",
            grid("quarters", [(-44, 21), (137, 22), (44, -23), (-137, -22)], 1472, 2.16, (0, 0.98, 0)),
            BODY,
            None,
            "1:1",
            GARMENT
            + "Four tilted orthographic full-body views on the same two by two grid. Upper row from above, lower row from below. Image 4 is a color reference only. Keep the exact strong foreshortening and positions. Restore missing parts of the garment, boots and the edges of the sleeves. Maintain all other details.",
            OUT / "jobs/key-preview.png",
        ),
        (
            "sides",
            [
                Cam("sides" + str(i), yaw, 0, 1152, 2304, 2.064, (0, 0.98, 0))
                for i, yaw in enumerate([90, -90])
            ],
            BODY,
            None,
            "1:1",
            GARMENT
            + "Two full-body strict side views, nose to the sides. Arms appear end-on from fingertips, the sleeves are open bells. Refine the remaining incomplete areas on the side seams, skirt folds and boots. Image 4 shows the approved front and back colors only. Deliver the exact two original profiles in the original layout.",
            OUT / "jobs/key-preview.png",
        ),
        (
            "crown",
            crown,
            [HAT, BOW, TRIM, METAL],
            hat,
            "1:1",
            "Four locked views of the same isolated hat. Top left from high above, top right seen from underneath. Lower left CLOSE-UP at the plum bow and champagne metal star ornament, lower right side. Preserve precise crops. Restore the velvety charcoal-purple witch hat, delicate warm gold edge piping, smooth violet underside, violet satin ribbon and existing single bow. Resolve its folded loops and loose tails. A small gold star ornament on the band and one delicate gold crescent at the hanging tip. Lift shadows cast by the ribbon off the brim, clean blended purple color gradient on bottom. Preserve sharp tapered painted folds. No head, face or hair.",
            None,
        ),
        (
            "details",
            details,
            [CLOTH, TRIM, GEM, METAL, SKIN, TIGHTS, BOOT],
            ~(bare | hat),
            "1:1",
            GARMENT
            + "Four separate cropped closeups, with head and hair hidden. Keep exactly the four original crops, blank gray areas and precise angles. Upper left is capelet and faceted violet brooch, upper right belts and waist, lower left top of a sleeve, cuff and hand, lower right ankle boots. Restore small broken details and improve edges, particularly crossed leather straps and laces. Image 4 shows color and design only.",
            OUT / "jobs/key-preview.png",
        ),
    ]


def run(stop=None, online=False, resume=None):
    a = new_atlas()
    stages = plans(a.m)
    names = ["portrait"] + [s[0] for s in stages]
    if stop and stop not in names:
        raise ValueError(stop)
    if resume and (not stop or resume == "portrait" or names.index(resume) >= names.index(stop)):
        raise ValueError("Choose an earlier checkpoint")

    def cached(name):
        if online and not (OUT / "jobs" / (name + ".receipt.json")).exists():
            return False
        verify_job(name)
        return True

    if not cached("portrait"):
        face_job(a.m)
    portrait(a)
    if stop == "portrait":
        return a
    for i, (name, cams, allowed, show, ratio, detail, extra) in enumerate(stages):
        ready = cached(name)
        if resume:
            if not ready:
                raise ValueError("Missing intermediate job " + name)
            if name == resume:
                with np.load(OUT / (resume + ".npz")) as rec:
                    for k in ["rgb", "q", "owner"]:
                        setattr(a, k, rec[k])
                resume = None
            continue
        if not ready:
            refs = sheet(a, name, cams, 2, allow=show)
            if extra:
                refs.append(extra)
            generate(name, STYLE + detail, refs, ratio, "4K")
        if name == "fringe":
            a.protected |= (a.xyz[:, :, 1] < 1.485) & (a.tag == HAIR)
        a.m.allow_identity = name in ("sides", "crown", "details")
        apply(a, name, cams, 2, 2 + 4 * i, allowed, allow=show)
        if name == "fringe":
            a.protected &= a.owner == 1
        if name == stop:
            np.savez(OUT / (name + ".npz"), rgb=a.rgb, owner=a.owner, q=a.q)
            look(a, name)
            break
    return a


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--generate", action="store_true")
    ap.add_argument("--stop")
    ap.add_argument("--resume")
    opts = ap.parse_args()
    atlas = run(opts.stop, opts.generate, opts.resume)
    if not opts.stop:
        from finish import finish
        from release import export, inspect

        finish(atlas)
        from retouch import refine

        refine(atlas, opts.generate)
        write(OUT / "views.png", atlas.owner)
        write(OUT / "quality.png", np.uint8(np.round(atlas.q * 255)))
        export(atlas)
        inspect(atlas)
