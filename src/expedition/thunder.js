import { fieldDepth, depthUniforms } from './fieldShader.js'
import * as T from 'three'
import { mesh, surface, rng, TAU, V } from '../mesh.js'
import { height } from './atlas.js'
import { clamp } from '../combat.js'

// A finite bolt pool. Each strike shares the authoritative impact frame and the terrain sample of its tell.
export function storm(root, payload, pipe) {
  const random = rng(825),
    axis = new V(),
    normal = new V(),
    across = new V(),
    center = new V()
  const material = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    forceSinglePass: true,
    uniforms: { ...depthUniforms(pipe), heroView: pipe.heroView },
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `varying float width;varying vec3 ray;void main(){ray=(modelViewMatrix*vec4(position,1.)).xyz;width=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${fieldDepth}
    varying float width;varying vec3 ray;uniform vec3 heroView;void main(){
    float gap=clearance();
    if(gap<0.)discard;
    float core=sin(width*3.14159);
    float scale=clamp(ray.z/min(-.03,heroView.z),.03,1.);
    float gapToHero=length(vec2(1.,.58)*(ray.xy/scale-heroView.xy));
    core*=.12+.88*smoothstep(.31,.81,gapToHero);
    gl_FragColor=vec4(mix(vec3(.22,.29,1.64),vec3(.69,1.53,2.72),core),core*smoothstep(.0,.06,gap));
   }`,
  })
  const glow = new T.PointLight(0x73aaff, 0, 33, 1.5)
  root.add(glow)
  const limit = 64,
    steps = 28,
    columns = 6
  const geo = surface((steps + 1) * limit - 1, columns - 1, (u, v, i) => [0, 0, 0])
  // Remove every bridge between adjacent arc strips in this single dynamic buffer.
  const index = geo.index.array,
    per = steps * (columns - 1) * 6
  for (let i = 1; i < limit; i++) {
    const offset = i * (per + 6 * (columns - 1))
    index.copyWithin(i * per, offset, offset + per)
  }
  const p = geo.attributes.position.setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < limit; i++)
    for (let n = 0; n <= steps; n++)
      for (let j = 0; j < columns; j++)
        geo.attributes.uv.setX((i * (steps + 1) + n) * columns + j, n / steps)
  const bolt = mesh(geo, material, payload)
  bolt.frustumCulled = false
  bolt.name = 'WildFX.Lightning'
  bolt.renderOrder = 7
  // Stable knots with a continuous 2-frequency wobble, independent of render FPS.
  const knots = Array.from({ length: 24 * 29 }, () => [random() - 0.5, random() - 0.5, random() * TAU])
  let time = 0
  const fork = new V(),
    tip = new V(),
    from = new V(),
    to = new V()
  let count = 0
  function arc(a, b, width, wild) {
    if (count >= limit) return
    const offset = count++ * (steps + 1) * columns
    axis.subVectors(b, a).normalize()
    normal.set(0, 0, 1)
    if (Math.abs(axis.z) > 0.92) normal.set(1, 0, 0)
    across.crossVectors(axis, normal).normalize()
    normal.crossVectors(axis, across).normalize()
    let jx = 0,
      jz = 0
    for (let n = 0; n <= 28; n++) {
      const u = n / 28,
        swirl = Math.sin(Math.PI * u)
      const [kx, kz, phase] = knots[(count * 29 + n) % knots.length]
      jx = 0.65 * jx + kx + 0.14 * Math.sin(31 * time + phase)
      jz = 0.68 * jz + kz + 0.19 * Math.sin(22 * time + phase)
      center
        .lerpVectors(a, b, u)
        .addScaledVector(across, jx * wild * swirl)
        .addScaledVector(normal, jz * wild * swirl)
      const r = width * (0.31 + swirl) * (0.86 + 0.18 * Math.cos(time * 19 + phase))
      for (let j = 0; j <= 5; j++) {
        const x = Math.sin((j * TAU) / 5) * r,
          y = Math.cos((j * TAU) / 5) * r
        p.setXYZ(
          offset + n * 6 + j,
          center.x + across.x * x + normal.x * y,
          center.y + across.y * x + normal.y * y,
          center.z + across.z * x + normal.z * y,
        )
      }
    }
  }
  return (f, hidden = false, actor) => {
    time = f.clock
    count = 0
    glow.intensity = 0
    const b = f.boss
    if (b && !hidden) {
      const y = height(b.x, b.z)
      glow.position.set(b.x, y + 3.6 + (b.airY || 0), b.z)
      const swoopAir = b.air || 0
      const landAge = f.clock - (b.landAt ?? -10)
      if (swoopAir > 0.06 && actor) {
        glow.intensity = Math.max(glow.intensity, 18 * swoopAir)
        for (const side of [-1, 1]) {
          const tip = actor.joints['Pinion' + side] || actor.joints['Wing' + side]
          if (!tip) continue
          tip.getWorldPosition(from).sub(root.position)
          to.set(
            b.x + Math.sin(f.clock * 7 + side * 2) * 2.4,
            y + 0.15,
            b.z + Math.cos(f.clock * 7 + side * 2) * 2.4,
          )
          arc(from, to, 0.055 * swoopAir, 1.35)
        }
      }
      if (landAge >= 0 && landAge < 0.42) {
        const power = Math.exp(-landAge * 7.5)
        glow.intensity = Math.max(glow.intensity, 32 * power)
        for (let j = 0; j < 6; j++) {
          const a = (TAU * j) / 6 + landAge * 2.4
          from.set(b.x + Math.sin(a) * 1.4, y + 1.4, b.z + Math.cos(a) * 1.4)
          to.set(b.x + Math.sin(a) * 6.4, y + 0.15, b.z + Math.cos(a) * 6.4)
          arc(from, to, 0.065 * power, 1.45)
        }
      }
      for (const h of f.hazards) {
        if (h.owner !== b) continue
        const age = f.clock - h.end
        if (age < -0.32 || age > 0.34) continue
        const power =
          age < 0 ? (age + 0.32) * 0.33 : Math.exp(-age * 9) * (0.81 + 0.19 * Math.sin(age * 66))
        const len = h.length || 0,
          x = h.x + Math.sin(h.dir) * len,
          z = h.z + Math.cos(h.dir) * len
        if (actor) actor.joints.Head.getWorldPosition(from).sub(root.position)
        else from.set(b.x, y + 4.1, b.z)
        to.set(x, height(x, z) + 0.1, z)
        if (!len) from.set(x + 2.76, y + 19, z - 2.1)
        if (!len && !h.shot) {
          for (let j = 0; j < 12; j++) {
            const a = (TAU * j) / 12
            const tx = x + Math.sin(a) * h.r,
              tz = z + Math.cos(a) * h.r
            to.set(tx, height(tx, tz) + 0.15, tz)
            from.set(to.x + Math.sin(a) * 1.62, y + 11.61, to.z + Math.cos(a) * 1.62)
            arc(from, to, 0.128 * power, 1.82)
          }
        } else {
          arc(from, to, 0.086 * power, 1.14)
          from.y += 1.22
          to.x += 0.34
          arc(from, to, 0.046 * power, 1.98)
        }
        if (len) {
          // The fork and its offshoot meet at an exact shared knot. Three
          // staggered contacts land on the same stations as the falling spires.
          const s = Math.sin(h.dir),
            c = Math.cos(h.dir)
          for (let j = 0; j < 3; j++) {
            const u = 0.1 + 0.4 * j,
              d = age - u * 0.133
            if (d < -0.029 || d > 0.25) continue
            const k = Math.max(0, Math.min(1, (d + 0.029) * 32)) * Math.exp(-Math.max(0, d) * 10.8)
            const sign = j === 1 ? 1 : -1
            const px = h.x + s * len * u,
              pz = h.z + c * len * u
            to.set(px, height(px, pz) + 0.068, pz)
            from.set(px + c * sign * 3.31, to.y + 14.8, pz - s * sign * 3.31)
            fork.lerpVectors(from, to, 0.73)
            fork.x -= c * sign * 1.06
            fork.z += s * sign * 1.06
            tip.set(px + c * sign * 1.66, to.y + 0.33, pz - s * sign * 1.66)
            arc(from, fork, 0.089 * k, 1.27)
            arc(fork, to, 0.105 * k, 0.68)
            arc(fork, tip, 0.046 * k, 0.85)
          }
        }
        glow.intensity = Math.max(glow.intensity, 156 * power)
      }
      if (b.mode === 'wind' && count === 0) {
        const u = clamp((f.clock - b.start) / (b.finish - b.start))
        for (const k of [-1, 1]) {
          if (actor) {
            actor.joints['Pinion' + k].getWorldPosition(from).sub(root.position)
            actor.joints.Head.getWorldPosition(to).sub(root.position)
          } else {
            from.set(b.x + Math.cos(b.yaw) * 4.92 * k, y + 4.6, b.z - Math.sin(b.yaw) * 4.92 * k)
            to.set(b.x, y + 3.57, b.z)
          }
          arc(from, to, 0.062 * u, 1.21)
        }
      }
    }
    bolt.visible = count > 0
    geo.setDrawRange(0, count * per)
    if (count) {
      p.clearUpdateRanges()
      p.addUpdateRange(0, count * (steps + 1) * columns * 3)
      p.needsUpdate = true
    }
  }
}
