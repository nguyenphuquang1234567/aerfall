import { verdict } from './verdict'
import { smooth } from '../combat'
import { imprintTime, hunts, signed } from './duel'
const { sin, cos, PI, abs, atan2 } = Math
const mint = 0x67ffed,
  pearl = 0xe0ffff,
  garnet = 0xff164b,
  quicksilver = 0x7cd8ff,
  gilt = 0xffbd75
const blade = 0,
  rip = 4
const fall = (a, b, t) => 1 - smooth(a, b, t)

export function masquerade(draw, pipe, chips, seed) {
  const { stroke, thorn, glass } = draw
  function trace(a, f) {
    const age = a.t - a.beats[0],
      lock = smooth(imprintTime, imprintTime + 0.15, a.t)
    const live = fall(0.16, 0.89, age),
      buckle = smooth(-0.16, -0.084, age) * fall(-0.03, 0, age)
    const strike = smooth(-0.012, 0.092, age) * fall(0.21, 0.85, age)
    let x = a.snap.x,
      z = a.snap.z
    // Place rosettes by distance, not frame count. A stationary target gets a
    // single claw, a dash leaves a hooked hedge all the way to the endpoint.
    let j = 0,
      next = 0
    for (const p of a.marks[0]) {
      const l = p.d * 2
      while (next <= l && j < 17) {
        const cx = x + p.s * next,
          cz = z + p.c * next
        const appear = smooth(0.0, 0.19, a.t - j * 0.028)
        const power = live * appear
        const push = age - 0.034 * seed(j),
          spring = smooth(-0.01, 0.098, push)
        const grow =
          spring * (1 + 0.23 * fall(0.091, 0.224, push)) * fall(0.24 + 0.09 * seed(j), 0.77, push)
        const root = 0.18 + 0.14 * lock + 0.09 * sin(j + a.t * 9)
        const h = (root * (1 - 0.86 * buckle) + (2.86 + 1.41 * seed(j + 3)) * grow) * power
        const theta = j * 2.399
        for (let k = -1; k <= 1; k++) {
          const turn = theta + (k < 0 ? PI : 0)
          const shift = k * 0.97
          const tx = cx + cos(theta) * shift,
            tz = cz - sin(theta) * shift
          const scale = k === 0 ? 1 : 0.71
          thorn(
            tx,
            0.012,
            tz,
            0,
            turn,
            k === 0 ? 0.11 : 0.18 + 0.24 * grow,
            1.34 * scale * power,
            scale * h,
            1.17 * power,
            k === 0 ? quicksilver : 0xbb83ff,
            power,
            0.49 + 0.48 * lock + 0.52 * strike,
            j + 0.31 * k,
          )
        }
        if (abs(age) < 0.37)
          stroke(
            rip,
            pearl,
            2.3,
            strike * fall(0.1, 0.32, push),
            0.067 + 0.18 * strike,
            j,
            cx - 0.2,
            0.08,
            cz,
            cx + 0.63,
            h * 0.48,
            cz,
            cx - 0.18,
            h * 0.97,
            cz,
            cx - 0.56,
            h * 1.36,
            cz + 0.52,
          )
        if (j % 2 === 0) chips(cx, 0.056, cz, push, 1.38, 2.1, 8, quicksilver)
        j++
        next += 1.15
      }
      next -= l
      if (l > 0.035)
        stroke(
          blade,
          quicksilver,
          1.66,
          live,
          0.087 + 0.13 * lock,
          p.d,
          x,
          0.121,
          z,
          x + 0.28 * p.s * l,
          0.31,
          z + 0.28 * p.c * l,
          p.endX - 0.3 * p.s * l,
          0.06,
          p.endZ - 0.3 * p.c * l,
          p.endX,
          0.14,
          p.endZ,
        )
      x = p.endX
      z = p.endZ
    }
    if (abs(age) < 0.36) pipe.focusImpact(x - f.ox, 0.56, z - f.oz, age, 0.72, false)
    // Beat 2: mirrored mercury X-cross snapping at the player's escape spot + endpoint bloom.
    const second = a.marks[1]
    if (!second?.length || a.t < 2.1) return
    const age2 = a.t - a.beats[1]
    const live2 = smooth(2.1, 2.26, a.t) * fall(0.16, 0.84, age2)
    if (live2 <= 0.004) return
    const buckle2 = smooth(-0.15, -0.075, age2) * fall(-0.03, 0, age2)
    const strike2 = smooth(-0.015, 0.085, age2) * fall(0.18, 0.76, age2)
    for (let m = 0; m < second.length; m++) {
      const p = second[m]
      if (p.kind === 0) {
        const u0 = p.x * p.c - p.z * p.s,
          v0 = -(p.x * p.s + p.z * p.c)
        const r2 = 13.45 * 13.45 - u0 * u0
        if (r2 <= 0.25) continue
        const span = Math.sqrt(r2),
          lo = v0 - span,
          hi = v0 + span
        const ax = p.x + p.s * lo,
          az = p.z + p.c * lo,
          bx = p.x + p.s * hi,
          bz = p.z + p.c * hi
        // Razor quicksilver guide & slash beam along each crossed arm
        stroke(
          blade,
          m === 0 ? quicksilver : 0xbb83ff,
          1.7 + 1.1 * strike2,
          live2 * (1 - 0.55 * buckle2),
          0.11 + 0.36 * strike2,
          m + 21,
          ax,
          0.14,
          az,
          ax + (bx - ax) * 0.33,
          0.22 + 0.65 * strike2,
          az + (bz - az) * 0.33,
          ax + (bx - ax) * 0.67,
          0.22 + 0.65 * strike2,
          az + (bz - az) * 0.67,
          bx,
          0.14,
          bz,
        )
        if (strike2 > 0.01)
          stroke(
            rip,
            pearl,
            2.45,
            strike2,
            0.48 * strike2,
            m + 31,
            ax,
            0.25,
            az,
            ax + (bx - ax) * 0.33,
            1.75 * strike2,
            az + (bz - az) * 0.33,
            ax + (bx - ax) * 0.67,
            1.75 * strike2,
            az + (bz - az) * 0.67,
            bx,
            0.25,
            bz,
          )
        for (let k = 0; k < 11; k++) {
          const v = lo + ((hi - lo) * (k + 0.5)) / 11
          const side = k % 2 ? 1 : -1
          const lat = side * (0.52 + 0.68 * strike2)
          const tx = p.x + p.s * v + p.c * lat,
            tz = p.z + p.c * v - p.s * lat
          const push2 = age2 - 0.022 * seed(k + m * 13)
          const spring2 = smooth(-0.01, 0.09, push2)
          const grow2 = spring2 * (1 + 0.24 * fall(0.08, 0.21, push2)) * fall(0.22, 0.72, push2)
          const h2 = (0.24 * (1 - 0.85 * buckle2) + (2.75 + 1.45 * seed(k + m * 7)) * grow2) * live2
          thorn(
            tx,
            0.012,
            tz,
            0,
            p.yaw + (side > 0 ? PI * 0.5 : -PI * 0.5),
            0.16 + 0.26 * grow2,
            1.28 * live2,
            h2,
            1.14 * live2,
            k % 2 ? quicksilver : 0xbb83ff,
            live2,
            0.65 + 0.9 * strike2,
            k + m * 5,
          )
          if (k % 3 === 0) chips(tx, 0.12, tz, push2, 1.85, 2.6, 7, k % 2 ? pearl : quicksilver)
        }
      } else {
        // Endpoint mercury bloom ring
        for (let k = 0; k < 8; k++) {
          const ang = (k * PI) / 4 + 0.2
          const rad = 1.65 + 1.35 * strike2
          const tx = p.x + sin(ang) * rad,
            tz = p.z + cos(ang) * rad
          const h2 = (0.28 * (1 - 0.8 * buckle2) + 3.2 * strike2) * live2
          thorn(
            tx,
            0.012,
            tz,
            0,
            ang,
            0.22 + 0.28 * strike2,
            1.35 * live2,
            h2,
            1.22 * live2,
            k % 2 ? garnet : quicksilver,
            live2,
            0.75 + 1.05 * strike2,
            k + 40,
          )
        }
        chips(p.x, 0.18, p.z, age2, 2.8, 3.2, 12, quicksilver)
      }
    }
    if (abs(age2) < 0.34)
      pipe.focusImpact(second[0].x - f.ox, 0.72, second[0].z - f.oz, age2, 0.86, false)
  }
  const releaseCrown = verdict(draw, pipe, seed)
  function queen(a, f, camera, reduced) {
    const t = a.t,
      d = t - a.beats[0]
    // The mirror sits on the far edge of its trap, leaving Liora visible.
    // All three mirrors can bind the hart, but each only once.
    const end = hunts[1]
    const remaining = (hunts[a.hunted] ?? end) - t
    const tighten = 1 - smooth(0.08, 0.69, remaining)
    for (let j = 0; j < a.glasses.length; j++) {
      const p = a.glasses[j]
      const dt = t - (p.spent || end)
      const k = smooth(0.02, 0.58, t) * fall(0, 0.19, dt)
      const live = !p.spent && signed(p, f.x, f.z) >= 0
      const facing = atan2(camera.position.x + f.ox - p.x, camera.position.z + f.oz - p.z)
      const x = p.x - 1.01 * sin(facing),
        z = p.z - 1.01 * cos(facing)
      const height = k * (2.58 + 0.18 * sin(3 * t + j) + (live ? 0.57 + 0.68 * tighten : 0))
      if (k > 0.002) {
        const intensity = live ? 1.3 + 0.52 * tighten : 0.62
        glass(
          x,
          0.08,
          z,
          -0.14,
          facing,
          0,
          1.16 * k,
          height,
          k,
          live ? mint : quicksilver,
          k,
          intensity,
          +live,
        )
        for (let side = -1; side <= 1; side += 2) {
          const u = side * cos(facing) * k,
            v = -side * sin(facing) * k
          thorn(
            x + 1.09 * u,
            0.04,
            z + 1.09 * v,
            0,
            facing + (side < 0 ? PI : 0),
            0.056,
            k * 0.71,
            height * 0.69,
            k * 0.64,
            live ? gilt : quicksilver,
            k,
            0.71,
            j,
          )
          stroke(
            blade,
            live ? pearl : mint,
            intensity,
            k,
            0.089,
            side,
            x + 1.14 * u,
            height * 0.45,
            z + 1.14 * v,
            x + 1.57 * u,
            height * 0.94,
            z + 1.57 * v,
            x + 0.47 * u,
            height * 0.97,
            z + 0.47 * v,
            x,
            height * 1.28,
            z,
          )
        }
      }
      if (p.spent) chips(p.x, 1.65, p.z, dt, 2.52, 3.26, 24, mint)
    }
    releaseCrown(f, camera, d, !!a.returned, reduced)
  }
  return { trace, queen }
}
