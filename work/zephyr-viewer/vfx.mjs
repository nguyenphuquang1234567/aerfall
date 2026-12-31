import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { handSocket } from '../../src/kasane/rig.js'
import { fitPlates, readActions } from '../../src/skymeasure/rig.js'
import { makeGlass } from '../../src/zephyr/rig.js'
import { glassFX } from '../../src/zephyr/fx.js'
import { waterEnd } from '../../src/zephyr/surf.js'
import { glassLift, glassRecoil } from '../../src/zephyr/camera.js'
import { zephyr, begin, flight, s } from '../../src/zephyr/moves.js'
import { pipeline } from '../../src/renderer.js'
import { paint } from '../../src/mesh.js'

const { min, max, PI } = Math
const V = T.Vector3
const Q = T.Quaternion

const MOVE_LIST = [
  { group: 'Cơ bản', id: 'idle', label: 'Idle', len: 2.6, hits: [] },
  { group: 'Cơ bản', id: 'a', label: 'A • Slash 1' },
  { group: 'Cơ bản', id: 'b', label: 'B • Slash 2' },
  { group: 'Cơ bản', id: 'c', label: 'C • Finisher 3' },
  { group: 'Kỹ năng', id: 'dash', label: 'Dash' },
  { group: 'Kỹ năng', id: 'q', label: 'Q • Twin Reflections' },
  { group: 'Kỹ năng', id: 'e', label: 'E • Skylark' },
  { group: 'Kỹ năng', id: 'f', label: 'F • Still Water' },
  { group: 'Nộ (R)', id: 'r', label: 'R • The Inverted Sea' },
]

// ── UI handles ──
const canvas = document.getElementById('c')
const listEl = document.getElementById('moves')
const layersEl = document.getElementById('layers')
const layersAllBtn = document.getElementById('layers-all')
const layersNoneBtn = document.getElementById('layers-none')
const confirmToggle = document.getElementById('opt-confirm')
const parryToggle = document.getElementById('opt-parry')
const bloomToggle = document.getElementById('opt-bloom')
const liftToggle = document.getElementById('opt-lift')
liftToggle.checked = !matchMedia('(prefers-reduced-motion: reduce)').matches
const playBtn = document.getElementById('play')
const prevBtn = document.getElementById('prev')
const nextBtn = document.getElementById('next')
const scrub = document.getElementById('scrub')
const markersEl = document.getElementById('markers')
const titleEl = document.getElementById('move-title')
const metaEl = document.getElementById('move-meta')
const timeEl = document.getElementById('time-read')
const hitPill = document.getElementById('hit-pill')
const speedBtns = [...document.querySelectorAll('[data-speed]')]
const camBtns = [...document.querySelectorAll('[data-cam]')]

// ── Renderer & Scenes ──
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(min(devicePixelRatio || 1, 1.65))
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05

const scene = new T.Scene()
scene.background = new T.Color(0x0b1622)
scene.fog = new T.Fog(0x0b1622, 28, 95)

const effects = new T.Scene()

// Match the near/far planes used by the game's depth reconstruction.
const camera = new T.PerspectiveCamera(44, innerWidth / innerHeight, 0.06, 180)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.maxPolarAngle = PI * 0.495
controls.minDistance = 1.0
controls.maxDistance = 48

// Real game HDR/bloom/refraction/zkStage pipeline
const pipe = pipeline(renderer, scene, effects, camera, 2)
pipe.bloom.value = 1
pipe.reduce(!liftToggle.checked)

// Studio lighting (also enabled on layer 3 for R's Inverted Sea stage)
const hemi = new T.HemisphereLight(0xbbe8ff, 0x162638, 1.35)
const key = new T.DirectionalLight(0xf6fcff, 2.25)
key.position.set(5, 10, 6)
key.castShadow = true
key.shadow.mapSize.set(1024, 1024)
key.shadow.camera.near = 1
key.shadow.camera.far = 38
key.shadow.camera.left = -12
key.shadow.camera.right = 12
key.shadow.camera.top = 14
key.shadow.camera.bottom = -8
const rim = new T.DirectionalLight(0x52c8ff, 1.25)
rim.position.set(-5, 5, -6)
const glow = new T.PointLight(0x68d9ff, 0, 18)
glow.position.set(0, 1.6, 0)
for (const l of [hemi, key, rim, glow]) {
  l.layers.enable(3)
  scene.add(l)
}

// Ground + grid + target post at origin
const floor = new T.Mesh(
  new T.CircleGeometry(46, 64),
  new T.MeshStandardMaterial({ color: 0x0d1824, roughness: 0.84, metalness: 0.18 }),
)
floor.rotation.x = -PI / 2
floor.receiveShadow = true
scene.add(floor)
const grid = new T.GridHelper(38, 38, 0x26445e, 0x132333)
grid.position.y = 0.004
scene.add(grid)

const dummy = new T.Group()
const post = new T.Mesh(
  new T.CylinderGeometry(0.19, 0.25, 1.68, 16),
  new T.MeshStandardMaterial({ color: 0x22384d, roughness: 0.62, metalness: 0.38 }),
)
post.position.y = 0.84
post.castShadow = true
const halo = new T.Mesh(
  new T.TorusGeometry(0.46, 0.018, 8, 32),
  new T.MeshBasicMaterial({ color: 0x4dd6ff, transparent: true, opacity: 0.52 }),
)
halo.rotation.x = PI / 2
halo.position.y = 0.03
dummy.add(post, halo)
dummy.traverse((o) => o.layers.enable(3))
scene.add(dummy)

// ── Decode embedded binary assets ──
function b64ToBuf(b64) {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}

const loader = new GLTFLoader()
const parseGLB = (b64) => new Promise((res, rej) => loader.parse(b64ToBuf(b64), '', res, rej))

const [rigGltf, glassGltf, wakeGltf] = await Promise.all([
  parseGLB(window.__RIG_B64__),
  parseGLB(window.__GLASS_B64__),
  parseGLB(window.__GLASS_WAKE_B64__),
])
const glassBuf = b64ToBuf(window.__GLASS_BIN_B64__)

const obj = new T.Group()
const ctrl = new T.Group()
const model = rigGltf.scene
const nodes = {}
paint(model, 1.25)
model.updateMatrixWorld(true)

const axis = new V(0, 1, 0)
let skin = null
model.traverse((n) => {
  if (n.isMesh) {
    n.frustumCulled = false
    n.castShadow = true
    if (n.isSkinnedMesh && !skin) skin = n
  }
  if (!n.isBone) return
  nodes[n.name] = n
  n.rest = n.getWorldQuaternion(new Q())
  n.axis = axis.clone().applyQuaternion(n.rest)
  n.base = n.quaternion.clone()
  n.basePos = n.position.clone()
})

fitPlates(skin, nodes, readActions(glassBuf).plates).equip(true)

const twin = {
  right: { socket: handSocket(nodes, -1) },
  left: { socket: handSocket(nodes, 1) },
}

ctrl.add(model)
obj.add(ctrl)
obj.traverse((o) => o.layers.enable(3))
scene.add(obj)

const glass = makeGlass(glassGltf, glassBuf, nodes, twin, skin)
glass.library = wakeGltf.scene
pipe.glass = glass

const hero = { glass, obj }
const prisms = glassFX(effects, pipe, hero, glow)
const fxRoot = effects.getObjectByName('Thiên Kính')

// Collect VFX layer toggles (grouped cleanly by mesh name / fallback)
const layerItems = []
const layerHidden = new Set()
function buildLayerToggles() {
  layersEl.innerHTML = ''
  if (!fxRoot) return
  const seen = new Map()
  for (const child of fxRoot.children) {
    const raw = (child.name || '').trim()
    const key = raw === 'Inverted Sea light' ? 'Mirrors and light shafts' : raw || (child.isGroup ? 'Group' : 'Layer')
    if (!seen.has(key)) seen.set(key, [])
    seen.get(key).push(child)
  }
  let idx = 0
  for (const [label, objs] of seen.entries()) {
    const id = `layer-${idx++}`
    const row = document.createElement('label')
    row.className = 'layer-row'
    const cb = document.createElement('input')
    cb.type = 'checkbox'
    cb.checked = true
    cb.onchange = () => {
      if (cb.checked) layerHidden.delete(label)
      else layerHidden.add(label)
      applyLayerMask()
    }
    const span = document.createElement('span')
    span.textContent = label === 'Plume' ? 'Wings (R)' : label === 'Water plumes' ? 'Plume (R)' :
      label === 'Quill' ? 'Plume (E, F)' :
      label === 'Breaker' ? 'Breaker (R)' : label
    const cnt = document.createElement('em')
    cnt.textContent = objs.length > 1 ? `×${objs.length}` : ''
    row.append(cb, span, cnt)
    layersEl.appendChild(row)
    layerItems.push({ label, objs, cb })
  }
}
function applyLayerMask() {
  for (const item of layerItems) {
    if (layerHidden.has(item.label)) {
      for (const o of item.objs) o.visible = false
    }
  }
}

// ── Playback & Deterministic Scrubbing ──
const DT = 1 / 60
let currentId = 'e'
let landingHold = 0
let playing = true
let speed = 1
let time = 0
let camMode = '34'
let confirmHits = true
let parryF = false
// Include the water's retreat in the preview. The playable move still ends at 5.20 s.
const seaPreview = { ...zephyr.r, length: waterEnd / 60 }

function moveInfo(id) {
  if (id === 'idle') return { name: 'Idle', length: 2.6, cancel: 2.6, hit: [] }
  if (id === 'r') return seaPreview
  return zephyr[id]
}

let g = null
let a = null

function resetSim(id) {
  landingHold = 0
  glass.pose({ glass: false }, 0, noRun)
  prisms.reset()
  g = {
    glass: true,
    bare: false,
    time: 0,
    x: 0,
    z: -3.4,
    yaw: 0,
    distance: 3.4,
    moveDir: null,
    loft: 0,
    stop: 0,
    action: null,
    gait: { speed: 0, phase: 0, idle: 1 },
    cd: { q: 0, e: 0, f: 0, r: 0, dash: 0 },
    moves: zephyr,
    field: { ox: 0, oy: 0, oz: 0, down: 0, lift: 0, elevation: 0 },
    emit() {},
  }
  if (id !== 'idle') {
    a = { id, t: 0, dir: 0, from: 0, glass: true, parried: id === 'f' && parryF }
    g.action = a
    begin(g, a)
    a.parried = id === 'f' && parryF
  } else {
    a = null
  }
  for (const b of Object.values(nodes)) {
    b.quaternion.copy(b.base)
    b.position.copy(b.basePos)
  }
  showPose(0.11)
  syncConfirmed()
  prisms.update(g)
  applyLayerMask()
}

const noRun = () => {}
function showPose(dt) {
  g.stop = 0
  obj.position.set(0, 0, 0)
  obj.rotation.set(0, 0, 0)
  obj.updateMatrixWorld(true)
  glass.pose(g, dt, noRun)
  obj.position.set(g.x, 0, g.z)
  obj.rotation.set(0, g.yaw, 0)
  obj.updateMatrixWorld(true)
  glass.update()
}

function syncConfirmed() {
  // Scrubbing uses the authored frames. During E playback the contact
  // pose holds still while the glass, lens and camera keep advancing.
  const hits = a?.move.hit || []
  let i = -1
  while (confirmHits && i + 1 < hits.length && a.t >= hits[i + 1]) i++
  if (a) a.confirmed = (1 << (i + 1)) - 1
  const spent = a?.id === 'e' && i === 6 ? landingHold : 0
  g.stop = i < 0 ? 0 : a.move.stop[i] - spent
  if (i < 0) {
    pipe.impact(0, false, false)
    pipe.advance(1)
    return
  }
  const rapid = i < hits.length - 1
  const heavy = (a.id === 'r' && i >= 1) || (!rapid && (a.id === 'f' || a.id === 'e'))
  pipe.impact(heavy ? 0.87 : rapid ? 0.15 : 0.37, false, false)
  pipe.advance(a.t - hits[i] + spent)
}

function advanceSim(id, targetT) {
  if (!playing) landingHold = 0
  const m = moveInfo(id)
  const clamped = max(0, min(m.length, targetT))
  // Selecting a different move already resets the simulation. During
  // the water tail the character is idle and only g.time advances.
  if (!g || clamped < g.time - 1e-4) resetSim(id)
  const startT = g.time
  const diff = clamped - startT
  const steps = max(1, Math.ceil(diff / DT))
  const stepDt = diff / steps
  for (let i = 0; i < steps; i++) {
    g.time = i === steps - 1 ? clamped : startT + (i + 1) * stepDt
    if (id === 'r' && g.time >= zephyr.r.length) g.action = a = null
    if (a) {
      a.t = g.time
      for (const hit of a.move.hit) if (Math.abs(a.t - hit) < 1e-7) a.t = hit
      if (id === 'dash') {
        const [start, end, travel] = m.move
        const u = max(0, min(1, (a.t - start) / (end - start)))
        g.z = -g.distance + travel * u * u * (3 - 2 * u)
      } else flight(g, a)
      a.parried = id === 'f' && parryF
    }
    showPose(stepDt || DT)
    syncConfirmed()
    prisms.update(g)
  }
  applyLayerMask()
  updateCamTrack()
}

const hipWorld = new V(),
  currentFocus = new V(),
  trackDelta = new V()
function focus() {
  nodes.Hips.getWorldPosition(hipWorld)
  if (camMode === 'right' || camMode === 'left') {
    const arm = camMode === 'right' ? 'Right' : 'Left'
    nodes[arm + 'Hand'].getWorldPosition(currentFocus)
    nodes[arm + 'Arm'].getWorldPosition(hipWorld)
    return currentFocus.lerp(hipWorld, 0.42)
  }
  if (currentId === 'r') {
    // Follow the wing tips, then frame the two opposing breakers in turn.
    const f = time * 60
    const wing = camMode === 'close' ? 0 : s(104, 131, f) - s(150, 176, f)
    const wave = camMode === 'close' ? 0 : s(199, 227, f) - s(259, 302, f)
    const returning = wave * s(238, 272, f)
    return currentFocus.set(
      hipWorld.x * 0.4 - 1.3 * wave + 2.57 * returning,
      max(1.6, hipWorld.y * 0.65 + 0.8) + 3.35 * wing + 0.78 * wave,
      hipWorld.z * 0.4 - 1.64 * wing + 2.42 * wave - 0.97 * returning,
    )
  }
  if (currentId === 'f' || currentId === 'e') return currentFocus.set(hipWorld.x * 0.35, max(1.2, hipWorld.y * 0.6 + 0.55), hipWorld.z * 0.35)
  return currentFocus.set(hipWorld.x * 0.5, max(1.05, hipWorld.y + 0.05), hipWorld.z * 0.5)
}

function updateCamTrack() {
  trackDelta.subVectors(focus(), controls.target).multiplyScalar(playing ? 0.22 : 1)
  camera.position.add(trackDelta)
  controls.target.add(trackDelta)
}

function setCamera(mode) {
  camMode = mode
  camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === mode))
  const mid = focus()
  const wide = currentId === 'r' ? 2.32 : currentId === 'f' || currentId === 'e' ? 1.25 : 1.0
  if (mode === 'right' || mode === 'left')
    camera.position.set(mid.x + (mode === 'right' ? -0.9 : 0.9), mid.y + 0.22, mid.z + 1.25)
  else if (mode === 'front') camera.position.set(mid.x, mid.y + 0.35, mid.z + 6.8 * wide)
  else if (mode === 'side') camera.position.set(mid.x + 6.8 * wide, mid.y + 0.45, mid.z)
  else if (mode === '34') camera.position.set(mid.x + 4.8 * wide, mid.y + 1.55 * wide, mid.z + 5.6 * wide)
  else if (mode === 'top') camera.position.set(mid.x + 0.1, 8.8 * wide, mid.z + 3.6 * wide)
  else if (mode === 'close') camera.position.set(mid.x + 2.2, mid.y + 0.4, mid.z + 2.8)
  controls.target.copy(mid)
  controls.update()
}

function buildMoveList() {
  let lastGrp = ''
  for (const item of MOVE_LIST) {
    if (item.group !== lastGrp) {
      lastGrp = item.group
      const h = document.createElement('div')
      h.className = 'grp'
      h.textContent = lastGrp
      listEl.appendChild(h)
    }
    const b = document.createElement('button')
    b.className = 'move'
    b.dataset.id = item.id
    const m = moveInfo(item.id)
    b.innerHTML = `<span>${item.label}</span><em>${m.length.toFixed(2)}s</em>`
    b.onclick = () => selectMove(item.id)
    listEl.appendChild(b)
  }
}

function selectMove(id) {
  currentId = id
  time = 0
  document.querySelectorAll('.move').forEach((b) => b.classList.toggle('active', b.dataset.id === id))
  const m = moveInfo(id)
  titleEl.textContent = m.name ? `${id.toUpperCase()} — ${m.name}` : id.toUpperCase()
  const hits = m.hit?.length ? m.hit.map((v) => `f${Math.round(v * 60)} (${v.toFixed(2)}s)`).join(', ') : 'none'
  metaEl.textContent = `Len ${m.length.toFixed(2)}s (f${Math.round(m.length * 60)}) • Cancel ${m.cancel.toFixed(2)}s • Hits: ${hits}`
  markersEl.innerHTML = ''
  for (const ht of m.hit || []) {
    const dot = document.createElement('div')
    dot.className = 'marker'
    dot.style.left = `${(ht / m.length) * 100}%`
    markersEl.appendChild(dot)
  }
  scrub.max = m.length
  scrub.step = 1 / 120
  resetSim(id)
  setCamera(camMode)
  updateUI()
}

function updateUI() {
  const m = moveInfo(currentId)
  scrub.value = time
  timeEl.textContent = `${time.toFixed(2)} / ${m.length.toFixed(2)}s (f${Math.round(time * 60)})`
  const onHit = (m.hit || []).some((ht) => Math.abs(time - ht) < 0.065)
  hitPill.classList.toggle('on', onHit)
  hitPill.textContent = onHit ? 'HIT!' : '—'
}

// ── Events ──
playBtn.onclick = () => {
  playing = !playing
  playBtn.textContent = playing ? '⏸ Pause' : '▶ Play'
}
prevBtn.onclick = () => {
  playing = false
  playBtn.textContent = '▶ Play'
  time = max(0, time - DT)
  advanceSim(currentId, time)
  updateUI()
}
nextBtn.onclick = () => {
  playing = false
  playBtn.textContent = '▶ Play'
  const m = moveInfo(currentId)
  time = min(m.length, time + DT)
  advanceSim(currentId, time)
  updateUI()
}
scrub.oninput = () => {
  playing = false
  playBtn.textContent = '▶ Play'
  time = parseFloat(scrub.value)
  advanceSim(currentId, time)
  updateUI()
}
speedBtns.forEach((b) => {
  b.onclick = () => {
    speed = parseFloat(b.dataset.speed)
    speedBtns.forEach((x) => x.classList.toggle('active', x === b))
  }
})
camBtns.forEach((b) => (b.onclick = () => setCamera(b.dataset.cam)))

layersAllBtn.onclick = () => {
  layerHidden.clear()
  for (const it of layerItems) it.cb.checked = true
  prisms.update(g)
  applyLayerMask()
}
layersNoneBtn.onclick = () => {
  for (const it of layerItems) {
    layerHidden.add(it.label)
    it.cb.checked = false
  }
  applyLayerMask()
}
confirmToggle.onchange = () => {
  confirmHits = confirmToggle.checked
  syncConfirmed()
  prisms.update(g)
  applyLayerMask()
}
parryToggle.onchange = () => {
  parryF = parryToggle.checked
  if (a && a.id === 'f') {
    a.parried = parryF
    prisms.update(g)
    applyLayerMask()
  }
}
bloomToggle.onchange = () => {
  pipe.bloom.value = bloomToggle.checked ? 1 : 0
}

addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault()
    playBtn.click()
  } else if (e.code === 'ArrowLeft') prevBtn.click()
  else if (e.code === 'ArrowRight') nextBtn.click()
})
function frameViewport() {
  // Centre the orbit in the visible space beside the layer inspector.
  const left = document.getElementById('side').getBoundingClientRect().right
  const bottom = document.getElementById('bar').getBoundingClientRect().top
  camera.setViewOffset(innerWidth, innerHeight, -left / 2, (innerHeight - bottom) / 2, innerWidth, innerHeight)
}
frameViewport()
addEventListener('resize', () => {
  frameViewport()
  pipe.resize()
})

// ── Init & Loop ──
buildMoveList()
buildLayerToggles()
selectMove(currentId)

const orbitRotation = new Q()
let lastNow = performance.now()
function loop(now) {
  requestAnimationFrame(loop)
  const dt = min(0.05, (now - lastNow) / 1000)
  lastNow = now
  if (playing) {
    const m = moveInfo(currentId)
    const next = time + dt * speed
    if (currentId === 'e' && confirmHits && time <= m.hit[6] && next >= m.hit[6]) {
      const stop = min(m.stop[6] - landingHold, next - m.hit[6])
      landingHold += stop
      time = next - stop
    } else time = next
    if (time > m.length) {
      time -= m.length
      resetSim(currentId)
    }
    advanceSim(currentId, time)
    updateUI()
  } else if (g) {
    prisms.update(g)
    applyLayerMask()
  }
  controls.update()
  // Leave the orbit and paused inspection frames untouched.
  const kick = playing && liftToggle.checked && (currentId === 'r' || (currentId === 'e' && a.confirmed))
  const orbitFov = camera.fov
  if (kick) {
    orbitRotation.copy(camera.quaternion)
    if (currentId === 'r') glassLift(camera, time * 60)
    else {
      const i = 31 - Math.clz32(a.confirmed)
      glassRecoil(camera, a, i, max(0, a.t - a.move.hit[i]) + landingHold)
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  pipe.draw(dt, g)
  if (kick) {
    camera.quaternion.copy(orbitRotation)
    camera.fov = orbitFov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
}
requestAnimationFrame(loop)
