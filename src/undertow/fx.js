import * as T from 'three'
import { V, rng, TAU } from '../mesh.js'
import { history, splinters } from '../lunarch/sumi.js'
import { ease as s } from './moves.js'
import { flashes, strokes, sprayColour } from './surface.js'
import { whitecaps } from './foam.js'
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
    head = new V(),
    blast = new V()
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
  function cross(point, age, size, dye, tilt) {
    if (age < 0 || age > 16) return
    const k = s(0, 4, age),
      alpha = 1 - s(1, 15, age)
    for (let h = 0; h < 2; h++) {
      const a = tilt + h * 1.66
      w.copy(right).multiplyScalar(cos(a)).addScaledVector(vertical, sin(a))
      start.copy(point).addScaledVector(w, -size * (0.34 + 0.79 * k))
      end.copy(point).addScaledVector(w, size * (0.83 + 0.47 * k))
      cord(start, end, 0.146 * size * alpha, h ? dye : 0, alpha, 0, 0.036 * size, h * 0.88, 2)
    }
  }
  function chips(origin, age, scale, warm, seed, heavy) {
    const life = heavy ? 50 : 22
    if (age < 0 || age >= life) return
    const count = heavy ? (pipe.touch ? 74 : 131) : pipe.touch ? 15 : 30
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
      const spread = scale * (0.11 + 1.76 * rand) * fly
      w.set(cos(a), heavy ? 0.05 + h * 1.12 : h * 1.83 - 0.73, sin(a))
      p.copy(origin).addScaledVector(w, spread)
      p.y = max(0.032, p.y - scale * (heavy ? 0.86 : 0.31) * time * time)
      q.copy(p).addScaledVector(w, scale * (0.016 + 0.51 * (1 - fly)) * (0.4 + h))
      v.set(-sin(a), cos(i + age * 0.31), cos(a)).multiplyScalar(scale * (0.006 + 0.035 * r) * alpha)
      spray.add(p, q, v, 0.28 * (rand - 0.5), (rand < warm ? 0.5 : 0) + 0.49 * alpha, alpha)
      if (i % 6 === 0) flare.add(q, scale * (0.017 + 0.12 * h), rand < warm ? 1 : 0, alpha * 0.86, a)
    }
  }
  // Sample the two moving ends of the cutlass instead of rotating a stock arc.
  function ribbon(leading, trailing, t, life, intensity, width, dye, mode, seed) {
    if (life < 0.006 || !sail.start(mode, dye, intensity, seed)) return
    for (let j = 0; j <= N; j++) {
      const u = j / N,
        when = t - u * life
      leading.at(when, p)
      trailing.at(when, q)
      v.subVectors(p, q)
      p.addScaledVector(v, -0.19 + 0.061 * sin(5 * u + seed))
      sail.at(j, p, v, width * (1 - 0.68 * u))
    }
  }
  // Cresting jets have their own take-off direction and cross-section.
  // The back of the wave rises first, then the lip rolls forward and tears.
  function breaker(origin, age, size, dye, n, seed, yaw, wall) {
    if (age < 0 || age > 1) return
    const alpha = 1 - s(0.24, 0.94, age)
    for (let i = 0; i < n; i++) {
      const key = seed + 4 * i
      const z = seeds[key],
        y = seeds[key + 1],
        b = seeds[key + 2],
        r = seeds[key + 3]
      const a = yaw + (wall ? (i % 2 ? 1 : -1) * (0.28 + z * 1.22) : (TAU * (i + 0.63 * z)) / n)
      const k = unit((age - 0.133 * z) * 1.34)
      const swell = 1 - (1 - k) ** 3
      const jet = size * (0.47 + 0.73 * r) * (0.27 + 0.81 * swell)
      const rise = size * (0.27 + 0.92 * y) * (0.21 + 0.96 * sin(PI * k ** 0.83))
      const thickness = jet * (0.063 + 0.11 * b)
      const color = i % 7 === 0 ? 0.95 : dye
      if (!sail.start(3, color, alpha * (0.73 + 0.24 * y) * s(-0.01, 0.064, k) * (1 - s(0.64, 1, k)), z))
        continue
      const bend = (i % 2 ? 1 : -1) * (0.23 + 0.92 * b)
      for (let j = 0; j <= N; j++) {
        const u = j / N,
          h = u * (2 - u),
          curl = s(0.54, 1, u)
        const theta = a + bend * (u * 0.56 + 0.15 * curl + 0.047 * sin(7 * u + z * 12 + k * 3))
        const d = jet * (0.04 + u * (0.78 + 0.22 * r) + 0.35 * curl) + size * k * 0.32
        const height =
          rise *
          (h * (0.38 + 0.74 * u) -
            (0.11 + 0.59 * k) * curl * curl +
            0.057 * sin(12 * u + b * 43 - k * 4) * u)
        p.set(origin.x + cos(theta) * d, origin.y + height - 0.097, origin.z + sin(theta) * d)
        const twist = 0.15 + sin(5 * u + z * 15 + k * 1.86) * 0.54 + 0.83 * curl
        v.set(-sin(theta) * twist, 1.22 - 0.64 * curl, cos(theta) * twist)
        sail.at(j, p, v, thickness * (0.09 + 1.03 * sin(PI * u) ** 0.67) * (0.94 - 0.35 * age))
      }
    }
  }
  function splitFloor(origin, age, size, yaw) {
    if (age < 0 || age > 1) return
    for (let i = 0; i < 11; i++) {
      const a = yaw + i * 2.399 + 0.83 * seeds[32 + i]
      const len = size * (0.27 + 0.62 * seeds[543 + i]) * s(-0.04, 0.31, age)
      if (!sail.start(4, i % 4 === 2 ? 0.85 : 0, 1 - s(0.18, 0.97, age), i * 0.373)) continue
      v.set(-sin(a), 0, cos(a))
      for (let j = 0; j <= N; j++) {
        const u = j / N
        const k = u * 8,
          idx = Math.floor(k),
          r = 711 + i * 10 + idx
        const bend = 0.216 * size * u * ((1 - k + idx) * seeds[r] + (k - idx) * seeds[r + 1] - 0.5)
        p.set(origin.x + cos(a) * len * u, 0.028 + origin.y, origin.z + sin(a) * len * u).addScaledVector(
          v,
          bend,
        )
        sail.at(j, p, v, 0.049 * size * (1 - u) * (0.95 + 0.24 * cos(23 * u + i)))
      }
    }
  }
  function spiral(f, yaw) {
    const alpha = pulse(f, 102, 116, 132, 147)
    if (alpha < 0.005) return
    for (let i = 0; i < 3; i++) {
      const theta = yaw + (f - 113) * 0.196 + i * 2.09
      if (!sail.start(1, i === 1 ? 0.67 : 0.04, alpha, 0.32 * i)) continue
      for (let j = 0; j <= N; j++) {
        const u = j / N,
          angle = theta - u * (1.73 + 0.75 * i)
        const radius = 1.12 + 1.11 * u + 0.37 * sin(3 * u + i)
        p.set(
          cos(angle) * radius,
          0.47 + i * 0.26 + u * (0.87 + 0.27 * i) + 0.41 * sin(angle + 2),
          sin(angle) * radius,
        )
        v.set(cos(angle), 0.83 - i * 0.15, sin(angle))
        sail.at(j, p, v, 0.279 * (1 - u * 0.96) * (0.54 + 0.59 * sin(PI * u)))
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
    const trail = min(edge.push(t, tip), id === 'a' ? 0.093 : 0.124)
    hand.push(t, grip)
    gun.push(t, muzzle)
    hips.push(t, rootNow)
    const foot = min(boot.push(t, bootNow), 0.191)
    let intensity = 0
    const swings = wakeTimes[id]
    for (let i = 0; i < swings.length; i++)
      intensity = max(intensity, pulse(f, swings[i] - 10, swings[i] - 3, swings[i] + 5, swings[i] + 14))
    ribbon(edge, hand, t, trail, intensity, R || E ? 0.489 : 0.4, 0.038, 1, 0.242)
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
    ribbon(boot, hips, t, foot, swept * 0.68, 0.252, 0.48, 1, 0.614)
    flare.add(tip, 0.23, 0.23, intensity * 0.91, 0.66)
    const open = Q
      ? pulse(f, 7, 12, 22, 32)
      : E
        ? pulse(f, 90, 96, 107, 116)
        : id === 'c'
          ? pulse(f, 12, 14, 23, 33)
          : 0
    if (open > 0.001) {
      goal.copy(strike).lerp(muzzle, 1 - open)
      cord(muzzle, goal, 0.073, 0.74, open, 0.39 * (1 - open), sin(18 * t) * 0.31 * (1 - open), 0.5)
      flare.add(goal, 0.34, 0.92, open, 0.47)
    }
    const rope = E ? pulse(f, 26, 31, 64, 73) : R ? pulse(f, 32, 41, 66, 79) : 0
    if (rope > 0.001) {
      goal.copy(back).multiplyScalar(R ? 1.87 : 2.65)
      goal.y = R ? 11.34 : 8.78
      if (R && prop.anchor.visible) goal.lerp(crown, s(54, 68, f))
      goal.lerp(muzzle, 1 - rope)
      cord(muzzle, goal, 0.075, 0.86, rope, 0.26, 0.38 * (1 - rope) * sin(t * 12), 0.33)
      flare.add(muzzle, 0.26, 1, rope, 0.37)
    }
    // The barrel shot hits the gem. Leave the explosion in place after the iron is gone.
    if (R && prop.anchor.visible && f < 208) blast.copy(heart)
    const fire = shots[id]
    for (let i = 0; i < fire.length; i++) {
      const age = f - fire[i]
      if (age < -6 || age > 8) continue
      const heat = pulse(age, -6, -1, 0, 3)
      if (age < 0) flare.add(muzzle, 0.23, 0.27, heat * 0.8, 0.38)
      else {
        gun.at(fire[i] / 60, start)
        end.copy(R && i === 1 ? blast : strike)
        if (F) end.addScaledVector(right, (i - 1) * 0.21)
        const bloom = 1 - s(0.18, 6, age)
        flare.add(start, (R ? 0.79 : 0.51) * (0.76 + 0.33 * bloom), 1, bloom, 0.26 + i * 0.56)
        end.lerp(start, 1 - s(-0.6, R || (Q && i === 0) ? 4 : 2, age))
        cord(start, end, 0.16 * bloom, 0.91, bloom, 0, 0, i * 0.67)
        if (bloom > 0.01) chips(start, age * 2.58, 0.41, 0.91, 327, false)
      }
    }
    for (let i = 0; i < a.move.hit.length; i++) {
      const kind = a.move.kinds[i],
        age = f - a.move.hit[i] * 60
      if (age < 0 || age > 54 || !(a.confirmed & (1 << i))) continue
      const heavy = kind === 'plunge' || kind === 'anchor' || kind === 'broadside' || kind === 'cross'
      const weight = R && heavy ? 2.74 : heavy ? 1.91 : kind === 'shot' ? 0.77 : 1
      const hot = kind === 'shot' || kind === 'broadside' || kind === 'hook'
      const angle = (i % 2 === 0 ? 0.67 : -0.88) + 0.085 * i
      const alpha = 1 - s(1, heavy ? 14 : 8, age)
      if (R && heavy) strike.copy(blast).addScaledVector(lens, 0.24)
      if (kind === 'plunge') strike.y = 0.38
      if (!R || heavy || f >= 36) {
        flare.add(strike, weight * (1.11 - 0.44 * alpha), hot ? 1 : 0.186, alpha, angle)
        chips(strike, age, weight * 0.84, hot ? 0.86 : 0.47, i * 77, heavy)
        if (kind === 'cut' || kind === 'cross')
          cross(strike, age, weight * (kind === 'cross' ? 1.37 : 0.56), hot ? 1 : 0.67, angle)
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
          cord(start, end, 0.098, i, fuse, 0.05, 0, i)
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
    if (E) spiral(f, a.dir)
    const wake = R && f >= 10 ? null : residual
    const remnant = wake ? (wake.t + t) * 60 : 0
    const dive = E ? f : wake?.id === 'e' ? remnant : 0
    const heading = E ? a.dir : wake?.dir
    if (dive >= 142 && dive < 174) {
      breaker(base, (dive - 142) / 28, 2.29, 0.038, 16, 763, heading, false)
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
      const hold = pulse(f, 58, 76, 148, 164)
      const charge = pulse(f, 177, 199, 202, 205)
      const tension = max(hold, charge)
      if (tension > 0.001) {
        flare.add(heart, 0.53 + charge * 0.7, 0.88, tension, 0.04)
        drawSuction(heart, t, tension, 1.62 + charge)
      }
      if (f < 40) drawSuction(muzzle, t, pulse(f, 4, 16, 22, 25), 0.57)
      if (f > 62 && f < 166) {
        // Foam pours from the two barbs as the anchor rises clear of the sea.
        const k = pulse(f, 62, 79, 139, 165)
        for (let i = 0; i < 10; i++) {
          const sign = i % 2 ? 1 : -1
          head
            .set(sign * (2.69 + 0.28 * seeds[56 + i]), 1.82 + seeds[34 + i] * 0.57, 0)
            .applyMatrix4(prop.anchor.matrixWorld)
          if (!sail.start(3, 0.041, k * (0.36 + 0.37 * seeds[832 + i]), seeds[394 + i])) continue
          for (let j = 0; j <= N; j++) {
            const u = j / N
            p.copy(head).addScaledVector(right, (0.83 + seeds[131 + i]) * u * sign)
            p.y -= u * u * (1.63 + seeds[721 + i] * 2.4) + 0.15 * u * sin(7 * t + 5 * u + i)
            p.addScaledVector(lens, 0.63 * seeds[810 + i] * u)
            sail.at(j, p, right, 0.034 + 0.234 * sin(u * PI))
          }
        }
      }
      if (f > 131 && f < 163) {
        const pry = pulse(f, 131, 137, 152, 163)
        for (let i = 0; i < 14; i++) {
          const a = i * 2.399
          head
            .copy(base)
            .addScaledVector(right, 4.5 * cos(a))
            .addScaledVector(lens, 3.5 * sin(a))
          end.copy(head)
          head.y = 12.2
          cord(head, end, 0.018 + 0.022 * seeds[130 + i], i % 2, pry * 0.63, 0, 0, i)
        }
      }
      if (f >= 164) {
        breaker(base, (f - 164) / 45, 4.15, 0.018, pipe.touch ? 16 : 25, 804, a.dir, false)
        splitFloor(base, (f - 164) / 85, 6.77, a.dir)
      }
      if (f >= 204) {
        breaker(base, (f - 204) / 49, 5.66, 0.12, pipe.touch ? 19 : 29, 976, PI * 0.5 - a.dir, true)
        chips(base, f - 204, 3.36, 0.61, 654, true)
      }
    }
    if (dive >= 142 && dive < 174) foam('e', dive, heading)
    else foam(id, f, a.dir)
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
