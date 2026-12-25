import { resolve } from './rain.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { createImpactPostPass, setImpactTargetWorldPos } from './ImpactPostPass.ts'
import { smooth } from '../combat.js'

export function lens(canvas, camera, scene, fx, small) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  const pmrem = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment()
  const ibl = pmrem.fromScene(room, 0.04)
  scene.environment = ibl.texture
  scene.environmentIntensity = 0.24
  room.dispose()
  pmrem.dispose()
  renderer.info.autoReset = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType,
    samples = small ? 0 : 2
  // Preserve opaque depth for soft contact. Only the resolve pass and the
  // separate VFX scene read these two attachments, never their own target.
  const opaque = new T.WebGLRenderTarget(2, 2, {
    type,
    samples,
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
  })
  const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(2, 2, { type, samples }))
  const depth = { value: opaque.depthTexture },
    resolution = { value: new T.Vector2() },
    back = { value: opaque.texture }
  const copy = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: {
        depth,
        back,
        resolution,
        toWorld: { value: new T.Matrix4() },
        toClip: { value: new T.Matrix4() },
        eye: { value: camera.position },
        time: { value: 0 },
      },
      defines: { STEPS: small ? 12 : 21, GROWTH: small ? '1.312' : '1.148' },
      depthTest: true,
      depthWrite: true,
      depthFunc: T.AlwaysDepth,
      vertexShader: 'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: resolve,
    }),
  )
  const pass = new Pass()
  pass.needsSwap = false
  const stats = { hdr, samples, calls: 0, fx: 0, triangles: 0 }
  pass.render = (r, write, read) => {
    r.setRenderTarget(opaque)
    r.render(scene, camera)
    r.setRenderTarget(read)
    const uniforms = copy.material.uniforms
    uniforms.toWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    uniforms.toClip.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    copy.render(r)
    r.autoClear = false
    const before = r.info.render.calls
    r.render(fx, camera)
    stats.fx = r.info.render.calls - before
    r.autoClear = true
  }
  const bloom = new UnrealBloomPass(new T.Vector2(2, 2), 0.32, 0.28, 1.09),
    post = createImpactPostPass()
  composer.addPass(pass)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  composer.addPass(post)
  const u = post.uniforms
  function resize() {
    const ratio = Math.min(
      devicePixelRatio,
      small ? 1.32 : 1.55,
      Math.sqrt((small ? 850000 : 2140000) / (innerWidth * innerHeight)),
    )
    const w = Math.round(innerWidth * ratio),
      h = Math.round(innerHeight * ratio)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    opaque.setSize(w, h)
    composer.setSize(w, h)
    resolution.value.set(w, h)
    u.uAspect.value = camera.aspect
    if (small) bloom.setSize(w * 0.64, h * 0.64)
  }
  resize()
  return {
    renderer,
    stats,
    bloom,
    depth,
    resolution,
    back,
    resize,
    draw(c, m, reduced) {
      renderer.info.reset()
      copy.material.uniforms.time.value = c.time
      const a = m.active,
        g = m.power,
        t = m.hitTime,
        impact = (a || c.watch?.eclipse) && setImpactTargetWorldPos(post, m.impact, camera) && !reduced
      u.uTime.value = c.time
      u.uImpactMode.value = a?.i === 5 ? 2 : a?.i === 4 ? 3 : 1
      u.uImpactFrame.value = impact && !small && g > 0.34 ? 0.49 * g * (1 - smooth(0.027, 0.077, t)) : 0
      u.uShockwaveProgress.value = impact ? Math.min(1, t * 1.78) : 0
      u.uShockwaveStrength.value = impact ? 0.51 * g * (1 - smooth(0, 0.55, t)) : 0
      u.uChroma.value = impact ? 0.0013 * g * (1 - smooth(0.0, 0.2, t)) : 0
      u.uFlash.value = impact ? 0.1 * g * (1 - smooth(0, 0.09, t)) : 0
      u.uColorWash.value = m.night * 0.085
      if (a) u.uWashColorA.value.set(a.color)
      composer.render(0)
      stats.geo = renderer.info.memory.geometries
      stats.textures = renderer.info.memory.textures
      stats.programs = renderer.info.programs.length
      stats.calls = renderer.info.render.calls
      stats.triangles = renderer.info.render.triangles
    },
    dispose() {
      for (const p of composer.passes) p.dispose()
      copy.material.dispose()
      copy.dispose()
      composer.dispose()
      ibl.dispose()
      opaque.dispose()
      renderer.dispose()
    },
  }
}
