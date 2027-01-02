import * as T from 'three'
import { V, rng, sin, cos, TAU } from '../mesh.js'
import { clamp, smooth } from '../combat.js'
import { contact, lightning } from './lightning.js'
import { strikes, thunder } from './thunder.js'

// A flock of small folded vanes carries the Skyweaver feather motif into
// the discharge. Narrow ones trace ballistic paths, wider ones catch the air.
function feathers(parent, pipe) {
  const shape = new T.BufferGeometry()
  shape.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, -0.54, 0, -0.7, -0.13, 0, 0, 0.04, 0.69, 0.79, -0.11, 0, -0.26, 0.83, 0, 0.24, 0.43, -0.27],
      3,
    ),
  )
  shape.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 3, 3, 5, 0])
  const material = new T.ShaderMaterial({
    uniforms: { depthMap: pipe.depth, size: pipe.size },
    vertexShader: `
      varying vec3 tint;
      void main(){
        tint=instanceColor*(.74+.53*position.z+.35*position.y);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:
      contact +
      `
      varying vec3 tint;
      void main(){
        float d=gap();
        if(d<=0.)discard;
        gl_FragColor=vec4(tint*(1.+.55*(1.-smoothstep(0.,.25,d))),smoothstep(0.,.05,d));
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const count = pipe.touch ? 68 : 132,
    random = rng(723)
  const batch = new T.InstancedMesh(shape, material, count + 20)
  batch.name = 'Thunderweave.Flight'
  batch.frustumCulled = false
  batch.renderOrder = 6
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const temp = new T.Object3D(),
    axis = new V(0, 1, 0),
    direction = new V()
  const data = Array.from({ length: count + 20 }, (_, i) => {
    const angle = random() * TAU
    batch.setColorAt(
      i,
      new T.Color().setRGB(
        ...(i % 7 < 2 ? [3.7, 1.83, 0.41] : i % 3 ? [0.61, 2.38, 4.3] : [1.32, 0.66, 3.84]),
      ),
    )
    return { x: sin(angle), z: cos(angle), speed: random(), offset: random(), tilt: random() }
  })
  parent.add(batch)
  function place(i, x, y, z, dx, dy, dz, w, h, roll) {
    temp.position.set(x, y, z)
    temp.quaternion.setFromUnitVectors(axis, direction.set(dx, dy, dz).normalize())
    temp.rotateY(roll)
    temp.scale.set(w, h, w)
    temp.updateMatrix()
    batch.setMatrixAt(i, temp.matrix)
  }
  return (t, right, left, draw, through, center) => {
    let visible = false
    for (let i = 0; i < count + 20; i++) {
      const { x, z, speed, offset, tilt } = data[i]
      if (i >= count) {
        const palm = i % 3 ? right : left
        const u = (offset + t * 2.45) % 1,
          r = (1 - u) ** 2 * 0.84
        const w = draw * sin(Math.PI * u)
        place(
          i,
          palm.x + r * x,
          palm.y + (tilt - 0.48) * r,
          palm.z + r * z,
          -x,
          0.48 - tilt,
          -z,
          0.012 * w,
          0.11 * w,
          i,
        )
        visible ||= w > 0.002
        continue
      }
      const stroke = i % strikes.length,
        final = stroke === 3
      const age = t - strikes[stroke] - offset * 0.046
      const wide = i % 5 === 0
      const u = clamp(age / (wide ? 0.46 + 0.27 * speed : 0.18 + 0.33 * tilt))
      const weight =
        through >= strikes[stroke] && u > 0 && u < 1 ? smooth(0, 0.084, u) * (1 - smooth(0.39, 1, u)) : 0
      const w = (wide ? 0.059 : 0.014) * weight
      const h = weight * (wide ? 0.27 : 0.12 + 0.54 * (1 - u) ** 3) * (0.63 + 0.7 * speed)
      const reach = (final ? 4.18 : 3.21) * (0.4 + 0.6 * speed)
      const r = 0.28 + reach * (1 - (1 - u) ** 3)
      const rise = 0.65 + (wide ? 1.98 : 1.67) * tilt
      place(
        i,
        center.x + x * r,
        center.y + 0.083 + 4 * rise * u * (1 - u),
        center.z + z * r,
        x * reach * 3 * (1 - u) ** 2,
        4 * rise * (1 - 2 * u),
        z * reach * 3 * (1 - u) ** 2,
        w,
        h,
        tilt * TAU + u * (wide ? 9 : 3),
      )
      visible ||= weight > 0.002
    }
    batch.visible = visible
    batch.instanceMatrix.needsUpdate = true
  }
}

export function makeThunder(scene, pipe, hero, light) {
  const root = new T.Group(),
    ground = new T.Group()
  root.name = 'Thunderweave'
  root.add(ground)
  scene.add(root)
  const channels = strikes.map((_, i) => lightning(ground, pipe, 'LEADER', i))
  const cracks = lightning(ground, pipe, 'ROOTS')
  const thread = lightning(root, pipe, 'PALM', 1784)
  const streamer = lightning(root, pipe, 'PALM', 1417)
  const leaders = Array.from({ length: pipe.touch ? 3 : 5 }, (_, i) =>
    lightning(ground, pipe, 'PALM', 4187 + i),
  )
  const flight = feathers(root, pipe)
  const left = new V(),
    right = new V(),
    tip = new V(),
    base = new V(),
    anchor = new V()
  const weather = pipe.swWeather
  let cast = null,
    start = 0
  function reset() {
    cast = null
    root.visible = false
    weather.set(0, 0, 0, 0)
  }
  function trigger(g, a) {
    cast = a
    start = g.time - a.t
    ground.rotation.y = a.dir
  }
  function evaluateAt(g, t, active) {
    root.visible = true
    const f = g.field,
      ox = f?.ox || 0,
      oy = f?.oy || 0,
      oz = f?.oz || 0
    if (active) {
      const short = Math.max(0, g.distance - thunder.reach)
      const x = ox - short * sin(cast.dir),
        z = oz - short * cos(cast.dir)
      anchor.set(x, short && f?.groundAt ? f.groundAt(x, z) : oy, z)
    }
    // Keep fading fractures on the same stone if the next input changes target.
    ground.position.set(anchor.x - ox, anchor.y - oy, anchor.z - oz)
    const hit = t - strikes[0]
    const release = active ? 1 : 1 - smooth(0, 0.16, t - cast.t)
    const draw = (smooth(0, 0.225, t) - smooth(0.56, 0.71, t)) * release
    const charge = smooth(0.15, 0.49, t) - smooth(0.56, 0.68, t)
    let peak = 0,
      hot = 0,
      surge = 0
    // Only the channel being struck gets a full core. Dead channels leave
    // short blue afterimages, never a stack of four opaque white trunks.
    for (let i = 0; i < channels.length; i++) {
      const age = t - strikes[i],
        final = i === 3
      const allowed = active || cast.t >= strikes[i]
      const power = final ? 1 : i === 0 ? 0.81 : 0.71
      const attack = age >= 0 ? 1 - smooth(0.012, final ? 0.129 : 0.087, age) : 0
      const fade = 1 - smooth(0.023, final ? 0.267 : 0.159, age)
      const energy = age < 0 ? 0.24 : (0.5 * fade + 0.63 * attack) * power
      channels[i].show(
        t,
        allowed ? energy * release : 0,
        1.07 * smooth(i === 0 ? -0.078 : -0.051, 0, age),
      )
      if (!allowed) continue
      peak = Math.max(peak, attack * power)
      // Keep the rapid pulses local. Only the closing peal lights the sky.
      if (final) hot = attack
      surge = Math.max(
        surge,
        power * smooth(-0.004, 0.039, age) * (1 - smooth(0.067, final ? 0.32 : 0.178, age)),
      )
      if (age > -0.084 && age < 0.14)
        pipe.focusImpact(
          ground.position.x,
          1.02 + ground.position.y,
          ground.position.z,
          age,
          (final ? 0.69 : 0.34) * release,
          false,
        )
    }
    const cover = (smooth(0.04, 0.54, t) - smooth(1.365, 1.938, t)) * release
    weather.set(0.96 * cover, t, hot * (pipe.reduced ? 0.19 : 0.92), 0)
    pipe.swTarget.copy(ground.position)
    // Hand sockets follow skinned fingers through the turn, including the
    // original run/attack blend. Start at both hands and peel up into the sky.
    right.setFromMatrixPosition(hero.nodes.RightHandMiddle3.matrixWorld)
    left.setFromMatrixPosition(hero.nodes.LeftHandIndex3.matrixWorld)
    thread.bridge(left, right, 0.89 + sin(t * 23) * 0.24)
    thread.show(t, draw * (1 - smooth(0.35, 0.57, t)), 1.11 * smooth(0, 0.17, t))
    tip.copy(right)
    tip.y += 0.2 + 2.25 * smooth(0.23, 0.538, t)
    tip.x += 0.47 * cos(cast.dir)
    tip.z -= 0.47 * sin(cast.dir)
    streamer.bridge(right, tip, 1.75)
    streamer.show(
      t,
      draw * (smooth(0.186, 0.315, t) - smooth(0.552, 0.645, t)),
      smooth(0.22, 0.49, t) * 1.1,
    )
    // Opposing streamers seek the leader before contact, then break apart.
    for (let i = 0; i < leaders.length; i++) {
      const a = i * 2.4 + 0.39,
        r = 1.21 + 0.32 * i
      base.set(r * sin(a), 0.04, r * cos(a))
      tip.set(0.44 * sin(a), 1.48 + 0.71 * cos(i * 37) + 0.51 * charge, 0.55 * cos(a))
      const fill = smooth(0.2 + i * 0.039, 0.56 + i * 0.008, t)
      leaders[i].bridge(base, tip, 1.65)
      leaders[i].show(t, (0.56 * charge + 0.55 * peak) * fill * release, fill * 1.12)
    }
    const stain = smooth(-0.005, 0.046, hit) * (1 - smooth(1.56, 2.12, t))
    cracks.show(t, stain * (0.33 + 0.54 * surge), 1.12 * smooth(-0.018, 0.109, hit))
    flight(t, right, left, draw, cast.t, ground.position)
    if (active) {
      light.color.set(0x81bdff)
      if (hit < 0) light.position.copy(right)
      else
        light.position
          .copy(ground.position)
          .add(tip.set(-0.55 * sin(cast.dir), 1.49, -0.55 * cos(cast.dir)))
      light.intensity = draw * 1.64 + peak * (pipe.reduced ? 2.3 : 7.14)
    }
  }
  reset()
  return {
    update(g) {
      if (g.bare || g.kit !== 'skyweaver' || g.field?.down) {
        if (cast) reset()
        return
      }
      const a = g.action
      if (a?.id === 'g' && a !== cast) trigger(g, a)
      if (!cast) return
      const active = a === cast,
        t = active ? a.t : g.time - start
      if (!active && (cast.t < strikes[0] || t >= 2.13)) return reset()
      evaluateAt(g, t, active)
    },
    warm() {
      root.traverse((o) => {
        o.visible = true
      })
    },
    reset,
    dispose() {
      reset()
      root.traverse((o) => {
        o.material?.dispose()
        o.geometry?.dispose()
        if (o.isInstancedMesh) o.dispose()
      })
      root.removeFromParent()
    },
  }
}
