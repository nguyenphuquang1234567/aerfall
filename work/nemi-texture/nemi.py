"""T3 Nemi landmark profile. Coordinates are immutable bind-space metres."""

import numpy as np
from asset import OUT, thumb, write
from raster import Cam, View
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

BACKGROUND, SKIN, EYE, HAIR, HAT, BAND, ORNAMENT, DRESS, LINEN, BOW, TIGHTS, SHOE, TRIM = range(13)
PALETTE = np.uint8(
    [
        [0, 0, 0],
        [246, 170, 151],
        [32, 199, 211],
        [155, 242, 179],
        [62, 100, 210],
        [255, 123, 43],
        [255, 225, 70],
        [116, 85, 196],
        [250, 245, 231],
        [216, 53, 63],
        [172, 129, 173],
        [146, 84, 59],
        [225, 169, 67],
    ]
)


def components(v, tri, eligible):
    # Weld position duplicates only in the segmentation graph, never in the mesh.
    _, index = np.unique(np.rint(v * 1e5).astype("i"), axis=0, return_inverse=True)
    corners = index[tri[eligible]]
    a = corners.ravel()
    b = corners[:, [1, 2, 0]].ravel()
    graph = coo_matrix((np.ones(len(a), np.uint8), (a, b)), shape=(index.max() + 1,) * 2)
    labels = connected_components(graph, directed=False)[1]
    return np.where(eligible, labels[index[tri[:, 0]]], -1)


def profile(m):
    m.palette = PALETTE
    p = m.xyz[m.tri].mean(1) * 1000
    x, y, z = p.T
    ax = abs(x)
    g = components(m.xyz, m.tri, np.ones(len(p), bool))

    def label(v):
        return g[np.linalg.norm(p - np.array(v), axis=1).argmin()]

    hat = g == label([0, 1960, 0])
    body = g == label([0, 1578, 134])
    potential = body & (ax < 123) & (y > 1500) & (y < 1770) & (z > 18)
    forehead = 120 - 0.005 * ax**2
    potential &= z < forehead + np.clip((1644 - y) * 0.48, 0, 32)
    potential &= ~((ax > 72) & (y < 1610) & (z > 130 - 0.0074 * ax**2))
    groups = components(m.xyz, m.tri, potential)
    front = groups == groups[np.linalg.norm(p - [0, 1578, 134], axis=1).argmin()]
    eye = (~body) & (~hat) & (ax < 86) & (y > 1590) & (y < 1650) & (z > 40)
    brow = (~body) & (~hat) & (ax < 61) & (y > 1650) & (y < 1680) & (z > 90) & (z < forehead + 1)
    front |= eye | brow
    tag = np.full(len(p), DRESS, np.uint8)
    tag[y < 880] = TIGHTS
    tag[y < 237] = SHOE
    tag[(y > 1300) & (ax > 130)] = LINEN
    tag[(y > 1300) & (ax > 600)] = SKIN
    tag[(y > 1415) & (ax < 68)] = SKIN
    tag[(y > 1480) & ((ax > 48) | (y > 1540) | (z < -48))] = HAIR
    tag[front] = SKIN
    tag[eye] = EYE
    tag[hat] = HAT
    tag[~body & ~hat & ~eye & ~brow & (y > 1640)] = ORNAMENT
    m.front = front
    m.tag = tag
    m.groups = g
    return m


def semantics(tag, xyz, rgb):
    """Finer markings are determined in the original design, never by a generated color alone."""
    x, y, _z = np.moveaxis(xyz * 1000, -1, 0)
    r, g, b = np.moveaxis(rgb, -1, 0)
    ax = np.abs(x)
    s = tag.copy()
    s[(tag == HAT) & (r > 140) & (g > 65) & (b < 180)] = BAND
    s[(tag == HAT) & (r > 186) & (b > 170)] = ORNAMENT
    s[(tag == SKIN) & (ax > 12) & (ax < 108) & (y > 1590) & (y < 1650)] = EYE
    cloth = np.isin(tag, [DRESS, LINEN, TIGHTS, SHOE])
    s[cloth & (r > 145) & (g > 140) & (b > 126)] = LINEN
    s[cloth & (y > 1100) & (r > 118) & (g < 155) & (b < 105)] = BOW
    s[cloth & (y < 1100) & (y > 800) & (r > 136) & (g > 95) & (b < 155)] = TRIM
    s[cloth & (y > 1300) & (r < 95)] = DRESS
    s[cloth & (y > 1445) & (ax < 52) & (r > 230) & (g < 235) & (b > 165)] = SKIN
    return s


def region(v):
    out = semantics(v.mesh.tag[v.ids], v.interpolate(v.mesh.xyz), v.paint(v.mesh.tex))
    out[~v.visible] = 0
    return out


FACE = Cam("canonical", w=2048, h=2048, height=0.291, target=(0, 1.631, 0.09))


def face_ref(m):
    out = OUT / "refs/canonical"
    v = View(m, FACE, m.front)
    v.export(out, region(v))
    im = v.paint(m.tex)
    x, y, _z = np.moveaxis(v.interpolate(m.xyz) * 1000, -1, 0)
    # Neutral skin only over projected hair. Keep the original eye shapes and smile.
    fade = np.clip((y - 1648) / 4, 0, 1)
    fade = np.maximum(fade, np.clip((abs(x) - 84) / 16, 0, 1) * (im[:, :, 0] > 114))
    im = np.where(
        v.visible[:, :, None],
        im * (1 - fade[:, :, None]) + np.array([255, 235, 225]) * fade[:, :, None],
        im,
    ).astype("uint8")
    write(out / "guide.png", im)
    write(OUT / "guide-small.png", thumb(im))


def charts(m):
    # Character-specific UV islands, checked against the shipped T3 asset.
    # The fringe shares vertices with the forehead but has separate UV charts.
    if m.hash != "7f3e7815bb0494508186e133a155794b626c7b9d15817e0d006ccbbc9fba7549":
        raise ValueError("Use the matching profile for this mesh. UV landmarks are asset-specific.")
    m.chart = components(m.uv, m.tri, np.ones(len(m.tri), bool))
    p = m.xyz[m.tri].mean(1) * 1000
    _x, y, z = p.T
    hair = np.isin(
        m.chart,
        [
            5,
            10,
            13,
            14,
            22,
            24,
            28,
            36,
            42,
            46,
            51,
            58,
            86,
            103,
            111,
            113,
            122,
            135,
            162,
            166,
            169,
            170,
            176,
            181,
            196,
            200,
            206,
            207,
            212,
            214,
            222,
            224,
            229,
            235,
            253,
            268,
            270,
            273,
            279,
            282,
            286,
            288,
        ],
    )
    m.tag[hair] = HAIR
    skin = np.isin(m.chart, [56, 168, 241, 264])
    m.tag[skin] = SKIN
    m.tag[np.isin(m.chart, [2, 9, 75, 133, 261])] = DRESS
    m.tag[np.isin(m.chart, [27, 80, 85, 192])] = TIGHTS
    m.tag[(m.tag == TIGHTS) & (y > 760) & ~np.isin(m.chart, [27, 80, 85, 192])] = DRESS
    m.iris = np.isin(m.chart, [72, 259])
    m.lash = np.isin(m.chart, [74, 118])
    m.front = ((m.tag == SKIN) | (m.tag == EYE)) & (y > 1500) & (z > 4)
    return m
