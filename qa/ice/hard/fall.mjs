// Measure the fitted rig through the landing and the actual vertex shader
// on the floor. The strand axes alone cannot tell us where the tips lie.
import assert from 'node:assert/strict'
import { create, url } from '../setup.mjs'
import { firstKnee, lastKnee, headDrop } from '../../../src/ice/ending.js'

const { p, b, errors } = await create(false, 960, 540, url + '&difficulty=hard')
try {
  const report = await p.evaluate(
    async ({ firstKnee, lastKnee, headDrop }) => {
      const T = await import('/node_modules/three/build/three.module.js')
      const { g, scene } = qa
      const f = g.field
      f.begin(g)
      f.move(g, 0, 0)
      f.resolve(g)
      f.phase = 3
      f.encore = true
      qa.frame(0)
      g.hp = 1
      g.damage(1, { id: 'attack' })
      qa.frame(1 / 60)
      if (f.state !== 'won') throw Error(f.state)
      const root = scene.getObjectByName('Ice Queen')
      const hair = root.getObjectByName('Hair')
      const pose = (t) => {
        f.result = t
        qa.frame(0, false)
      }
      const point = (name) => root.getObjectByName('mixamorig' + name).getWorldPosition(new T.Vector3())
      const anchors = new Map()
      const widths = { approach: 0, knee: 0, ankle: 0, toe: 0 }
      const span = (a, b) => 1000 * Math.hypot(a.x - b.x, a.z - b.z)
      let drift = 0
      // Measure across the ice, allowing the two heels to lift in sequence.
      for (let i = Math.round((firstKnee - 0.2) * 240); i <= 4 * 240; i++) {
        const t = i / 240
        pose(t)
        const left = point('LeftLeg')
        const right = point('RightLeg')
        for (const [knee, at] of [
          [left, firstKnee],
          [right, lastKnee],
        ]) {
          if (t < at) continue
          if (!anchors.has(at)) anchors.set(at, knee)
          drift = Math.max(drift, anchors.get(at).distanceTo(knee))
        }
        widths.approach = Math.max(widths.approach, span(left, right))
        if (t < lastKnee) continue
        widths.knee = Math.max(widths.knee, span(left, right))
        widths.ankle = Math.max(widths.ankle, span(point('LeftFoot'), point('RightFoot')))
        widths.toe = Math.max(widths.toe, span(point('LeftToeBase'), point('RightToeBase')))
      }
      // Draw one point per skinned vertex into a float target. Only the
      // projection changes. Keep the same rig, weights and floor response.
      const renderer = new T.WebGLRenderer()
      const stage = new T.Scene()
      const geometry = hair.geometry.clone()
      geometry.setIndex(null)
      const attr = geometry.attributes.position
      const width = 256,
        height = Math.ceil(attr.count / width)
      const target = new T.WebGLRenderTarget(width, height, { type: T.FloatType, depthBuffer: false })
      const data = new Float32Array(width * height * 4)
      const material = hair.material.clone()
      material.blending = T.NoBlending
      material.onBeforeCompile = (shader, r) => {
        hair.material.onBeforeCompile(shader, r)
        shader.vertexShader = shader.vertexShader.replace(
          /}\s*$/,
          `
        vec2 uvPixel=vec2(gl_VertexID % ${width},gl_VertexID / ${width});
        gl_Position=vec4((uvPixel+.5)/vec2(${width}.,${height}.)*2.-1.,0.,1.);
        gl_PointSize=1.;
      }`,
        )
        shader.fragmentShader = 'varying float ground; void main(){gl_FragColor=vec4(ground,0.,0.,1.);}'
      }
      const points = new T.Points(geometry, material)
      points.isSkinnedMesh = true
      points.skeleton = hair.skeleton
      points.bindMatrix = hair.bindMatrix
      points.bindMatrixInverse = hair.bindMatrixInverse
      points.frustumCulled = false
      points.matrixAutoUpdate = false
      stage.add(points)
      const scale = hair.getWorldScale(new T.Vector3()).y
      function read(t) {
        pose(t)
        points.matrix.copy(hair.matrixWorld)
        renderer.setRenderTarget(target)
        renderer.render(stage, qa.camera)
        renderer.readRenderTargetPixels(target, 0, 0, width, height, data)
        const ends = []
        let min = Infinity
        for (let i = 0; i < attr.count; i++) {
          if (data[4 * i + 3] !== 1) throw Error('missing vertex ' + i)
          const y = data[4 * i] * 1000 * scale
          min = Math.min(min, y)
          if (attr.getY(i) < 0.985) ends.push(y)
        }
        ends.sort((a, b) => a - b)
        return {
          min,
          count: ends.length,
          median: ends[ends.length >> 1],
          p95: ends[Math.floor(ends.length * 0.95)],
          max: ends.at(-1),
        }
      }
      const rest = read(4),
        lift = read(headDrop - 0.18),
        bounce = read(headDrop + 0.11),
        repeat = read(4)
      const gl = renderer.getContext().getError()
      target.dispose()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      return { kneeMM: 1000 * drift, widths, rest, lift, bounce, repeat, gl }
    },
    { firstKnee, lastKnee, headDrop },
  )
  console.log(report)
  assert.equal(report.gl, 0)
  assert.deepEqual(errors, [])
  assert.ok(report.kneeMM < 1)
  assert.ok(report.widths.approach < 160 && report.widths.knee < 140)
  assert.ok(report.widths.ankle < 175 && report.widths.toe < 175)
  assert.ok(report.rest.count > 500)
  assert.ok(report.lift.median > 400 && report.bounce.median > report.rest.median + 10)
  assert.ok(report.rest.min >= 0 && report.rest.median < 25 && report.rest.p95 < 50)
  assert.deepEqual(report.repeat, report.rest)
} finally {
  await b.close()
}
