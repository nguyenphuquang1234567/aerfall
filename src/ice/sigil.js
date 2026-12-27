import * as T from 'three'
import { TAU } from '../mesh'
import { atelier, enamel, exhibit } from './enamel'
import { gate } from './actor'
import { smooth as s } from '../combat'
const { sin, cos, PI } = Math
// A cut six-armed crystal grown at the outstretched palm. The ribs lead
// the lateral branches. The broken tips get drawn into the flight path.
export function crystalShape(small) {
  const { plume, finish } = atelier(small)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    const arm = (x, y, X, Y, w) => {
      const points = [
        [x, y, 0.001],
        [(3 * x + X) * 0.25, (3 * y + Y) * 0.25, w],
        [(x + X * 3) * 0.25, (y + Y * 3) * 0.25, w * 0.72],
        [X, Y, 0.0001],
      ]
      plume(
        points.map(([u, v, k]) => [
          u * cos(a) + v * sin(a),
          v * cos(a) - u * sin(a),
          0.016 * sin(v * 7),
          k,
          0.9 * k,
        ]),
        0xccefff,
        5,
        7,
        5,
        0,
        [0, 0, 1],
      )
    }
    arm(0, 0, 0, 1, 0.035)
    for (const side of [-1, 1]) {
      arm(0, 0.08, 0.17 * side, 0.27, 0.021)
      arm(0.17 * side, 0.27, 0.0, 0.382, 0.02)
      arm(0, 0.31, 0.239 * side, 0.49, 0.032)
      arm(0.133 * side, 0.416, 0.119 * side, 0.539, 0.02)
      arm(0.128 * side, 0.408, 0.243 * side, 0.394, 0.021)
      arm(0, 0.53, 0.18 * side, 0.694, 0.031)
      arm(0, 0.71, 0.11 * side, 0.798, 0.023)
      arm(0, 0.772, 0.057 * side, 0.865, 0.019)
      arm(0.057 * side, 0.865, 0, 1, 0.014)
    }
  }
  return finish()
}
export function snowCrystal(ctx) {
  const mat = enamel(
    ctx,
    {},
    'uniform float play;',
    `
   float birth=smoothstep(.96,2.08,play);
   float r=length(p.xy);
   float u=smoothstep(2.35,3.24,play+.17*r);
   float a=2.37*u*r;
   p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
   p.z-=u*r;
   band.y=birth*1.37-r;
   band.z=u;
  `,
    `
   if(band.y<.0)discard;
   c=vec3(.157,1.12,1.61)+vec3(.31,.63,.86)*(.42+.45*strand+.55*spec);
   c+=vec3(.63,.64,.71)*exp(-band.y*19.);
   coverage=(1.-band.z)*smoothstep(.0,.079,gap);
  `,
  )
  mat.transparent = true
  mat.depthWrite = false
  mat.forceSinglePass = true
  const shape = exhibit(ctx, 'Ice dragon · hoarfrost crystal', crystalShape(ctx.pipe.touch), mat)
  const { boss, spark, gem, noise } = ctx
  const anchor = new T.Vector3()
  return (a, t, budget) => {
    shape.visible = false
    if (a?.id !== 'wyrm' || t > 4.02) return
    const hand = boss.left,
      light = gate(t, 0.22, 1.31, 2.64, 3.54)
    const start = s(0.72, 1.89, t),
      release = s(2.37, 3.13, t)
    anchor.set(
      a.x + hand.x + a.c * (0.15 + 0.53 * start) - a.s * (0.17 + 0.43 * start),
      hand.y - 0.083,
      a.z + hand.z - a.s * (0.15 + 0.53 * start) - a.c * (0.17 + 0.43 * start),
    )
    shape.position.copy(anchor)
    shape.rotation.set(0.08 * sin(t * 2), a.yaw - 0.08, 0.09 * sin(t * 3), 'YXZ')
    shape.scale.setScalar(0.786 + 0.061 * start + 0.38 * release)
    shape.visible = t > 0.96 && t < 3.24
    spark(anchor.x, anchor.y, anchor.z, 1.2, 2, 0.045, 0.36 * light)
    for (let side = 0; side < 2; side++) {
      const h = side ? hand : boss.right
      spark(a.x + h.x, h.y, a.z + h.z, 0.28, 1, 0.09, 0.82 * light, 0.14 + t * 0.25)
      for (let j = 0; j < 86 * budget; j++) {
        const r = noise[j + side * 198],
          y = (r + 0.72 * t) % 1
        const phi = j * 2.393 + t * 3
        const k = 0.38 * (1 - y) + 0.096
        const q = side ? start * y : 0
        const x = (a.x + h.x) * (1 - q) + anchor.x * q + k * cos(phi)
        const z = (a.z + h.z) * (1 - q) + anchor.z * q + k * sin(phi)
        const ht = h.y * (1 - q) + anchor.y * q + k * sin(j * 0.78 + t * 2)
        spark(x, ht, z, 0.023 + 0.052 * r, j % 4 ? 2 : 1, 0, light * sin(PI * y) * 0.72, phi)
      }
    }
    if (t > 2.48)
      for (let j = 0; j < 81 * budget; j++) {
        const w = noise[j],
          v = s(2.51 + w * 0.37, 3.62 + w * 0.36, t)
        const a0 = j * 2.4 + v * 2.44
        const r = 0.34 + 0.59 * noise[142 + j] + 1.42 * v
        const x = anchor.x + r * sin(a0) * a.c - v * a.s * 2.1,
          z = anchor.z - r * sin(a0) * a.s - v * a.c * 2.1
        const y = anchor.y + cos(a0) * r + v
        const width = 0.026 * sin(PI * v)
        gem(x, y, z, width, width * 3.4, width * 0.74, v * 5, j, a0, 0xa4e1ff)
        spark(x, y, z, width * 5, 1, 0, 0.69 * sin(PI * v), a0)
      }
  }
}
