import { smooth, lerp } from '../combat.js'
const { sin, cos, min } = Math
// Work in a stable frame. The camera must not orbit the player as the
// line crosses the target and the sign of the look vector flips.
export function bowShot(g, aspect, path, look, eye, target, fov, reduced) {
  const a = g.action,
    t = a.t,
    portrait = aspect < 1.1
  const pad = portrait ? min(7, 2.35 / aspect) : 0
  let amount = 1,
    b = a.bearing,
    d,
    up,
    focus = 0,
    high = 1,
    x = 0,
    angle = 0,
    view = 47
  if (a.id === 'r') {
    const enter = smooth(0, reduced ? 0.98 : 0.185, t)
    const exit = smooth(4.32, 5.147, t)
    amount = enter * (1 - exit)
    if (reduced) {
      focus = 1.1
      d = 13.9 + pad * 2.04
      up = 3.3
      high = 3.17
      view = 55
    } else if (t < 1.19) {
      // A profile of both hands at full extension. Cut on the first snap.
      const u = smooth(0.179, 1.177, t)
      b = Math.atan2(g.x, g.z)
      focus = g.distance
      d = 2.19 - 0.53 * u + pad * 0.212
      up = 1.01 + 0.42 * u
      angle = 1.89 + 0.38 * u
      x = 0.07
      high = 1.233 + 0.15 * u
      view = 37
    } else {
      const soar = smooth(1.185, 2.59, t),
        draw = smooth(2.28, 3.174, t)
      const loose = smooth(3.21, 3.65, t),
        breakers = smooth(3.661, 4.192, t)
      // Offset the camera from the steering side. Liora and the
      // target should read as separate shapes against the opening sky.
      const side = a.helm > 0.2 ? -1 : 1
      focus = 0.4 + 1.26 * draw - 1.4 * loose + 0.29 * breakers
      angle = -0.54 + 0.815 * soar + 0.33 * draw + (side * 0.34 - 0.605) * loose - side * 0.12 * breakers
      d =
        11.2 +
        3.46 * soar -
        2.81 * draw -
        3.08 * loose +
        2.58 * breakers +
        pad * (1.92 + 0.93 * draw * (1 - loose))
      up = 1.32 - 0.34 * soar + 3.83 * draw - 3.18 * loose + 0.58 * breakers
      high = 2.89 + 1.24 * soar - 1.01 * draw - 0.88 * loose + 0.35 * breakers
      if (portrait) high += 1.86 * loose
      view = 54 - 6 * draw + 10 * loose
    }
  } else {
    const sail = a.id === 'e',
      hook = a.id === 'f'
    const close = hook ? smooth(0.06, 0.33, t) : sail ? smooth(0.03, 0.27, t) : smooth(0.0, 0.169, t)
    amount = close * (1 - smooth(sail ? 0.656 : hook ? 0.521 : 0.354, g.moves[a.id].length, t))
    const span = min(7, g.distance)
    if (sail || hook) {
      const w = sail ? 0.54 : 0.44
      look.set(g.x * w, sail ? 2.23 : 1.49, g.z * w)
      angle = hook ? a.track : b + (reduced ? 0 : a.side * 0.285)
      d = (sail ? 7.81 : 6.52) + 0.37 * span + pad + 0.79 * Math.max(0, g.distance - 6)
      view = sail ? 51 : 54
      path.set(look.x + sin(angle) * d, sail ? 2.71 : 3.58, look.z + cos(angle) * d)
      eye.lerp(path, amount)
      target.lerp(look, amount)
      return lerp(fov, view + (portrait ? 13 : 0), amount)
    }
    // At boss-opening ranges the bow still needs the near third of the frame.
    b = Math.atan2(g.x, g.z)
    angle = (portrait ? 0.39 : 0.69) - 0.21 * smooth(5, 12, g.distance)
    d = 4.94 + span * 0.24 + pad
    focus = g.distance - min(0.41 * g.distance, 2.72)
    up = 1.82
    high = 1.18
    view = 41
  }
  look.set(sin(b) * focus + cos(b) * x, high, cos(b) * focus - sin(b) * x)
  path.set(look.x + sin(b + angle) * d, up, look.z + cos(b + angle) * d)
  target.lerp(look, amount)
  eye.lerp(path, amount)
  return lerp(fov, view + (portrait ? 15 : 0), amount)
}
