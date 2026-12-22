import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
const el = (id) => document.getElementById(id)
const stage = el('stage')
async function boot() {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: location.search.includes('qa'),
  })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  stage.append(renderer.domElement)
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.02, 20)
  camera.position.set(0, 0, 3.1)
  const orbit = new OrbitControls(camera, renderer.domElement)
  orbit.minZoom = 0.27
  orbit.maxZoom = 8
  orbit.autoRotateSpeed = 2.7
  orbit.zoomToCursor = true
  orbit.screenSpacePanning = true
  const src = el('model').textContent.trim()
  const bytes = Uint8Array.from(atob(src), (c) => c.charCodeAt(0))
  el('model').remove()
  const gltf = await new GLTFLoader().parseAsync(bytes.buffer, '')
  scene.add(gltf.scene)
  const parts = []
  gltf.scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    const satin = mesh.material
    satin.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    const anime = new T.MeshBasicMaterial({ map: satin.map })
    const clay = new T.MeshStandardMaterial({
      color: 0xe7e1e1,
      roughness: 0.84,
      normalMap: satin.normalMap,
      normalScale: satin.normalScale.clone(),
    })
    parts.push({ mesh, materials: [anime, satin, clay] })
  })
  function surface(mode) {
    for (const { mesh, materials } of parts) mesh.material = materials[mode]
  }
  surface(0)
  scene.add(new T.HemisphereLight(0xfff9f3, 0xffe8f4, 1.92))
  const key = new T.DirectionalLight(0xfff7f1, 1.46),
    rim = new T.DirectionalLight(0xffede2, 0.86)
  key.position.set(-3, 5, 4)
  rim.position.set(4, 2, -5)
  scene.add(key, rim)
  const draw = () => renderer.render(scene, camera)
  const pressed = (id, v) => el(id).setAttribute('aria-pressed', String(v))
  const state = (id) => el(id).getAttribute('aria-pressed') === 'true'
  let view = 'bust',
    extent = 0.8,
    aspect = 1
  const poses = {
    face: [0, 0.733, 0.066, 0.53, 0.48],
    bust: [9, 0.582, 0.042, 0.895, 0.683],
    body: [0, -0.067, 0, 2.37, 1.82],
    back: [180, -0.067, 0, 2.37, 1.82],
  }
  // Match the physical span of the reference crop to the 3D camera.
  const refs = {
    face: [0.328, 0.288, 0.707],
    bust: [0.77, 0.77, 0.572],
    body: [2.108, 1.926, 0],
    back: [1.09, 1.96, 0],
  }
  function aim(yaw, pitch, y, z, x = 0) {
    const target = orbit.target.set(x, y, z)
    const theta = (yaw * Math.PI) / 180,
      phi = (pitch * Math.PI) / 180
    camera.position
      .set(Math.sin(theta) * Math.cos(phi), Math.sin(phi), Math.cos(theta) * Math.cos(phi))
      .multiplyScalar(3.1)
      .add(target)
    camera.lookAt(target)
    orbit.update()
  }
  function frame(height) {
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.right = (height * aspect) / 2
    camera.left = -camera.right
    camera.updateProjectionMatrix()
  }
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight
    renderer.setSize(w, h, false)
    aspect = w / h
    const [, , , height, width] = poses[view]
    extent = Math.max(height, width / aspect)
    if (view === 'body' || view === 'back') extent = Math.max(extent, 2.1 + 188 / h)
    if (state('compare')) {
      const [rw, rh, ry] = refs[view]
      const mobile = innerWidth <= 690
      extent = Math.max(rh * 1.2, (rw * 1.06) / aspect, mobile ? rh * 1.54 : 0)
      const img = el('ref').querySelector('img')
      img.style.width = (rw * h) / extent + 'px'
      img.style.height = (rh * h) / extent + 'px'
      img.style.top = mobile ? '0px' : ((orbit.target.y - ry) * h) / extent + 'px'
      el('ref').classList.toggle('dark', view === 'face' || view === 'back')
    }
    frame(extent)
    draw()
  }
  function spin(on) {
    orbit.autoRotate = on
    pressed('spin', on)
    el('spin').querySelector('span').innerText = on ? 'Dừng' : 'Tự xoay'
  }
  function pose(id) {
    view = id
    spin(false)
    const [yaw, y, z] = poses[id]
    for (const k of Object.keys(poses)) pressed(k, k === id)
    camera.zoom = 1
    aim(
      state('compare') && id === 'bust' ? 0 : yaw,
      0,
      state('compare') ? refs[id][2] - (id === 'face' ? 0 : 0.027) : y,
      z,
    )
    if (state('compare'))
      el('ref').querySelector('img').src = 'data:image/png;base64,' + el('ref-' + id).textContent.trim()
    resize()
  }
  for (const id of Object.keys(poses)) el(id).onclick = () => pose(id)
  el('compare').onclick = () => {
    const v = !state('compare')
    pressed('compare', v)
    document.body.classList.toggle('compare', v)
    pose(view)
  }
  for (const id of ['light', 'clay'])
    el(id).onclick = () => {
      const enable = !state(id)
      pressed('light', enable && id === 'light')
      pressed('clay', enable && id === 'clay')
      surface(!enable ? 0 : id === 'light' ? 1 : 2)
      draw()
    }
  el('spin').onclick = () => spin(!orbit.autoRotate)
  el('reset').onclick = () => pose(view)
  for (const [id, v] of [
    ['plus', 1.23],
    ['minus', 1 / 1.23],
  ])
    el(id).onclick = () => {
      camera.zoom = T.MathUtils.clamp(camera.zoom * v, 0.27, 8)
      camera.updateProjectionMatrix()
      draw()
    }
  window.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const id = {
      1: 'face',
      2: 'bust',
      3: 'body',
      4: 'back',
      r: 'reset',
      s: 'spin',
      c: 'compare',
      l: 'light',
    }[e.key]
    if (id) el(id).click()
  }
  orbit.addEventListener('start', () => spin(false))
  orbit.addEventListener('change', draw)
  new ResizeObserver(resize).observe(stage)
  pose('bust')
  let last = 0
  function tick(t) {
    if (orbit.autoRotate) orbit.update(Math.min(0.06, (t - last) * 0.001))
    last = t
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if (location.search.includes('qa')) {
    window.capture3D = ([yaw, pitch, y, z, height, width, px, mode = 0, x = 0]) => {
      orbit.autoRotate = false
      camera.zoom = 1
      surface(mode)
      renderer.setPixelRatio(1)
      renderer.setSize(width, px, false)
      aspect = width / px
      frame(height)
      aim(yaw, pitch, y, z, x)
      draw()
      return renderer.domElement.toDataURL('image/png').split(',')[1]
    }
  }
  document.body.dataset.ready = 'true'
}
boot().catch((e) => {
  el('load').textContent = 'Không mở được mô hình. Hãy dùng trình duyệt hỗ trợ WebGL 2.'
  console.error(e)
})
