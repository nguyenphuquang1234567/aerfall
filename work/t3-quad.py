"""Transfer the fitted skin to the original FBX topology and verify a round trip."""
import sys
from collections import Counter
from pathlib import Path
from shutil import copyfile

import bpy
import bmesh
from mathutils import Vector
from mathutils.kdtree import KDTree

root = Path('work/meshy/t3').resolve()
scratch = Path(sys.argv[-1])


def bounds(obj):
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    low = Vector([min(p[k] for p in points) for k in range(3)])
    high = Vector([max(p[k] for p in points) for k in range(3)])
    return (high + low) / 2, high.z - low.z


def topology(mesh):
    return Counter(len(f.vertices) for f in mesh.data.polygons)


def separate_boots(mesh):
    # Same bind-space cut as the GLB. Blender's vertical axis is Z.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    strip = [v for v in bm.verts if v.co.z < .12 and abs(v.co.x) < .003]
    bmesh.ops.delete(bm, geom=strip, context='VERTS')
    rim = [e for e in bm.edges if e.is_boundary and max(v.co.z for v in e.verts) < .12]
    walls = bmesh.ops.holes_fill(bm, edges=rim, sides=0)['faces']
    assert len(walls) == 2
    uv = bm.loops.layers.uv.active
    for face in walls:
        for loop in face.loops:
            p = loop.vert.co
            loop[uv].uv = ((1829 - 535 * p.z) / 4096, 1 - (1230 - 230 * p.y) / 4096)
    bmesh.ops.triangulate(bm, faces=walls, ngon_method='BEAUTY')
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()


def check_boots(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.transform(obj.matrix_world)
    for edge in bm.edges:
        a, b = edge.verts
        if max(a.co.z, b.co.z) < .85:
            assert a.co.x * b.co.x > 0
        # The decorative boot bows higher up are separate trim.
        if max(a.co.z, b.co.z) < .12:
            assert edge.is_manifold
    bm.free()


def read_fbx(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(path), use_image_search=False)
    return next(x for x in bpy.data.objects if x.type == 'MESH')


for name in ['sayo', 'mirelle']:
    if not (scratch / (name + '.glb')).exists():
        continue
    # Work on a copy so importing embedded textures can't modify the sources.
    base = read_fbx(copyfile(root / (name + '-base.fbx'), scratch / (name + '-base.fbx')))
    counts = topology(base)
    bpy.ops.import_scene.gltf(filepath=str(scratch / (name + '.glb')),
                              bone_heuristic='BLENDER', import_pack_images=True)
    rig = next(x for x in bpy.data.objects if x.type == 'MESH' and x.find_armature())
    arm = rig.find_armature()
    joints = set(arm.data.bones.keys())
    pivot, size = bounds(base)
    center, height = bounds(rig)
    tree = KDTree(len(rig.data.vertices))
    for v in rig.data.vertices:
        tree.insert(rig.matrix_world @ v.co, v.index)
    tree.balance()
    # The FBX has one corner shared by several triangles in the GLB.
    # Match in world coordinates and reject any actual topology mismatch.
    groups = [base.vertex_groups.new(name=g.name) for g in rig.vertex_groups]
    max_error = 0
    for v in base.data.vertices:
        world = center + (base.matrix_world @ v.co - pivot) * (height / size)
        _, index, distance = tree.find(world)
        max_error = max(max_error, distance)
        v.co = world
        for g in rig.data.vertices[index].groups:
            if g.weight > 0:
                groups[g.group].add([v.index], g.weight, 'REPLACE')
    assert max_error < 0.00001, max_error
    if name == 'mirelle':
        separate_boots(base.data)
        counts = topology(base)
    base.matrix_world.identity()
    base.parent = arm
    base.matrix_parent_inverse = arm.matrix_world.inverted()
    base.modifiers.new('Deform', 'ARMATURE').object = arm
    base.name = name.title()
    # Retain the original FBX UVs and embed its full-resolution colour map.
    for poly in base.data.polygons:
        poly.use_smooth = True
    for mat in base.data.materials:
        for node in mat.node_tree.nodes:
            if node.type == 'TEX_IMAGE' and node.image:
                image = node.image
                if image.packed_file:
                    data = image.packed_file.data
                    path = scratch / (name + ('-base.png' if data.startswith(b'\x89PNG') else '-base.jpg'))
                    path.write_bytes(data)
                    image.filepath_raw = str(path)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    base.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    target = scratch / (name + '-quad-rig.fbx')
    bpy.ops.export_scene.fbx(filepath=str(target), use_selection=True, use_mesh_modifiers=False,
                             add_leaf_bones=False, path_mode='COPY', embed_textures=True, bake_anim=False)
    # Re-open in an empty scene, away from the original texture.
    verify = scratch / (name + '-check')
    verify.mkdir()
    result = read_fbx(copyfile(target, verify / target.name))
    assert topology(result) == counts
    if name == 'mirelle':
        check_boots(result)
    assert set(result.find_armature().data.bones.keys()) == joints
    assert len(result.data.uv_layers) == 1
    assert abs(bounds(result)[1] - height) < .0001
    weights = Counter()
    for v in result.data.vertices:
        assert abs(1 - sum(g.weight for g in v.groups)) < .0001
        for g in v.groups:
            if g.weight > .1:
                weights[result.vertex_groups[g.group].name] += 1
    for side in ['Left', 'Right']:
        for finger in ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']:
            for i in range(1, 4):
                assert weights[side + 'Hand' + finger + str(i)]
    assert any(list(im.size) == [4096, 4096] and im.packed_file for im in bpy.data.images)
    print('Verified', name, counts, len(joints), 'bones, maximum matching error', max_error)
    copyfile(target, root / 'editable' / target.name)
