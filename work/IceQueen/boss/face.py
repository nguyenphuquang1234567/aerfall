"""Run in Blender on Ice Queen - Gentle.blend, then run pack.mjs."""

from pathlib import Path
import json
import sys
import bpy
import numpy as np

folder = Path(__file__).resolve().parent
sys.path.insert(0, str(folder))
from expressions import facial_keys


def components(mesh):
    # Independent pieces are identified by the first vertex in source order.
    edges = [[] for v in mesh.vertices]
    for edge in mesh.edges:
        a, b = edge.vertices
        edges[a].append(b)
        edges[b].append(a)
    ids = np.full(len(edges), -1)
    index = 0
    for seed in range(len(edges)):
        if ids[seed] >= 0:
            continue
        stack = [seed]
        ids[seed] = index
        while stack:
            for v in edges[stack.pop()]:
                if ids[v] < 0:
                    ids[v] = index
                    stack.append(v)
        index += 1
    if np.bincount(ids).tolist() != [13730, 88, 105, 33, 229, 132, 224, 219, 105, 85, 218, 50, 141]:
        raise ValueError("The Gentle head topology changed. Recheck the face masks.")
    return ids


def coords(key):
    data = np.empty(len(key.data) * 3, dtype=np.float32)
    key.data.foreach_get("co", data)
    return data.reshape(-1, 3)


head = bpy.data.objects["Head"]
assert not head.data.shape_keys and head.type == "MESH"
base = coords(head.shape_key_add(name="Basis", from_mix=False))
keys = facial_keys(base.astype(float) * 1000, components(head.data))
arrays = [base]
for name, delta in keys.items():
    key = head.shape_key_add(name=name, from_mix=False)
    key.data.foreach_set("co", (base + delta * 0.001).astype(np.float32).ravel())
    key.value = 0
    if name.startswith("look"):
        key.slider_min = -1
    diff = coords(key) - base
    assert np.isfinite(diff).all() and np.max(np.abs(diff)) < 0.04
    arrays.append(diff)
    print(name, np.count_nonzero(np.any(diff, axis=1)), "vertices")
head.active_shape_key_index = 0
bpy.context.view_layer.update()
# Keep the exact existing glTF skin, animation, UV seams and original images.
# Transfer only the Basis coordinates and relative offsets in glTF axes.
out = folder.parents[1] / "record" / "ice-face"
out.mkdir(parents=True, exist_ok=True)
(np.stack(arrays)[:, :, [0, 2, 1]] * [1, 1, -1]).astype("<f4").tofile(out / "face.f32")
(out / "keys.json").write_text(json.dumps(list(keys)))
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(folder / "Ice Queen - Expressions.blend"), compress=True, copy=True)

# The source viewport uses world cavity on flat colours. Sample the local
# hemisphere at each vertex once, without changing the original PNGs.
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import math

meshes = [bpy.data.objects[n].data for n in ("Head", "Body", "Hair")]
verts = []
faces = []
for m in meshes:
    start = len(verts)
    verts.extend([v.co for v in m.vertices])
    faces.extend([[i + start for i in p.vertices] for p in m.polygons])
tree = BVHTree.FromPolygons(verts, faces)
samples = 96
rays = []
radius = bpy.context.scene.display.matcap_ssao_distance
for i in range(samples):
    r = math.sqrt((i + 0.5) / samples)
    t = 2.39996322973 * i
    rays.append(Vector((math.cos(t) * r, math.sin(t) * r, math.sqrt(1 - r * r))))
for m in meshes:
    c = []
    for vert in m.vertices:
        n = vert.normal
        origin = vert.co + n * 0.00032
        rot = n.to_track_quat("Z", "Y")
        shadow = 0
        for ray in rays:
            d = tree.ray_cast(origin, rot @ ray, radius)[-1]
            if d is not None:
                shadow += 1 - (d / radius) ** 5
        c.append([*vert.co, shadow / samples])
    np.array(c, dtype="<f4").tofile(out / (m.name + ".bin"))
