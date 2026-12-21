const wait = async (fn) => {
  while (!fn()) await new Promise((resolve) => setTimeout(resolve, 60))
}
const el = (s) => document.querySelector(s)
await wait(() => window.qa && !el('#load') && el('#enter-rift'))
el('#enter-rift').click()
await wait(() => el('[data-play=intro]') && el('#skip-rift'))
el('#skip-rift').click()
await wait(() => el('[data-play=duel]'))
const { scene, camera: c, pipe } = qa
const bar = document.createElement('div')
bar.style.cssText =
  'position:fixed;z-index:99999;top:12px;left:50%;transform:translateX(-50%);display:flex;gap:5px;pointer-events:auto;white-space:nowrap'
document.body.append(bar)
const inspect = !location.search.includes('duel')
function btn(title, fn) {
  const b = document.createElement('button')
  b.textContent = title
  b.style.cssText =
    'font:600 14px system-ui;padding:9px 13px;border-radius:20px;color:#fff5df;background:#161b34de;border:1px solid #ffe7ad88;cursor:pointer;pointer-events:auto'
  b.onclick = fn
  bar.append(b)
}
if (!inspect) {
  btn('Soi Nemi 4K', () => (location.search = '?mode=nemi'))
} else {
  qa.freeze()
  document.exitPointerLock?.()
  qa.state.reset()
  const g = qa.g
  g.field.begin(g)
  g.field.idle = 10000
  qa.frame(0.016)
  const mesh = scene.getObjectByName('Nemi').getObjectByProperty('isSkinnedMesh', true)
  const sk = mesh.skeleton,
    j = sk.bones.findIndex((o) => o.name === 'Head')
  const pad = document.createElement('div')
  pad.style.cssText =
    'position:fixed;inset:0;z-index:99998;cursor:grab;touch-action:none;pointer-events:auto'
  document.body.append(pad)
  const style = document.createElement('style')
  style.textContent = 'body>#hud,body>[data-play]{visibility:hidden!important}body{cursor:auto!important}'
  document.head.append(style)
  let yaw = -0.19,
    pitch = 0.06,
    d = 2.45,
    y = 1.61,
    z = 0.06
  function set(h, r) {
    z = 0.06
    y = h
    d = r
    yaw = -0.18
    pitch = 0.045
  }
  btn('Cận mặt', () => set(1.62, 1.17))
  function nape() {
    y = 1.545
    z = -0.12
    yaw = Math.PI
    pitch = -0.51
    d = 0.58 * Math.max(1, 1.65 / c.aspect)
  }
  btn('Gáy', nape)
  if(location.hash === '#nape') nape()
  btn('Toàn thân', () => set(0.96, 6.85))
  btn('Chân dung', () => set(1.61, 2.45))
  btn('Vào trận', () => (location.search = '?mode=nemi&duel'))
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    pad.style.cursor = 'grabbing'
  }
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) {
      yaw -= e.movementX * 0.008
      pitch = Math.max(-2, Math.min(2, pitch + e.movementY * 0.009))
    }
  }
  pad.onpointerup = () => (pad.style.cursor = 'grab')
  pad.onwheel = (e) => {
    e.preventDefault()
    d = Math.min(12, Math.max(0.3, d * Math.exp(e.deltaY * 0.001)))
  }
  let dirty = true
  for (const event of ['pointermove', 'wheel', 'click', 'resize'])
    window.addEventListener(event, () => (dirty = true), true)
  function draw() {
    if (dirty) {
      dirty = false
      const q = sk.bones[j].matrixWorld.clone().multiply(sk.boneInverses[j]).multiply(mesh.bindMatrix)
      const at = mesh.position.clone().set(0, y, z).applyMatrix4(q)
      c.position.set(Math.sin(yaw), pitch, Math.cos(yaw)).transformDirection(q).multiplyScalar(d).add(at)
      c.up.set(0, 1, 0).transformDirection(q)
      c.lookAt(at)
      c.fov = 21
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
      pipe.draw(0, g)
    }
    requestAnimationFrame(draw)
  }
  draw()
}
