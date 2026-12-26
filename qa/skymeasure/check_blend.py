"""Verify the saved Blender actions from a fresh file load, independently of the web player."""

import bpy
from math import degrees
from mathutils import Vector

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

# This check deliberately uses evaluated bone positions, independently
# of the solver's limits and the direction of the spear.
for key in ("idle", "a", "b", "c", "dash", "q", "e", "f", "r"):
    take = action(key)
    worst = 0
    rear = {"Right": 0, "Left": 0}
    for f in range(int(take.frame_range[1]) + 1):
        scene.frame_set(f)
        forward = rig.pose.bones["Spine"].matrix.to_3x3() @ Vector((0, 0, 1))
        for side in ("Right", "Left"):
            shoulder = rig.pose.bones[side + "Arm"].head
            elbow, wrist, middle = (
                rig.pose.bones[side + n].head
                for n in ("ForeArm", "Hand", "HandMiddle1")
            )
            angle = degrees((wrist - elbow).angle(middle - wrist))
            assert angle < 24.1, (key, side, f, angle)
            worst = max(worst, angle)
            behind = degrees((elbow - shoulder).angle(forward)) - 90
            rear[side] = max(rear[side], round(behind, 2))
            assert behind < (12 if side == "Left" else 31), (key, side, f, behind)
            # This rig is in centimetres. Check the wrist, independently
            # of how the collarbone is rotated or the fingers are curled.
            depth = (wrist - shoulder).dot(forward.normalized())
            assert depth > (3.5 if side == "Left" else -10.5), (key, side, f, depth)
    print(
        key, "maximum wrist deflection", round(worst, 3), "upper arm behind torso", rear
    )
print("Saved action preview verified")
