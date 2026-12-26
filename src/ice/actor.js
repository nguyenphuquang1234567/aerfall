import * as T from 'three'
import { paint } from '../mesh'
import { smooth as s } from '../combat'
const { sin, exp, max, PI } = Math
export const gate = (t, a, b, c, d) => s(a, b, t) - s(c, d, t)
export function queen(scene, model) {
  const root = new T.Group(),
    body = model.scene
  root.name = 'Ice Queen'
  body.scale.setScalar(1.32)
  root.add(body)
  scene.add(root)
  body.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false
      o.material.dispose()
    }
  })
  const dye = paint(body, 1.13)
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
      if (id === 'whale') {
        const soar = gate(t, 1.6, 3.32, 5.1, 6.02)
        L = tension * (0.54 + 0.63 * soar - 0.26 * stroke)
        R = tension * (0.88 - 0.46 * soar - 0.35 * stroke)
        Y = 0.34 * tension - 0.52 * soar
        B = 0.26 * tension
        A = 0.34 * tension
        H = 0.35 * tension + 0.81 * soar
        P = -0.15 * soar + 0.19 * stroke
      } else if (id === 'sun') {
        const grip = gate(t, 4.42, 5.92, 7.79, 8.34)
        L = R = tension * (0.89 + 0.15 * sin(t) - 0.3 * grip - 0.39 * stroke)
        A = tension * (0.15 + 0.92 * grip)
        B = 0.33 * tension - 0.28 * grip
        H = 0.91 * tension + 0.23 * grip
        P = tension * -0.12 + 0.37 * stroke + 0.15 * grip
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
    root.rotation.y = f.yaw
    root.position.y = hover + 0.57 * lift + 0.025 * (1 + sin(f.clock * 2.7)) * (hover + lift)
    root.visible = !cam.reverseAngle && fallen < 0.999
    root.updateMatrixWorld(true)
    bones.LeftHand.getWorldPosition(left)
    bones.RightHand.getWorldPosition(right)
    bones.Head.getWorldPosition(face)
    face.y += 0.095
    dye.rim.value = 0.095 + flash * 0.44 + night * 0.2 + fallen * 1.6
    dye.flash.value = 0.68 * exp(-15 * (f.clock - f.hitAt))
    dye.shade.value = night * 0.11
  }
  return { pose, root, left, right, face }
}
