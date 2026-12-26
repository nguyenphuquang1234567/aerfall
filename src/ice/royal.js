import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { TAU } from '../mesh'
import { smooth as s, lerp } from '../combat'
import { gate } from './actor'
import { pinion, belfry, dial, clockHand } from './regalia'
import { rim } from '../rift/duel'
const { cos, sin, PI, abs, max, min, exp, atan, hypot } = Math
const mint = 0x6efffd,
  pearl = 0xddfaff,
  gold = 0xffbc68,
  blue = 0x4c7fea

// The reflected skaters use the queen's fitted bind pose and resampled cloth
// tracks. Each gets its own skeleton so a free leg can trail the standing leg.
function reflection(stage, boss, hand, hero) {
  const body = clone(boss.root.children[0]),
    bones = [],
    sources = []
  const material = new T.MeshLambertMaterial({ color: hand ? 0xc29bff : 0x55ddff, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hero = hero
    shader.fragmentShader =
      'uniform vec3 hero;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 dir=normalize(vViewPosition+vec3(1.e-5));
      vec3 toHero=(viewMatrix*vec4(hero,1.)).xyz+vViewPosition;
      float along=dot(toHero,dir);
      if(along<.08&&length((toHero-along*dir)*vec3(1.,.54,1.))<.64)discard;
      float fres=1.-smoothstep(.08,.69,abs(dot(normal,normalize(vViewPosition+vec3(1.e-5)))));
      outgoingLight=diffuseColor.rgb*(.36+.47*normal.y+.22*normal.z)+vec3(.63,1.1,1.46)*fres;
      #include <opaque_fragment>`,
      )
  }
  body.traverse((o) => {
    if (o.isMesh) {
      if (o.morphTargetInfluences)
        o.morphTargetInfluences = boss.root.getObjectByName(o.name).morphTargetInfluences
      o.material = material
      o.frustumCulled = false
    }
    if (o.isBone) {
      bones.push(o)
      sources.push(boss.root.getObjectByName(o.name))
    }
  })
  const leg = body.getObjectByName(hand ? 'mixamorigRightUpLeg' : 'mixamorigLeftUpLeg')
  const knee = body.getObjectByName(hand ? 'mixamorigRightLeg' : 'mixamorigLeftLeg')
  const pivot = new T.Group()
  pivot.add(body)
  stage.root.add(pivot)
  pivot.visible = false
  return {
    pivot,
    skate(x, y, z, yaw, lean, lift, size) {
      for (let j = 0; j < bones.length; j++) {
        bones[j].position.copy(sources[j].position)
        bones[j].quaternion.copy(sources[j].quaternion)
      }
      leg.rotateX(0.36 * lift)
      knee.rotateX(0.45 * lift)
      pivot.visible = true
      pivot.position.set(x, y, z)
      pivot.scale.setScalar(size)
      pivot.rotation.set(0.18 * lift, yaw, lean, 'YXZ')
    },
  }
}

export function royalActs({
  pool,
  gem,
  slab,
  spark,
  breath,
  shatter,
  wake,
  pipe,
  boss,
  stage,
  noise,
  hero,
}) {
  const feather = pool(pinion(), 360, 'feather'),
    cut = pool(pinion(true), 208, 'bladeIce')
  const tower = pool(belfry(), 86, 'palace')
  const face = pool(dial(), 3, 'palace')
  const hand = pool(clockHand(), 6, 'palace')
  const pair = [reflection(stage, boss, 0, hero), reflection(stage, boss, 1, hero)]
  const spine = new T.Vector3()
  let amount = 1
  function wings(x, y, z, yaw, size, spread, bank, t, small) {
    if (size < 0.005) return
    const c = cos(yaw),
      sine = sin(yaw)
    const layers = small ? 1 : 3,
      count = small ? 7 : pipe.touch ? 11 : 15
    for (let k = 0; k < layers; k++)
      for (let j = 0; j < count; j++)
        for (let sign = -1; sign <= 1; sign += 2) {
          const u = j / (count - 1),
            phase = u * 2.5 + 2.7 * t
          const w = (1 - 0.32 * k) * (1 - 0.57 * u)
          const span = size * (0.37 + 0.92 * sin(PI * (u * 0.66 + 0.34))) * w
          const a =
            (0.59 + 1.87 * u - 0.15 * k) * (0.37 + 0.63 * spread) + 0.078 * sin(phase) + bank * sign
          const rake = 0.15 + 0.48 * (1 - spread) + 0.18 * u + 0.047 * sin(phase * 1.53)
          const lateral = sign * size * (0.011 + 0.2 * (1 - u) + 0.12 * sin(PI * u)) * (1 - k * 0.26)
          const back = size * (0.16 + 0.075 * u - 0.06 * k)
          const X = x + lateral * c - back * sine,
            Z = z - lateral * sine - back * c,
            Y = y + size * (0.22 - 0.18 * u) * (1 - 0.26 * k)
          const width = size * (small ? 0.084 : 0.065) * (0.87 + 0.19 * sin(PI * u)) * (1 - k * 0.16)
          feather(
            X,
            Y,
            Z,
            width,
            span,
            span * 0.92,
            -rake,
            yaw + sign * (0.18 + 0.35 * u - 0.19 * k),
            -sign * a,
          )
          if (k === 0 && !small && j % 3 === 0) {
            const b = yaw + sign * (0.24 + 0.38 * u)
            const dx = sign * span * sin(a),
              dz = -span * (cos(a) * sin(rake) + 0.13 * cos(rake))
            spark(
              X + dx * cos(b) + dz * sin(b),
              Y + span * (cos(a) * cos(rake) - 0.13 * sin(rake)),
              Z - dx * sin(b) + dz * cos(b),
              (0.45 * size) / 3,
              1,
              0.1,
              sin(t * 3 + j) ** 4,
              phase,
            )
          }
        }
  }

  // Trace the same parabola as the floor shader. Skates cut the path first,
  // then the whole groove fractures on the beat, even at the outside bend.
  function skate(m, t, last) {
    const d = t - m.time,
      age = t - m.start,
      progress = (t - m.start) / (m.time - m.start)
    if (d > 1.32 || age < 0) return
    const direction = (m.reverse ? -1 : 1) * (m.hand === 1 ? -1 : 1)
    const travel = s(0.06, 0.99, progress)
    let start = 0,
      end = 0
    for (let i = -32; i <= 32; i++) {
      const v = (m.h * i) / 32,
        u = m.bend * v * v
      if (hypot(m.x + m.c * u + m.s * v, m.z - m.s * u + m.c * v) < rim - 0.17) {
        start = min(start, v)
        end = max(end, v)
      }
    }
    const p = direction === 1 ? travel : 1 - travel
    const v = lerp(start, end, p),
      u = m.bend * v * v
    const x = m.x + m.c * u + m.s * v,
      z = m.z - m.s * u + m.c * v
    const scale = gate(progress, 0, 0.23, 1, 1.21)
    const yaw = m.yaw + atan(2 * m.bend * v) + (direction < 0 ? PI : 0)
    const spin = TAU * s(0.52, 1.04, progress) * direction
    const lift = sin(PI * travel),
      lean = direction * (0.23 * lift + 0.12 * sin(spin))
    if (scale > 0.003 && m.hand < 2) {
      const h = -2.6 * (1 - scale) + 0.06 + 0.21 * lift
      pair[m.hand].skate(x, h, z, yaw + spin, lean, lift, 1.09)
      wings(x, h + 1.45, z, yaw + spin, 1.84 * scale, 0.9, lean, t, true)
      spark(x, h + 1.35, z, 2.3, 2, 0, 0.32 * scale)
      wake(x, 0.15, z, 0.64 * scale)
    }
    const n = pipe.touch ? 29 : 48
    for (let j = 0; j <= n; j++) {
      const step = j / n,
        q = direction === 1 ? step : 1 - step
      const k = lerp(start, end, q)
      const side = m.bend * k * k,
        b = m.yaw + atan(2 * m.bend * k)
      const X = m.x + m.c * side + m.s * k,
        Z = m.z - m.s * side + m.c * k
      if (hypot(X, Z) > rim) continue
      const r = noise[124 + j * 4]
      const wakeAge = travel - step
      if (wakeAge >= 0 && d < 0.23) {
        const trail = 1 - s(0.02, 0.23, d),
          water = exp(-wakeAge * 9) * trail
        const h = 0.25 + r * 0.86
        // A polished line of cut ice is laid down by the two boots.
        for (let foot = -1; foot <= 1; foot += 2) {
          const w = foot * (0.075 + 0.21 * sin(step * 4 * PI) ** 2)
          gem(
            X + w * m.c,
            0.043,
            Z - w * m.s,
            0.046 * trail,
            0.41,
            0.047,
            PI * 0.5,
            b,
            0,
            foot === 1 ? mint : pearl,
          )
          if (water > 0.05) {
            const by = foot * (0.32 + r * 1.4) * (1 - water)
            spark(X + by * m.c, 0.14 + h * (1 - water), Z - by * m.s, h, 0, 0, water * 0.61, j * 1.19)
          }
        }
      }
      const age = d - 0.083 * r
      if (age < -0.1 || age > 1.18) continue
      const h = gate(age, -0.071, 0.08, 0.13, 0.62 + 0.31 * r) * (0.98 + 2.55 * r * r) * (last ? 1.36 : 1)
      const flank = j % 2 ? -1 : 1,
        w = flank * (0.43 + 0.44 * r)
      cut(
        X + w * m.c,
        -0.16,
        Z - w * m.s,
        0.23 + 0.27 * r,
        h,
        h * 0.79,
        0.21 * flank,
        b,
        flank * (0.23 + r * 0.35),
      )
      if (j % 3 === 0) {
        const a = max(0, age)
        spark(X, 0.15 + 0.44 * h, Z, 0.9 + r * 0.58, 2, 0.04, exp(-9 * a) * (last ? 0.19 : 0.39))
        spark(X, 0.37 + h, Z, 0.43 + r * 0.53, 1, 0.09, 0.6 * exp(-5 * a), b)
        spark(X, 0.28 + a * 1.3, Z, 0.83 + a * 2, 0, 0.08, 0.23 * exp(-3 * a), j)
      }
    }
  }

  function ballet(a, t) {
    const bow = gate(t, 0, 0.66, 0.71, 1.38),
      beat = stage.u.flare.value
    const unfurl = gate(t, 0.49, 1.3, 10.53, 11.03)
    const stride = gate(t, 1.16, 2.44, 8.94, 10.01)
    const finish = gate(t, 8.87, 10.48, 10.72, 11.08)
    boss.back.getWorldPosition(spine).sub(stage.root.position)
    const opening =
      0.24 + 0.68 * s(0.66, 1.21, t) - 0.47 * beat - 0.46 * gate(t, 9.16, 9.94, 10.03, 10.56)
    const size = unfurl * (3.16 + 1.27 * stride + 1.27 * finish + 0.23 * sin(t * 2.2))
    wings(spine.x, spine.y, spine.z, boss.root.rotation.y, size, opening, 0.082 * sin(3 * t), t, false)
    // A single crystal quill rises in her palm, becomes the fan on her back.
    feather(
      a.x + boss.left.x,
      boss.left.y + 0.036,
      a.z + boss.left.z,
      0.061 * bow,
      0.57 * bow,
      0.42 * bow,
      -0.13,
      a.yaw,
      -0.46 + 0.23 * sin(4 * t),
    )
    if (t < 2.66) {
      for (let j = 0; j < 2; j++) {
        const sign = j ? 1 : -1
        const w = gate(t, 0.87, 1.63, 1.85, 2.57)
        const across = sign * (0.18 + 3.22 * s(1, 2.11, t))
        const x = a.x + across * a.c - 1.34 * a.s,
          z = a.z - across * a.s - 1.34 * a.c
        if (w > 0.01) {
          pair[j].skate(x, -2.79 * (1 - w), z, a.yaw + sign * 0.83, sign * 0.12, 0.48, 1.04)
          spark(x, 0.6 * w, z, 1.9, 2, 0, 0.63 * w)
        }
      }
    }
    for (const m of a.spots) skate(m, t, m.i === 5)
    const d = t - 10.78
    for (let j = 0; j < 95 * amount; j++) {
      const i = j * 7,
        r = noise[i + 2],
        bias = j % 2 ? 1 : -1
      const age = (t * 0.38 + noise[i]) % 1
      const e = (1 - age) ** 1.6
      const turn = (noise[i + 3] + t * 0.15) * TAU
      const w = gate(t, 0.65, 1.64, 10.38, 10.69) * sin(PI * age) * (0.14 + r * 0.34)
      const fly = d > 0.0 ? s(0, 1.22, d) : 0
      const h = d < 0 ? w : (0.38 + r) * sin(PI * fly)
      const dist = d < 0 ? (2.76 + 2.34 * e) * (0.83 + 0.46 * finish) : fly * (4 + 10 * r)
      const x = spine.x + cos(turn) * dist,
        z = spine.z + sin(turn) * dist
      const y =
        d < 0
          ? spine.y + sin(turn * 2) * 1.44 + 2.78 * e
          : spine.y + sin(fly * PI) * (1.76 + noise[i + 1] * 6.43) - fly * 3
      feather(x, y, z, h * 0.17, h, h, turn * 1.4, t * 2 + r, turn + age * 3 * bias)
    }
    if (d >= 0) shatter(spine.x, spine.y, spine.z, d, 2.41, 0.12, 1260)
  }
  function clock(x, y, z, size, yaw, angle, tilt, t, sever) {
    const w = sin(yaw),
      c = cos(yaw)
    face(x, y, z, size, size, size, tilt, yaw, 0)
    for (let i = 0; i < 2; i++) {
      const q = (0.115 + 0.034 * i) * size
      const scale = size * (1 - sever)
      hand(
        x + q * w * cos(tilt),
        y - sin(tilt) * q,
        z + q * c * cos(tilt),
        scale * (i ? 0.66 : 1.08),
        scale * (i ? 0.94 : 0.68),
        scale,
        tilt,
        yaw,
        -(i ? angle : angle / 12 + 5.74),
      )
    }
    spark(x + 0.21 * size * w, y, z + 0.21 * size * c, size * 0.36, 2, 0.76, 0.54)
    spark(
      x + size * (0.93 * c * sin(angle) + 0.15 * w),
      y + size * 0.93 * cos(angle),
      z + size * (-0.93 * w * sin(angle) + 0.15 * c),
      size * 0.21,
      1,
      0.92,
      0.78,
      t,
    )
  }

  function midnight(a, t) {
    const turn = a.yaw,
      c = a.c,
      si = a.s
    const show = s(0.05, 0.49, t),
      grow = s(0.84, 1.94, t)
    const d = t - a.beats[5]
    const strike = s(-0.42, 0.025, d)
    const vanish = s(0.13, 0.99, d)
    let time = 0,
      drop = 0
    for (let j = 0; j < a.beats.length; j++) {
      const delta = t - a.beats[j]
      time += s(-0.52, -0.09, delta) + 0.064 * gate(delta, -0.12, -0.04, 0, 0.26)
      drop += gate(delta, -0.28, 0.02, 0.09, 0.78)
    }
    const angle = TAU * (time / 6 + grow - 1)
    const size = show * (0.194 + grow * 4.69) * (1 - vanish)
    const finale = a.marked === a.beats.length ? a.spots.at(-1) : null
    // Unseat the dial. Strike the same square that just turned hostile and
    // drive it through the lake, leaving the mechanism visible underfoot.
    const fall = finale ? s(-1.13, 0.06, d) : 0
    const x = lerp(a.x + lerp(boss.left.x, -5.4 * si, grow), finale?.x ?? a.x, fall)
    const y =
      lerp(boss.left.y + 0.282, 5.37 - 0.42 * drop + 0.36 * sin(0.86 * t), grow) * (1 - strike) +
      2.45 * sin(PI * fall) -
      vanish * 2.35
    const z = lerp(a.z + lerp(boss.left.z, -5.4 * c, grow), finale?.z ?? a.z, fall)
    const sever = gate(t, 5.53, 6.21, 6.97, 7.57)
    clock(x, y, z, size, turn, angle, -0.4 * (1 - grow) - s(-1.03, -0.04, d) * PI * 0.5, t, sever)
    const active = gate(t, 0.74, 2.01, 10.96, 11.88)
    const collapse = s(-0.61, 0.22, d)
    // Towers come out of the reflection, turn over on their hinges and
    // hang point-down. Every strike dislodges another tier in the skyline.
    for (let j = -9; j <= 9; j++) {
      const k = abs(j),
        r = noise[610 + k]
      const oblique = k * 0.178,
        z0 = -15.3 * cos(oblique) + 2.4
      const x0 = 13.66 * sin(oblique) * Math.sign(j)
      const rise = s(0.75 + k * 0.045, 1.54 + k * 0.061, t)
      const flip = s(0.95 + k * 0.049, 1.94 + k * 0.053, t)
      const weight = (1 - vanish) * rise
      const h = weight * (k % 3 === 0 ? 3.32 : 1.73 + r * 1.32)
      const Y =
        rise * (13.83 + 3.37 * r + 1.11 * cos(k * 1.5 + t * 0.76) - 0.81 * drop) - collapse * (10 + 6 * r)
      const X = a.x + x0 * c + z0 * si,
        Z = a.z - x0 * si + z0 * c
      tower(
        X,
        Y,
        Z,
        (k % 3 ? 1.13 : 2.03) * weight,
        h,
        (k % 3 ? 1.13 : 2.03) * weight,
        PI * flip + 0.15 * sin(j + t),
        turn + 0.31,
        Math.sign(j) * (0.56 * (1 - flip) + 0.15 + 0.33 * collapse),
      )
      if (k > 1 && k % 3 !== 1) {
        const q = weight * (1.6 + 0.78 * r)
        tower(
          X + si * 2.07,
          Y * 0.64 + 0.12,
          Z + c * 2.07,
          weight,
          q,
          weight,
          PI * flip,
          turn,
          -0.16 * sin(j),
        )
      }
      spark(X, Y - 2.07 * h, Z, 2.64, 0, 0.33, active * 0.25, j)
    }
    // Clockwork snow suspended in the updraft between bell strikes.
    for (let j = 0; j < 143 * amount; j++) {
      const x0 = (noise[j * 4 + 16] - 0.5) * 31,
        z0 = -11 + noise[j * 4 + 17] * 15
      const h = (noise[j * 4 + 18] + t * 0.23) % 1
      const pulse = active * sin(h * PI),
        r = noise[j * 4 + 91]
      const X = a.x + c * x0 + si * z0,
        Z = a.z - si * x0 + c * z0
      const Y = (11.5 * h + 0.63) * (1 - strike) - d * strike
      const w = pulse * (0.022 + 0.064 * r)
      gem(
        X,
        Y,
        Z,
        w,
        w * (3.6 + 4.6 * drop),
        w,
        0.38 * sin(j + t),
        turn,
        t * 0.6 + j,
        r > 0.64 ? gold : mint,
      )
      if (j % 3 === 0) spark(X, Y, Z, 0.39 + r * 0.49, 1, r, pulse * 0.87, j)
    }
    for (const m of a.spots) {
      const age = t - m.time
      if (age > 1.18) continue
      const hit = s(-0.32, 0.033, age)
      const load = gate(age, -1.02, -0.53, 0.05, 0.67)
      if (m.i === 2) {
        const delay = m.hand * 0.09
        const latch = s(m.start + delay, m.start + 0.58 + delay, t)
        const lock = gate(age, -1.44, -0.95, 0.11, 0.66)
        const sweep = m.yaw + (m.hand ? 1 : -1) * (1.38 * (1 - s(-0.93, -0.17, age)))
        const X = lerp(x, m.x, latch),
          Z = lerp(z, m.z, latch)
        const height = lerp(y, 2.72 + 0.66 * m.hand, latch) * (1 - hit) + 0.11 + 0.05 * m.hand
        const scale = lock * (0.41 + 0.59 * latch)
        for (let j = 0; j < 2; j++)
          hand(
            X,
            height,
            Z,
            scale * (m.hand ? 8.4 : 10.4),
            scale * 9,
            scale * 3.6,
            0.38 + 1.19 * latch,
            sweep + j * PI,
            0,
          )
        spark(X, height, Z, 1.47, 2, 0.8, lock * 0.65)
        if (age >= 0)
          for (let j = -2; j <= 2; j++) {
            if (!j && m.hand) continue
            shatter(X + m.s * j * 3.34, 0.07, Z + m.c * j * 3.34, age, 0.78, 0.52, 243 * (j + 3))
          }
        continue
      }
      const Y = 10.48 - 2.59 * s(-1, -0.44, age) - 7.93 * hit - 3.37 * s(0.04, 0.61, age)
      const X = m.safe ? m.fromX : m.x,
        Z = m.safe ? m.fromZ : m.z
      const r = m.safe ? 1.29 : 2.53
      const h = load * r
      // Tip pivot. The butt goes up, leaving the tile visible until contact.
      if (m.safe) tower(X, Y + h * 3.54, Z, h * 0.92, h, h * 0.92, PI, turn + hit * 1.14, 0)
      else
        for (let j = 0; j < 4; j++) {
          const phi = turn + j * PI * 0.5
          const radius = 4.9 - 1.57 * hit
          tower(
            X + radius * sin(phi),
            Y + 2.9 * h,
            Z + radius * cos(phi),
            h * 0.42,
            h * 0.86,
            h * 0.42,
            PI - 0.23 * (1 - hit),
            phi,
            0,
          )
        }
      if (m.safe && age < 0) {
        const step = s(m.start, m.start + 0.24, t)
        const w = m.w
        for (let j = 0; j < 4; j++) {
          const b = turn + j * PI * 0.5
          const dx = sin(b) * 1.414 * w,
            dz = cos(b) * 1.414 * w
          const y = step * (0.42 + 0.12 * sin(j * PI + t * 5))
          gem(m.x + dx, y, m.z + dz, 0.116, y, 0.116, 0, b, 0, gold)
          spark(m.x + dx, y * 2, m.z + dz, 0.47, 1, 0.42, step, b)
        }
        for (let j = 0; j < 29 * amount; j++) {
          const k = (t * 1.11 + noise[j + 23]) % 1
          const u = (noise[213 + j] - 0.5) * w * 2,
            v = (j % 2 ? 1 : -1) * w
          spark(
            m.x + m.c * u + m.s * v,
            k * 0.92,
            m.z - m.s * u + m.c * v,
            0.21,
            1,
            0,
            step * sin(k * PI),
            j,
          )
        }
      }
      spark(X, Y, Z, 1.84, 2, 0.72, load * 0.58)
      if (age >= 0) {
        shatter(X, 0.13, Z, age, m.safe ? 1.37 : 2.83, 0.97, m.i * 481)
        breath(X, Z, r * 1.4, age, load, 0.52)
        // Ejected, staggered chunks of the shattered glass vault.
        for (let j = 0; j < 33 * amount; j++) {
          const b = noise[680 + j] * TAU,
            u = noise[422 + j],
            v = noise[348 + j]
          const dist = r * (0.68 + u + age * (1.56 + v * 3.27))
          const y = age * (6.11 + u * 5.75) - age * age * 12
          const w = (0.14 + 0.39 * v) * (1 - s(0.31, 0.96, age))
          slab(
            X + sin(b) * dist,
            y - 0.32,
            Z + cos(b) * dist,
            w,
            1.71 * w,
            0.67 * w,
            age * 7 + u,
            b,
            age * 6,
            j % 3 ? blue : pearl,
          )
        }
      }
    }
  }

  return function acts(f, a, reduced, budget) {
    pair[0].pivot.visible = pair[1].pivot.visible = false
    if (!a?.ultimate) return
    amount = budget
    if (a.id === 'ballet') ballet(a, a.t)
    else midnight(a, a.t)
    for (const m of a.spots) {
      const age = a.t - m.time
      if (age < -0.096 || age > 0.75 || m.i < a.clearedBeats) continue
      const power = a.forces[m.i] * exp(-6 * max(0, age))
      const x = m.safe ? m.fromX : m.x,
        z = m.safe ? m.fromZ : m.z
      if (!reduced) pipe.focusImpact(x - f.ox, 0.68, z - f.oz, age, power, false)
      if (age >= 0) stage.u.light.value.set(x, z, power * 2.58, 0)
      break
    }
  }
}
