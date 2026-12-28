"""Read the posed Three.js vertices in millimetres. Run through wardrobe.mjs."""

from pathlib import Path
import json
import sys

from mathutils.bvhtree import BVHTree
import numpy as np


def triangulation(faces):
    selected, indices = np.unique(faces, return_inverse=True)
    triangles = indices.reshape(-1, 3).tolist()

    def tree(vertices):
        return BVHTree.FromPolygons(vertices[selected].tolist(), triangles, all_triangles=True)

    return tree


folder = Path(sys.argv[-1])
model = json.loads((folder / "skin.json").read_text())
lining = model["lining"]
garment = triangulation(lining)
limbs = triangulation(model["legs"])
left = triangulation(model["left"])
right = triangulation(model["right"])
panels = triangulation(model["cloth"])
adjacent = [set(face) for face in lining]
with (folder / "positions.f32").open("rb") as file:
    for cast in model["casts"]:
        for i in range(cast["count"]):
            label = (cast["id"], i)
            xyz = np.fromfile(file, np.float32, 3 * model["verts"]).reshape(-1, 3)
            inner = garment(xyz)
            skirt = panels(xyz)
            assert not inner.overlap(skirt), ("lining against skirt", label)
            assert not limbs(xyz).overlap(skirt), ("leg against skirt", label)
            if cast["id"] == "fallen":
                assert not left(xyz).overlap(right(xyz)), ("legs or boots overlap", label)
            for a, b in inner.overlap(inner):
                assert not adjacent[a].isdisjoint(adjacent[b]), ("fold", label, a, b)
        print(cast["id"], cast["count"], "samples passed")
    assert not file.read(1)
