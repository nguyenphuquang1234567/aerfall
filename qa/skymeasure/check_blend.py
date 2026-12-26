"""Verify the saved Blender actions from a fresh file load, independently of the web player."""

import bpy

rig = bpy.data.objects["Liora • Thiên Xích"]
scene = bpy.context.scene
assert scene.render.fps == 60
assert len([a for a in bpy.data.actions if a.name.startswith("Skymeasure | ")]) == 9


def action(key):
    clip = bpy.data.actions["Skymeasure | " + key]
    rig.animation_data.action = clip
    rig.animation_data.action_slot = clip.slots[0]
    return clip


def point(obj, f):
    scene.frame_set(f)
    return bpy.data.objects[obj].matrix_world.translation.copy()


for key, start, end in [("q", 14, 36), ("r", 43, 167)]:
    action(key)
    base = point("JadePoint", start)
    drift = max(
        (point("JadePoint", frame) - base).length for frame in range(start, end + 1)
    )
    print(key, "stake", tuple(base), "max drift", drift)
    assert drift < 0.00001
    assert abs(base.z - (0.009 if key == "q" else 0.007)) < 0.0001

for frame in range(119, 165):
    cap = point("CloudCap", frame)
    assert abs(cap.z - 6.252) < 0.00001
    assert (cap.xy - base.xy).length < 0.00001
print("Saved action preview verified")
