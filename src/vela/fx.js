import * as T from 'three'
import { smooth, clamp } from '../combat.js'
import { V } from '../mesh.js'
import { height } from '../expedition/atlas.js'
import { hasReturn, pinDistance, strung } from './moves.js'
import { batch, navy, blue, hot, white, aqua, pearl, copper, amber, gold } from './cloth.js'
import { viewAxes, star, harpoon, bank, slip, surf } from './wake.js'
import { leviathan } from './leviathan.js'
const { sin, cos, PI, max, min, exp } = Math

export function velaFX(scene, pipe, hero, glow) {
  const root = new T.Group()
  root.name = 'Vela'
  scene.add(root)
  const bow = hero.bow
  const brass = batch(root, pipe, 'Goldwork', 'SOLID', 13, 12288)
  const silk = batch(root, pipe, 'Lateen', 'SAIL', 10, 5800)
  const sea = batch(root, pipe, 'Whitecaps', 'SEA', 9, 14400)
  const line = batch(root, pipe, 'Stay', 'SOLID', 14, 2600)
  const swell = batch(root, pipe, 'Daybreak', 'BREAKER', 8, pipe.touch ? 11200 : 26880)
  const parts = [brass, silk, sea, line, swell]
  const cetus = leviathan(root, pipe, bow, brass, sea, swell)
  const moor = new V(),
    pin = new V(),
    from = new V(),
    to = new V(),
    p = new V(),
    q = new V(),
    dir = new V(),
    tmp = new V()
  const pulley = new V()
  const launch = new V(),
    barb = new V(),
    aim = new V(),
    center = new V(),
    at = new V(),
    impact = new V()
  let impactId,
    released,
    canopy,
    hitAt = -10,
    power = 0,
    angle = 0
  function reset() {
    root.visible = false
    released = canopy = null
    hitAt = -10
    for (const part of parts) part.mesh.visible = false
    cetus.hide()
  }
  function cable(start, end, sag, taut, t, alpha) {
    from.copy(start)
    for (let i = 1; i <= 26; i++) {
      const u = i / 26
      to.lerpVectors(start, end, u)
      to.y += sin(PI * u) * (-sag + 0.023 * sin(16 * u - 12 * t))
      line.wire(from, to, 0.022, 0.022, navy, 0.69 * alpha)
      line.wire(from, to, 0.009, 0.009, taut ? hot : aqua, alpha)
      if (i % 5 === 0) {
        tmp.lerpVectors(from, to, 0.33)
        tmp.y += 0.058
        line.vertex(from, pearl, alpha)
        line.vertex(to, taut ? gold : blue, alpha)
        line.vertex(tmp, taut ? amber : white, alpha)
      }
      from.copy(to)
    }
  }
  function mooring(g, t) {
    const m = g.pin,
      dt = t - m.at,
      taut = strung(g),
      d = pinDistance(g)
    const a = smooth(0, 0.093, dt) * (1 - smooth(m.until - 0.44, m.until, t))
    const x = m.x - (g.field?.ox || 0),
      z = m.z - (g.field?.oz || 0)
    const y = g.field?.enemies ? height(m.x, m.z) - g.field.oy : 0
    moor.set(x, y + 0.025, z)
    pin.set(x, y + (1.21 + 0.18 * exp(-6 * dt) * sin(22 * dt)) * a, z)
    const hook = g.action?.id === 'f' && g.action.bend
    if (hasReturn(g) || hook) {
      pulley.set(
        (hook ? g.action.crossX : m.bendX) - (g.field?.ox || 0),
        1.12,
        (hook ? g.action.crossZ : m.bendZ) - (g.field?.oz || 0),
      )
      cable(bow.grip, pulley, 0.056, true, t, a)
      cable(pulley, pin, 0.068, true, t, a)
      star(brass, pulley, 0.038, 0.252, a)
    } else if (d > 0.16) cable(bow.grip, pin, taut ? 0.096 : min(0.67, d * 0.18), taut, t, a)
    brass.point(moor, pin, 0.092, navy, gold, a)
    for (let j = 0; j < 4; j++) {
      const dx = cos(j * PI * 0.5) * a,
        dz = sin(j * PI * 0.5) * a
      q.set(x + dx * 0.485, y + 0.067, z + dz * 0.485)
      p.lerpVectors(moor, pin, 0.62)
      tmp.set(x + dx * 0.212, y + 0.349 * a, z + dz * 0.212)
      brass.vertex(p, navy, a)
      brass.vertex(q, taut ? amber : blue, a)
      brass.vertex(tmp, pearl, a)
      brass.wire(p, q, 0.024, 0.006, gold, a)
      p.lerpVectors(moor, pin, 0.73)
      q.set(x + 0.287 * dx, pin.y + 0.162 * a, z + 0.287 * dz)
      brass.point(p, q, 0.067 * a, taut ? copper : blue, gold, a)
    }
    star(brass, pin, 0.066 * a, (0.286 + 0.04 * sin(t * 6)) * a, a, taut ? hot : aqua)
    if (dt < 0.49)
      surf(
        sea,
        moor,
        g.yaw,
        dt,
        1.62,
        0.37 + dt,
        1.17,
        smooth(0, 0.06, dt) * (1 - smooth(0.082, 0.49, dt)),
      )
  }
  function arrow(g, a, m) {
    const t = a.t,
      u = clamp((t - m.release) / (m.hit[0] - m.release)),
      heavy = a.id === 'q',
      // Keep the flukes forward of the grip until the shaft clears it.
      scale = heavy ? 0.65 + 2.03 * smooth(0, 0.61, u) : 0.56 + 0.44 * smooth(0, 0.46, u)
    const opacity =
      (t < m.release ? smooth(0.45, 0.95, bow.hook) : 1) * (1 - smooth(m.hit[0], m.hit[0] + 0.059, t))
    if (!opacity) return
    if (t < m.release || a !== released) {
      launch.copy(bow.nock)
      dir.subVectors(bow.rest, bow.nock).normalize()
      barb.copy(launch).addScaledVector(dir, 0.888)
      // Keep the last authored draw even when the next frame skips past release.
      released = a
    }
    if (t < m.release) {
      harpoon(brass, launch, barb, scale, opacity)
      star(brass, bow.rest, 0.016 * bow.flex, 0.134 * bow.flex, opacity)
    } else {
      aim.set(0, 1.16 + (g.field?.target?.airY || 0), 0)
      at.lerpVectors(barb, aim, u)
      dir.subVectors(aim, launch).normalize()
      tmp.copy(at).addScaledVector(dir, -0.888)
      harpoon(brass, tmp, at, scale, opacity)
      line.wire(launch, at, 0.003, 0.024 * scale, heavy ? amber : white, opacity)
      if (heavy) {
        line.wire(bow.grip, at, 0.012, 0.037, navy, opacity)
        cable(bow.grip, at, 0.158, false, t, opacity)
      }
    }
  }
  function contact(g) {
    const age = g.time - hitAt
    if (age < 0 || age > 0.53) return
    const k = 1 - smooth(0.009, 0.46, age)
    center.copy(impact)
    center.x -= g.field?.ox || 0
    center.z -= g.field?.oz || 0
    center.y -= g.field?.oy || 0
    star(brass, center, 0.093 * k * power, 0.777 * k * power, k)
    for (let i = 0; i < 11; i++) {
      const h = sin(i * 47.12 + 0.682),
        b = cos(i * 1.618),
        length = (0.74 + 0.39 * h) * power
      dir
        .set(cos(angle) * h + sin(angle) * 0.51, b + 0.22, cos(angle) * 0.51 - sin(angle) * h)
        .normalize()
      p.copy(center).addScaledVector(dir, length * (0.023 + age * 2.83))
      p.y -= 3 * age * age
      q.copy(p).addScaledVector(dir, k * length * 0.652)
      brass.point(p, q, 0.042 * power * k, i % 2 ? blue : copper, i % 2 ? white : hot, k)
    }
    if (impactId === 'q') {
      // The second splash travels out to the pin as the first folds back.
      center.y -= 1.09
      const run = smooth(0, 0.31, age)
      center.x += sin(angle) * run * 2.1
      center.z += cos(angle) * run * 2.1
      surf(sea, center, angle, age, 2 + 2.17 * run, 0.43 + 1.42 * run, 2.26 * k, k)
    }
    pipe.focusImpact(
      impact.x - (g.field?.ox || 0),
      impact.y - (g.field?.oy || 0),
      impact.z - (g.field?.oz || 0),
      age,
      max(0, k * power * 0.47),
      false,
    )
  }
  reset()
  return {
    reset,
    warm() {
      root.visible = true
      for (const p of parts) p.mesh.visible = true
      cetus.warm()
    },
    dispose() {
      cetus.dispose()
      for (const p of parts) p.dispose()
      root.removeFromParent()
    },
    update(g) {
      if (!g.bow || g.field?.down || (g.field?.rift && ['won', 'lost'].includes(g.field.state))) {
        if (root.visible) reset()
        return
      }
      root.visible = true
      const t = g.time,
        a = g.action,
        id = a?.id
      for (const p of parts) p.begin(id === 'r' ? a.t : t)
      viewAxes(pipe)
      cetus.hide()
      // Actual, flexing recurve nocks and the release hand, measured after IK.
      line.wire(bow.top, bow.nock, 0.006, 0.0065, bow.hook > 0.55 ? hot : pearl)
      line.wire(bow.bottom, bow.nock, 0.006, 0.0065, bow.hook > 0.55 ? hot : pearl)
      if (g.pin) mooring(g, t)
      if (canopy && canopy !== a) {
        const age = t - canopy.raisedAt
        if (age < 0.185 && age >= 0) bank(brass, silk, sea, g, bow, canopy, 1 - smooth(0, 0.185, age))
        else canopy = null
      }
      if (a && id !== 'dash') {
        const m = g.moves[id]
        if (m.release) arrow(g, a, m)
        else if (id === 'e') {
          bank(brass, silk, sea, g, bow, a)
          canopy = a
          canopy.raisedAt = t
        } else if (id === 'f') slip(brass, sea, g, a)
        else if (id === 'r') cetus.update(g)
        if (a.confirmed !== a.presented && a.confirmed) {
          a.presented = a.confirmed
          hitAt = t
          impactId = id
          power =
            id === 'r' ? (a.confirmed & 2 ? 2.2 : 1.14) : id === 'f' ? 1.47 : id === 'q' ? 1.23 : 0.73
          angle = a.dir
          impact.set(
            g.field?.ox || 0,
            (g.field?.oy || 0) + 1.14 + (g.field?.target?.airY || 0),
            g.field?.oz || 0,
          )
        }
        glow.position.copy(bow.grip)
        glow.color.set(id === 'e' || id === 'q' ? 0xff963e : 0x54dcff)
        glow.intensity =
          (1.62 * bow.flex * bow.flex + 1.2 * smooth(0.0, 0.138, a.t)) *
          (1 - smooth(m.hit.at(-1), m.length, a.t))
        if (id === 'r' && a.t > 3.38) {
          const strike = smooth(3.61, 3.69, a.t) * (1 - smooth(3.73, 4.22, a.t))
          glow.position.set(0, 1.61, 0)
          glow.color.set(0xff9b38)
          glow.intensity = 14.8 * strike
          if (a.t < 3.66) pipe.focusImpact(0, 1.12, 0, a.t - 3.66, 0.95, false)
        }
      }
      contact(g)
      for (const part of parts) part.end()
    },
  }
}
