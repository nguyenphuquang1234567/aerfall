import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { projectNano } from '../../../src/veil/nano.js'
const el = (id) => document.getElementById(id)
async function start() {
  const host = document.querySelector('main'),
    canvas = document.createElement('canvas')
  host.appendChild(canvas)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 50)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  const controls = new OrbitControls(camera, canvas)
  controls.minZoom = 0.35
  controls.maxZoom = 14
  controls.enableDamping = false
  controls.zoomToCursor = true
  function payload(id) {
    let data = el(id).textContent
    el(id).remove()
    return data
  }
  el('design').src = 'data:image/png;base64,' + payload('reference')
  const [g, gameG, old] = await Promise.all([
    new GLTFLoader().parseAsync(
      Uint8Array.from(atob(payload('model')), (c) => c.charCodeAt(0)).buffer,
      '',
    ),
    new GLTFLoader().parseAsync(
      Uint8Array.from(atob(payload('game')), (c) => c.charCodeAt(0)).buffer,
      '',
    ),
    new T.TextureLoader().loadAsync('data:image/jpeg;base64,' + payload('old')),
  ])
  old.flipY = false
  old.colorSpace = T.SRGBColorSpace
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  old.anisotropy = aniso
  const model = g.scene
  const gameModel = gameG.scene
  gameModel.visible = false
  scene.add(model, gameModel)
  gameModel.traverse((o) => {
    if (!o.isMesh) return
    o.frustumCulled = false
    const map = o.material.map
    if (map) map.anisotropy = aniso
    const mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
    if (o.geometry.getAttribute('_lining')) {
      mat.onBeforeCompile = (s) => {
        s.vertexShader =
          'attribute vec3 _lining; varying vec3 lining;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n lining = _lining;',
          )
        s.fragmentShader =
          'varying vec3 lining;\n' +
          s.fragmentShader.replace(
            '#include <opaque_fragment>',
            'if (!gl_FrontFacing && lining.r > 0.) outgoingLight = lining;\n#include <opaque_fragment>',
          )
      }
    }
    o.material = mat
  })
  const mixer = new T.AnimationMixer(model),
    parts = []
  const clay = new T.MeshStandardMaterial({ roughness: 0.88, color: 0xe1dfe2, side: T.DoubleSide })
  const sun = new T.DirectionalLight(0xfff8f4, 1.85)
  sun.position.set(-3, 5, 5)
  scene.add(sun, new T.HemisphereLight(0xf0edff, 0xae9fbd, 1.55))
  model.traverse((o) => {
    if (!o.isMesh) return
    o.frustumCulled = false
    const m = o.material,
      lining = !!o.geometry.getAttribute('color')
    if (m.map) m.map.anisotropy = aniso
    const violet = new T.MeshBasicMaterial({map:m.map,vertexColors:lining,side:m.side})
    const load = projectNano(o, violet, m.userData.nano48, () => {dirty=true})
    parts.push({
      o,
      load,
      lining,
      opts: {
        old: new T.MeshBasicMaterial({ map: old, side: T.DoubleSide }),
        uv: new T.MeshBasicMaterial({ map: m.map, side: T.DoubleSide }),
        violet,
        clay,
      },
    })
  })
  let mode = 'violet',
    action = null,
    active = true,
    dirty = true
  function draw() {
    if (mode !== 'ref') renderer.render(scene, camera)
    dirty = false
  }
  function setMode(which) {
    mode = which
    const isGame = mode === 'game'
    model.visible = !isGame
    gameModel.visible = isGame
    for (const { o, lining, opts } of parts) {
      o.visible = !lining || mode === 'violet'
      o.material = opts[mode] || opts.violet
    }
    el('design').hidden = mode !== 'ref'
    canvas.hidden = mode === 'ref'
    document
      .querySelectorAll('[data-mode]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode))
    draw()
  }
  function shape() {
    const w = host.clientWidth,
      h = host.clientHeight,
      aspect = w / h
    const height = Math.max(2.1, 1.72 / aspect)
    camera.left = -height * aspect * 0.5
    camera.right = -camera.left
    camera.top = height * 0.5
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    dirty = true
  }
  function view(key) {
    if (mode === 'ref') setMode('violet')
    let angle = { front: 0, back: Math.PI, side: Math.PI / 2, face: 0 }[key]
    let cy = key === 'face' ? 1.627 : 0.98
    controls.target.set(0, cy, 0)
    camera.position.set(5 * Math.sin(angle), cy, 5 * Math.cos(angle))
    camera.zoom =
      key === 'face'
        ? Math.min(4.4, (host.clientWidth / host.clientHeight) * 4.4) * (camera.top / 1.05)
        : 1
    camera.updateProjectionMatrix()
    controls.update()
    draw()
  }
  function play() {
    const id = +el('motion').value
    if (mode === 'ref') setMode('violet')
    mixer.stopAllAction()
    action = id < 0 ? null : mixer.clipAction(g.animations[id]).reset().play()
    el('pause').hidden = !action
    el('pause').textContent = 'Tạm dừng'
    mixer.update(0)
    dirty = true
  }
  g.animations.forEach((clip, i) => el('motion').add(new Option(clip.name, String(i))))
  el('motion').onchange = play
  el('pause').onclick = () => {
    if (action) {
      action.paused = !action.paused
      el('pause').textContent = action.paused ? 'Phát tiếp' : 'Tạm dừng'
    }
  }
  el('reset').onclick = () => {
    el('motion').value = '-1'
    play()
    view('front')
  }
  document.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => setMode(b.dataset.mode)))
  document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => view(b.dataset.view)))
  controls.addEventListener('change', () => {
    dirty = true
  })
  new ResizeObserver(shape).observe(host)
  await Promise.all(parts.filter(p=>p.load).map(p=>p.load(0)))
  shape()
  view('front')
  setMode(mode)
  el('status').remove()
  document.body.dataset.loaded = 'true'
  let last = performance.now()
  function tick(now) {
    if (action && !action.paused && mode !== 'ref') {
      mixer.update(Math.min(0.075, (now - last) * 0.001))
      dirty = true
    }
    if (dirty) draw()
    last = now
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
start().catch((err) => {
  console.error(err)
  el('status').innerText = 'Không mở được WebGL 2. Hãy thử Chrome hoặc Safari.'
})
