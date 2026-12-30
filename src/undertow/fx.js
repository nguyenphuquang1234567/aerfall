import * as T from 'three'
import { V, rng, TAU } from '../mesh.js'
import { history, splinters } from '../lunarch/sumi.js'
import { ease as s } from './moves.js'
import { flashes, strokes, sprayColour } from './surface.js'
import { whitecaps } from './foam.js'
import { squall } from './squall.js'
import { cutlassWake } from './wake.js'
import { rigging } from './chain.js'
const { sin, cos, min, max, PI } = Math
const pulse = (f, a, b, c, d) => s(a, b, f) * (1 - s(c, d, f))
const unit = (x) => max(0, min(1, x))
const wakeTimes = {
  a: [12],
  b: [13, 32],
  c: [35],
  q: [33],
  e: [54, 116, 126, 142],
  f: [14, 72],
  r: [131, 181],
  dash: [],
}
const shots = {
  a: [19],
  b: [],
  c: [12],
  q: [8, 44],
  e: [19, 81, 93],
  f: [31, 38, 45],
  r: [24, 200],
  dash: [],
}
export function undertowFX(parent, pipe, hero) {
  const group = new T.Group()
  group.name = 'Hải Táng'
  parent.add(group)
  const prop = hero.undertow
  const cutlass = cutlassWake(group, pipe)
  const sail = strokes(group, pipe),
    flare = flashes(group, pipe),
    chain = rigging(group, pipe)
  const foam = whitecaps(group, pipe)
  const spray = splinters(group, pipe, pipe.staffAtlas, 'Hải Táng • spindrift', 520, sprayColour)
  const N = sail.n
  const rand = rng(70597),
    seeds = Float32Array.from({ length: 1536 }, rand)
  const { muzzle, tip, grip, heart, crown } = prop
  const edge = history(),
    hand = history(),
    gun = history(),
    boot = history(),
    hips = history()
  const p = new V(),
    q = new V(),
    v = new V(),
    w = new V(),
    dir = new V(),
    side = new V()
  const lens = new V(),
    right = new V(),
    vertical = new V(),
    back = new V(),
    strike = new V(),
    goal = new V()
  const start = new V(),
    end = new V(),
    bootNow = new V(),
    rootNow = new V()
  const base = new V(),
    aim = new V(),
    blast = new V()
  const gust = squall(sail, spray, flare, prop, seeds, lens, right, vertical, pipe.touch)
  let last = null,
    residual = null
  // Cross-section always faces the camera for single filament-width lines.
  function cord(origin, dest, width, dye, alpha, sag = 0, bow = 0, seed = 0, mode = 0) {
    if (!sail.start(mode, dye, alpha, seed)) return
    dir.subVectors(dest, origin)
    side.crossVectors(dir, lens).normalize()
    if (side.lengthSq() < 0.01) side.copy(right)
    for (let j = 0; j <= N; j++) {
      const u = j / N,
        k = u * (1 - u) * 4
      p.copy(origin)
        .addScaledVector(dir, u)
        .addScaledVector(side, bow * k)
      p.y -= sag * k
      sail.at(j, p, side, width * (mode === 0 ? 0.88 + 0.18 * k : 0.07 + 0.93 * k))
    }
  }
  function chips(origin, age, scale, warm, seed, heavy) {
    const life = heavy ? 36 : 21
    if (age < 0 || age >= life) return
    const count = heavy ? (pipe.touch ? 48 : 89) : pipe.touch ? 9 : 19
    const t = age / life
    for (let i = 0; i < count; i++) {
      const k = 4 * i + seed
      const a = seeds[k] * TAU,
        rand = seeds[k + 1],
        h = seeds[k + 2],
        r = seeds[k + 3]
      const time = unit(t * (1.03 + 1.08 * r))
      const alpha = 1 - s(0.26, 1, time)
      if (alpha < 0.005) continue
      const fly = 1 - (1 - time) ** 3
      const spread = scale * (0.18 + 2.21 * rand) * fly
      w.set(cos(a), heavy ? 0.05 + h * 1.12 : h * 1.83 - 0.73, sin(a))
      p.copy(origin).addScaledVector(w, spread)
      p.y = max(0.032, p.y - scale * (heavy ? 0.86 : 0.31) * time * time)
      q.copy(p).addScaledVector(w, scale * (0.012 + 0.39 * (1 - fly)) * (0.4 + h))
      v.set(-sin(a), cos(i + age * 0.31), cos(a)).multiplyScalar(scale * (0.0024 + 0.016 * r) * alpha)
      spray.add(p, q, v, 0.28 * (rand - 0.5), (rand < warm ? 0.5 : 0) + 0.49 * alpha, alpha)
      if (i % 4 === 0) flare.add(q, scale * (0.061 + 0.136 * h), rand < warm ? 1 : 0, alpha * 0.47, a)
    }
  }
  // A wispy boot trail follows the airborne steps.
  function bootTrail(t, life, swept) {
    if (life < 0.006 || !sail.start(1, 0.17, swept * 0.53, 0.614)) return
    for (let j = 0; j <= N; j++) {
      const u = j / N,
        when = t - u * life
      boot.at(when, p)
      hips.at(when, q)
      v.subVectors(p, q)
      p.addScaledVector(v, -0.062 - 0.135 * u + 0.023 * sin(5 * u + 0.614))
      sail.at(j, p, v, 0.36 * (1 - 0.68 * u))
    }
  }
  function splitFloor(origin, age, size, yaw) {
    if (age < 0 || age > 1) return
    for (let i = 0; i < 11; i++) {
      const a = yaw + i * 2.399 + 1.21 * seeds[32 + i]
      const len = size * (0.27 + 0.62 * seeds[543 + i]) * s(-0.04, 0.31, age)
      if (!sail.start(4, i % 4 === 2 ? 0.85 : 0, 1 - s(0.18, 0.97, age), i * 0.373)) continue
      v.set(-sin(a), 0, cos(a))
      for (let j = 0; j <= N; j++) {
        const u = j / N
        const k = u * 8,
          idx = Math.floor(k),
          r = 711 + i * 10 + idx
        const bend = 0.216 * size * u * ((1 - k + idx) * seeds[r] + (k - idx) * seeds[r + 1] - 0.5)
        p.set(
          origin.x + cos(a) * len * u,
          0.028 + origin.y,
          origin.z + sin(a) * len * u,
        ).addScaledVector(v, bend)
        sail.at(j, p, v, 0.026 * size * (1 - u) * (0.95 + 0.24 * cos(23 * u + i)))
      }
    }
  }
  function drawSuction(center, time, k, radius) {
    if (k < 0.002) return
    for (let i = 0; i < 45; i++) {
      const u = (seeds[400 + i] + time * 0.98) % 1
      const a = seeds[520 + i] * TAU + u
      w.set(cos(a), seeds[660 + i] * 2 - 1, sin(a))
      p.copy(center).addScaledVector(w, radius * (1 - u))
      q.copy(p).addScaledVector(w, -0.115 * radius)
      v.copy(vertical).multiplyScalar(0.008 * radius)
      spray.add(p, q, v, 0.4, 0.36 + (i % 2) * 0.5, k * sin(PI * u))
    }
  }
  function reset() {
    edge.reset()
    hand.reset()
    gun.reset()
    boot.reset()
    hips.reset()
    for (const m of group.children) m.visible = false
    last = residual = null
  }
  function update(g) {
    const a = g.action
    if (!a?.corsair || g.bare || !prop.blade.visible) {
      if (last) reset()
      return
    }
    if (a !== last) {
      const prior = last
      reset()
      // A fast link can leave falling spray from a previous contact.
      // Suppress carry-over on a field rebase or a cinematic close-up.
      if (!g.field && (prior?.id === 'e' || prior?.id === 'f')) residual = prior
      last = a
    }
    const t = a.t,
      f = t * 60,
      id = a.id
    const R = id === 'r',
      E = id === 'e',
      Q = id === 'q',
      F = id === 'f'
    sail.reset(t)
    flare.reset()
    spray.clear()
    hero.nodes.LeftFoot.getWorldPosition(bootNow)
    hero.nodes.Hips.getWorldPosition(rootNow)
    pipe.undertowHeight = rootNow.y
    right.setFromMatrixColumn(pipe.staffAxes, 0)
    vertical.setFromMatrixColumn(pipe.staffAxes, 1)
    lens.setFromMatrixColumn(pipe.staffAxes, 2)
    back.set(sin(g.yaw), 0, cos(g.yaw)).multiplyScalar(-1)
    base.set(0, 0.019, 0)
    strike.set(0, 1.13, 0).addScaledVector(lens, 0.67)
    const trail = min(edge.push(t, tip), id === 'a' ? 0.129 : 0.171)
    hand.push(t, grip)
    gun.push(t, muzzle)
    hips.push(t, rootNow)
    const foot = min(boot.push(t, bootNow), 0.191)
    let intensity = 0
    const swings = wakeTimes[id]
    for (let i = 0; i < swings.length; i++)
      intensity = max(intensity, pulse(f, swings[i] - 10, swings[i] - 3, swings[i] + 5, swings[i] + 14))
    let swept = Q
      ? pulse(f, 12, 22, 35, 40)
      : E
        ? max(pulse(f, 7, 19, 56, 70), pulse(f, 94, 107, 139, 150))
        : F
          ? pulse(f, 10, 18, 30, 48)
          : R
            ? max(pulse(f, 34, 49, 72, 83), pulse(f, 135, 146, 176, 187))
            : id === 'dash'
              ? pulse(f, 0, 6, 14, 24)
              : 0
    if (a.slipStart != null) swept = max(swept, pulse(f - a.slipStart, 0, 3, 11, 21))
    bootTrail(t, foot, swept)
    // Exclude the reversal just before the blade leaves the wind-up.
    const span = id === 'a' || F ? min(trail, t - 4.6 / 60) : trail
    cutlass.blade(edge, hand, t, span, intensity, swept, R || E)
    if (Q && f < 32) gust.ignition(muzzle, f, 0.27, 0.46, pulse(f, 0, 5, 9, 14), 516)
    if (F && f >= 24 && f < 52)
      gust.ignition(muzzle, f, 0.074, 0.51, pulse(f, 24, 29, 47, 52) * 0.84, 114)
    if (E && f >= 130 && f < 146) gust.ignition(tip, f, 0.087, 0.89, pulse(f, 130, 137, 141, 146), 217)
    flare.add(tip, 0.291, 0.23, intensity * 0.87, 0.66)
    const open = Q
      ? pulse(f, 7, 12, 22, 32)
      : E
        ? pulse(f, 90, 96, 107, 116)
        : id === 'c'
          ? pulse(f, 12, 14, 23, 33)
          : 0
    if (open > 0.001) {
      goal.copy(strike).lerp(muzzle, 1 - open)
      cord(muzzle, goal, 0.059, 0.64, open, 0.39 * (1 - open), sin(18 * t) * 0.31 * (1 - open), 0.5)
      flare.add(goal, 0.34, 0.92, open, 0.47)
    }
    const rope = E ? pulse(f, 26, 31, 64, 73) : R ? pulse(f, 32, 41, 66, 79) : 0
    if (rope > 0.001) {
      goal.copy(back).multiplyScalar(R ? 1.87 : 2.65)
      goal.y = R ? 11.34 : 8.78
      if (R && prop.anchor.visible) goal.lerp(crown, s(54, 68, f))
      goal.lerp(muzzle, 1 - rope)
      cord(muzzle, goal, 0.061, 0.78, rope, 0.26, 0.38 * (1 - rope) * sin(t * 12), 0.33)
      flare.add(muzzle, 0.26, 1, rope, 0.37)
    }
    // The barrel shot hits the gem. Leave the explosion in place after the iron is gone.
    if (R && prop.anchor.visible && f < 208) blast.copy(heart)
    const fire = shots[id]
    for (let i = 0; i < fire.length; i++) {
      const age = f - fire[i]
      if (age < -6 || age > 8) continue
      const heat = pulse(age, -6, -1, 0, 3)
      const close = R && i === 0
      if (age < 0) flare.add(muzzle, close ? 0.124 : 0.282, 0.19, heat * 0.79, 0.38)
      else {
        gun.at(fire[i] / 60, start)
        end.copy(R && i === 1 ? blast : strike)
        if (F) end.addScaledVector(right, (i - 1) * 0.21)
        const bloom = 1 - s(0.18, 6, age)
        gust.salvo(start, end, age, close ? 0.36 : R ? 1.14 : 0.69, i)
        end.lerp(start, 1 - s(-0.6, R || (Q && i === 0) ? 4 : 2, age))
        cord(start, end, 0.13 * bloom, 0.78, bloom, 0, 0, i * 0.67)
        if (!close) cord(start, end, 0.27 * bloom, 0.21, bloom * 0.81, 0, 0.05, i * 0.67, 1)
        if (bloom > 0.01) chips(start, age * 2.58, close ? 0.12 : 0.36, 0.94, 327, false)
      }
    }
    for (let i = 0; i < a.move.hit.length; i++) {
      const kind = a.move.kinds[i],
        age = f - a.move.hit[i] * 60
      if (age < 0 || age > 54 || !(a.confirmed & (1 << i))) continue
      const heavy = kind === 'plunge' || kind === 'anchor' || kind === 'broadside' || kind === 'cross'
      const weight = R && heavy ? 2.14 : heavy ? 1.43 : kind === 'shot' ? 0.68 : 0.79
      const hot = kind === 'shot' || kind === 'broadside' || kind === 'hook'
      let angle =
        kind === 'cross'
          ? 0.716
          : kind === 'shot'
            ? 0.62 - 0.12 * (i % 3)
            : (i % 2 === 0 ? 0.67 : -0.88) + 0.085 * i + (Q ? -0.48 : F ? 0.45 : id === 'b' ? 0.62 : 0)
      if (kind === 'cut' && age < 18) {
        // Carry the incoming edge through the target during the contact hold.
        const at = a.move.hit[i]
        edge.at(at, p)
        edge.at(at - 2.25 / 60, q)
        v.subVectors(p, q)
        const x = v.dot(right)
        const y = v.dot(vertical)
        if (v.lengthSq() > 1e-6)
          angle = Math.atan2(y, (x < 0 ? -1 : 1) * max(Math.abs(x), 0.54 * Math.hypot(v.x, v.z)))
      }
      const alpha = 1 - s(1, heavy ? 14 : 8, age)
      if (R && heavy) strike.copy(blast).addScaledVector(lens, 0.24)
      if (kind === 'plunge') strike.y = 0.38
      if (!R || heavy || f >= 36) {
        flare.add(strike, weight * (heavy ? 1.18 : 0.83), hot ? 0.97 : 0.19, alpha * 0.89, angle + 0.96)
        chips(strike, age, weight * 0.87, hot ? 0.93 : 0.62, i * 77, heavy)
        if (kind === 'shot' || kind === 'hook') {
          aim.subVectors(strike, muzzle).normalize()
          gust.powder(strike, aim, age, Q ? 1.04 : 0.89, i * 19)
          gust.cut(strike, age * 1.23, 0.94, angle, 0.38, kind)
        }
        if (kind === 'cut' || kind === 'cross')
          gust.cut(strike, age, kind === 'cross' ? 2.14 : E || Q ? 1.45 : 1.13, angle, 0.083, kind)
      }
      if (age < 18 && age >= 0)
        pipe.focusImpact(
          strike.x,
          strike.y,
          strike.z,
          age / 60,
          (heavy ? 0.93 : 0.22) * (1 - s(1, 18, age)),
          false,
        )
    }
    if (F) {
      const pull = pulse(f, 41, 54, 69, 73)
      const fuse = pulse(f, 33, 51, 65, 72)
      if (pull > 0.001 || fuse > 0.001) {
        for (let i = 0; i < 2; i++) {
          const sign = i ? 1 : -1
          end
            .copy(strike)
            .addScaledVector(right, sign * (1.58 - 1.42 * s(61, 72, f)))
            .addScaledVector(vertical, 0.89 - 0.82 * s(61, 72, f))
          start.copy(strike).multiplyScalar(2).sub(end)
          cord(start, end, 0.074, 0.16, fuse, 0.01, 0, i)
          cord(start, end, 0.39, 0.035, fuse * 0.88, 0.03, 0.039, i, 7)
          cord(end, start, 0.213, 0.13, fuse, 0.023, 0, i, 1)
          cord(
            i ? tip : muzzle,
            end,
            0.056,
            i,
            pull,
            0.54 * (1 - s(50, 67, f)),
            sign * 0.27 * (1 - s(60, 70, f)),
            i,
          )
          flare.add(end, 0.39, i, pull, 0.64)
        }
        drawSuction(strike, t, fuse, 1.86)
      }
    }
    if (E) gust.undertow(f, a.dir, a.side)
    const wake = R && f >= 10 ? null : residual
    const remnant = wake ? (wake.t + t) * 60 : 0
    const dive = E ? f : wake?.id === 'e' ? remnant : 0
    const heading = E ? a.dir : wake?.dir
    if (dive >= 133 && dive < 174) {
      gust.plunge(dive, base, heading)
      splitFloor(base, (dive - 142) / 31, 3.39, heading)
    }
    if (wake && f < 23 && wake.confirmed & (1 << (wake.move.hit.length - 1))) {
      if (wake.id === 'e') {
        strike.y = 0.38
        chips(strike, remnant - 142, 1.91 * 0.84, 0.47, 6 * 77, true)
      } else if (wake.id === 'f') {
        chips(strike, remnant - 72, 1.91 * 0.84, 0.47, 4 * 77, true)
      }
    }
    if (R) {
      chain(f, crown, a.dir)
      gust.sinking(f, a.dir, base, blast)
      const tension = pulse(f, 177, 198, 202, 205)
      if (tension > 0.003) drawSuction(heart, t, tension, 2.47)
      if (f >= 164) splitFloor(base, (f - 164) / 85, 6.77, a.dir)
    }
    if (dive >= 142 && dive < 174) foam('e', dive, heading)
    else foam(id, f, a.dir, a, lens)
    cutlass.draw()
    sail.draw()
    flare.draw()
    spray.draw()
  }
  return {
    reset,
    update,
    warm() {
      for (const o of group.children) o.visible = true
    },
    dispose() {
      for (const o of group.children) {
        o.geometry.dispose()
        o.material.dispose()
        if (o.isInstancedMesh) o.dispose()
      }
      group.removeFromParent()
    },
  }
}
