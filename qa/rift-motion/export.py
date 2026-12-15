"""Run in Blender background mode after capture.mjs --bones and bake.mjs."""
import json
from pathlib import Path

import bpy
from mathutils import Vector


def reset(fps):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = fps
    return scene


def verify(scene, data, reference):
    rig = next(obj for obj in scene.objects if obj.type == 'ARMATURE')
    assert set(data['names']).issubset(rig.data.bones.keys())
    assert scene.render.fps == data['fps']
    assert tuple(rig.animation_data.action.frame_range) == (0, len(reference) - 1)
    assert any(obj.type == 'MESH' and obj.find_armature() == rig for obj in scene.objects)
    error = 0
    joints = ['Hips', 'Head', 'LeftHand', 'RightHand',
              'Bone_008' if 'Bone_008' in data['names'] else 'LeftFoot',
              'RightFoot', 'LeftLeg', 'RightLeg']
    for frame, row in enumerate(reference):
        scene.frame_set(frame)
        dx, _, dz = data['clip'][frame][0][:3]
        for i, name in enumerate(joints):
            # Convert Three's Y-up, actor-relative position into Blender world space.
            x, y, z = row[3*i:3*i+3]
            target = Vector((x + dx, -z - dz, y))
            actual = rig.matrix_world @ rig.pose.bones[name].head
            error = max(error, (target - actual).length)
    print('Max joint error vs game in mm', error * 1000)
    assert error < 0.001


folder = Path('qa/rift-motion/Cascadeur').resolve()
folder.mkdir(exist_ok=True)
for name in ['Ilyra', 'Mirelle', 'Sayo']:
    source = Path('work/record/rift-motion/after', name).resolve()
    data = json.loads((source / 'pose.json').read_text())
    motion = json.loads((source / 'joints.json').read_text())['sequence']
    scene = reset(data['fps'])
    bpy.ops.import_scene.gltf(filepath=str(source / 'preview.glb'),
                              bone_heuristic='BLENDER', import_pack_images=True)
    scene.frame_start = 0
    scene.frame_end = len(motion) - 1
    target = folder / (name + '.fbx')
    bpy.ops.export_scene.fbx(
        filepath=str(target), use_mesh_modifiers=False, object_types={'MESH', 'ARMATURE'},
        bake_anim=True, bake_anim_use_all_actions=False, bake_anim_use_nla_strips=False,
        bake_anim_simplify_factor=0, add_leaf_bones=False, path_mode='COPY', embed_textures=True,
    )
    scene = reset(data['fps'])
    bpy.ops.import_scene.fbx(filepath=str(target), use_image_search=False, anim_offset=0)
    verify(scene, data, motion)
