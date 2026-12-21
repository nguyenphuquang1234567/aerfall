"""Orthographic rasterizer. Pixel centres at integer coordinates, metres, +Z toward camera."""

from dataclasses import asdict, dataclass

import cv2 as cv
import numpy as np
from asset import report, write
from numba import njit


@njit(cache=True)
def draw(v, tris, w, h, allow):
    depth = np.full((h, w), -1e5, np.float32)
    ids = np.full((h, w), -1, np.int32)
    st = np.zeros((h, w, 2), np.float32)
    for i in range(len(tris)):
        if not allow[i]:
            continue
        a, b, c = tris[i]
        x, y, z = v[a]
        bx, by, bz = v[b]
        cx, cy, cz = v[c]
        u1, u2 = bx - x, by - y
        v1, v2 = cx - x, cy - y
        det = u1 * v2 - u2 * v1
        if abs(det) < 1e-9:
            continue
        left = max(0, int(np.ceil(min(x, bx, cx))))
        r = min(w - 1, int(np.floor(max(x, bx, cx))))
        for yy in range(max(0, int(np.ceil(min(y, by, cy)))), min(h, int(np.floor(max(y, by, cy))) + 1)):
            for xx in range(left, r + 1):
                u = ((xx - x) * v2 - (yy - y) * v1) / det
                t = (u1 * (yy - y) - u2 * (xx - x)) / det
                if u < -0.000001 or t < -0.000001 or u + t > 1.000001:
                    continue
                d = z + u * (bz - z) + t * (cz - z)
                if d > depth[yy, xx]:
                    depth[yy, xx] = d
                    ids[yy, xx] = i
                    st[yy, xx, 0] = u
                    st[yy, xx, 1] = t
    return ids, st, depth


@njit(cache=True)
def interp(values, tris, ids, st):
    out = np.zeros((ids.shape[0], ids.shape[1], values.shape[1]), np.float32)
    for y in range(ids.shape[0]):
        for x in range(ids.shape[1]):
            k = ids[y, x]
            if k < 0:
                continue
            i, j, right = tris[k]
            u, t = st[y, x]
            for c in range(values.shape[1]):
                out[y, x, c] = values[i, c] * (1 - u - t) + values[j, c] * u + values[right, c] * t
    return out


@dataclass
class Cam:
    name: str
    yaw: float = 0
    pitch: float = 0
    w: int = 2048
    h: int = 2048
    height: float = 2.11
    target: tuple = (0, 0.99, 0)

    def axes(self):
        a, b = np.deg2rad([self.yaw, self.pitch])
        sa, sb, ca, cb = np.sin(a), np.sin(b), np.cos(a), np.cos(b)
        return np.array([[ca, 0, -sa], [-sb * sa, cb, -sb * ca], [cb * sa, sb, cb * ca]], np.float32)

    def matrix(self):
        A = self.axes() * np.float32([[self.h / self.height], [-self.h / self.height], [1]])
        B = np.array([(self.w - 1) * 0.5, (self.h - 1) * 0.5, 0]) - A @ np.array(self.target)
        return np.column_stack([A, B]).astype("f")

    def project(self, v):
        M = self.matrix()
        return v @ M[:, :3].T + M[:, 3]

    def dump(self):
        return dict(
            **asdict(self),
            worldToPixelDepth=self.matrix().tolist(),
            basis=self.axes().tolist(),
            depth="dot(world-target, towardsCamera) metres, larger is closer, background NaN",
            pixelCenter="integer",
        )


class View:
    def __init__(self, mesh, cam, allow=None):
        self.mesh = mesh
        self.cam = cam
        if allow is None:
            allow = np.ones(len(mesh.tri), bool)
        self.ids, self.st, self.depth = draw(cam.project(mesh.xyz), mesh.tri, cam.w, cam.h, allow)
        self.visible = self.ids >= 0
        self.uv = self.interpolate(mesh.uv)

    def interpolate(self, a):
        return interp(a, self.mesh.tri, self.ids, self.st)

    def paint(self, tex, bg=(136, 142, 151), mode=cv.INTER_LINEAR):
        im = cv.remap(
            tex,
            self.uv * np.float32([tex.shape[1], tex.shape[0]]) - 0.5,
            None,
            mode,
            borderMode=cv.BORDER_REPLICATE,
        )
        im[~self.visible] = bg
        return im

    def export(self, d, sem):
        d.mkdir(parents=True, exist_ok=True)
        report(d / "camera.json", self.cam.dump())
        n = self.interpolate(self.mesh.n @ self.cam.axes().T)
        n /= np.maximum(1e-5, np.sqrt((n * n).sum(2, keepdims=True)))
        normal = np.clip(n * 127.5 + 127.5, 0, 255).astype("uint8")
        normal[~self.visible] = 0
        write(d / "normal.png", normal)
        write(d / "visible.png", self.visible.astype("uint8") * 255)
        write(d / "semantic.png", sem)
        write(d / "regions.png", self.mesh.palette[sem])
        write(d / "design.png", self.paint(self.mesh.tex))
        np.save(d / "depth.npy", np.where(self.visible, self.depth, np.nan))
        dd = self.depth[self.visible]
        write(
            d / "depth.png",
            np.clip(255 * (self.depth - dd.min()) / (dd.max() - dd.min() + 1e-7), 0, 255).astype(
                "uint8"
            ),
        )
        gray = (126 + np.clip(n @ np.float32([-0.33, 0.55, 0.76]), -0.7, 1) * 94).astype("uint8")
        gray[~self.visible] = 70
        write(d / "clay.png", np.repeat(gray[:, :, None], 3, axis=2))
