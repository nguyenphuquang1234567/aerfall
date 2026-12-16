import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, surface, rng, TAU, sin, cos } from './mesh'
import { clamp, smooth } from './combat'

// Build the branching paths once. Each child starts on a parent knot, with
// its own arrival time measured from the point of contact on the paving.
function channelTree(mobile) {
  const pieces = [],
    random = rng(33029)
  const origin = new V(0, 0.066, 0)
  function channel(nodes, width, ground, delay, duration) {
    const offsets = [],
      distances = [0]
    const last = nodes.length - 1
    for (let i = 0; i <= last; i++) {
      if (i) distances[i] = distances[i - 1] + nodes[i].distanceTo(nodes[i - 1])
      const tangent = nodes[Math.min(last, i + 1)]
        .clone()
        .sub(nodes[Math.max(i - 1, 0)])
        .normalize()
      const cross = new V().crossVectors(tangent, ground ? new V(0, 1, 0) : new V(0, 0, 1)).normalize()
      const depth = new V().crossVectors(cross, tangent)
      offsets.push([cross, depth, 0.74 + random() * 0.51])
    }
    const seed = random()
    const shape = surface(last, mobile ? 6 : 10, (u, v, i) => {
      const [cross, depth, k] = offsets[i],
        angle = v * TAU
      const span = width * k * (1 - u ** 1.65) * (0.79 + 0.21 * sin(u * 8.7))
      const p = nodes[i]
        .clone()
        .addScaledVector(cross, cos(angle) * span)
        .addScaledVector(depth, sin(angle) * span * (ground ? 0.13 : 0.57))
      // color stores arrival time, surface type and the phase of this branch.
      return [
        p.x,
        p.y,
        p.z,
        { r: delay + (duration * distances[i]) / distances[last], g: ground ? 1 : 0, b: seed },
      ]
    })
    pieces.push(shape)
  }
  function fork(start, end, n, spread, ground) {
    const pts = [start]
    const delta = end.clone().sub(start).normalize()
    const axis = new V().crossVectors(delta, ground ? new V(0, 1, 0) : new V(0, 0, 1)).normalize()
    for (let i = 1; i < n; i++) {
      const u = i / n
      const k = spread * Math.pow(sin(u * Math.PI), 0.52)
      const p = start
        .clone()
        .lerp(end, u)
        .addScaledVector(axis, k * (random() - 0.5 + 0.29 * sin(i * 1.79)))
      if (!ground) p.z += k * (random() - 0.5) * 0.57
      pts.push(p)
    }
    pts.push(end)
    return pts
  }
  // A thick return stroke, two asymmetric rising forks, and thinner tracers.
  const spine = fork(origin, new V(0, 4.01, 0.13), 14, 0.73, false)
  channel(spine, 0.388, false, -0.028, 0.034)
  channel(fork(spine[14], new V(0.57, 12.7, 0.77), 20, 1.18, false), 0.44, false, -0.017, 0.049)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const end = new V(
        side * [2.05, 4.41, 5.58][j],
        [5.97, 3.86, 1.48][j] + 0.45 * side,
        j === 1 ? 1.42 : -0.68,
      )
      const path = fork(spine[j], end, 14, 0.87, false)
      channel(path, [0.35, 0.33, 0.212][j], false, -0.017 + j * 0.01, 0.076)
      for (let k = 0; k < 3; k++) {
        const knot = 4 + k * 3
        const tip = path[knot]
          .clone()
          .add(new V(side * (random() + 0.51), k === 1 ? -1.07 : 1.72, (random() - 0.5) * 2))
        channel(fork(path[knot], tip, 7, 0.41, false), 0.081, false, 0.012 + k * 0.016, 0.047)
      }
    }
  }
  for (let i = 0; i < 11; i++) {
    const a = ((i + 0.63 * random()) * TAU) / 11
    const r = 3.15 + random() * 0.97
    const end = new V(r * sin(a), 0.046, r * cos(a))
    const path = fork(origin, end, 13, 0.76, true)
    channel(path, 0.27 + random() * 0.15, true, -0.022, 0.106)
    for (let j = 0; j < 3; j++) {
      const k = 3 + j * 3
      const b = a + (j % 2 ? 1 : -1) * (0.71 + random() * 0.62)
      const tip = path[k].clone().add(new V(sin(b), 0, cos(b)).multiplyScalar(1.35 - 0.19 * j))
      channel(fork(path[k], tip, 7, 0.32, true), 0.13, true, 0.003 + 0.023 * j, 0.05)
    }
  }
  return mergeGeometries(pieces)
}

// Bent, split-off slates with an incandescent broken edge.
function slate(u, v) {
  const a = TAU * v,
    w = (0.4 + 0.6 * sin(Math.PI * (0.08 + 0.87 * u))) * (u === 0 || u === 1 ? 0 : 1)
  return [w * cos(a) + 0.27 * u, u + 0.15 * w * cos(a * 2.0), w * sin(a) * (0.82 - 0.48 * u)]
}

export function shrineStrike(layer, place, mobile) {
  const palette = [0x110e34, 0x5351dd, 0xb4ffff]
  const veins = layer('Return stroke', channelTree(mobile), 99, palette, 1, 6)
  const debris = layer('Shattered slate', surface(6, 5, slate).toNonIndexed(), 100, palette, 66, 7)
  debris.geometry.computeVertexNormals()
  debris.material.depthTest = debris.material.depthWrite = true
  const random = rng(6729)
  const stones = Array.from({ length: mobile ? 23 : 42 }, (_, i) => ({
    a: TAU * random(),
    far: 1.38 + 2.53 * random(),
    life: 0.33 + 0.29 * random(),
    delay: random() * 0.069,
    height: (i % 3 === 0 ? 2.45 : 0.72) * (0.37 + 0.86 * random()),
    size: (i % 3 === 0 ? 0.129 : 0.07) * (0.62 + random()),
    spin: random() * 12 - 6,
  }))
  // Toss chips past larger slabs that hinge out of the floor. Leave
  // the camera-facing wedge open so the target stays in view.
  const plates = Array.from({ length: mobile ? 12 : 20 }, (_, i) => ({
    a: (i % 2 ? 1 : -1) * (0.35 + random() * 1.72),
    r: 0.56 + 1.72 * random(),
    length: 0.39 + 1.38 * random(),
    width: 0.11 + 0.23 * random(),
    lag: 0.059 * random(),
    tilt: 0.57 + 0.71 * random(),
    roll: random() * 0.46 - 0.23,
  }))
  return (age) => {
    if (age < 0 || age > 0.614) return
    place(veins, 0, 0, 0, 1, 1, 1)
    veins.on(1, age + 0.034, 1)
    for (const { a, far, life, delay, height, size, spin } of stones) {
      const v = (age + 0.018 - delay) / life
      if (v < 0 || v >= 1) continue
      const k = size * (1 - smooth(0.61, 1, v))
      const r = far * (1 - (1 - v) ** 2.5)
      const y = k * 0.65 + height * 4 * v * (1 - v)
      place(
        debris,
        r * sin(a),
        y,
        r * cos(a),
        k,
        k * (1.42 + height),
        k * 0.91,
        a,
        spin * v + 0.64,
        spin * v * 1.89,
      )
    }
    for (const { a, r, lag, length, width, tilt, roll } of plates) {
      const u = age + 0.025 - lag
      const k = (1 - (1 - clamp(u / 0.107)) ** 3) * (1 - smooth(0.131, 0.417, u))
      if (k > 0.001)
        place(
          debris,
          r * sin(a),
          0.017,
          r * cos(a),
          width * k,
          length * k,
          width * k,
          a,
          tilt + 0.52 * u,
          roll,
        )
    }
    if (debris.count) debris.on(1, age, 1)
  }
}

export const impactInk = `
 #elif MODE == 99
   float age=phase-coatTint.r;
   if(age<0.)discard;
   float ground=coatTint.g;
   float strand=abs(cos(y*6.283185));
   float ember=noise(vec2(u*19.-phase*9.,coatTint.b*17.+y*1.6));
   float surge=1.-smoothstep(.023,.154,age);
   float echo=1.-smoothstep(.0,.034,abs(age-.113));
   float power=max(surge,.72*echo);
   float spread=mix(.33+.61*power,.31+.55*surge,ground)*(.82+.29*ember);
   float d=strand+.19*(ember-.5)+.16*u;
   float core=1.-smoothstep(.04,.31,d/spread);
   float inner=1.-smoothstep(.26,.78,d/spread);
   vec3 plasma=mix(vec3(.045,.013,.34),vec3(.072,.43,1.76),inner);
   plasma+=vec3(.29,.75,1.47)*inner*power+vec3(2.32,2.14,1.94)*core;
   float cool=smoothstep(.035,.44,age);
   vec3 crack=mix(vec3(.012,.004,.036),vec3(.055,.52,1.68),inner*(1.-cool));
   crack+=mix(vec3(1.2,2.3,3.2),vec3(1.46,.34,.035),cool)*core;
   col=mix(plasma,crack,ground);
   float fade=mix(smoothstep(.088,.211,age),smoothstep(.24,.496,age),ground);
   a=(1.-smoothstep(.54,1.03,d/spread+fade*.55))*(1.-fade);
   if(ground>.5) a=max(a,(1.-smoothstep(.51,.96,d+fade*.39))*(1.-fade)*.87);
 #elif MODE == 100
   float edgeHeat=1.-smoothstep(.08,.379,phase+.095*seed);
   float grain=noise(vec2(24.*u,9.*y+31.*seed));
   float seam=abs(u+.27*grain-.75-.14*sin(23.*seed));
   float split=(1.-smoothstep(.006,.061,seam))*edgeHeat;
   col=mix(vec3(.015,.009,.058),vec3(.205,.193,.29),(.46+.43*normal.y)*(.67+.47*grain));
   col+=vec3(.072,.32,.83)*edgeHeat*pow(abs(normal.x),4.)*(.33+.46*grain)+vec3(1.65,.68,.14)*split;
`
