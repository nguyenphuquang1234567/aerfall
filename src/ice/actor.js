import * as T from 'three'
import { portrait } from './portrait'
import { smooth as s } from '../combat'
const { sin, exp, max, PI } = Math
export const gate = (t, a, b, c, d) => s(a, b, t) - s(c, d, t)
export function queen(scene, model, mask = false) {
  const root = new T.Group(),
    body = model.scene
  root.name = 'Ice Queen'
  body.scale.setScalar(1.32)
  root.add(body)
  scene.add(root)
  const palmPlane = new T.Vector2()
  const express = portrait(body, mask, palmPlane)
  // Resample the fitted skin and the baked sleeves and hair before *every* pose.
  // Never accumulate changes in a frozen frame or change the bind lengths to reach a target.
  const clip = model.animations[0]
  const tracks = clip.tracks.map((track) => {
    const [name, field] = track.name.split('.')
    return { prop: body.getObjectByName(name)[field], curve: track.createInterpolant() }
  })
  const parent = new T.Quaternion(),
    q = new T.Quaternion(),
    e = new T.Euler()
  const bones = {}
  body.traverse((o) => {
    if (o.isBone) bones[o.name.replace('mixamorig', '')] = o
  })
  function rotate(name, x, y, z) {
    const b = bones[name]
    b.parent.getWorldQuaternion(parent)
    q.setFromEuler(e.set(x, y, z, 'YXZ')).multiply(parent)
    b.quaternion.premultiply(q.premultiply(parent.invert())).normalize()
  }
  // The rig points down local +Y. Pose the limb in the queen's frame,
  // then remove the parent's rotation so the sleeve follows the elbow.
  const axial = new T.Quaternion()
  const up = new T.Vector3(0, 1, 0)
  function direct(side, sign, segment, yaw, lift, roll, weight) {
    const bone = bones[side + segment]
    bone.parent.getWorldQuaternion(parent)
    q.setFromEuler(e.set(0, -sign * yaw, sign * (lift - PI * 0.5), 'YZX'))
      .multiply(axial.setFromAxisAngle(up, sign * (PI + roll)))
      .premultiply(parent.invert())
    bone.quaternion.slerp(q, weight).normalize()
  }
  // Swing local +Y onto a direction in the queen's frame, retaining the
  // twist of the sampled pose. The child joints stay at their bind lengths.
  const direction = new T.Vector3()
  function aimBone(bone, vector, weight) {
    bone.getWorldQuaternion(parent)
    direction.copy(vector).normalize().applyQuaternion(parent.invert())
    q.setFromUnitVectors(up, direction).premultiply(bone.quaternion)
    bone.quaternion.slerp(q, weight).normalize()
  }
  const shoulder = new T.Vector3(),
    elbow = new T.Vector3(),
    wrist = new T.Vector3(),
    reach = new T.Vector3(),
    centre = new T.Vector3()
  function closePalms(side, sign, gap, weight) {
    const arm = bones[side + 'Arm'],
      fore = bones[side + 'ForeArm'],
      hand = bones[side + 'Hand']
    arm.getWorldPosition(shoulder)
    fore.getWorldPosition(elbow)
    hand.getWorldPosition(wrist)
    const upper = shoulder.distanceTo(elbow),
      lower = elbow.distanceTo(wrist)
    // Both wrists use the same plane even as the baked shoulders sway.
    wrist.copy(centre)
    wrist.x += sign * (0.025 + gap)
    reach.subVectors(wrist, shoulder)
    const distance = reach.length()
    reach.normalize()
    const along = (distance * distance + upper * upper - lower * lower) / (2 * distance)
    elbow.sub(shoulder).addScaledVector(reach, -elbow.dot(reach))
    elbow.setLength(Math.sqrt(max(0, upper * upper - along * along))).addScaledVector(reach, along)
    aimBone(arm, elbow, weight)
    aimBone(fore, wrist.sub(shoulder).sub(elbow), weight)
  }
  const left = new T.Vector3(),
    right = new T.Vector3(),
    face = new T.Vector3()
  const sides = ['Left', 'Right']
  const digits = ['Index', 'Middle', 'Ring', 'Pinky'].map((digit) =>
    sides.flatMap((side) => [1, 2, 3].map((j) => bones[side + 'Hand' + digit + j])),
  )
  const rests = digits.flat().map((o) => o?.quaternion.clone())
  const thumbs = sides.map((side) => [1, 2, 3].map((j) => bones[side + 'HandThumb' + j]))
  let l = 0,
    r = 0,
    lead = 0,
    bend = 0,
    lean = 0,
    twist = 0,
    hover = 0,
    last
  function pose(f, cam, dt, flash, night) {
    const a = f.cast,
      t = a?.t || 0,
      id = a?.id
    let n = 0
    for (const pair of digits)
      for (const finger of pair) {
        if (finger) finger.quaternion.copy(rests[n])
        n++
      }
    for (const track of tracks) track.prop.fromArray(track.curve.evaluate(f.clock % clip.duration))
    const broken = f.open > 0 ? s(0.05, 0.52, f.open) : 0
    const fallen = f.state === 'won' ? s(0, 1.62, f.result) : 0
    const show = f.state === 'intro' ? gate(f.intro, 0.4, 2, 5.2, 7) : f.state === 'ready' ? 0.58 : 0
    const lift = f.flightPlan ? Math.sin(PI * s(0, 1, f.flightPlan.t)) : 0
    let L = 0.53 * show + 0.34 * lift,
      R = 0.32 * lift,
      A = 0.13 * show,
      B = 0,
      Y = 0.14 * show,
      H = 0,
      P = broken * 0.22 + fallen * 0.44
    let clasp = 0,
      gap = 0,
      conduct = 0,
      finish = 0,
      strike = 0,
      high = 0
    if (a) {
      const tension = gate(t, 0, a.ultimate ? 1.2 : 0.63, a.beats.at(-1) + 0.08, a.length - 0.12)
      let stroke = 0
      for (const at of a.beats) stroke += gate(t, at - 0.26, at + 0.045, at + 0.08, at + 0.57)
      const alt = 1 - 2 * s(a.beats[0] - 0.06, a.beats[0] + 0.55, t)
      if (id === 'ballet') {
        const fan = gate(t, 0.45, 1.33, 9.06, 9.78)
        const jump = gate(t, 8.8, 10.29, 10.43, 10.99)
        const swish = sin(3.72 * t - 0.84)
        L = 0.67 * tension + 0.28 * fan + 0.19 * swish * fan - 0.31 * stroke
        R = 0.21 * tension + 0.71 * fan - 0.19 * swish * fan + 0.86 * jump - 0.22 * stroke
        A = 0.34 * tension + 0.26 * stroke
        B = 0.29 * tension
        Y = tension * (0.27 * swish + 0.21 * jump)
        H = 0.64 * fan + 0.48 * tension + 0.22 * swish * fan + 2.51 * jump
        P = -0.12 * tension + 0.23 * stroke
      } else if (id === 'wyrm') {
        const salute = gate(t, 0.28, 1.13, 1.33, 2.39)
        const touch = gate(t, 1.19, 2.11, 2.38, 3.29)
        const turn = gate(t, 1.98, 3.14, 4.17, 5.31)
        const order = gate(t, 5.02, 6.48, 7.56, 8.68)
        const release = gate(t, 20.39, 21.54, 21.91, 22.4)
        conduct = gate(t, 6.89, 7.95, 20.46, 21.53)
        finish = gate(t, 18.42, 19.34, 19.56, 20.11)
        for (const at of a.beats) strike += gate(t, at - 0.49, at - 0.035, at + 0.09, at + 0.59)
        const sweep = sin((t - 7.95) * 2.1)
        L =
          0.52 * salute +
          0.87 * touch +
          0.59 * turn +
          0.7 * order +
          0.6 * release +
          conduct * (0.62 + 0.41 * sweep + 0.31 * finish)
        R =
          0.64 * salute +
          0.29 * touch +
          0.4 * turn +
          0.21 * order +
          0.44 * release +
          conduct * (0.62 - 0.41 * sweep + 0.31 * finish)
        A = 0.63 * touch + 0.74 * turn + 0.39 * order + conduct * strike
        B = 0.29 * salute + 0.21 * touch + 0.06 * order
        Y =
          0.28 * salute +
          0.2 * touch +
          0.35 * turn -
          0.27 * order +
          conduct * (0.47 * sweep * (1 - finish))
        high = gate(t, 6.97, 7.94, 20.63, 21.71)
        H =
          0.17 * salute +
          0.18 * turn +
          0.12 * order +
          high * (2.09 + 0.36 * sin(t * 2.17) - 0.32 * strike + 0.94 * finish)
        P =
          0.11 * salute - 0.14 * turn - 0.083 * order + conduct * (0.36 * strike - 0.19 * finish - 0.079)
      } else if (id === 'needles') {
        L = 0.82 * tension - 0.32 * stroke
        R = 0.22 * tension + 0.28 * stroke
        A = 0.64 * tension + 0.21 * stroke
        Y = 0.35 * tension - 0.39 * stroke
        P = 0.1 * stroke
      } else if (id === 'maw') {
        conduct = gate(t, 0.02, 0.78, a.beats.at(-1) + 0.19, a.length - 0.01)
        for (const at of a.beats) {
          clasp += gate(t, at - 0.56, at, at + 0.096, at + 0.745)
          // Keep separation until the hit, then ease apart with the ice.
          if (Math.abs(t - at) < 0.49) gap = max(0, (at - t) * 1.22, (t - at - 0.096) * 0.87)
        }
        L = R = 0.58 * tension
        A = clasp
        P = 0.24 * clasp - 0.081 * tension
        H = conduct * (0.36 + 0.23 * sin(3.94 * t - 0.9) - 0.075 * clasp)
      } else if (id === 'bloom') {
        conduct = gate(t, 0.06, 1.04, a.beats.at(-1) + 0.07, a.length - 0.01)
        high = gate(t, 0.38, 1.4, 6.71, 7.83)
        L = tension * (0.37 + 0.29 * sin(t * 2.47))
        R = 0.91 * conduct
        Y = tension * (-0.32 + 0.18 * sin(t * 2.47))
        P = -0.16 * conduct + 0.151 * stroke
        H = high * (0.72 + 0.14 * sin(t * 3.04) - 0.095 * stroke)
        A = stroke
        strike = stroke
      } else {
        L = tension * (0.28 + 0.38 * alt)
        R = tension * (0.5 - 0.35 * alt)
        A = 0.4 * tension
        B = 0.28 * stroke
        P = 0.22 * stroke
        Y = tension * 0.31 * alt
      }
    }
    const k = last === f ? 1 - exp(-dt * 15) : 1
    last = f
    l += (L - l) * k
    r += (R - r) * k
    lead += (A - lead) * k
    bend += (B - bend) * k
    lean += (P - lean) * k
    twist += (Y - twist) * k
    hover += (H - hover) * k
    root.rotation.y = 0
    root.position.y = 0
    rotate('Spine', lean * 0.46, twist * 0.4, 0.026 * (r - l))
    rotate('Spine2', lean * 0.54, twist * 0.6, 0.067 * (r - l))
    rotate('Head', lean * 0.34 - 0.085 * (r + l) + 0.28 * fallen, -0.62 * twist, 0.08 * (l - r))
    for (let i = 0; i < 2; i++) {
      const w = i ? r : l,
        side = sides[i],
        sign = i ? -1 : 1
      rotate(side + 'Shoulder', -0.05 * w, -sign * 0.08 * lead, sign * 0.08 * w)
      rotate(side + 'Arm', -0.59 * w, -sign * (0.47 * lead + 0.19 * w), sign * (0.86 * w - 0.06 * lead))
      rotate(side + 'ForeArm', -0.49 * w + 0.24 * lead, -sign * 0.24 * lead, sign * bend)
      rotate(
        side + 'Hand',
        -0.34 * w + 0.27 * lead,
        sign * 0.26 * w,
        sign * 0.23 * sin(f.clock * 3.1) * w,
      )
    }
    palmPlane.set(0, 0)
    if (conduct > 0) {
      const press = s(0.56, 0.99, clasp)
      if (press) {
        bones.LeftArm.getWorldPosition(centre)
        centre.lerp(bones.RightArm.getWorldPosition(shoulder), 0.5)
        centre.y -= 0.105
        centre.z += 0.484
        palmPlane.set(centre.x / body.scale.x, s(0, 0.55, press))
      }
      for (let i = 0; i < 2; i++) {
        const sign = i ? -1 : 1,
          side = sides[i]
        if (id === 'maw') {
          // Extend the fingers before impact, then match the giant palms.
          direct(side, sign, 'Arm', 0.09 + 1.32 * clasp, 0.06 - 0.51 * clasp, 0, conduct)
          direct(side, sign, 'ForeArm', 0.18 + 2.17 * clasp, -0.11 + 0.32 * clasp, 0, conduct)
          if (press) closePalms(side, sign, gap, press)
          const align = clasp + (1 - clasp) * s(0.4, 1, clasp) * 0.26
          direct(side, sign, 'Hand', 0.3 + (PI - 0.3) * align, -0.09 + 1.551 * align, 0, conduct)
          const extend = s(0.12, 0.82, clasp)
          for (const digit of digits)
            for (let j = 0; j < 3; j++) {
              q.setFromEuler(e.set(0, 0, sign * (j === 0 ? 0.122 : j === 1 ? -0.082 : -0.13)))
              digit[3 * i + j].quaternion.slerp(q, extend)
            }
          for (let j = 0; j < 3; j++) {
            q.setFromEuler(e.set(j === 0 ? -0.39 : 0, 0, 0))
            thumbs[i][j].quaternion.slerp(q, extend)
          }
        } else if (id === 'bloom' && i) {
          direct(side, sign, 'Arm', 0.51, 0.21 + 1.06 * conduct - 0.13 * strike, 0.05, conduct)
          direct(side, sign, 'ForeArm', 0.84, 0.4 + 1.04 * conduct - 0.16 * strike, 0.14, conduct)
          direct(side, sign, 'Hand', 0.68, 1.17 - 0.23 * strike, 0.33, conduct)
        } else if (id === 'wyrm') {
          const order = 0.5 + 0.5 * sign * sin((t - 7.95) * 2.1)
          const aim = strike * (0.48 + 0.52 * order)
          const wave = order * 0.89 - 0.36
          direct(
            side,
            sign,
            'Arm',
            0.19 + 0.57 * order + 0.55 * aim,
            wave - aim * 0.48 + finish * 0.97,
            0,
            conduct,
          )
          direct(
            side,
            sign,
            'ForeArm',
            0.46 + 0.79 * order + 0.38 * aim,
            0.12 + wave - aim * 0.94 + 0.93 * finish,
            0.23 * aim,
            conduct,
          )
          direct(
            side,
            sign,
            'Hand',
            0.77 + order,
            0.37 + wave - aim * 1.22 + finish * 0.61,
            0.39,
            conduct,
          )
        }
      }
    }
    // The pleats follow the pelvis, not a raised knee. Keep the thighs
    // inside the skirt and let one heel trail the other as she floats.
    const float = id === 'maw' ? 0.42 * conduct : high
    if (float > 0) {
      const drift = 0.028 * sin(t * 2.16 - 0.6) + 0.034 * strike
      for (let i = 0; i < 2; i++) {
        const side = sides[i],
          sign = i ? -1 : 1
        const leadFoot = id === 'wyrm' ? i : 1 - i
        aimBone(bones[side + 'UpLeg'], direction.set(-sign * 0.06, -1, 0.012 + 0.092 * leadFoot), float)
        aimBone(
          bones[side + 'Leg'],
          direction.set(-sign * 0.043, -1, -0.296 + 0.162 * leadFoot - drift),
          float,
        )
        aimBone(bones[side + 'Foot'], direction.set(0.024 * sign, -1, 0.22 + 0.13 * leadFoot), float)
      }
    }
    if (id === 'ballet') {
      const turn =
        gate(t, 1.04, 1.62, 2.2, 2.74) +
        gate(t, 4.95, 5.67, 6.23, 6.78) +
        gate(t, 8.94, 9.65, 10.41, 11.13)
      const tuck = gate(t, 2.16, 3.66, 5.1, 5.73) + gate(t, 6.5, 7.82, 8.84, 9.41)
      rotate('LeftUpLeg', -0.28 * turn + 0.08 * tuck, 0, 0.096 * turn)
      rotate('LeftLeg', 0.58 * turn, 0, 0)
      rotate('LeftFoot', 0.17 * turn, 0, 0)
      rotate('RightUpLeg', -0.18 * tuck, 0, -0.065 * tuck)
      rotate('RightLeg', 0.43 * tuck, 0, 0)
      rotate('RightFoot', 0.19 * turn + 0.11 * tuck, 0, 0)
    }
    if (id === 'ballet') {
      const hold = gate(t, 0.03, 0.51, 9.2, 9.62)
      const sweep = sin(2.89 * t + 0.78) * s(0.94, 1.7, t)
      bones.LeftHand.rotateY(hold * (-1.06 + 0.56 * sweep))
      bones.RightHand.rotateY(hold * (1.06 - 0.56 * sweep))
      for (const side of sides) {
        for (const digit of digits) {
          for (let j = 0; j < 3; j++) {
            const finger = digit[j + (side === 'Right' ? 3 : 0)]
            if (finger)
              finger.rotateZ(
                (side === 'Right' ? -1 : 1) * hold * (j === 1 ? 1.16 : j === 0 ? 0.92 : 0.59),
              )
          }
        }
      }
    }
    const pirouette = id === 'ballet' ? s(1.32, 2.46, t) + s(5.36, 6.51, t) + s(9.33, 10.62, t) : 0
    root.rotation.y =
      f.yaw +
      2 * PI * pirouette +
      (id === 'wyrm'
        ? 0.71 * gate(t, 0.02, 2.92, 4.17, 5.29) + 0.44 * gate(t, 5.41, 6.42, 7.48, 8.52)
        : 0)
    root.position.y = hover + 0.57 * lift + 0.025 * (1 + sin(f.clock * 2.7)) * (hover + lift)
    root.visible = !cam.reverseAngle && fallen < 0.999
    root.updateMatrixWorld(true)
    bones.LeftHand.getWorldPosition(left)
    bones.RightHand.getWorldPosition(right)
    bones.Head.getWorldPosition(face)
    face.y += 0.095
    express(f, twist, broken, fallen)
  }
  return { pose, root, left, right, face, back: bones.Spine2 }
}
