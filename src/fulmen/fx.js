import * as T from 'three'
import { V } from '../mesh.js'
import { smooth } from '../combat.js'
import { canCatch } from './moves.js'
import { layer, ink, indigo, blue, ice, frost, white, bronze, gold, sun } from './materials.js'
import { discharge, history, rupture } from './weather.js'
import { belfry } from './belfry.js'
import { fault } from './fault.js'
import { returnStroke } from './returnStroke.js'
import { raptor } from './raptor.js'

const { sin, cos, exp, max, min, PI, pow } = Math
const fade = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t))
export function fulmenFX(scene, pipe, hero, glow) {
  const root = new T.Group()
  root.name = 'Fulmen'
  scene.add(root)
  const touch = pipe.touch
  const shell = layer(root, pipe, 'The high bell', 'BELL', 6, touch ? 7200 : 11200, true)
  const vane = layer(root, pipe, 'Flight feathers', 'PLUME', 7, touch ? 6500 : 12200, true)
  const armor = layer(root, pipe, 'Pinions', 'METAL', 8, touch ? 8500 : 12000, true)
  const rain = layer(root, pipe, 'Downdraft', 'WIND', 9, touch ? 7500 : 12500)
  const lightning = layer(root, pipe, 'Fork', 'LIGHT', 10, touch ? 22000 : 34000)
  const glint = layer(root, pipe, 'Filigree', 'LIGHT', 11, touch ? 11000 : 16500)
  const current = layer(root, pipe, 'Return stroke', 'CURRENT', 11.5, touch ? 21000 : 45000)
  current.mesh.material.blending = T.AdditiveBlending
  const impact = returnStroke(current, armor, glint, pipe)
  const plates = layer(root, pipe, 'Broken floor', 'FAULT', 8.5, touch ? 3500 : 6500, true)
  const split = fault(plates, touch)
  const layers = [shell, vane, armor, rain, lightning, glint, current, plates]
  const toll = belfry(shell, armor, glint, touch),
    bird = raptor(vane, armor, glint, touch)
  const arc = discharge(lightning, rain, pipe),
    trail = history(pipe, rain, glint)
  const ground = rupture(armor, glint, rain, arc, touch)
  const rig = hero.hammer
  const origin = new V(),
    strike = new V(),
    where = new V(),
    focus = new V(),
    stage = new V()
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
  const a0 = new V(),
    a1 = new V(),
    a2 = new V(),
    a3 = new V(),
    b0 = new V(),
    b1 = new V(),
    b2 = new V(),
    b3 = new V()
  const f0 = new V(),
    f1 = new V(),
    f2 = new V(),
    f3 = new V()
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
  // Draws a 3D tilted dual-band celestial resonance ring into glint.
  function sonicRing(center, radius, width, tiltX, tiltZ, yaw, colOuter, colCore, alpha, seg) {
    if (alpha < 0.01 || radius < 0.08) return
    const cY = cos(yaw),
      sY = sin(yaw),
      cX = cos(tiltX),
      sX = sin(tiltX),
      cZ = cos(tiltZ),
      sZ = sin(tiltZ)
    // Basis vectors (ex, ez) spanning the tilted ring plane.
    a0.set(cY * cZ, sZ, -sY * cZ)
    a1.set(sY * cX - cY * sZ * sX, cZ * sX, cY * cX + sY * sZ * sX)
    for (let i = 0; i < seg; i++) {
      const th0 = (2 * PI * i) / seg,
        th1 = (2 * PI * (i + 1)) / seg
      p.copy(center)
        .addScaledVector(a0, cos(th0) * radius)
        .addScaledVector(a1, sin(th0) * radius)
      q.copy(center)
        .addScaledVector(a0, cos(th1) * radius)
        .addScaledVector(a1, sin(th1) * radius)
      glint.wire(p, q, width * 1.9, width * 1.9, colOuter, alpha * 0.72)
      glint.wire(p, q, width * 0.68, width * 0.68, colCore, alpha)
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
    const segs = 7,
      nFeathers = touch ? 3 : 5
    // Map local mandible coords (lx, ly, lz) into world with outward hinge recoil.
    function jawPt(out, j, split, swing, lx, ly, lz) {
      const ang = j * swing
      const ca = cos(ang),
        sa = sin(ang)
      const rx = j * split + lx * ca + ly * sa
      const ry = -lx * sa + ly * ca
      out.set(stage.x + c * rx + b * lz, stage.y + ry, stage.z - b * rx + c * lz)
    }
    for (let i = 0; i < 3; i++) {
      const k = i === 0 ? 0.392 : i === 1 ? 0.685 : 0.826
      const w = fade(k - 0.37, k - 0.15, k + 0.016, k + 0.343, t)
      if (w < 0.01) continue
      const x = (i === 0 ? 3.14 : i === 1 ? -3.14 : 0) * a.side
      const z = i === 0 ? -1.71 : i === 1 ? 1.48 : -0.03
      stage.set(c * x + b * z, focus.y + (i === 0 ? 1.25 : i === 1 ? 2.87 : 5.86), c * z - b * x)
      const age = t - k
      const pop = exp(-max(0, age) * 9.72)
      const recoil = 1 - pop
      const split = (0.28 + 1.15 * recoil) * w
      const swing = recoil * 0.38
      const flash = fade(k - 0.122, k, k + 0.042, k + 0.174, t)

      // 1. Twin ornate sculpted cathedral enamel mandibles (BELL), gilt fangs (METAL) & pinion wings (PLUME).
      for (let j = -1; j <= 1; j += 2) {
        for (let m = 0; m <= segs; m++) {
          const vv = m / segs
          const belly = sin(PI * vv)
          const taper = pow(max(0.001, belly), 0.78)
          const crest = smooth(0.42, 0.9, vv) * sin(PI * (vv - 0.42) * 1.75)
          const ly = (-1.38 + 2.88 * vv) * w
          const inX = j * (0.015 + 0.14 * taper) * w
          const midX = j * (0.02 + 0.48 * taper + 0.14 * crest) * w
          const outX = j * (0.025 + 0.66 * taper + 0.22 * crest) * w
          const halfZ = (0.012 + 0.36 * taper) * w
          jawPt(b0, j, split, swing, inX, ly, halfZ * 0.26)
          jawPt(b1, j, split, swing, midX, ly, halfZ)
          jawPt(b2, j, split, swing, outX, ly, 0)
          jawPt(b3, j, split, swing, midX, ly, -halfZ)
          if (m > 0) {
            const v0 = (m - 1) / segs
            // Keep outward winding identical on left (j=-1) and right (j=+1) mandibles so both show rich enamel.
            if (j < 0) {
              shell.quad(a0, b0, a1, b1, indigo, indigo, w, w, 0.05, v0, 0.5, vv)
              shell.quad(a1, b1, a2, b2, indigo, indigo, w, w, 0.5, v0, 0.95, vv)
              shell.quad(a2, b2, a3, b3, indigo, indigo, w, w, 0.95, v0, 0.5, vv)
              shell.quad(a3, b3, a0, b0, indigo, indigo, w, w, 0.5, v0, 0.05, vv)
            } else {
              shell.quad(a1, b1, a0, b0, indigo, indigo, w, w, 0.5, v0, 0.05, vv)
              shell.quad(a2, b2, a1, b1, indigo, indigo, w, w, 0.95, v0, 0.5, vv)
              shell.quad(a3, b3, a2, b2, indigo, indigo, w, w, 0.5, v0, 0.95, vv)
              shell.quad(a0, b0, a3, b3, indigo, indigo, w, w, 0.05, v0, 0.5, vv)
            }
            glint.wire(a0, b0, 0.022 * w, 0.022 * w, flash > 0.25 ? sun : ice, w * 0.92)
          }
          a0.copy(b0)
          a1.copy(b1)
          a2.copy(b2)
          a3.copy(b3)
        }
        // Top crown finial spire & bottom pincer fang (METAL).
        jawPt(lo, j, split, swing, j * 0.14 * w, 1.32 * w, 0)
        jawPt(hi, j, split, swing, j * 0.44 * w, 2.02 * w, 0)
        armor.point(lo, hi, 0.135 * w, bronze, sun, w)
        jawPt(lo, j, split, swing, j * 0.1 * w, -1.24 * w, 0)
        jawPt(hi, j, split, swing, j * 0.03 * w, -1.78 * w, 0)
        armor.point(lo, hi, 0.115 * w, indigo, ice, w)
        // Three tiered gilded spine horns along each mandible's back crest.
        for (let h = 0; h < 3; h++) {
          const vv = 0.26 + h * 0.27
          const belly = sin(PI * vv)
          const ly = (-1.34 + 2.82 * vv) * w
          const bx = j * (0.18 + 0.58 * belly) * w
          jawPt(lo, j, split, swing, bx, ly, 0)
          jawPt(hi, j, split, swing, bx + j * (0.42 + h * 0.14) * w, ly + (0.28 + h * 0.16) * w, 0)
          armor.point(lo, hi, (0.095 - h * 0.012) * w, bronze, h === 2 ? sun : gold, w)
        }
        // Articulated swept storm-pinion feathers fanning off the mandible spine (PLUME).
        const fan = 0.34 + 0.66 * recoil
        for (let f = 0; f < nFeathers; f++) {
          const fu = f / max(1, nFeathers - 1)
          const vv = 0.24 + fu * 0.56
          const belly = sin(PI * vv)
          const ly = (-1.34 + 2.82 * vv) * w
          const rootX = j * (0.2 + 0.56 * belly) * w
          const spanX = j * (0.68 + 0.78 * fan + (1 - fu) * 0.22) * w
          const spanY = (0.36 + 0.52 * fu + 0.24 * fan) * w
          const fw = (0.14 + 0.06 * (1 - fu)) * w
          jawPt(f0, j, split, swing, rootX, ly, 0)
          jawPt(f1, j, split, swing, rootX + spanX * 0.45, ly + spanY * 0.48 + fw, fw * 0.55)
          jawPt(f2, j, split, swing, rootX + spanX * 0.45, ly + spanY * 0.48 - fw * 0.85, -fw * 0.45)
          jawPt(f3, j, split, swing, rootX + spanX, ly + spanY, fw * 0.15)
          vane.quad(f0, f0, f2, f1, ink, f % 2 ? gold : ice, w, w, 0, 0, 0.46, 1)
          vane.quad(f2, f1, f3, f3, indigo, f % 2 ? sun : frost, w, w, 0.46, 0, 1, 1)
          glint.wire(f1, f3, 0.014 * w, 0.003 * w, f % 2 ? gold : frost, w * 0.85)
        }
      }

      // 2. Floating octahedral storm-resonance prism core + twin tilted golden gimbal halos.
      const coreScale = (0.34 + 0.32 * flash) * w * (1 - 0.35 * recoil)
      if (coreScale > 0.04) {
        lo.set(stage.x, stage.y - coreScale * 1.35, stage.z)
        hi.set(stage.x, stage.y + coreScale * 1.35, stage.z)
        glint.point(lo, hi, coreScale * 0.42, ice, white, w)
        lo.set(stage.x, stage.y - coreScale * 0.55, stage.z)
        hi.set(stage.x, stage.y + coreScale * 0.55, stage.z)
        armor.point(lo, hi, coreScale * 0.62, bronze, sun, w)
      }
      const haloR = (0.54 + 0.92 * recoil) * w
      const haloA = w * (1 - 0.55 * recoil)
      sonicRing(stage, haloR, 0.022 * w, 0.72, 0.34 + t * 2.4 + i, a.bearing, gold, sun, haloA, touch ? 12 : 16)
      sonicRing(stage, haloR * 0.82, 0.017 * w, -0.68, -0.42 - t * 2.1 - i, a.bearing + 0.6, blue, frost, haloA * 0.88, touch ? 12 : 16)

      // 3. 5-beat choreography: pre-impact charge containment -> impact shock-disc & forked bolt.
      if (age < 0) {
        const ch = smooth(k - 0.34, k, t)
        jawPt(lo, -1, split, swing, -0.05 * w, 0.92 * w, 0)
        jawPt(hi, 1, split, swing, 0.05 * w, 0.92 * w, 0)
        arc(lo, hi, t, 51 + i * 7, 0.022 * w, w * (0.45 + 0.55 * ch), false, false)
        sparks(stage, ch, 0.68 * w, w * 0.62, true)
      } else if (age < 0.28) {
        const ringLife = 1 - smooth(0.03, 0.27, age)
        const ringWave = 1 - exp(-age * 16)
        const rIn = (0.22 + 1.15 * ringWave) * w
        const rOut = (0.52 + 2.05 * ringWave) * w
        const rSeg = touch ? 12 : 16
        for (let m = 0; m < rSeg; m++) {
          const u0 = m / rSeg,
            u1 = (m + 1) / rSeg
          const th0 = 2 * PI * u0,
            th1 = 2 * PI * u1
          const cs0 = cos(th0),
            sn0 = sin(th0),
            cs1 = cos(th1),
            sn1 = sin(th1)
          p.set(stage.x + c * cs0 * rIn, stage.y + sn0 * rIn, stage.z - b * cs0 * rIn)
          q.set(stage.x + c * cs0 * rOut, stage.y + sn0 * rOut, stage.z - b * cs0 * rOut)
          r.set(stage.x + c * cs1 * rIn, stage.y + sn1 * rIn, stage.z - b * cs1 * rIn)
          s.set(stage.x + c * cs1 * rOut, stage.y + sn1 * rOut, stage.z - b * cs1 * rOut)
          rain.quad(p, q, r, s, sun, frost, ringLife * 0.9, ringLife * 0.35, 20 + u0, 0.16, 20 + u1, 0.82)
        }
        sparks(stage, ringWave, 0.95 * w, ringLife * 0.85, false)
      }
      star(stage, 1.15 * w, flash)
      arc(stage, focus, t, 34 + i, 0.068 * flash, flash)
      if (i !== 2) arc(stage, rig.head, t, 13 + i, 0.017 * w, w * 0.82, false, true)
    }
  }
  function finale(g, a, t) {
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
    const horns = fade(0.696, 1.341, 3.303, 3.778, t)
    const shock = t - a.move.hit.at(-1)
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

    const peakFlash = fade(-0.015, 0, 0.012, 0.195, shock)
    if (shock > -0.64) {
      const power = a.caught ? 1.04 : 0.93
      split(g, shock, a.bearing + 0.22, power)
      impact(a, shock, rig, power)
      pipe.focusImpact(0, 0.79, 0, shock, 1.12 * fade(-0.13, -0.07, 0.06, 0.31, shock), false)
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
    glow.color.set(shock < 0.31 ? 0x44afff : 0xffc968)
    glow.intensity = 3.15 * peal + 5.33 * crack + 18 * peakFlash + 4 * dive
  }
  function contact(g) {
    const age = g.time - lastHit
    if (age < 0 || age > 1.08) return
    where.copy(strike).sub(origin)
    const w = 1 - smooth(0.006, 0.317, age)
    if (heavy && g.action?.id === 'r' && g.action.t >= g.action.move.hit.at(-1)) return
    star(where, w * 1.16 * force, w)
    sparks(where, smooth(0, 0.48, age), force, w)
    if (fracture) {
      where.y -= 1.09
      ground(where, age, force * 0.68, false, g.time)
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
      if (id === 'r' && t >= 3.41 && t < 4.258) trail.reset()
      else trail.trace(g, rig, origin)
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
        else if (id === 'r') finale(g, a, t)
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
