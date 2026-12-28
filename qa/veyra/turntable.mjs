import { dodge } from './dodge.js'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
const orrery = process.argv.includes('--orrery')
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const out = spawn(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-framerate',
    orrery ? '60' : '30',
    '-i',
    '-',
    '-threads',
    '4',
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '17',
    '-preset',
    'veryfast',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    orrery ? 'Veyra-Midnight-Orrery-Motion.mp4' : 'Veyra-Motion.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const done = once(out, 'exit')
try {
  const page = await b.newPage({ viewport: { width: 960, height: 540 } })
  page.on('pageerror', (e) => console.error(e))
  const url = process.env.VEYRA_URL || 'http://127.0.0.1:5177/?mode=veyra'
  await page.goto(url + (orrery ? '&difficulty=hard' : ''))
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  if (orrery) await page.evaluate('window.dodge=' + dodge.toString())
  await page.evaluate(async (isolate) => {
    const T = await import('/node_modules/three/build/three.module.js')
    qa.freeze()
    const boss = qa.scene.getObjectByName('Veyra')
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d')
    const view = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(36, 512 / 740, 0.05, 70)
    view.setSize(1536, 740)
    canvas.width = 1536
    canvas.height = 824
    const bg = ctx.createLinearGradient(0, 0, 0, 824)
    bg.addColorStop(0, '#191129')
    bg.addColorStop(0.6, '#675277')
    bg.addColorStop(1, '#24172e')
    boss.traverse((o) => {
      if (!isolate) return o.layers.enable(12)
      if (!o.isSkinnedMesh) return
      o.layers.enable(12)
      // A neutral turntable should preserve the albedo even at full eclipse.
      const shade = o.material.onBeforeCompile
      o.material.onBeforeCompile = (shader, renderer) => {
        shade(shader, renderer)
        shader.uniforms.moonlight = { value: 0 }
        shader.uniforms.castLight = { value: new T.Color(0) }
      }
    })
    camera.layers.set(12)
    for (const o of qa.scene.children) if (o.isLight) o.layers.enable(12)
    qa.scene.background = null
    let cutAt = 0
    window.clip = (id) => {
      const cut = id.endsWith('-cut')
      if (cut) id = id.slice(0, -4)
      cutAt = 0
      qa.state.reset()
      const g = qa.g,
        f = g.field
      if (id === 'intro') f.enter(g)
      else f.begin(g)
      f.idle = 50
      f.oz = 0
      g.z = 6
      f.resolve(g)
      qa.frame(0.01, false)
      if (id === 'jump') f.approach(g, 'maw')
      else if (id === 'defeat') f.end(g, true)
      else if (id === 'broken') f.open = 2.75
      else if (id !== 'intro' && id !== 'idle' && id !== 'turn') f.conduct(g, id)
      if (id === 'orrery') {
        qa.input.read = () => {
          if (f.cast?.id !== id) return [0, 0]
          const [x, z] = window.dodge(f)
          const d = Math.hypot(x, z)
          return d > 0.17 ? [x / d, z / d] : [0, 0]
        }
      }
      if (cut) {
        f.phase = 3
        cutAt = f.cast.length * (id === 'hex' ? 0.36 : 0.15)
        while (f.cast.t < cutAt - 0.7) qa.frame(1 / 60, false)
        return [f.cast.name + '  ·  interrupted  /  ½ speed', 3.7]
      }
      return [
        f.cast?.name ??
          {
            intro: 'Prologue',
            turn: 'Pivot',
            idle: 'Idle',
            jump: 'Mirror step',
            defeat: 'Dissolve',
            broken: 'Guard break',
          }[id],
        f.cast?.length ??
          { intro: 8.38, turn: 3.98, idle: 1.98, jump: 1.11, defeat: 1.95, broken: 2.732 }[id],
      ]
    }
    window.render = (label, k) => {
      view.setScissorTest(true)
      const orbit = qa.g.field.cast?.id === 'orrery'
      for (const frame of cutAt || orbit ? [k - 1] : [2 * k - 2, 2 * k - 1]) {
        if (cutAt && qa.g.field.cast?.t >= cutAt) qa.g.damage(qa.g.hp)
        if (label === 'Pivot') {
          qa.g.x = 3 * Math.sin(frame / 29)
          qa.g.z = 3 * Math.cos(frame / 29)
        }
        qa.frame(1 / 60, false)
      }
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 1536, 824)
      for (let j = 0; j < 3; j++) {
        const angle = [0, 1.47, Math.PI][j] + (label === 'Pivot' ? 0 : boss.rotation.y)
        const { x, y: h, z } = boss.position
        const distance = qa.g.field.cast?.id === 'orrery' ? 4.22 : 3.71
        camera.position.set(x + distance * Math.sin(angle), 1.24 + h, z + distance * Math.cos(angle))
        camera.lookAt(x, 1.03 + h, z)
        view.setViewport(512 * j, 0, 512, 740)
        view.setScissor(512 * j, 0, 512, 740)
        view.render(qa.scene, camera)
        ctx.fillStyle = '#efb694'
        ctx.font = '500 16px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(['FRONT', 'SIDE', 'BACK'][j], 256 + j * 512, 736)
      }
      ctx.drawImage(view.domElement, 0, 0)
      ctx.fillStyle = '#170f25'
      ctx.fillRect(0, 752, 1536, 72)
      ctx.fillStyle = '#fff4da'
      ctx.font = 'bold 34px Georgia'
      ctx.textAlign = 'left'
      ctx.fillText('Veyra', 36, 797)
      ctx.font = '28px Georgia'
      ctx.textAlign = 'center'
      ctx.fillText(label, 768, 796)
      ctx.textAlign = 'right'
      ctx.font = '20px monospace'
      ctx.fillStyle = '#efb694'
      ctx.fillText((k / (orbit ? 60 : 30)).toFixed(2) + ' s', 1500, 796)
      return canvas.toDataURL('image/jpeg', 0.947).split(',')[1]
    }
  }, orrery)
  for (const id of orrery
    ? ['orrery']
    : [
        'idle',
        'intro',
        'turn',
        'jump',
        'hex',
        'flockfall',
        'seam',
        'maw',
        'vesperal',
        'witness',
        'broken',
        'defeat',
        'hex-cut',
        'witness-cut',
      ]) {
    const [name, duration] = await page.evaluate((id) => clip(id), id)
    for (let k = 1; k <= duration * (orrery ? 60 : 30); k++) {
      const bytes = await page.evaluate(([n, k]) => render(n, k), [name, k])
      if (!out.stdin.write(Buffer.from(bytes, 'base64'))) await once(out.stdin, 'drain')
    }
    console.log(name, duration)
  }
} finally {
  out.stdin.end()
  await b.close()
}
if ((await done)[0]) throw Error('Could not encode motion review')
