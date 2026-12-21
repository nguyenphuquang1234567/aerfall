import * as T from 'three'
import { V } from '../mesh.js'
import { smooth } from '../combat.js'
import { canCatch } from './moves.js'
import { layer, ink, indigo, blue, ice, frost, white, bronze, gold, sun } from './materials.js'
import { discharge, history, rupture } from './weather.js'
import { belfry } from './belfry.js'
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
  const layers = [shell, vane, armor, rain, lightning, glint]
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
    f3 = new V(),
    f4 = new V(),
    f5 = new V()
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
    const scaleR = a.caught ? 1.24 : 1.0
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

    // === BEAT 1: GRAVITY-WELL IMPLOSION & VACUUM PINCH (t = 3.525s -> 4.01s) ===
    if (shock > -0.46 && shock < 0.03) {
      const imp = smooth(-0.46, -0.015, shock)
      const impA = smooth(-0.46, -0.34, shock) * (1 - smooth(-0.01, 0.03, shock))
      if (impA > 0.01) {
        const rad = (5.0 - 4.45 * imp * imp) * scaleR
        const seg = touch ? 12 : 16,
          rows = 4
        // Dark storm-void core contracting with electric-cyan/gold Fresnel rim (no whiteout!).
        const colA = imp > 0.82 ? gold : blue,
          colB = ink
        for (let i = 0; i < seg; i++) {
          const u0 = i / seg,
            u1 = (i + 1) / seg
          const th0 = 2 * PI * u0 + t * 2.1,
            th1 = 2 * PI * u1 + t * 2.1
          for (let j = 0; j < rows; j++) {
            const ph0 = PI * (0.08 + (0.84 * j) / rows),
              ph1 = PI * (0.08 + (0.84 * (j + 1)) / rows)
            const r0 = sin(ph0) * rad,
              y0 = focus.y + cos(ph0) * rad * 0.82
            const r1 = sin(ph1) * rad,
              y1 = focus.y + cos(ph1) * rad * 0.82
            p.set(focus.x + cos(th0) * r0, max(0.06, y0), focus.z + sin(th0) * r0)
            q.set(focus.x + cos(th0) * r1, max(0.06, y1), focus.z + sin(th0) * r1)
            r.set(focus.x + cos(th1) * r0, max(0.06, y0), focus.z + sin(th1) * r0)
            s.set(focus.x + cos(th1) * r1, max(0.06, y1), focus.z + sin(th1) * r1)
            rain.quad(p, q, r, s, colB, colA, impA * 0.56, impA * 0.64, 20 + u0, 0.14 + (0.72 * j) / rows, 20 + u1, 0.14 + (0.72 * (j + 1)) / rows)
          }
        }
        // Inward-streaking plasma needles converging onto the hammer pinch point.
        const nNeedles = touch ? 12 : 24
        for (let i = 0; i < nNeedles; i++) {
          const az = i * 2.3999 + t * 1.4
          const el = cos(i * 5.7) * 0.68
          const d = (6.2 * (1 - imp * 0.9) + 0.45 * sin(i * 3.1)) * scaleR
          tip.set(cos(az) * cos(el), sin(el) + 0.12, sin(az) * cos(el))
          lo.copy(focus).addScaledVector(tip, d)
          hi.copy(lo).addScaledVector(tip, (0.42 + 1.05 * imp) * scaleR)
          glint.point(lo, hi, 0.026 * (0.4 + 0.6 * imp) * scaleR, i % 2 ? gold : ice, white, impA)
        }
        // Downward converging sky-funnel tendrils.
        const nFunnel = touch ? 2 : 4
        for (let i = 0; i < nFunnel; i++) {
          const ang = (2 * PI * i) / nFunnel + t * 2.8
          const rSky = 4.8 * (1 - imp * 0.68) * scaleR
          start.set(cos(ang) * rSky, 14.5, sin(ang) * rSky)
          arc(start, focus, t, 211 + i * 19, 0.036 * (0.45 + 0.55 * imp), impA * 0.85, false, i % 2 === 0)
        }
      }
    }

    // === BEAT 2 & 3: MONUMENTAL HEAVEN-SHATTERING DETONATION & AFTERMATH ===
    let peakFlash = 0
    if (shock > -0.83 && shock < 1.48) {
      ground(floor, shock, a.caught ? 1.88 : 1.56, true, t)
      const hit = max(0, shock)
      const flare = fade(-0.075, 0.008, 0.11, 0.72, shock)
      peakFlash = fade(-0.02, 0.008, 0.045, 0.25, shock)

      // 2A. Colossal 3-Layer Divine Sky Pillar (24m tall, razor core + helical storm vortex).
      const pillarLife = fade(-0.025, 0.018, 0.18, 0.92, shock)
      if (pillarLife > 0.01) {
        const pinch = 1 - 0.78 * smooth(0.05, 0.82, hit)
        const expand = 1 - exp(-hit * 10)
        // Layer 1: Razor-tight blinding inner white-gold plasma lance (y = 0.05m -> 24m).
        const coreSeg = touch ? 10 : 14,
          coreRows = 3
        for (let i = 0; i < coreSeg; i++) {
          const u0 = i / coreSeg,
            u1 = (i + 1) / coreSeg
          const aA = 2 * PI * u0 - hit * 3.2,
            aB = 2 * PI * u1 - hit * 3.2
          for (let j = 0; j < coreRows; j++) {
            const v0 = j / coreRows,
              v1 = (j + 1) / coreRows
            const r0 = (0.24 + 0.82 * pinch * (1.22 - 0.38 * v0)) * scaleR
            const r1 = (0.24 + 0.82 * pinch * (1.22 - 0.38 * v1)) * scaleR
            const y0 = 0.05 + 24.0 * v0,
              y1 = 0.05 + 24.0 * v1
            p.set(cos(aA) * r0, y0, sin(aA) * r0)
            q.set(cos(aA) * r1, y1, sin(aA) * r1)
            r.set(cos(aB) * r0, y0, sin(aB) * r0)
            s.set(cos(aB) * r1, y1, sin(aB) * r1)
            rain.quad(p, q, r, s, sun, white, pillarLife * 0.9, pillarLife * 0.72, 20 + u0, 0.08 + 0.84 * v0, 20 + u1, 0.08 + 0.84 * v1)
          }
        }
        // Layer 2: High-contrast helical storm-vortex sheath with cathedral bell-skirt base (y = 0.05m -> 22m).
        const shSeg = touch ? 12 : 18,
          shRows = 4
        for (let i = 0; i < shSeg; i++) {
          const u0 = i / shSeg,
            u1 = (i + 1) / shSeg
          for (let j = 0; j < shRows; j++) {
            const v0 = j / shRows,
              v1 = (j + 1) / shRows
            const tw0 = 1.9 * v0 - hit * 4.5,
              tw1 = 1.9 * v1 - hit * 4.5
            const a00 = 2 * PI * u0 + tw0,
              a10 = 2 * PI * u1 + tw0
            const a01 = 2 * PI * u0 + tw1,
              a11 = 2 * PI * u1 + tw1
            const skirt0 = 1.85 * pow(1 - v0, 2.3) + 1.55 * v0 * v0
            const skirt1 = 1.85 * pow(1 - v1, 2.3) + 1.55 * v1 * v1
            const r0 = (1.35 + 1.35 * expand + skirt0 * (1.05 + 0.5 * expand)) * scaleR * (0.48 + 0.52 * pillarLife)
            const r1 = (1.35 + 1.35 * expand + skirt1 * (1.05 + 0.5 * expand)) * scaleR * (0.48 + 0.52 * pillarLife)
            const y0 = 0.05 + 22.0 * v0,
              y1 = 0.05 + 22.0 * v1
            p.set(cos(a00) * r0, y0, sin(a00) * r0)
            q.set(cos(a01) * r1, y1, sin(a01) * r1)
            r.set(cos(a10) * r0, y0, sin(a10) * r0)
            s.set(cos(a11) * r1, y1, sin(a11) * r1)
            rain.quad(
              p,
              q,
              r,
              s,
              j === 0 ? bronze : gold,
              j >= 2 ? blue : gold,
              pillarLife * (j === 0 ? 0.68 : 0.58),
              pillarLife * (j === shRows - 1 ? 0.28 : 0.56),
              20 + u0,
              v0,
              20 + u1,
              v1,
            )
          }
        }
        // Layer 3: Wide translucent counter-twisting storm curtain (y = 0.05m -> 15.5m).
        if (!touch) {
          const curSeg = 14,
            curRows = 3
          for (let i = 0; i < curSeg; i++) {
            const u0 = i / curSeg,
              u1 = (i + 1) / curSeg
            for (let j = 0; j < curRows; j++) {
              const v0 = j / curRows,
                v1 = (j + 1) / curRows
              const tw0 = -1.35 * v0 + hit * 2.6,
                tw1 = -1.35 * v1 + hit * 2.6
              const a00 = 2 * PI * u0 + tw0,
                a10 = 2 * PI * u1 + tw0
              const a01 = 2 * PI * u0 + tw1,
                a11 = 2 * PI * u1 + tw1
              const r0 = (3.2 + 2.5 * expand + 1.4 * v0) * scaleR
              const r1 = (3.2 + 2.5 * expand + 1.4 * v1) * scaleR
              const y0 = 0.05 + 15.5 * v0,
                y1 = 0.05 + 15.5 * v1
              p.set(cos(a00) * r0, y0, sin(a00) * r0)
              q.set(cos(a01) * r1, y1, sin(a01) * r1)
              r.set(cos(a10) * r0, y0, sin(a10) * r0)
              s.set(cos(a11) * r1, y1, sin(a11) * r1)
              rain.quad(p, q, r, s, indigo, bronze, pillarLife * 0.42, pillarLife * 0.28, 20 + u0, v0, 20 + u1, v1)
            }
          }
        }
      }

      // 2B. Monumental Translucent Fluted 3D Plasma Shock-Dome expanding across the arena (r = 0.9m -> 13.8m).
      if (hit > 0 && hit < 0.66) {
        const domeLife = smooth(0, 0.025, hit) * (1 - smooth(0.14, 0.64, hit))
        if (domeLife > 0.01) {
          const wave = 1 - exp(-hit * 5.6)
          const domeR = (0.95 + 12.85 * wave) * scaleR
          const dSeg = touch ? 14 : 20,
            dRows = touch ? 4 : 5
          const domeCol0 = hit < 0.14 ? bronze : indigo
          const domeCol1 = hit < 0.16 ? gold : ice
          for (let i = 0; i < dSeg; i++) {
            const u0 = i / dSeg,
              u1 = (i + 1) / dSeg
            const aA = 2 * PI * u0,
              aB = 2 * PI * u1
            const rib0 = 1 + 0.068 * cos(aA * 8 + hit * 3.5)
            const rib1 = 1 + 0.068 * cos(aB * 8 + hit * 3.5)
            for (let j = 0; j < dRows; j++) {
              const el0 = (0.5 * PI * j) / dRows,
                el1 = (0.5 * PI * (j + 1)) / dRows
              const hr0 = cos(el0) * domeR,
                hy0 = 0.05 + sin(el0) * domeR * 0.74
              const hr1 = cos(el1) * domeR,
                hy1 = 0.05 + sin(el1) * domeR * 0.74
              p.set(cos(aA) * hr0 * rib0, hy0, sin(aA) * hr0 * rib0)
              q.set(cos(aA) * hr1 * rib0, hy1, sin(aA) * hr1 * rib0)
              r.set(cos(aB) * hr0 * rib1, hy0, sin(aB) * hr0 * rib1)
              s.set(cos(aB) * hr1 * rib1, hy1, sin(aB) * hr1 * rib1)
              rain.quad(
                p,
                q,
                r,
                s,
                j === 0 ? domeCol1 : domeCol0,
                domeCol1,
                domeLife * (0.52 - 0.08 * j),
                domeLife * (0.44 - 0.08 * j),
                20 + u0,
                0.08 + (0.76 * j) / dRows,
                20 + u1,
                0.08 + (0.76 * (j + 1)) / dRows,
              )
            }
          }
        }
      }

      // 2C. Three Intersecting Orthogonal Celestial Bell-Resonance Sonic Rings (glint).
      if (hit > 0 && hit < 0.76) {
        const ringLife = smooth(0, 0.022, hit) * (1 - smooth(0.18, 0.74, hit))
        const rw = 1 - exp(-hit * 6.4)
        const rSeg = touch ? 16 : 24
        sonicRing(focus, (0.9 + 13.6 * rw) * scaleR, 0.095 * scaleR * ringLife, 0.08, 0.04, a.bearing + hit * 0.5, gold, sun, ringLife, rSeg)
        sonicRing(focus, (0.75 + 11.2 * rw) * scaleR, 0.078 * scaleR * ringLife, 0.84, 0.34, a.bearing + 0.55 + hit * 0.8, gold, white, ringLife * 0.9, rSeg)
        sonicRing(focus, (0.75 + 11.2 * rw) * scaleR, 0.078 * scaleR * ringLife, -0.84, -0.34, a.bearing - 0.55 - hit * 0.8, ice, frost, ringLife * 0.85, rSeg)
      }

      // 2D. Sculpted Gilded Impact Crown Spikes bursting around the crater lip (METAL).
      if (hit > 0 && hit < 0.42) {
        const spLife = smooth(0, 0.025, hit) * (1 - smooth(0.12, 0.41, hit))
        const spWave = 1 - exp(-hit * 9.5)
        const nSpikes = touch ? 8 : 12
        for (let i = 0; i < nSpikes; i++) {
          const ang = (2 * PI * i) / nSpikes + a.bearing
          const cs = cos(ang),
            sn = sin(ang)
          const r0 = (1.2 + 4.4 * spWave) * scaleR
          const r1 = r0 + (1.2 + 0.95 * (i % 2)) * scaleR * spLife
          lo.set(cs * r0, 0.12 + 0.35 * spWave, sn * r0)
          hi.set(cs * r1, 0.78 + 1.25 * spWave + 0.38 * (i % 2), sn * r1)
          armor.point(lo, hi, (0.105 + 0.042 * (i % 2)) * scaleR * spLife, bronze, i % 2 ? sun : gold, spLife)
        }
      }

      // 2E. Cataclysmic Sky Lightning Barrage + Cinema Anamorphic Cross-Flare.
      if (flare) {
        // Three tightly braided razor-sharp center heaven-bolts slamming straight from the storm clouds.
        for (let k = 0; k < 3; k++) {
          const ka = (2 * PI * k) / 3 + t * 3.1
          const off = 0.65 * scaleR
          start.set(-b * 1.15 + cos(ka) * off * 1.9, 22.5, -c * 1.15 + sin(ka) * off * 1.9)
          end.set(cos(ka) * off * 0.55, 0.05, sin(ka) * off * 0.55)
          arc(start, end, t, 2 + k * 13, (k === 0 ? 0.155 : 0.095) * flare * scaleR, flare, true, k !== 2)
        }
        // Perimeter ring of thunder-spears slamming around the crater.
        const nRingBolts = touch ? 5 : 10
        for (let i = 0; i < nRingBolts; i++) {
          const ang = (2 * PI * i) / nRingBolts + 0.31
          const rad = (5.6 + 3.4 * sin(i * 5.3 + 1.2)) * scaleR
          const ex = cos(ang) * rad,
            ez = sin(ang) * rad
          end.set(ex, 0.06, ez)
          start.set(ex * 1.32, 16.5 + 5.2 * sin(i * 7.1), ez * 1.32)
          arc(start, end, t, 7 * i + 23, 0.048 * flare * scaleR, flare * (0.68 + 0.28 * cos(i * 2)), i < 4, i % 2 === 0)
        }
        star(focus, 3.25 * flare * scaleR, flare * 0.85)
        if (peakFlash > 0.02) {
          // Cinema-wide anamorphic horizontal lens streak & towering vertical lance flash.
          lo.copy(focus).addScaledVector(xAxis, -6.8 * scaleR * peakFlash)
          hi.copy(focus).addScaledVector(xAxis, 6.8 * scaleR * peakFlash)
          glint.point(lo, hi, 0.14 * scaleR * peakFlash, sun, white, peakFlash)
          lo.copy(focus).addScaledVector(yAxis, -1.0 * scaleR)
          hi.copy(focus).addScaledVector(yAxis, 13.5 * scaleR * peakFlash)
          glint.point(lo, hi, 0.24 * scaleR * peakFlash, frost, white, peakFlash * 0.88)
        }
      }

      // 2F. Luminous Thermal Updraft Ribbons & Rising Crater Embers (cooling aftermath).
      if (hit > 0.16) {
        const aft = smooth(0.16, 0.36, hit) * (1 - smooth(0.95, 1.46, hit))
        if (aft > 0.01) {
          const nWisps = touch ? 4 : 6
          for (let i = 0; i < nWisps; i++) {
            const baseA = (2 * PI * i) / nWisps + hit * 0.85
            const rad = (2.1 + 1.9 * (i % 3)) * scaleR
            for (let j = 0; j < 5; j++) {
              const v0 = j / 5,
                v1 = (j + 1) / 5
              const aA = baseA + v0 * 1.45,
                aB = baseA + v1 * 1.45
              const y0 = 0.2 + (v0 * 5.2 + hit * 1.8) * scaleR
              const y1 = 0.2 + (v1 * 5.2 + hit * 1.8) * scaleR
              const wRib = 0.42 * scaleR * aft
              p.set(cos(aA) * rad, y0, sin(aA) * rad)
              q.set(cos(aA) * (rad + wRib), y0 + 0.15, sin(aA) * (rad + wRib))
              r.set(cos(aB) * rad, y1, sin(aB) * rad)
              s.set(cos(aB) * (rad + wRib), y1 + 0.15, sin(aB) * (rad + wRib))
              rain.quad(p, q, r, s, i % 2 ? gold : ice, i % 2 ? sun : frost, aft * 0.45, aft * 0.35, v0, 0, v1, 1)
            }
          }
          const nEmbers = touch ? 18 : 36
          for (let i = 0; i < nEmbers; i++) {
            const ang = i * 2.39996 + hit * (0.45 + 0.35 * sin(i))
            const rad = (0.8 + 6.4 * ((i * 0.61803) % 1)) * scaleR
            const phase = (i * 0.317) % 1
            const ey = 0.14 + (hit * (1.6 + 2.9 * ((i * 0.38197) % 1)) + phase * 2.4) * scaleR
            p.set(cos(ang) * rad, ey, sin(ang) * rad)
            q.set(p.x + cos(ang + 1.4) * 0.11, ey + (0.18 + 0.14 * phase) * scaleR, p.z + sin(ang + 1.4) * 0.11)
            glint.point(p, q, 0.024 * aft * scaleR, i % 4 ? bronze : ice, i % 4 ? sun : white, aft)
          }
        }
      }

      pipe.focusImpact(0, 1.13, 0, shock, 1.65 * fade(-0.13, -0.072, 0.1, 0.58, shock), false)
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
    glow.color.set(t < 3.97 ? 0x4aa3ff : peakFlash > 0.35 ? 0xfff0cc : 0xffa438)
    glow.intensity = 3.15 * peal + 5.33 * crack + 26 * peakFlash + 14 * dive
  }
  function contact(g) {
    const age = g.time - lastHit
    if (age < 0 || age > 1.08) return
    where.copy(strike).sub(origin)
    const w = 1 - smooth(0.006, 0.317, age)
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
