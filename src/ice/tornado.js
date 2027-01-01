import { TAU } from '../mesh'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { shatterAt, travel, touchdown, passes } from './gale'
import { atelier, enamel, exhibit } from './enamel'
import { vortex } from './vortex'

const { PI, cos, sin, max, min, exp, sqrt, atan2, hypot } = Math

// The strands lock into fluted glass a little before the blast. Their
// cross sections turn from a broad face to a cutting edge at the tips.
function frozenWind(ctx, cloud) {
  const { grid, finish } = atelier(ctx.pipe.touch)
  for (let j = 0; j < 3; j++) {
    grid(
      173,
      12,
      0x50bcff,
      4,
      (u, a, c, b) => {
        const h = 0.07 * j + 0.83 * u
        const theta = TAU * (2.41 * h + j / 3)
        const taper = sin(PI * u)
        const width = (0.32 + 0.48 * h) * taper * (1 + 0.19 * sin(19 * h + j))
        const r =
          1.74 + 1.18 * h + 2.48 * h * h * h + 0.14 * sin(3 * theta) + width * (0.59 * b + 0.32 * c)
        const y = 1.07 + 8.11 * h + width * c + 0.16 * cos(theta * 2 + j)
        return [sin(theta) * r, y, cos(theta) * r]
      },
      j,
    )
  }
  const material = enamel(
    ctx,
    { snowMap: { value: cloud } },
    'uniform float play;',
    `
    float open=smoothstep(10.08,10.78,play-.22*band.z);
    float blast=smoothstep(11.46,11.79,play);
    p.xz*=.87+.13*open+blast*(.89+.37*sin(band.z*109.));
    p.y+=blast*(2.+sin(band.z*76.));
  `,
    `
    float seam=abs(cos(6.283185*band.w));
    float crest=pow(max(.0001,seam),18.);
    // Refract through the back of the strand. Facets stay in the material
    // frame while highlights run along the cutting edges.
    float fold=cos(6.283185*band.w);
    vec2 flow=vec2(9.*band.z,fold*.54+band.z*3.3+band.y*.63);
    vec4 current=texture2D(snowMap,flow);
    vec4 inclusions=texture2D(snowMap,flow*vec2(3.,1.7)+current.rg*.21);
    float facet=smoothstep(.31,.83,current.r*.47+inclusions.b*.58+.23*strand);
    float feather=abs(fract(3.*fold+current.g*.46+.29*inclusions.r)-.5);
    float vein=exp(-feather*31.)*smoothstep(.26,.8,inclusions.r);
    float edgeTime=1.21*smoothstep(10.09,10.95,play)-band.z-.17*flake.g;
    float split=smoothstep(11.49,11.81,play)*1.54;
    if(edgeTime<0. || split>flake.g+.16*flake.b)discard;
    vec3 sky=texture2D(sceneMap,clamp(uv+.043*R.xy,.001,.999)).rgb;
    float glint=exp(-abs(fract(4.*band.z-.46*play+.22*R.x)-.5)*22.);
    vec3 edgeIce=vec3(.68,1.17,1.54);
    vec3 deep=vec3(.003,.028,.14);
    vec3 glass=mix(deep,vec3(.015,.31,.81),.44*key+.35*current.b+.15*strand+.38*facet);
    glass*=.71+.26*facet+.33*smoothstep(.63,.87,abs(R.y));
    c=glass+.32*min(sky,vec3(1.31))+edgeIce*(.31*fres+.18*sheen+.38*crest+.34*glint+.17*vein+spec+exp(-19.*edgeTime)+.34*split);
    c+=edgeIce*(.21*inclusions.b+.42*crest)*smoothstep(.48,.91,current.r+.21*inclusions.r);
  `,
    'uniform sampler2D snowMap;',
  )
  return exhibit(ctx, 'Tornado · frozen wind', finish(), material)
}

export function tornadoFx(ctx, kit) {
  const { spark, noise, gem, boss, pipe } = ctx
  const air = vortex(ctx),
    ice = frozenWind(ctx, air.cloud)
  const N = air.segments
  // Two continuous threads first wind up from the planted foot, gathering
  // at the moving wrists. The upward gust then starts at each palm.
  function cast(f, t) {
    const coil = gate(t, 0.22, 0.77, 1.8, 2.38),
      lift = gate(t, 1.79, 2.24, 2.62, 3.38)
    if (coil + lift <= 0) return
    for (let j = 0; j < 2; j++) {
      const hand = j ? boss.left : boss.right
      const theta = atan2(hand.x, hand.z)
      const reach = hypot(hand.x, hand.z)
      if (coil > 0)
        for (let i = 0; i <= N; i++) {
          const u = i / N,
            tail = 1 - u
          const angle = theta - tail * (3.22 + 3.83 * s(0.38, 1.53, t))
          const r = reach + sin(PI * u) * (0.54 + 0.16 * sin(7 * u - t * 3)) + 0.19 * tail
          const x = f.ox + r * sin(angle),
            y = 0.059 * tail + hand.y * u,
            z = f.oz + r * cos(angle)
          const w = 0.116 * coil * (0.26 + sin(PI * u))
          air.point(
            i,
            u,
            x,
            y,
            z,
            w * 0.42 * sin(angle),
            w,
            -w * 0.39 * cos(angle),
            coil * s(0, 0.27, u),
            j + 0.12,
          )
          const k = 3020 + i * 4 + j * 541
          const fleck = coil * (0.23 + 0.77 * sin(PI * u)) * (0.41 + 0.59 * cos(t * 9 + i) ** 4)
          spark(
            x + 0.13 * (noise[k] - 0.5),
            y + 0.24 * (noise[k + 1] - 0.5),
            z + 0.12 * (noise[k + 2] - 0.5),
            0.016 + 0.047 * noise[k + 3],
            2,
            0,
            fleck,
            angle,
          )
        }
      if (lift > 0)
        for (let i = 0; i <= N; i++) {
          const u = i / N,
            a = theta + u * (1.2 + 4.33 * lift)
          const r = reach + u * (1.11 + 1.33 * u)
          const w = (0.13 + 0.49 * u) * lift
          air.point(
            i,
            u,
            f.ox + r * sin(a),
            hand.y + u * (2 + 5.37 * lift),
            f.oz + r * cos(a),
            w * sin(a),
            w * u,
            w * cos(a),
            lift * (1 - s(0.36, 1, u)),
            j + 0.39,
          )
        }
      spark(f.ox + hand.x, hand.y, f.oz + hand.z, 0.21 + 0.19 * lift, 2, 0, coil * 0.28 + lift * 0.45)
      spark(f.ox + hand.x, hand.y, f.oz + hand.z, 0.53, 1, 0.08, 0.58 * lift, t)
    }
  }

  function wisps(f, t, turn, dx, dz, grow, scale, life, burst) {
    const count = pipe.touch ? 8 : 14
    for (let j = 0; j < count; j++) {
      const k = 80 * j,
        low = j % 4 === 0
      const age = (noise[k] + turn * (0.32 + noise[k + 1] * 0.13)) % 1
      const power = life * s(0, 0.19, age) * (1 - s(0.68, 1, age))
      const tilt = 0.24 + noise[k + 3] * 0.18
      for (let i = 0; i <= N; i++) {
        const u = i / N
        const h = low
          ? 0.009 + 0.123 * u * u + 0.026 * age
          : 0.02 + age * (1.02 - tilt) + tilt * (u - 0.29)
        const a =
          TAU * (noise[k + 4] + turn * (0.81 + noise[k + 5] * 0.24) + (0.38 + 0.33 * noise[k + 7]) * u)
        const r =
          scale *
          (1.84 +
            1.67 * h +
            3.45 * h ** 4 +
            0.31 * sin(a * 2 + 3 * t) +
            (low ? (1 - u) * 2.12 : noise[k + 9] * 0.93) +
            burst * (1.4 + 1.19 * u))
        const y = h * (1.8 + 8.67 * grow) + (0.06 + 0.39 * h) * sin(1.4 * a + u * 8) + 2.6 * burst
        const w = sin(PI * u) * (0.42 + noise[k + 11] * 0.53) * (low ? 0.63 : 1)
        const b = w * (0.24 + 0.51 * Math.abs(sin(a + t)))
        const alpha = power * (1 - s(0.82, 1.08, h)) * sin(PI * u) * (0.33 + 0.32 * noise[k + 2])
        air.point(
          i,
          u,
          f.ox + dx * h + r * sin(a),
          y,
          f.oz + dz * h + r * cos(a),
          b * sin(a),
          w,
          b * cos(a),
          alpha,
          j * 0.69,
        )
      }
    }
  }
  // Ice dust has angular momentum. Sample every trajectory at the instant
  // the wall breaks, then release along the tangent with gravity.
  function snow(f, t, turn, dx, dz, life, scale, budget) {
    const age = max(0, t - shatterAt)
    const n = Math.floor(590 * budget)
    for (let j = 0; j < n; j++) {
      const k = 1000 + j * 8
      const h = (noise[k] + (0.16 + 0.23 * noise[k + 1]) * turn) % 1
      const a = TAU * (noise[k + 2] + turn * (0.72 + 0.34 * noise[k + 3]) + 0.13 * h)
      const w = sin(PI * h) * life * (1 - s(0.47, 1.25 + noise[k + 2], age))
      const r = scale * (1.42 + 1.73 * h + 2.93 * h ** 4 + 0.22 * sin(2 * a) + noise[k + 4] * 1.26)
      const push = age * (2.33 + noise[k + 5] * 6.41),
        drift = age * (1.05 + 3.62 * noise[k + 3])
      const x = f.ox + dx * h + sin(a) * (r + push) + cos(a) * drift
      const z = f.oz + dz * h + cos(a) * (r + push) - sin(a) * drift
      const y = 0.083 + h * 10.4 + age * (2.38 + noise[k + 4] * 4.23 - 6.8 * age)
      if (y < 0 || w < 0.001) continue
      const size = (0.016 + 0.068 * noise[k + 6] ** 4) * sqrt(w)
      if (j % 3 === 0 || age > 0) {
        const length = size * (1.72 + noise[k + 7] * 2.43)
        gem(
          x,
          y,
          z,
          size,
          length,
          0.53 * size,
          a + age * 6,
          a,
          1.21 + noise[k + 5] + age * 8,
          j % 4 ? 0xa6edff : 0x407dca,
        )
      }
      if (j % 3 !== 0)
        spark(
          x,
          y,
          z,
          size * (j % 7 ? 2.3 : 5.1),
          j % 7 ? 2 : 1,
          0.04,
          w * (0.28 + 0.48 * sin(t * 9 + j) ** 4),
          a,
        )
    }
  }

  function tracks(a, t) {
    // The wake stays on the lake, even if she has already turned back.
    for (let j = 0; j < a.spots.length; j++) {
      const m = a.spots[j]
      if (m.launch === undefined || t < m.launch || t > m.time + 1.28) continue
      const l = travel(m, t)
      const n = pipe.touch ? 11 : 19
      for (let i = 0; i < n; i++) {
        const u = i / n
        const d = travel(m, m.launch + u * (m.time - m.launch))
        if (d >= l) break
        const age = t - m.launch - u * (m.time - m.launch)
        const life = gate(age, 0, 0.14, 0.27, 0.96)
        const k = 200 + j * 91 + 4 * i
        const side = (i % 2 ? 1 : -1) * (m.w - 0.53 + 0.65 * noise[k])
        const x = m.fromX + m.s * d + side * m.c,
          z = m.fromZ + m.c * d - side * m.s
        if (hypot(x, z) > 13.5) continue
        spark(x, 0.21, z, 1.52, 0, 0, 0.41 * life, m.yaw + i)
        if (life > 0 && i % 3 !== 0)
          kit.rime(
            x,
            z,
            (0.31 + 1.14 * noise[k + 2]) * min(1, m.h * 0.5),
            m.yaw + side,
            noise[k + 1],
            life,
            0.31,
            6,
          )
      }
      const stop = t - m.time
      if (stop >= 0 && m.i >= (a.clearedBeats || 0))
        ctx.shatter(m.x + m.h * m.s, 0.17, m.z + m.h * m.c, stop, 1.48, 0, 760 + j * 350, true)
    }
  }

  function armour(a, f, t, turn, budget) {
    ice.visible = t > 10.09 && t < 11.81
    if (ice.visible) {
      ice.position.set(f.ox, 0, f.oz)
      ice.rotation.y = TAU * turn
    }
    if (t < 10.13 || t > shatterAt + a.finalHold + 0.58) return
    const age = max(0, t - shatterAt)
    const start = (a.run?.yaw ?? f.yaw) + PI / 6
    const spin = 4.7 * (1 - s(10.13, 11.42, t))
    // Six pairs turn out of the wall, aligning with the actual red axes.
    for (let i = 0; i < 12; i++) {
      const high = i >= 6,
        theta = start + (i * PI) / 3 - spin * (high ? 0.83 : 1)
      const u = s(10.18 + (i % 3) * 0.07, 10.91 + (high ? 0.12 : 0), t)
      const life = u * (1 - s(0.28, 0.91, age))
      const radius = (high ? 5.53 : 4.06) * u + age * (high ? 11.1 : 8.46)
      const y =
        (high ? 7.72 : 5.01) + 0.66 * cos(theta * 2 + turn) - age * (high ? 1 : 6.62) - 8 * age ** 2
      const pitch = (high ? 0.47 : 0.17) - age * 1.64
      if (life > 0 && y > 0)
        kit.blade(
          f.ox + sin(theta) * radius,
          y,
          f.oz + cos(theta) * radius,
          sin(theta),
          pitch,
          cos(theta),
          u * (high ? 3.61 : 2.83),
          1.19,
          theta + t,
          life,
          0.64,
          noise[i + 373],
        )
    }
    const line = a.spots[passes]
    if (line) kit.burst(a, line, t - shatterAt, budget)
  }

  function update(a, f, budget, reduced) {
    air.reset()
    ice.visible = false
    if (a?.id !== 'palace') return
    const t = a.t,
      run = a.run
    const age = t - shatterAt
    const grow = s(1.91, 3.16, t)
    const life = gate(t, 2.04, 3.07, 11.53, 11.94)
    const turn = (reduced ? 0.39 : 0.68) * (min(t, shatterAt) - 0.67 * s(10.09, 11.53, t))
    const lag = run ? max(-4.9, travel(run, t - 0.14) - travel(run, t)) : 0
    const dx = run ? lag * run.s : 0,
      dz = run ? lag * run.c : 0
    const burst = s(-0.04, 0.42, age)
    const coil = gate(t, 11.09, 11.43, 11.5, 11.65)
    const scale = (0.47 + 0.53 * grow) * (1 - 0.17 * coil + 0.06 * sin(t * 3.4) * (1 - s(10, 10.8, t)))
    const freeze = s(10.18, 10.96, t)
    air.draw(f.ox, f.oz, turn, dx, dz, grow, scale, life * (0.98 - 0.59 * freeze), burst)
    cast(f, t)
    if (life > 0) {
      wisps(f, t, turn, dx, dz, grow, scale, life, burst)
      ctx.breath(f.ox, f.oz, 2.42, t, 0.85 * life)
      ctx.wake(f.ox, 0.68, f.oz, life * (0.33 + max(0, -lag) * 0.09))
    }
    // Low dust rolls up off the ice. Larger faceted flakes turn through
    // the air at a slower speed than the driving sheets of powder.
    if (t > 2.18 && t < 13.2) {
      for (let i = 0; i < 4; i++) {
        const k = 300 + i * 48
        const u = (noise[k] + 0.25 * turn) % 1
        const h = 0.17 + 0.61 * u
        const phase = TAU * (noise[k + 2] + turn * 0.57)
        const fade = gate(t, 2.48, 3.41, 10.18, 10.46) + gate(t, 11.58, 11.93, 12.63, 13.18)
        const dt = max(0, age)
        const r = 2.36 + 3.04 * h * h + 4.36 * dt
        const x = f.ox + dx * h + r * sin(phase),
          z = f.oz + dz * h + r * cos(phase)
        const y = h * 10.81 + dt * (1.23 - 3.79 * dt)
        const w = fade * s(0, 0.12, u) * (1 - s(0.84, 1, u))
        if (w > 0.001 && y > 0)
          kit.flake(
            x,
            y,
            z,
            phase,
            1.3 * t + i,
            0.32 * sin(t + i),
            (0.45 + 0.35 * noise[k + 7]) * w,
            1,
            0.88,
          )
      }
      for (let i = 0; i < 95 * budget; i++) {
        const k = 5948 + i * 5
        const u = (noise[k] + turn * 0.87) % 1
        const angle = i * 2.4 + 3.18 * turn
        const r = 1.77 + (1 - u) * (1.76 + noise[k + 1])
        const w = life * sin(PI * u)
        spark(
          f.ox + r * sin(angle),
          0.11 + u * u * 0.38,
          f.oz + r * cos(angle),
          0.35 + 0.91 * noise[k + 3],
          0,
          0,
          0.112 * w,
          angle,
        )
      }
    }
    if (t > 2.05 && t < 13.88) snow(f, t, turn, dx, dz, s(2.05, 3.02, t), scale, budget)
    if (t > 2.27 && t < 4.99) {
      for (let i = 0; i < 12; i++) {
        const r = 2.23 + 1.48 * noise[i + 34],
          ang = a.yaw + (TAU * (i + 0.43)) / 12
        const power = gate(t, 2.28 + noise[81 + i] * 0.59, 3.33, 4.13, 4.93)
        const height = (1.72 + 2.83 * noise[i + 53]) * (1 - 0.83 * s(0.4, 0.94, cos(ang - a.yaw)))
        kit.rime(a.x + r * sin(ang), a.z + r * cos(ang), height, ang + 0.42, noise[i], power, 0.45)
      }
    }
    tracks(a, t)
    armour(a, f, t, turn, budget)
    if (age >= 0 && age < 1.31) {
      const strength = (reduced ? 0.38 : 1) * exp(-6.5 * age)
      spark(f.ox, 5.92, f.oz, 6.1, 2, 0, 1.27 * strength)
      spark(f.ox, 5.92, f.oz, 9.1, 3, 0, 0.91 * strength, 0.05)
      ctx.shatter(f.ox, 5.36, f.oz, age, 3.36, 0, 2866)
    }
    const land = t - touchdown
    if (land >= 0) ctx.shatter(f.ox, 0.04, f.oz, land, 1.21, 0, 1091, true)
    const seal = gate(t, 13.51, 13.99, 14.62, 14.98)
    if (seal > 0) {
      const x = f.ox - sin(f.yaw) * 1.41,
        z = f.oz - cos(f.yaw) * 1.41
      kit.flake(x, 1.91, z, f.yaw, 0.04 * sin(3 * t), 0, 2.22, seal, 1.08)
      spark(x, 1.91, z, 3.41, 2, 0, 0.17 * seal)
    }
    air.flush()
  }
  update.dispose = air.dispose
  return update
}
