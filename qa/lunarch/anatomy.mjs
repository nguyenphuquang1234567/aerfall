import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const {
  TAKE = 'motion',
  HZ = '60',
  CAPTURE,
  SAMPLE,
  BASE = 'http://127.0.0.1:5286/',
  NO_WEAPON,
  FILM,
} = process.env
const out = 'work/record/lunarch/' + TAKE
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 230))
  })
  await page.goto(BASE + '?style=lunarch&mode=training&qa')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(
    async ({ capture, noWeapon, hz, film }) => {
      qa.freeze()
      const { frame, hero, state, input, scene } = qa
      const { nodes, moon, obj } = hero
      const skin = obj.getObjectByProperty('isSkinnedMesh', true)
      const v = obj.position.clone(),
        vec = () => v.clone(),
        q = obj.quaternion.clone(),
        mat = skin.bindMatrix.clone()
      const pos = skin.geometry.attributes.position,
        joints = skin.geometry.attributes.skinIndex
      const names = skin.skeleton.bones.map((b) => b.name)
      const ground = ['a', 'b', 'c', 'd', 'rise'],
        air = ['talon', 'helix', 'relay', 'shear']
      let render, active, hold, nextEvent, timeline
      const scenarios = {
        rush: [
          ['r', 0],
          ['+KeyJ', 0.08],
          ['-KeyJ', 3.17],
          ['r', 3.18],
        ],
        pass: [
          ['r', 0],
          ['+KeyJ', 0.08],
          ['dash', 0.67],
          ['-KeyJ', 1.17],
          ['r', 1.66],
        ],
        finisher: [
          ['r', 0],
          ['attack', 0.27],
          ['r', 0.96],
        ],
        splice: [
          ['r', 0],
          ['+KeyJ', 0.06],
          ['dash', 1.43],
          ['-KeyJ', 1.98],
          ['e', 1.99],
          ['r', 3.32],
        ],
        sprint: [
          ['+KeyW', 0],
          ['-KeyW', 0.51],
          ['attack', 0.51],
          ['dash', 0.81],
          ['attack', 1.21],
        ],
        cancel: [
          ['e', 0],
          ['f', 0.285],
          ['attack', 0.76],
          ['dash', 1.17],
          ['f', 1.59],
        ],
        recall: [
          ['q', 0],
          ['attack', 0.51],
          ['q', 1.1],
        ],
        pursuitAir: [
          ['+KeyX', 0],
          ['q', 0.034],
          ['-KeyX', 0.22],
          ['q', 0.51],
          ['dash', 1.23],
        ],
        chase: [
          ['q', 0],
          ['q', 0.36],
          ['e', 1.09],
        ],
        rideEnd: [
          ['f', 0],
          ['+KeyD', 0.55],
          ['-KeyD', 0.83],
          ['e', 1.07],
          ['f', 2.7],
        ],
        combo: [
          ['+KeyJ', 0],
          ['-KeyJ', 3.7],
          ['e', 3.71],
          ['+KeyA', 4.1],
          ['-KeyA', 4.57],
          ['f', 5.15],
          ['+KeyD', 5.65],
          ['+KeyX', 5.65],
          ['-KeyX', 6.1],
          ['+KeyJ', 6.1],
          ['-KeyJ', 6.77],
          ['dash', 6.78],
          ['-KeyD', 7.12],
          ['f', 7.51],
          ['q', 8.57],
          ['q', 9.09],
        ],
      }
      function advance() {
        const g = qa.g
        while (nextEvent < timeline.length && g.time - hold >= timeline[nextEvent][1] - 1e-6) {
          const [code] = timeline[nextEvent++]
          if ('+-'.includes(code[0])) key(code.slice(1), code.startsWith('+'))
          else g.press(code)
        }
        frame(1 / hz, false)
      }
      const key = (code, on = true) =>
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
      if (capture || film) {
        const T = await import('/node_modules/three/build/three.module.js')
        const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
        r.setSize(film ? 1792 : 768, film ? 832 : 768)
        r.setPixelRatio(1)
        const isolated = new T.Scene()
        isolated.background = new T.Color(0x303946)
        const light = new T.DirectionalLight(0xfff9ee, 1.87)
        light.position.set(2, 5, 3)
        isolated.add(new T.HemisphereLight(0xf1f6ff, 0xe0d9d3, 1.54), light)
        for (const x of [obj, moon.root, ...scene.children.filter((n) => n.name.startsWith('ScarfTail'))])
          isolated.add(x)
        const grid = new T.GridHelper(70, 140, 0x566579, 0x424e5e)
        isolated.add(grid)
        const cam = new T.PerspectiveCamera(34, film ? 896 / 832 : 1, 0.01, 140)
        render = (yaw = 23, dist = 3.75, h = 0.9, follow = true, tilt = 0.095) => {
          moon.root.visible = !noWeapon
          const g = qa.g,
            a = (follow ? g.yaw : Math.PI) + (yaw * Math.PI) / 180
          const h0 = g.loft + (g.field?.elevation || 0)
          const t = v.set(g.x, h0 + h, g.z)
          const draw = (angle, offset) => {
            if (film) {
              r.setScissorTest(true)
              r.setScissor(offset, 0, 896, 832)
              r.setViewport(offset, 0, 896, 832)
            }
            cam.position.set(Math.sin(angle) * dist, dist * tilt, Math.cos(angle) * dist).add(t)
            cam.lookAt(t)
            r.render(isolated, cam)
          }
          draw(a, 0)
          if (film) draw(a - 1.95, 896)
          return r.domElement.toDataURL('image/jpeg', 0.94).split(',')[1]
        }
        window.image = render
      }
      function start(id) {
        input.release()
        state.reset()
        const g = qa.g
        g.immortal = true
        g.x = 0
        g.z = 3.12
        g.yaw = Math.PI
        for (let i = 0; i < 0.42 * hz; i++) frame(1 / hz, false)
        const step = () => frame(1 / hz, false)
        if (air.includes(id)) g.loft = 1.6
        if (['dive', 'roll', 'shot', 'ride'].includes(id)) {
          g.press('f')
          while (g.time - g.lastHit < 0.5 || g.action) step()
        }
        if (id === 'pursuit') {
          g.press('q')
          while (g.action) step()
        }
        timeline = scenarios[id] || []
        nextEvent = 0
        if (ground.includes(id) || air.includes(id)) {
          g.chainUntil = g.time + 1
          g.airChain = air.includes(id)
          g.chain = (g.airChain ? air : ground).indexOf(id)
          g.press('attack')
        } else if (id === 'chain') key('KeyJ')
        else if (id === 'run') key('KeyW')
        else if (id === 'ride') key('KeyD')
        else if (!timeline.length && id !== 'idle')
          g.press({ roll: 'dash', shot: 'attack', dive: 'f', pursuit: 'q' }[id] || id)
        active = id
        hold = g.time
        return g
      }
      window.startMove = start
      window.go = (id, t) => {
        if (active !== id || qa.g.time - hold > t + 1e-4) start(id)
        let limit = hz * 25
        while (qa.g.time - hold < t - 1e-6 && --limit) advance()
        return qa.g.action?.t
      }
      if (capture || film) return
      const sides = ['Right', 'Left']
      const pts = Object.fromEntries(Object.keys(nodes).map((k) => [k, vec()]))
      const old = Object.fromEntries(Object.keys(nodes).map((k) => [k, q.clone()]))
      const a = vec(),
        b = vec()
      const toDeg = 180 / Math.PI
      const blade = moon.halves[0].mesh.geometry.attributes.position
      const prev = moon.halves.map(() => q.clone())
      const inv = mat.clone()
      const coords = new Float32Array(pos.count * 3)
      const indexed = new Uint32Array(pos.count)
      let frameIndex = 0
      // Include the spine, projecting jaws and crossbars, in addition to the edge.
      // Fingers wrapping their own handle are allowed to touch the grip.
      function inside(x, y, z, hand) {
        const az = Math.abs(z),
          ax = Math.abs(x)
        if (y < 0 || az > 0.065) return
        const radius = Math.sqrt(x * x + y * y)
        if (radius > 0.672) return
        if (radius > 0.448 && radius < 0.648 && az < (radius > 0.56 ? 0.016 : 0.032)) return 'edge'
        if (az < 0.038 && ax > 0.145 && ax < 0.36 && radius > 0.366 && radius < 0.526 && y > 0.255)
          return 'jaw'
        if (
          az < 0.062 &&
          ((ax - 0.343) ** 2 + (y - 0.347) ** 2 < 0.048 ** 2 ||
            (ax - 0.484) ** 2 + (y - 0.043) ** 2 < 0.032 ** 2)
        )
          return 'stud'
        if (!hand && ax < 0.21 && (y - 0.276) ** 2 + z * z < (ax > 0.105 ? 0.033 : 0.0155) ** 2)
          return 'bar'
      }
      const groups = Array.from({ length: pos.count }, (_, i) => names[joints.getX(i)])
      const verts = Array.from({ length: pos.count }, (_, i) => i).filter((i) => pos.getY(i) < 0.064)
      const poses = [
        'idle',
        'a',
        'b',
        'c',
        'd',
        'rise',
        'talon',
        'helix',
        'relay',
        'shear',
        'q',
        'pursuit',
        'e',
        'f',
        'shot',
        'roll',
        'ride',
        'dive',
        'dash',
        'r',
        'run',
        'chain',
        ...Object.keys(scenarios),
      ]
      window.testRig = (list) => {
        const result = {}
        const routes = list === 'interrupts' ? [] : list ? list.split(',') : poses
        if (list === 'interrupts') {
          for (const key of ['f', 'q', 'dash', 'r']) {
            for (const [i, at] of qa.g.moves.e.hit.entries()) {
              const id = key + i
              scenarios[id] = [
                ['e', 0],
                [key, at + 0.01],
              ]
              routes.push(id)
            }
          }
        }
        for (const id of routes) {
          const g = start(id),
            stat = (result[id] = {}),
            trouble = []
          function peak(k, x, at = '') {
            if (!stat[k] || stat[k][0] < x) stat[k] = [+x.toFixed(4), +(g.time - hold).toFixed(4), at]
          }
          const duration = timeline.length
            ? timeline.at(-1)[1] + 1.18
            : { idle: 0.41, chain: 4.76, run: 1.4, ride: 1.25, q: 4.82 }[id] ||
              g.moves[g.action.id].length + 0.19
          let n = 0
          const clashes = []
          const lastGrip = [vec(), vec()]
          const boardPlane = mat.clone()
          const localToWorld = obj.matrix.clone()
          for (; g.time - hold < duration && n < 25 * hz; n++) {
            const before = nextEvent
            advance()
            if (
              list === 'interrupts' &&
              nextEvent > before &&
              g.action?.id !== (timeline[before][0] === 'r' ? 'wake' : timeline[before][0])
            )
              throw Error('Missed action ' + id + ' at ' + (g.time - hold))
            for (const k of Object.keys(pts)) pts[k].setFromMatrixPosition(nodes[k].matrixWorld)
            for (const s of sides) {
              const arm = pts[s + 'Arm'],
                elbow = pts[s + 'ForeArm'],
                palm = pts[s + 'Hand']
              const thigh = pts[s + 'UpLeg'],
                knee = pts[s + 'Leg'],
                ankle = pts[s + 'Foot']
              const flex = (x, y, z) => a.subVectors(y, x).angleTo(b.subVectors(z, y)) * toDeg
              peak('elbow', flex(arm, elbow, palm), s)
              peak('wrist', flex(elbow, palm, pts[s + 'HandMiddle1']), s)
              peak('knee', flex(thigh, knee, ankle), s)
              for (const joint of ['Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot']) {
                const node = nodes[s + joint]
                const angle = node.quaternion.angleTo(node.base) * toDeg
                peak(joint, angle, s)
                if (n) peak('delta' + joint, node.quaternion.angleTo(old[s + joint]) * toDeg, s)
                old[s + joint].copy(node.quaternion)
              }
            }
            peak('footOverlap', 0.12 - pts.LeftFoot.distanceTo(pts.RightFoot))
            peak('kneeOverlap', 0.13 - pts.LeftLeg.distanceTo(pts.RightLeg))
            peak('handOverlap', 0.11 - pts.LeftHand.distanceTo(pts.RightHand))
            frameIndex++
            let min = Infinity
            for (const j of verts)
              min = Math.min(min, skin.getVertexPosition(j, v).applyMatrix4(skin.matrixWorld).y)
            peak('belowFloor', -min)
            let intersections = 0,
              clash = 0
            for (const half of moon.halves) half.mesh.updateWorldMatrix(true, false)
            const body = {}
            for (const [iHalf, half] of moon.halves.entries()) {
              const { mesh, plate } = half
              if (plate?.visible && plate.scale.y > 0.999 && g.moon.flight && g.action?.id !== 'f') {
                plate.updateWorldMatrix(true, false)
                boardPlane.copy(plate.matrixWorld).invert().multiply(skin.matrixWorld)
                let sz = Infinity
                for (const j of verts) {
                  skin.getVertexPosition(j, v).applyMatrix4(boardPlane)
                  if (Math.abs(v.x) < 0.064 && v.y > -0.16 && v.y < 0.072) sz = Math.min(sz, v.z)
                }
                peak('plateGap', Math.abs(sz - 0.042) * mesh.scale.x, iHalf)
              }
              if (n) peak('bladeSpin', mesh.quaternion.angleTo(prev[iHalf]) * toDeg, iHalf)
              prev[iHalf].copy(mesh.quaternion)
              const gripHand = iHalf ^ g.moon.swapped ? 'LeftHand' : 'RightHand'

              inv.copy(mesh.matrixWorld).invert()
              localToWorld.copy(obj.matrixWorld).invert().multiply(mesh.matrixWorld)
              v.set(0, 0.276, 0).applyMatrix4(localToWorld)
              if (n && mesh.scale.x < 1.5) peak('gripTravel', lastGrip[iHalf].distanceTo(v), iHalf)
              lastGrip[iHalf].copy(v)
              mat.copy(inv).multiply(moon.halves[1 - iHalf].mesh.matrixWorld)
              for (let j = 0; j < blade.count; j += 6) {
                v.fromBufferAttribute(blade, j).applyMatrix4(mat)
                if (v.y < 0.015 || Math.abs(v.z) > 0.014) continue
                const r = Math.hypot(v.x, v.y)
                if (r > 0.458 && r < 0.608) clash++
              }
              mat.copy(inv).multiply(skin.matrixWorld)
              const el = mesh.matrixWorld.elements
              let bottom = Infinity
              for (let i = 0; i < blade.count; i += 3)
                bottom = Math.min(
                  bottom,
                  el[1] * blade.getX(i) + el[5] * blade.getY(i) + el[9] * blade.getZ(i) + el[13],
                )
              peak('bladeBelow', -bottom)
              const boneDist = skin.skeleton.bones.map((bone) =>
                v.copy(pts[bone.name]).applyMatrix4(inv).length(),
              )
              if (Math.min(...boneDist) > 0.67 + 0.41 / mesh.scale.x) continue
              for (let i = 0; i < pos.count; i++) {
                if (boneDist[joints.getX(i)] > 0.67 + 0.43 / mesh.scale.x) continue
                if (indexed[i] !== frameIndex) {
                  skin.getVertexPosition(i, v).toArray(coords, 3 * i)
                  indexed[i] = frameIndex
                } else v.fromArray(coords, 3 * i)
                v.applyMatrix4(mat)
                if (v.y < 0 || Math.abs(v.z) > 0.065) continue
                const part = inside(v.x, v.y, v.z, groups[i].startsWith(gripHand))
                if (!part) continue
                const k = groups[i].replace(/Hand.+/, 'Hand') + '-' + part + iHalf
                body[k] = (body[k] || 0) + 1
                intersections++
              }
            }
            if (clash) {
              peak('cross', clash)
              clashes.push([+(g.time - hold).toFixed(3), clash, g.action?.id, g.action?.t])
            }
            if (intersections) {
              const region = Object.entries(body).sort((a, b) => b[1] - a[1])[0][0]
              peak('edge', intersections, region)
              trouble.push([
                +(g.time - hold).toFixed(3),
                intersections,
                region,
                g.action?.id,
                g.action?.t,
              ])
            }
          }
          if (g.time - hold + 1e-6 < duration) throw Error('Timeout ' + id)
          stat.samples = n
          stat.trouble = trouble
          stat.clashes = clashes
        }
        return result
      }
    },
    { capture: !!CAPTURE, noWeapon: !!NO_WEAPON, hz: Number(HZ), film: !!FILM },
  )
  if (CAPTURE) {
    const samples = CAPTURE.split(',')
    for (const [i, sample] of samples.entries()) {
      const [id, time, ...view] = sample.split(':')
      const data = await page.evaluate(
        ([id, t, view]) => {
          go(id, t)
          return window.image(...view)
        },
        [id, Number(time), view.map(Number)],
      )
      fs.writeFileSync(out + '/' + String(i).padStart(3, '0') + '.jpg', Buffer.from(data, 'base64'))
    }
  } else if (FILM) {
    // Two stationary viewing directions, no post-processing or camera shake.
    // Capture each step only once so hit-stop cannot trigger a rewind.
    const encoder = spawn(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        '30',
        '-vcodec',
        'mjpeg',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-preset',
        'veryfast',
        '-threads',
        '4',
        '-crf',
        '16',
        '-movflags',
        '+faststart',
        out + '/motion.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    const result = once(encoder, 'exit')
    const moves = [
      ['idle', 0.6],
      ['chain', 4.76],
      ['dash', 0.54],
      ['q', 0.63],
      ['pursuit', 0.94],
      ['e', 2.07],
      ['f', 0.67],
      ['shot', 0.47],
      ['roll', 0.62],
      ['dive', 1.13],
      ['rush', 4.41],
      ['pass', 2.84],
      ['splice', 4.61],
    ]
    try {
      for (const [id, time] of moves) {
        if (SAMPLE && !SAMPLE.split(',').includes(id)) continue
        console.log('Rendering', id)
        await page.evaluate((id) => {
          startMove(id)
        }, id)
        for (let i = 0; i < Math.ceil(60 * time); i++) {
          const data = await page.evaluate(
            ([id, t]) => {
              go(id, t)
              if (id === 'rush' || id === 'pass' || id === 'splice') {
                const away =
                  id === 'splice' ? Math.max(0, Math.min(1, (t - 1.65) * 2.2, (4.05 - t) * 2.2)) : 0
                return window.image(-26, 5.13 + away * 1.76, 1.03 + 0.16 * away, 0, 0.144)
              }
              if (id === 'chain') return window.image(-26, 7.15, 1.27, 0, 0.106)
              return window.image(-26, id === 'roll' ? 4.53 : 4.25, 0.935, 0, 0.106)
            },
            [id, i / 60],
          )
          if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await once(encoder.stdin, 'drain')
        }
      }
    } finally {
      encoder.stdin.end()
    }
    assert.equal((await result)[0], 0)
  } else {
    const report = await page.evaluate((s) => window.testRig(s), SAMPLE)
    fs.writeFileSync(out + '/bones' + HZ + '.json', JSON.stringify(report, null, 2))
    console.log(
      'id/elbow/wrist/knee/forearm rotation/ankle angle/step(arm fore hand hip knee ankle)/foot floor/blade floor/blade rotation/failures/samples/worst/clashes/worst',
    )
    for (const [id, d] of Object.entries(report))
      console.log(
        id,
        ...[
          'elbow',
          'wrist',
          'knee',
          'ForeArm',
          'Foot',
          'deltaArm',
          'deltaForeArm',
          'deltaHand',
          'deltaUpLeg',
          'deltaLeg',
          'deltaFoot',
        ].map((k) => Math.round(d[k][0])),
        Math.round(d.belowFloor[0] * 1000),
        Math.round(d.bladeBelow[0] * 1000),
        Math.round(d.bladeSpin[0]),
        d.trouble.length,
        d.samples,
        d.edge || '',
        d.clashes.length,
        d.cross || '',
      )
    for (const [id, d] of Object.entries(report)) {
      assert.ok(
        d.samples > 0 && d.wrist[0] < 25 && d.ForeArm[0] < 90 && d.knee[0] < 125,
        id + ' joint angle',
      )
      assert.ok(d.deltaForeArm[0] * HZ < 900 && d.deltaLeg[0] * HZ < 1500, id + ' joint discontinuity')
      assert.ok(
        d.belowFloor[0] < 0.002 && d.footOverlap[0] < 0 && d.kneeOverlap[0] < 0 && d.handOverlap[0] < 0,
        id + ' support',
      )
      if (d.plateGap) assert.ok(d.plateGap[0] < 0.008, id + ' sole gap ' + d.plateGap)
      assert.equal(d.trouble.length, 0, id + ' blade contact ' + JSON.stringify(d.edge))
      assert.equal(d.clashes.length, 0, id + ' blade crossing ' + JSON.stringify(d.cross))
    }
    console.log(
      'Total frames checked',
      Object.values(report).reduce((s, d) => s + d.samples, 0),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
