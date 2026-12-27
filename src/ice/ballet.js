import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { TAU } from '../mesh'
import { smooth as s, lerp } from '../combat'
import { gate } from './actor'
import { mirrors } from './mirrors'
import { ribbons } from './ribbons'
import { direction, skateAt } from './track'
import { rim } from '../rift/duel'
const { sin, PI, atan, hypot } = Math

// The reflected skaters use the queen's fitted bind pose and resampled cloth
// tracks. Each gets its own skeleton so a free leg can trail the standing leg.
function reflection(stage, boss, hand, hero) {
  const body = clone(boss.root.children[0]),
    bones = [],
    sources = []
  const tint = { value: new T.Color(hand ? 0xb2aaff : 0x87daff) }
  function glass(shader) {
    shader.uniforms.tint = tint
    shader.uniforms.hero = hero
    shader.fragmentShader =
      'uniform vec3 hero,tint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 dir=normalize(vViewPosition+vec3(1.e-5));
      vec3 toHero=(viewMatrix*vec4(hero,1.)).xyz+vViewPosition;
      float along=dot(toHero,dir);
      if(along<.08&&length((toHero-along*dir)*vec3(1.,.54,1.))<.64)discard;
      float fres=1.-smoothstep(.08,.69,abs(dot(normal,normalize(vViewPosition+vec3(1.e-5)))));
      float paint=dot(diffuseColor.rgb,vec3(.24,.63,.13));
      outgoingLight=mix(vec3(.009,.014,.061),tint,paint*(.39+.09*normal.y)+.04);
      outgoingLight+=diffuseColor.rgb*.76+(.23+tint)*fres*.54;
      #include <opaque_fragment>`,
      )
  }
  body.traverse((o) => {
    if (o.isMesh) {
      if (o.morphTargetInfluences)
        o.morphTargetInfluences = boss.root.getObjectByName(o.name).morphTargetInfluences
      o.material = new T.MeshLambertMaterial({ map: o.material.map, side: T.DoubleSide })
      o.material.onBeforeCompile = glass
      o.frustumCulled = false
    }
    if (o.isBone) {
      bones.push(o)
      sources.push(boss.root.getObjectByName(o.name))
    }
  })
  const leg = body.getObjectByName(hand ? 'mixamorigRightUpLeg' : 'mixamorigLeftUpLeg')
  const knee = body.getObjectByName(hand ? 'mixamorigRightLeg' : 'mixamorigLeftLeg')
  const boot = body.getObjectByName(hand ? 'mixamorigLeftToeBase' : 'mixamorigRightToeBase')
  const anchor = new T.Vector3()
  const pivot = new T.Group()
  pivot.name = 'Mirrorblade · skater ' + hand
  pivot.add(body)
  stage.root.add(pivot)
  pivot.visible = false
  return {
    pivot,
    hand: body.getObjectByName(hand ? 'mixamorigRightHand' : 'mixamorigLeftHand'),
    skate(x, y, z, yaw, lean, lift, size) {
      for (let j = 0; j < bones.length; j++) {
        bones[j].position.copy(sources[j].position)
        bones[j].quaternion.copy(sources[j].quaternion)
      }
      leg.rotateX(0.59 * lift)
      knee.rotateX(0.45 * lift)
      pivot.visible = true
      pivot.position.set(0, 0, 0)
      pivot.scale.setScalar(size)
      pivot.rotation.set(0.18 * lift, yaw, lean, 'YXZ')
      // Plant the supporting skate on the painted curve through each spin.
      boot.getWorldPosition(anchor).sub(stage.root.position)
      pivot.position.set(x - anchor.x, y + 0.054 - anchor.y, z - anchor.z)
    },
  }
}

export function mirrorblade(ctx) {
  const { spark, wake, pipe, boss, stage, noise, gem } = ctx
  const pair = [reflection(stage, boss, 0, ctx.u.player), reflection(stage, boss, 1, ctx.u.player)]
  const glass = mirrors(ctx),
    silk = ribbons(ctx)
  const palm = boss.root.getObjectByName('mixamorigLeftHand')
  let amount = 1
  // The engraved score follows the supporting boot. On impact the mirror
  // breaks out of the cut, retaining the direction of the departing blade.
  function skate(m, t) {
    const d = t - m.time
    if (d > 0.96 || t < m.start) return
    const dir = direction(m),
      v = skateAt(m, t),
      u = m.bend * v * v
    const x = m.x + m.c * u + m.s * v,
      z = m.z - m.s * u + m.c * v
    const progress = s(m.start + 0.08, m.time - 0.08, t)
    const scale = gate(t, m.start + 0.072, m.start + 0.3, m.time - 0.024, m.time + 0.11)
    const lift = sin(PI * progress)
    const spin = TAU * s(0.49, 1, progress) * dir
    const yaw = m.yaw + atan(2 * m.bend * v) + (dir < 0 ? PI : 0) + spin
    const lean = dir * (0.22 * lift + 0.11 * sin(spin))
    if (scale > 0.003) {
      const y = -2.85 * (1 - scale)
      if (m.hand < 2) {
        const dancer = pair[m.hand]
        dancer.skate(x, y, z, yaw, lean, lift, 1.09)
        glass.blade(dancer.hand, 1.14 * scale, m.hand)
      } else {
        glass.fly(x, y + 0.13, z, yaw, scale)
        spark(x, y + 0.24, z, 0.79, 1, 0.11, scale, 0.54)
      }
      silk.stream(m, t, scale)
      wake(x, 0.12, z, 0.29 * scale, 0.13)
      spark(x, 0.14, z, 0.85, 1, 0.09, scale * 0.94, 0.46)
    }
    if (d < -0.05) return
    const n = Math.max(3, Math.round((m.hi - m.lo) * (pipe.touch ? 4.3 : 9.1) * amount))
    const force = m.i === 5 ? 1.35 : 1
    for (let i = 0; i < n; i++) {
      const k = 121 + m.hand * 1539 + 7 * i
      const r = noise[k],
        phase = noise[k + 1],
        t0 = d + 0.038 - 0.054 * phase
      if (t0 < 0) continue
      const h = t0 * (3.9 + 9.16 * r * r) * force - 16.75 * t0 * t0
      if (h <= 0) continue
      const l = lerp(m.lo, m.hi, i / n) + t0 * dir * (1.24 + 1.68 * r)
      const b = m.bend * l * l + (phase - 0.5) * (0.47 + 3.46 * t0)
      const X = m.x + m.c * b + m.s * l,
        Z = m.z - m.s * b + m.c * l
      if (hypot(X, Z) > rim) continue
      const fade = 1 - s(0.21, 0.46 + 0.28 * r, t0)
      const w = (0.029 + 0.14 * noise[k + 3] ** 3) * fade
      const lean = m.yaw + atan(2 * m.bend * l)
      gem(
        X,
        h,
        Z,
        w,
        w * (1.49 + 2.6 * phase),
        w * 0.27,
        dir * (0.68 + 6.41 * t0),
        lean + noise[k + 2] * t0 * 11,
        0.49 + 8 * phase * t0,
        m.hand === 1 ? 0x9ba5fb : m.hand === 2 ? 0xf1feff : 0x77d2ff,
      )
      if (i % 4 === 0) spark(X, h, Z, 0.094 + 2.89 * w, 1, 0.09, fade * (0.25 + 0.48 * phase), lean)
      if (i % 7 === 0) spark(X, 0.18 + h * 0.24, Z, 0.51 + t0, 0, 0.13, 0.21 * fade, phase * 5)
    }
  }
  return (a, budget) => {
    pair[0].pivot.visible = pair[1].pivot.visible = false
    silk.reset()
    glass.reset()
    amount = budget
    if (a?.id === 'ballet') {
      const t = a.t
      glass.gallery(a, t, budget)
      const size = gate(t, 0.08, 0.66, 9.31, 9.51)
      if (size > 0.002) glass.blade(palm, 0.82 * size, 0)
      for (const m of a.spots) skate(m, t)
    }
    glass.flush()
  }
}
