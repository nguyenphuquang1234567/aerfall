"""Offline regression checks on the projection core and delivered asset."""

import json
import unittest

import numpy as np
from asset import OUT, SRC, Asset, digest
from consolidate import spread
from fuse import project
from raster import Cam, draw, interp


class Core(unittest.TestCase):
    def test_pixel_center(self):
        for angle in (0, 37, 90, 135, 180):
            c = Cam("test", angle, 20, 401, 503, 1.7, (0.01, 0.02, 0.07))
            ref = np.array(c.target)
            self.assertTrue(np.allclose(c.project(ref), [200, 251, 0], atol=2e-5))
            self.assertAlmostEqual(float(c.project(ref + c.axes()[2])[2]), 1.0, places=5)

    def test_depth_and_hidden_layer(self):
        tri = np.int32([[0, 1, 2], [3, 4, 5]])
        xyz = np.float32([[0, 0, 0], [0, 4, 0], [4, 0, 0], [0, 0, 1], [0, 4, 1], [4, 0, 1]])
        ids, weights, depth = draw(xyz, tri, 5, 5, np.array([True, True]))
        self.assertEqual(ids[1, 1], 1)
        self.assertEqual(depth[1, 1], 1.0)
        self.assertTrue(np.array_equal(interp(xyz, tri, ids, weights)[1, 1], [1, 1, 1]))
        self.assertEqual(ids[4, 4], -1)
        self.assertEqual(draw(xyz, tri, 5, 5, np.array([True, False]))[0][1, 1], 0)

    def test_exclusions(self):
        # Only column zero can be replaced. The others model occlusion, grazing
        # angle, semantic mismatch, a locked face and a high-quality patch.
        positions = np.zeros((1, 6, 3), "f")
        positions[0, 1, 2] = -0.2
        normals = np.zeros_like(positions)
        normals[:, :, 2] = 1
        normals[0, 2, 2] = 0
        ids = np.zeros((1, 6), np.int32)
        ids[0, 1] = 1
        colors = np.zeros_like(positions, "uint8")
        owner = np.uint8(ids * 0)
        quality = np.float32([[0, 0, 0, 0, 0, 0.92]])
        mask = np.array([[False, False, False, False, True, False]])
        frame = np.ones((7, 7), "f")
        actual = project(
            positions,
            normals,
            ids,
            colors,
            quality,
            owner,
            mask,
            np.uint8([[1, 1, 1, 2, 1, 1]]),
            np.ones(2, bool),
            Cam("unit", w=7, h=7, target=(0, 0, 0)).matrix(),
            np.int32(frame * 0),
            frame * 0,
            np.uint8(frame),
            np.full((7, 7, 3), 193, np.uint8),
            frame,
            frame,
            9,
            1.0,
            np.ones(256, bool),
        )
        self.assertEqual(actual[-1], 1)
        self.assertEqual(owner.tolist(), [[9, 0, 0, 0, 0, 0]])
        self.assertTrue(np.all(colors[0, 0] == 193))

    def test_island_guard(self):
        sem = np.uint8([0, 0, 0, 0, 0, 1, 1, 2, 0, 1, 1, 2, 0, 0, 0, 0])
        chart = np.ones(16, "i")
        chart[9:11] = 2
        owner = np.zeros(16, "uint8")
        owner[5] = 1
        ink = np.zeros((16, 3), "uint8")
        ink[5] = [244, 147, 28]
        empty = np.empty(0, np.int64)
        dist = spread(ink, sem, chart, owner, 4, empty, empty)
        self.assertEqual(dist[6], 1)
        self.assertEqual(dist[7], 255)
        self.assertEqual(dist[9], 255)

    def test_release_integrity(self):
        a = Asset()
        d = OUT / "release"
        b = Asset(d / "Nemi.glb")
        proof = json.loads((d / "Nemi.json").read_text())
        self.assertEqual(a.hash, proof["sourceSHA256"])
        self.assertEqual(b.hash, proof["outputSHA256"])
        for key in ["meshes", "nodes", "skins", "accessors", "animations", "materials", "samplers"]:
            self.assertEqual(a.doc.get(key), b.doc.get(key))
        for i in range(len(a.doc["bufferViews"])):
            if i != a.image:
                self.assertEqual(a.view(i), b.view(i))
        self.assertEqual(b.view(b.image), (d / "Nemi.png").read_bytes())
        self.assertEqual(b.tex.shape, (4096, 4096, 3))
        with self.assertRaises(ValueError):
            a.save(a.tex, SRC)
        self.assertEqual(a.hash, digest(SRC.read_bytes()))


if __name__ == "__main__":
    unittest.main()
