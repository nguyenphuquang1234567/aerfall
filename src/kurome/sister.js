import * as T from 'three'
import { smooth } from '../combat'
import { atelier, porcelain } from './porcelain'
import { mesh, TAU, surface } from '../mesh'
const { sin, cos, min, max, sqrt } = Math
const unit = 0.00224
// The filigree belongs to the ritual and follows the hairline when her head falls.
export function diadem(head) {
  const b = atelier(),
    gold = 0xffc064,
    shadow = 0x96502a,
    pale = 0xffdf94
  const at = (a, y, r = 1) => [46 * sin(a) * r, 121 - y, 49 * r * cos(a) + 1]
  for (let i = 0; i < 3; i++) {
    const path = Array.from({ length: 97 }, (_, j) => at((TAU * j) / 96, 39 + i * 2.6, 1 + i * 0.016))
    b.stem(path, i === 1 ? 1.93 : 1.16, [gold, shadow, pale][i], 1, 96)
  }
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12,
      h = j % 2 ? 18 : j ? 30 : 36
    for (const s of [-1, 1]) {
      b.stem(
        [
          at(a + s * 0.229, 40),
          at(a + s * 0.099, 35, 1.025),
          at(a + s * 0.065, 41 - h * 0.45, 1.071),
          at(a, 41 - h, 1.13),
        ],
        1.76,
        gold,
        0.21,
        12,
      )
      b.stem(
        [at(a + s * 0.24, 41), at(a + s * 0.189, 34, 1.06), at(a + s * 0.1, 30, 1.078)],
        0.85,
        pale,
        0.12,
      )
    }
    b.gem(...at(a, 41 - h, 1.136), 1.7, 4.4, pale)
    b.gem(...at(a, 35, 1.045), 2.6, 5.2, 0xc61738)
  }
  b.gem(...at(0, 48, 1.08), 5.96, 9.1, gold)
  b.gem(...at(0, 48, 1.129), 4.17, 7.3, 0xb1112f)
  const crown = mesh(b.finish(), porcelain(), head)
  crown.name = 'VotiveGold'
  crown.scale.setScalar(unit)
  return crown
}
// Never zero a Mixamo joint. Convert an actor-space delta to its parent
// basis, retaining the rest roll and the GLB's centimetre scale.
function joint(model, name) {
  const node = model.getObjectByName('mixamorig' + name)
  const origin = node.getWorldPosition(new T.Vector3())
  const basis = node.getWorldQuaternion(new T.Quaternion())
  const parent = node.parent.getWorldQuaternion(new T.Quaternion()).invert()
  const relative = new T.Quaternion(),
    inverse = new T.Quaternion()
  return {
    origin,
    aim(delta, preceding) {
      relative.copy(delta)
      if (preceding) relative.premultiply(inverse.copy(preceding).invert())
      node.quaternion.copy(parent).multiply(relative).multiply(basis)
    },
    socket(x, y, z) {
      const socket = new T.Group()
      socket.position.set(x, y, z)
      socket.updateMatrixWorld()
      node.attach(socket)
      return socket
    },
  }
}
function limb(model, s) {
  const side = s < 0 ? 'Right' : 'Left'
  const arm = joint(model, side + 'Arm')
  const fore = joint(model, side + 'ForeArm')
  const hand = joint(model, side + 'Hand')
  const upper = fore.origin.clone().sub(arm.origin),
    lower = hand.origin.clone().sub(fore.origin)
  const u = upper.length(),
    v = lower.length()
  upper.normalize()
  lower.normalize()
  const tie = hand.socket(...hand.origin.toArray())
  const normal = new T.Vector3(),
    ray = new T.Vector3(),
    elbow = new T.Vector3(),
    tip = new T.Vector3()
  const swingTarget = new T.Quaternion(),
    swing = new T.Quaternion(),
    bend = new T.Quaternion(),
    palm = new T.Quaternion()
  const axis = new T.Vector3(s, 0, 0)
  return (
    t,
    reach,
    clasp,
    close,
    part,
    free,
    panic,
    thread,
    i,
    fighter,
    lean,
    strike,
    chest,
    farewell,
  ) => {
    const slack = free ? 0 : part
    const x = 6.38 + 0.55 * sin(1.05 * t + 0.3 * s) - 2.8 * clasp - 1.55 * close + slack * 2
    const y =
      0.44 -
      1.62 * smooth(2.27, 3.93, t) +
      0.48 * sin(1.2 * t + s) -
      reach * 2.73 -
      1.37 * clasp +
      1.25 * close -
      3.6 * slack +
      panic * 0.4
    const z = 4.39 + 0.46 * cos(0.6 * t + s) + reach * 0.8 + 1.87 * clasp + 0.62 * close - 2.94 * slack
    ray.set(s * x, y, z).multiplyScalar(unit / 0.048)
    if (fighter) {
      tip.set(
        s < 0 ? -0.371 - 0.12 * lean + 0.6 * strike : 0.347 + 0.177 * lean,
        s < 0 ? -0.19 + 0.357 * lean - 0.21 * strike : -0.298 + 0.216 * lean,
        s < 0 ? 0.281 - 0.413 * lean + 0.573 * strike : 0.135 - 0.43 * lean,
      )
      ray.lerp(tip, fighter)
    }
    // The severed puppet attempts a single voluntary touch. In the other
    // ending both wrists are lifted into a rigid, compulsory embrace.
    const enfold = smooth(34.01, 34.79, t)
    if (s > 0) {
      // The freed hand drops to the upper arm. The bound hand stays limp.
      tip.set(
        0.315 + 0.026 * enfold,
        -0.117 - (free ? 0.025 : 0.19) * enfold,
        0.317 - (free ? 0.115 : 0.203) * enfold,
      )
    } else {
      tip.set(-0.23 + 0.127 * enfold, -0.153 + 0.096 * enfold, 0.32 + 0.04 * enfold)
    }
    ray.lerp(tip, farewell)

    ray.add(chestOrigin).sub(arm.origin).applyQuaternion(chest)
    const d = min(u + v - 0.0002, max(ray.length(), Math.abs(u - v) + 0.001))
    ray.normalize()
    normal.set(s * (0.85 + farewell * 0.55), -1 + farewell * (s > 0 ? 1.01 : 0.46), -0.18)
    normal.addScaledVector(ray, -normal.dot(ray)).normalize()
    const l = (u * u - v * v + d * d) / (2 * d)
    elbow
      .copy(ray)
      .multiplyScalar(l)
      .addScaledVector(normal, sqrt(max(0, u * u - l * l)))
      .normalize()
    ray.multiplyScalar(d).addScaledVector(elbow, -u).normalize()
    swing.setFromUnitVectors(upper, elbow)
    arm.aim(swing, chest)
    // Parallel transport the elbow frame along the forearm. The glove
    // continues that same frame, with a bounded amount of wrist flexion.
    tip.copy(lower).applyQuaternion(swing)
    bend.setFromUnitVectors(tip, ray).multiply(swing)
    fore.aim(bend, swing)
    tip.copy(axis).applyQuaternion(bend)
    normal
      .set(
        -s * (0.62 + 0.14 * clasp - 0.33 * close),
        0.27 + 0.16 * sin(1.4 * t) - 0.81 * reach - 0.96 * slack,
        0.93,
      )
      .normalize()
    if (farewell) {
      ray.set(-s, s > 0 && free ? -0.57 : -0.25, 0.6)
      normal.lerp(ray, enfold).normalize()
    }
    palm.setFromUnitVectors(tip, normal)
    const angle = 2 * Math.acos(min(1, palm.w))
    if (angle > 0.48 + farewell * 0.6)
      palm.identity().slerp(swingTarget.setFromUnitVectors(tip, normal), (0.48 + farewell * 0.6) / angle)
    hand.aim(palm.multiply(bend), bend)
    tie.getWorldPosition(tip)
    thread(tip, i)
  }
}
const chestOrigin = new T.Vector3(0, 1.37, 0.18)
export function apparition(ritual, model, boss, cord) {
  model.updateMatrixWorld(true)
  const head = joint(model, 'Head'),
    bow = new T.Quaternion(),
    euler = new T.Euler()
  const pin = joint(model, 'Spine2').socket(0, 1.378, 0.256)
  const mount = head.socket(0, 1.448, 0.178)
  mount.scale.multiplyScalar(1.065)
  const crown = diadem(mount)
  const jewel = new T.Vector3()
  const left = limb(model, -1),
    right = limb(model, 1)
  const pedestal = new T.Group()
  pedestal.name = 'The elder sister'
  ritual.add(pedestal)
  pedestal.add(model)
  const spine = joint(model, 'Spine2'),
    chest = new T.Quaternion()
  const legs = ['Right', 'Left'].map((side) => [
    joint(model, side + 'UpLeg'),
    joint(model, side + 'Leg'),
    joint(model, side + 'Foot'),
  ])
  const blade = thornBlade(ritual)
  const needle = (boss.sisterTip = new T.Vector3())

  const anchor = new T.Vector3(),
    hue = { value: 0 },
    dissolve = { value: 0 },
    parting = { value: 0 }
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return
    o.frustumCulled = false
    // Retain the painted values. Only the hair and lacquer pick up reflected light.
    o.material = new T.MeshBasicMaterial({
      map: o.material.map,
      side: o.material.side,
      transparent: true,
      forceSinglePass: true,
      depthWrite: true,
    })
    o.renderOrder = 1
    o.material.onBeforeCompile = (shader) => {
      shader.uniforms.lament = hue
      shader.uniforms.dissolve = dissolve
      shader.uniforms.parting = parting
      shader.vertexShader =
        'varying vec4 stagePos; varying vec3 glancing;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
 #include <project_vertex>
 stagePos=vec4((modelMatrix*vec4(transformed,1.)).xyz,position.y);
 glancing=normalize(transformedNormal+vec3(.00001));
 `,
        )
      shader.fragmentShader =
        'varying vec4 stagePos; varying vec3 glancing; uniform float lament,dissolve,parting;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float scallop=.035*sin(3.4*stagePos.x+stagePos.z)+.018*sin(7.6*stagePos.x+stagePos.y)+.021*sin(66.*stagePos.x+18.*stagePos.z);
 float torn=sin(19.*stagePos.z+sin(38.*stagePos.x)+stagePos.y*17.)*.032+sin(49.*stagePos.z+stagePos.y*43.)*.012;
 float boundary=min((stagePos.w+.05*(scallop+torn)-dissolve)*7.,stagePos.y*1.47);
 if(parting>=.998)discard;
 if(boundary<0.)discard;

 
 float rim=pow(max(.00001,1.-abs(normalize(glancing+vec3(.00001)).z)),3.0);
 float dark=1.-smoothstep(.06,.44,outgoingLight.r);

 outgoingLight+=dark*(rim*.054+.008)*mix(vec3(1.,.38,.31),vec3(.63,.41,1.),lament);
 outgoingLight+=dark*(.013+.066*rim)*vec3(1.,.46,.24);
 outgoingLight+=dark*rim*vec3(.52,.151,.086);
 float gild=1.-smoothstep(.0,.12,boundary);
 outgoingLight=mix(vec3(.131,.012,.047),outgoingLight,smoothstep(.02,.26,boundary));
 outgoingLight+=gild*vec3(.96,.53,.39);
 // Let the entire silhouette print onto the glass, then lift it
 // like a translucent feather. No fragment hash or head-first wipe.
 float memory=smoothstep(.024,.52,parting);
 float leave=smoothstep(.19,.93,parting);
 vec3 transient=mix(vec3(.94,.51,.32),vec3(1.27,1.04,.81),lament);
 float silk=.5+.5*cos(stagePos.y*45.+stagePos.z*38.+2.1*sin(8.*stagePos.x+stagePos.y*18.));
 outgoingLight=mix(outgoingLight,transient*(.54+.9*rim+.06*silk),memory);
 outgoingLight+=vec3(.36,.107,.054)*rim*.33;
 diffuseColor.a*=1.-leave;
 #include <opaque_fragment>`,
        )
    }
  })
  let cast, field, weight
  const brooch = (boss.sisterBrooch = new T.Vector3())
  const wrists = (boss.sisterWrists = [new T.Vector3(), new T.Vector3()])
  const end = new T.Vector3()
  function thread(p, i) {
    if (i === 1) brooch.copy(p)
    else wrists[i / 2].copy(p)
    if (i === 0) end.copy(p)
    const m = cast.marks[3 + 2 * i]
    const k =
      (1 - smooth(33.47, 34.74, cast.t)) *
      weight *
      smooth(1.29, 1.63, cast.t) *
      (m?.cut ? 1 - smooth(m.time, m.time + 0.29, cast.t) : 1)
    if (k < 0.001) return
    const x = p.x + field.ox,
      z = p.z + field.oz
    const active = cast.fired === 3 + 2 * i && m?.knot
    const b = active ? smooth(0, 0.49, cast.t - m.start) : 0
    const X = boss.hand.x + field.ox,
      Y = boss.hand.y,
      Z = boss.hand.z + field.oz
    if (m?.cut) {
      // The released thread has two ends. Both retract from the knot to
      // their own sockets rather than reconnecting for a frame on impact.
      const pull = smooth(m.time, m.time + 0.29, cast.t)
      const snap = 1.19 * sin(3.14159 * pull)
      const fx = m.knot.x,
        fz = m.knot.z
      const fy = 0.9 + 0.091 * sin(4 * m.time)
      cord(
        X,
        Y,
        Z,
        fx + (X - fx) * pull,
        fy + (Y - fy) * pull + snap,
        fz + (Z - fz) * pull,
        0.038 * k,
        0,
        true,
      )
      cord(
        x,
        p.y,
        z,
        fx + (x - fx) * pull,
        fy + (p.y - fy) * pull + snap * 0.61,
        fz + (z - fz) * pull,
        0.04 * k,
        0,
        true,
      )
    } else if (b > 0) {
      const u = X + (m.knot.x - X) * b,
        v = Y + (0.9 + 0.091 * sin(4 * cast.t) - Y) * b,
        w = Z + (m.knot.z - Z) * b
      cord(X, Y, Z, u, v, w, 0.031 * k, 0, true)
      cord(u, v, w, x, p.y, z, 0.034 * k, 0, true)
    } else cord(X, Y, Z, x, p.y, z, 0.025 * k, 0, true)
  }
  return (f) => {
    if (!f) {
      blade.visible = pedestal.visible = false
      return
    }
    field = f
    cast = f.cast
    const a = cast,
      t = a.t,
      body = a.sis,
      last = a.marks[a.fired - 1]
    const age = last ? t - last.time : 10
    const free = a.freed === 3
    const panic = last?.cut ? sin(15 * age) * Math.exp(-3 * age) : 0
    const fighter = smooth(2.19, 3.99, t) * (1 - smooth(25.46, 26.98, t))
    const close = smooth(27, 28.63, t) * (1 - smooth(28.8, 29.7, t)) + smooth(31.47, 32.16, t)
    const clasp = smooth(29.32, 32.1, t)
    const part = smooth(32.34, 34.72, t)
    const reach = smooth(0.45, 1.98, t) * (1 - smooth(2.4, 3.72, t))
    const mortal = smooth(32.29, 33.65, t),
      farewell = smooth(33.03, 33.97, t)
    const embrace = smooth(33.86, 34.61, t)
    const cheek = -0.133 * embrace
    weight = smooth(0.07, 0.94, t) * (1 - smooth(34.72, 35.931, t))
    pedestal.visible = weight > 0.001
    blade.visible = fighter > 0.02
    if (!pedestal.visible) return
    hue.value = smooth(10.1, 24.9, t) * (free ? 1 : 1 - smooth(34, 35, t))
    parting.value = smooth(35.01, 35.71, t)
    dissolve.value =
      (1 - (t > 34 ? 1 : weight)) * 2.03 - 0.23 + (1 - fighter) * (1.15 - 0.205 * clasp) * (1 - mortal)
    const size = 20.1 - 18.42 * fighter - 18.98 * mortal
    model.position.set(0, -1.37, -0.18)
    const dist =
      (-10.35 - clasp * 2.45) * (1 - mortal) - mortal * (0.859 - 0.221 * farewell - 0.384 * embrace)
    const h =
      (6.13 + 0.25 * sin(t) + clasp * 1.31) * (1 - mortal) +
      mortal * (1.56 - 0.04 * farewell - 0.038 * embrace + 0.011 * sin(4 * t))
    // The monumental half-figure has to fit between the brooch and
    // the floor before we can see the boots in the shot of both sisters.
    const land = smooth(32.71, 33.26, t)
    pedestal.scale.setScalar(size + (min(size, h / 1.3926) - size) * land)
    const altar = a.apse ?? a.view
    const heading = altar + Math.atan2(sin(body.yaw - altar), cos(body.yaw - altar)) * fighter
    pedestal.position.set(
      (1 - fighter) * dist * sin(altar) + body.x * fighter,
      (1 - fighter) * h + (2.98 + 0.15 * sin(3.32 * t) + body.lift - 0.4 * body.strike) * fighter,
      (1 - fighter) * dist * cos(altar) + body.z * fighter,
    )
    pedestal.position.x += cheek * cos(altar)
    pedestal.position.z -= cheek * sin(altar)
    pedestal.rotation.set(0, heading + 0.147 * embrace, 0.07 * panic, 'YXZ')
    chest.setFromEuler(
      euler.set(
        0.017 + 0.18 * body.lean + 0.12 * embrace,
        0.44 * body.lean - 0.86 * body.strike,
        0.055 * sin(2 * t) - 0.12 * body.strike,
      ),
    )
    spine.aim(chest)
    head.aim(
      bow.setFromEuler(
        euler.set(
          0.21 + 0.053 * sin(2 * t) + 0.12 * panic + part * (free ? -0.11 : 0.16),
          0.098 * sin(t) + (free ? 0.31 : -0.29) * embrace,
          0.09 * sin(0.75 * t) + part * 0.15 - (free ? 0.1 : 0.29) * embrace,
        ),
      ),
      chest,
    )
    for (let i = 0; i < 2; i++) {
      const [hip, knee, foot] = legs[i]
      const k = (i ? 0.18 : 0.47) + body.lean * (i ? -0.21 : 0.3) + 0.06 * sin(2 * t + i)
      hip.aim(bow.setFromEuler(euler.set(-k, 0, i ? 0.055 : -0.055)))
      knee.aim(bow.setFromEuler(euler.set(0.32 + 0.66 * k, 0, 0)))
      foot.aim(bow.setFromEuler(euler.set(0.18, 0, 0)))
    }
    pin.getWorldPosition(anchor)
    thread(anchor, 1)
    left(
      t,
      reach,
      clasp,
      close,
      part,
      free,
      panic,
      thread,
      0,
      fighter,
      body.lean,
      body.strike,
      chest,
      farewell,
    )
    right(
      t,
      reach,
      clasp,
      close,
      part,
      free,
      panic,
      thread,
      2,
      fighter,
      body.lean,
      body.strike,
      chest,
      farewell,
    )
    blade.position.set(end.x + f.ox, end.y, end.z + f.oz)
    blade.scale.setScalar(fighter)
    blade.rotation.set(
      0.45 - 1.37 * body.lean + 0.71 * body.strike,
      heading - 0.76 - 1.1 * body.lean + 2.41 * body.strike,
      0.22,
      'YXZ',
    )
    // Gravity takes the diadem when there is no longer a head below it.
    // Use the inverse socket so the descent is independent of the head tilt.
    const fall = smooth(35.245, 35.73, t)
    const shrink = 1 - 0.45 * fall - 0.55 * smooth(35.819, 35.93, t)
    crown.scale.setScalar(unit * shrink)
    crown.position.set(0, 0, 0)
    crown.rotation.set(fall * 0.37, fall * 0.51, -0.26 * fall)
    if (fall) {
      jewel.set(-0.344 * sin(altar) - f.ox, 1.193, -0.344 * cos(altar) - f.oz)
      mount.worldToLocal(jewel)
      crown.position.lerp(jewel, fall)
    }
    if (blade.visible) blade.localToWorld(needle.set(0.16, 0, 2.88))
  }
}
// An ivory execution needle drawn out of the wrist thread.
function thornBlade(root) {
  const b = atelier()
  for (const s of [-1, 1]) {
    b.shape(
      surface(20, 3, (u, v) => [
        s * (1 - v) * (0.092 + 0.048 * Math.exp(-18 * u)) * (1 - u ** 5) + 0.16 * u * u,
        v * 0.046,
        0.27 + 2.61 * u,
      ]),
      s > 0 ? 0xffebcf : 0xb18d97,
    )
    b.stem(
      [
        [0, 0, 0.3],
        [s * 0.36, 0, 0.11],
        [s * 0.31, 0, 0.35],
        [s * 0.15, 0, 0.62],
      ],
      0.051,
      0xebaf58,
    )
  }
  b.stem(
    [
      [0, 0, -0.43],
      [0, 0, 0.3],
    ],
    0.046,
    0x65182b,
    1,
  )
  b.gem(0, 0, -0.39, 0.085, 0.103, 0xf4c885)
  b.gem(0, 0.055, 0.24, 0.1, 0.083, 0xd82243)
  return mesh(b.finish(), porcelain(), root)
}
