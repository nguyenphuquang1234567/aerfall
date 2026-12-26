import * as T from 'three'
import { TAU, rng } from '../mesh'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { atelier, enamel, exhibit } from './enamel'
import { wintersThorn } from './regalia'
import { rim } from '../rift/duel'
const { sin, cos, PI, max, min, abs, exp } = Math

// The tree is a single indexed sculpture. Long drooping sprays are attached
// at the tips of shorter spurs on the primary limbs, like a weeping cherry.
function weepingCherry(small) {
  const { grid: G, plume: P, oval: O, finish } = atelier(small)
  const random = rng(4158),
    range = (w) => (random() - 0.5) * w
  const bark = 0x352159,
    silver = 0xb596e4,
    fire = 0xfbb9a4
  const colors = [0x716ccd, 0x9e93f2, 0xd792dc, 0xfdb9d9, 0xf3edff, 0xa8dfff]
  const spine = [
    [-0.34, -1, 0, 1.33],
    [0.21, 0.83, 0.11, 1.04],
    [0.78, 2.21, 0, 0.91],
    [0.59, 3.42, -0.34, 0.76],
    [-0.72, 5.27, 0.07, 0.54],
    [-0.79, 6.97, 0.52, 0.37],
    [0.91, 8.63, 0.29, 0.24],
    [1.22, 10.14, -0.36, 0.045],
  ]
  P(spine, bark, 0, 52, 24)
  for (let i = 0; i < 15; i++) {
    const a = (i * TAU) / 15
    const root = [
      [sin(a) * (0.5 + random() * 5), -0.36, cos(a) * (1.4 + random() * 2.5), 0.082],
      [sin(a) * 2.15, 0.34, cos(a) * 1.77, 0.29],
    ]
    for (let j = 1; j < spine.length; j++) {
      const [x, y, z, r] = spine[j],
        t = a + 0.74 * j + 0.23 * sin(4 * j + i)
      root.push([x + r * 0.97 * sin(t), y, z + r * 0.97 * cos(t), r * (0.04 + 0.17 * random())])
    }
    P(root, i % 5 ? (i % 2 ? bark : silver) : fire, i % 5 ? 0 : 2, 36, 7)
  }
  function bloom(x, y, z, hue, size) {
    const theta = TAU * random()
    for (let j = 0; j < 5; j++) {
      const a = theta + (TAU * j) / 5,
        phi = range(2),
        w = size * (0.8 + random() * 0.7)
      G(
        3,
        4,
        colors[(hue + (j % 2)) % 6],
        5,
        (u, _, c, b, v) => {
          const l = u * w,
            width = (v - 0.5) * sin(PI * u * 0.9) * w * 1.22
          const h = l * (0.22 + phi * 0.91) + (width * width) / w + 0.37 * w * u * u
          return [x + l * cos(a) - width * sin(a), y + h, z + l * sin(a) + width * cos(a)]
        },
        y,
        false,
      )
    }
  }
  // Low overhanging boughs give way to a higher, shorter crown.
  for (let i = 0; i < 19; i++) {
    const side = i % 2 ? -1 : 1,
      u = i / 19
    const [x, y, z, r] = spine[2 + Math.floor(u * 5)]
    const width = (10.21 - 5.63 * u * u + range(2)) * side
    const Y = 5.65 + 4.95 * u + range(1.31),
      Z = (i % 4 < 2 ? 1 : -1) * (1.64 + 2.86 * random())
    const branch = [
      [x, y, z, r * 0.65],
      [x + width * 0.21, y + 1.44 + range(1.74), z + 0.26 * Z, r * 0.44],
      [width * 0.52, Y - 0.8 + range(1.46), Z * 0.72, 0.18],
      [width * 0.76, Y - 0.47 + range(0.93), Z * 0.94, 0.108],
      [width, Y, Z, 0.021],
    ]
    P(branch, bark, 0, 26, 10)
    P(
      branch.map(([x, y, z, r]) => [x, y + r * 0.85, z + 0.42 * r, r * 0.23]),
      i % 3 ? silver : fire,
      i % 3 ? 0 : 1,
      19,
      6,
    )
    const bough = new T.CatmullRomCurve3(
      branch.map(([x, y, z]) => new T.Vector3(x, y, z)),
      false,
      'catmullrom',
      0.47,
    )
    const count = small ? 6 : 11
    for (let j = 0; j < count; j++) {
      const k = 0.36 + (0.64 * j) / (count - 1)
      const base = bough.getPoint(k),
        dx = side * (0.42 + random() * 1.71),
        dz = range(3.7)
      const t = base.y + 0.51 + random() * 1.13
      const X = base.x + dx,
        D = base.z + dz
      const length = 0.54 + random() ** 2 * (u < 0.25 ? 3.7 : 2.15)
      const hue = Math.floor(random() * 5)
      P(
        [
          [base.x, base.y, base.z, 0.09],
          [X - 0.51 * dx, t - 0.32, D - 0.2 * dz, 0.064],
          [X, t, D, 0.033],
          [X + 0.15 * side, t - length * 0.5, D - 0.08, 0.017],
          [X, t - length, D, 0.001],
        ],
        silver,
        0,
        13,
        5,
      )
      for (let l = 0; l < 6; l++) {
        const v = l / 5,
          d = 0.41 + 0.23 * random()
        bloom(
          X + range(1.22) - dx * (1 - v) * 0.6,
          t + range(0.85) - 0.13 * (1 - v),
          D + range(1.09),
          hue,
          d,
        )
      }
      for (let l = 0; l < length * 3.4; l++) {
        const v = l / (length * 3.4)
        bloom(
          X + side * 0.15 * sin(v * PI) + range(0.15),
          t - v * length,
          D + range(0.25),
          hue,
          0.25 * (1.26 - 0.84 * v),
        )
      }
      if (j % 3 === 0) {
        P(
          [
            [X, t - length + 0.13, D, 0.024],
            [X, t - length - 0.5, D, 0.009],
          ],
          fire,
          1,
          4,
          4,
        )
        O(X, t - length - 0.52, D, 0.052, 0.141, 0.052, 0xffc8a6, 2, 5)
      }
    }
  }
  return finish()
}
// An openwork ice flower erupting outwards around the sword on contact.
// Each lobe has a curled margin, a ridge and a recessed midrib. The tips
// fork as the flower freezes. Vertical recoil comes after the radial spread.
function calyx(small) {
  const { grid, finish } = atelier(small)
  for (let j = 0; j < 17; j++) {
    const a = j * 2.4,
      r = 0.91 + 0.17 * cos(j * 3.71),
      h = j < 9 ? 0.61 : 1.45
    grid(
      13,
      8,
      0x9aebff,
      4,
      (u, _, c, b, v) => {
        const lateral = v * 2 - 1,
          q = u * PI
        const d = r * (0.055 + u ** 1.42) * (j < 9 ? 1 : 0.71)
        const f = a + u * 0.28
        const width = sin(q * 0.97) * lateral * (j < 9 ? 0.38 : 0.29) * r
        const lip = 0.32 * lateral * lateral + 0.079 * cos(9 * lateral)
        const y = (0.23 * sin(q) + u * h + sin(q) * lip) * r
        return [d * sin(f) + width * cos(f), y - 0.055, d * cos(f) - width * sin(f)]
      },
      j,
      false,
    )
  }
  return finish()
}
function petalMesh(small) {
  const { grid, finish } = atelier(small)
  grid(
    6,
    5,
    0xffaccf,
    5,
    (u, a, c, b, v) => {
      const x = sin(PI * u * 0.96) * (v - 0.5)
      return [x, (u - 0.5) * 1.53, 0.43 * x * x + 0.47 * u * u, u > 0.7 ? 0xffedf3 : 0xfb84c2]
    },
    0,
    false,
  )
  return finish()
}
export function orchard(ctx) {
  const { boss, pipe, noise, spark } = ctx
  const release = { value: 0 }
  const bark = enamel(
    ctx,
    { release },
    'uniform float play, release;',
    `
   float reach=length(p.xz)*.51+p.y;
   float sprout=smoothstep(.32,.48+max(.01,reach)*.079,play);
   float fall=smoothstep(10.88,11.93,play);
   p.xz*=.29+.71*sprout;
   p.y=p.y*sprout-(1.-sprout)*2.;
   float gust=sin(p.y*.89+p.x*.67+play*2.)+.7*sin(p.z*1.82+play*2.31);
   if(band.x>4.5){
     float flower=smoothstep(.72+reach*.045,1.08+reach*.055,play);
     p.y-=(1.-flower)*1.1;
     p.x+=gust*.13+release*.32;
     p.y+=gust*.09+release*.46;
     p.x+=fall*(2.+1.4*gust); p.y-=fall*6.7;
     band.y=flower;
   }else{
     p.y-=fall*1.83;
     p.x+=gust*.013;
   }
   p.x+=.027*p.y*sin(play*1.4+p.z*.2);
 `,
    `
   float fall=smoothstep(10.95,11.92,play);
   float reach=length(model.xz)*.51+model.y;
   if(fall>0.&&fall>.39+.41*flake.g+.18*flake.b-.016*model.y)discard;
   if(band.x>4.5){
     if(band.y<.18+flake.b*.73 || fall>.44+flake.g*.47)discard;
     float dl=.35+.42*smoothstep(4.,12.,model.y)+.27*flake.b;
     c=albedo*(dl+.2*key)+vec3(.28,.095,.23)*fres+vec3(.27,.12,.21)*sheen;
     c*=.51+.55*band.z;
     c+=vec3(.41,.19,.29)*pow(max(.00001,sin(2.3*play+.93*model.x-1.27*model.y)),7.);
     c+=vec3(.38,.41,.81)*flare;
   }else{
     float vein=pow(max(.00001,1.-flake.r),6.);
     c=c*.68+vec3(.18,.071,.19)*vein+vec3(.18,.04,.18)*fres;
     c+=vec3(.83,.29,.33)*exp(-.45*abs(reach-play*8.+5.));
   }
 `,
  )
  const tree = exhibit(ctx, 'Rime · weeping cherry', weepingCherry(pipe.touch), bark)
  const flowers = exhibit(
    ctx,
    'Rime · hoarfrost flowers',
    calyx(pipe.touch),
    enamel(
      ctx,
      {},
      '',
      '',
      `
   if(length(wp.xz+offset)>13.5)discard;
   float u=band.z,vv=abs(band.w-.5)*2.;
   float rib=pow(max(.0001,1.-vv),7.);
   vec3 silver=vec3(.48,.69,.86);
   vec3 heart=vec3(.204,.047,.321);
   c=c*.19+mix(heart,vec3(.037,.284,.75),u)*(.39+.67*key);
   c+=silver*(.36*fres+.24*sheen+.49*spec+.62*pow(max(.0001,vv),6.)+.36*rib+.33*smoothstep(.6,.94,u));
   c+=vec3(.84,.27,.36)*pow(max(.001,1.-u),4.)*(.76+flare);
 `,
    ),
    10,
  )
  const steel = enamel(
    ctx,
    { release },
    'uniform float play,release;',
    `
   float shiver=release*release;
   p.x+=.043*shiver*sin(p.y*3.+play*31.);
 `,
    `
   float glint=pow(max(.0001,.5+.5*cos(2.7*model.y-1.41*model.x+play*12.)),12.);
   float incision=smoothstep(.62,.87,abs(sin(6.4*model.y-36.*abs(model.x))));
   if (band.x>3.5)c*=vec3(.93,.78,.96)*(.51+.34*incision);
   c+=vec3(.51,.38,.26)*(glint+.9*flare);
   if(band.x>1.5&&band.x<2.5)c+=vec3(.74,.04,.16)*glint;
 `,
  )
  const swords = exhibit(ctx, 'Rime · winter thorns', wintersThorn(pipe.touch), steel, 32)
  const petals = exhibit(
    ctx,
    'Rime · lost blossoms',
    petalMesh(pipe.touch),
    enamel(ctx),
    pipe.touch ? 270 : 780,
  )
  const obj = new T.Object3D()
  function place(o, x, y, z, w, h, rx, ry, rz) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, w)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    obj.updateMatrix()
    o.setMatrixAt(o.count++, obj.matrix)
  }
  return (a, t, f, budget) => {
    flowers.count = swords.count = petals.count = 0
    flowers.visible = tree.visible = swords.visible = petals.visible = false
    if (a?.id !== 'midnight') return
    const wind = gate(t, 0.57, 2, 11.29, 11.98)
    tree.position.set(a.x - 6.83 * a.s + 1.51 * a.c, 0, a.z - 6.83 * a.c - 1.51 * a.s)
    tree.rotation.y = a.yaw
    tree.visible = t > 0.32 && t < 11.93
    release.value = 0
    const germ = gate(t, 0.04, 0.43, 0.71, 1.49)
    if (germ > 0) {
      const r = 0.104 * germ,
        hand = boss.left,
        lift = s(0.65, 1.43, t)
      place(
        swords,
        hand.x + f.ox + a.s * 0.15,
        hand.y + 0.103 + lift * 4.61,
        hand.z + f.oz + a.c * 0.15,
        r,
        r,
        0.08,
        a.yaw - 1.25 + t * 1.42,
        -0.33 + lift * 0.56,
      )
    }
    for (const m of a.spots) {
      const d = t - m.time
      if (d > 0.94 || m.i < a.clearedBeats) continue
      const smash = gate(d, -0.14, 0.04, 0.104, 0.71)
      release.value = max(smash, release.value)
      const last = m.i === 5,
        heavy = m.count < 4,
        force = last ? 1.37 : heavy ? 1.53 : 1
      const count = m.count
      for (let j = 0; j < count; j++) {
        const radius = m.radius
        const theta = m.yaw + (j * TAU) / count + m.twist * radius
        const x = m.x + radius * sin(theta),
          z = m.z + radius * cos(theta)
        if (x * x + z * z > rim * rim) continue
        const blossom = s(m.start + 0.061 * (j % 3), m.start + 0.69, t)
        const arc = 1 - blossom
        const land = s(-0.259, 0.028, d)
        const rise = s(-0.68, -0.29, d)
        const sink = s(0.17, 0.92, d)
        const w = blossom * force * (1 - sink)
        const along = 0.81 * (1 - rise) + 0.19 * (1 - land)
        const X = x + arc * (tree.position.x - x + sin(j * 4.1) * 9)
        const Z = z + arc * (tree.position.z - z + cos(j * 4.1) * 3)
        const y =
          (1 - land) * (2.08 + 0.79 * rise + 0.21 * sin(t * 6 + j * 5) + 3.81 * arc) -
          land * (0.59 + 2.37 * sink)
        const tilt = heavy
          ? (0.77 * along + 0.38 * (1 - land)) * (m.twist < 0 ? -1 : 1)
          : 0.16 * along * (j % 2 ? 1 : -1)
        const unfold = s(-0.045, 0.23, d)
        const spread = force * min(1.72, radius * m.half * 0.88) * unfold * (1 - s(0.45, 0.8, d))
        if (spread > 0.002) {
          const height = spread * (0.22 + 0.75 * s(-0.03, 0.16, d)) * (1 - 0.87 * s(0.28, 0.69, d))
          place(flowers, x, 0, z, spread, height, 0, theta + unfold * 0.18, 0)
        }
        if (w > 0.001) {
          place(
            swords,
            X,
            y,
            Z,
            w,
            heavy ? w * 0.88 : w,
            heavy ? -0.47 * along : -0.19 * along,
            theta + 0.31 * along + arc * 2,
            tilt,
          )
          spark(X, y + 0.06, Z, 0.36 * w, 1, 0.99, 0.87, theta + rise * 0.47)
          spark(X, y + 4.11 * w, Z, 0.62 * w, 2, 0.81, 0.39 * blossom)
        }
        const flare = gate(d, -0.53, 0.03, 0.11, 0.8)
        spark(x, 0.21, z, 1.18 * force, 0, 0.73, 0.16 * flare, theta)
        if (d < -0.042 || d > 0.84) continue
        for (let k = 0; k < 50 * budget; k++) {
          const i = k * 4 + j * 258 + 190,
            phase = noise[i] * TAU
          const q = max(0, d - 0.093 * noise[i + 1]),
            r = (0.28 + q * 4.6) * noise[i + 2]
          const height = 0.16 + max(0, q * (4.6 + noise[i + 3] * 13) - 19 * q * q)
          const X = x + r * sin(phase),
            Z = z + r * cos(phase)
          spark(X, height, Z, 0.08 + 0.28 * noise[i + 1], 1, 0.75, flare * 0.48, theta + phase)
          if (k % 3 === 0) spark(X, height, Z, 0.69 + noise[i + 2] * 0.53, 0, 0.69, 0.078 * flare, phase)
        }
        if (d > 0) {
          spark(x, 0.34, z, 1.73 * force, 1, 0.81, 1.07 * exp(-10 * d), -0.41)
          if (!j) ctx.wake(x, 0.61, z, force * 2.46 * exp(-6 * d), 1)
        }
      }
    }
    const fall = s(10.87, 11.96, t)
    const count = Math.floor(776 * budget)
    for (let i = 0; i < min(count, petals.instanceMatrix.count); i++) {
      const k = i * 6,
        r = noise[k],
        phase = t * (0.125 + 0.176 * noise[k + 1]) + noise[k + 2]
      const v = phase % 1,
        theta = noise[k + 3] * TAU
      const x = (r - 0.5) * 23 + sin(theta + v * 8) * 1.58 + 1.21 * release.value + fall * 3
      const z = noise[k + 4] * 14 - 8 + 3 * v
      const y = 0.06 + 11.25 * (1 - v) + release.value * noise[k + 1] * 1.18
      const w = (0.041 + 0.134 * noise[k + 5]) * wind * sin(v * PI) ** 0.4
      const X = a.x + x * a.c + z * a.s,
        Z = a.z + z * a.c - x * a.s
      if (w > 0.002) place(petals, X, y, Z, w, w, v * 8 + theta, v * 14, theta + t * 0.66)
      if (i % 9 === 0) spark(X, y, Z, w * 2.6, 1, 0.81, wind * 0.51, theta)
    }
    for (const o of [petals, swords, flowers]) {
      o.visible = o.count > 0
      if (o.visible) o.instanceMatrix.needsUpdate = true
    }
  }
}
