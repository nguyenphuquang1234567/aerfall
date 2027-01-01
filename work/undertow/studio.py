"""Run Blender -b --factory-startup -P work/undertow/studio.py from the project root.
Solve in the original bind axes (Y up, metres). Blender's importer keeps these
in bone-local space. All game samples are read back from the evaluated actions.
"""

import json
import os
import struct
import subprocess
import sys
from math import atan2, cos, degrees, radians, sin, sqrt
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.anim_utils import action_ensure_channelbag_for_slot
from mathutils import Matrix as M
from mathutils import Quaternion as Q
from mathutils import Vector as V

sys.path.insert(0, str(Path(__file__).parent))
sys.path.append(str(Path(__file__).parent.parent / "skymeasure"))
from arms import forward, basis as bind_axes, smooth_step
mirror_kit = sys.argv[-1] == "zephyr"
if mirror_kit:
    sys.path.insert(0, str(Path(__file__).parent.parent / "zephyr"))
    from forge_glass import build
    from glass_score import pieces
    style, label = "zephyr", "Thiên Kính"
else:
    from forge import build
    from score import pieces
    style, label = "undertow", "Undertow"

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
rig.name = "Liora • " + (label if mirror_kit else "Hải Táng")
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

# The metal pauldrons are disconnected shells. Weld the UV seams for
# selection only. The glTF importer preserves the original vertex order.
skin = bpy.data.objects["char1"]
sides = ["Right", "Left"]


def plate_vertices():
    verts = skin.data.vertices
    points = [tuple(round(c * 0.01, 5) for c in v.co) for v in verts]
    adjacent = {p: set() for p in points}
    for edge in skin.data.edges:
        i, j = edge.vertices
        a, b = points[i], points[j]
        adjacent[a].add(b)
        adjacent[b].add(a)
    result = {}
    for side, sign in zip(sides, (-1, 1)):
        seed = max(
            (
                p
                for p in points
                if 0.20 < sign * p[0] < 0.25 and abs(p[1]) < 0.08 and p[2] < 1.5
            ),
            key=lambda p: p[2],
        )
        seen, queue = {seed}, [seed]
        while queue:
            p = queue.pop()
            for near in adjacent[p] - seen:
                seen.add(near)
                queue.append(near)
        indices = [i for i, p in enumerate(points) if p in seen]
        assert len(indices) == (764 if sign < 0 else 800), (side, seed, len(indices))
        for group in skin.vertex_groups:
            group.remove(indices)
        skin.vertex_groups.new(name=side + "Guard").add(indices, 1.0, "REPLACE")
        result[side + "Guard"] = indices
    return result


plates = plate_vertices()


def fit_sleeve():
    """Keep the sword sleeve under its shell while the elbow rolls freely."""
    groups = skin.vertex_groups
    upper = groups["RightArm"].index
    guard = groups["RightGuard"].index
    start = pos["RightArm"]
    axis = (pos["RightForeArm"] - start).normalized()
    changed = {}
    for vertex in skin.data.vertices:
        weights = {g.group: g.weight for g in vertex.groups if g.weight}
        if upper not in weights:
            continue
        point = conv.inverted() @ vertex.co * 0.01
        distance = (point - start).dot(axis)
        # Four small loose pieces hang from the front edge. Keep the stud
        # rigid on the plate, releasing the braid toward the jacket below.
        braid = (
            -0.177 < point.x < -0.131
            and 0.056 < point.z < 0.088
            and 1.22 < point.y < 1.412
        )
        if not braid and not 0 <= distance < 0.19:
            continue
        # The sleeve turns with the shell at the shoulder. Fade back onto
        # the arm before the elbow without moving the clavicle seam.
        moved = weights[upper] * (1 - ease(0.065, 0.19, distance))
        weights[upper] -= moved
        weights[guard] = moved
        if braid:
            anchor = ease(1.33, 1.36, point.y)
            weights = {k: w * (1 - anchor) for k, w in weights.items()}
            weights[guard] += anchor
        strongest = sorted(weights, key=weights.get, reverse=True)[:4]
        keep = [k for k in strongest if weights[k] > 0.001]
        total = sum(weights[k] for k in keep)
        for k in weights:
            if k not in keep:
                groups[k].remove([vertex.index])
        row = {}
        for k in keep:
            w = weights[k] / total
            groups[k].add([vertex.index], w, "REPLACE")
            row[groups[k].name] = w
        changed[vertex.index] = row
    return changed


sleeve = {} if mirror_kit else fit_sleeve()
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
for side in sides:
    arm = rig.data.edit_bones[side + "Arm"]
    guard = rig.data.edit_bones.new(side + "Guard")
    guard.head, guard.tail, guard.roll = arm.head.copy(), arm.tail.copy(), arm.roll
    guard.parent = arm.parent
bpy.ops.object.mode_set(mode="OBJECT")
for side in sides:
    n = side + "Guard"
    src = side + "Arm"
    parent[n], offset[n], rest[n] = parent[src], offset[src], rest[src]
parts = build()
for name in (("Aster",) if mirror_kit else ("Siren", "Matchlock", "Leviathan")):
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
if not mirror_kit:
    # The angled winding leaves less room under the index and more under
    # the little finger. Close the last two fingers from the large knuckles.
    curl[0] = [[20, 22, 37], [50, 26, 56], [56, 24, 47], [62, 35, 44], [33, 17, 25]]
    fan = (-6, -4, -3, -3, -4)


def two(start, end, bias, a, b):
    d = end - start
    l = min(max(d.length, abs(a - b) + 0.0001), a + b - 0.0001)
    u = norm(d, Z)
    h = (a * a + l * l - b * b) / 2 / l
    elbow = start + h * u + sqrt(max(0, a * a - h * h)) * norm(plane(bias, u), X)
    return elbow, start + l * u


soles = [[], []]
for vert in skin.data.vertices:
    v = conv.inverted() @ vert.co * 0.01
    if v.y < 0.21:
        j = int(v.x > 0)
        soles[j].append(v - pos[sides[j] + "Foot"])
print("Boot samples", len(soles[0]), len(soles[1]))


# Use the actual toe and heel of each boot as the pivot for rolling off
# the ground. Rotating about the ankle would push the toe through the floor.
pivots = [
    [min(points, key=lambda v: (rot(X, pitch) @ v).y) for pitch in (-9, 24)]
    for points in soles
]


def footprint(name, f, values, j):
    x, z, lift, pitch, yaw, free = values[("right", "left")[j]]
    # During the ride the contact space is the top cap of the near fluke.
    floor = 0
    if not mirror_kit and name == "r" and 76 <= f <= 139:
        floor = 5.964 + 5.6 * (1 - ease(40, 83, f)) + 0.17 * ease(127, 136, f)
    flat = rot(Y, yaw)
    pose = flat @ rot(X, pitch)
    pivot = pivots[j][int(pitch >= 0)]
    ankle = V((x, 0, z)) + flat @ pivot - pose @ pivot
    level = floor + 0.002 + lift
    ankle.y = level - min((pose @ v).y for v in soles[j])
    return ankle, pose, level, free


routes = json.loads(subprocess.check_output(["node", f"work/{style}/routes.mjs"]))
if not mirror_kit:
    mount, centre = socket[0]
    socket[0] = (rot(Z, -routes["sirenCant"]) @ mount, centre)
guard_pose = [None, None]
# On a chained draw, solve the next sleeve from the preceding cut's
# actual joint angles. Pinning both ends to idle undoes the raised blade.
link_pose = {}
links = {"a": ("b", 26)}
if mirror_kit:
    links["b"] = ("c", 38)


def fair_swing(states):
    """Round the IK / free-leg handoff without moving a planted sole."""
    # Smooth in each joint's parent frame, so a somersault or a turning
    # cut cannot pull the leg around the long way. Read every key from
    # an immutable pass, including those on the far side of the apex.
    for j, side in enumerate(sides):
        up, knee, foot = [side + n for n in ("UpLeg", "Leg", "Foot")]
        leg = ("right", "left")[j]
        keys = []
        for _, root, _, _, D, *_ in states:
            keys.append(
                (
                    root.inverted() @ D[up],
                    D[up].inverted() @ D[knee],
                    D[knee].inverted() @ D[foot],
                )
            )
        for f, (v, root, _, _, D, loc, put, _) in enumerate(states):
            if not v[leg][2]:
                continue
            # Preserve the last key on approach. A broad filter on the
            # first and last lifted frames would erase the heel strike.
            weight = ease(0.02, 0.112, v[leg][2])
            if not weight:
                continue

            def smooth(i):
                q = keys[f][i]
                tangent = V()
                for step, scale in enumerate((0.218, 0.101, 0.028, 0.004), 1):
                    for k in (max(0, f - step), min(len(keys) - 1, f + step)):
                        delta = q.inverted() @ keys[k][i]
                        if delta.w < 0:
                            delta.negate()
                        tangent += delta.to_exponential_map() * scale
                return q @ Q(tangent * weight)

            thigh = root @ smooth(0)
            shin = thigh @ smooth(1)
            shoe = shin @ smooth(2)
            top = loc[up]
            joint = top + thigh @ offset[knee]
            ankle = joint + shin @ offset[foot]
            # Respect both the floor and the moving cap of the anchor.
            level = v["plants"][j][2]
            flat = shoe @ world[foot].inverted()
            low = level - min((flat @ p).y for p in soles[j])
            if ankle.y < low:
                ankle.y = low
                joint, ankle = two(
                    top, ankle, joint - top, offset[knee].length, offset[foot].length
                )
                thigh = follow(joint - top, Y, thigh)
                shin = follow(ankle - joint, Y, shin)
            put(up, thigh)
            put(knee, shin)
            put(foot, shoe)


def clip(name, end, channels, shots, cuts):
    is_run = name == "run"
    # Aster's hinged tips sweep well beyond the grip when the fan opens.
    # Use the same envelope for the wrist solve and the opposing forearm.
    vanes = []
    if mirror_kit and name not in ("idle", "run", "dash"):
        vanes = [
            (sign * x, y, radius)
            for sign in (-1, 1)
            for x, y, radius in (
                (.208, .067, .085), (.292, .074, .079), (.291, .204, .079),
                (.276, .329, .087), (.199, .264, .083),
            )
        ]
    if is_run:
        assert len(routes["source"]) == end + 1

    # Sparse artist controls live in the blend as editable F-curves on a separate action.
    if channels:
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
        if is_run:
            src = routes["source"][f % end]
            hip = V(src["hip"]) * 0.01
            root = Q(src["rotation"]["Hips"])
        else:
            y, spin, flip, bank, pitch, twist, lean, gaze, x, z = values["body"]
            root = rot(Y, spin) @ rot(X, flip) @ rot(Z, bank)
            hip = V((x, y, z))
            # Limit pelvis height to the reach of the supporting leg before
            # solving spine, hands and props. Leave a little bend at full extension.
            values["plants"] = [footprint(name, f, values, j) for j in range(2)]
            for j, side in enumerate(sides):
                ankle, _, _, free = values["plants"][j]
                if free >= 0.999:
                    continue
                shift = root @ offset[side + "UpLeg"]
                delta = ankle - (hip + shift)
                reach = (
                    offset[side + "Leg"].length + offset[side + "Foot"].length - 0.008
                )
                limit = (
                    ankle.y
                    - shift.y
                    + sqrt(max(0, reach * reach - delta.x**2 - delta.z**2))
                )
                # Smooth the last few cm to avoid knee pops at maximum extension.
                d = max(0, hip.y - limit + 0.038)
                hip.y -= (1 - free) ** 2 * (d * d / 0.152 if d < 0.076 else d - 0.038)
        D = {"Hips": root}
        loc = {"Hips": hip}

        def put(n, q=None):
            p = parent[n]
            D[n] = q or D[p] @ rest[n]
            loc[n] = loc[p] + D[p] @ offset[n]

        # Solve the legs first. A knee drawn up in a tuck can occupy the
        # very same space as a glove following through after a low cut.
        for j, (s, side) in enumerate(zip((-1, 1), sides)):
            up, knee, foot = [side + n for n in ("UpLeg", "Leg", "Foot")]
            if is_run:
                for n in (up, knee, foot):
                    put(n, D[parent[n]] @ Q(src["rotation"][n]))
                shoe = D[foot] @ world[foot].inverted()
                clearance = loc[foot].y + min((shoe @ v).y for v in soles[j])
                forward_axis = shoe @ Z
                pitch = degrees(atan2(-forward_axis.y, forward_axis.z))
                values[("right", "left")[j]] = (0, 0, max(0, clearance), pitch)
                continue
            put(up)
            ankle, plant, level, air = values["plants"][j]
            start = loc[up]
            # Keep the knee pointing over the instep even after a full turn.
            heading = (values["body"][1] + 180) % 360 - 180
            guide = rot(Y, s * 20 + 0.31 * heading)
            K, B = two(
                start, ankle, guide @ Z, offset[knee].length, offset[foot].length
            )
            q1 = follow(K - start, Y, guide @ world[up])
            q2 = follow(B - K, Y, guide @ world[knee])
            q3 = plant
            if air:
                # Mix knee and ankle in their parent's frame. Interpolating
                # the two ankle positions through a tuck can collapse the
                # knee plane and force a half-turn within a single frame.
                thigh, sideway, bend, point = values["legs"][1 + j * 4 : 5 + j * 4]
                femur = root @ rot(Z, s * sideway) @ rot(X, -thigh)
                tibia = femur @ rot(X, bend)
                upper = femur @ world[up]
                lower = tibia @ world[knee]
                ankle_fk = tibia @ rot(X, point)
                joint = (q1.inverted() @ q2).slerp(upper.inverted() @ lower, air)
                shoe = (q2.inverted() @ q3).slerp(lower.inverted() @ ankle_fk, air)
                q1 = q1.slerp(upper, air)
                q2 = q1 @ joint
                q3 = q2 @ shoe
                K = start + q1 @ offset[knee]
                B = K + q2 @ offset[foot]
                low = level - min((q3 @ v).y for v in soles[j])
                if B.y < low:
                    B.y = low
                    K, B = two(
                        start, B, K - start, offset[knee].length, offset[foot].length
                    )
                    q1 = follow(K - start, Y, q1)
                    q2 = follow(B - K, Y, q2)
            put(up, q1)
            put(knee, q2)
            put(foot, q3 @ world[foot])

        if is_run:
            # The original rotations are already in this rig's local axes.
            # Keep the hierarchy order of the combat score for the binary.
            def source(n):
                put(n, D[parent[n]] @ Q(src["rotation"][n]))

            for n in ("Spine02", "Spine01", "Spine", "neck", "Head"):
                source(n)
            for side in sides:
                for part in ("Shoulder", "Arm", "ForeArm", "Hand"):
                    source(side + part)
            # Transfer the actual stride to two loaded arms. Use the elbow to
            # drive the cutlass, then let the longer lever trail the shoulder.
            chest = D["Spine"]

            def swing(side):
                return chest.inverted() @ (loc[side] - loc["Spine"])

            arm = swing("RightForeArm")
            wrist = swing("RightHand")
            reach = clamp((arm.z + 0.22) / 0.25)
            values["arm"] = (
                -0.385 + 0.042 * reach,
                -0.275 + 0.5 * (wrist.y + 0.19),
                -0.313 + 0.433 * reach,
                -159 + 23 * reach,
                -19 - 14 * reach,
            )
            grip = loc["Spine"] + chest @ V(values["arm"][:3])
            # Barrel down on the backswing, then bring the pistol forward
            # below the line of sight. Keep the elbow out past the belt.
            fore = swing("LeftForeArm")
            palm = swing("LeftHand")
            drive = clamp((fore.z + 0.18) / 0.25)
            fold = clamp((palm.y + 0.28) / 0.33)
            values["free"] = [
                -49 + 68 * drive,
                -54 - 13 * drive,
                18 - 42 * fold,
                34 + 31 * fold + 19 * drive,
                -21 - 12 * drive,
                1,
                -3 + 9 * fold,
            ]
            return values, root, hip, chest, D, loc, put, grip
        # Offset the ribs relative to the pelvis. Keep the intentional
        # revolutions on the root. Only the local bends drag on a stop.
        torso = curves["body"]
        fade = ease(0, 4, min(f, end - f))
        for n, k in zip(("Spine02", "Spine01", "Spine"), (0.24, 0.59, 1)):
            delay = fade * k
            pitch = torso[4].evaluate(f - 0.92 * delay) * k
            twist = torso[5].evaluate(f - 0.68 * delay) * k
            lean = torso[6].evaluate(f - 1.11 * delay) * k
            put(n, root @ rot(Y, twist) @ rot(X, pitch) @ rot(Z, lean))
        # Spot the next target before the shoulders finish turning.
        gaze = torso[7].evaluate(f + 1.32 * fade)
        look = max(-19, min(19, 0.57 * (torso[1].evaluate(f + 1.1) - spin))) * fade
        gaze = max(-60, min(60, gaze + look))
        chest = D["Spine"]
        for n, k in [("neck", 0.61), ("Head", 1)]:
            put(
                n,
                chest
                @ rot(Z, (-lean * 0.58 - bank * 0.44) * k)
                @ rot(X, -pitch * 0.76 * k)
                @ rot(Y, gaze * k)
                @ world[n],
            )
        grip = loc["Spine"] + chest @ V(values["arm"][:3])
        return values, root, hip, chest, D, loc, put, grip

    # Pad both ends for a continuous wrist path across the seam.
    pad = 14 if name in ("run", "idle") else 0
    states = [solve(f % end if pad else f) for f in range(-pad, end + 1 + pad)]
    if not is_run:
        fair_swing(states)
    count = len(states)
    for j, (side, sign) in enumerate(zip(sides, (-1, 1))):
        upper, lower, hand = [side + t for t in ("Arm", "ForeArm", "Hand")]
        mirror = M.Diagonal((sign, 1, 1))
        bind = [
            np.array(mirror @ (pos[b] - pos[a]))
            for a, b in ((upper, lower), (lower, hand), (hand, hand + "Middle1"))
        ]
        neutral = [bind_axes(b) for b in bind]
        palm = neutral[2].T @ np.array(mirror @ socket[j][1])
        weapon = neutral[2].T @ np.array(mirror @ socket[j][0].inverted().to_matrix())
        barrel = weapon[:, 0 if j else 1]
        # In the prop's own axes. The knuckle bow sticks out 13 cm and
        # the entire pistol barrel rides above its grip, not through it.
        samples = (
            [
                (0, 0, 0.073),
                (-0.07, 0.134, 0.081),
                (0.075, 0.12, 0.076),
                (0.213, 0.111, 0.065),
                (0.354, 0.111, 0.069),
                (0.4, 0.032, 0.045),
            ]
            if j
            else [
                (0, 0, 0.075),
                (0, -0.105, 0.036),
                (0.122, 0, 0.042),
                (-0.103, 0.152, 0.073),
                (0.114, 0.156, 0.082),
                (-0.045, 0.34, 0.11),
                (-0.04, 0.55, 0.101),
                (0, 0.76, 0.11),
            ]
        )
        if mirror_kit:
            samples = [(0, 0, .081)] if j else [
                (0, 0, .073), (0, -.183, .063), (-.14, .15, .066), (.14, .15, .066),
                (-.207, .259, .096), (.207, .259, .096), (0, .45, .11), (0, .79, .1),
                *vanes,
            ]
        landmarks = weapon @ np.array([p[:2] + (0,) for p in samples]).T
        radii = np.array([0.058, 0.053, 0.052] + [p[2] for p in samples])
        lengths = [np.linalg.norm(d) for d in bind]
        targets = []
        axes = []
        frames = []
        obstacles = []
        raw = []
        opposite = []
        shoulder_height = []
        vertical = []
        # Check the hooked tip and cutting edge in stage space, including
        # the end of a dash when the hips absorb the landing.
        ground = (
            [(0.39, 0.111), (0.425, 0.018), (0, -0.115)]
            if j
            else [
                (0.173, 1.34),
                (0.032, 1.205),
                (0.131, 1.20),
                (-0.082, 1.02),
                (0.096, 1.02),
                (-0.099, 0.79),
                (0.058, 0.79),
                (0, 0.44),
                (0, -0.123),
            ]
        )
        if mirror_kit:
            ground = [(0,0)] if j else [(0,1.346),(-.32,.25),(.32,.25),(-.24,.45),(.24,.45),(0,-.2)]
        bottom = weapon @ np.array([(x, y, 0) for x, y in ground]).T
        weights = np.zeros(count)
        for f, (v, root, hip, chest, D, loc, put, g) in enumerate(states):
            if not is_run:
                put(side + "Shoulder")
            direction = rot(Y, v["arm"][3]) @ rot(X, -v["arm"][4]) @ Z
            if j:
                raw.append(v["free"])
                for mark, az, el in shots:
                    # On the draw cut the pistol passes behind the steel.
                    # Let the elbow clear before the barrel starts tracking.
                    lead = 3.5 if name == "a" and f < mark else 6.4
                    w = 1 - ease(0.65, lead, abs(f - mark))
                    if w > weights[f]:
                        weights[f] = w
                        # Keep the barrel exact at ignition. The stock kicks first,
                        # then the elbow folds and the shoulder receives the shot.
                        kick = ease(0, 2, f - mark) - ease(2, 6, f - mark)
                        recoil = kick * (5 if el > 50 else 19)
                        direction = (
                            rot(Y, az + 0.17 * recoil) @ rot(X, -el - recoil) @ Z
                        )
                        raw[-1][3] += 0.84 * recoil
            else:
                for mark in cuts:
                    weights[f] = max(weights[f], 1 - ease(1, 6, abs(f - mark)))
            put(upper)
            clav = side + "Shoulder"
            rise = norm(direction if j else g - loc[upper], Z)
            pull = 0.36 * (
                weights[f] if j else ease(0.34, 0.51, (g - loc[upper]).length)
            )
            if not is_run:
                put(clav, follow(D[clav] @ Y + rise * pull, Y, D[clav]))
            put(upper)
            fr = mirror @ chest.inverted().to_matrix()
            shoulder_height.append(loc[upper].y)
            vertical.append(fr @ Y)
            frames.append(fr)
            targets.append(fr @ (g - loc[upper]))
            axes.append(fr @ direction)
            if j:
                sword = D["RightHand"] @ world["RightHand"].inverted()
                anchor = loc["RightHand"] + sword @ socket[0][1]
                hilt = sword @ socket[0][0].inverted()
                opposite.append(
                    [
                        fr @ (c - loc[upper])
                        for c in (
                            loc["RightForeArm"],
                            loc["RightHand"],
                            anchor,
                            anchor + hilt @ V((0.116, 0.031, 0)),
                            anchor + hilt @ V((0, 0.145, 0)),
                            *(
                                anchor + hilt @ V((-0.026, y, 0))
                                for y in (0.304, 0.493, 0.681, 0.87)
                            ),
                            *(anchor + hilt @ V((x, y, 0)) for x, y, _ in vanes),
                        )
                    ]
                )
            body = [
                loc[n] for n in ("Head", "neck", "Spine", "Spine01", "Spine02", "Hips")
            ]
            body.append(
                loc["Head"]
                + (D["Head"] @ world["Head"].inverted()) @ V((0, 0.119, 0.018))
            )
            for limb in sides:
                joint, knee, shoe = [loc[limb + t] for t in ("UpLeg", "Leg", "Foot")]
                body.extend(
                    [joint, mix(joint, knee, 0.47), knee, mix(knee, shoe, 0.33)]
                )
                if vanes:
                    body.extend([mix(knee, shoe, .69), shoe])
            obstacles.append([fr @ (c - loc[upper]) for c in body])
        targets, axes, obs = map(np.array, (targets, axes, obstacles))
        w = weights[:, None]
        guide = (
            np.deg2rad(raw)
            if j
            else np.tile(
                np.deg2rad(
                    [-15, -55, -86, 22, -66, -5, -4]
                    if is_run
                    else [9, -44, -32, 67, 5, 0, 0]
                ),
                (count, 1),
            )
        )
        # Guide the sword arm in the rib cage frame. The elbow can open
        # while the ribs turn, even with the point behind the shoulder.
        sword_arm = mirror_kit and not j
        siren = not mirror_kit and not j
        if not j:
            channel = "sword_arm" if mirror_kit else "swing"
            line = np.array([v.get(channel, (0,) * 6) for v, *_ in states])
            lead = line[:, :1]
            arm_angles = np.deg2rad(line[:, 1:])
            guide[:, :5] += lead * (arm_angles - guide[:, :5])
            guide[:, 5:] = 0
        if siren:
            # Aim the honed edge along the swing. Take the tangent in
            # stage space so it includes the rotation of the torso.
            local = np.array(frames)
            tangent = np.gradient(np.einsum("nji,nj->ni", local, axes), axis=0)
            tangent /= np.maximum(1e-5, np.linalg.norm(tangent, axis=1, keepdims=True))
            edge_axis = np.einsum("nij,nj->ni", local, tangent)
        # Fit the entire sleeve and guard, not just a centreline through
        # the steel. The receiving arm also sees the solved sword sweep.
        vertical = np.array(vertical)
        shoulder_height = np.array(shoulder_height)[:, None]
        bounds = np.array(
            [0.178, 0.103, 0.137, 0.142, 0.125, 0.187, 0.173]
            + ([0.143, 0.134, 0.107, 0.085] + ([.082, .084] if vanes else [])) * 2
        )
        margins = radii[:, None] + bounds[None, :]
        opposite = np.array(opposite)
        other = radii[:, None] + np.array(
            [0.065, 0.057, 0.072, 0.038, 0.113, 0.114, 0.102, 0.104, 0.103]
            + [r for _, _, r in vanes]
        )

        def penetrate(points, centres, allowed):
            delta = points[:, :, None, :] - centres[:, None, :, :]
            distance = np.sqrt(np.einsum("...i,...i->...", delta, delta) + 1e-12)
            return np.maximum(0, allowed - distance).reshape(count, -1)

        x = guide.copy()
        entrance = link_pose.get((name, j), guard_pose[j])
        lo = np.deg2rad([-76, -109, -103, 8, -76, -23, -26])
        hi = np.deg2rad([121, 113, 77, 121, 61, 24, 26])
        if sword_arm:
            lo[5:] = np.deg2rad(-8)
            hi[5:] = np.deg2rad(8)
        if siren:
            lo[5:] = np.deg2rad(-6)
            hi[5:] = np.deg2rad(6)

        def loss(q):
            U, F, H = forward(q)
            elbow = lengths[0] * U[:, :, 0]
            cuff = elbow + lengths[1] * F[:, :, 0]
            centre = cuff + H @ palm
            probes = np.concatenate(
                [
                    np.stack([elbow, 0.5 * (elbow + cuff), cuff], axis=1),
                    centre[:, None] + (H @ landmarks).transpose(0, 2, 1),
                ],
                axis=1,
            )
            rim = centre[:, :, None] + H @ bottom
            gap = shoulder_height + np.einsum("ijk,ij->ik", rim, vertical)
            costume = penetrate(probes, obs, margins)
            other_arm = (
                penetrate(probes, opposite, other) if j else np.zeros((count, 0))
            )
            # The elbow is free to cross in front of the chest on a backhand,
            # but it must stay outside the ribs as it drops behind the hip.
            out = elbow - obs[:, 2]
            lateral = np.maximum(
                0,
                (0.211 if is_run else 0.221)
                - out[:, 0]
                - 6 * np.maximum(0, out[:, 2] - 0.089) ** 2,
            )

            axis = H @ barrel
            to = obs[:, :6] - centre[:, None]
            d = (
                (to * axis[:, None])
                .sum(axis=2, keepdims=True)
                .clip(-0.12, 0.41 if j else 1.31)
            )
            sep = np.linalg.norm(to - d * axis[:, None], axis=2)
            edge = np.maximum(
                0, np.array([0.21, 0.154, 0.178, 0.192, 0.175, 0.213]) - sep
            )
            wrist = np.maximum(0, np.linalg.norm(q[:, 5:], axis=1) - 0.389)
            elbowBack = np.maximum(0, (-0.182 if is_run else -0.152) - elbow[:, 2])
            bias = np.array([1, 1, 0.65, 0.82, 0.82, 2, 2])
            rest = (
                (q - guide)
                * bias
                * ((8 * (1 - w) + 2.5) if j else 1.6 if is_run else 0.77)
            )
            direction_weight = w * 38 if j else (7.2 if is_run else 4.15 + 17 * w)
            contact = (centre - targets) * (0 if j else 35 if is_run else 29 + 7 * w)
            if siren:
                # The blade carries its weight past contact. Ease off the
                # grip target so the hand doesn't fold back to the chest.
                contact *= 1 - 0.81 * lead
                direction_weight *= 1 - 0.69 * lead * (1 - w)
                steer = np.array([10, 10, 3.8, 18, 4.6]) * (q[:, :5] - arm_angles)
                steer[:, :2] *= 1 - 0.56 * w
                rest[:, :5] += lead * steer
                rest[:, 5:] = q[:, 5:] * 14
                wrist = np.maximum(
                    0, np.linalg.norm(q[:, 5:], axis=1) - np.deg2rad(4 + weights)
                ) * 4
                rest = np.column_stack((rest, (H @ weapon[:, 0] - edge_axis) * 9 * w**2))
            if sword_arm:
                # Free the point on the windup. Bring the aim back for
                # contact and allow a small wrist break only at release.
                direction_weight = direction_weight * (1 - 0.88 * lead)
                contact *= 1 - 0.91 * lead
                rest[:, :5] += lead * np.array([12, 12, 4, 15, 5]) * (
                    q[:, :5] - arm_angles
                )
                rest[:, 5:] = q[:, 5:] * (10 - 3 * w)
                wrist = np.maximum(
                    0, np.linalg.norm(q[:, 5:], axis=1) - np.deg2rad(5 + 3 * weights)
                ) * 3.2
            error = (axis - axes) * direction_weight
            ends = np.zeros_like(q)
            if guard_pose[j] is not None and not is_run:
                ends[0] = (q[0] - entrance) * 80
                ends[-1] = (q[-1] - guard_pose[j]) * 80
            return np.column_stack(
                [
                    error,
                    contact,
                    np.maximum(0, 0.084 - gap) * 98,
                    edge * 65,
                    lateral * 104,
                    costume * 183,
                    other_arm * 159,
                    wrist * 24,
                    elbowBack * 95,
                    rest,
                    ends,
                    (q - q.clip(lo, hi)) * 29,
                ]
            )

        for iteration in range(32):
            res = loss(x)
            jac = np.stack(
                [(loss(x + d) - res) * 1e5 for d in np.eye(7) * 1e-5], axis=2
            )
            change = smooth_step(x, res, jac, 1.7, 7, 26)
            x += change * min(0.67, 0.39 / max(0.01, abs(change).max()))
            if abs(change).max() < 0.00003:
                break
        x = x.clip(lo, hi)
        if pad:
            x[[pad, pad + end]] = 0.5 * (x[pad] + x[pad + end])
            if name == "idle":
                guard_pose[j] = x[pad].copy()
        else:
            x[0], x[-1] = entrance, guard_pose[j]
        if name in links:
            following, frame = links[name]
            link_pose[following, j] = x[frame].copy()
        results = [R @ B.T for R, B in zip(forward(x), neutral)]
        for f, (_, root, hip, chest, D, loc, put, g) in enumerate(states):
            for n, track in zip((upper, lower, hand), results):
                delta = frames[f].transposed() @ M(track[f]) @ mirror
                put(n, delta.to_quaternion() @ world[n])
    states = states[pad : pad + end + 1]

    def go(f):
        values, root, hip, chest, D, loc, put, _ = states[f]
        for j, (s, side) in enumerate(zip((-1, 1), sides)):
            hand = side + "Hand"
            grip = D[hand] @ world[hand].inverted()
            loc["Matchlock" if j else "Siren"] = loc[hand] + grip @ socket[j][1]
            loc[side + "Pose"] = grip @ socket[j][0].inverted()
            guard = side + "Guard"
            neutral = D[side + "Shoulder"] @ rest[guard]
            lifted = follow(D[side + "Arm"] @ Y, Y, neutral)
            if not mirror_kit and side == "Right":
                # Carry the whole swing, but only a fifth of the axial twist.
                # The sword wrist can turn over without tipping the cap off.
                put(guard, lifted.slerp(D["RightArm"], 0.2))
            else:
                put(guard, neutral.slerp(lifted, 0.54))
            # Retain the same hilt centres. Tighten the last two fingers
            # before the cut and take up the trigger travel before ignition.
            pressure = max((1 - ease(1, 6, abs(f - t + 1)) for t in cuts), default=0)
            trigger = max(
                (1 - ease(0.5, 3.5, abs(f - t)) for t, _, _ in shots), default=0
            )
            for k, digit in enumerate(("Index", "Middle", "Ring", "Pinky", "Thumb")):
                squeeze = 1
                if j and k == 0:
                    squeeze = 0.67 + 0.18 * trigger
                elif not j and k in (2, 3):
                    squeeze = 0.956 + 0.054 * pressure
                if mirror_kit and j:
                    squeeze = values.get("grasp", [.22])[0] * (.68 + .11 * k)
                for i in range(3):
                    n = side + "Hand" + digit + str(i + 1)
                    phi = radians([17.3, 39.94, 98][i] if k == 4 else 0)
                    bend = world[n].inverted() @ V((0, s * sin(phi), -s * cos(phi)))
                    close = rot(bend, curl[j][k][i] * squeeze)
                    if not mirror_kit and not j and not i:
                        close = rot(world[n].inverted() @ Y, fan[k]) @ close
                    put(n, D[parent[n]] @ rest[n] @ close)
        size = 0.00001
        posA = V((0, 0, 0))
        orient = Q()
        if not mirror_kit and name == "r":
            size = max(size, ease(40, 76, f) * (1 - ease(204, 221, f)))
            height = 4.18 + 5.6 * (1 - ease(40, 83, f)) + 0.17 * ease(127, 136, f)
            height -= 4.98 * ease(141, 164, f) ** 1.65
            height += 0.19 * ease(165, 172, f) - 0.19 * ease(173, 184, f)
            y = 90 - 32 * (1 - ease(45, 84, f))
            bank = (
                21 * (1 - ease(50, 84, f))
                - 19 * ease(133, 157, f)
                + 9 * ease(164, 174, f)
            )
            orient = rot(Y, y) @ rot(Z, bank)
            posA = V((0, height, routes[name][f][1]))
        return hip, D, loc, posA, orient, size

    action = bpy.data.actions.new(label + " | " + name)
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

    for f in range(end + 1):
        hip, D, loc, base, orient, size = go(f)
        names = list(D)
        keyed("Hips", "location", rest["Hips"].inverted() @ ((hip - pos["Hips"]) * 100))
        for n in names:
            p = parent[n]
            q = D[p].inverted() @ D[n] if p else D[n]
            keyed(n, "rotation_quaternion", rest[n].inverted() @ q)
        if mirror_kit:
            keyed("Aster", "location", loc["Siren"] * 100)
            keyed("Aster", "rotation_quaternion", loc["RightPose"].copy())
            continue
        for n, k in (("Siren", "RightPose"), ("Matchlock", "LeftPose")):
            keyed(n, "location", loc[n] * 100)
            keyed(n, "rotation_quaternion", loc[k].copy())
        keyed("Leviathan", "location", base * 100)
        keyed("Leviathan", "rotation_quaternion", orient)
        keyed("Leviathan", "scale", (size,) * 3)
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
        tip = bones["Aster" if mirror_kit else "Leviathan"]
        root = conv.inverted() @ bones["Hips"].head * 0.01
        frames.extend(
            struct.pack(
                "<11f",
                *root,
                *(tip.location * 0.01),
                tip.scale.y,
                *(states[f][0][leg][2] for leg in ("right", "left")),
                *(states[f][0][leg][3] for leg in ("right", "left")),
            )
        )
        quat(tip.rotation_quaternion)
        for n in names:
            quat((rest[n] @ bones[n].rotation_quaternion).normalized())
    return frames, names


data = bytearray()
clips = {}
for name, (end, channels, shots, cuts) in pieces.items():
    frames, tracks = clip(name, end, channels, shots, cuts)
    if not clips:
        names = tracks
    assert tracks == names, f"Unexpected bone order in {name}"
    clips[name] = [len(data), end]
    data.extend(frames)
metadata = {"bones": names, "clips": clips, "plates": plates}
if sleeve:
    # Store only the fitted vertices. Use action indices since Blender and
    # the glTF skeleton number their joints differently.
    metadata["sleeve"] = [
        [i, *[v for n, w in row.items() for v in (names.index(n), round(w * 65535))]]
        for i, row in sleeve.items()
    ]
header = json.dumps(metadata).encode()
header += b" " * (-len(header) % 4)
Path(f"public/assets/{style}.bin").write_bytes(
    struct.pack("<I", len(header)) + header + data
)
# Keep object-level preview motion separate from local bone samples.
# This also keeps the anchor stationary in the Blender viewport.

rig.rotation_mode = "XYZ"
for name, (end, *_) in pieces.items():
    action = bpy.data.actions[label + " | " + name]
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

scene.frame_end = pieces["r"][0]
for f, marker in ([
    (16, "Draw"), (40, "Submerge"), (86, "Lift"),
    (114, "Open sky"), (164, "Converge"), (202, "Suspension"),
    (208, "Cut"), (244, "Refraction"), (299, "Rest")
] if mirror_kit else [
    (24, "Pierce"),
    (41, "Cast off"),
    (83, "Foot on fluke"),
    (131, "Sever cable"),
    (154, "Reef"),
    (164, "Strike bottom"),
    (179, "Land"),
    (204, "Powder flash"),
]):
    scene.timeline_markers.new(marker, frame=f)
scene.frame_set(110)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        s = area.spaces.active
        s.overlay.show_overlays = False
        s.shading.type = "MATERIAL"
        s.region_3d.view_distance = 10.5
        s.region_3d.view_location = (0, -3.4, 4.15) if mirror_kit else (0, 0, 7.25)
        s.region_3d.view_rotation = rot(Z, -78) @ rot(X, 81)
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(
    filepath=os.path.abspath("work/zephyr/Thien-Kinh.blend" if mirror_kit else "work/undertow/Hai-Tang.blend"), compress=True
)
