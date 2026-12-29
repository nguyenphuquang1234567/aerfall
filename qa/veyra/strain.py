"""Compare each skinned edge to the original world-space rest edge."""
import base64
import json
import sys
from pathlib import Path

import numpy as np

folder = Path('work/record/veyra')
if '--tempest' in sys.argv:
    folder /= 'tempest'
elif '--seam' in sys.argv:
    folder /= 'seam'
elif '--hard' in sys.argv:
    folder /= 'totality'
data = json.loads((folder / 'motion.json').read_text())
pos = np.array(data['p']).reshape(-1, 3)
faces = np.array(data['faces']).reshape(-1, 3)
edges = faces[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
i, j = np.unique(np.sort(edges, axis=1), axis=0).T
length = np.linalg.norm(pos[i] - pos[j], axis=1)
# The toe, sole and upper shaft each move rigidly. Exclude edges that
# cross the flexible ankle and measure compression as well as stretch.
lo = np.minimum(pos[i, 1], pos[j, 1])
hi = np.maximum(pos[i, 1], pos[j, 1])
boot = (hi < .059) | ((lo > .144) & (hi < .302))
boot_error = 0.
joint = np.array(data['j']).reshape(-1, 4)
weights = np.array(data['w']).reshape(-1, 4, 1)
assert np.allclose(weights.sum(1), 1.0)
points = np.c_[pos, np.ones(len(pos))][:, None, :, None]
top = np.zeros(len(i))
for clip, frame, mat in data['frames']:
    m = np.frombuffer(base64.b64decode(mat), dtype=np.float32).reshape(-1, 4, 4).transpose(0, 2, 1)
    world = (((m[joint] @ points)[:, :, :3, 0]) * weights).sum(1)
    delta = np.linalg.norm(world[i] - world[j], axis=1) - length
    top = np.maximum(top, delta)
    boot_error = max(boot_error, np.abs(delta[boot]).max())

assert np.isfinite(top).all()
print('boot shaft and sole, maximum edge change (mm)', round(1000 * boot_error, 5))
assert boot_error < .0001, 'Bent boot shaft or sole'
for name, mask in [('all', length > 0), ('lower train', pos[i, 1] < .71),
                   ('sleeves', (pos[i, 1] > 1.09) & (np.abs(pos[i, 0]) > .27))]:
    print(name, 'edge elongation (mm), median / p99 / maximum',
          np.round(1000 * np.percentile(top[mask], [50, 99, 100]), 2))
# Catch returning corner pulls, e.g. a hem edge gaining 309 mm when lifting.
assert max(top) < .061
