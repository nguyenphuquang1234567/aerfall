import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const el = (id) => document.getElementById(id)
const stage = el('stage')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(28, 1, 0.006, 45)
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
stage.append(renderer.domElement)
const orbit = new OrbitControls(camera, renderer.domElement)
orbit.minDistance = 0.135
orbit.maxDistance = 12
orbit.autoRotateSpeed = 1.55
const draw = () => renderer.render(scene, camera)
orbit.addEventListener('change', draw)
let current = 'portrait',
  framing = false
function size() {
  const { clientWidth: w, clientHeight: h } = stage
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(w, h)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  if (framing) focus(current)
  draw()
}
new ResizeObserver(size).observe(stage)
size()
const views = {
  portrait: [1.583, 0.039, 1.76, -0.205, -0.04, 0.98],
  face: [1.632, 0.07, 0.785, 0, -0.015, 0.94],
  rear: [1.395, -0.105, 2.1, Math.PI, -0.045, 0.82],
  tips: [1.188, -0.188, 1.18, Math.PI + 0.31, -0.27, 1.27],
  body: [0.987, 0, 4.54, -0.09, 0, 0.78],
}
let follow = new T.Vector3()
function focus(id) {
  current = id
  framing = true
  const [y, z, d, yaw, pitch, minAspect] = views[id]
  orbit.target.set(0, y, z).add(follow)
  camera.position
    .set(Math.sin(yaw), pitch, Math.cos(yaw))
    .normalize()
    .multiplyScalar(d * Math.max(1, minAspect / camera.aspect))
    .add(orbit.target)
  orbit.update()
  for (const key of Object.keys(views)) el(key).setAttribute('aria-pressed', key === id)
  draw()
}
function bytes(id) {
  const node = el(id)
  const raw = atob(node.textContent)
  node.remove()
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < out.length; i++) out[i] = raw.charCodeAt(i)
  return out
}
async function start() {
  const loader = new GLTFLoader()
  const gltf = await loader.parseAsync(bytes('gameGLB').buffer, '')
  const mesh = gltf.scene.getObjectByProperty('isSkinnedMesh', true)
  const geo = mesh.geometry,
    full = geo.index,
    groups = bytes('groups')
  if (groups.length * 3 !== full.count) throw Error('Sai phiên bản mesh')
  const map4 = mesh.material.map
  const material = (mesh.material = new T.MeshBasicMaterial({ map: map4, side: T.DoubleSide }))
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec3 _lining; varying vec3 lining;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n lining = _lining;')
    s.fragmentShader =
      'varying vec3 lining;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'if(!gl_FrontFacing && lining.r>0.)outgoingLight=lining;\n#include <opaque_fragment>',
      )
  }
  mesh.frustumCulled = false
  scene.add(gltf.scene)
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  map4.anisotropy = aniso
  for (const key of Object.keys(views)) el(key).onclick = () => focus(key)
  focus(Object.hasOwn(views, location.hash.slice(1)) ? location.hash.slice(1) : 'portrait')
  el('load').remove()
  const old = await loader.parseAsync(bytes('oldGLB').buffer, '')
  const map2 = old.scene.getObjectByProperty('isSkinnedMesh', true).material.map
  map2.anisotropy = aniso
  function select(four) {
    material.map = four ? map4 : map2
    el('new').setAttribute('aria-pressed', four)
    el('old').setAttribute('aria-pressed', !four)
    draw()
  }
  el('old').onclick = () => select(false)
  el('new').onclick = () => select(true)
  let hat = true,
    hair = true
  function filter() {
    // Only change the viewer's draw list. Both source models stay immutable.
    const indices = []
    for (let i = 0; i < groups.length; i++) {
      if ((!hat && groups[i] === 1) || (!hair && groups[i] === 2)) continue
      indices.push(full.getX(i * 3), full.getX(i * 3 + 1), full.getX(i * 3 + 2))
    }
    geo.setIndex(hat && hair ? full : indices)
    el('hat').textContent = hat ? 'Ẩn mũ' : 'Hiện mũ'
    el('hair').textContent = hair ? 'Ẩn tóc' : 'Hiện tóc'
    el('hat').setAttribute('aria-pressed', !hat)
    el('hair').setAttribute('aria-pressed', !hair)
    draw()
  }
  el('hat').onclick = () => {
    hat = !hat
    filter()
  }
  el('hair').onclick = () => {
    hair = !hair
    filter()
  }
  // Both assets have identical bones, rest transforms and inverse bind matrices.
  const bank = await loader.parseAsync(bytes('animationGLB').buffer, '')
  const mixer = new T.AnimationMixer(gltf.scene)
  const head = mesh.skeleton.getBoneByName('Head')
  const bind = head.getWorldPosition(new T.Vector3())
  const offset = new T.Vector3()
  const sync = () => {
    const next = head.getWorldPosition(offset).sub(bind)
    const delta = next.clone().sub(follow)
    orbit.target.add(delta)
    camera.position.add(delta)
    follow.copy(next)
  }
  const motion = el('motion')
  bank.animations.forEach((clip, i) => motion.add(new Option(clip.name, i)))
  let playing = false,
    paused = false,
    raf = 0,
    last = 0
  function animate(time) {
    raf = 0
    const dt = Math.max(0, Math.min(0.07, (time - last) * 0.001))
    last = time
    if (playing && !paused) {
      mixer.update(dt)
      sync()
    }
    if (orbit.autoRotate) orbit.update(dt)
    else draw()
    if (orbit.autoRotate || (playing && !paused)) raf = requestAnimationFrame(animate)
  }
  function wake() {
    if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(animate)
    }
  }
  motion.onchange = () => {
    mixer.stopAllAction()
    playing = motion.value !== ''
    paused = false
    el('pause').disabled = !playing
    el('pause').textContent = 'Dừng'
    if (playing) mixer.clipAction(bank.animations[Number(motion.value)]).reset().play()
    mixer.update(0)
    sync()
    wake()
  }
  el('pause').onclick = () => {
    paused = !paused
    el('pause').textContent = paused ? 'Chạy' : 'Dừng'
    wake()
  }
  el('spin').onclick = () => {
    orbit.autoRotate = !orbit.autoRotate
    el('spin').setAttribute('aria-pressed', orbit.autoRotate)
    el('spin').textContent = orbit.autoRotate ? 'Dừng xoay' : 'Tự xoay'
    wake()
  }
  orbit.addEventListener('start', () => {
    framing = false
    if (orbit.autoRotate) el('spin').click()
  })
  document.onkeydown = (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('select')) return
    if (e.key.toLowerCase() === 'a') select(material.map === map2)
    if (e.code === 'Space' && !e.target.closest('button')) {
      e.preventDefault()
      el('spin').click()
    }
  }
  if (!location.hash) {
    motion.value = '0'
    motion.onchange()
    mixer.update(0.42)
    sync()
    el('pause').click()
  }
  document.body.dataset.ready = 'true'
  draw()
}
start().catch((e) => {
  document.querySelector('header').textContent = e.message
  console.error(e)
})
