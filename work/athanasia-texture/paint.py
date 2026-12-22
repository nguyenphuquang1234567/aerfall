"""Registered albedo plates for the supplied remesh."""

from princess import (
    Model,
    Cam,
    OUT,
    ART,
    SHEET,
    read,
    thumb,
    write,
    View,
    clay,
    generate,
    job_image,
    report,
)
import numpy as np
import cv2 as cv

HEAD = Cam("portrait", 0, 0, 2048, 2048, 0.467, (0, 0.746, 0.09))


def study(m, c):
    v = View(m, c)
    dest = OUT / "refs" / c.name
    dest.mkdir(parents=True, exist_ok=True)
    report(dest / "camera.json", c.dump())
    write(dest / "clay.png", clay(v))
    write(dest / "visible.png", v.visible.astype("uint8") * 255)
    write(
        dest / "normal.png",
        np.uint8(np.clip(v.interpolate(m.n @ c.axes().T) * 127.5 + 127.5, 0, 255)),
    )
    np.save(dest / "depth.npy", np.where(v.visible, v.depth, np.nan))
    return v, dest


def face(m):
    v, d = study(m, HEAD)
    # Register the facial landmarks of the supplied drawing to the blank cheeks.
    pix = np.arange(HEAD.w, dtype="f")
    x = (pix + 0.5 - HEAD.w / 2) * HEAD.height / HEAD.h
    y = 0.746 - x
    uv = np.empty((len(y), len(x), 2), "f")
    uv[:, :, 0] = 655.6 + x[None, :] * 627
    uv[:, :, 1] = np.interp(
        y,
        [0.5125, 0.598, 0.633, 0.666, 0.690, 0.739, 0.818, 0.877, 0.951, 0.98],
        [278, 224, 202, 183, 166, 134, 86, 56, 3, -15],
    )[:, None]
    target = cv.remap(
        read(ART),
        uv,
        None,
        cv.INTER_CUBIC,
        borderMode=cv.BORDER_CONSTANT,
        borderValue=(255, 255, 255),
    )
    target[~v.visible] = [70, 70, 70]
    write(d / "placement.png", target)
    write(d / "close.png", thumb(read(SHEET)[17:199, 1320:1527], 760))
    write(d / "eye.png", read(SHEET)[718:1001, 15:352])
    return generate(
        "portrait",
        """Produce one premium high resolution Japanese anime game character FACE diffuse color plate matching this EXACT crop. Image 1 is the actual gray clay portrait to paint. Image 2 is a rough resized alignment sketch for eye, eyebrow and smile placement. Images 3 and 4 are the original illustrations of the face and eye, study the iris and lashes closely. Render the SAME adult princess with the EXACT camera, scale, center, bangs shape, sculpted tiara, ear pendants, hair ribbons, chin, neck, bare shoulders and crop of image 1. Her tiny closed-mouth smile, very delicate light warm blush, small dot nose and calm sweet gaze are essential. Keep the exact facial landmarks of image 2. Both eyes large luminous clear sapphire-to-sky-blue crystal irises with dark blue upper facets, centered deep pupils, cyan petal pattern at the bottom, limbal ring and tiny pure white catchlights, clean white sclera, beautiful crisp dark chestnut upper lashes with two delicate pointed tips, fine eyelid creases and two subtle warm honey-brown eyebrows, like image 3. No extra eyelashes or facial markings. Keep eyes open and exactly opposite one another. Keep skin flat light warm porcelain. Inside the face avoid all hair shadows, no dark contour under chin or along jaw. Refine her buttery golden blonde bangs with pearly zigzag highlights and slender tapered golden contours, burgundy satin bows at sides, intricate antique gold filigree tiara and red ruby marquise gems with tiny blue stones, teardrop blue diamond earrings. Fine sharp elegant anime ink accents on the original sculpted details. True diffuse base colors with very soft artistic color gradients. Absolutely no 3D shading, external light, deep shadows, ambient occlusion, bloom or background effects. Use a perfectly solid charcoal gray background like image 1, same silhouette, original head location. No text, border or extra elements. Output one square matching image 1.""",
        [d / "clay.png", d / "placement.png", d / "close.png", d / "eye.png"],
        "1:1",
        "2K",
    )


if __name__ == "__main__":
    face(Model())

KEY = [
    Cam(name, y, 0, 1792, 2016, 1.993, (0, 0, 0))
    for name, y in [("front", 0), ("back", 180)]
]
STYLE = """Paint a precisely registered diffuse texture guide for a premium Japanese anime game. Image 1 defines the absolute locked geometry, camera, background, gaps, framing and position of every form. Retain every pixel location of that guide. Do not zoom, change position, add objects, change anatomy, or change the perspective. One borderless sheet, no writing, identical solid neutral charcoal gray background. Exquisite delicate tapered cel contours and subtle intentional graded local colors, clean linework, luxurious ornate yet legible details, feature film quality. NO environment lighting, no cast shadows, no film grain, blur or glow. Preserve the actual design, do not add jewelry or patterns. """
DESIGN = """Long buttery golden-blonde hair with glimmering honey waves and a slim crown braid behind. Paired deep ruby wine red hair bows, gold tiara with a large central red gem, tiny blue diamond earrings. Bare porcelain shoulders. Elaborate off-shoulder burgundy and ivory dress. High ivory lace collar, ruby brooch, single large burgundy satin chest bow. Narrow aubergine corset with gold piping and white lace-up center. Ruby jewels at both sides of the waist. Matching cherry wine upper sleeves giving way to very pale ivory blush fluted cuffs with gold vines. Bare hands. Rich dark burgundy satin overskirt with elegant bright gold embroidery and champagne ribbon hem. Ivory pink-white voluminous tiered frills and short center-front white ruffle skirt with delicate symmetrical gold scrollwork at the hem. White stockings with gold motifs on the knees, ruby ankle bows and ruby high heels with little gold framed blue gems. """


def key(m):
    plates = []
    for cam in KEY:
        v, d = study(m, cam)
        plates.append(read(d / "clay.png"))
    p = OUT / "refs/main.png"
    write(p, np.hstack(plates))
    return generate(
        "key",
        STYLE
        + """Image 1 is the clay sheet to colorize. Two full views of the same royal young woman in T-pose, front on the LEFT and directly behind on the RIGHT. Exact matching size, tips of crown and both shoes, and every finger visible. Paint both, keep their exact dimensions and layout. Image 2 is her original front illustration, follow the color blocking, detailing, and motifs very closely. Image 3 shows her design from the other angles. Image 4 is her approved portrait. """
        + DESIGN
        + """Back view: follow image 3 closely, her waist-length golden wavy hair covering her upper back, small painted satin bow at the lower back and the back panels burgundy with gilded filigree and matching trim, bottom-most ruffle ivory. Exactly match the three tiers sculpted in the clay, no additional folds sticking out or new silhouette. Keep both full images side by side on charcoal. No other items.""",
        [p, ART, SHEET, OUT / "jobs/portrait-preview.png"],
        "16:9",
        "4K",
    )


FACE_CHARTS = [59, 74, 1249, 353, 1714, 138, 705]


def complexion(m):
    v = View(m, HEAD, np.isin(m.chart, FACE_CHARTS))
    path = OUT / "refs/skin.png"
    img = read(job_image("portrait"))
    ref = img.copy()
    # Reveal occluded skin while keeping the painted landmarks perfectly stationary.
    view = View(m, HEAD)
    skin = np.isin(m.chart[view.ids], FACE_CHARTS) & view.visible
    margin = cv.distanceTransform(skin.astype("uint8"), cv.DIST_L2, 5)
    yy, xx = np.indices(skin.shape)
    allowed = (margin > 21) | ((yy > 1162) & (yy < 1370) & (margin > 1))
    ref[~allowed] = [255, 235, 226]
    ref[~v.visible] = 58
    write(path, ref)
    return generate(
        "skin",
        """Inpaint the missing parts of the painted porcelain face in IMAGE ONE as a production anime game DIFFUSE FACE TEXTURE LAYER, copying exact details and expression of IMAGE TWO. Keep exact positions, placement and size of image 1 on the square. Fill all gaps, remove ALL traces of golden hair, fringe and stray lines at sides and forehead. On the blank pale forehead draw ONLY two complete thin light honey-brown arched eyebrows positioned just as in the second image. Complete the beautiful delicate matching chestnut upper lashes with two fine tapered wing tips each and subtle eyelid crease above each eye. Perfect open eyes looking straight ahead, luminous sapphire irises exactly matching image 2, precise white catchlights, subtle rosy cheek blush, tiny nose and small gentle smile. Preserve all existing eye details. Make the flat soft peach porcelain skin smooth & seamless to the edges, no dark borders or contour on face or chin, no shadows. Outside of this face UV island keep exactly the solid charcoal gray background, do not add anything outside. No hair, head, tiara, ears, neck or clothing, no text. Output a single square the same as image one.""",
        [path, job_image("portrait")],
        "1:1",
        "2K",
    )
