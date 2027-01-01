"""Check deformed triangles throughout Tornado."""
import json
import sys
from itertools import combinations
from pathlib import Path

import numpy as np
from mathutils.bvhtree import BVHTree

folder = Path(sys.argv[-1])
skin = json.loads((folder / "mesh.json").read_text())
parts = {}
for key, faces in skin["faces"].items():
    skin["faces"][key] = np.asarray(faces)
    indices, remap = np.unique(faces, return_inverse=True)
    parts[key] = indices, remap.reshape(-1, 3).tolist()

# Adjacent surfaces share edges by construction. Compare only disjoint parts.
checks = [(arm, other)
          for arm in ("forearm", "elbow", "cuff", "silk", "fist")
          for other in ("Body", "Head", "Hair")]
checks += [("upper", part) for part in ("cuff", "forearm", "fist", "silk")]
checks += [("upper", "Hair"), ("upper", "Head")]
checks += [("fist", "silk"), ("fist", "elbow"), ("forearm", "elbow")]
checks += list(combinations(("Thumb", "Index", "Middle", "Ring", "Pinky"), 2))
failures = {}


def surface(side, key):
    return key if key in ("Body", "Head", "Hair") else side + key


tests = [(surface(side, a), surface(side, b)) for side in "LR" for a, b in checks]
tests += [("Lfist", "Rfist"), ("Lforearm", "Rforearm")]
folds = {}
with (folder / "mesh.bin").open("rb") as stream:
    for time in skin["samples"]:
        pos = np.fromfile(stream, np.float32, skin["count"] * 3).reshape(-1, 3)
        trees = {}
        for key, (vertices, faces) in parts.items():
            trees[key] = BVHTree.FromPolygons(pos[vertices].tolist(), faces, all_triangles=True)
        for a, b in tests:
            hits = trees[a].overlap(trees[b])
            if hits:
                failures.setdefault((a, b), []).append((round(time, 4), len(hits)))
        # The folded cuff and elbow are contiguous, with multiple layers.
        # Report contacts away from their shared edges separately.
        for side, a, b in [(side, part, "cuff") for side in "LR" for part in ("elbow", "forearm")]:
            pairs = np.asarray(trees[side + a].overlap(trees[side + b]), dtype=int)
            if not len(pairs):
                continue
            left = pos[skin["faces"][side + a][pairs[:, 0]]]
            right = pos[skin["faces"][side + b][pairs[:, 1]]]
            distances = np.linalg.norm(left[:, :, None] - right[:, None, :], axis=-1)
            count = int(np.count_nonzero((distances > 0.001).all(axis=(1, 2))))
            folds[side, a, b] = max(folds.get((side, a, b), 0), count)
print("Peak triangle contacts in adjacent sleeve sections", folds)
for label, hits in failures.items():
    print(label, len(hits), "samples, worst", max(hits, key=lambda h: h[1]), [t for t, _ in hits])
assert not failures, "Tornado arm intersection"
print(len(skin["samples"]), "poses checked,", len(tests), "pairs per pose")
