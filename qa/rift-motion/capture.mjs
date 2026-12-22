// Run with Vite active. Use --film for a fixed follow camera or --bones for the local joint tracks.
import { chromium } from 'playwright'
import fs from 'node:fs'
const film = process.argv.includes('--film'),
  bones = process.argv.includes('--bones')
const out = 'work/record/rift-motion/' + (process.env.TAKE || 'after')
const fps = Number(process.env.FPS || 60)
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const [mode, name, actions] of [
    ['rift', 'Ilyra', ['reprise', 'strings', 'keys', 'surge', 'cathedral', 'lastBow']],
    ['clockrose', 'Mirelle', ['briar', 'lunge', 'flock', 'echo', 'dial', 'cocoon']],
    ['sayo', 'Sayo', ['rake', 'sever', 'wire', 'dive', 'murder', 'silence']],
  ]) {
    const dir = out + '/' + name
    fs.mkdirSync(dir, { recursive: true })
    const p = await b.newPage({ viewport: { width: 640, height: 720 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
    })
    await p.goto('http://127.0.0.1:' + (process.env.PORT || 5177) + '/?mode=' + mode)
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    await p.exposeFunction('writeFrame', (i, data) =>
      fs.writeFileSync(dir + '/' + i + '.jpg', Buffer.from(data, 'base64')),
    )
    const stats = await p.evaluate(
      async ({ mode, name, actions, fps, film, bones }) => {
        qa.freeze()
        const { scene, frame, camera, state, effects, pipe } = qa
        const root = scene.getObjectByName(name)
        const scarf = []
        scene.traverse((o) => {
          if (o.name.startsWith('ScarfTail')) scarf.push(o)
        })
        const skin = root.getObjectByProperty('isSkinnedMesh', true)
        const joints = [
          'Hips',
          'Head',
          'LeftHand',
          'RightHand',
          mode === 'rift' ? 'Bone_008' : 'LeftFoot',
          'RightFoot',
          'LeftLeg',
          'RightLeg',
        ].map((k) => root.getObjectByName(k))
        const v = root.position.clone()
        const rows = {},
          clip = [],
          names = skin.skeleton.bones.map((x) => x.name)
        let index = 0
        for (const id of ['sequence', 'turn', 'intro', ...actions]) {
          state.reset()
          const g = qa.g,
            f = g.field
          if (id === 'intro') f.enter(g)
          else {
            f.begin(g)
            f.idle = 100
            g.x = f.ox = f.oz = f.yaw = 0
            g.z = 7
            f.resolve(g)
            for (let j = 0; j < fps / 4; j++) frame(1 / fps, false)
            if (id === 'sequence') {
              if (mode === 'rift') f.approach(g, actions[0])
              else f.leap(g, actions[0])
            } else if (id !== 'turn') f.conduct(g, id)
          }
          const duration =
            id === 'sequence' ? 4 : id === 'intro' ? 8 : id === 'turn' ? 3 : f.cast.length + 0.35
          const row = (rows[id] = [])
          for (let i = 0; i < Math.round(duration * fps); i++) {
            if (id === 'turn') {
              const u = (i + 1) / fps
              const a = 1.51 * Math.sin((Math.PI * u) / 1.5) ** 3
              g.x = Math.sin(a) * 7
              g.z = Math.cos(a) * 7
              f.resolve(g)
            }
            frame(1 / fps, false)
            row.push(joints.flatMap((n) => n.getWorldPosition(v).toArray()))
            if (id !== 'sequence' && id !== 'turn') continue
            if (bones && id === 'sequence')
              clip.push([
                [f.ox, root.position.y, f.oz, ...root.quaternion.toArray()],
                ...skin.skeleton.bones.map((n) => [...n.position.toArray(), ...n.quaternion.toArray()]),
              ])
            if (film) {
              root.visible = true
              qa.hero.obj.visible = false
              for (const strand of scarf) strand.visible = false
              effects.visible = false
              const a = id === 'turn' ? 0 : mode === 'clockrose' ? 0.6 : mode === 'sayo' ? -0.31 : 0.24
              const y = 1.14 + 0.88 * root.position.y
              camera.position.set(5.7 * Math.sin(a), y + 0.6, 5.7 * Math.cos(a))
              camera.lookAt(0, y, 0)
              camera.fov = id === 'turn' ? 30 : 34
              camera.updateProjectionMatrix()
              pipe.draw(0, g)
              await window.writeFrame(
                index++,
                document.querySelector('#game').toDataURL('image/jpeg', 0.95).split(',')[1],
              )
            }
          }
        }
        return { rows, names, clip }
      },
      { mode, name, actions, fps, film, bones },
    )
    if (errors.length) throw new Error(errors.join('\n'))
    fs.writeFileSync(dir + '/joints.json', JSON.stringify(stats.rows))
    if (bones)
      fs.writeFileSync(dir + '/pose.json', JSON.stringify({ fps, names: stats.names, clip: stats.clip }))
    console.log(
      name,
      Object.entries(stats.rows)
        .map(([id, x]) => id + ' ' + x.length)
        .join(' '),
    )
    await p.close()
  }
} finally {
  await b.close()
}
