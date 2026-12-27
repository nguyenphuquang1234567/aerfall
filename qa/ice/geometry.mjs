// Run the production deformation shader in an isolated WebGL2 context.
// Read post-growth vertices, not the bind-pose centres or a JS approximation.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { create, out } from './setup.mjs'
const report = {}
for (const touch of [false, true]) {
  const { b, p, errors } = await create(touch)
  try {
    const stats = await p.evaluate(() => {
      const { g, frame, effects, scene, cam } = qa
      const f = g.field
      f.begin(g)
      const hand = [-1, 1].map((side) => effects.getObjectByName('Glacial Clap · palm ' + side))
      const darts = effects.getObjectByName('Bullet Rain · falling spears')
      const seal = effects.getObjectByName('Bullet Rain · royal seal')
      const crown = effects.getObjectByName('Polar night · breath finale 0')
      const banks = Array.from({ length: 6 }, (_, j) =>
        effects.getObjectByName('Polar night · frozen breath ' + j),
      )
      const queen = scene.getObjectByName('Ice Queen')
      const left = queen.getObjectByName('mixamorigLeftHand')
      const right = queen.getObjectByName('mixamorigRightHand')
      const gl = document.createElement('canvas').getContext('webgl2')
      function feedback(source) {
        const program = gl.createProgram()
        function shader(type, body) {
          const sh = gl.createShader(type)
          gl.shaderSource(sh, '#version 300 es\nprecision highp float;\n' + body)
          gl.compileShader(sh)
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
          gl.attachShader(program, sh)
        }
        shader(
          gl.VERTEX_SHADER,
          '#define BREATH_ICE 1\n#define attribute in\n#define varying out\nin vec3 position,normal,color; uniform mat4 projectionMatrix,modelMatrix,viewMatrix;\n' +
            source,
        )
        shader(gl.FRAGMENT_SHADER, 'out vec4 col;void main(){col=vec4(0.);}')
        gl.transformFeedbackVaryings(program, ['wp'], gl.INTERLEAVED_ATTRIBS)
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
        return program
      }
      const frost = feedback(crown.material.vertexShader)
      const palm = feedback(hand[0].material.vertexShader)
      let program
      gl.enable(gl.RASTERIZER_DISCARD)
      const output = gl.createBuffer()
      const buffers = new Map()
      const loc = (name) => gl.getUniformLocation(program, name)
      const identity = crown.matrix.clone().identity()
      const result = {
        fields: 0,
        vertices: 0,
        largestRadius: 0,
        finaleHeight: 0,
        claps: 0,
        palmSamples: 0,
        maxContactError: 0,
        wristGap: 0,
        darts: 0,
        volleys: 0,
      }
      function bind(o, shader) {
        program = shader
        gl.useProgram(program)
        for (const name of ['projectionMatrix', 'viewMatrix'])
          gl.uniformMatrix4fv(loc(name), false, identity.elements)
        if (!o.visible) throw Error('missing ' + o.name)
        const geometry = o.geometry
        if (!buffers.has(geometry)) {
          const vao = gl.createVertexArray()
          gl.bindVertexArray(vao)
          for (const [key, attr] of Object.entries(geometry.attributes)) {
            const at = gl.getAttribLocation(program, key)
            if (at < 0) continue
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
            gl.bufferData(gl.ARRAY_BUFFER, attr.array, gl.STATIC_DRAW)
            gl.enableVertexAttribArray(at)
            gl.vertexAttribPointer(at, attr.itemSize, gl.FLOAT, false, 0, 0)
          }
          buffers.set(geometry, vao)
        }
        gl.bindVertexArray(buffers.get(geometry))
        gl.uniformMatrix4fv(loc('modelMatrix'), false, o.matrixWorld.elements)
        const n = geometry.attributes.position.count
        const data = new Float32Array(n * 3)
        gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, output)
        gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, data.byteLength, gl.STREAM_READ)
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, output)
        return () => {
          gl.beginTransformFeedback(gl.POINTS)
          gl.drawArrays(gl.POINTS, 0, n)
          gl.endTransformFeedback()
          gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, data)
          if (gl.getError() !== gl.NO_ERROR) throw Error('feedback read')
          return data
        }
      }
      function checkPalm(o, m) {
        const read = bind(o, palm)
        gl.uniform4fv(loc('phase'), o.material.uniforms.phase.value.toArray())
        const data = read()
        const position = o.geometry.attributes.position
        // Search separate regions. Merely touching the opposite fingertips
        // would still leave an arch between the wrist and the knuckles.
        const nearest = Array(6).fill(Infinity)
        for (let i = 0; i < position.count; i++) {
          const x = data[i * 3] + f.ox - m.x
          const z = data[i * 3 + 2] + f.oz - m.z
          const dist = Math.sign(o.scale.x) * (x * m.c - z * m.s)
          if (!(dist >= -1e-5)) throw Error('palms crossed ' + dist)
          const u = position.getX(i),
            y = position.getY(i)
          if (y < 1.65 || (y > 3.35 && y < 4.66)) continue
          const band = y < 2.4 ? 0 : y < 3.36 ? 1 : u < -0.71 ? 2 : u < 0 ? 3 : u < 0.66 ? 4 : 5
          nearest[band] = Math.min(nearest[band], dist)
        }
        const error = Math.max(...nearest.map(Math.abs))
        if (error > 1e-5) throw Error('palm or finger missed the seam ' + nearest)
        result.maxContactError = Math.max(result.maxContactError, error)
        result.palmSamples += position.count
      }
      function checkIce(o, m) {
        const read = bind(o, frost)
        const u = o.material.uniforms
        for (const k of ['spacing', 'footprint']) gl.uniform2fv(loc(k), u[k].value.toArray())
        for (const k of ['drift', 'settle']) gl.uniform1f(loc(k), u[k].value)
        // Sample both at contact and fully extended, including the last
        // row of a long sweep before its dissolution.
        for (const time of [0, 0.27, 0.94]) {
          gl.uniform1f(loc('elapsed'), time)
          const data = read()
          for (let j = 0; j < data.length; j += 3) {
            const x = data[j] + f.ox - m.x,
              z = data[j + 2] + f.oz - m.z
            const r = Math.hypot((x * m.c - z * m.s) / m.w, (x * m.s + z * m.c) / m.h)
            if (!(r <= 1.00001)) throw Error(o.name + ' outside at ' + r)
            result.largestRadius = Math.max(result.largestRadius, r)
            if (o === crown) result.finaleHeight = Math.max(result.finaleHeight, data[j + 1])
          }
          result.vertices += data.length / 3
        }
        result.fields++
      }
      for (const id of ['maw', 'bloom', 'wyrm']) {
        f.move(g, 1.47, -0.56)
        g.x = -3.77
        g.z = 6.14
        f.resolve(g)
        f.idle = 100
        f.life = 18640
        f.yaw = Math.atan2(g.x, g.z)
        cam.reset()
        frame(1 / 60, false)
        f.conduct(g, id)
        const a = f.cast
        for (const [i, time] of a.beats.entries()) {
          while (a.t < time - 1e-8) frame(Math.min(1 / 60, time - a.t), false)
          frame(0)
          const marks = a.spots.filter((m) => m.i === i)
          if (id === 'wyrm') {
            let j = 0
            for (const m of marks) checkIce(i === 7 && m.breath ? crown : banks[j++], m)
          } else if (id === 'maw') {
            const m = marks[0]
            for (const h of hand) {
              checkPalm(h, m)
              const normal = h.position.clone().set(0, 0, 1).applyQuaternion(h.quaternion)
              const delta = h.position.clone().set(m.x, 0, m.z).sub(h.position).setY(0)
              if (!h.visible || normal.dot(delta.normalize()) < 0.999) throw Error('palm facing away')
            }
            if (
              Math.hypot(
                hand[0].position.x + hand[1].position.x - 2 * m.x,
                hand[0].position.z + hand[1].position.z - 2 * m.z,
              ) > 1e-5
            )
              throw Error('off centre clap')
            const gap = left.position
              .clone()
              .setFromMatrixPosition(left.matrixWorld)
              .distanceTo(right.position.clone().setFromMatrixPosition(right.matrixWorld))
            if (Math.abs(gap - 0.05) > 0.001) throw Error('missed clap ' + gap)
            result.wristGap = Math.max(result.wristGap, gap)
            // The surfaces should still touch 5 frames after the cue.
            for (let j = 0; j < 5; j++) frame(1 / 60, false)
            frame(0)
            for (const h of hand) checkPalm(h, m)
            result.claps++
          } else {
            if (
              !seal.visible ||
              !darts.visible ||
              darts.count < 8 ||
              darts.count > darts.instanceMatrix.count
            )
              throw Error('missing rain')
            const e = darts.instanceMatrix.array
            for (let j = 0; j < darts.count; j++) {
              const x = e[j * 16 + 12] + darts.matrixWorld.elements[12] + f.ox
              const z = e[j * 16 + 14] + darts.matrixWorld.elements[14] + f.oz
              if (e[j * 16 + 13] > 0.001) continue
              if (
                !marks.some(
                  (m) =>
                    Math.abs((x - m.x) * m.c - (z - m.z) * m.s) <= m.w &&
                    Math.abs((x - m.x) * m.s + (z - m.z) * m.c) <= m.h,
                )
              )
                throw Error('dart outside tell')
              result.darts++
            }
            result.volleys++
          }
        }
        while (f.cast) frame(1 / 60, false)
        frame(0)
        if ([...hand, darts, seal, crown, ...banks].some((o) => o.visible))
          throw Error('leftover geometry')
      }
      return result
    })
    assert.ok(stats.largestRadius > 0.9 && stats.finaleHeight > 6 && stats.darts > 60)
    assert.deepEqual(errors, [])
    report[touch ? 'touch' : 'desktop'] = stats
    console.log(stats)
  } finally {
    await b.close()
  }
}
writeFileSync(out + 'geometry.json', JSON.stringify(report, null, 2) + '\n')
