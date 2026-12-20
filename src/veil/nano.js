import * as T from 'three'

// Rest-space multi-view projection on the skinned mesh. Blends the surrounding
// capture views seamlessly in azimuth and elevation so hair and hat keep
// consistent lighting across 360 degrees. The UV material stays active for
// occluded surfaces, extreme elevations, and any unavailable layer.
export function projectNano(mesh, material, archive, invalidate = () => {}) {
  if (!archive || !mesh.geometry.hasAttribute('_nano') || !mesh.skeleton) return
  const raw = atob(archive)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  const offsets = new DataView(bytes.buffer)

  const dummy = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)
  dummy.needsUpdate = true

  const uniforms = {
    nanoLayer0: { value: dummy },
    nanoLayer1: { value: dummy },
    nanoLayer2: { value: dummy },
    nanoLayer3: { value: dummy },
    nanoView0: { value: new T.Matrix3() },
    nanoView1: { value: new T.Matrix3() },
    nanoView2: { value: new T.Matrix3() },
    nanoView3: { value: new T.Matrix3() },
    nanoW: { value: new T.Vector4() },
    nanoArmW: { value: new T.Vector4() },
    nanoFade: { value: 0 },
    nanoTotalW: { value: 0 },
  }

  const priorCompile = material.onBeforeCompile
  material.customProgramCacheKey = () => 'veyra-depth-48-v3:' + priorCompile.toString()
  material.onBeforeCompile = function (s, renderer) {
    priorCompile.call(this, s, renderer)
    Object.assign(s.uniforms, uniforms)
    s.vertexShader =
      `
      attribute float _nano;
      varying vec3 nanoRest;
      varying float nanoPart;
    ` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      nanoRest = (position - vec3(0.,.98,0.)) * 971.52377
               + vec3(0.,0.,14.8837);
      nanoPart = _nano;
    `,
      )

    const helper = `
      varying vec3 nanoRest;
      varying float nanoPart;
      uniform sampler2D nanoLayer0, nanoLayer1, nanoLayer2, nanoLayer3;
      uniform mat3 nanoView0, nanoView1, nanoView2, nanoView3;
      uniform vec4 nanoW, nanoArmW;
      uniform float nanoFade, nanoTotalW;

      vec2 sampleNanoSlot(sampler2D layer, mat3 viewM, float w, float armW, out vec3 outCol) {
        outCol = vec3(0.);
        if (w <= 0.001) return vec2(0.);
        vec3 q = viewM * nanoRest;
        vec2 px = vec2(448. + q.x, 1024. - q.y);
        if (!all(greaterThanEqual(px, vec2(0.))) || !all(lessThan(px, vec2(896., 1152.)))) return vec2(0.);
        vec4 z = texelFetch(layer, ivec2(px), 0);
        float dep = z.a * 1275. - 478.;
        float support = (z.a > 0. ? 1. : 0.) * (1. - smoothstep(3.7, 10., abs(dep - q.z)));
        if (nanoPart > 1.5) support *= armW;
        if (support <= 0.) return vec2(0.);
        vec4 filtered = texture2D(layer, px / vec2(896., 1152.));
        float blend = 1. - smoothstep(0.006, 0.018, abs(filtered.a - z.a));
        outCol = mix(z.rgb, filtered.rgb, blend);
        return vec2(w * support, support);
      }
    `

    const block = `
      // The outside sheet is double-sided. From the front its back faces
      // show through between locks, where source views contain the cape.
      bool insideHair = !gl_FrontFacing && nanoPart <= 1. && nanoRest.y < 500.;
      if (!insideHair && nanoFade > 0. && nanoTotalW > 0.001 && nanoPart > 0.001) {
        vec3 sumCol = vec3(0.), c;
        float sumW = 0., maxSup = 0.;
        vec2 ws;
        ws = sampleNanoSlot(nanoLayer0, nanoView0, nanoW.x, nanoArmW.x, c);
        sumCol += c * ws.x; sumW += ws.x; maxSup = max(maxSup, ws.y);
        ws = sampleNanoSlot(nanoLayer1, nanoView1, nanoW.y, nanoArmW.y, c);
        sumCol += c * ws.x; sumW += ws.x; maxSup = max(maxSup, ws.y);
        ws = sampleNanoSlot(nanoLayer2, nanoView2, nanoW.z, nanoArmW.z, c);
        sumCol += c * ws.x; sumW += ws.x; maxSup = max(maxSup, ws.y);
        ws = sampleNanoSlot(nanoLayer3, nanoView3, nanoW.w, nanoArmW.w, c);
        sumCol += c * ws.x; sumW += ws.x; maxSup = max(maxSup, ws.y);
        if (sumW > 0.001) {
          vec3 source = sumCol / sumW;
          float cov = sumW / max(nanoTotalW, 0.001);
          float mixAmt = min(1., maxSup * smoothstep(0., 0.25, cov)) * nanoFade;
          // Values between 0 and 1 fade from the baked crown to the lower locks.
          outgoingLight = mix(outgoingLight, source, mixAmt * min(1., nanoPart));
        }
      }
    `
    const anchor = s.fragmentShader.includes('outgoingLight+=vec3(1.76')
      ? 'outgoingLight+=vec3(1.76'
      : '#include <opaque_fragment>'
    s.fragmentShader = helper + s.fragmentShader.replace(anchor, block + '\n' + anchor)
  }

  const cache = new Map(),
    pending = new Map(),
    failed = new Set()
  const bones = mesh.skeleton.bones
  const head = bones.findIndex((b) => b.name === 'Head')
  const arms = ['LeftForeArm', 'RightForeArm'].map((name) => bones.findIndex((b) => b.name === name))
  const mat = new T.Matrix4(),
    cameraPos = new T.Vector3(),
    eye = new T.Vector3(),
    arm = new T.Vector3(),
    target = new T.Vector3()
  const state = { requested: -1, drawn: -1, weight: 0 }
  const pinned = new Set()
  mesh.userData.nano = state

  const layerUniforms = [uniforms.nanoLayer0, uniforms.nanoLayer1, uniforms.nanoLayer2, uniforms.nanoLayer3]
  const viewUniforms = [uniforms.nanoView0, uniforms.nanoView1, uniforms.nanoView2, uniforms.nanoView3]
  const viewMatrices = Array.from({ length: 48 }, (_, k) => {
    const col = k % 16,
      band = Math.floor(k / 16)
    const phi = (col * Math.PI) / 8,
      el = T.MathUtils.degToRad([0, 28, -24][band])
    const ca = Math.cos(phi),
      sa = Math.sin(phi),
      ce = Math.cos(el),
      se = Math.sin(el)
    return new T.Matrix3().set(ca, 0, -sa, -sa * se, ce, -ca * se, sa * ce, se, ca * ce)
  })

  function getLayer(k) {
    if (cache.has(k)) {
      const tex = cache.get(k)
      cache.delete(k)
      cache.set(k, tex)
      return Promise.resolve(tex)
    }
    if (pending.has(k)) return pending.get(k)
    if (failed.has(k)) return Promise.resolve(null)
    const slice = bytes.subarray(offsets.getUint32(k * 4, true), offsets.getUint32(k * 4 + 4, true))
    const result = createImageBitmap(new Blob([slice], { type: 'image/webp' }), {
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
      imageOrientation: 'none',
    })
      .then((bmp) => {
        const tex = new T.Texture(bmp)
        tex.flipY = false
        tex.colorSpace = T.SRGBColorSpace
        tex.minFilter = tex.magFilter = T.LinearFilter
        tex.generateMipmaps = false
        tex.needsUpdate = true
        cache.set(k, tex)
        while (cache.size > 20) {
          let victim = -1
          for (const id of cache.keys()) {
            if (!pinned.has(id) && id !== state.requested && id !== state.drawn) {
              victim = id
              break
            }
          }
          if (victim < 0) break
          const old = cache.get(victim)
          cache.delete(victim)
          old.dispose()
          old.image.close()
        }
        invalidate()
        return tex
      })
      .catch((err) => {
        failed.add(k)
        console.warn('Veyra 2K UV fallback', k, err.message)
        return null
      })
      .finally(() => pending.delete(k))
    pending.set(k, result)
    return result
  }

  function viewFrom(camera, bone, result) {
    mat.copy(bones[bone].matrixWorld).multiply(mesh.skeleton.boneInverses[bone]).multiply(mesh.bindMatrix)
    cameraPos.setFromMatrixPosition(camera.matrixWorld)
    if (camera.isOrthographicCamera) {
      result.setFromMatrixColumn(camera.matrixWorld, 2)
    } else {
      target.set(0, 1.56, 0).applyMatrix4(mat)
      result.subVectors(cameraPos, target).normalize()
    }
    return result.transformDirection(mat.invert())
  }

  const slots = [
    { k: 0, w: 0 },
    { k: 0, w: 0 },
    { k: 0, w: 0 },
    { k: 0, w: 0 },
  ]
  const wArr = [0, 0, 0, 0]
  const armArr = [0, 0, 0, 0]

  const oldRender = mesh.onBeforeRender
  mesh.onBeforeRender = function (renderer, scene, camera, geometry, active, group) {
    oldRender.call(this, renderer, scene, camera, geometry, active, group)
    if (active !== material || head < 0 || camera.isArrayCamera) return
    viewFrom(camera, head, eye)
    const f = (Math.atan2(eye.x, eye.z) * 8) / Math.PI
    const row = T.MathUtils.radToDeg(Math.asin(T.MathUtils.clamp(eye.y, -1, 1)))

    const step = Math.round(f),
      colNear = ((step % 16) + 16) % 16,
      bandNear = row >= 14 ? 1 : row < -12 ? 2 : 0
    const kNear = colNear + 16 * bandNear
    state.requested = kNear

    const fFloor = Math.floor(f)
    const c0 = ((fFloor % 16) + 16) % 16,
      c1 = (c0 + 1) % 16
    const tx = f - fFloor
    const sx = tx * tx * (3 - 2 * tx)

    let b0 = 0,
      b1 = 1,
      ty = 0,
      fade = 1
    if (row >= 0) {
      b0 = 0
      b1 = 1
      ty = T.MathUtils.clamp(row / 28, 0, 1)
      fade = 1 - T.MathUtils.smoothstep(row, 34, 48)
    } else {
      b0 = 0
      b1 = 2
      ty = T.MathUtils.clamp(-row / 24, 0, 1)
      fade = 1 - T.MathUtils.smoothstep(-row, 30, 44)
    }
    const sy = ty * ty * (3 - 2 * ty)

    slots[0].k = c0 + 16 * b0
    slots[0].w = (1 - sx) * (1 - sy)
    slots[1].k = c1 + 16 * b0
    slots[1].w = sx * (1 - sy)
    slots[2].k = c0 + 16 * b1
    slots[2].w = (1 - sx) * sy
    slots[3].k = c1 + 16 * b1
    slots[3].w = sx * sy
    slots.sort((a, b) => b.w - a.w)

    pinned.clear()
    let totalW = 0
    let primaryTex = null
    let primaryDrawn = -1

    for (let i = 0; i < 4; i++) {
      const s = slots[i]
      wArr[i] = 0
      armArr[i] = 0
      if (s.w <= 0.004 || fade <= 0) {
        layerUniforms[i].value = primaryTex || dummy
        continue
      }
      pinned.add(s.k)
      const tex = cache.get(s.k)
      if (!tex) {
        getLayer(s.k)
        layerUniforms[i].value = primaryTex || dummy
        continue
      }
      if (!primaryTex) {
        primaryTex = tex
        primaryDrawn = s.k
      }
      layerUniforms[i].value = tex
      viewUniforms[i].value.copy(viewMatrices[s.k])
      wArr[i] = s.w
      totalW += s.w
      if (s.k === 4 || s.k === 12) {
        const bone = arms[s.k === 4 ? 0 : 1]
        if (bone >= 0) {
          armArr[i] = T.MathUtils.smoothstep(eye.dot(viewFrom(camera, bone, arm)), 0.94, 0.994)
        }
      }
    }

    uniforms.nanoW.value.set(wArr[0], wArr[1], wArr[2], wArr[3])
    uniforms.nanoArmW.value.set(armArr[0], armArr[1], armArr[2], armArr[3])
    uniforms.nanoFade.value = totalW > 0 ? fade : 0
    uniforms.nanoTotalW.value = totalW
    state.drawn = primaryDrawn
    state.weight = totalW > 0 ? Math.min(1, totalW * fade) : 0
  }

  material.addEventListener('dispose', () => {
    for (const t of cache.values()) {
      t.dispose()
      t.image.close()
    }
    cache.clear()
    dummy.dispose()
  })
  return getLayer
}
