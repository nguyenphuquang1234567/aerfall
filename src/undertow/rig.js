import * as T from 'three'
import { readActions } from '../skymeasure/rig.js'
import { ease } from './moves.js'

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
      'uniform float ember,shatter; varying vec4 iron;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float gem=smoothstep(.65,.78,vColor.r-vColor.g)*smoothstep(.15,.75,vColor.r);
      float edge=smoothstep(.21,.51,vColor.b-vColor.g)*smoothstep(.23,.68,vColor.b);
      float foil=smoothstep(.44,.91,vColor.r)*smoothstep(.21,.4,vColor.g)*(1.-smoothstep(.36,.78,vColor.b));
      float sheen=smoothstep(.47,.9,abs(dot(normal,vec3(.21,.83,-.51))));
      outgoingLight=mix(outgoingLight,mix(vec3(.24,.066,.041),vec3(1.55,.904,.45),sheen*.77+vColor.g*.41),foil*.74);
      outgoingLight+=gem*vec3(1.32,.072,.018)*(.37+ember*2.65)+edge*vec3(.49,.09,1.51)*(.18+ember);
      if(iron.w>.5){
        vec3 p=iron.xyz-vec3(0.,1.277,0.);
        float range=length(p*vec3(1.1,.76,1.));
        float score=sin(18.*range+3.*sin(7.*p.x)+.33*sin(51.*p.y));
        float edge=range+.27*score+.11*sin(dot(p,vec3(38.,29.,49.)))+.095*sin(93.*range);
        float d=edge+1.1-7.3*shatter;
        if(d<0.) discard;
        outgoingLight+=vec3(4.5,1.17,.21)*(1.-smoothstep(.028,.49,d));
        outgoingLight+=vec3(.49,.067,1.06)*pow(max(0.,score),12.)*smoothstep(.008,.17,shatter);
      }
      #include <opaque_fragment>`,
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
  const last = joints.map((b) => b.quaternion.clone()),
    from = last.map((q) => q.clone())
  const carry = joints.filter((b) => /Arm|Hand|Guard|Shoulder/.test(b.name)),
    load = carry.map((b) => b.quaternion.clone())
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
    pose(g, dt, run, amount) {
      const a = g.action
      const on = g.corsair && !g.field?.down && !g.field?.lift
      blade.visible = gun.visible = on
      anchor.visible = false
      if (!on) {
        active = false
        blend = 0
        return
      }
      right.visible = left.visible = true
      select(a?.id ?? 'idle', a?.t ?? g.time % 2.6)
      if (active && a !== was) {
        for (let i = 0; i < last.length; i++) from[i].copy(last[i])
        hip.copy(saved)
        blend = fade = a?.id === 'dash' ? 0.061 : 0.096
      }
      was = a
      active = true
      blend = Math.max(0, blend - dt)
      const w = ease(0, fade, blend)
      nodes.Hips.position.set(scalar(0), scalar(1), scalar(2)).multiplyScalar(100)
      for (let i = 0; i < joints.length; i++) rotation(joints[i].quaternion, i + 1)
      if (!a && amount > 0.001) {
        for (let i = 0; i < carry.length; i++) load[i].copy(carry[i].quaternion)
        run(g.gait.phase, amount)
        for (let i = 0; i < carry.length; i++) carry[i].quaternion.copy(load[i])
      }
      for (let i = 0; i < joints.length; i++) {
        if (w) joints[i].quaternion.slerp(from[i], w)
        last[i].copy(joints[i].quaternion)
      }
      if (w) nodes.Hips.position.lerp(hip, w)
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
