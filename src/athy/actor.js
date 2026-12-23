import { defeat, drape, stain } from './defeat'
import { footwork } from './footwork'
import { fencing } from './fencing'
import { launchTime } from './duel'
import * as T from 'three'
import { smooth as s } from '../combat'
const { sin, cos, exp, max } = Math
export const gate = (t, a, b, c, d) => s(a, b, t) - s(c, d, t)
export function accent(a) {
  let hit = 0
  if (a) for (const beat of a.beats) if (a.t >= beat) hit = max(hit, exp((beat - a.t) * 6))
  return hit
}
// Articulate in bind axes. Negative shoulder pitch brings the sleeve forward,
// clear of both the train and the locks welded behind it on this remesh.
export function princess(scene, model, touch) {
  const root = new T.Group(),
    body = model.scene,
    mesh = body.getObjectByProperty('isSkinnedMesh', true)
  scene.add(root)
  root.add(body)
  root.name = 'Princess'
  body.scale.setScalar(1.15)
  body.position.y = 0.951087415 * 1.15
  const bones = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
  mesh.frustumCulled = false
  mesh.castShadow = false
  let hands
  body.traverse((o) => {
    if (o.isSkinnedMesh && o.material.name === 'Porcelain') hands = o
  })
  hands.frustumCulled = false
  hands.material.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'varying vec3 palmN;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n palmN=transformedNormal;',
      )
    sh.fragmentShader =
      'varying vec3 palmN;\n' +
      sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 n=normalize(palmN+vec3(1e-5));
    float l=dot(n,vec3(-.43,.71,.55));
    vec3 shade=mix(vec3(.59,.41,.49),vec3(.97,.93,.95),smoothstep(-.41,.39,l));
    outgoingLight=diffuseColor.rgb*shade+.09*max(l-.52,0.);
    #include <opaque_fragment>`,
      )
  }
  hands.material.customProgramCacheKey = () => 'pearl-manicure'
  const fingers = ['Left', 'Right'].map((side) =>
    ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'].map((digit) =>
      [1, 2, 3].map((j) => bones[side + digit + j]),
    ),
  )
  const sword = fencing(bones, fingers[1])
  function gesture(i, side, grip, spread, point, beat) {
    for (let d = 0; d < 5; d++) {
      const j = fingers[i][d],
        thumb = d === 4
      const curl = thumb
        ? grip * 0.52 + beat * 0.14
        : (0.12 + 0.052 * d + grip * (0.9 - 0.061 * d) + beat * 0.13) * (d === 0 ? 1 - point * 0.89 : 1)
      const fan = thumb ? 0.062 - 0.39 * grip : 0.02 * (d - 1.5) + spread * (d - 1.48) * 0.045
      joint(j[0], thumb ? side * 0.36 : 0, side * fan, -side * curl * 0.98, 'ZYX')
      joint(j[1], 0, thumb ? side * grip * 0.37 : 0, -side * curl * 1.19)
      joint(j[2], 0, 0, -side * curl * 0.53)
    }
  }
  // Both levels share the vertex and weight buffers. Only the index changes.
  const hi = mesh.geometry.index,
    far = model.farIndex,
    handHi = hands.geometry.index,
    handFar = model.farHandIndex ?? handHi
  const map = mesh.material.map
  map.anisotropy = 8
  const wind = { value: new T.Vector2() },
    skirt = { value: new T.Vector2() },
    rim = { value: 0 },
    glow = { value: 0 },
    dusk = { value: 0 }
  // Leave the authored facial colour alone. Apply light response below
  // the jaw and a Fresnel only at the silhouette of the hair and gown.
  const mat = mesh.material
  const pivot = (joint) => {
    const index = mesh.skeleton.bones.indexOf(joint)
    return new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[index].clone().invert())
  }
  const sleeveTurn = { value: 0 }
  const leftKnee = pivot(bones.LeftLeg),
    rightKnee = pivot(bones.RightLeg)
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      pageAge: ending.age,
      trainFrame: ending.trainFrame,
      sleeveTurn,
      sleeveAxis: { value: forearm },
      sleeveStart: { value: pivot(bones.LeftForeArm) },
      atRim: rim,
      atHit: glow,
      atDusk: dusk,
      trainWind: wind,
      skirtReach: skirt,
      leftKnee: { value: leftKnee },
      rightKnee: { value: rightKnee },
      leftBend: { value: bones.LeftLeg.quaternion },
      rightBend: { value: bones.RightLeg.quaternion },
    })
    sh.vertexShader =
      'varying vec3 bindPos,eyeDir,nView; uniform vec2 trainWind,skirtReach;\n' +
      'uniform vec3 leftKnee,rightKnee; uniform vec4 leftBend,rightBend;\n' +
      `uniform mat4 trainFrame; uniform float pageAge, sleeveTurn; uniform vec3 sleeveAxis, sleeveStart;
       vec3 drape(vec3 v) {
         if (sleeveTurn<=.0 || position.x<.294 || (skinIndex.x!=10. && skinIndex.x!=9. && skinIndex.x!=11.)) return v;
         float a=sleeveTurn*smoothstep(.294,.400,position.x);
         return v*cos(a)+cross(sleeveAxis,v)*sin(a)+sleeveAxis*dot(sleeveAxis,v)*(1.-cos(a));
       }
      ` +
      sh.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n bindPos=position; objectNormal=drape(objectNormal);',
        )
        .replace(
          '#include <skinning_vertex>',
          `
          // Only the arm turns inside the loose bell when a palm faces up.
          if(sleeveTurn>0. && position.x>.294) transformed=sleeveStart+drape(transformed-sleeveStart);
          // Linear skinning shrinks the radius perpendicular to a hinge by
          // sqrt(1 - 4*w0*w1*sin(angle/2)^2). Undo just this contraction.
          // The quaternion vector gives the hinge times sin(angle/2).
          float joint=min(skinIndex.x,skinIndex.y);
          if ((joint==16. || joint==20.) && max(skinIndex.x,skinIndex.y)==joint+1.
              && skinWeight.y>0. && skinWeight.z==0.) {
            vec3 v=joint == 16.0 ? leftBend.xyz : rightBend.xyz;
            vec3 offset=position-(joint == 16.0 ? leftKnee : rightKnee);
            float blend=4.*skinWeight.x*skinWeight.y;
            float radius=sqrt(max(1.-blend*dot(v,v),.01));
            transformed+=cross(cross(v,offset),v)*(blend/(radius*(1.+radius)));
          }
          #include <skinning_vertex>
          // Only the outer train catches the pressure wave. The stockings
          // use the leg rig and stay clear of this secondary deformation.
          float hem=smoothstep(.06,.82,-position.y)*
            max(smoothstep(.14,.36,abs(position.x)),1.-smoothstep(-.14,.008,position.z));
          float wind=hem*trainWind.x;
          float wave=sin(17.*position.x+8.*position.y+trainWind.y*9.);
          transformed.z-=wind*(.23+.067*wave);
          transformed.y+=wind*(.24+.059*wave);
          transformed.x+=wind*.047*sin(position.y*7.+trainWind.y*6.);
          // Drape the front flounces over each knee. In the bind mesh
          // the stockings sit behind z=.174 and the shoes below y=-.71.
          float lace=smoothstep(.174,.195,position.z)*smoothstep(-.096,.226,-position.y)*
            (1.-smoothstep(.48,.7,-position.y))*(1.-smoothstep(.17,.38,abs(position.x)));
          float reach=mix(skirtReach.y,skirtReach.x,smoothstep(-.125,.125,position.x));
          transformed+=lace*reach*vec3(2.8*position.x,.21,.68);
          ${drape}
        `,
        )
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n eyeDir=-mvPosition.xyz; nView=transformedNormal;',
        )
    sh.fragmentShader =
      'varying vec3 bindPos,eyeDir,nView; uniform float atRim,atHit,atDusk,pageAge;\n' +
      sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
  vec3 n=normalize(nView+vec3(.00001)),v=normalize(eyeDir+vec3(.00001));
  float edge=1.-smoothstep(.04,.42,dot(v,n));
  float mask=1.-smoothstep(.52,.59,bindPos.y)*(1.-smoothstep(.085,.116,abs(bindPos.x)))*smoothstep(.07,.112,bindPos.z);
  vec3 shade=mix(vec3(.69,.64,.79),vec3(1.02,.98,.95),smoothstep(-.26,.14,n.y-.35*n.x));
  shade*=mix(vec3(1.),vec3(.75,.79,.97),atDusk);
  // The atlas includes a stray contour across the inner thighs. Restrict
  // its colour correction to that skin patch, clear of the stocking trim.
  vec3 base=diffuseColor.rgb;
  if (abs(bindPos.x)<.105 && bindPos.y>-.18 && bindPos.y<-.012 && bindPos.z>.065 && bindPos.z<.174) {
    vec3 skin=vec3(.695,.367,.379)-bindPos.y*vec3(.77,.674,.55)
      +(bindPos.z-.09)*vec3(.546,.89,.813);
    float fade=smoothstep(-.18,-.153,bindPos.y)*(1.-smoothstep(-.035,-.012,bindPos.y))
      *smoothstep(.065,.091,bindPos.z)*(1.-smoothstep(.078,.105,abs(bindPos.x)));
    base=mix(base,skin,fade);
  }
  outgoingLight=mix(base,base*shade + edge*(vec3(.24,.15,.056)+atRim*vec3(.64,1.29,1.8)) + vec3(.87,.33,.1)*atHit,mask);
  ${stain}
  #include <opaque_fragment>`,
      )
  }
  mat.customProgramCacheKey = () => 'winter-portrait'
  const focus = new T.Vector3(),
    left = new T.Vector3(),
    right = new T.Vector3()
  const q = new T.Quaternion(),
    e = new T.Euler(),
    spine = bones.Spine.position.clone()
  let lastField,
    k = 1
  function joint(b, x, y, z, order = 'XYZ') {
    q.setFromEuler(e.set(x, y, z, order))
    b.quaternion.slerp(q, k)
  }
  // Spread supination between shoulder and forearm when she shows the toy.
  // Use the actual sloped bind bones as axes so rolling never moves a joint.
  const humerus = bones.LeftForeArm.position.clone().normalize()
  const forearm = bones.LeftHand.position.clone().normalize()
  const axial = new T.Quaternion()
  const base = bones.Hips.position.clone()
  const stepFeet = footwork(bones, skirt.value)
  const ending = defeat(root, body, mesh, bones, base, spine, touch)
  let follow = 0,
    velocity = 0,
    trail = 0,
    lastYaw = 0,
    yawSpeed = 0,
    lastJump = 0,
    lastStride = 0,
    lastClock = 0
  function pose(f, cam, dt, dark) {
    const a = f.cast,
      t = a?.t || 0,
      id = a?.id,
      clock = f.clock,
      fp = f.flightPlan
    if (f.state === 'won') {
      k = 1
      ending.pose(f, gesture)
      hands.geometry.setIndex(handHi)
      root.updateMatrixWorld(true)
      focus.setFromMatrixPosition(ending.neck.matrixWorld)
      wind.value.set(0, 0)
      skirt.value.set(0, 0)
      sleeveTurn.value = 0
      rim.value = dusk.value = 0
      glow.value = 0.36 * exp(-14 * f.result)
      lastField = null
      lastJump = lastStride = 0
      return
    }
    ending.reset()
    const fresh = f !== lastField
    if (!fresh && f.state === 'duel') dt = Math.min(dt, Math.max(0, clock - lastClock))
    lastClock = clock
    const idle = sin(2.17 * clock),
      breath = sin(2.17 * clock - 0.61)
    const invite = f.state === 'ready' ? 1 : f.state === 'intro' ? 1 - s(1.23, 2.27, f.intro) : 0
    const bow = f.state === 'intro' ? gate(f.intro, 2.47, 3.63, 4.04, 5.21) : 0
    const stagger = f.open ? gate(2.75 - f.open, 0, 0.24, 1.9, 2.73) : 0
    const flinch = exp(-9 * (clock - f.hitAt)) * (a?.ultimate ? 0.12 : 1)
    const u = fp ? fp.t / fp.span : 0,
      leap = fp ? sin(Math.PI * s(0.19, 0.84, u)) : 0
    const turn = fp ? fp.sign * leap : 0
    const fold = fp ? gate(u, 0.015, 0.165, 0.19, 0.37) + gate(u, 0.67, 0.82, 0.83, 0.997) * 1.3 : 0
    const palace = id === 'palace',
      blade = id === 'verdict',
      foil = id === 'foil',
      rose = id === 'rose',
      well = id === 'well',
      silk = id === 'moth',
      swan = id === 'swan',
      waltz = id === 'waltz'
    const G = (l, b, c, r) => gate(t, l, b, c, r)
    let load = 0,
      strike = 0,
      recoil = 0,
      which = 0
    if (a)
      for (let j = 0; j < a.beats.length; j++) {
        const b = a.beats[j],
          d = t - b
        if (foil && j === 2) continue
        const pull = gate(d, foil ? -0.58 : -0.74, -0.24, -0.163, -0.022)
        const release = gate(d, -0.18, -0.026, 0.049, 0.29)
        const back = gate(d, 0.023, 0.173, 0.184, 0.49)
        load += pull
        strike += release
        recoil += back
        which += (j % 2 ? -1 : 1) * (pull - release - 0.42 * back)
      }
    // The sword leads the glide. Keep the pelvis high until the leading
    // heel touches down, then absorb the landing before the return pivot.
    const landing = !fresh && !foil && lastJump > 0.00001
    const guard = foil ? G(0, 0.37, 4.1, 4.59) : 0
    const hold = foil ? G(0, 0.21, 4.15, 4.57) : 0
    const cutTime = foil ? t - a.beats[2] : -1
    // Shift the weight first, then turn the shoulders, then release the point.
    // Stay committed across the body until the blade has faded.
    const windup = gate(cutTime, -0.65, -0.24, -0.165, 0.033)
    const finish = gate(cutTime, -0.165, 0.033, 0.46, 0.89)
    const swing = windup - finish
    let thrust = 0,
      gather = 0,
      jump = 0,
      // Step into the final cut during wind-up and keep the heel down
      // through the follow-through. It needs less reach than the thrusts.
      stride = 0.54 * gate(cutTime, -0.63, -0.4, 0.46, 0.72),
      brace = 0,
      recover = 0,
      returnStep = 0
    if (foil) {
      for (let j = 0; j < 2; j++) {
        const d = t - a.beats[j]
        gather += gate(d, -0.79, -0.48, -0.399, -0.245)
        thrust += gate(d, -0.424, -0.256, 0.014, 0.32)
        jump += sin(Math.PI * s(-launchTime, 0, d))
        // Open the stride on the way out. Keep both feet in place while
        // the weight settles, then recover the point before turning.
        stride += gate(d, -launchTime, -0.16, 0.043, 0.23)
        brace += gate(d, -0.175, 0.025, 0.052, 0.16)
        recover += gate(d, 0.043, 0.137, 0.205, 0.445)
        returnStep += gate(d, 0.084, 0.31, 0.48, 0.76)
      }
    }
    // A poise break can cancel the cast at the apex of either thrust.
    // Finish the descent over the same half-beat as a normal landing.
    if (landing) {
      jump = max(0, lastJump - (2 * dt) / launchTime)
      stride = lastStride
    }
    lastJump = jump
    lastStride = stride
    // Wind the toy close to the chest, then follow its flight with the eyes.
    // The three returning notes play the shoulder lead in reverse.
    const cradle = swan
      ? G(0, 0.64, 1.26, 1.93) + G(14.62, 15.54, 16.28, 17.27)
      : waltz
        ? G(0, 0.46, 0.63, 1.25)
        : 0
    const spreadWing = swan ? G(1.19, 2.16, 3.06, 4.07) + G(7.78, 8.78, 9.19, 10.12) : 0
    const unwind = swan ? G(7.81, 8.58, 9.07, 9.83) : waltz ? G(2.71, 3.08, 3.21, 3.64) : 0
    const gathering = swan ? G(12.49, 13.66, 14.03, 14.27) : 0
    const downbeat = swan ? G(14.07, 14.24, 14.48, 15.36) : 0
    const opening = a?.ultimate && !swan ? G(0.02, 0.83, 1.28, 2.2) : 0
    const embrace = palace ? G(1.04, 2.45, 3.59, 4.82) : blade ? G(0.94, 2.24, 3.57, 4.34) : spreadWing
    const vow = palace ? G(12.99, 14.32, 15.06, 15.34) : blade ? G(13.36, 14.45, 16.76, 17.14) : gathering
    const burst = palace ? G(15.09, 15.36, 16.22, 17.6) : blade ? G(16.86, 17.21, 18.08, 20.29) : downbeat
    const hover = Math.min(1, embrace + vow + burst)
    const direct = palace ? G(3.9, 4.81, 12.64, 13.7) : 0
    const spell = a ? pointLight(t, a) : 0
    const pull = well ? G(0.04, 0.95, 3.8, 4.49) : 0
    if (swan) {
      which *= 1 - 2 * s(7.94, 8.31, t)
      const finish = 1 - G(12.52, 13.28, 14.55, 15.25)
      load *= finish
      strike *= finish
      recoil *= finish
    }
    const weight =
      (1 - invite) *
      ((foil ? 0.012 : 0.023) * which +
        0.032 * turn +
        0.026 * gather -
        0.014 * thrust +
        0.017 * trail +
        0.026 * swing)
    const lean =
      0.09 * cradle +
      0.35 * bow +
      0.34 * stagger +
      0.14 * fold -
      0.105 * leap -
      0.1 * embrace -
      0.17 * vow +
      0.14 * burst -
      0.15 * flinch +
      0.34 * thrust +
      0.14 * gather +
      0.068 * guard -
      0.08 * windup +
      0.15 * finish -
      0.12 * load +
      (foil ? 0.046 : 0.144) * strike +
      0.06 * recoil
    const twist =
      0.073 * breath +
      0.16 * invite +
      0.27 * cradle -
      0.53 * unwind +
      0.32 * turn +
      (foil ? 0 : 0.21) * which +
      0.12 * direct * which +
      (foil
        ? -0.77 * windup +
          0.63 * finish +
          0.42 * thrust -
          0.51 * gather +
          0.13 * guard -
          0.37 * returnStep
        : 0)
    if (fresh) {
      follow = velocity = trail = 0
      root.position.y = 0
    }
    lastField = f
    // A pose reset can also set a new heading on the same field. Never
    // drag the previous pair of world anchors through a discontinuity.
    const replant = fresh || Math.cos(f.yaw - lastYaw) < 0.8
    if (replant) yawSpeed = 0
    else if (dt > 0) yawSpeed = sin(f.yaw - lastYaw) / dt
    lastYaw = f.yaw

    const gust =
      0.56 * leap +
      0.21 * strike +
      0.63 * thrust +
      0.69 * gate(cutTime, -0.15, 0.02, 0.1, 0.44) +
      0.4 * vow +
      0.46 * burst +
      0.23 * embrace +
      0.17 * pull
    // Critically damped hair and train, driven by change of direction and release.
    for (let h = Math.min(dt, 0.15); h > 0; h -= 0.008) {
      const sub = Math.min(0.008, h)
      velocity += ((gust - follow) * 126 - velocity * 14) * sub
      follow += velocity * sub
      trail += (Math.tanh(yawSpeed * 0.23) - trail) * (1 - exp(-sub * 8))
    }
    k = fresh ? 1 : 1 - exp(-dt * (foil ? 32 : 20))
    const h =
      leap * Math.min(1.32, 0.29 + Math.hypot(fp?.dx || 0, fp?.dz || 0) * 0.098) +
      embrace * 0.6 +
      vow * 0.86 +
      burst * 0.42
    if (fp || foil || jump) root.position.y = fp ? h : 0.112 * jump
    else root.position.y += (h - root.position.y) * k
    const settling = Math.abs(trail)
    // The knee solver already accounts for the height of a lifted heel.
    // Blend overlapping weight shifts so they don't add up to a squat.
    const crouch =
      (1 - max(leap, jump, hover)) *
      (0.009 * guard +
        max(
          0.014 * bow,
          0.016 * fold,
          0.018 * stagger,
          0.009 * load,
          0.007 * settling,
          0.012 * gather,
          0.014 * brace,
          0.009 * finish,
          0.011 * recoil,
        ))
    root.rotation.y =
      f.yaw +
      0.36 * turn -
      (foil ? 0 : 0.08) * which -
      (0.18 + 0.47 * recover) * trail * s(0.009, 0.12, settling)
    root.visible = !cam.reverseAngle
    const hip = bones.Hips.position
    hip.x += (base.x + weight - hip.x) * k
    hip.y += (base.y - crouch - hip.y) * k
    hip.z +=
      (base.z +
        0.037 * thrust -
        0.058 * recover -
        0.022 * load -
        0.023 * gather -
        0.025 * windup +
        0.041 * finish -
        hip.z) *
      k
    const rest =
      !fp &&
      !jump &&
      !hover &&
      !guard &&
      !bow &&
      !stagger &&
      !load &&
      !strike &&
      !recoil &&
      Math.abs(yawSpeed) < 0.001 &&
      settling < 0.009 &&
      hip.distanceToSquared(base) < 1e-7
    if (rest) hip.copy(base)
    stepFeet(
      dt,
      root.rotation.y,
      yawSpeed,
      replant,
      rest,
      landing ? 1 : guard,
      stride,
      recover,
      jump,
      leap,
      fp?.sign ?? (blade ? -1 : 1),
      hover,
      foil && cutTime > 0.43,
    )
    bones.Spine.position.y += (spine.y + 0.007 * idle - bones.Spine.position.y) * k
    joint(bones.Spine, lean * 0.45, 0.27 * twist, -weight * 0.88)
    joint(bones.Spine1, lean * 0.31, 0.41 * twist, -weight * 0.67)
    joint(bones.Spine2, lean * 0.24, 0.32 * twist, 0.08 * flinch + 0.066 * which)
    joint(bones.Neck, 0.013 + 0.12 * stagger - 0.084 * vow, -0.36 * twist + 0.18 * trail, 0.023 * idle)
    joint(
      bones.Head,
      0.03 * idle +
        0.135 * cradle +
        0.18 * bow +
        0.13 * stagger -
        0.09 * embrace +
        0.13 * opening -
        0.16 * vow -
        0.31 * thrust -
        0.09 * guard +
        0.08 * recoil,
      0.36 * cradle - 0.55 * twist + 0.27 * trail - 0.17 * turn + 0.07 * sin(1.28 * clock) - 0.12 * which,
      -0.095 * cradle - 0.086 * invite + 0.082 * which - 0.137 * stagger,
    )
    joint(
      bones.Train,
      0.017 * sin(2.38 * clock) + 0.27 * follow - 0.015 * fold,
      -0.19 * trail + 0.046 * sin(1.65 * clock - 0.43) + 0.095 * follow,
      0.025 * breath - 0.28 * weight,
    )
    if (rest && Math.abs(follow) < 0.002) bones.Train.quaternion.identity()
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1,
        l = !i
      const present = l ? invite : opening
      const wind = side * which
      const lead = foil ? (i ? 1 : -0.35) : rose ? (i ? 0.61 : 0.84) : silk ? 1 : well ? 0.81 : 0.64
      const cast = spell * (0.42 * lead + 0.38 * load + 0.66 * strike + 0.24 * recoil)
      const reachUp = embrace * (l ? 0.83 : 1.25) + vow * (l ? 1.28 : 1.39) + burst * 0.59
      const raise =
        0.45 * leap +
        0.165 * bow +
        cast +
        0.187 * present +
        reachUp +
        0.22 * turn * side +
        0.09 * wind +
        0.26 * direct * side * which
      let down = 1.065 + 0.051 * cos(clock * 2.2 + side) - raise - 0.21 * pull
      let front =
        0.34 -
        0.52 * present +
        0.19 * fold +
        lead * (0.34 * load + 0.58 * strike) +
        0.19 * pull +
        0.085 * opening -
        0.26 * embrace -
        0.25 * burst
      // Bind +Z runs along the thumbs. Flex toward it, keeping the elbow
      // outside the wrist. A large Z swing here bends toward the little
      // finger and makes a lowered arm look broken from the front.
      let elbow =
        0.29 +
        0.039 * breath +
        1.01 * present +
        0.54 * load +
        0.16 * recoil +
        0.19 * leap +
        0.16 * fold +
        0.16 * pull -
        0.18 * strike
      let lift =
        0.018 +
        0.14 * present +
        0.26 * load +
        0.075 * stagger +
        0.28 * pull +
        0.12 * embrace +
        0.062 * recoil
      if (foil) {
        const mix = (a, b) => a + (b - a) * guard
        if (i) {
          down = mix(
            down,
            0.54 + 0.39 * gather - 0.81 * thrust - 0.31 * windup - 0.54 * finish + 0.17 * returnStep,
          )
          front = mix(front, 0.96 + 0.12 * gather - 0.4 * thrust - 0.48 * windup + 0.31 * finish)
        } else {
          down = mix(down, 0.71 - 0.31 * gather - 0.65 * thrust - 0.22 * returnStep - 0.45 * finish)
          front = mix(front, 0.36 + 0.49 * gather - thrust + 0.24 * windup - 0.58 * finish)
          elbow = mix(elbow, 0.52 + 0.33 * gather - 0.43 * thrust)
          lift = mix(lift, 0.17 + 0.13 * gather - 0.13 * thrust)
        }
      }
      if (swan || waltz) {
        // Lead with the left forearm. Let the right hand lag by a few
        // frames as the fingers turn the key and then release it.
        const k = l ? cradle : waltz ? G(0.08, 0.46, 0.67, 1.12) : G(0.11, 0.78, 1.13, 1.69)
        down += ((l ? 0.72 : 0.66) - down) * k
        front += ((l ? 0.24 : 0.8) - front) * k
        elbow += ((l ? 1.41 : 1.34) - elbow) * k
        lift += ((l ? 0.36 : 0.49) - lift) * k
        front += 0.31 * unwind * side
        down -= 0.19 * spreadWing * side
        if (waltz) {
          down += 0.19 * wind
          front += 0.12 * strike
        }
      }
      if (l && cradle) {
        axial.setFromAxisAngle(humerus, -1.06 * cradle)
        q.setFromEuler(e.set(0, -front, -down, 'YZX')).multiply(axial)
        bones.LeftArm.quaternion.slerp(q, k)
      } else joint(l ? bones.LeftArm : bones.RightArm, 0, -side * front, -side * down, 'YZX')
      const blend = k
      if (i && foil) k = 1
      if (!i || hold < 1) {
        const roll =
          0.11 -
          0.59 * present +
          0.24 * cast +
          0.32 * vow -
          (l ? 1.24 : 0.11 + 0.33 * sin(t * 8)) * cradle
        if (l && (cradle || invite)) {
          q.setFromEuler(e.set(roll, -elbow, lift, 'YZX'))
          if (cradle) q.premultiply(axial.invert())
          q.multiply(axial.setFromAxisAngle(forearm, -1.28 * cradle - 1.61 * invite))
          bones.LeftForeArm.quaternion.slerp(q, k)
        } else
          joint(
            l ? bones.LeftForeArm : bones.RightForeArm,
            side * roll,
            -side * elbow,
            side * lift,
            'YZX',
          )
        joint(
          l ? bones.LeftHand : bones.RightHand,
          side *
            (0.04 * cos(clock * 2) - 0.09 * present - (l ? 0.18 : 0) * cradle + 0.08 * cast + 0.14 * vow),
          side * (0.05 + 0.12 * load - 0.086 * strike + 0.053 * present),
          side * (0.041 * idle - 0.045 * present - 0.15 * strike + 0.11 * load + 0.092 * leap),
        )
        gesture(
          i,
          side,
          0.09 +
            (l ? -0.084 : 0.39) * cradle +
            0.22 * fold +
            0.49 * load +
            0.28 * pull +
            0.19 * opening +
            0.065 * recoil,
          -0.73 + 0.41 * strike + 0.4 * embrace,
          rose ? cast * 0.94 : (l ? 0 : 0.84 * cradle) + 0.17 * present + 0.24 * strike,
          0.23 * idle,
        )
      }
      if (i && foil) sword.pose(hold, gather, thrust, returnStep, cutTime)
      k = blend
      joint(
        l ? bones.LeftCurl : bones.RightCurl,
        0.038 * sin(clock * 2.11 + side) +
          (foil ? 0.215 : 0.31) * follow -
          0.012 * velocity -
          0.53 * lean,
        -0.54 * twist - 0.19 * trail,
        side * (0.034 * sin(clock * 2.67 - 0.36 * side) + follow * (foil ? 0.15 : 0.23)),
      )
      joint(
        l ? bones.LeftDrop : bones.RightDrop,
        -lean + 0.09 * sin(clock * 3 + side) + 0.42 * follow,
        0,
        0.082 * sin(clock * 3.52 + 0.21 * side) + 0.24 * trail,
      )
    }
    root.updateMatrixWorld(true)
    focus.set(0, 0.042, 0.091).applyMatrix4(bones.Head.matrixWorld)
    left.set(0.106, -0.015, 0).applyMatrix4(bones.LeftHand.matrixWorld)
    if (foil) right.setFromMatrixPosition(sword.grip.matrixWorld)
    else right.set(-0.088, -0.021, 0).applyMatrix4(bones.RightHand.matrixWorld)
    wind.value.set(0.51 * follow + 0.78 * jump + 0.24 * leap + 0.26 * Math.abs(trail), clock)
    sleeveTurn.value += (2.49 * cradle + 1.58 * invite - sleeveTurn.value) * k
    if (sleeveTurn.value < 0.0001) sleeveTurn.value = 0
    rim.value = 0.29 * cradle + follow + 0.15 * spell + 0.12 * leap
    glow.value = flinch * 0.47
    dusk.value = dark
  }
  function pointLight(t, a) {
    return a ? s(0, 0.42, t) * (1 - s(a.length - 0.5, a.length, t)) : 0
  }
  function lod(c, h) {
    if (ending.age.value > -1) return
    const px =
      (2.19 * h) / (2 * Math.tan((c.fov * Math.PI) / 360) * max(0.1, c.position.distanceTo(focus)))
    if (mesh.geometry.index === hi && px < 219) {
      mesh.geometry.setIndex(far)
      hands.geometry.setIndex(handFar)
    } else if (mesh.geometry.index === far && px > 280) {
      mesh.geometry.setIndex(hi)
      hands.geometry.setIndex(handHi)
    }
  }
  return {
    root,
    focus,
    left,
    right,
    head: ending.head,
    grip: sword.grip,
    pose,
    lod,
    mesh,
    dispose() {
      ending.dispose()
      hands.geometry.dispose()
      hands.material.dispose()
      mesh.geometry.dispose()
      mesh.skeleton.dispose()
      map.dispose()
      mat.dispose()
    },
  }
}
