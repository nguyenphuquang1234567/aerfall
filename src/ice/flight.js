// Seven articulated segments from the pelvis to the jaw, followed by
// eleven stations on the tail. Elevations are in radians, hip to skull.
import * as T from 'three'
import { smooth as s, lerp } from '../combat'
import { gate } from './actor'
const { atan2, cos, sin, min, max, hypot } = Math
const crouch = [0.37, 0.49, 0.42, 0.23, 0.02, -0.32, -0.61]
const rise = [0.56, 0.82, 1.05, 1.18, 1.18, 1.01, 0.54]
const cry = [0.74, 0.93, 1.11, 1.26, 1.19, 0.91, 0.65]
const pounce = [0.21, 0.34, 0.49, 0.49, 0.25, -0.04, -0.31]
const kneel = [0.33, 0.53, 0.37, 0.12, -0.36, -0.69, -0.78]
const lengths = [0.89, 0.85, 0.82, 0.79, 0.79, 0.78, 0.74]
const lateral = (t) => gate(t, 12.46, 14.2, 15.23, 16.72)

export function flightPath(pts) {
  const step = new T.Vector3()
  const route = Array.from({ length: 42 }, () => new T.Vector3())
  const approach = new T.CatmullRomCurve3(route, false, 'catmullrom', 0.49)

  function extend(i, yaw, pitch) {
    const r = lengths[i] * cos(pitch)
    step.set(r * sin(yaw), lengths[i] * sin(pitch), r * cos(yaw))
    pts[6 - i].copy(pts[7 - i]).add(step)
  }
  // The head flies along one descending helix. Each link crosses the
  // exact same bend later. Its final sample is the grounded crouch.
  pts[7].set(0.72, 1.62, -4.36)
  for (let i = 0; i < 7; i++) extend(i, 1.22 - i * 0.041, crouch[i])
  for (let i = 0; i < 8; i++) route[i].copy(pts[i])
  for (let i = 8; i < route.length; i++) {
    const u = (i - 7) / 11
    const angle = 1.44 - 3.49 * s(0.02, 1.04, u) - max(0, u - 1) * 3.13
    route[i].copy(route[i - 1])
    route[i].x -= 1.14 * sin(angle)
    route[i].z -= 1.12 * cos(angle)
    route[i].y = 1.62 + 2.41 * s(0.05, 0.61, u) - 3.27 * s(0.86, 1.6, u) + 1.21 * s(1.78, 2.36, u)
  }
  return (t, target, aim, focus, flight, roar, draw, heave, bow, reach, release, altitude) => {
    if (t < 5.55) {
      const f = (5.55 - t) / 2.51
      const offset = 21.8 * f * f * (1.87 - 0.87 * f)
      for (let i = 0; i < pts.length; i++) approach.getPoint((offset + i) / (route.length - 1), pts[i])
      return
    }
    const stand = s(5.55, 6.53, t)
    const pass = lateral(t)
    const hop = gate(t, 7.71, 8.36, 8.39, 8.98)
    const transfer = s(7.76, 8.98, t)
    const settle = s(20.52, 21.84, t)
    const h = 1.62 + stand * (0.26 + 0.05 * sin(3.1 * t)) + 0.13 * roar - 0.19 * reach - 0.33 * bow
    // Stay upstage of the locked site, including when a player runs
    // behind the queen. The airborne turn starts at the hips.
    const x = 0.72 + 5.64 * transfer - 12.47 * pass - 3.16 * settle
    const z = -4.36 - 1.73 * transfer - 0.54 * flight - 0.78 * hop + min(0, aim.z) * 0.56 * focus
    pts[7].set(x, altitude + h, z)
    const bearing = atan2(aim.x - x, max(4.26, aim.z - z))
    const chest = lerp(0.58, 0.45 * bearing + 0.24 * (0.5 - pass), focus)
    const near = 1 - s(5.4, 10.1, hypot(aim.z - z, aim.x - x))
    const high = draw * 0.17 + heave * 0.26 + 0.16 + 0.35 * near * (1 - 0.61 * flight)
    for (let i = 0; i < 7; i++) {
      const u = i / 6
      let elevation = lerp(rise[i], cry[i], roar)
      elevation = lerp(elevation, min(1.29, pounce[i] + high * (0.68 + u) - 0.058 * release), reach)
      elevation = lerp(elevation, kneel[i], bow)
      let yaw = lerp(chest, bearing, focus * s(0.15, 0.92, u))
      if (i >= 4) {
        // Look down the sweep without ever solving a yaw through the
        // vertical. At close range the shoulders follow the centre of
        // the mark while the muzzle traces just the leading edge.
        const pivot = pts[3]
        const dx = target.x - pivot.x,
          dz = target.z - pivot.z
        const ahead = dx * sin(bearing) + dz * cos(bearing)
        const side = dx * cos(bearing) - dz * sin(bearing)
        const tilt = -atan2(pivot.y - 0.14, hypot(2.37, dx, dz))
        const track = focus * s(0.51, 1, u)
        yaw += atan2(side, max(6.08, ahead)) * track * 0.67
        elevation = lerp(elevation, tilt + 0.026 + 0.09 * draw, track)
      }
      extend(i, lerp(1.22 - 0.041 * i, yaw, stand), lerp(crouch[i], elevation, stand))
    }
    // The launch travels to the tip as a delayed bank. Integrating
    // headings keeps segment lengths positive as the turn reverses.
    for (let i = 8; i < pts.length; i++) {
      const u = (i - 7) / 11
      const delay = t - 0.63 * u
      const uncoil = s(5.55, 7.73, delay)
      const arc = 1.44 - 3.49 * s(0.02, 1.04, u)
      const swing = 0.15 * sin(2.08 * delay - 2.3 * u) + 0.33 * (lateral(delay) - pass)
      const yaw = lerp(arc, lerp(0.61 * chest + 0.19, 1.92 + 1.16 * u, s(0, 0.73, u)) + swing, uncoil)
      const length = lerp(1.14, 1.03, uncoil)
      const point = pts[i].copy(pts[i - 1])
      point.x -= length * sin(yaw)
      point.z -= lerp(1.12, 1.03, uncoil) * cos(yaw)
      const wave = (0.13 + 0.82 * u * u) * sin(2.57 * delay - 3.29 * u)
      const lift = gate(delay, 12.5, 13.82, 15.49, 16.64)
      const base = lerp(h, 0.62 + wave * 0.42, s(0, 0.48, u))
      const tip = 1.72 + wave + 1.27 * lift - 0.91 * bow
      point.y = lerp(route[i].y, base + tip * s(0.52, 1, u) + lerp(altitude, 1.66 * lift, u), uncoil)
    }
  }
}
