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
  const express = portrait(body, mask)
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
  const left = new T.Vector3(),
    right = new T.Vector3(),
    face = new T.Vector3()
  const sides = ['Left', 'Right']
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
    if (a) {
      const tension = gate(t, 0, a.ultimate ? 1.2 : 0.63, a.beats.at(-1) + 0.08, a.length - 0.12)
      let stroke = 0
      for (const at of a.beats) stroke += gate(t, at - 0.26, at + 0.045, at + 0.08, at + 0.57)
      const alt = 1 - 2 * s(a.beats[0] - 0.06, a.beats[0] + 0.55, t)
      if (id === 'ballet') {
        const call = gate(t, 0, 0.72, 1.14, 1.93)
        const breath = gate(t, 0.36, 1.76, 10.37, 11.65)
        const coil = sin(2.14 * (t - 0.89))
        const command = gate(t, 9.06, 10.3, 10.45, 11.02)
        L = 0.81 * tension + 0.38 * call + 0.17 * coil * breath - 0.68 * stroke
        R = 0.62 * breath - 0.27 * coil * breath + 0.79 * command - 0.32 * stroke
        A = 0.41 * tension + 0.31 * stroke + 0.18 * call
        B = 0.28 * breath + 0.2 * call
        Y = tension * (0.31 * coil + 0.13 * command)
        H = 0.79 * breath + 0.19 * coil * breath + 1.54 * command - 0.2 * stroke
        P = -0.11 * tension + 0.34 * stroke
      } else if (id === 'midnight') {
        const flower = gate(t, 0.44, 1.54, 10.7, 11.48)
        const cut = gate(t, 9.31, 10.21, 10.44, 10.93)
        L = 0.86 * tension + 0.33 * flower - 0.55 * stroke - 0.44 * cut
        R = 0.82 * flower + 0.77 * cut - 0.58 * stroke
        B = 0.31 * tension + 0.22 * cut
        Y = (0.16 * sin(2.59 * t) - 0.37 * cut) * flower
        A = 0.51 * tension - 0.31 * flower + 0.35 * stroke
        H = flower * (1.85 + 0.34 * sin(3.1 * t)) - 0.36 * stroke + 1.08 * cut
        P = -0.13 * flower + 0.28 * stroke
      } else if (id === 'needles') {
        L = 0.82 * tension - 0.32 * stroke
        R = 0.22 * tension + 0.28 * stroke
        A = 0.64 * tension + 0.21 * stroke
        Y = 0.35 * tension - 0.39 * stroke
        P = 0.1 * stroke
      } else if (id === 'maw') {
        L = R = 0.73 * tension - 0.43 * stroke
        A = 0.94 * stroke
        B = 0.5 * tension
        P = 0.19 * stroke
      } else if (id === 'bloom') {
        L = tension * (0.56 + 0.24 * sin(t * 2.47))
        R = tension * (0.57 - 0.3 * sin(t * 2.47))
        Y = 0.24 * tension * sin(t * 2.47)
        A = 0.56 * tension
        H = tension * 0.28
        B = stroke * 0.33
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
    if (a?.ultimate) {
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
    root.rotation.y = f.yaw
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
