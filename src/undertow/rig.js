import * as T from 'three'
import { readActions } from '../skymeasure/rig.js'
import { ease } from './moves.js'
import { corsairStride } from '../gait.js'
import { support } from './support.js'

export function makeUndertow(asset, buffer, ctrl, nodes, twin, skin) {
  const { select, rotation, scalar, bones } = readActions(buffer)
  const blade = asset.scene.getObjectByName('Siren')
  const gun = asset.scene.getObjectByName('Matchlock')
  const anchor = asset.scene.getObjectByName('Leviathan')
  const right = twin.right.socket,
    left = twin.left.socket
  right.add(blade)
  left.add(gun)
  ctrl.add(anchor)
  const original = blade.material
  const steel = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.25,
    roughness: 0.33,
    side: T.DoubleSide,
  })
  const power = { value: 0 },
    reel = { value: 0 },
    shatter = { value: 0 }
  // Keep a common shader program for the three props. The core blast eats
  // outwards through the metal, anchored in the flukes' local coordinates.
  for (const o of [blade, gun, anchor]) {
    const count = o.geometry.attributes.position.count
    o.geometry.setAttribute(
      'isAnchor',
      new T.BufferAttribute(new Uint8Array(count).fill(o === anchor ? 1 : 0), 1),
    )
  }
  steel.onBeforeCompile = (shader) => {
    shader.uniforms.ember = power
    shader.uniforms.reel = reel
    shader.uniforms.shatter = shatter
    shader.vertexShader =
      'attribute float isAnchor; varying vec4 iron;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      iron=vec4(position,isAnchor);`,
      )
    shader.fragmentShader =
      'uniform float ember,shatter,reel; varying vec4 iron;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // Respect the material indices exported as flat vertex colours.
      vec3 raw = vColor.rgb;
      float brass=step(.39,raw.g)*step(.93,raw.r)*(1.-step(.5,raw.b));
      float goldWire=step(.72,raw.r)*(1.-step(.77,raw.r))*step(.35,raw.g);
      float pale=step(.79,raw.b)*step(.74,raw.g);
      float gem=step(.8,raw.r)*(1.-step(.21,raw.g));
      float tracer=step(.76,raw.b)*(1.-step(.61,raw.g));
      float violet=step(.33,raw.b)*(1.-step(.54,raw.b));
      float fluke=iron.w;
      float cut=smoothstep(110.,132.,reel)-smoothstep(135.,150.,reel);
      float dive=smoothstep(135.,158.,reel)-smoothstep(165.,196.,reel);
      float fuse=smoothstep(174.,201.,reel)-smoothstep(205.,217.,reel);
      float warm=max(fuse,dive);
      vec3 eyeDir=normalize(vViewPosition+vec3(.00001));
      float rim=1.-clamp(dot(normal,eyeDir),0.,1.);
      vec3 refl=reflect(-eyeDir,normal);
      float y=refl.y+.059*sin(iron.y*5.+iron.x*2.8);
      float silver=.11+.73*smoothstep(-.12,.69,y)+.43*smoothstep(.73,.76,y);
      float sun=1.-smoothstep(.04,.19,abs(refl.x-.38*y-.24));
      float cloud=1.-smoothstep(.008,.074,abs(y+.18*refl.x-.34));
      float light=pow(max(.0001,rim),4.2);
      float sweep=1.-smoothstep(.01,.14,abs(y-.41*sin(reel*.057)-.39));
      vec3 gleam=vec3(.56,.78,1.15)*(cloud*.64+sun*.34+.59*light+.23*sweep);
      vec3 finish=vec3(.009,.009,.028)+vec3(.037,.053,.097)*silver+gleam*.24;
      finish+=vec3(.041,.02,.078)*violet;
      vec3 highlight=mix(vec3(.282,.127,.049),vec3(.142,.147,.23),fluke);
      highlight*=.24+silver*(.81+raw.g*.61);
      highlight+=mix(vec3(.93,.688,.346),vec3(.49,.64,.98),fluke)*(sun*.49+cloud*.58+sweep*.47+light*.93);
      finish=mix(finish,highlight,brass);
      finish=mix(finish,vec3(.68,.318,.062)*(.61+silver)+gleam*.81,goldWire);
      finish=mix(finish,vec3(.17,.211,.337)+gleam+silver*vec3(.58,.68,.78),pale);
      float lineLight=mix(.21+ember*.27+cut, .034+.64*dive+1.1*fuse,fluke);
      finish=mix(finish,vec3(.31,.109,1.)*lineLight+gleam*.36,tracer);
      float vein=sin(iron.y*3.46+iron.x*2.73+iron.z*2.87);
      vec3 jewel=mix(vec3(.045,.014,.145),vec3(.326,.054,.55),silver*.67+.26*vein);
      jewel+=gleam*.36+vec3(.55,.12,1.)*pow(max(.0001,rim),2.7);
      // The star is cut into the gem. Two reflections slide across its
      // facets on the lift, so the core remains legible in backlight.
      if(gem>.5){
        vec2 ctr=fluke>.5 ? vec2(0.,iron.y>3.?5.05:1.277) : vec2(.033,.103);
        vec2 q=(iron.xy-ctr)/(fluke>.5?(iron.y>3.?.32:.701):.049);
        float radius=length(q);
        float theta=atan(q.y+.00001,q.x+.00001);
        float cuts=pow(abs(cos(4.*theta)),6.);
        float facet=.43+.28*sin(theta*12.+radius*13.+.8*refl.x)+.29*cos(theta*8.-radius*19.);
        float facetLight=1.-smoothstep(.019,.123,abs(q.y-.37*q.x-.25*refl.x-.23));
        float star=1.-smoothstep(.004,.032,abs(radius-.16-.29*cuts));
        jewel*=.31+clamp(.47*facet+.61*radius+.19*cuts,0.,1.);
        jewel+=vec3(.83,.49,1.73)*(.48*facetLight+.41*star+.51*exp(-8.*radius));
        jewel+=vec3(.62,.82,1.39)*smoothstep(.35,.72,-q.y)*(.24+.67*facet);
      }
      jewel+=mix(vec3(.53,.062,1.1),vec3(2.8,.26,.031),warm)*(warm+.16*ember);
      finish=mix(finish,jewel,gem);
      outgoingLight=finish+.095*outgoingLight*(1.-brass-gem);
      if(iron.w>.5){
        // Chased scale pattern cut into the dark sides of the arm. Carved
        // highlights cross the bevels as the anchor changes angle to camera.
        vec2 at=vec2(abs(iron.x),iron.y);
        float band=at.y-.69-.121*at.x*at.x;
        vec2 sc=vec2(at.x,band)*vec2(3.6,6.2);
        sc.x+=.5*mod(floor(sc.y),2.);
        float shell=length(vec2(fract(sc.x)-.5,fract(sc.y)*.5));
        float groove=(1.-smoothstep(.007,.044,abs(shell-.47)))*(1.-smoothstep(.31,.4,abs(band)));
        float inlay=groove*smoothstep(.42,.81,at.x)*(1.-smoothstep(2.1,2.28,at.x))*(1.-tracer);
        outgoingLight+=vec3(.14,.103,.094)*inlay*(.17+sun*.33+.52*silver);
        outgoingLight+=vec3(.57,.094,1.17)*(.12+.95*dive)*light;
        outgoingLight+=vec3(.78,.056,.089)*fuse*max(0.,.54-iron.y*.16);
        vec3 p=iron.xyz-vec3(0.,1.277,0.);
        float range=length(p*vec3(1.1,.76,1.));
        float score=sin(18.*range+3.*sin(7.*p.x)+.33*sin(51.*p.y));
        float edge=range+.27*score+.11*sin(dot(p,vec3(38.,29.,49.)))+.095*sin(93.*range);
        float d=edge+1.1-7.3*shatter;
        if(d<0.) discard;
        outgoingLight+=vec3(4.5,1.17,.21)*(1.-smoothstep(.028,.49,d));
        outgoingLight+=vec3(.49,.067,1.06)*pow(max(0.,score),12.)*smoothstep(.008,.17,shatter);
      }
      #include <opaque_fragment>
      if(iron.w>.5)gl_FragColor.a=.46;`,
      )
  }
  for (const o of [blade, gun, anchor]) {
    o.material = steel
    o.visible = false
    o.castShadow = o !== anchor
    o.frustumCulled = false
  }
  original.dispose()
  const joints = bones.map((n) => nodes[n])
  // The shared Run clip leads. Only the two weapon grips and their sleeves
  // come from the Blender pass while running. The armoured soles roll at
  // the ankle. Flexing the toe bones as well lifts the boot off its pivot.
  const toes = [nodes.LeftToeBase, nodes.RightToeBase]
  const carry = joints.map((b) => /Arm|Hand|Guard/.test(b.name))
  const last = joints.map((b) => b.quaternion.clone()),
    from = last.map((q) => q.clone())
  const feet = support(nodes, skin, scalar)
  const lower = joints.map((b) => /Leg|Foot|Hips/.test(b.name))
  const saved = new T.Vector3(),
    hip = saved.clone(),
    point = saved.clone()
  const grip = saved.clone(),
    muzzle = saved.clone(),
    tip = saved.clone(),
    crown = saved.clone(),
    heart = saved.clone()
  const soles = []
  const verts = skin.geometry.attributes.position
  for (let i = 0; i < verts.count; i++) if (verts.getY(i) < 0.014) soles.push(i)
  let was,
    running = false,
    strideChange = false,
    active = false,
    blend = 0,
    fade = 0.09
  return {
    blade,
    gun,
    anchor,
    tip,
    muzzle,
    grip,
    crown,
    heart,
    pose(g, dt, run) {
      const a = g.action
      const on = g.corsair && !g.field?.down && !g.field?.lift
      blade.visible = gun.visible = on
      anchor.visible = false
      if (!on) {
        active = running = false
        feet.reset()
        blend = 0
        return
      }
      right.visible = left.visible = true
      // Start settling as input is released. A reversal crosses zero
      // velocity for an instant, but it is still the same running pose.
      const braking = g.moveDir == null
      const stride =
        !a &&
        (g.gait.speed > (braking ? 3.65 : running ? 0.42 : 0.85) ||
          (running && g.moveDir != null && g.gait.idle < 0.08))
      if (stride) select('run', (g.gait.phase * corsairStride.frames) / 60)
      else select(a?.id ?? 'idle', a?.t ?? g.time % 2.6)
      if (active && (a !== was || stride !== running)) {
        for (let i = 0; i < last.length; i++) from[i].copy(last[i])
        hip.copy(saved)
        strideChange = stride || running
        blend = fade = a
          ? running
            ? 0.109
            : was
              ? 0.085
              : 0.047
          : running
            ? 0.21
            : stride
              ? 0.157
              : 0.115
      }
      was = a
      running = stride
      active = true
      blend = Math.max(0, blend - dt)
      const w = ease(0, fade, blend)
      const legWeight = strideChange ? w : ease(0, fade * 0.76, blend - fade * 0.24)
      if (stride) {
        run(g.gait.phase, 1)
        for (const toe of toes) toe.quaternion.copy(toe.base)
      } else nodes.Hips.position.set(scalar(0), scalar(1), scalar(2)).multiplyScalar(100)
      for (let i = 0; i < joints.length; i++) {
        if (!stride || carry[i]) rotation(joints[i].quaternion, i + 1)
        if (w) joints[i].quaternion.slerp(from[i], lower[i] ? legWeight : w)
      }
      if (w) nodes.Hips.position.lerp(hip, legWeight)
      // Absorb the last step through the pelvis as the swing foot lands.
      if (strideChange && !stride && !a && w) nodes.Hips.position.y -= 21 * w * (1 - w)
      feet.solve(g, dt, legWeight, stride)
      for (let i = 0; i < joints.length; i++) last[i].copy(joints[i].quaternion)
      if (nodes.Hips.position.y < 139) {
        nodes.RightFoot.updateWorldMatrix(true, true)
        nodes.LeftFoot.updateWorldMatrix(true, true)
        let low = 0
        for (const i of soles)
          low = Math.min(
            low,
            skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld).y -
              skin.matrixWorld.elements[13],
          )
        nodes.Hips.position.y -= low * 100
      }
      saved.copy(nodes.Hips.position)
      const f = (a?.t ?? 0) * 60
      reel.value = !g.bare && a?.id === 'r' ? f : 0
      power.value = g.bare
        ? 0
        : a?.id === 'r'
          ? ease(8, 29, f) * (1 - ease(204, 224, f))
          : a?.id === 'f'
            ? ease(24, 62, f) * (1 - ease(72, 83, f))
            : 0
      if (a?.id === 'r' && scalar(6) > 0.002) {
        anchor.visible = true
        anchor.position.set(scalar(3), scalar(4), scalar(5))
        rotation(anchor.quaternion, 0)
        shatter.value = g.bare ? 0 : ease(199, 220, f)
        anchor.scale.setScalar(!g.bare && f >= 204 ? 1 : scalar(6))
      }
    },
    update() {
      if (!active) return
      grip.setFromMatrixPosition(blade.matrixWorld)
      tip.set(0.173, 1.34, 0).applyMatrix4(blade.matrixWorld)
      muzzle.set(0.39, 0.111, 0).applyMatrix4(gun.matrixWorld)
      if (anchor.visible) {
        crown.set(0, 6.61, 0).applyMatrix4(anchor.matrixWorld)
        heart.set(0, 1.277, -0.74).applyMatrix4(anchor.matrixWorld)
      }
    },
    dispose() {
      for (const m of [blade, gun, anchor]) {
        m.geometry.dispose()
        m.removeFromParent()
      }
      steel.dispose()
    },
  }
}
