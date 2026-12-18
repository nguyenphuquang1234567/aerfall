import { bloodline } from './bloodline'
import { apparition } from './sister'
import * as T from 'three'
import { mesh, surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier, porcelain } from './porcelain'
const { sin, cos, PI, abs, pow } = Math
const gold = 0xeab25e,
  ink = 0x170f21,
  velvet = 0x650d26,
  blood = 0xc01638,
  ivory = 0xfffaf0
function group(parent) {
  const g = new T.Group()
  parent.add(g)
  return g
}
// Closed eyelids are inset along the convex cheek, including the taper at the temples.
function angelMask() {
  const b = atelier(),
    skin = ivory
  b.shape(
    surface(42, 64, (u, v) => {
      const t = PI * u,
        a = TAU * v,
        x = sin(t) * cos(a),
        y = cos(t),
        z = sin(t) * sin(a)
      const bridge = 0.112 * Math.exp(-x * x * 92 - (y + 0.21) ** 2 * 22) * Math.max(0, z)
      return [x * (0.77 + 0.24 * Math.min(0, y)), y, z * 0.72 + bridge]
    }),
    skin,
  )
  const face = (x, y) =>
    0.72 * Math.sqrt(Math.max(0.01, 1 - y * y - (x / (0.77 + 0.24 * Math.min(y, 0))) ** 2))
  for (const s of [-1, 1]) {
    for (const brow of [false, true]) {
      const path = Array.from({ length: 10 }, (_, i) => {
        const u = i / 9,
          x = 0.123 + 0.432 * u,
          y = brow ? 0.126 + 0.06 * sin(u * PI) - 0.052 * u : -0.097 - 0.072 * sin(u * PI) + 0.054 * u
        return [x * s, y, face(x, y) + 0.015]
      })
      b.stem(path, brow ? 0.017 : 0.029, brow ? 0x663b48 : ink, 0.35, 16)
    }
    for (let j = 0; j < 3; j++) {
      const x = 0.452 + j * 0.032,
        y = -0.107 + j * 0.014,
        z = face(x, y)
      b.stem(
        [
          [s * x, y, z],
          [s * (x + 0.045), y - 0.021, z - 0.026],
          [s * (x + 0.083), y - 0.01, z - 0.071],
        ],
        0.014,
        ink,
      )
    }
    b.stem(
      [
        [s * 0.63, -0.1, 0.14],
        [s * 0.79, -0.55, 0.09],
        [s * 0.71, -0.93, 0.24],
      ],
      0.028,
      gold,
    )
    b.gem(0.71 * s, -1, 0.24, 0.062, 0.164, blood)
  }
  b.stem(
    [
      [-0.147, -0.462, 0.612],
      [0, -0.487, 0.646],
      [0.15, -0.462, 0.612],
    ],
    0.015,
    0x88313e,
    0.3,
  )
  b.egg(0, 0.21, -0.285, 0.908, 1.044, 0.822, 0x98889a)
  for (let j = -10; j <= 10; j++) {
    const a = j * 0.226,
      s = sin(a),
      z = -cos(a),
      l = 1.91
    b.stem(
      [
        [0.31 * s, 1, 0.28 * z],
        [0.83 * s, 0.39, 0.813 * z],
        [0.95 * s, -0.67, 0.82 * z],
        [s * (1.18 + 0.1 * cos(j * 3)), -1.65, 0.9 * z],
        [1.46 * s + 0.17 * sin(j * 5), -l - 0.24 * cos(j), z - 0.22],
      ],
      0.197,
      0xb7aec2,
      0.035,
      16,
      9,
    )
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.197
    b.stem(
      [
        [0, 1.05, 0.09],
        [x * 0.83, 0.774, 0.496],
        [x, 0.51, 0.71 - x * x * 0.59],
        [x + 0.105 * cos(j), 0.224 + 0.14 * sin(j * 4), 0.784 - x * x * 0.57],
      ],
      0.159,
      0xcac1cc,
      0.01,
      15,
      9,
    )
  }
  for (let i = 0; i < 2; i++)
    b.stem(
      Array.from({ length: 81 }, (_, j) => {
        const a = (TAU * j) / 80
        return [0.9 * sin(a), 0.673 + (i ? 1 : -1) * 0.071 * cos(8 * a), 0.903 * cos(a)]
      }),
      0.035,
      gold,
      1,
      80,
    )
  for (let j = 0; j < 16; j++) {
    const a = (TAU * j) / 16,
      h = 0.39
    const at = (r, y, t = 0) => [r * sin(a + t), y, r * cos(a + t)]
    b.stem([at(0.896, 0.66), at(0.967, 0.67 + h * 0.51, 0.082), at(1.19, 0.67 + h, 0.23)], 0.081, gold)
  }
  b.gem(0, 0.57, 0.921, 0.089, 0.18, blood)
  return b.finish()
}
function wing() {
  const b = atelier()
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 12; i++) {
      const f = i / 11,
        l = (1 - 0.233 * k) * (3.55 - 1.39 * f),
        y = 0.59 - 1.4 * f
      b.shape(
        surface(21, 14, (u, v) => {
          const a = TAU * v,
            r = 0.266 * pow(sin(PI * u), 0.72)
          return [
            0.39 + l * u - r * sin(a) * y,
            0.106 + u * l * y + 0.56 * sin(PI * u) + r * sin(a),
            0.12 * k - f * 0.24 + 0.065 * cos(a) * sin(u * PI) - u * u * 0.32,
          ]
        }),
        [0x630921, 0x9f0c2e, 0xca263c][k],
      )
    }
  b.stem(
    [
      [0.24, 0, 0.26],
      [1.33, 0.94, 0.25],
      [2.1, 1.29, 0.02],
      [3.91, 2.22, -0.35],
    ],
    0.081,
    gold,
  )
  return b.finish()
}
function chapel() {
  const b = atelier()
  for (const s of [-1, 1]) {
    const x = s * 3.52
    b.post(x, 7, 0, 0.413, 16, ink, 0.7)
    for (let j = -1; j <= 1; j++) b.post(x + 0.24 * j, 6, 0.42, 0.079, 13, 0x9e6958)
    for (const y of [2, 2.27, 9.8, 10.25, 14.8]) b.post(x, y, 0, 0.571, 0.159, gold)
    b.gem(x, 15.3, 0, 0.431, 3.51, ink)
    for (let i = 0; i < 3; i++) {
      const w = 3.55 - i * 0.252
      b.stem(
        [
          [w * s, 0, 0.22],
          [w * s, 8, 0.22],
          [w * s * 0.84, 11, 0.22],
          [0, 14.79 - i * 0.48, 0.22],
        ],
        i === 1 ? 0.178 : 0.052,
        i === 1 ? ink : gold,
        1,
        32,
      )
    }
    b.stem(
      [
        [x, 10, 0],
        [x * 0.84, 15, 2],
        [x * 0.53, 20, 7],
        [0, 23, 17],
      ],
      0.174,
      0x563344,
      1,
      20,
    )
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.678,
      h = 13.94 - 0.89 * abs(x) - 0.193 * x * x
    b.bar(x, h * 0.5, -0.252, 0.661, h, 0.17, [0x431836, 0x801d39, 0x241738][abs(i) % 3])
    b.gem(x, 4.1, -0.094, 0.281, 3.9, i % 2 ? 0xc53848 : 0x85405b)
  }
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12
    b.shape(
      new T.TorusGeometry(0.68, 0.054, 6, 28).scale(0.63, 1.69, 1),
      gold,
      1.41 * sin(a),
      9.1 + 1.41 * cos(a),
      0.14,
      0,
      0,
      -a,
    )
    b.gem(2.26 * sin(a), 9.1 + 2.26 * cos(a), 0.17, 0.13, 0.23, ivory)
  }
  for (const r of [0.61, 2.7, 2.89]) b.shape(new T.TorusGeometry(r, 0.071, 6, 52), gold, 0, 9.1, 0.23)
  return b.finish()
}
// The embroidery is evaluated in stage coordinates, including after boss movement.
function carpet(root) {
  const U = {
    left: { value: new T.Vector2() },
    right: { value: new T.Vector2() },
    axis: { value: new T.Vector2() },
    radius: { value: 0 },
    mode: { value: 0 },
    progress: { value: 0 },
    alpha: { value: 0 },
  }
  const m = mesh(
    new T.PlaneGeometry(28.4, 28.4),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 q;void main(){q=(uv-.5)*vec2(28.4,-28.4);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q; uniform vec2 left,right,axis; uniform float radius,progress,alpha;uniform int mode;
 float seam(float d,float w){return 1.-smoothstep(w,w+max(.016,fwidth(d)),abs(d));}
 void main(){
 if(length(q)>14.1)discard;
 vec2 a=q-left,b=q-right;
 float da=length(a),db=length(b),d=min(da,db)-radius;
 vec2 n=da<db?a:b;
 float theta=atan(n.y,n.x+.00001);
 float petals=abs(cos(4.*theta));
 float lace=seam(length(n)/radius-.54-.28*petals,.008)+.5*seam(length(n)/radius-.29-.15*petals,.005);
 {d=abs(dot(a,axis))-radius;lace=seam(abs(d)-.29-.14*cos(5.*dot(a,vec2(-axis.y,axis.x))),.018);}
 if(mode==0)d=-d;
 float safe=1.-smoothstep(-.03,.03,d);
 float brocade=abs(sin(1.64*q.x)+cos(1.64*q.y));
 float trim=seam(d,.048)+.49*seam(abs(d)-.17,.013);

 vec3 c=mix(vec3(.38,.013,.034),vec3(.006,.165,.232),safe);
 float spoke=atan(q.y,q.x+.00001);
 float vault=abs(fract(spoke*2.54648)-.5);
 float arch=seam(length(q)-13.8+4.*pow(vault*2.,1.55),.021);
 c+=vec3(.32,.17,.09)*(arch+.46*seam(length(q)-13.51,.048));
 c*=.64+.34*progress+.105*seam(brocade,.046);
 c+=vec3(.65,.38,.19)*lace*(1.-smoothstep(.04,.28,d));
 c+=vec3(1.14,.91,.61)*trim;
 c+=mix(vec3(.62,.086,.03),vec3(.27,.74,.79),safe)*exp(-abs(d)*2.5)*progress;
 gl_FragColor=vec4(c,alpha*min(1.,.54+.16*safe+.42*trim+.17*lace));}`,
    }),
    root,
  )
  m.rotation.x = -PI / 2
  m.position.y = 0.057
  return (a, p) => {
    m.visible = !!p
    if (!p) return
    U.left.value.set(p.x, p.z)
    const q = p.nodes[1] || p
    U.right.value.set(q.x, q.z)
    U.axis.value.set(cos(p.yaw), -sin(p.yaw))
    U.radius.value = p.r
    U.mode.value = p.kind === 'edict' ? 0 : 1
    U.progress.value = smooth(p.start, p.time, a.t)
    U.alpha.value = 1 - smooth(p.time, p.time + 0.42, a.t)
  }
}
// The same hooked barbs form the descending quills and the sister's shackles.
function lancet() {
  const b = atelier()
  for (const s of [-1, 1]) {
    b.stem(
      [
        [0, 3, 0],
        [0.31 * s, 2, 0.08],
        [0.25 * s, 1, -0.03],
        [0, 0, 0],
      ],
      0.159,
      velvet,
      0.02,
      16,
    )
    b.stem(
      [
        [0, 2.9, 0.135],
        [0.27 * s, 2, 0.22],
        [0.12 * s, 1, 0.11],
        [0, 0, 0],
      ],
      0.038,
      gold,
    )
    b.stem(
      [
        [0, 2, 0],
        [s * 0.48, 2.49, 0],
        [s * 0.62, 3.21, 0],
      ],
      0.109,
      blood,
    )
  }
  b.gem(0, 1.85, 0, 0.129, 0.66, gold)
  return b.finish()
}
export function sacrament(root, boss, cord, model, pipe) {
  const stage = group(root),
    angel = group(stage),
    ritual = group(stage),
    sister = apparition(stage, model, boss, cord),
    story = bloodline(stage, ritual, pipe, boss),
    mat = porcelain(),
    inlay = carpet(stage)
  const mask = mesh(angelMask(), mat, angel)
  const collar = atelier()
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const h = 2.18 - 0.26 * i
      collar.stem(
        [
          [s * (0.49 + 0.16 * i), -0.61, -0.34],
          [s * (0.41 + 0.14 * i), -1.18, 0.17],
          [s * 0.08, -h, 0.3],
        ],
        0.164,
        i % 2 ? velvet : ink,
        0.06,
      )
      collar.stem(
        [
          [s * (0.52 + 0.16 * i), -0.61, -0.16],
          [s * (0.42 + 0.14 * i), -1.18, 0.34],
          [s * 0.08, -h, 0.32],
        ],
        0.021,
        gold,
      )
    }
  collar.gem(0, -1.33, 0.475, 0.143, 0.39, gold)
  collar.gem(0, -1.33, 0.534, 0.114, 0.31, blood)
  mesh(collar.finish(), mat, angel)
  const feathers = wing(),
    sides = [-1, 1],
    wings = sides.map(() => mesh(feathers, mat, angel))
  const aisle = new T.InstancedMesh(chapel(), mat, 16),
    teeth = new T.InstancedMesh(lancet(), mat, 40)
  aisle.frustumCulled = teeth.frustumCulled = false
  ritual.add(aisle)
  stage.add(teeth)
  // Keep the vault above the player as the nave closes.
  const archTint = new T.Color()
  const dummy = new T.Object3D()
  return (f, camera, active, reduced) => {
    stage.visible = active
    if (!active) return
    const a = f.cast,
      t = a.t,
      p = f.current,
      last = a.marks[a.fired - 1],
      long = a.id === 'sisters',
      yaw = long ? a.view : (a.marks[0]?.yaw ?? a.yaw)
    const C = cos(yaw),
      S = sin(yaw),
      age = last ? t - last.time : 99
    ritual.visible = long
    angel.visible = !long
    inlay(a, long ? null : p || last)
    story(f, long, reduced, camera)
    sister(long ? f : null)
    teeth.count = 0
    function spike(x, y, z, angle, size) {
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, yaw, angle)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      teeth.setMatrixAt(teeth.count++, dummy.matrix)
    }
    if (!long) {
      const swell = smooth(0, 0.77, t) * (1 - smooth(3.94, 4.7, t)),
        cut = smooth(1.72, 1.97, t) - smooth(2.05, 2.94, t),
        reply = smooth(3.34, 3.69, t)
      angel.position.set(f.ox - S * 1.6, 4.08 - 0.88 * cut + 0.26 * sin(t * 2), f.oz - C * 1.6)
      angel.rotation.y = yaw
      angel.scale.setScalar(1.29 * swell)
      mask.rotation.x = 0.24 + 0.41 * cut - 0.21 * reply
      sides.forEach((s, i) => {
        const w = wings[i]
        w.scale.x = s
        w.rotation.z = s * (-0.68 + 0.74 * swell - 0.88 * cut + 0.25 * reply)
        w.rotation.y = -s * (0.8 * cut + 0.4 * (1 - swell))
      })
      if (last && age < 0.64)
        for (let i = -9; i <= 9; i++) {
          const z = i * 1.5,
            h = age - 0.008 * abs(i),
            rise = smooth(-0.15, 0.04, h) * (1 - smooth(0.06, 0.49, h))
          if (rise <= 0) continue
          for (const s of sides) {
            const x = s * (last.kind === 'edict' ? 1.55 : 2.66 + abs(i % 3) * 0.93)
            const X = x * C + z * S + last.x * C * C - last.z * C * S,
              Z = z * C - x * S - last.x * S * C + last.z * S * S
            if (Math.hypot(X, Z) < 14)
              spike(
                X,
                -0.13,
                Z,
                s * (last.kind === 'edict' ? 0.44 : -0.67),
                rise * (1.28 - 0.051 * abs(i)),
              )
          }
        }
    } else {
      ritual.rotation.y = yaw
      const fade = smooth(32.1, 35.84, t)
      const cold = smooth(8, 22, t),
        hush = smooth(30.24, 31.88, t) * (1 - smooth(32.11, 33.67, t))
      for (let i = 0; i < 16; i++) {
        const b = (i * TAU) / 16
        const k = smooth(0.049 * abs(i - 8), 2.14 + 0.133 * abs(i - 8), t) * (1 - fade)
        const near = sin(b + yaw) * (camera.position.x + f.ox) + cos(b + yaw) * (camera.position.z + f.oz)
        const width =
          k * (1 - smooth(-2, 5, near)) * (1 - smooth(0.64, 0.96, -cos(b + yaw - (a.apse ?? a.view))))
        dummy.position.set(18.4 * sin(b), -18 * (1 - k), 18.4 * cos(b))
        dummy.rotation.set(0.24 * fade, b + PI, (i % 2 ? 1 : -1) * fade * 0.55)
        dummy.scale.set(width, 0.91, width)
        const flash = smooth(32.09, 32.18, t) - smooth(32.29, 33.5, t)
        aisle.setColorAt(
          i,
          archTint
            .setRGB(0.65 - 0.24 * cold + flash, 0.58 - 0.32 * cold + flash, 0.59 - 0.23 * cold + flash)
            .multiplyScalar(1 - 0.78 * hush),
        )
        dummy.updateMatrix()
        aisle.setMatrixAt(i, dummy.matrix)
      }
      aisle.instanceMatrix.needsUpdate = aisle.instanceColor.needsUpdate = true
    }
    teeth.instanceMatrix.needsUpdate = true
  }
}
