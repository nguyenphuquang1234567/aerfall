import { lerp, smooth } from '../combat'
const { sin, cos, PI, max, min } = Math
// A lateral close-up of the crossed grips, then a single proscenium shot.
// Do not chase the six changes of heading with six camera spins.
export function dawnShot(g, aspect, path, look, eye, target, fov, reduced) {
  const a = g.action,
    t = a.t
  const u = smooth(0.12, 0.65, t),
    move = smooth(0.62, 1.22, t)
  const side = reduced ? 0 : 1 - smooth(0.47, 0.944, t)
  const fadeIn = smooth(0, reduced ? 0.91 : 0.22, t),
    fadeOut = smooth(3.54, 4.24, t)
  const amount = fadeIn * (1 - fadeOut)
  const aim = reduced ? 0 : 0.245 * sin(PI * move) - 0.135 * sin(PI * smooth(1.2, 2.9, t))
  const yaw = a.bearing + side * 1.94 + aim
  const portrait = aspect < 1.1
  const pull = smooth(1.37, 2.51, t),
    rush = smooth(2.71, 3.102, t),
    hit = smooth(3.126, 3.49, t)
  const extra = portrait ? min(4.4, 2.38 / aspect) : 0
  const distance = reduced
    ? 7.45 + extra
    : lerp(3.11 - 0.41 * u, 5.86 + extra + 1.72 * pull - 1.79 * rush + 1.46 * hit, 1 - side)
  const track = 1 - smooth(0.396, 1.025, t)
  const weight = max(track, g.distance > 3 ? 1 - 2.2 / g.distance : 0)
  look.set(
    g.x * weight,
    lerp(1.16, 1.68 + 0.44 * pull - 0.47 * rush + 0.33 * hit, 1 - side),
    g.z * weight,
  )
  path.set(
    look.x + distance * sin(yaw),
    reduced ? 3.3 : 1.09 + 0.57 * u + 1.43 * move - 1.3 * pull - 0.64 * rush + 1.1 * hit,
    look.z + distance * cos(yaw),
  )
  eye.lerp(path, amount)
  target.lerp(look, amount)
  return lerp(fov, (reduced ? 54 : lerp(38, 49, 1 - side)) + (portrait ? 16 : 0), amount)
}
