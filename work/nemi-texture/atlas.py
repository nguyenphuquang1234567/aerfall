import cv2 as cv
import numpy as np
from raster import draw, interp


class Atlas:
    def __init__(self, m, size=4096):
        self.m = m
        self.size = size
        v = np.column_stack([m.uv * size - 0.5, np.ones(len(m.uv), "f")])
        self.ids, self.st, _ = draw(v, m.tri, size, size, np.ones(len(m.tri), bool))
        self.used = self.ids >= 0
        self.rgb = cv.resize(m.tex, (size, size))
        self.q = np.zeros(self.ids.shape, np.float32)
        self.owner = np.zeros_like(self.ids, dtype=np.uint8)
        self.tag = np.where(self.used, m.tag[self.ids], 0)
        self.xyz = interp(m.xyz, m.tri, self.ids, self.st)
        self.norm = interp(m.n, m.tri, self.ids, self.st)
        self.protected = np.zeros_like(self.used)
        self.pad = None

    def dilate(self):
        # Nearest island edge, only empty texels. Never dilate across occupied UVs.
        if self.pad is None:
            dst = (
                cv.dilate(self.used.astype("uint8"), np.ones((9, 9), "uint8")).astype(bool) & ~self.used
            )
            _, labels = cv.distanceTransformWithLabels(
                (~self.used).astype(np.uint8), cv.DIST_L2, 5, labelType=cv.DIST_LABEL_PIXEL
            )
            self.pad = (np.flatnonzero(dst), np.flatnonzero(self.used)[labels[dst] - 1])
        dst, src = self.pad
        self.rgb.reshape(-1, 3)[dst] = self.rgb.reshape(-1, 3)[src]

    def samples(self, sel):
        return self.xyz[sel] * 1000

    def assign(self, sel, rgb, confidence, source, lock=False):
        self.rgb[sel] = np.clip(rgb, 0, 255).astype("uint8")
        self.q[sel] = confidence
        self.owner[sel] = source
        if lock:
            self.protected[sel] = True
