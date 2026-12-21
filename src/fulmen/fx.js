import * as T from 'three'
import { V } from '../mesh.js'
import { smooth } from '../combat.js'
import { canCatch } from './moves.js'
import { layer, ink, indigo, blue, ice, frost, white, bronze, gold, sun } from './materials.js'
import { discharge, history, rupture } from './weather.js'
import { belfry } from './belfry.js'
import { raptor } from './raptor.js'

const { sin, cos, exp, max, min } = Math
const fade = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t))
export function fulmenFX(scene, pipe, hero, glow) {
  const root = new T.Group()
  root.name = 'Fulmen'
  scene.add(root)
  const touch = pipe.touch
  const shell = layer(root, pipe, 'The high bell', 'BELL', 6, touch ? 6700 : 10500, true)
  const vane = layer(root, pipe, 'Flight feathers', 'PLUME', 7, touch ? 6100 : 11800, true)
  const armor = layer(root, pipe, 'Pinions', 'METAL', 8, 7700, true)
  const rain = layer(root, pipe, 'Downdraft', 'WIND', 9, 6400)
  const lightning = layer(root, pipe, 'Fork', 'LIGHT', 10, 23100)
  const glint = layer(root, pipe, 'Filigree', 'LIGHT', 11, 8900)
  const layers = [shell, vane, armor, rain, lightning, glint]
  const toll = belfry(shell, armor, glint, touch),
    bird = raptor(vane, armor, glint, touch)
  const arc = discharge(lightning, rain, pipe),
    trail = history(pipe, rain, glint)
  const ground = rupture(armor, glint, rain, touch)
  const rig = hero.hammer
  const origin = new V(),
    strike = new V(),
    where = new V(),
    focus = new V(),
    stage = new V(),
    floor = new V()
  const p = new V(),
    q = new V(),
    r = new V(),
    s = new V(),
    u = new V(),
    v = new V(),
    xAxis = new V(),
    yAxis = new V()
  const lo = new V(),
    hi = new V(),
    tip = new V(),
    start = new V(),
    end = new V()
  let lastHit = -10,
    heavy = false,
    force = 0,
    fracture = false,
    dir = 0
  function reset() {
    root.visible = false
    for (const part of layers) part.mesh.visible = false
    trail.reset()
    lastHit = -10
  }
  function star(o, size, alpha, color = sun) {
    if (alpha < 0.01) return
    lo.copy(o).addScaledVector(xAxis, -size * 1.13)
    hi.copy(o).addScaledVector(xAxis, size * 1.13)
    glint.point(lo, hi, size * 0.061, color, white, alpha)
    lo.copy(o).addScaledVector(yAxis, -size * 0.88)
    hi.copy(o).addScaledVector(yAxis, size * 0.88)
    glint.point(lo, hi, size * 0.083, ice, white, alpha)
  }
  function sparks(center, a, scale, alpha, inward = false) {
    for (let i = 0; i < (touch ? 12 : 21); i++) {
      const az = i * 2.3999,
        h = cos(i * 7.1),
        k = sin(i * 3.84)
      const d = (1.35 + 0.67 * k) * scale * (inward ? 1 - a : a)
      const w = 0.033 * scale * alpha
      tip.set(sin(az), h - 0.11, cos(az))
      lo.copy(center).addScaledVector(tip, d)
      hi.copy(lo).addScaledVector(tip, (0.063 + 0.23 * (1 + k)) * scale * alpha)
      glint.point(lo, hi, w, i % 3 ? blue : bronze, i % 3 ? white : sun, alpha)
    }
  }
  // A pair of vanes sweeps behind the shoulder, pointing at the flight path.
  function hook(g, a, t) {
    const open = fade(0.085, 0.278, 0.488, 0.803, t)
    if (open > 0) {
      hero.nodes.Spine02.getWorldPosition(stage)
      const yaw = g.yaw
      for (let i = -1; i <= 1; i += 2) {
        for (let j = 0; j < 7; j++) {
          const d = (2.27 - 0.202 * j) * open * i,
            z = (-2.32 + j * 0.19) * open
          const lift = (0.365 - j * 0.149 + sin(t * 6.6) * 0.87) * open
          p.set(stage.x + i * cos(yaw) * 0.16, stage.y + 0.085, stage.z - i * sin(yaw) * 0.16)
          q.set(
            stage.x + d * cos(yaw) + z * sin(yaw),
            stage.y + lift,
            stage.z - d * sin(yaw) + z * cos(yaw),
          )
          r.lerpVectors(p, q, 0.37)
          r.y += 0.64 * open
          s.lerpVectors(p, q, 0.62)
          s.y += 0.28 * open
          u.copy(r)
          u.y -= 0.24 * open
          v.copy(s)
          v.y -= 0.17 * open
          vane.quad(p, p, u, r, ink, ice, open, open, 0, 0, 0.37, 1)
          vane.quad(u, r, v, s, indigo, ice, open, open, 0.37, 0, 0.62, 1)
          vane.quad(v, s, q, q, blue, frost, open, open, 0.62, 0, 1, 1)
          glint.wire(r, q, 0.018, 0.001, gold, open)
        }
      }
      arc(rig.palm, rig.head, t, 61, 0.046, open)
    }
    if (t > 0.49 && t < 0.91) {
      const w = fade(0.49, 0.674, 0.817, 0.91, t)
      stage.copy(focus)
      stage.y = 4.83
      arc(rig.head, stage, t, 183, 0.062 * w, w)
      arc(rig.head, focus, t, 143, 0.058 * w, w)
    }
  }
  // A compact flywheel of swept pinions bolted to the two striking faces.
  // A deployed charge adds a second gold edge to each priming vane.
  function fletch(a, t) {
    const m = a.move
    const release = a.post ? 0 : m.release
    const life = fade(release, release + 0.062, (m.catch ?? m.cancel) - 0.124, m.catch ?? m.cancel, t)
    if (life < 0.01) return
    const width = life * (a.id === 'f' ? 1.16 : 0.83)
    for (let j = -1; j <= 1; j += 2) {
      const face = j === 1 ? rig.cap : rig.other
      for (let i = 0; i < 4; i++) {
        const x = j * (0.39 + 0.41 * width - i * 0.119 * width),
          y = 0.677 + width * (0.55 - 0.195 * i)
        const z = -width * (0.14 + 0.13 * i)
        p.set(j * 0.317, 0.64 + 0.061 * i, 0).applyMatrix4(rig.mesh.matrixWorld)
        q.set(x, y, z).applyMatrix4(rig.mesh.matrixWorld)
        r.lerpVectors(p, q, 0.43)
        s.set(x - j * 0.108 * width, y - 0.194 * width, z + 0.07).applyMatrix4(rig.mesh.matrixWorld)
        u.lerpVectors(face, s, 0.59)
        vane.quad(p, p, u, r, ink, ice, life, life, 0, 0, 0.42, 1)
        vane.quad(u, r, q, q, indigo, ice, life, life, 0.42, 0, 1, 1)
        glint.wire(r, q, 0.013 * life, 0.002, i < a.load || a.recall ? sun : frost, life)
        if (i < a.load) glint.wire(u, q, 0.024 * life, 0.001, gold, life)
      }
    }
  }
  function cross(a, t) {
    const c = cos(a.bearing),
      b = sin(a.bearing)
    for (let i = 0; i < 3; i++) {
      const k = i === 0 ? 0.392 : i === 1 ? 0.685 : 0.826
      const w = fade(k - 0.37, k - 0.15, k + 0.016, k + 0.343, t)
      if (w < 0.01) continue
      const x = (i === 0 ? 3.14 : i === 1 ? -3.14 : 0) * a.side
      const z = i === 0 ? -1.71 : i === 1 ? 1.48 : -0.03
      stage.set(c * x + b * z, focus.y + (i === 0 ? 1.25 : i === 1 ? 2.87 : 5.86), c * z - b * x)
      const pop = exp(-max(0, t - k) * 9.72)
      // Each hammer rebound knocks a separate pair of jaws wide open.
      const split = 0.185 + (1 - pop) * 1.36
      for (let j = -1; j <= 1; j += 2) {
        const side = j * split
        p.set(stage.x + c * side, stage.y - 1.18 * w, stage.z - b * side)
        q.set(stage.x + c * side * 1.61, stage.y + 0.65 * w, stage.z - b * side * 1.61)
        r.copy(q)
        r.x += c * j * 0.51 * w
        r.y += w * 0.86
        r.z -= b * j * 0.51 * w
        armor.point(p, q, 0.279 * w, indigo, ice, w)
        armor.point(q, r, 0.234 * w, bronze, gold, w)
        glint.wire(p, r, 0.029, 0.009, sun, w)
      }
      const flash = fade(k - 0.122, k, k + 0.042, k + 0.174, t)
      star(stage, 0.63 * w, flash)
      arc(stage, focus, t, 34 + i, 0.053 * flash, flash)
      if (i !== 2) arc(stage, rig.head, t, 13 + i, 0.015 * w, w * 0.81, false, true)
    }
  }
  function finale(a, t) {
    toll(a)
    bird(a)
    const c = cos(a.bearing),
      b = sin(a.bearing)
    const raise = fade(0.35, 0.59, 0.748, 1.23, t)
    if (raise) {
      stage.copy(rig.head)
      stage.y += 6.4 * raise
      arc(stage, rig.head, t, 88, 0.073 * raise, raise)
      star(rig.head, 0.74 * raise, raise)
    }
    if (t < 0.662) return
    const peal = fade(1.236, 1.374, 1.443, 1.94, t)
    const crack = fade(2.118, 2.575, 2.705, 3.146, t)
    const dive = fade(3.347, 3.915, 4.143, 4.748, t)
    const apex = max(peal, crack, dive)
    const horns = fade(0.696, 1.341, 3.756, 4.379, t)
    const shock = t - 3.985
    const amount = fade(2.683, 3.126, 3.382, 3.91, t)
    if (t < 2.66) {
      stage.set(-1.24 * b, 9.75, -1.24 * c)
      const w = fade(0.718, 1.238, 2.561, 2.66, t)
      arc(stage, rig.head, t, 27, 0.021 + w * 0.043, w, true, true)
      arc(rig.palm, rig.head, t, 19, 0.024, w, false, true)
    }
    const branches = touch ? 4 : a.caught ? 10 : 7
    for (let i = 0; i < branches; i++) {
      const side = i % 2 === 0 ? 1 : -1
      const x = side * (5.14 + i * 1.17),
        z = -3.2 + sin(i * 21) * 3.45
      start.set(c * x + b * z, 11.16 + 3.82 * sin(i * 3.73), c * z - b * x)
      const tipX = side * (amount * (6.71 + sin(i * 8)) + cos(t * 2.6 + i) * 0.83)
      end.set(c * tipX - 2.12 * b, 7.25 + sin(4 * t + i) * 1.35, -2.12 * c - b * tipX)
      const alpha = horns * (0.18 + 0.16 * sin(11 * t + 5 * i) + 0.49 * apex)
      if (alpha > 0.05) arc(start, end, t, i * 77, 0.027 + apex * 0.043, alpha, i < 4)
    }
    if (peal || crack) {
      const w = max(peal, crack)
      arc(rig.head, focus, t, 48, w * 0.124, w)
      star(rig.head, w * 1.67, w)
      pipe.focusImpact(rig.head.x, rig.head.y, rig.head.z, t - (t < 2 ? 1.374 : 2.575), 0.79 * w, false)
    }
    if (shock > -0.83 && shock < 1.18) {
      ground(floor, shock, a.caught ? 1.74 : 1.44, true)
      const flare = fade(-0.092, 0.007, 0.095, 0.657, shock)
      if (flare) {
        start.set(-b * 1.41, 15, -c * 1.41)
        arc(start, floor, t, 2, 0.287 * flare, flare, true, true)
        for (let i = 0; i < (touch ? 4 : 7); i++) {
          const x = sin(14 * i) * 8,
            z = cos(11 * i) * 4.16 - 2.85
          end.set(c * x + b * z, 0.068, c * z - b * x)
          start.set(c * x * 1.39 + b * z, 11.86 + 6.23 * sin(i * 12), c * z - b * x * 1.39)
          arc(start, end, t, 7 * i, 0.074 * flare, flare * (0.66 + 0.31 * cos(i * 2)), i < 4, i % 2 === 0)
        }
        star(focus, 3.19 * flare, flare)
      }
      pipe.focusImpact(0, 1.13, 0, shock, 1.34 * fade(-0.13, -0.072, 0.078, 0.51, shock), false)
    }
    // A wake of falling gold quills survives the flash and physical dive.
    if (t > 2.54) {
      const count = touch ? 27 : 56
      for (let i = 0; i < count; i++) {
        const life = t - 2.541 - 0.006 * i
        const w = fade(0, 0.16, 1.94, 2.68, life)
        if (!w) continue
        const l = sin(i * 9.31),
          h = cos(i * 11.76),
          k = sin(i * 21.47)
        const x = l * (2.4 + life * 4.99) + sin(i + t * 2.47),
          z = -3.2 + h * 5.13
        const y = 6.3 + 3.56 * k - life * (1.54 + k * 1.17)
        p.set(c * x + b * z, y, c * z - b * x)
        q.copy(p)
        q.x += 0.28 * cos(t * 4 + i)
        q.y += 0.34 * sin(t * 4 + i)
        q.z += 0.15
        glint.point(p, q, 0.057 * w, bronze, sun, w)
      }
    }
    glow.position.copy(focus)
    glow.color.set(t < 3.97 ? 0x4aa3ff : 0xffab43)
    glow.intensity = 3.15 * peal + 5.33 * crack + 18 * dive
  }
  function contact(g) {
    const age = g.time - lastHit
    if (age < 0 || age > 0.83) return
    where.copy(strike).sub(origin)
    const w = 1 - smooth(0.006, 0.317, age)
    star(where, w * 1.16 * force, w)
    sparks(where, smooth(0, 0.48, age), force, w)
    if (fracture) {
      where.y -= 1.09
      ground(where, age, force * 0.68)
      where.y += 1.09
    }
    if (!heavy) pipe.focusImpact(where.x, where.y, where.z, age, force * w * 0.56, false)
    if (!heavy && w > 0.06) {
      const beam = force * (1 - smooth(0, 0.18, age))
      p.copy(where)
      q.copy(where)
      p.x += cos(dir) * beam * 1.91
      p.y += 1.42 * beam
      p.z -= sin(dir) * beam * 1.91
      q.x -= cos(dir) * beam * 0.93
      q.y -= 0.61 * beam
      q.z += sin(dir) * beam * 0.93
      glint.point(p, q, 0.094 * beam, ice, white, w)
    }
  }
  reset()
  return {
    reset,
    warm() {
      root.visible = true
      for (const layer of layers) layer.mesh.visible = true
    },
    dispose() {
      for (const layer of layers) layer.dispose()
      root.removeFromParent()
    },
    update(g) {
      if (!g.hammer || g.field?.down || g.field?.state === 'won' || g.field?.state === 'lost') {
        if (root.visible) reset()
        return
      }
      root.visible = true
      const a = g.action,
        t = a?.t || 0,
        id = a?.id
      for (const layer of layers) layer.begin(a ? t : g.time)
      xAxis.setFromMatrixColumn(pipe.staffAxes, 0)
      yAxis.setFromMatrixColumn(pipe.staffAxes, 1)
      origin.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
      focus.set(0, 1.13 + (g.field?.target?.airY || 0), 0)
      floor.set(0, 0.017, 0)
      trail.trace(g, rig, origin)
      if (g.post && !a) {
        const amp = 0.55 + 0.29 * sin(6.8 * g.time)
        star(rig.head, 0.21, amp)
        arc(rig.heel, rig.palm, g.time, 16, 0.009, 0.33, false)
      }
      if (a && id !== 'dash') {
        const m = a.move,
          lead = m.release || m.hit[0]
        const w = fade(0, lead * 0.68, lead, lead + 0.081, t)
        if (w) {
          hero.nodes.RightForeArm.getWorldPosition(p)
          arc(p, rig.head, t, 38, 0.021, w, false)
          sparks(rig.head, min(1, t / lead), 0.51, w, true)
        }
        if (a.confirmed && a.confirmed !== a.displayed) {
          a.displayed = a.confirmed
          strike.copy(focus).add(origin)
          dir = a.dir
          lastHit = g.time
          heavy = id === 'r'
          fracture = id === 'c' || (id === 'e' && a.confirmed & 2) || (id === 'f' && a.confirmed & 4)
          force = heavy ? 1.61 : fracture ? 1.31 : id === 'q' ? 1.06 : 0.74
        }
        if (canCatch(a) || (a.caught && t < (m.close ?? m.catch))) {
          const mark = id === 'r' ? rig.head : rig.palm
          star(mark, a.caught ? 0.54 : 0.36, 1)
          sparks(mark, smooth(m.window, m.close ?? m.catch, t), 0.47, 0.78, true)
        }
        glow.position.copy(rig.head)
        glow.color.set(a.caught ? 0xffb437 : 0x56ceff)
        glow.intensity = (1.72 + 1.39 * w) * (1 - smooth(m.hit.at(-1), m.length, t))
        if (id === 'q' || id === 'f' || a.remote) fletch(a, t)
        if (a.stolen && g.time - g.rangAt < 0.31) {
          const w = 1 - smooth(0, 0.31, g.time - g.rangAt)
          stage.copy(rig.head)
          stage.y += 5.7
          arc(stage, rig.head, t, 45, 0.137 * w, w, true, true)
          sparks(rig.palm, 1 - w, 1.38, w, true)
        }
        if (id === 'e') hook(g, a, t)
        else if (id === 'f') cross(a, t)
        else if (id === 'r') finale(a, t)
        else if (id === 'q' || a.remote) {
          const life = fade(0, 0.138, m.cancel, m.length, t)
          arc(rig.palm, rig.head, t, 14, 0.027, life, true, a.recall)
          if (!a.blocked && g.post && t > m.hit[0])
            arc(rig.head, focus, t, 57, 0.051, 1 - smooth(m.hit[0], m.cancel + 0.076, t))
        }
      }
      contact(g)
      for (const layer of layers) layer.end()
    },
  }
}
