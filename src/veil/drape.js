import { Bone, Matrix4, Vector3 } from 'three'
import { smooth } from '../combat.js'

const { sin, cos, abs, exp } = Math

// The game's locks and cloth panels have translation-only inverse binds.
// Extend those chains down the loose fabric, retaining the original weights
// on skin, shoulder seams, scalp, wrists, lining and the front of the skirt.
export function fitDrape(skin, sides, joints, inverse) {
  const { position, skinIndex, skinWeight } = skin.geometry.attributes
  const ranges = new Map()
  for (const side of sides) {
    const { s, get } = side
    const cuff = get('Cuff'),
      train = get('Train'),
      lock = get('Lock')
    function hinge(parent, name, x, y, z) {
      const b = new Bone()
      b.name = (s > 0 ? 'Left' : 'Right') + name
      b.home = new Vector3(s * x, y, z)
      b.position.subVectors(b.home, parent.home)
      parent.add(b)
      joints.push(b)
      inverse.push(new Matrix4().makeTranslation(-s * x, -y, -z))
      return b
    }

    const bell = hinge(cuff, 'Sleeve', 0.476, 1.285, 0.012)
    const trim = hinge(bell, 'SleeveTip', 0.49, 1.159, 0.012)
    // Pivot through the side seam, between the forward points and the
    // back panel. A pivot behind the skirt pulls on the front pleats.
    const fold = hinge(train, 'Fold', 0.213, 0.744, -0.039)
    const hem = hinge(fold, 'Hem', 0.268, 0.554, -0.098)
    const fall = hinge(lock, 'Tress', 0.135, 1.267, -0.214)
    const inner = hinge(fall, 'InnerCurl', 0.099, 1.133, -0.277)
    const outer = hinge(fall, 'OuterCurl', 0.218, 1.16, -0.192)
    side.drape = { bell, trim, fold, hem, fall, inner, outer }

    // Start the bend higher at the free edges. Near the centre seam both
    // sides already contribute, so wait until the hip/head weights fall away.
    function panel(base, mid, end, profile, edge = end) {
      ranges.set(joints.indexOf(base), {
        mid: joints.indexOf(mid),
        end: joints.indexOf(end),
        edge: joints.indexOf(edge),
        profile,
      })
    }
    panel(cuff, bell, trim, () => [1.34, 1.216, 1.071])
    panel(train, fold, hem, (r) => [0.732 + 0.146 * smooth(0.185, 0.33, r), 0.609, 0.418])
    panel(
      lock,
      fall,
      inner,
      (r) => {
        const strand = smooth(0.074, 0.19, r)
        return [1.15 + 0.161 * strand, 1.093 + 0.087 * strand, 1.012 + 0.036 * strand]
      },
      outer,
    )
  }

  // Reskin once on load. Partition each original influence, including both
  // sides of a UV seam, without renormalizing or dropping unrelated weights.
  const free = []
  for (let i = 0; i < position.count; i++) {
    const r = abs(position.getX(i)),
      y = position.getY(i),
      z = position.getZ(i)
    free.length = 0
    for (let k = 0; k < 4; k++) if (!skinWeight.getComponent(i, k)) free.push(k)
    for (let k = 0; k < 4; k++) {
      const id = skinIndex.getComponent(i, k),
        panel = ranges.get(id)
      if (!panel) continue
      const w = skinWeight.getComponent(i, k)
      if (!w) continue
      const [start, split, tip] = panel.profile(r)
      if (y >= start) continue
      const top = y > split
      const a = top ? id : panel.mid
      const b = top ? panel.mid : panel.end
      const bend = top ? 1 - smooth(split, start, y) : 1 - smooth(tip, split, y)
      const edge = top || panel.edge === b ? 0 : smooth(0.104, 0.22, r + 0.21 * (z + 0.213))
      let first = true
      function put(bone, amount) {
        if (amount <= 0) return
        const slot = first ? k : free.pop()
        if (slot === undefined) throw Error('Veyra drape exceeds four skin weights at vertex ' + i)
        first = false
        skinIndex.setComponent(i, slot, bone)
        skinWeight.setComponent(i, slot, w * amount)
      }
      put(a, 1 - bend)
      put(b, bend * (1 - edge))
      put(panel.edge, bend * edge)
    }
  }
}

// A single slow crosswind with two smaller eddies. Sample earlier phases
// farther down each chain so the bend travels to the edge. The analytical
// samples also give the same pose on a backward seek in the motion viewer.
function breeze(t, s) {
  return (
    0.57 * sin(3.32 * t + 0.23 * s) +
    0.29 * sin(5.27 * t + 0.86 * s + 0.61) +
    0.14 * sin(8.49 * t - 1.19 * s)
  )
}
function surge(t) {
  const cast = t - 7.07,
    final = t - 16.32
  return exp((-cast * cast) / 0.079) + 0.78 * exp((-final * final) / 0.12)
}
export function drape(side, t, strength) {
  const {
    s,
    get,
    drape: { bell, trim, fold, hem, fall, inner, outer },
  } = side
  const wind = breeze(t, s),
    delayed = breeze(t - 0.225, s)
  const rise = sin(3.96 * t + 0.59 * s + 0.57 * sin(t * 1.6))
  const press = surge(t)
  const lift = strength * (0.57 + 0.28 * rise + 0.38 * press)
  const ripple = sin(6.36 * t + s * 1.43 + 0.42 * sin(1.8 * t))
  const loose = cos(4.48 * t - 1.12 * s + 0.41 * sin(2.43 * t))
  // The mantle moves only a few degrees. The two low corners of the
  // train carry the weight, the hem continues moving when the waist stops.
  get('Mantle')
    .rotateX(0.048 * strength * wind)
    .rotateZ(0.072 * s * lift)
  get('Train')
    .rotateX(strength * (0.022 * rise - 0.029 * press))
    .rotateZ(strength * (0.039 * wind + 0.026 * s))
  fold.rotation.set(
    0.125 * lift + 0.05 * strength * loose,
    0.092 * strength * delayed,
    0.113 * strength * delayed + 0.049 * s * lift,
  )
  hem.rotation.set(
    strength * (0.128 * loose + 0.06 * ripple),
    0.133 * s * strength * rise,
    strength * (0.148 * breeze(t - 0.42, s) + 0.057 * s * loose),
  )

  // The heavy edge trails the wrist. Leave the sleeve opening and both
  // emitting hand sockets entirely under the control of the arm pose.
  get('Cuff')
    .rotateX(0.068 * lift)
    .rotateZ(0.067 * strength * wind)
  bell.rotation.set(
    0.17 * lift + 0.092 * strength * ripple,
    0.113 * strength * loose,
    0.148 * strength * breeze(t - 0.123, s),
  )
  trim.rotation.set(
    0.167 * strength * loose,
    0.125 * strength * delayed,
    0.193 * strength * (delayed + 0.29 * s * ripple),
  )

  // The central locks retain volume. The thinner outer tips pick up the
  // crosswind sooner and lift away from the cloth on release.
  get('Lock')
    .rotateX(0.052 * lift)
    .rotateZ(strength * (0.071 * wind + 0.063 * s))
  fall.rotation.set(
    0.088 * lift + 0.058 * strength * ripple,
    0.125 * strength * wind,
    strength * (0.126 * breeze(t - 0.14, s) + 0.093 * s + 0.035 * s * rise),
  )
  inner.rotation.set(
    0.135 * strength * loose,
    0.128 * strength * delayed,
    0.195 * strength * breeze(t - 0.325, s),
  )
  outer.rotation.set(
    0.065 * lift + 0.14 * strength * ripple,
    0.19 * strength * loose,
    strength * (0.218 * delayed + 0.104 * s * rise + 0.057 * ripple),
  )
}
