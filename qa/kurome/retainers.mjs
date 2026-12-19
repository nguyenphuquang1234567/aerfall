import assert from 'node:assert/strict'
import { chromium } from 'playwright'

// Static lock, palette snapshots at each actual pose, clean recast,
// stagger before the slam, and death immediately after the dash.
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome&difficulty=hard')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('Enter')
  await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  async function inspect(hz) {
    qa.freeze()
    const { g, scene, effects, sfx, frame } = qa
    const f = g.field
    await sfx.ready
    const ok = (condition, msg) => {
      if (!condition) throw Error(msg)
    }
    f.conduct(g, 'retainers')
    const a = f.cast,
      hp = f.life
    const keys = new Set([...a.music.map((row) => row[1]), ...a.orders.map((row) => row[4])])
    for (const name of keys) ok(sfx.buffers['kn_' + name]?.duration, 'Missing ' + name)
    frame(0)
    const rig = scene.getObjectByName('Three Before Me')
    const guards = ['The Rook', 'The Mourner', 'The Headsman'].map((n) => rig.getObjectByName(n))
    for (const body of guards) {
      const { position, joint, finish } = body.geometry.attributes
      ok(
        position.array.every((x) => Number.isFinite(x) && Math.abs(x) < 3),
        body.name + ' extent',
      )
      ok(
        joint.array.every((x) => x >= 0 && x < body.material.uniforms.bones.value.length),
        'Unknown joint',
      )
      ok(
        finish.array.every((x) => x >= 0 && x <= 1),
        'Invalid material or fabric weight',
      )
    }
    const ink = effects.getObjectByName('Retainers • ink')
    const arm = ink.getObjectByName('Three Before Me • armaments')
    const blades = arm.geometry
    const strikes = [0, 0, 0, 0]
    const band = ink.getObjectByName('Blood and soot').geometry
    const u = ink.getObjectByName('The last footfall').material.uniforms
    const poses = rig.children.filter((o) => o.name.includes('negative'))
    const ash = rig.children.find((o) => o.isInstancedMesh)
    const sword = scene.getObjectByName('Yatsufusa')
    const tip = () => sword.localToWorld(qa.camera.position.clone().set(0.07, 1.027, 0))
    function edge(i) {
      if (i === 3) {
        const v = tip()
        v.x += f.ox
        v.z += f.oz
        return v
      }
      // The hook and axe cheek are measured in the weapon joint's frame.
      const v = qa.camera.position.clone()
      if (i === 0) v.set(0, 0, 2.299)
      else if (i === 1) v.set(0.7625, 0, 2.183 + 0.162 * 0.5 ** 0.73 * 1.37)
      else v.set(0, -0.43 - 0.231 * Math.sin(0.62 * Math.PI) - 0.041 * 0.38, 0.511 + 1.182 * 0.62)
      return v.applyMatrix4(guards[i].material.uniforms.bones.value[3]).applyMatrix4(guards[i].matrix)
    }
    const clean = () => {
      ok(!rig.visible && !ink.visible && poses.every((o) => !o.visible) && !ash.count, 'Stale summon')
      ok(!arm.visible && !blades.drawRange.count, 'Stale weapon effect')
    }
    let peak = 0
    function seek(t) {
      for (let j = 0; j < 400 && f.cast && f.cast.t < t; j++) {
        frame(1 / hz, false)
        if (!f.cast) break
        const p = f.current
        if (p) {
          ok(u.index.value === p.index, 'Wrong threat')
          ok(u.base.value.x === p.sx && u.base.value.y === p.sz && u.shape.value.x === p.r, 'Area drift')
          ok(u.axis.value.x === p.s && u.axis.value.y === p.c, 'Heading drift')
        }
        ok(qa.camera.matrixWorld.elements.every(Number.isFinite), 'Camera')
        const eye = qa.camera.position
        if (f.cast.t <= 0.98) {
          const range = Math.hypot(eye.x - g.x, eye.z - g.z)
          ok(range > 5.5 && range < 7.8 && eye.y > 2.6, 'Camera left Liora during sword plant')
          ok(qa.camera.fov >= 49 && qa.camera.fov <= 56, 'Sword plant zoom')
        }
        if (f.cast.t >= 0.98) {
          const m = qa.camera.matrixWorld.elements
          const yaw = Math.atan2(m[8], m[10]) - qa.cam.yaw
          ok(Math.cos(yaw) > 0.99999 && Math.abs(m[1]) < 0.002, 'Forced turn or roll')
          ok(Math.abs(eye.y - 4.98) < 0.015, 'Off melee camera height')
          ok(Math.abs(eye.x - g.x - 6.85 * Math.sin(qa.cam.yaw)) < 0.015, 'Forced horizontal pan')
          ok(Math.abs(eye.z - g.z - 6.85 * Math.cos(qa.cam.yaw)) < 0.015, 'Unexpected zoom')
          ok(Math.abs(qa.camera.fov - 55) < 0.01, 'FOV pumped on impact')
        }
        for (const body of guards)
          if (body.visible) {
            const frames = body.material.uniforms.bones.value
            for (const [id, z] of [
              [9, -0.224],
              [15, 0.224],
            ]) {
              const socket = qa.camera.position.clone().set(0, 0, z).applyMatrix4(frames[3])
              ok(
                socket.distanceTo(qa.camera.position.clone().setFromMatrixPosition(frames[id])) < 0.001,
                'Detached grip',
              )
            }
          }
        for (const body of rig.children) {
          if (!body.visible) continue
          ok(body.matrixWorld.elements.every(Number.isFinite), 'Lost ' + body.name)
          for (const m of body.material.uniforms?.bones?.value ?? [])
            ok(m.elements.every(Number.isFinite), 'Bone')
        }
        ok(
          ash.count <= ash.instanceMatrix.count &&
            ash.instanceMatrix.array.subarray(0, 16 * ash.count).every(Number.isFinite),
          'Ash',
        )
        ok(band.drawRange.count <= band.index.count, 'Ribbon overflow')
        if (f.cast.t > 0.51 && f.cast.t < 0.8)
          ok(band.drawRange.count && band.attributes.paint.getX(0) === 2, 'Missing summon pulse')
        if (f.cast.t > 0.9)
          for (let j = 0; j < band.drawRange.count; j += 3)
            ok(band.attributes.paint.getX(band.index.getX(j)) !== 2, 'Pulse after summon')
        if (arm.visible) {
          const n = blades.drawRange.count
          ok(n > 0 && n % 3 === 0 && n <= blades.index.count, 'Weapon index overflow')
          let last = 0
          for (let j = 0; j < n; j++) last = Math.max(last, blades.index.array[j])
          for (const attr of Object.values(blades.attributes)) {
            ok(last < attr.count, 'Weapon vertex overflow')
            ok(
              attr.array.subarray(0, (last + 1) * attr.itemSize).every(Number.isFinite),
              'Weapon geometry',
            )
          }
          const { position, profile } = blades.attributes
          for (let j = 0; j <= last; j++) {
            const i = profile.getZ(j)
            if (i > 3 || profile.getX(j) !== 1 || profile.getY(j) !== 0) continue
            if (Math.abs(f.cast.t - f.cast.beats[i]) < 0.05) strikes[i]++
            if (i > 0 || f.cast.t < f.cast.beats[0] - 0.039) {
              const actual = qa.camera.position.clone().fromBufferAttribute(position, j)
              ok(actual.distanceTo(edge(i)) < 0.001, 'Detached edge ' + i)
            }
          }
        }
        peak = Math.max(ash.count, peak)
      }
      frame(0)
    }
    seek(0.57)
    const point = tip()
    ok(Math.abs(point.y) < 0.075, 'Not planted')
    seek(1.58)
    for (const body of guards) ok(body.visible, body.name)
    ok(point.distanceTo(tip()) < 0.015, 'Grip slipped')
    seek(3.54)
    ok(point.distanceTo(tip()) < 0.015, 'Grip drift')
    seek(4.41)
    ok(
      strikes.every((count) => count > 0),
      'Missing contact geometry',
    )
    ok(poses.length === 3 && poses.every((o) => o.visible), 'Exposure count')
    const palettes = poses.map((o) => o.material.uniforms.bones.value)
    for (let i = 1; i < 3; i++) {
      ok(poses[i].position.distanceTo(poses[i - 1].position) > 0.18, 'Coincident shadows')
      ok(
        palettes[i].some((m, k) => Math.abs(m.elements[1] - palettes[i - 1][k].elements[1]) > 0.05),
        'Identical pose',
      )
    }
    const damage = hp - f.life
    seek(5.52)
    clean()
    f.life = hp
    f.conduct(g, 'retainers')
    seek(1.36)
    ok(
      poses.every((o) => !o.visible),
      'Stale exposure',
    )
    f.poise = 0
    frame(1 / 60)
    ok(!f.cast && f.open && !sfx.story, 'Stagger cleanup')
    clean()
    f.open = 0
    f.poise = 10300
    f.conduct(g, 'retainers')
    seek(1.32)
    const yaw = qa.cam.yaw
    qa.cam.orbit(96, 0)
    seek(4.26)
    g.press('attack')
    seek(4.9)
    ok(f.cast.marks[3].parried, 'Missed final parry')
    ok(Math.abs(qa.cam.yaw - yaw + 0.48) < 0.001, 'Lost manual heading through parry')
    f.end(g, false)
    frame(0)
    clean()
    return { hz, damage, contacts: a.fired, peak, clips: keys.size, strikes }
  }
  const summary = await page.evaluate(inspect, Number(process.env.HZ ?? 60))
  assert.equal(summary.damage, 11050)
  assert.equal(summary.contacts, 4)
  assert.equal(summary.clips, 13)
  assert.deepEqual(errors, [])
  console.log(summary)
} finally {
  await browser.close()
}
