import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { handSocket } from '../../src/kasane/rig.js'
import { fitPlates, readActions } from '../../src/skymeasure/rig.js'
import { makeUndertow } from '../../src/undertow/rig.js'
import { undertowFX } from '../../src/undertow/fx.js'
import { tideKit, castLine, haul } from '../../src/undertow/moves.js'
import { corsairStride, runSpeed, sampleRun } from '../../src/gait.js'
import { pipeline } from '../../src/renderer.js'
import { paint } from '../../src/mesh.js'

const { min, max, PI } = Math
const V = T.Vector3
const Q = T.Quaternion

const MOVE_LIST = [
  { group: 'Cơ bản', id: 'idle', label: 'Idle', len: 2.6, hits: [] },
  { group: 'Cơ bản', id: 'run', label: 'Chạy' },
  { group: 'Cơ bản', id: 'a', label: 'A • Slash 1' },
  { group: 'Cơ bản', id: 'b', label: 'B • Slash 2' },
  { group: 'Cơ bản', id: 'c', label: 'C • Finisher 3' },
  { group: 'Kỹ năng', id: 'dash', label: 'Dash' },
  { group: 'Kỹ năng', id: 'q', label: 'Q • Anchor Hook' },
  { group: 'Kỹ năng', id: 'e', label: 'E • Undertow Reel' },
  { group: 'Kỹ năng', id: 'f', label: 'F • Matchlock Shot' },
  { group: 'Nộ (R)', id: 'r', label: 'R • Leviathan' },
]

// ── UI handles ──
const canvas = document.getElementById('c')
const listEl = document.getElementById('moves')
const layersEl = document.getElementById('layers')
const layersAllBtn = document.getElementById('layers-all')
const layersNoneBtn = document.getElementById('layers-none')
const confirmToggle = document.getElementById('opt-confirm')
const bloomToggle = document.getElementById('opt-bloom')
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
renderer.toneMappingExposure = 1.08

const scene = new T.Scene()
scene.background = new T.Color(0x0b0f1a)
scene.fog = new T.Fog(0x0b0f1a, 28, 95)

const effects = new T.Scene()

const camera = new T.PerspectiveCamera(43, innerWidth / innerHeight, 0.05, 220)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.maxPolarAngle = PI * 0.495
controls.minDistance = 1.0
controls.maxDistance = 48

// Real game HDR/bloom/refraction/storm pipeline
const pipe = pipeline(renderer, scene, effects, camera, 2)
pipe.bloom.value = 1

// Studio lighting tuned for Hải Táng's steel/brass/violet gems
scene.add(new T.HemisphereLight(0xc8d8ff, 0x221b38, 1.3))
const key = new T.DirectionalLight(0xfff4ea, 2.3)
key.position.set(5, 10, 6)
key.castShadow = true
key.shadow.mapSize.set(1024, 1024)
key.shadow.camera.near = 1
key.shadow.camera.far = 38
key.shadow.camera.left = -12
key.shadow.camera.right = 12
key.shadow.camera.top = 14
key.shadow.camera.bottom = -8
scene.add(key)

const rim = new T.DirectionalLight(0x8fa8ff, 1.35)
rim.position.set(-5, 5, -6)
scene.add(rim)

const violet = new T.PointLight(0xa05cff, 1.0, 18)
violet.position.set(0, 2.4, -1.5)
scene.add(violet)

// Ground + grid + target post at origin
const floor = new T.Mesh(
  new T.CircleGeometry(46, 64),
  new T.MeshStandardMaterial({ color: 0x0f1523, roughness: 0.86, metalness: 0.16 }),
)
floor.rotation.x = -PI / 2
floor.receiveShadow = true
scene.add(floor)
const grid = new T.GridHelper(38, 38, 0x2b3655, 0x161f33)
const runway = new T.GridHelper(80, 80, 0x263554, 0x263554)
grid.position.y = runway.position.y = 0.004
scene.add(grid, runway)

const dummy = new T.Group()
const post = new T.Mesh(
  new T.CylinderGeometry(0.19, 0.25, 1.68, 16),
  new T.MeshStandardMaterial({ color: 0x273047, roughness: 0.65, metalness: 0.35 }),
)
post.position.y = 0.84
post.castShadow = true
const halo = new T.Mesh(
  new T.TorusGeometry(0.46, 0.018, 8, 32),
  new T.MeshBasicMaterial({ color: 0xa06dff, transparent: true, opacity: 0.55 }),
)
halo.rotation.x = PI / 2
halo.position.y = 0.03
dummy.add(post, halo)
scene.add(dummy)

// ── Decode embedded binary assets ──
function b64ToBuf(b64) {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}

const loader = new GLTFLoader()
const texLoader = new T.TextureLoader()
const parseGLB = (b64) => new Promise((res, rej) => loader.parse(b64ToBuf(b64), '', res, rej))
const loadTex = (url, wrap) =>
  new Promise((res, rej) =>
    texLoader.load(
      url,
      (t) => {
        t.wrapS = t.wrapT = wrap
        t.colorSpace = T.NoColorSpace
        t.needsUpdate = true
        res(t)
      },
      undefined,
      rej,
    ),
  )

const [rigGltf, tideGltf, seaTex, inkTex] = await Promise.all([
  parseGLB(window.__RIG_B64__),
  parseGLB(window.__TIDE_B64__),
  loadTex(window.__TIDE_SEA_URL__, T.RepeatWrapping),
  loadTex(window.__TIDE_INK_URL__, T.ClampToEdgeWrapping),
])
const tideBuf = b64ToBuf(window.__TIDE_BIN_B64__)

pipe.utSea.value = seaTex
pipe.utBrush.value = inkTex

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

fitPlates(skin, nodes, readActions(tideBuf).plates).equip(true)

const twin = {
  right: { socket: handSocket(nodes, -1) },
  left: { socket: handSocket(nodes, 1) },
}

ctrl.add(model)
obj.add(ctrl)
scene.add(obj)

const undertow = makeUndertow(tideGltf, tideBuf, ctrl, nodes, twin, skin)
const run = sampleRun(
  rigGltf.animations.find((a) => a.name === 'Run'),
  nodes,
)
const bones = Object.values(nodes)

const hero = { undertow, obj, nodes }
const tideLine = undertowFX(effects, pipe, hero)
const fxRoot = effects.getObjectByName('Hải Táng')

// Collect VFX layer toggles
const layerItems = []
const layerHidden = new Set()
function buildLayerToggles() {
  layersEl.innerHTML = ''
  if (!fxRoot) return
  const seen = new Map()
  for (const child of fxRoot.children) {
    const raw = (child.name || '').trim()
    const key = raw || (child.isGroup ? 'Group' : 'Layer')
    if (!seen.has(key)) seen.set(key, [])
    seen.get(key).push(child)
  }
  for (const [label, objs] of seen.entries()) {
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
    span.textContent = label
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
let currentId = 'r'
let playing = true
let speed = 1
let time = 0
let camMode = '34'
let confirmHits = true
const cycle = corsairStride.frames / 60

function moveInfo(id) {
  if (id === 'idle') return { name: 'Idle', length: 2.6, cancel: 2.6, hit: [] }
  if (id === 'run') return { name: 'Chạy', length: cycle, cancel: cycle, hit: [] }
  return tideKit[id]
}

let g = null
let a = null

function resetSim(id) {
  tideLine.reset()
  g = {
    gait: { phase: 0, speed: id === 'run' ? runSpeed : 0 },
    corsair: true,
    bare: false,
    time: 0,
    x: 0,
    z: -3.4,
    yaw: 0,
    distance: 3.4,
    moveDir: null,
    loft: 0,
    action: null,
    cd: { q: 0, e: 0, f: 0, r: 0, dash: 0 },
    moves: tideKit,
    field: { ox: 0, oy: 0, oz: 0, down: 0, lift: 0, elevation: 0 },
    emit() {},
  }
  if (id !== 'idle' && id !== 'run') {
    a = { id, t: 0, dir: 0, from: 0, corsair: true }
    g.action = a
    castLine(g, a)
  } else {
    a = null
  }
  for (const b of bones) {
    b.quaternion.copy(b.base)
    b.position.copy(b.basePos)
  }
  if (id === 'run') {
    for (let i = -24; i <= 0; i++) {
      stageRun((i * DT) / 2)
      showPose(i === -24 ? 0.25 : DT / 2)
    }
  } else showPose(0.25)
  syncConfirmed()
  tideLine.update(g)
  applyLayerMask()
}

function stageRun(t) {
  g.time = t
  const cycles = t / cycle
  g.gait.phase = cycles - Math.floor(cycles)
  g.z = -g.distance + cycles * corsairStride.distance
}

function showPose(dt) {
  obj.position.set(0, 0, 0)
  obj.rotation.set(0, 0, 0)
  obj.updateMatrixWorld(true)
  undertow.pose(g, dt, run)
  const movingFloor = currentId === 'run'
  grid.visible = !movingFloor
  runway.visible = movingFloor
  runway.position.z = movingFloor ? -(g.z + g.distance) % 1 : 0
  dummy.visible = currentId !== 'run'
  obj.position.set(g.x, 0, movingFloor ? -1.95 : g.z)
  obj.rotation.set(0, g.yaw, 0)
  obj.updateMatrixWorld(true)
  undertow.update(g, dt)
}

function syncConfirmed() {
  if (!a) return
  if (!confirmHits) {
    a.confirmed = 0
    return
  }
  let mask = 0
  const hits = a.move?.hit || []
  for (let i = 0; i < hits.length; i++) {
    if (a.t >= hits[i]) mask |= 1 << i
  }
  a.confirmed = mask
}

function advanceSim(id, targetT) {
  const m = moveInfo(id)
  const clamped = id === 'run' ? max(0, targetT) : max(0, min(m.length, targetT))
  if (
    !g ||
    (id === 'idle' || id === 'run' ? a !== null : !a || a.id !== id) ||
    clamped < (a ? a.t : g.time) - 1e-4
  ) {
    resetSim(id)
  }
  const startT = a ? a.t : g.time
  const diff = clamped - startT
  const steps = max(1, Math.ceil(diff / (id === 'run' ? DT / 2 : DT)))
  const stepDt = diff / steps
  for (let i = 0; i < steps; i++) {
    g.time += stepDt
    if (id === 'run') {
      stageRun(g.time)
    } else if (a) {
      a.t = min(m.length, a.t + stepDt)
      if (id === 'dash') {
        const [start, end, travel] = m.move
        const u = max(0, min(1, (a.t - start) / (end - start)))
        g.z = -g.distance + travel * u * u * (3 - 2 * u)
      } else haul(g, a)
      syncConfirmed()
    }
    showPose(stepDt || DT)
    tideLine.update(g)
  }
  applyLayerMask()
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
  if (currentId === 'run') return currentFocus.set(0, 0.99, -1.95)
  if (currentId === 'r')
    return currentFocus.set(hipWorld.x * 0.4, max(1.6, hipWorld.y * 0.6 + 1.1), hipWorld.z * 0.4)
  return currentFocus.set(hipWorld.x * 0.5, max(1.05, hipWorld.y + 0.05), hipWorld.z * 0.5)
}

function updateCamTrack() {
  trackDelta.subVectors(focus(), controls.target).multiplyScalar(playing ? 0.24 : 1)
  camera.position.add(trackDelta)
  controls.target.add(trackDelta)
}

function setCamera(mode) {
  camMode = mode
  camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === mode))
  const mid = focus()
  const wide = currentId === 'r' ? 1.85 : currentId === 'e' || currentId === 'q' ? 1.25 : 1.0
  if (mode === 'right' || mode === 'left')
    camera.position.set(mid.x + (mode === 'right' ? -0.9 : 0.9), mid.y + 0.22, mid.z + 1.25)
  else if (mode === 'front') camera.position.set(mid.x, mid.y + 0.35, mid.z + 6.4 * wide)
  else if (mode === 'rear') camera.position.set(mid.x, mid.y + 0.65, mid.z - 6.2 * wide)
  else if (mode === 'side') camera.position.set(mid.x + 6.4 * wide, mid.y + 0.45, mid.z)
  else if (mode === '34') camera.position.set(mid.x + 4.6 * wide, mid.y + 1.55 * wide, mid.z + 5.4 * wide)
  else if (mode === 'top') camera.position.set(mid.x + 0.1, 8.6 * wide, mid.z + 3.4 * wide)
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
  tideLine.update(g)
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
  tideLine.update(g)
  applyLayerMask()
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
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  pipe.resize()
})

// ── Init & Loop ──
buildMoveList()
buildLayerToggles()
selectMove('r')

let lastNow = performance.now()
function loop(now) {
  requestAnimationFrame(loop)
  const dt = min(0.05, (now - lastNow) / 1000)
  lastNow = now
  if (playing) {
    const m = moveInfo(currentId)
    time += dt * speed
    if (time > m.length) {
      time -= m.length
      if (currentId !== 'run') resetSim(currentId)
    }
    advanceSim(currentId, time)
    updateCamTrack()
    updateUI()
  } else if (g) {
    tideLine.update(g)
    applyLayerMask()
  }
  controls.update()
  pipe.draw(dt, g)
}
requestAnimationFrame(loop)
