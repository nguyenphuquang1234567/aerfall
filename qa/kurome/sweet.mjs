import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const touch = !!process.env.TOUCH
const dir = 'work/record/sweet/' + (touch ? 'touch' : 'normal')
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    hasTouch: touch,
    isMobile: touch,
  })
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(0, 1500))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.stack)
  })
  await page.goto(
    'http://127.0.0.1:5177/?mode=kurome&style=nightbloom&difficulty=' + (touch ? 'hard' : 'normal'),
  )
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(async (touch) => {
    qa.freeze()
    const { g, frame, scene, effects, pipe, cam, sfx } = qa,
      f = g.field
    if (touch) {
      cam.reduce(true)
      pipe.reduce(true)
      pipe.bloom.value = 0
    }
    f.enter(g)
    f.begin(g)
    await sfx.ready
    window.beginSweet = () => {
      f.open = 0
      f.poise = 10300
      f.life = 18640
      f.idle = 1
      f.cast = null
      f.move(g, 0, 0)
      g.z = f.z = 3.25
      g.x = f.x = 0
      g.stop = 0
      f.yaw = 0
      frame(1 / 60)
      f.conduct(g, 'heir')
      for (const row of [...f.cast.music, ...f.cast.orders]) {
        const key = typeof row[4] === 'string' ? row[4] : row[1]
        if (!sfx.buffers['kn_' + key]?.duration) throw Error('Missing ' + key)
      }
    }
    window.find = (name) => scene.getObjectByName(name) || effects.getObjectByName(name)
    window.at = (t) => {
      const a = f.cast
      for (let j = 0; j < 1200 && a === f.cast && a.t < t - 0.00001; j++)
        frame(Math.min(1 / 60, t - a.t), false)
      frame(0)
      return [a.t, pipe.stats]
    }
    beginSweet()
  }, touch)
  const keys = [
    0.37, 0.48, 0.6, 0.71, 0.86, 1.055, 1.138, 1.24, 1.55, 1.71, 1.8, 1.91, 2.25, 2.47, 2.585, 2.68,
    2.747, 3.22, 3.68, 4.075, 4.41, 4.63, 4.71, 5.08, 5.23, 5.4, 5.46, 5.51, 5.58, 5.65, 5.88, 6.04, 6.34,
    6.95, 7.59, 7.86,
  ]
  if (!process.env.SKIP_STILLS)
    for (const time of keys) {
      const result = await page.evaluate((t) => at(t), time)
      if (errors.length) throw Error(errors.join('\n').slice(0, 2300))
      if (time === 1.138 || time === 5.58) console.log(result)
      await page.screenshot({ path: dir + '/' + time + '.jpg', quality: 94 })
    }
  const report = await page.evaluate(() => {
    const { g, scene, frame, pipe } = qa,
      f = g.field
    const obj = find('Kurome'),
      sword = find('Yatsufusa'),
      biscuit = find('Sweet Madness · biscuit')
    const fx = find('Sweet Madness'),
      stream = find('Sweet Madness · edge'),
      shadow = find('Sweet Madness · shutter')
    const body = obj.getObjectByProperty('isSkinnedMesh', true)
    const h = body.skeleton.bones.findIndex((o) => o.name === 'Head')
    const v = sword.position.clone()
    const point = (o, x = 0, y = 0, z = 0) => o.localToWorld(v.clone().set(x, y, z))
    const ok = (test, msg) => {
      if (!test) throw Error(msg)
    }
    const results = []
    const rest = body.geometry.attributes.position
    const skin = []
    for (let i = 0; i < rest.count; i++) {
      v.fromBufferAttribute(rest, i)
      if (
        (v.x > 0.306 && v.y > 0.72) ||
        (v.z > 0.065 && v.y > 0.819 && v.y < 0.89 && Math.abs(v.x) < 0.065)
      )
        skin.push(i)
    }
    // Evaluate both opposing pads and the face against the scalloped
    // side and two sloping bevels. This samples skinned vertices, not
    // every triangle pair or the small decorative chocolate flecks.
    const offset = body.geometry.attributes.pinchOffset
    const morph = v.clone()
    const checkPinch = (t, probe) => {
      body.updateWorldMatrix(true, false)
      const toCookie = biscuit.matrixWorld.clone().invert().multiply(body.matrixWorld)
      for (const i of skin) {
        v.fromBufferAttribute(rest, i)
        const free = v.x > 0.306
        v.add(morph.fromBufferAttribute(offset, i))
        body.applyBoneTransform(i, v).applyMatrix4(toCookie)
        const radius = 0.029 * (1 + 0.041 * Math.cos(16 * Math.atan2(v.y, v.x)))
        const r = Math.hypot(v.x, v.y) / radius
        const height =
          r <= 0.71
            ? 0.00768
            : r <= 0.89
              ? 0.00768 - (0.00032 * (r - 0.71)) / 0.18
              : 0.00736 - (0.00168 * (r - 0.89)) / 0.11
        const gap = Math.max((r - 1) * radius, Math.abs(v.z) - height)
        if (free && t < 1.14) {
          const pad = v.z > 0 ? 'thumb' : 'index'
          probe[pad] = Math.min(probe[pad], gap)
        }
        const side = free ? 'hand' : 'face'
        if (gap < probe[side]) {
          probe[side] = gap
          probe[side + 'At'] = t
          probe[side + 'Vertex'] = i
        }
      }
    }
    const accents = find('Sweet Madness · cut accents')
    const filings = find('Sweet Madness · filings')
    const sever = find('Sweet Madness · sever')
    const incision = find('Sweet Madness · incision')
    function clean() {
      ok(
        !fx.visible &&
          !shadow.visible &&
          !biscuit.parent.visible &&
          !sever.visible &&
          !incision.visible &&
          !incision.geometry.drawRange.count &&
          !stream.visible &&
          !stream.geometry.drawRange.count,
        'Stale geometry',
      )
      ok(sword.visible, 'Missing sword')
    }
    for (const hz of [30, 60, 120]) {
      beginSweet()
      const a = f.cast
      let fired = 0,
        low = 10,
        last = -1,
        apex = 0,
        scoreLength = 0,
        minLip = 10,
        maxReach = 0,
        peak = 0,
        grip = 0,
        contact = 0,
        previous
      const shots = [],
        probe = { face: 1, hand: 1, thumb: 1, index: 1, wrist: 0 }
      for (let j = 0; f.cast && j < hz * 9; j++) {
        frame(1 / hz, false)
        if (!f.cast) break
        const t = a.t
        ok(obj.visible && sword.visible, 'Hidden')
        const tip = point(sword, 0.07, 1.027),
          base = point(sword, 0, 0.078)
        if (t > 5.27 && t < 5.58) apex = Math.max(apex, tip.y)
        if (t > 5.28 && t < 6.12) ok(Math.abs(qa.camera.fov - 55) < 0.01, 'Lost wide framing')
        const cut = a.marks[6]
        ok(sever.visible === (!!cut?.landed && t - cut.contactAt < 0.285), 'Contact effect out of phase')
        if (incision.visible) {
          const geo = incision.geometry,
            count = geo.drawRange.count
          ok(
            count > 0 && count <= geo.index.count && geo.attributes.position.array.every(Number.isFinite),
            'Invalid incision',
          )
          const i = count / 3
          const ink = geo.attributes.score
          scoreLength = Math.max(scoreLength, ink.getY(i))
          if (Math.abs(ink.getZ(i) - t) < 1e-6) {
            const pos = geo.attributes.position
            const x = 0.5 * (pos.getX(i) + pos.getX(i + 1)),
              z = 0.5 * (pos.getZ(i) + pos.getZ(i + 1))
            ok(
              tip.y < 0.087 && Math.hypot(x - f.ox - tip.x, z - f.oz - tip.z) < 0.001,
              'Gouge detached from tip',
            )
          }
        }
        if (tip.y < low) {
          low = tip.y
          last = t
        }
        if (t > 1.06 && t <= 1.15) {
          const head = body.skeleton.bones[h]
          const mat = body.matrixWorld
            .clone()
            .multiply(body.bindMatrixInverse)
            .multiply(head.matrixWorld)
            .multiply(body.skeleton.boneInverses[h])
            .multiply(body.bindMatrix)
          const lip = v.clone().set(-0.00025, 0.83955, 0.0955).applyMatrix4(mat)
          const l = biscuit.worldToLocal(lip)
          minLip = Math.min(
            minLip,
            Math.hypot(Math.max(0, Math.hypot(l.x, l.y) - 0.029), Math.max(0, Math.abs(l.z) - 0.00768)),
          )
        }
        if (biscuit.visible && biscuit.parent.visible) {
          const hand = find('LeftHand'),
            c = point(biscuit)
          checkPinch(t, probe)
          const fore = point(hand).sub(point(find('LeftForeArm')))
          const fingers = point(find('LeftHand_End')).sub(point(hand))
          probe.wrist = Math.max(probe.wrist, (fore.angleTo(fingers) * 180) / Math.PI)
          const s = c.distanceTo(point(hand))
          maxReach = Math.max(maxReach, s)
          if (previous) grip = Math.max(grip, Math.abs(s - previous))
          previous = s
        }
        if (t > 6.43 && t < 7.05)
          contact = Math.max(contact, point(find('LeftHand_End')).distanceTo(point(find('RightHand'))))
        const mark = f.current
        if (mark && (a.fired === 0 || a.marks[a.fired - 1].resolved)) {
          const u = find('Sweet Madness · warning').material.uniforms
          const pos = u.aim.value[0],
            lim = u.limits.value[0]
          ok(
            pos.x === mark.x &&
              pos.y === mark.z &&
              pos.z === mark.s &&
              pos.w === mark.c &&
              lim.x === mark.r &&
              lim.y === mark.flare,
            'Desynced warning',
          )
        }
        if (fx.visible && accents.visible) {
          const { attributes, index, drawRange } = accents.geometry
          ok(drawRange.count <= index.count, 'Accent overflow')
          ok(
            attributes.brush.array.every(Number.isFinite) &&
              attributes.position.array.every(Number.isFinite),
            'Non-finite accents',
          )
        }
        if (stream.visible) {
          const geo = stream.geometry,
            attr = geo.attributes.position
          ok(geo.drawRange.count <= geo.index.count, 'Stream overflow')
          const brush = geo.attributes.brush
          ok(attr.array.every(Number.isFinite) && brush.array.every(Number.isFinite), 'Non-finite trail')
          // Column six lies on the true tip path. Both ends must reach
          // the shader's zero-alpha range even on the first short swing.
          const rows = geo.drawRange.count / (8 * 6)
          ok(brush.getX(6) === 1 && brush.getX(9 * rows + 6) < 1e-5, 'Clipped taper')
          for (let j = 6; j < rows * 9; j += 9) {
            ok(brush.getX(j) >= brush.getX(j + 9), 'Reversed brush')
            ok(brush.getY(j) === 0, 'Crest moved off the tip')
          }
          const front = point(stream, ...v.fromBufferAttribute(attr, 6).toArray())
          ok(
            front.distanceTo(tip) < 0.014,
            'Detached trail ' + [t, front.distanceTo(tip), front.toArray(), tip.toArray(), f.ox, f.oz],
          )
          peak = Math.max(peak, geo.drawRange.count)
        }
        if (fx.visible && filings.visible) {
          ok(filings.count <= filings.instanceMatrix.count, 'Filing overflow')
          ok(filings.instanceMatrix.array.every(Number.isFinite), 'Non-finite filing')
        }
        if (a.fired > fired) {
          ok(stream.visible, 'Missing trail on strike ' + fired)
          const p = a.marks[fired],
            D = tip.clone().sub(base),
            q = base.clone()
          q.y = D.y = 0
          const r = q.clone().set(f.x - f.ox, 0, f.z - f.oz)
          const u = Math.max(0, Math.min(1, r.clone().sub(q).dot(D) / D.lengthSq()))
          const miss = r.distanceTo(q.addScaledVector(D, u))
          shots.push(
            [p.index, t, miss, base.y + (tip.y - base.y) * u, base.x, tip.x, base.z, tip.z].map(
              (x) => +x.toFixed(4),
            ),
          )
          fired++
          const range = stream.geometry.drawRange.count
          frame(0)
          ok(stream.geometry.drawRange.count === range, 'Trail advanced during hitstop')
        }
      }
      clean()
      ok(fired === 7, 'Missed attacks')
      ok(apex > 3.1 && scoreLength > 0.7, 'Incomplete descent ' + [apex, scoreLength])
      ok(
        shots.every((s) => s[2] < 0.085 && s[3] > 0.42 && s[3] < 1.65),
        'Off blade ' + JSON.stringify(shots),
      )
      ok(low > 0, 'Underground blade ' + low)
      ok(minLip < 0.006 && grip < 0.0001 && maxReach < 0.17, 'Biscuit ' + [minLip, grip, maxReach])
      ok(contact < 0.107, 'Missed bracing hand')
      ok(
        probe.face >= 0 &&
          probe.hand >= 0 &&
          probe.thumb < 0.001 &&
          probe.index < 0.001 &&
          probe.wrist < 60,
        'Cookie intrusion ' + JSON.stringify(probe),
      )
      ok(peak > 0, 'No sword trail')
      results.push({
        hz,
        probe,
        shots,
        apex,
        scoreLength,
        low,
        last,
        minLip,
        maxReach,
        grip,
        peak,
        contact,
        life: f.life,
      })
    }
    // At intermediate range after Phantom, the boss often faces away from
    // the gameplay camera. The old linear blend passed inside her head.
    const head = body.skeleton.bones[h]
    const eye = qa.camera
    for (const yaw of [0, 1.57, 2.523, -Math.PI]) {
      beginSweet()
      f.yaw = yaw
      g.x = f.x = Math.sin(yaw) * 2.535
      g.z = f.z = Math.cos(yaw) * 2.535
      for (let i = 0; i < 130; i++) {
        frame(1 / 60, false)
        const t = f.cast.t
        const d = head.getWorldPosition(v).distanceTo(eye.position)
        ok(
          d > 0.6 && qa.hero.nodes.Head.getWorldPosition(v).distanceTo(eye.position) > 0.6,
          'Camera crossed actor ' + [yaw, t, d],
        )
        if (t < 0.2 || t > 1.86) continue
        if (qa.cam.reduced) ok(d > 2, 'Unexpected portrait')
        else {
          head.getWorldPosition(v).project(eye)
          ok(
            d < 1.6 && Math.abs(v.x) < 0.24 && Math.abs(v.y) < 0.55 && v.z < 1,
            'Portrait out of frame ' + [yaw, t, d, ...v.toArray()],
          )
        }
      }
    }
    beginSweet()
    at(0.39)
    g.z = f.z = 1.75
    at(0.5)
    g.z = f.z = 3.25
    at(1.14)
    ok(head.getWorldPosition(v).distanceTo(eye.position) > 2, 'Portrait restarted after approach')
    // Leave the committed footprint after the final lock. Only the
    // physical landing and scrape should survive a miss.
    beginSweet()
    at(5.35)
    g.x += 4
    f.x += 4
    at(5.696)
    ok(stream.visible && !sever.visible, 'Missing blade follow-through on dodge')
    at(5.77)
    ok(!f.cast.marks[6].landed && !sever.visible && incision.visible, 'False impact on miss')
    for (const time of [0.681, 1.14, 2.481, 3.68, 5.425, 5.641, 5.795, 6.28]) {
      beginSweet()
      at(time)
      f.poise = 0
      for (let j = 0; j < 8 && f.cast; j++) frame(1 / 60, false)
      frame(0)
      ok(f.open > 0 && !f.cast, 'Stagger')
      clean()
    }
    beginSweet()
    at(2.51)
    f.end(g, false)
    frame(1 / 60)
    clean()
    return results
  })
  console.log(JSON.stringify(report))
  fs.writeFileSync(dir + '/checks.json', JSON.stringify(report, null, 2))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
