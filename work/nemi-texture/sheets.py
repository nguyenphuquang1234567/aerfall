import numpy as np
from asset import OUT, ROOT, read, report, thumb, write
from generate import generate
from nemi import EYE, HAIR, HAT, ORNAMENT, SKIN, region
from raster import Cam, View


def pair(name, yaws, w, h, pitch=0, height=2.11, target=(0, 0.99, 0)):
    return [Cam(name + str(i), a, pitch, w, h, height, target) for i, a in enumerate(yaws)]


PRIMARY = pair("key", [0, 180], 1728, 2304)
SIDES = pair("side", [86, -86], 1152, 2304)
HAIR_CAMS = pair("locks", [0, 58, -58, 175], 1280, 1280, 0, 0.46, (0, 1.623, 0))


def sheet(atlas, name, cams, cols, allow=None):
    d = OUT / "sheets" / name
    d.mkdir(parents=True, exist_ok=True)
    parts = []
    for c in cams:
        v = View(atlas.m, c, allow)
        regionmap = getattr(atlas.m, "region", region)(v)
        sub = OUT / "refs" / c.name
        v.export(sub, regionmap)
        partial = v.paint(atlas.rgb)
        write(sub / "partial.png", partial)
        q = v.paint(atlas.q, 0)
        trimap = np.where(q >= 0.76, 230, np.where(q > 0.08, 120, 40)).astype("uint8")
        trimap[~v.visible] = 0
        write(sub / "confidence.png", trimap)
        parts.append([partial, read(sub / "clay.png"), np.repeat(trimap[:, :, None], 3, axis=2)])
        del v
    refs = []
    for i, label in enumerate(["layout", "clay", "locks"]):
        im = np.vstack(
            [np.hstack([x[i] for x in parts[j : j + cols]]) for j in range(0, len(parts), cols)]
        )
        f = d / (label + ".png")
        if i == 0:
            write(d / "preview.png", thumb(im, 1000))
            write(f, im)
        else:
            write(f, thumb(im, 1280))
        refs.append(f)
    report(d / "layout.json", {"columns": cols, "cameras": [c.dump() for c in cams]})
    return refs


STYLE = """Restoration pass on an existing 3D anime RPG character, Nemi the adult storybook witch. Treat image 1 as a LOCKED UV projection guide. Retouch it in place at exactly the original scale and camera, including the amount and color of blank gray background. Output a single matching borderless sheet. Every silhouette, seam, limb, fold, face, and accessory must register to the same pixel. No change to character proportions, T pose, cropping, or view angles, no text. High-end Japanese animation key art quality for unlit base color, elegant fine tapered line accents, clean resolved details with expressive deliberate shapes. Keep her exact palette and shapes. No environmental shading, directional shadows, cast shadows, highlights from a light source or edge rim. Preserve the painted color gradients and eye sparkle. Avoid generic 3D toy rendering, no fabric noise, no sketchy marks. Repair smears, broken outlines, duplicated symbols and paint bleed. Preserve midnight ink navy dress with its single fine continuous gold piping stripe just above hem, ivory scalloped collar and sleeves, orange vermilion bow, plain dark tights and chestnut ankle boots with ivory cuffs. Keep soft eggshell mint hair, the ONE existing four point golden hair star and the small ivory rabbit pin at their original locations. Wide indigo witch hat with apricot ribbon. No new symbols, buttons, buckles, frills, ornaments, layers, props or embroidery."""


def primary(a):
    refs = sheet(a, "key", PRIMARY, 2)
    return generate(
        "key",
        STYLE
        + """ Image 1 has two full figures side by side, front left and back right. These are two orthographic views of the same character. Repaint BOTH views consistently. Leave the face as supplied, it has its own material. Image 2 is a gray clay render for geometry only. The last image is the original illustration for design and quality only. Keep image 1 layout exactly, don't copy the pose or background from the illustration. Give the navy dress clean subtle indigo tailoring gradients, neatly inked existing folds and edge piping. Repair the back of the hat ribbon and the outfit. Preserve the tip of the hat and every fingertip and sole.""",
        refs[:2] + [ROOT / "work/art/nemi.png"],
        "3:2",
        "4K",
    )


def hair(a):
    m = a.m
    show = np.isin(m.tag, [HAIR, EYE, SKIN]) | (m.chart == 219)
    refs = sheet(a, "locks", HAIR_CAMS, 2, allow=show)
    return generate(
        "locks",
        """Restore only the pale mint bob HAIR MATERIAL of this locked 2x2 grid of 3D anime game character heads, all of the exact same adult character from different angles. Image 1 is the target sheet. Preserve exact four view camera angles, original arrangement, contour, placement and dimensions. Image 2 shows unpainted geometry and actual individual locks. Image 3 is the keep map: bright face pixels are FINISHED, do not change them. The witch's hat is hidden on purpose. Output a full square 2x2 sheet exactly as image 1, identical plain gray background. Do not invent hats, bodies, bangs, ears, strands or new items. Refine the straight wispy bangs, curled-in chin length tips and sculpted clumps of the bob with lovely fine tapered muted gray-green contour strokes following each lock of hair. Give the hair luxurious but restrained anime strand details, delicate cel value separation and subtle pearl-ivory to pale mint green gradients, like premium Japanese RPG production art. Clean sharp linework. Preserve the light eggshell mint color family, no blue or white hair. Absolutely no pink or skin colored patches on the hair. Remove any broken floating skin-colored or eyebrow lines from the hair itself. Preserve the existing single warm gold four-point star-shaped metal clip on her left side where visible, no new clips. Keep all facial landmarks, eyes, brows and smile unchanged. Unlit base colors, no cast shadows, no lighting direction, no hard speculars, no outlines on skin, no text, no borders, no shifting, no zooming.""",
        refs,
        "1:1",
        "4K",
    )


def supplement(a, name, cams, cols, ratio, size, detail, allow=None):
    refs = sheet(a, name, cams, cols, allow=allow)
    return generate(
        name,
        STYLE
        + """ This is a progressive material completion pass. Image 1 is the CURRENT projection from new cameras using already-painted surfaces and rough placeholder colors on the rest. Keep the exact layout of image 1. Image 2 is the geometry. Image 3 is the lock map, WHITE regions already approved, dark gray or medium gray object regions need repair, black is background. Never draw this mask. Image 4 is a reference for approved style and colors ONLY. Only complete unpainted or incomplete parts and resolve jagged color edges and projection seams. Never copy views from image 4. """
        + detail,
        refs + [OUT / "jobs/key-preview.png"],
        ratio,
        size,
    )


OBLIQUE = [
    Cam("angle" + str(i), az, p, 1792, 1792, 2.18, (0, 0.99, 0))
    for i, (az, p) in enumerate([(-43, 27), (137, 27), (45, -24), (-135, -24)])
]


def angles(a):
    return supplement(
        a,
        "angle",
        OBLIQUE,
        2,
        "1:1",
        "4K",
        "Four diagonal views in a locked two by two grid. Upper row looking down on the character and lower row looking up, each row has front three-quarter on the left, rear three-quarter on the right. Retain the exact foreshortening, tilt, perspective and direction of each cell. The silhouette of the wide brim, smooth solid navy blue hat underside and clean apricot ribbon should match. Correct breaks around arm cuffs, boots and sides of dress. Solid navy where the original has dark navy. No new motifs.",
    )


CROWN = [
    Cam("top", 0, 73, 1536, 1536, 0.85, (0, 1.75, 0)),
    Cam("under", 180, -60, 1536, 1536, 0.85, (0, 1.73, 0)),
    Cam("pin", 32, 19, 1536, 1536, 0.314, (0.08, 1.797, 0.063)),
    Cam("ribbon", -78, 22, 1536, 1536, 0.655, (0, 1.75, 0)),
]


def hat_mask(m):
    return (m.tag == HAT) | ((m.tag == ORNAMENT) & (m.chart != 219))


def hat(a):
    refs = sheet(a, "hat", CROWN, 2, allow=hat_mask(a.m))
    return generate(
        "hat",
        """Retouch this EXACT 2x2 material sheet. Input 1 four views of the SAME floppy midnight navy witch hat by itself. Keep these four different orientations, crops and silhouette geometry precisely, including the zoomed in small badge view in bottom left. 2 is exact gray geometry, 3 is the protection map (white stays, gray needs paint, black is background). Keep gray background in all panels, no frames or text. Upper left is above looking down on folded crown. Upper right is looking directly into the dark UNDERside of brim. Clean smooth deep indigo inside, no hair, no gold trim or orange streaks inside. Bottom left close-up, same framing of small ivory round rabbit pin with two ears, two dark small eyes and charming little smile, sculptural ivory rim and clean apricot ribbon. Bottom right side view. Repair all glitchy marks. Keep the single continuous bright apricot hatband around outside, crisp edges, even width, no breaks. No new ribbon tails. Premium contemporary Japanese anime game albedo sheet with fine decisive ink, elegant subtle gradient tones and soft cel accents emphasizing existing seams and folds in rich navy. No cast shadows, no environmental lighting or noise, no new patterns, no changes to original colors and design. Same composition and scale in each tile.""",
        refs,
        "1:1",
        "4K",
    )


def details_plan(a):
    # Prefer the view exposing the greatest area of unresolved, visible material.
    candidates = [
        [Cam("collar", yaw, 9, 1280, 1280, 0.408, (0, 1.362, 0.075)) for yaw in [0, 25, -25]],
        [Cam("cuff", yaw, 62, 1280, 1280, 0.46, (0.588, 1.4, 0)) for yaw in [0, 25, -25]],
        [Cam("sleeve", yaw, -66, 1280, 1280, 0.46, (-0.588, 1.4, 0)) for yaw in [0, 25, -25]],
        [Cam("boots", yaw, 5, 1280, 1280, 0.52, (0, 0.16, 0.045)) for yaw in [39, -39, 135, -135]],
    ]
    cams = []
    report_data = []
    for group in candidates:
        scores = []
        for c in group:
            preview = View(
                a.m,
                Cam(c.name, c.yaw, c.pitch, 320, 320, c.height, c.target),
                a.m.xyz[a.m.tri, 1].mean(1) < 1.49,
            )
            q = preview.paint(a.q, 0)
            n = preview.interpolate(a.m.n) @ c.axes()[2]
            score = np.sum((1 - q) * (q < 0.76) * np.maximum(n, 0) * preview.visible)
            scores.append(float(score))
        cams.append(group[int(np.argmax(scores))])
        report_data.append(
            {
                "name": cams[-1].name,
                "scores": scores,
                "yaws": [c.yaw for c in group],
                "selected": cams[-1].yaw,
            }
        )
    report(OUT / "defects.json", report_data)
    return cams


def details(a, cams, allow):
    refs = sheet(a, "details", cams, 2, allow=allow)
    return generate(
        "details",
        """Local texture retouch of 4 separate crops on ONE 2x2 sheet, same anime game costume. Image 1 is the exact target crop grid. Preserve orientation, pose, design and placement exactly in each crop. Image 2 is the matching geometry and image 3 is a lock map, white indicates finished material, gray needs repair. Keep the entire gray background, positions, framing, colors, absolutely no extra panels or text. Only restore the damaged seams, broken outlines, small color specks or missing details on the material. TOP LEFT close-up at the chest, the existing small single persimmon bow and two tails over an ivory scalloped collar on midnight navy dress. TOP RIGHT and BOTTOM LEFT are the original hand and ivory sleeve with navy cuff, looked at from above or below, no change in anatomy, retain the original shapes. BOTTOM RIGHT restore the boots, ankle high chestnut with ivory cuffs flat dark soles and navy tights. Premium clean anime game texture painting, thin deliberate contours and crisp cel accents. Original palette, no new decorations, no embroidery, no shadows cast by scene lighting, flat diffuse colors. Keep layout exactly as provided.""",
        refs,
        "1:1",
        "4K",
    )
