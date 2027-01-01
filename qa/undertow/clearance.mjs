// Test the deformed triangles after both the Blender action and the in-game
// transition / support solve. A blade-to-knee distance misses a buried elbow.
import assert from 'node:assert/strict'
import { NodeIO } from '@gltf-transform/core'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { corsairStride, runSpeed } from '../../src/gait.js'
const {
  BASE = 'http://127.0.0.1:5358/',
  HZ = '120',
  RECORD = 'clearance',
  MOVES,
  RANGE = '4.2',
} = process.env
const cases = (MOVES || 'run,stride,idle,dash,a,b,c,q,e,f,r,links,pivot').split(',').flatMap((id) => {
  if (id !== 'entries') return [{ id }]
  // Trigger each starter at twelve different points in a running cycle.
  const cycle = corsairStride.distance / runSpeed
  return ['a', 'dash', 'q', 'e', 'f', 'r'].flatMap((id) =>
    Array.from({ length: 12 }, (_, phase) => ({ id, phase, lead: 0.18 + (phase * cycle) / 12 })),
  )
})
// Classify the shirt before equipping it. A sleeve vertex following RightGuard
// must still be tested against the metal, even if they now share a joint.
const rig = (await new NodeIO().read('public/assets/rig.glb')).getRoot()
const joints = rig.listSkins()[0].listJoints()
const [shirt] = rig.listMeshes()[0].listPrimitives()
const indices = shirt.getAttribute('JOINTS_0').getArray()
const weights = shirt.getAttribute('WEIGHTS_0').getArray()
const upperArm = []
for (let i = 0; i < weights.length; i += 4) {
  let at = i
  for (let k = i + 1; k < i + 4; k++) if (weights[k] > weights[at]) at = k
  if (joints[indices[at]].getName() === 'RightArm') upperArm.push(i / 4)
}
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(BASE + '?style=undertow&qa&noFX')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const report = await page.evaluate(
    ([hz, cases, range, arm]) => {
      qa.freeze()
      const { hero, state } = qa
      const { blade, gun, tip } = hero.undertow
      const skin = hero.obj.getObjectByProperty('isSkinnedMesh', true)
      const vec = () => tip.clone()
      const { min, max, abs } = Math
      // Split in bind space, refit the same tree in world space each sample.
      function geometry(mesh) {
        const { position } = mesh.geometry.attributes
        const p = Array.from({ length: position.count }, (_, i) => vec().fromBufferAttribute(position, i))
        const index = mesh.geometry.index.array
        function group(accept) {
          const faces = []
          for (let i = 0; i < index.length; i += 3) {
            const a = index[i],
              b = index[i + 1],
              c = index[i + 2]
            if (!accept || accept(a, b, c)) faces.push([p[a], p[b], p[c]])
          }
          function build(faces) {
            const node = { lo: vec(), hi: vec(), faces }
            if (faces.length < 9) return node
            let axis,
              span = -1
            for (const k of ['x', 'y', 'z']) {
              let lo = Infinity,
                hi = -Infinity
              for (const [a] of faces) {
                lo = min(lo, a[k])
                hi = max(hi, a[k])
              }
              if (hi - lo > span) {
                axis = k
                span = hi - lo
              }
            }
            faces.sort((u, v) => u[0][axis] - v[0][axis])
            const mid = faces.length >> 1
            node.a = build(faces.slice(0, mid))
            node.b = build(faces.slice(mid))
            return node
          }
          if (!faces.length) throw Error('Empty collision region on ' + mesh.name)
          return build(faces)
        }
        function update() {
          for (let i = 0; i < p.length; i++)
            mesh.getVertexPosition(i, p[i]).applyMatrix4(mesh.matrixWorld)
        }
        return { group, update, p }
      }
      function refit(n) {
        const { a, b, lo, hi } = n
        if (a) {
          refit(a)
          refit(b)
          lo.copy(a.lo).min(b.lo)
          hi.copy(a.hi).max(b.hi)
        } else {
          lo.setScalar(Infinity)
          hi.setScalar(-Infinity)
          for (const face of n.faces)
            for (const p of face) {
              lo.min(p)
              hi.max(p)
            }
        }
      }
      const u = vec(),
        v = vec(),
        r = vec(),
        s = vec(),
        p = vec(),
        q = vec()
      // Two-sided segment / triangle test. Test all six edges so narrow
      // projections of the guard and the elbow cannot pass between samples.
      function segment(x, y, [a, b, c]) {
        u.subVectors(b, a)
        v.subVectors(c, a)
        r.subVectors(y, x)
        p.crossVectors(r, v)
        const d = u.dot(p)
        if (abs(d) < 1e-13) return false
        s.subVectors(x, a)
        const h = s.dot(p) / d
        if (h < 0 || h > 1) return false
        q.crossVectors(s, u)
        const k = r.dot(q) / d
        if (k < 0 || h + k > 1) return false
        const t = v.dot(q) / d
        return t > 0 && t < 1
      }
      function edges([a, b, c], tri) {
        return segment(a, b, tri) || segment(b, c, tri) || segment(c, a, tri)
      }
      let region
      function clash(a, b) {
        const { lo, hi } = a
        if (
          hi.x < b.lo.x ||
          lo.x > b.hi.x ||
          hi.y < b.lo.y ||
          lo.y > b.hi.y ||
          hi.z < b.lo.z ||
          lo.z > b.hi.z
        )
          return false
        if (a.a && (!b.a || a.faces.length >= b.faces.length)) return clash(a.a, b) || clash(a.b, b)
        if (b.a) return clash(a, b.a) || clash(a, b.b)
        for (const i of a.faces)
          for (const j of b.faces)
            if (edges(i, j) || edges(j, i)) {
              region = j[0].joint
              return true
            }
        return false
      }
      const { position, skinIndex, skinWeight } = skin.geometry.attributes
      const character = geometry(skin),
        sword = geometry(blade),
        pistol = geometry(gun)
      const plate = new Set(hero.spear.actions.plates.RightGuard)
      const sleeve = new Set(arm.filter((i) => !plate.has(i)))
      const regions = Array.from({ length: position.count }, (_, i) => {
        let at = 0
        for (let k = 1; k < 4; k++)
          if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, at)) at = k
        const joint = sleeve.has(i) ? 'RightArm' : skin.skeleton.bones[skinIndex.getComponent(i, at)].name
        character.p[i].joint = joint
        if (/Arm|Shoulder|Hand|Guard/.test(joint)) {
          // Leave the connected armpit seam out of the arm/body check.
          if (/Hand|ForeArm/.test(joint) || (/Arm/.test(joint) && abs(position.getX(i)) > 0.257))
            return joint.startsWith('Right') ? 'right' : 'left'
          return 'shoulder'
        }
        return 'body'
      })
      const trees = { blade: sword.group(), gun: pistol.group() }
      // The padded underside seats into the cloth. Test the exposed faces
      // whose normals point away from the upper-arm axis in the bind pose.
      const bind = (bone) =>
        vec().setFromMatrixPosition(
          skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(bone)].clone().invert(),
        )
      const shoulder = bind(hero.nodes.RightArm)
      const axis = bind(hero.nodes.RightForeArm).sub(shoulder).normalize()
      trees.shell = character.group((i, j, k) => {
        if (!plate.has(i)) return false
        const a = character.p[i],
          b = character.p[j],
          c = character.p[k]
        const radial = vec()
          .copy(a)
          .add(b)
          .add(c)
          .multiplyScalar(1 / 3)
          .sub(shoulder)
        radial.addScaledVector(axis, -radial.dot(axis))
        return vec().subVectors(b, a).cross(vec().subVectors(c, a)).dot(radial) > 0
      })
      trees.sleeve = character.group((a, b, c) => sleeve.has(a) && sleeve.has(b) && sleeve.has(c))
      for (const key of ['right', 'left', 'body'])
        trees[key] = character.group(
          (a, b, c) => regions[a] === key && regions[b] === key && regions[c] === key,
        )
      const pairs = [
        ['sleeve', 'shell'],
        ['right', 'body'],
        ['left', 'body'],
        ['blade', 'body'],
        ['gun', 'body'],
        ['right', 'left'],
        ['blade', 'left'],
        ['gun', 'right'],
        ['gun', 'blade'],
      ]
      const results = {}
      for (const { id, phase, lead } of cases) {
        state.reset()
        const { g } = qa
        // The straight lane clears the dummy. The centre lane also tests
        // the blocked stride and the transition into guard.
        Object.assign(g, id === 'stride' ? { x: -3, z: -5, yaw: 0 } : { x: 0, z: -range, yaw: 0 })
        hero.update(g, 0.25)
        if (lead) {
          for (let k = 0; k < Math.round(lead * hz); k++) hero.update(g, g.tick(1 / hz, 0, -1, false))
        }
        if ('abc'.includes(id)) {
          g.chain = 'abc'.indexOf(id)
          g.chainUntil = 1
          g.press('attack')
        } else if (id === 'links') g.press('attack')
        else if (!['run', 'stride', 'idle', 'pivot'].includes(id)) g.press(id)
        const frames = []
        results[lead ? id + '@' + phase : id] = frames
        let prev
        for (let n = 0; n < (lead ? 0.145 : 16) * hz; n++) {
          const t = n / hz
          if (
            id === 'links' &&
            g.action &&
            g.action.t >= g.action.move.cancel - 1 / 120 &&
            g.action !== prev
          ) {
            prev = g.action
            const next = { a: 'attack', b: 'attack', c: 'q', q: 'e', e: 'f', f: 'r' }[prev.id]
            if (next) g.press(next)
          }
          if (id === 'pivot' && n === Math.round(0.8 * hz)) g.press('attack')
          const forward =
            (id === 'stride' && t < 2.17) ||
            (id === 'run' && t < 1.12) ||
            (id === 'pivot' && (t <= 0.48 || (t > 1.5 && t < 2.1)))
          const dt = g.tick(1 / hz, +(id === 'pivot' && t > 0.48 && t < 0.8), +forward, false)
          hero.update(g, dt)
          if (!dt) continue
          if (t >= ({ run: 1.55, stride: 2.6, pivot: 2.6, idle: 2.6 }[id] ?? 0) && !g.action) break
          for (const obj of [character, sword, pistol]) obj.update()
          for (const tree of Object.values(trees)) refit(tree)
          const hits = []
          for (const [a, b] of pairs) if (clash(trees[a], trees[b])) hits.push(a + '-' + (region || b))
          frames.push({ key: g.action?.id ?? id, f: +((g.action?.t ?? g.time) * 60).toFixed(2), hits })
        }
      }
      return results
    },
    [+HZ, cases, +RANGE, upperArm],
  )
  const dir = 'work/record/undertow/rework'
  mkdirSync(dir, { recursive: true })
  writeFileSync(dir + '/' + RECORD + '.json', JSON.stringify(report))
  let total = 0
  for (const [id, frames] of Object.entries(report)) {
    const hits = frames.filter((f) => f.hits.length)
    total += hits.length
    const first = {}
    for (const row of hits) for (const key of row.hits) first[key] ??= row.key + ' ' + row.f
    console.log(id, hits.length + '/' + frames.length, first)
    assert.ok(frames.length)
    if (id === 'links')
      assert.deepEqual([...new Set(frames.map((row) => row.key))], ['a', 'b', 'c', 'q', 'e', 'f', 'r'])
  }
  assert.deepEqual(errors, [])
  assert.equal(total, 0, 'Arm or weapon crossing on sampled triangles')
} finally {
  await browser.close()
}
