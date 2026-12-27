"""Check deformed triangles in both Palace of Mirrors punches."""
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
surface_names = {part for pair in checks for part in pair}
folds = {}
grip = {}
with (folder / "mesh.bin").open("rb") as stream:
    for side, time, offset in skin["samples"]:
        pos = np.fromfile(stream, np.float32, skin["count"] * 3).reshape(-1, 3)
        trees = {}
        for name in surface_names:
            key = name if name in ("Body", "Head", "Hair") else side + name
            vertices, faces = parts[key]
            trees[name] = BVHTree.FromPolygons(pos[vertices].tolist(), faces, all_triangles=True)
        for a, b in checks:
            hits = trees[a].overlap(trees[b])
            if hits:
                failures.setdefault((side, a, b), []).append((round(time, 4), len(hits)))
        if offset == -9:
            # Distinct fingers must also come together. An open hand would
            # pass the intersection tests but would not make a fist.
            thumb = pos[parts[side + "Thumb"][0]]
            for digit in ("Index", "Middle"):
                distance = min(trees[digit].find_nearest(p)[3] for p in thumb)
                grip[side, digit] = round(distance, 3)
                assert distance < 3, (side, digit, "thumb gap in mm", distance)

        # The folded cuff and elbow are contiguous, with multiple layers.
        # Report contacts away from their shared edges separately.
        for a, b in (("elbow", "cuff"), ("forearm", "cuff")):
            pairs = np.asarray(trees[a].overlap(trees[b]), dtype=int)
            if not len(pairs):
                continue
            left = pos[skin["faces"][side + a][pairs[:, 0]]]
            right = pos[skin["faces"][side + b][pairs[:, 1]]]
            distances = np.linalg.norm(left[:, :, None] - right[:, None, :], axis=-1)
            count = int(np.count_nonzero((distances > 0.001).all(axis=(1, 2))))
            folds[side, a, b] = max(folds.get((side, a, b), 0), count)
print("Thumb clearance (mm)", grip)
print("Peak triangle contacts in adjacent sleeve sections", folds)
for label, hits in failures.items():
    print(label, len(hits), "samples, first / worst", hits[0], max(hits, key=lambda h: h[1]))
assert not failures, "Palace of Mirrors arm intersection"
print(len(skin["samples"]), "poses checked at 240 Hz,", len(checks), "pairs per pose")
