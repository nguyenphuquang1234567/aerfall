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
  const summary = await page.evaluate(async () => {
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
    const strikes = [0, 0, 0]
    const u = ink.getObjectByName('The last footfall').material.uniforms
    const poses = rig.children.filter((o) => o.name.includes('negative'))
    const ash = rig.children.find((o) => o.isInstancedMesh)
    const sword = scene.getObjectByName('Yatsufusa')
    const tip = () => sword.localToWorld(qa.camera.position.clone().set(0.068, 1.027, 0))
    const clean = () => {
      ok(!rig.visible && !ink.visible && poses.every((o) => !o.visible) && !ash.count, 'Stale summon')
      ok(!arm.visible && !blades.drawRange.count, 'Stale weapon effect')
    }
    let peak = 0
    function seek(t) {
      for (let j = 0; j < 400 && f.cast && f.cast.t < t; j++) {
        frame(1 / 60, false)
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
        const band = ink.getObjectByName('Blood and soot').geometry
        ok(band.drawRange.count <= band.index.count, 'Ribbon overflow')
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
          for (let i = 0; i < strikes.length; i++)
            if (Math.abs(f.cast.t - f.cast.beats[i]) < 0.05) strikes[i] = Math.max(strikes[i], n / 3)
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
    ok(
      strikes.every((count) => count > 0),
      'Missing contact geometry',
    )
    ok(point.distanceTo(tip()) < 0.015, 'Grip drift')
    seek(4.41)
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
    return { damage, contacts: a.fired, peak, clips: keys.size, strikes }
  })
  assert.equal(summary.damage, 11050)
  assert.equal(summary.contacts, 4)
  assert.equal(summary.clips, 13)
  assert.deepEqual(errors, [])
  console.log(summary)
} finally {
  await browser.close()
}
