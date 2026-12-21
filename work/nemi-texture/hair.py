"""Continue the mint dye across occluded curls without extending painted outlines."""

import cv2 as cv
import numpy as np
from nemi import HAIR
from portrait import ramp
from scipy.ndimage import gaussian_filter, map_coordinates


def sample_field(points, colors, support):
    """Interpolate smooth color in bind space across UV cuts and hidden surfaces."""
    cell = 0.003
    coords = ((points - points.min(axis=0)) / cell).T
    shape = tuple(np.ceil(coords.max(axis=1)).astype(int) + 1)
    indices = np.ravel_multi_index(tuple(np.rint(coords).astype(int)), shape)

    def field(values):
        grid = np.bincount(indices, weights=values, minlength=np.prod(shape)).reshape(shape)
        density = gaussian_filter(grid.astype("f"), 3.5)
        return map_coordinates(density, coords, order=1, mode="nearest")

    weight = field(support)
    result = np.column_stack([field(c * support) for c in colors.T])
    return result / np.maximum(weight[:, None], 1e-6), weight


def clean_hair(a):
    hair = (a.tag == HAIR) & (a.sem == HAIR) & ~a.protected
    points = a.xyz[hair]
    rgb = a.rgb[hair].astype("f")
    observed = a.owner[hair] > 0
    certainty = a.q[hair]
    green = rgb[:, 1]
    # Estimate local dye from well exposed strand interiors. A contour on a
    # camera silhouette describes the projection, not the color under a curl.
    support = observed * ramp(green, 176, 204) * ramp(certainty, 0.18, 0.7)
    field, density = sample_field(points, rgb, support)
    if not np.any(support > 0.1):
        raise ValueError("No usable hair color")
    ends = ramp(points[:, 1], 1.605, 1.55)
    # The inside of the bob is a deeper mint than the upper pearl highlight.
    # Keep its palette even in the deep recesses under the back of the head.
    stable = support > 0.1
    low = stable & (ends > 0.9)
    pearl = np.median(rgb[stable], axis=0)
    mint = np.percentile(rgb[low], 25, axis=0) if low.any() else pearl
    prior = pearl + (mint - pearl) * ends[:, None]
    field = prior + (field - prior) * ramp(density, 0.001, 0.13)[:, None]
    # A boundary between projection owners may run inside one UV island.
    # Measure the supported width in the source view before keeping fine ink.
    interior = np.zeros(len(points), "f")
    for source in np.unique(a.owner[hair]):
        if source == 0:
            continue
        valid = (a.owner == source) & hair
        dist = cv.distanceTransform(valid.astype("uint8"), cv.DIST_L2, 5)
        interior = np.maximum(interior, dist[hair])
    solid = ramp(interior, 1, 6) * ramp(certainty, 0.18, 0.56)
    ink = ramp(green, 134 + 36 * ends, 184 + 14 * ends)
    keep = observed * (solid * (0.35 + 0.65 * ink) + (1 - solid) * ink * ramp(green, 166, 207))
    keep *= 1 - ends * ramp(green, 185, 135) * 0.8
    # Preserve the original strand lines away from projection edges.
    keep = np.maximum(keep, solid * (1 - ends))
    result = field + (rgb - field) * keep[:, None]
    a.rgb[hair] = np.clip(np.round(result), 0, 255).astype(np.uint8)
    a.dilate()
