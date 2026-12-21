import { V } from '../mesh.js'
import { smooth } from '../combat.js'
import { ink, indigo, blue, ice, frost, white, bronze, gold, sun } from './materials.js'
const { sin, cos, PI, max, min, floor } = Math
const rand = (n) => {
  const x = sin(n * 37.01 + 1.86) * 3871.766
  return x - floor(x)
}
// Build a two-scale leader with a hot return stroke on its windward edge.
// A branch inherits the exact point where it split, including displacement.
export function discharge(flash, wind, pipe) {
  const p = new V(),
    q = new V(),
    axis = new V(),
    side = new V(),
    up = new V(),
    cross = new V(),
    end = new V()
  const a = new V(),
    b = new V(),
    c = new V(),
    d = new V(),
    tip = new V(),
    last = new V(),
    fork = new V()
  const lift = new V(0, 1, 0)
  const touch = pipe.touch
  return function arc(from, to, time, seed, size, life = 1, detail = true, warm = false) {
    if (life < 0.01 || size < 0.0001) return
    const dist = axis.subVectors(to, from).length()
    if (dist < 0.01) return
    axis.multiplyScalar(1 / dist)
    side.crossVectors(axis, lift)
    if (side.lengthSq() < 0.0001) side.set(1, 0, 0)
    side.normalize()
    up.crossVectors(axis, side)
    const key = seed + floor(time * (pipe.reduced ? 9 : 21)) * 19
    const n = detail ? (touch ? 18 : 26) : 10
    const range = min(1.33, dist * 0.094)
    const color = warm ? gold : ice,
      glow = warm ? sun : white
    cross.setFromMatrixColumn(pipe.staffAxes, 0)
    if (Math.abs(cross.dot(axis)) > 0.77) cross.setFromMatrixColumn(pipe.staffAxes, 1)
    p.copy(from)
    for (let i = 1; i <= n; i++) {
      const u = i / n,
        env = sin(PI * u) * range
      q.lerpVectors(from, to, u)
        .addScaledVector(side, env * (0.63 * sin(12 * u + key) + 0.99 * (rand(i + key) - 0.5)))
        .addScaledVector(up, env * (0.58 * cos(16 * u + key * 0.72) + 0.92 * (rand(i * 3 + key) - 0.5)))
      const w = size * (0.94 + 0.38 * rand(i + key)) * (1 - 0.43 * u)
      flash.wire(p, q, w * 1.79, w * 1.65, indigo, 0.82 * life)
      flash.wire(p, q, w, w * 0.97, color, life)
      flash.wire(p, q, w * 0.42, w * 0.31, glow, life)
      if (detail) {
        a.copy(p).addScaledVector(cross, -w * 7)
        b.copy(p).addScaledVector(cross, w * 7)
        c.copy(q).addScaledVector(cross, -w * 7)
        d.copy(q).addScaledVector(cross, w * 7)
        wind.quad(a, b, c, d, color, glow, 0.35 * life, 0.41 * life, (i - 1) / n, 0, u, 1)
        if (i % 5 === 2 && i < n - 2) {
          end
            .copy(q)
            .addScaledVector(side, range * (i % 2 ? 1 : -1) * (1.08 + rand(key + i)))
            .addScaledVector(up, range * 0.67)
            .addScaledVector(axis, dist * (0.13 + 0.17 * rand(i + 2)))
          last.copy(q)
          for (let j = 1; j <= 6; j++) {
            const v = j / 6
            fork.lerpVectors(q, end, v).addScaledVector(up, (rand(key + j + i) - 0.5) * 0.67 * range)
            tip
              .lerpVectors(last, fork, 0.44)
              .addScaledVector(side, range * (0.31 * rand(j * 7 + i) - 0.155))
            const h = w * 0.41 * (1 - 0.91 * v)
            flash.wire(last, tip, h, h * 0.71, color, life)
            flash.wire(tip, fork, h * 0.71, h * 0.56, glow, life)
            last.copy(fork)
          }
        }
      }
      p.copy(q)
    }
  }
}
export function history(pipe, wind, glint) {
  const n = 40,
    path = Array.from({ length: n }, () => ({ at: -10, p: new V(), a: new V(), b: new V() }))
  const p = new V(),
    q = new V(),
    u = new V(),
    v = new V(),
    axis = new V(),
    a = new V(),
    b = new V(),
    d = new V(),
    e = new V()
  let cursor = 0,
    prev = -1
  return {
    reset() {
      prev = -1
      for (const sample of path) sample.at = -10
    },
    trace(g, rig, origin) {
      const t = g.time,
        act = g.action
      // Only integrate attack samples. Running and turning also exceed
      // the wake threshold, especially at the outer face of the hammer.
      if (!act) {
        if (prev >= 0) this.reset()
        return
      }
      if (prev > t || t - prev > 0.14) this.reset()
      if (t > prev) {
        const sample = path[(cursor = (cursor + 1) % n)]
        sample.at = prev = t
        sample.p.copy(rig.head).add(origin)
        sample.a.copy(rig.cap).add(origin)
        sample.b.copy(rig.other).add(origin)
      }
      const goldTrail = act?.recall || act?.caught || g.chimes
      const length = act?.id === 'r' ? 0.227 : act?.remote ? 0.141 : 0.164
      axis.setFromMatrixColumn(pipe.staffAxes, 1)
      for (let i = 1; i < n; i++) {
        const current = path[(cursor - i + 1 + n) % n],
          prior = path[(cursor - i + n) % n]
        const age = (t - prior.at) / length
        if (age > 1) break
        p.subVectors(current.p, origin)
        q.subVectors(prior.p, origin)
        const speed = p.distanceTo(q) / max(0.001, current.at - prior.at)
        const alpha = smooth(1.82, 6.8, speed) * (1 - age * age)
        if (alpha < 0.003 || speed > 249) continue
        const width = min(0.53, 0.123 + speed * 0.014) * (1 - age * 0.8)
        u.lerpVectors(current.a, current.p, 0.61)
          .sub(origin)
          .addScaledVector(axis, width * 0.69)
        v.lerpVectors(current.b, current.p, 0.61)
          .sub(origin)
          .addScaledVector(axis, -width * 0.69)
        a.lerpVectors(prior.a, prior.p, 0.61)
          .sub(origin)
          .addScaledVector(axis, width * 0.66)
        b.lerpVectors(prior.b, prior.p, 0.61)
          .sub(origin)
          .addScaledVector(axis, -width * 0.66)
        wind.quad(
          u,
          v,
          a,
          b,
          blue,
          ice,
          alpha,
          0.95 * alpha,
          1 - (t - current.at) / length,
          0,
          1 - age,
          1,
        )
        glint.wire(p, q, width * 0.089, width * 0.065, goldTrail ? sun : frost, alpha)
        d.subVectors(current.a, origin)
        e.subVectors(prior.a, origin)
        glint.wire(d, e, 0.016 * (1 - age), 0.009 * (1 - age), gold, alpha)
        d.subVectors(current.b, origin)
        e.subVectors(prior.b, origin)
        glint.wire(d, e, 0.01, 0.007, ice, alpha * 0.81)
      }
    },
  }
}
const obsidian = [0.014, 0.018, 0.036],
  slate = [0.052, 0.068, 0.115],
  charGold = [0.46, 0.2, 0.032]
// Ground impact choreography:
// 1. Ground-conforming jagged tectonic crater & sharp cathedral storm compass (CRATER via st.x < -10)
// 2. Sculpted 3D concave fluted storm-crown & fast ground shock-collar (SURGE via st.x > 10)
// 3. Tapered jagged obsidian/slate rock splinters rising in anticipation & erupting outward (METAL)
// 4. Velocity-aligned HDR spark needles + slender 3D leaping ground-skim lightning
export function rupture(stone, flash, wind, arc, touch) {
  const p = new V(),
    q = new V(),
    r = new V(),
    s = new V(),
    ctr = new V(),
    ex = new V(),
    ey = new V(),
    ez = new V()
  const b0 = new V(),
    b1 = new V(),
    b2 = new V(),
    b3 = new V(),
    apex = new V(),
    tail = new V()
  const dye = [0, 0, 0]
  // Asymmetric jagged rock splinter (double-ended tapered irregular shard — never a boxy cube).
  function shard(cx, cy, cz, yaw, pitch, roll, rx, ry, rz, skew, colBase, colEdge, alpha) {
    const cY = cos(yaw),
      sY = sin(yaw),
      cP = cos(pitch),
      sP = sin(pitch),
      cR = cos(roll),
      sR = sin(roll)
    ex.set(cY * cP, sY * cP, -sP)
    ey.set(cY * sP * sR - sY * cR, sY * sP * sR + cY * cR, cP * sR)
    ez.set(cY * sP * cR + sY * sR, sY * sP * cR - cY * sR, cP * cR)
    b0.set(cx, cy, cz).addScaledVector(ex, rx).addScaledVector(ey, ry * 0.14).addScaledVector(ez, rz * 0.2)
    b1.set(cx, cy, cz).addScaledVector(ex, -rx * 0.25).addScaledVector(ey, -ry * 0.1).addScaledVector(ez, rz)
    b2.set(cx, cy, cz).addScaledVector(ex, -rx * 0.92).addScaledVector(ey, ry * 0.08).addScaledVector(ez, -rz * 0.28)
    b3.set(cx, cy, cz).addScaledVector(ex, rx * 0.22).addScaledVector(ey, -ry * 0.16).addScaledVector(ez, -rz * 0.85)
    apex.set(cx, cy, cz).addScaledVector(ex, rx * skew).addScaledVector(ey, ry * 1.45).addScaledVector(ez, rz * skew * 0.6)
    tail.set(cx, cy, cz).addScaledVector(ex, -rx * skew * 0.5).addScaledVector(ey, -ry * 0.68)
    stone.quad(tail, b0, b1, apex, colBase, colEdge, alpha, alpha)
    stone.quad(tail, b1, b2, apex, obsidian, colBase, alpha, alpha)
    stone.quad(tail, b2, b3, apex, obsidian, colEdge, alpha, alpha)
    stone.quad(tail, b3, b0, apex, colBase, colEdge, alpha, alpha)
  }
  return function burst(at, age, power, large = false, time = 0) {
    const maxAge = large ? 1.48 : 1.06
    const minAge = large ? -0.83 : -0.14
    if (age < minAge || age > maxAge) return
    const scale = power * (large ? 1.56 : 1)
    const hit = max(0, age)
    const baseY = at.y < 0.2 ? 0.048 : at.y + 0.032

    // 1. Ground-conforming crater scorch, branching tectonic fissures & sharp cathedral compass.
    if (age > -0.24) {
      const pre = age < 0 ? smooth(-0.24, -0.01, age) : 1
      const cAlpha = pre * (1 - smooth(large ? 0.92 : 0.56, maxAge, hit))
      if (cAlpha > 0.01) {
        const cSpread = age < 0 ? 0.22 + 0.34 * pre : 0.26 + 0.74 * (1 - Math.exp(-hit * 13.5))
        const heat = age < 0 ? 0.35 + 0.45 * pre : Math.exp(-hit * (large ? 1.85 : 2.85))
        const maxR = (large ? 3.55 : 2.45) * scale
        const seg = touch ? 14 : 18
        dye[0] = heat
        dye[1] = cSpread
        dye[2] = large ? 0.8 : 0.32
        ctr.set(at.x, baseY, at.z)
        for (let i = 0; i < seg; i++) {
          const a0 = (2 * PI * i) / seg,
            a1 = (2 * PI * (i + 1)) / seg
          const c0 = cos(a0),
            s0 = sin(a0),
            c1 = cos(a1),
            s1 = sin(a1)
          p.set(at.x + c0 * maxR, baseY, at.z + s0 * maxR)
          q.set(at.x + c1 * maxR, baseY, at.z + s1 * maxR)
          wind.vertex(ctr, dye, cAlpha, -20, 0)
          wind.vertex(p, dye, cAlpha, -20 + c0, s0)
          wind.vertex(q, dye, cAlpha, -20 + c1, s1)
        }
      }
    }

    // 2. Sculpted 3D fluted storm-crown chalice + fast ground-skimming shock collar.
    const crownDur = large ? 0.68 : 0.48
    if (hit > 0 && hit < crownDur) {
      const crownLife = smooth(0, 0.032, hit) * (1 - smooth(large ? 0.22 : 0.14, crownDur, hit))
      if (crownLife > 0.01) {
        const wave = 1 - Math.exp(-hit * 9.5)
        const seg = large ? (touch ? 18 : 24) : touch ? 14 : 18
        const rows = 3
        const colLo = large ? bronze : indigo,
          colHi = large ? gold : ice
        const rBase = (0.34 + 1.38 * wave) * scale
        const hPeak = (large ? 2.45 : 1.52) * scale * (0.45 + 0.55 * wave) * (0.42 + 0.58 * crownLife)
        const lipFlare = (0.72 + 1.15 * wave) * scale
        for (let i = 0; i < seg; i++) {
          const u0 = i / seg,
            u1 = (i + 1) / seg
          const a0 = 2 * PI * u0,
            a1 = 2 * PI * u1
          const c0 = cos(a0),
            s0 = sin(a0),
            c1 = cos(a1),
            s1 = sin(a1)
          const fl0 = 0.68 + 0.38 * sin(a0 * 5 + 0.7) + 0.22 * cos(a0 * 9 - 1.2)
          const fl1 = 0.68 + 0.38 * sin(a1 * 5 + 0.7) + 0.22 * cos(a1 * 9 - 1.2)
          for (let j = 0; j < rows; j++) {
            const v0 = j / rows,
              v1 = (j + 1) / rows
            const curve0 = v0 * v0 * (0.35 + 0.65 * v0),
              curve1 = v1 * v1 * (0.35 + 0.65 * v1)
            const r00 = rBase + lipFlare * curve0 * (0.76 + 0.24 * fl0)
            const r10 = rBase + lipFlare * curve0 * (0.76 + 0.24 * fl1)
            const r01 = rBase + lipFlare * curve1 * (0.76 + 0.24 * fl0)
            const r11 = rBase + lipFlare * curve1 * (0.76 + 0.24 * fl1)
            const y00 = baseY + hPeak * Math.pow(v0, 0.78) * (0.42 + 0.58 * fl0)
            const y10 = baseY + hPeak * Math.pow(v0, 0.78) * (0.42 + 0.58 * fl1)
            const y01 = baseY + hPeak * Math.pow(v1, 0.78) * (0.42 + 0.58 * fl0)
            const y11 = baseY + hPeak * Math.pow(v1, 0.78) * (0.42 + 0.58 * fl1)
            p.set(at.x + c0 * r00, y00, at.z + s0 * r00)
            q.set(at.x + c0 * r01, y01, at.z + s0 * r01)
            r.set(at.x + c1 * r10, y10, at.z + s1 * r10)
            s.set(at.x + c1 * r11, y11, at.z + s1 * r11)
            wind.quad(
              p,
              q,
              r,
              s,
              j === 0 ? colLo : colHi,
              colHi,
              crownLife * (j === 0 ? 0.78 : 0.72),
              crownLife * (j === rows - 1 ? 0.44 : 0.74),
              20 + u0,
              v0,
              20 + u1,
              v1,
            )
          }
        }
      }
      // Fast low ground-skimming supersonic collar right after impact.
      const collarDur = large ? 0.34 : 0.22
      if (hit < collarDur) {
        const k = smooth(0, 0.025, hit) * (1 - smooth(0.08, collarDur, hit))
        const fast = 1 - Math.exp(-hit * 14)
        const rIn = (0.35 + 1.55 * fast) * scale
        const rOut = (0.85 + 2.55 * fast) * scale
        const hCol = (0.12 + 0.24 * fast) * scale * k
        const seg = touch ? 14 : 18
        for (let i = 0; i < seg; i++) {
          const u0 = i / seg,
            u1 = (i + 1) / seg
          const a0 = 2 * PI * u0,
            a1 = 2 * PI * u1
          const c0 = cos(a0),
            s0 = sin(a0),
            c1 = cos(a1),
            s1 = sin(a1)
          p.set(at.x + c0 * rIn, baseY + 0.03, at.z + s0 * rIn)
          q.set(at.x + c0 * rOut, baseY + hCol, at.z + s0 * rOut)
          r.set(at.x + c1 * rIn, baseY + 0.03, at.z + s1 * rIn)
          s.set(at.x + c1 * rOut, baseY + hCol, at.z + s1 * rOut)
          wind.quad(
            p,
            q,
            r,
            s,
            large ? gold : blue,
            large ? sun : ice,
            k * 0.76,
            k * 0.32,
            20 + u0,
            0.14,
            20 + u1,
            0.78,
          )
        }
      }
    }

    // 3. Chiseled obsidian/slate stone splinters (levitate before R, erupt & tumble cleanly after).
    const lift = large ? smooth(-0.83, -0.06, age) : 1
    const slabLife = lift * (1 - smooth(large ? 0.36 : 0.22, large ? 1.12 : 0.82, hit))
    if (slabLife > 0.01) {
      const slabCount = large ? (touch ? 18 : 28) : touch ? 10 : 16
      for (let i = 0; i < slabCount; i++) {
        const theta = i * 2.39996 + 0.41
        const dx = cos(theta),
          dz = sin(theta)
        const s0 = rand(i + 3),
          s1 = rand(i * 5 + 11),
          s2 = rand(i * 9 + 29)
        const speed = (1.55 + 3.55 * s0) * scale
        const rDist = (0.48 + 0.92 * s1) * scale + hit * speed * (1 - 0.16 * hit)
        const preY = (0.12 + 0.96 * s2) * lift * lift * scale
        const vy0 = (2.1 + 3.4 * s2) * scale
        const yPos = age < 0 ? baseY + preY : max(baseY + 0.02, baseY + preY + vy0 * hit - 9.6 * hit * hit)
        // Compact, sharp fractured stone splinters (never giant blocky cubes).
        const sz = (0.024 + 0.044 * s1) * min(scale, 1.85) * (0.35 + 0.65 * slabLife)
        const spin = (2.1 + 4.4 * s0) * (i % 2 ? 1 : -1)
        const tilt = age < 0 ? 0.25 * lift + 0.16 * sin(age * 9 + i) : 0.45 + hit * spin
        const isGilt = i % 5 === 0
        shard(
          at.x + dx * rDist,
          yPos,
          at.z + dz * rDist,
          theta + hit * spin * 0.7,
          tilt,
          s2 * 3.1 + hit * spin * 0.5,
          sz * (0.72 + 0.55 * s0),
          sz * (1.25 + 0.85 * s2),
          sz * (0.58 + 0.45 * s1),
          (s1 - 0.5) * 0.58,
          obsidian,
          isGilt ? charGold : slate,
          slabLife,
        )
      }
    }

    // 4. Crisp velocity-aligned HDR spark needles erupting from the fracture.
    if (hit > 0 && hit < (large ? 0.92 : 0.64)) {
      const spLife = 1 - smooth(large ? 0.14 : 0.08, large ? 0.9 : 0.62, hit)
      const spCount = large ? (touch ? 20 : 36) : touch ? 12 : 18
      for (let i = 0; i < spCount; i++) {
        const theta = i * 2.39996 + 1.13
        const dx = cos(theta),
          dz = sin(theta)
        const s0 = rand(i * 3 + 71),
          s1 = rand(i * 7 + 19)
        const vr = (2.9 + 5.8 * s0) * scale
        const vy0 = (2.8 + 5.4 * s1) * scale
        const px = at.x + dx * (0.28 * scale + vr * hit)
        const py = baseY + 0.08 + vy0 * hit - 7.8 * hit * hit
        const pz = at.z + dz * (0.28 * scale + vr * hit)
        if (py < baseY) continue
        const vx = dx * vr,
          vy = vy0 - 15.6 * hit,
          vz = dz * vr
        const spd = Math.hypot(vx, vy, vz)
        if (spd < 0.05) continue
        const len = min(0.75 * scale, (0.11 + 0.068 * spd) * scale) * (0.35 + 0.65 * spLife)
        const w = (0.011 + 0.014 * s1) * min(scale, 1.9) * spLife
        p.set(px, py, pz)
        q.set(px + (vx / spd) * len, py + (vy / spd) * len, pz + (vz / spd) * len)
        const warm = large ? i % 3 !== 0 : i % 3 === 0
        flash.point(p, q, w, warm ? bronze : blue, warm ? sun : white, spLife)
      }
    }

    // 5. Slender, razor-sharp 3D leaping ground-skim lightning arcs.
    const arcDur = large ? 0.48 : 0.32
    if (arc && hit > 0 && hit < arcDur) {
      const arcLife = smooth(0, 0.025, hit) * (1 - smooth(0.08, arcDur, hit))
      if (arcLife > 0.02) {
        const nArcs = large ? (touch ? 4 : 6) : touch ? 2 : 4
        const reach = (1.65 + 1.25 * (1 - Math.exp(-hit * 10))) * scale
        for (let i = 0; i < nArcs; i++) {
          const ang = (2 * PI * i) / nArcs + (rand(i * 13 + 5) - 0.5) * 0.55
          const len = reach * (0.72 + 0.45 * rand(i * 7 + 3))
          p.set(at.x + cos(ang) * 0.22 * scale, baseY + 0.2 * scale, at.z + sin(ang) * 0.22 * scale)
          q.set(at.x + cos(ang) * len, baseY + 0.07, at.z + sin(ang) * len)
          arc(
            p,
            q,
            time + hit,
            101 + i * 17,
            (large ? 0.032 : 0.021) * min(scale, 1.8) * arcLife,
            arcLife,
            large && i < 3,
            large && i % 2 === 0,
          )
        }
      }
    }
  }
}
