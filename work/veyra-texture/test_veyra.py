"""Verify that both releases are texture-only changes."""

from veyra import ROOT, OUT, SOURCE, Asset
from release import ANIMATED, DEST
from asset import read
from generate import verify_job
import cv2 as cv
import json
import numpy as np
import unittest


class Release(unittest.TestCase):
    def compare(self, source, filename, clips):
        original = Asset(source)
        baked = Asset(DEST / (filename + ".glb"))
        proof = json.loads((DEST / (filename + ".json")).read_text())
        self.assertEqual(original.hash, proof["sourceSHA256"])
        self.assertEqual(baked.hash, proof["outputSHA256"])
        self.assertEqual(baked.tex.shape, (4096, 4096, 3))
        self.assertEqual(
            baked.view(baked.image), (DEST / (filename + ".png")).read_bytes()
        )
        self.assertEqual([len(s["joints"]) for s in baked.doc["skins"]], [75])
        self.assertEqual(len(baked.doc.get("animations", [])), clips)
        for key in set(original.doc) | set(baked.doc):
            if key not in ("images", "buffers", "bufferViews"):
                self.assertEqual(original.doc.get(key), baked.doc.get(key))
        self.assertEqual(
            len(original.doc["bufferViews"]), len(baked.doc["bufferViews"])
        )
        for i in range(len(original.doc["bufferViews"])):
            if i != original.image:
                self.assertEqual(original.view(i), baked.view(i))
        return original, baked

    def test_game(self):
        orig, baked = self.compare(ROOT / "public/assets/veyra.glb", "Veyra", 0)
        self.assertEqual(orig.hash, SOURCE)

        def alpha(m):
            raw = np.frombuffer(m.view(m.image), np.uint8)
            return cv.imdecode(raw, cv.IMREAD_UNCHANGED)[:, :, 3]

        self.assertTrue(
            np.array_equal(
                np.repeat(np.repeat(alpha(orig), 2, axis=0), 2, axis=1), alpha(baked)
            )
        )
        self.assertTrue(np.array_equal(read(DEST / "Veyra-BaseColor.png"), baked.tex))

    def test_clips(self):
        self.compare(ANIMATED, "Veyra-Animated", 12)

    def test_sources(self):
        record = json.loads((DEST / "verification.json").read_text())
        self.assertEqual(len(record["jobs"]), 10)
        for key, sha in record["jobs"].items():
            receipt = verify_job(key)
            self.assertEqual(receipt["modelVersion"], "gemini-nano-banana-3")
            self.assertEqual(receipt["sha256"], sha)
        review = json.loads((OUT / "review.json").read_text())
        self.assertEqual(len(review), 29)
        for view in review:
            self.assertEqual(view["foreignFaceSource"], 0)
            self.assertEqual(view["possibleHairLeaks"], 0)


if __name__ == "__main__":
    unittest.main()
