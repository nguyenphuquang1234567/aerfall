"""Run Blender -b --factory-startup -P work/skymeasure/studio.py from the project root.
Solve in the original bind axes (Y up, metres). Blender's importer keeps these
in bone-local space. All game samples are read back from the evaluated actions.
"""

import json
import os
import struct
import subprocess
import sys
from math import cos, pi, radians, sin, sqrt
from pathlib import Path

import bpy
from bpy_extras.anim_utils import action_ensure_channelbag_for_slot
from mathutils import Matrix as M
from mathutils import Quaternion as Q
from mathutils import Vector as V

sys.path.insert(0, str(Path(__file__).parent))
from forge import build
from score import pieces

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 60
bpy.ops.import_scene.gltf(
    filepath=os.path.abspath("public/assets/rig.glb"),
    import_pack_images=True,
    bone_heuristic="BLENDER",
)
rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
rig.animation_data_clear()
rig.name = "Liora • Thiên Xích"
rig.show_in_front = False
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))


def rot(axis, d):
    return Q(axis, radians(d))


conv = rot(X, 90)


def clamp(x):
    return max(0, min(1, x))


def ease(a, b, x):
    u = clamp((x - a) / (b - a))
    return u * u * (3 - 2 * u)


def mix(a, b, t):
    return a * (1 - t) + b * t


def basis(x, y):
    return M((x, y, x.cross(y))).transposed().to_quaternion()


def norm(p, alt):
    return p.normalized() if p.length > 0.00001 else alt


def plane(x, n):
    return x - n * x.dot(n)


def follow(target, source, frame):
    return (frame @ source).rotation_difference(target.normalized()) @ frame


rest, world, pos, offset = {}, {}, {}, {}
parent = {}
for b in rig.data.bones:
    n = b.name
    world[n] = conv.inverted() @ b.matrix_local.to_quaternion()
    pos[n] = (conv.inverted() @ b.head_local) * 0.01
    p = parent[n] = b.parent.name if b.parent else None
    inv = world[p].inverted() if p else Q()
    rest[n] = inv @ world[n]
    offset[n] = inv @ (pos[n] - pos[p]) if p else pos[n]
parts = build()
for name in ("LacqueredPole", "JadePoint", "CloudCap"):
    obj = bpy.data.objects[name]
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    bone = rig.data.edit_bones.new(name)
    bone.head = (0, 0, 0)
    bone.tail = (0, 0, 10)
    bone.use_deform = False
    bpy.ops.object.mode_set(mode="OBJECT")
    # Bone parenting moves the origin to the tail. Compensate by 10 cm.
    obj.parent = rig
    obj.parent_type = "BONE"
    obj.parent_bone = name
    obj.location = (0, -10, 0)
    obj.scale = (100,) * 3
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = conv.inverted()
bones = rig.pose.bones
for b in bones:
    b.rotation_mode = "QUATERNION"
    b.matrix_basis = M.Identity(4)
for b in rig.data.bones:
    b.hide = True
rig.animation_data_create()
# Grip centres and curl axes measured on the same two gloves as Kasane.
sides = ["Right", "Left"]
socket = []
for side, s in zip(sides, (-1, 1)):
    theta = radians(16.43)
    B = basis(V((s * cos(theta), 0, -sin(theta))), V((s * sin(theta), 0, cos(theta))))
    v = V((-0.64554 if s < 0 else 0.6507, 1.35836, -0.016)) - pos[side + "Hand"]
    socket.append((B.inverted(), v + (B @ X) * (0.003 if s > 0 else 0)))
curl = [
    [[32, 26, 40], [55, 26, 59], [40, 27, 85], [59, 30, 73], [31.2, 17.7, 19.6]],
    [[40, 27, 39], [56, 26, 58], [41, 27, 84], [49, 30, 74], [28.2, 18.7, 19.6]],
]


def two(start, end, bias, a, b):
    d = end - start
    l = min(max(d.length, abs(a - b) + 0.0001), a + b - 0.0001)
    u = norm(d, Z)
    h = (a * a + l * l - b * b) / 2 / l
    elbow = start + h * u + sqrt(max(0, a * a - h * h)) * norm(plane(bias, u), X)
    return elbow, start + l * u


soles = [[], []]
skin = bpy.data.objects["char1"]
for vert in skin.data.vertices:
    v = conv.inverted() @ vert.co * 0.01
    if v.y < 0.21:
        j = int(v.x > 0)
        soles[j].append(v - pos[sides[j] + "Foot"])
print("Boot samples", len(soles[0]), len(soles[1]))


def clip(name, end, channels):
    # Sparse artist controls live in the blend as editable F-curves on a separate action.
    control = bpy.data.actions.new("Blocking | " + name)
    control.use_fake_user = True
    slot = control.slots.new(id_type="OBJECT", name="Control")
    bag = action_ensure_channelbag_for_slot(control, slot)
    curves = {}
    for key, points in channels.items():
        curves[key] = []
        for j in range(len(points[0][1])):
            fc = bag.fcurves.new(data_path='["' + key + '"]', index=j, group_name=key)
            for f, v in points:
                k = fc.keyframe_points.insert(f, v[j])
                k.interpolation = "BEZIER"
                k.handle_left_type = k.handle_right_type = "AUTO_CLAMPED"
            fc.update()
            curves[key].append(fc)

    def data(f):
        return {key: [c.evaluate(f) for c in row] for key, row in curves.items()}

    def solve(f):
        values = data(f)
        y, spin, flip, bank, pitch, twist, lean, gaze, x, z = values["body"]
        hip = V((x, y, z))
        root = rot(Y, spin) @ rot(X, flip) @ rot(Z, bank)
        D = {"Hips": root}
        loc = {"Hips": hip}

        def put(n, q=None):
            p = parent[n]
            D[n] = q or D[p] @ rest[n]
            loc[n] = loc[p] + D[p] @ offset[n]

        for n, k in zip(("Spine02", "Spine01", "Spine"), (0.27, 0.62, 1)):
            put(n, root @ rot(Y, twist * k) @ rot(X, pitch * k) @ rot(Z, lean * k))
        chest = D["Spine"]
        for n, k in [("neck", 0.61), ("Head", 1)]:
            put(
                n,
                chest
                @ rot(Z, -lean * 0.57 * k)
                @ rot(X, -pitch * 0.63 * k)
                @ rot(Y, gaze * k)
                @ world[n],
            )
        grip = loc["Spine"] + chest @ V(values["arm"][:3])
        return values, root, hip, chest, D, loc, put, grip

    def go(f):
        values, root, hip, chest, D, loc, put, g = solve(f)
        _, _, _, az, el, near, reach, roll = values["arm"]
        pole = rot(Y, az) @ rot(X, 90 - el) @ rot(Y, roll)
        axis = pole @ Y
        right = 1.0
        left = values.get("grip", [0])[0]
        length = 2.63 + max(0, near - 2.2)
        tip = g + axis * near
        if name == "q":
            w = values["pin"][0]
            shift = values["travel"][0] * 3.25
            anchor = V((-0.455, 0.009, 0.934 - shift))
            tip = tip.lerp(anchor, w)
            v = tip - g
            near = v.length
            pole = follow(v, Y, pole)
        elif name == "f" and 19 <= f <= 54:
            u = (f - 19) / 35
            g0, g1 = solve(19)[-1], solve(54)[-1]
            fly = g0.lerp(g1, u) + V((-0.19, 1.493, 0.066)) * 4 * u * (1 - u)
            right = 1 - ease(19, 23, f) + ease(50, 54, f)
            tip = fly + axis * near
        elif name == "r":
            # The pole grows from the tip under one hand and becomes a perch.
            w = values["plant"][0]
            a = values["perch"][0]
            if (w or a) and f < 168:
                pin = V((-0.11, 0.007, -0.051))
                on = g.lerp(V((pin.x, 6.13, pin.z)), a)
                near = (pin - on).length
                length = max(2.63, near + mix(0.44, 0.122, a))
                tip = tip.lerp(pin, max(w, a, 1.0 if f >= 43 else 0))
                pole = follow(tip - on, Y, pole)
            if 168 <= f <= 208:
                u = (f - 168) / 40
                u2 = ease(0, 0.38, u)
                length = mix(6.245, 2.63, u2)
                near = mix(5.98, 1.39, u2)
                origin = V((-0.11, 5.987, -0.051)).lerp(solve(208)[-1], u) + V(
                    (-0.721, 1.125, 0.724)
                ) * 4 * u * (1 - u)
                tip = origin + axis * near
            right = 1 - ease(94, 99, f) + ease(204, 208, f)
        # Prevent the heel and blade crossing the stone, including during flourishes.
        axis = pole @ Y
        if right >= 0.999:
            angle = axis.y
            h = max(0.002, g.y - 0.007)
            rise = min(0.999, h / max(0.01, length - near))
            fall = min(0.999, h / max(0.01, near))
            if angle > rise or angle < -fall:
                vy = min(rise, max(-fall, angle))
                pole = follow(
                    norm(plane(axis, Y), Z) * sqrt(1 - vy * vy) + Y * vy, Y, pole
                )
                axis = pole @ Y
            tip = g + axis * near
        seed = g
        for j, (s, side) in enumerate(zip((-1, 1), sides)):
            # Follow the load on the collar bone. Upper arm twist follows the chest.
            upper, lower, hand = [side + n for n in ("Arm", "ForeArm", "Hand")]
            shoulder = side + "Shoulder"
            put(shoulder)
            put(upper)
            free = loc["Spine"] + chest @ V(values["free"])
            target = g if not j else free.lerp(g + axis * reach, left)
            grab = left if j else right
            d = target - loc[upper]
            lead = ease(0.365, 0.567, d.length)
            vec = norm(D[shoulder] @ Y + norm(d, Z) * (0.58 * lead), X * s)
            put(shoulder, follow(vec, Y, D[shoulder]))
            put(upper)
            a, b = offset[lower].length, offset[hand].length
            A = loc[upper]
            bias = chest @ V((s * 0.74, -0.95, -0.78))
            inv, vec = socket[j]
            arm = norm(target - A, Z)

            # Project the knuckles across the shaft. Keep parallel transport
            # near the axial singularity of a fully extended thrust.
            def hand_rot(arm, axis=axis, s=s, j=j, inv=inv, grab=grab):
                across = norm(plane(arm, axis), chest @ X * s)
                if previous[j] is not None:
                    old = norm(plane(previous[j], axis), across)
                    turn = old.rotation_difference(across)
                    across = (
                        Q().slerp(turn, min(1, 0.39 / max(0.001, turn.angle))) @ old
                    )
                wrist = basis(across, axis) @ inv
                return follow(arm, s * X, chest).slerp(wrist, grab), across

            for _ in range(9):
                handQ, across = hand_rot(arm)
                mid, w = two(A, target - handQ @ vec, bias, a, b)
                arm = norm(w - mid, Y)
            if grab > 0.85:
                previous[j] = across
            else:
                previous[j] = None

            # Prevent a roll singularity in the elbow pulling the glove inside
            # out. Transport twist in chest space, preserve the solved reach.
            def transport(n, q, limit):
                local = chest.inverted() @ q
                if n in lastTurns:
                    base = follow(local @ Y, Y, lastTurns[n])
                    angle = base.rotation_difference(local).angle
                    local = base.slerp(
                        local, min(1, limit / max(0.001, min(angle, 2 * pi - angle)))
                    )
                lastTurns[n] = local.copy()
                return chest @ local

            put(
                upper,
                transport(
                    upper, follow(mid - A, world[upper] @ Y, chest) @ world[upper], 0.25
                ),
            )
            neutral = follow(arm, world[lower] @ Y, chest) @ world[lower]
            load = follow(arm, world[lower] @ Y, handQ) @ world[lower]
            put(lower, transport(lower, neutral.slerp(load, grab), 0.41))
            freeQ = D[lower] @ rest[hand] @ rot(X, 8)
            put(hand, freeQ.slerp(handQ @ world[hand], grab))
            handQ = D[hand] @ world[hand].inverted()
            actual = loc[hand] + handQ @ vec
            if j == 0:
                tip += (actual - seed) * right
                g = actual
                if name == "q" and 14 <= f <= 36 or name == "r" and 43 <= f <= 94:
                    pin = anchor if name == "q" else pin
                    pole = follow(pin - g, Y, pole)
                    axis = pole @ Y
                    near = (pin - g).length
                    tip = pin
            for k, digit in enumerate(("Index", "Middle", "Ring", "Pinky", "Thumb")):
                for i in range(3):
                    n = side + "Hand" + digit + str(i + 1)
                    phi = radians([17.3, 39.94, 98][i] if k == 4 else 0)
                    bend = world[n].inverted() @ V((0, s * sin(phi), -s * cos(phi)))
                    put(
                        n,
                        D[parent[n]]
                        @ rest[n]
                        @ rot(bend, curl[j][k][i] * mix(0.12 + 0.04 * k, 1, grab)),
                    )
            up, knee, foot = [side + n for n in ("UpLeg", "Leg", "Foot")]
            put(up)
            px, pz, lift, toe = values["ground"][4 * j : 4 * j + 4]
            ankle = V((px, (0.165 if j else 0.155) + lift, pz))
            if name == "r" and j and 162 <= f <= 171:
                # Carry the lifted ankle with the pelvis during the toe flick.
                ankle.y += max(0, hip.y - 6.91) * ease(162, 165, f)
            air = values["legs"][0]
            thigh, sideways, bend, point = values["legs"][1 + j * 4 : 5 + j * 4]
            base = rot(Y, 180 if name == "q" and f >= 43 else 0)
            start = loc[up]
            kneePos, ank = two(
                start,
                ankle,
                base @ V((s * 0.37, 0, 1)),
                offset[knee].length,
                offset[foot].length,
            )
            leg = base @ rot(Y, s * 13)
            upperQ = follow(kneePos - start, world[up] @ Y, leg) @ world[up]
            lowerQ = follow(ank - kneePos, world[knee] @ Y, leg) @ world[knee]
            thighQ = root @ rot(Z, s * sideways) @ rot(X, -thigh)
            shinQ = thighQ @ rot(X, bend)
            q1 = upperQ.slerp(thighQ @ world[up], air)
            q2 = lowerQ.slerp(shinQ @ world[knee], air)
            q3 = leg @ rot(X, toe)
            q3 = q3.slerp(shinQ @ rot(X, point), air)
            # Re-solve the final ankle trajectory against the toe and heel.
            A = start + q1 @ offset[knee]
            B = A + q2 @ offset[foot]
            low = min((q3 @ v).y for v in soles[j])
            floor = 6.252 if name == "r" and 115 <= f <= 167 else 0
            if B.y + low < floor + 0.003:
                B.y = floor - low + 0.003
                K, F = two(
                    start, B, A - start, offset[knee].length, offset[foot].length
                )
                q1 = follow(K - start, Y, q1)
                q2 = follow(F - K, Y, q2)
            put(up, q1)
            put(knee, q2)
            put(foot, q3 @ world[foot])
        if name == "r" and 95 <= f < 168:
            tip = pin
        return (
            hip,
            D,
            tip,
            pole,
            length,
            near,
            right,
            left,
            values.get("travel", [0])[0],
        )

    previous = [None, None]
    lastTurns = {}
    action = bpy.data.actions.new("Skymeasure | " + name)
    action.use_fake_user = True
    slot = action.slots.new(id_type="OBJECT", name=rig.name)
    bag = action_ensure_channelbag_for_slot(action, slot)
    paths = {}
    prev = {}

    def keyed(n, path, value):
        if path == "rotation_quaternion":
            if n in prev:
                value.make_compatible(prev[n])
            prev[n] = value.copy()
        paths.setdefault((n, path), []).append(tuple(value))

    extra = []
    for f in range(end + 1):
        hip, D, tip, pole, length, near, right, left, travel = go(f)
        if f == 0:
            names = list(D)
        keyed("Hips", "location", rest["Hips"].inverted() @ ((hip - pos["Hips"]) * 100))
        for n in names:
            p = parent[n]
            q = D[p].inverted() @ D[n] if p else D[n]
            keyed(n, "rotation_quaternion", rest[n].inverted() @ q)
        for o in parts:
            n = o.name
            pt = tip if n != "CloudCap" else tip - (pole @ Y) * length
            keyed(n, "location", pt * 100)
            keyed(n, "rotation_quaternion", pole.copy())
        keyed("LacqueredPole", "scale", (1, length, 1))
        extra.append((near, right, left, travel))
    for (n, path), vals in paths.items():
        for i in range(len(vals[0])):
            fc = bag.fcurves.new(
                data_path=bones[n].path_from_id(path), index=i, group_name=n
            )
            fc.keyframe_points.add(end + 1)
            fc.keyframe_points.foreach_set(
                "co", [x for f, v in enumerate(vals) for x in (f, v[i])]
            )
            for k in fc.keyframe_points:
                k.interpolation = "LINEAR"
            fc.update()
    rig.animation_data.action = action
    rig.animation_data.action_slot = slot
    print(name, len(names), end)
    frames = bytearray()

    def quat(q):
        frames.extend(
            struct.pack("<4h", *(round(x * 32767) for x in (q.x, q.y, q.z, q.w)))
        )

    for f in range(end + 1):
        scene.frame_set(f)
        tip = bones["JadePoint"]
        root = conv.inverted() @ bones["Hips"].head * 0.01
        frames.extend(
            struct.pack(
                "<11f",
                *root,
                *(tip.location * 0.01),
                bones["LacqueredPole"].scale.y,
                *extra[f],
            )
        )
        quat(tip.rotation_quaternion)
        for n in names:
            quat((rest[n] @ bones[n].rotation_quaternion).normalized())
    if name == "q":
        table = [round(row[3], 7) for row in extra[:61]]
        Path("src/skymeasure/plant.js").write_text(
            "// Generated by the Blender bake. Forward displacement of the planted vault at 60 Hz.\nexport const crossing = "
            + json.dumps(table)
            + "\n"
        )
    return frames, names


data = bytearray()
clips = {}
for name, (end, channels) in pieces.items():
    frames, names = clip(name, end, channels)
    clips[name] = [len(data), end]
    data.extend(frames)
header = json.dumps({"bones": names, "clips": clips}).encode()
header += b" " * (-len(header) % 4)
Path("public/assets/skymeasure.bin").write_bytes(
    struct.pack("<I", len(header)) + header + data
)
# Keep object-level preview motion separate from local bone samples.
# This also keeps the vault pin stationary in the Blender viewport.
routes = json.loads(subprocess.check_output(["node", "work/skymeasure/preview.mjs"]))
rig.rotation_mode = "XYZ"
for name, (end, _) in pieces.items():
    action = bpy.data.actions["Skymeasure | " + name]
    bag = action_ensure_channelbag_for_slot(action, action.slots[0])
    track = routes.get(name, [(0, 0, 0)] * (end + 1))
    assert len(track) == end + 1
    for k, (key, axis) in enumerate(
        [("location", 0), ("location", 1), ("rotation_euler", 2)]
    ):
        fc = bag.fcurves.new(data_path=key, index=axis, group_name="Preview root")
        fc.keyframe_points.add(end + 1)
        fc.keyframe_points.foreach_set(
            "co", [x for f, v in enumerate(track) for x in (f, v[k])]
        )
        for pt in fc.keyframe_points:
            pt.interpolation = "LINEAR"
        fc.update()
    action.update_tag()
scene.frame_start = 0
scene.frame_end = 318
for f, label in [
    (20, "Windmill"),
    (43, "Stake"),
    (89, "Press to handstand"),
    (146, "Lookout"),
    (168, "Heel flick"),
    (208, "Catch"),
    (225, "Suspend"),
    (260, "Daybreak"),
    (298, "Settle"),
]:
    scene.timeline_markers.new(label, frame=f)
scene.frame_set(146)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        s = area.spaces.active
        s.overlay.show_overlays = False
        s.shading.color_type = "TEXTURE"
        s.region_3d.view_distance = 8
        s.region_3d.view_location = (0, -2.65, 4.4)
        s.region_3d.view_rotation = rot(Z, -125) @ rot(X, 81)
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(
    filepath=os.path.abspath("work/skymeasure/Thien-Xich.blend"), compress=True
)
