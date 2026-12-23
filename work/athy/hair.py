"""Split the court's hi-res dress and hair at their welded contacts.

From the project root, run python3 work/athy/hair.py after changing the
princess GLB. Requires numpy, scipy and Pillow. All faces retain the original
indices, UVs, normals and painted portrait. The game reads only the run lengths.
"""
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix, csr_matrix
from scipy.sparse.csgraph import breadth_first_order, connected_components, maximum_flow

from glb import GLB


def separate(model):
    faces = model.a("idx").reshape(-1, 3)
    n = len(faces)
    points, weld = np.unique(model.a("POSITION"), axis=0, return_inverse=True)
    triangles = weld.ravel()[faces]
    x, y, z = points[triangles].mean(1).T
    x = abs(x)

    view = model.doc["bufferViews"][model.doc["images"][0]["bufferView"]]
    start = view["byteOffset"]
    image = Image.open(BytesIO(model.data[start:start + view["byteLength"]]))
    uv = model.a("TEXCOORD_0")[faces].mean(axis=1)
    u, v = np.minimum(uv * image.size, np.array(image.size) - 1).astype(int).T
    red, green, blue = np.asarray(image)[v, u, :3].astype(np.float32).T
    hue = green - blue

    # Prefer gold paint, with firm seeds inside the back curls and bodice.
    # The horizontal section at .58 passes through the neck below the jaw.
    cost = np.where((hue > 6) & (red > green + 3), 48, -32)
    cost[abs(hue) < 6] = 0
    cost[(z < -.033) & (y > .254)] = 1000
    cost[(z < -.095) & (y > .21)] = 1000
    cost[(x > .157) & (z < .02) & (y > .17)] = 1000
    cost[(z < -.16) & (y > .139)] = 1000
    cost[(z > .005) & (x < .104) & (y > .204)] = -1000
    cost[(z > .043) & (y > .41) & (x > .13)] = -150
    cost[(y < .038) | (y >= .58) | (z >= .09) | (x >= .425)] = -10000
    cost[y > .58] = 10000

    # Build a face graph across UV seams. Make a cut cheaper along short
    # edges and sharp changes in colour than across the middle of a lock.
    edges = np.column_stack((triangles.ravel(), np.roll(triangles, 1, 1).ravel()))
    pairs = np.sort(edges, axis=1)
    keys = pairs[:, 0] * len(points) + pairs[:, 1]
    order = keys.argsort()
    adj = np.flatnonzero(np.diff(keys[order]) == 0)
    left, right = order[adj] // 3, order[adj + 1] // 3
    a, b = pairs[order[adj]].T
    length = np.linalg.norm(points[a] - points[b], axis=1)
    change = np.clip(abs(hue[left] - hue[right]) / 59, 0, .82)
    weight = (100 * length / .006 * (1 - change)).astype(int) + 1

    hair, dress = np.flatnonzero(cost > 0), np.flatnonzero(cost < 0)
    src = np.r_[left, right, np.full(len(hair), n), dress]
    dst = np.r_[right, left, hair, np.full(len(dress), n + 1)]
    capacity = np.r_[weight, weight, cost[hair], -cost[dress]]
    graph = coo_matrix((capacity, (src, dst)), shape=(n + 2, n + 2)).tocsr()
    residual = graph - maximum_flow(graph, n, n + 1).flow
    residual.eliminate_zeros()
    upper = np.zeros(n + 2, bool)
    upper[breadth_first_order(residual, n, directed=True, return_predecessors=False)] = True

    def parts(mask):
        graph = csr_matrix((mask, (left, right)), shape=(n, n))
        graph.eliminate_zeros()
        return connected_components(graph, directed=False)[1]

    # Follow the crown and its separate ornaments. Then flood the dress
    # from the shoe to avoid leaving isolated patches inside either piece.
    groups = parts(upper[left] == upper[right])
    shell = parts(np.ones(len(left), bool))
    crown = y.argmax()
    top = (groups == groups[crown]) | (shell != shell[crown])
    lower = parts(~(top[left] | top[right]))
    return lower != lower[y.argmin()]


if __name__ == "__main__":
    head = separate(GLB("public/assets/athanasia.glb"))
    assert not head[0] and not head[-1] and head.any()
    changes = np.flatnonzero(np.diff(head)) + 1
    runs = np.diff(changes, prepend=0).astype("<u4")
    Path("src/athy/locks.bin").write_bytes(runs.tobytes())
    print(f"{head.sum()} head and hair triangles, {runs.nbytes} bytes")
