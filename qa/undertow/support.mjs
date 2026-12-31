// Follow the same sole vertex across each interval, even as the foot rolls.
// A heel-to-toe transfer must not count as horizontal travel.
import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const { BASE = 'http://127.0.0.1:5358/', HZ = '120', RANGE = '', RECORD = 'support', LOG } = process.env
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  p.on('pageerror', (e) => console.error(e))
  await p.goto(BASE + '?style=undertow&qa&noFX')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const rows = await p.evaluate(
    ([hz, dist]) => {
      const { frame, state, hero } = qa
      qa.freeze()
      const model = hero.obj.getObjectByProperty('isSkinnedMesh', true)
      const verts = model.geometry.attributes.position
      const v = hero.undertow.tip.clone(),
        q = hero.nodes.Hips.quaternion.clone()
      const foot = ['Right', 'Left'].map((side) => ({
        foot: hero.nodes[side + 'Foot'],
        knee: hero.nodes[side + 'Leg'],
        idx: [],
        prev: null,
      }))
      for (let i = 0; i < verts.count; i++)
        if (verts.getY(i) < 0.092) foot[+(verts.getX(i) > 0)].idx.push(i)
      const report = {}
      const read = () => [v.x, v.y, v.z]
      for (const id of ['idle', 'a', 'b', 'c', 'q', 'e', 'f', 'r', 'dash', 'links', 'run', 'pivot']) {
        const lines = (report[id] = [])
        state.reset()
        const g = qa.g
        if (dist) {
          g.x = 0
          g.z = dist
          g.yaw = Math.PI
        }
        frame(0.12, false)
        for (const side of foot) side.prev = null
        let f = 0,
          key = id,
          prev
        if ('abc'.includes(id)) {
          g.chain = 'abc'.indexOf(id)
          g.chainUntil = 1
          g.press('attack')
        } else if (id === 'links') g.press('attack')
        else if (id !== 'idle' && id !== 'run' && id !== 'pivot') g.press(id)
        const running = id === 'run' || id === 'pivot'
        function input(code, down) {
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
        }
        for (let n = 0; n < 16 * hz; n++) {
          if (id === 'links' && g.action) {
            const a = g.action
            if (a.t >= a.move.cancel - 1 / 120 && a !== prev) {
              const k = { a: 'attack', b: 'attack', c: 'q', q: 'e', e: 'f', f: 'r' }[a.id]
              if (k) g.press(k)
              prev = a
            }
          }
          if (running && n === 0) input('KeyS', true)
          if (id === 'pivot') {
            if (n === Math.round(hz * 0.41)) {
              input('KeyS', false)
              input('KeyD', true)
            }
            if (n === Math.round(hz * 0.78)) {
              input('KeyD', false)
              g.press('attack')
            }
            if (n === Math.round(hz * 1.53)) input('KeyW', true)
            if (n === Math.round(hz * 2.14)) input('KeyW', false)
          }
          frame(1 / hz, false)
          if (id === 'idle' || running) {
            if (n > hz * (id === 'pivot' ? 2.86 : running ? 1.6 : 2.6)) break
          } else if (!g.action) break
          key = g.action?.id || id
          f = (g.action?.t ?? n / hz) * 60
          if (lines.length && lines.at(-1).key === key && Math.abs(lines.at(-1).f - f) < 1e-7) continue
          const row = {
            key,
            f,
            t: g.time,
            root: [g.x, g.z, g.yaw],
            hip: hero.nodes.Hips.getWorldPosition(v).toArray(),
            tip: hero.undertow.tip.toArray(),
            roll: [],
          }
          for (const s of foot) {
            let idx = 0,
              y = Infinity
            for (const i of s.idx) {
              model.getVertexPosition(i, v).applyMatrix4(model.matrixWorld)
              if (v.y < y) {
                idx = i
                y = v.y
              }
            }
            const ankle = s.foot.getWorldPosition(v).toArray()
            const knee = s.knee.getWorldPosition(v).toArray()
            const rot = s.foot.getWorldQuaternion(q).toArray()
            let slide = 0
            if (s.prev && y < 0.017 && s.prev.y < 0.017) {
              model.getVertexPosition(s.prev.idx, v).applyMatrix4(model.matrixWorld)
              slide = Math.hypot(v.x - s.prev.x, v.z - s.prev.z)
            }
            model.getVertexPosition(idx, v).applyMatrix4(model.matrixWorld)
            s.prev = { idx, x: v.x, z: v.z, y }
            row.roll.push({ y, ankle, knee, rot, slide, sole: read() })
          }
          lines.push(row)
        }
        if (running) input('KeyS', false)
      }
      return report
    },
    [+HZ, +RANGE],
  )
  const dest = 'work/record/undertow/step'
  mkdirSync(dest, { recursive: true })
  writeFileSync(dest + '/' + RECORD + '.json', JSON.stringify(rows))
  assert.deepEqual([...new Set(rows.links.map((r) => r.key))], ['a', 'b', 'c', 'q', 'e', 'f', 'r'])
  const deck = rows.r.filter(({ f }) => f > 91 && f < 125)
  // At striking distance the rear toe carries the weight until the other
  // boot is down. A hovering character would also have zero measured slip.
  for (const [id, side, range, end] of [
    ['a', 0, 1.58, 11],
    ['b', 1, 1.61, 11],
    ['f', 0, 1.77, 13],
  ]) {
    const distance = +RANGE || Math.hypot(...rows[id][0].root.slice(0, 2))
    if (id !== 'f') {
      const landing = rows[id].filter(({ f }) => f >= 11 && f <= 15)
      assert.ok(landing.length)
      for (const { f, roll } of landing)
        assert.ok(roll[1 - side].y < 0.017, id + ' leading heel failed to catch at ' + f)
      // A long chase must read as a jump, not two boots skimming the ground.
      if (distance >= range + 0.95) {
        const apex = rows[id].filter(({ f }) => f >= 6 && f <= 8)
        assert.ok(
          apex.some(({ roll }) => roll.every(({ y }) => y > 0.17)),
          id + ' lost stride height',
        )
      }
    }
    if ((id === 'f' ? Math.abs(distance - range) : distance - range) > 0.22) continue
    const push = rows[id].filter(({ f }) => f >= 4 && f <= end)
    assert.ok(push.length)
    for (const row of push) assert.ok(row.roll[side].y < 0.017, id + ' lost support at ' + row.f)
  }
  assert.ok(deck.length > 0)
  for (const sample of deck)
    for (const { y } of sample.roll)
      assert.ok(Math.abs(y - 5.964) < 0.006, 'Boot detached from the anchor at ' + sample.f)
  for (const [id, frames] of Object.entries(rows)) {
    assert.ok(frames.length, id)
    const summary = [0, 1].map((i) => {
      let total = 0,
        peak = 0,
        when = 0,
        framesDown = 0
      for (const row of frames) {
        const { y, slide } = row.roll[i]
        if (y < 0.017) framesDown++
        if (slide > peak) {
          peak = slide
          when = row.f
        }
        total += slide
      }
      return [total * 100, peak * 1000, when, framesDown].map((n) => +n.toFixed(2))
    })
    console.log(id, 'R / L  [travel cm, worst step mm, frame, samples down]', ...summary)
    for (const [travel, peak, , contact] of summary) {
      assert.ok(contact > 0, id + ' never plants a foot')
      // At the arena rim a running character can be deflected by the wall.
      if ((id !== 'run' && id !== 'pivot') || (!RANGE && +HZ === 120)) {
        assert.ok(travel < 4, id + ' boot travels ' + travel + ' cm during support')
        assert.ok(peak < 16, id + ' boot moves ' + peak + ' mm between contact samples')
      }
    }
    if (LOG?.split(',').includes(id))
      for (const { f, root, hip, roll } of frames)
        if (Math.abs(f - Math.round(f)) < 0.26 && Math.round(f) % 2 === 0)
          console.log(
            id,
            [f, root[1], hip[1], ...roll.flatMap((o) => [o.y, o.ankle[0], o.ankle[2], o.slide * 1000])]
              .map((v) => v.toFixed(3))
              .join(' '),
          )
  }
} finally {
  await browser.close()
}
