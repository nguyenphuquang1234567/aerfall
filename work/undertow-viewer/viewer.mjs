import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { handSocket } from '../../src/kasane/rig.js'
import { fitPlates, readActions } from '../../src/skymeasure/rig.js'
import { makeUndertow } from '../../src/undertow/rig.js'
import { tideKit, castLine, haul } from '../../src/undertow/moves.js'
import { corsairStride, runSpeed, sampleRun } from '../../src/gait.js'
import { paint } from '../../src/mesh.js'

const { min, max, PI, sin, cos } = Math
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
const sources = document.getElementById('sources')
const sourceBtns = [...sources.querySelectorAll('button')]
const camBtns = [...document.querySelectorAll('[data-cam]')]

// ── Renderer & Scene ──
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(min(devicePixelRatio || 1, 2))
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08

const scene = new T.Scene()
scene.background = new T.Color(0x0b0f1a)
scene.fog = new T.Fog(0x0b0f1a, 24, 72)

const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 180)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.maxPolarAngle = PI * 0.495
controls.minDistance = 1.1
controls.maxDistance = 40

// Clean studio lighting tuned for Hải Táng's steel/brass/violet gems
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
  new T.CircleGeometry(42, 64),
  new T.MeshStandardMaterial({ color: 0x111726, roughness: 0.88, metalness: 0.14 }),
)
floor.rotation.x = -PI / 2
floor.receiveShadow = true
scene.add(floor)
const grid = new T.GridHelper(36, 36, 0x2b3655, 0x182035)
// Use uniform lines for the scrolling surface so there is no jumping centre line.
const runway = new T.GridHelper(80, 80, 0x263554, 0x263554)
grid.position.y = runway.position.y = 0.004
scene.add(grid, runway)

const dummy = new T.Group()
const post = new T.Mesh(
  new T.CylinderGeometry(0.18, 0.24, 1.65, 16),
  new T.MeshStandardMaterial({ color: 0x273047, roughness: 0.65, metalness: 0.35 }),
)
post.position.y = 0.825
post.castShadow = true
const halo = new T.Mesh(
  new T.TorusGeometry(0.45, 0.018, 8, 32),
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
const parseGLB = (b64) => new Promise((res, rej) => loader.parse(b64ToBuf(b64), '', res, rej))

const [rigGltf, tideGltf] = await Promise.all([
  parseGLB(window.__RIG_B64__),
  parseGLB(window.__TIDE_B64__),
])
const tideBuf = b64ToBuf(window.__TIDE_BIN_B64__)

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

const plates = fitPlates(skin, nodes, readActions(tideBuf).plates)
plates.equip(true)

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

// ── Playback & Deterministic Scrubbing ──
const DT = 1 / 60
let currentId = 'a'
let playing = true
let speed = 1
let time = 0
let camMode = '34'
let source = location.hash === '#sample' ? 'rig' : 'kit'
const cycle = corsairStride.frames / 60

function moveInfo(id) {
  if (id === 'idle') return { name: 'Idle', length: 2.6, cancel: 2.6, hit: [] }
  if (id === 'run') return { name: 'Chạy', length: cycle, cancel: cycle, hit: [] }
  return tideKit[id]
}

let g = null
let a = null

function resetSim(id) {
  g = {
    gait: { phase: 0, speed: id === 'run' ? runSpeed : 0 },
    corsair: true,
    bare: true,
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
    field: { ox: 0, oy: 0, oz: 0, down: 0, lift: 0 },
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
    // The first key is in the middle of a planted step. Play the preceding
    // contact so that seeking zero and crossing the loop have the same pin.
    for (let i = -24; i <= 0; i++) {
      stageRun((i * DT) / 2)
      showPose(i === -24 ? 0.25 : DT / 2)
    }
  } else showPose(0.25)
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
  // Keep the armed pose advancing in the background. Switching references
  // must not restart the stride, move the camera or reset the support foot.
  if (currentId === 'run' && source === 'rig') {
    undertow.blade.visible = undertow.gun.visible = false
    for (const b of bones) b.quaternion.copy(b.base)
    run(g.gait.phase, 1)
  }
  // In a tracking view move the tiles past the runner at the same speed
  // as root travel. Preserve the absolute stage position for the IK solve.
  const movingFloor = currentId === 'run' && camMode !== 'fixed'
  grid.visible = !movingFloor
  runway.visible = movingFloor
  runway.position.z = movingFloor ? -(g.z + g.distance) % 1 : 0
  dummy.visible = currentId !== 'run'
  obj.position.set(g.x, 0, movingFloor ? -1.95 : g.z)
  obj.rotation.set(0, g.yaw, 0)
  obj.updateMatrixWorld(true)
  undertow.update(g, dt)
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
    }
    showPose(stepDt || DT)
  }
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
    return currentFocus.set(hipWorld.x * 0.5, max(1.5, hipWorld.y * 0.6 + 1.1), hipWorld.z * 0.5)
  return currentFocus.set(hipWorld.x, max(1.0, hipWorld.y + 0.1), hipWorld.z)
}

function updateCamTrack(weight = 1) {
  if (camMode === 'fixed') return
  trackDelta.subVectors(focus(), controls.target).multiplyScalar(weight)
  camera.position.add(trackDelta)
  controls.target.add(trackDelta)
}

// Place the selected pose in the unobstructed area between the controls.
function frameStage() {
  const margin = document.getElementById('side').offsetWidth
  const bottom = document.getElementById('bar').offsetHeight
  camera.setViewOffset(innerWidth, innerHeight, -margin / 2, bottom / 2, innerWidth, innerHeight)
}

function setCamera(mode) {
  frameStage()
  camMode = mode
  if (currentId === 'run') {
    if (mode === 'fixed') advanceSim('run', time)
    showPose(0)
  }
  camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === mode))
  const mid = focus()
  if (mode === 'fixed') {
    const [height, center, distance] = {
      r: [4.7, -1.8, 14.9],
      e: [2.44, -2.1, 10.6],
      f: [1.55, -2.64, 9.18],
      c: [1.42, -2.61, 7.25],
      b: [1.47, -1.76, 6.15],
      dash: [1.1, -1.91, 6.21],
      run: [1.08, -1.98, 5.96],
      q: [1.12, -2.48, 6.04],
    }[currentId] ?? [1.14, -2.27, 5.73]
    mid.set(0, height, center)
    camera.position.set(-distance, height + 0.34, center + 0.24)
  } else if (mode === 'right' || mode === 'left')
    camera.position.set(mid.x + (mode === 'right' ? -0.75 : 0.75), mid.y + 0.2, mid.z + 1.05)
  else if (mode === 'front')
    camera.position.set(mid.x, mid.y + 0.25, mid.z + (currentId === 'r' ? 11.5 : 5.8))
  else if (mode === 'side')
    camera.position.set(mid.x + (currentId === 'r' ? 12.0 : 5.8), mid.y + 0.35, mid.z)
  else if (mode === 'rear')
    camera.position.set(mid.x, mid.y + 0.3, mid.z - (currentId === 'r' ? 11 : 4.8))
  else if (mode === '34') {
    if (currentId === 'r') camera.position.set(mid.x + 6.4, mid.y + 1.8, mid.z + 7.6)
    else camera.position.set(mid.x + 3.8, mid.y + 1.15, mid.z + 4.4)
  } else if (mode === 'top') camera.position.set(mid.x + 0.1, currentId === 'r' ? 15.0 : 7.5, mid.z + 3.2)
  else if (mode === 'close') camera.position.set(mid.x + 1.9, mid.y + 0.35, mid.z + 2.4)
  if (currentId === 'run' && ['34', 'side', 'front', 'rear'].includes(mode))
    camera.position.sub(mid).setLength(3.87).add(mid)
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

function setSource(id) {
  source = id
  const running = currentId === 'run'
  sources.hidden = !running
  plates.equip(!running || id !== 'rig')
  for (const button of sourceBtns) {
    const selected = button.dataset.source === id
    button.classList.toggle('active', selected)
    button.setAttribute('aria-pressed', String(selected))
  }
  if (running)
    metaEl.textContent =
      (id === 'rig' ? 'Run • rig.glb' : 'Run • kiếm và súng') +
      '  /  ' +
      corsairStride.frames +
      'f  /  ' +
      corsairStride.distance.toFixed(2).replace('.', ',') +
      ' m'
}

for (const button of sourceBtns)
  button.onclick = () => {
    setSource(button.dataset.source)
    showPose(0)
  }

function selectMove(id) {
  currentId = id
  time = 0
  document.querySelectorAll('.move').forEach((b) => b.classList.toggle('active', b.dataset.id === id))
  const m = moveInfo(id)
  titleEl.textContent = m.name ? `${id.toUpperCase()} — ${m.name}` : id.toUpperCase()
  const hits = m.hit?.length
    ? m.hit.map((v) => `f${Math.round(v * 60)} (${v.toFixed(2)}s)`).join(', ')
    : 'none'
  metaEl.textContent = `Len ${m.length.toFixed(2)}s (f${Math.round(m.length * 60)}) • Cancel ${m.cancel.toFixed(2)}s • Hits: ${hits}`
  markersEl.innerHTML = ''
  for (const ht of m.hit || []) {
    const dot = document.createElement('div')
    dot.className = 'marker'
    dot.style.left = `${(ht / m.length) * 100}%`
    markersEl.appendChild(dot)
  }
  setSource(source)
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
  if (!playing && currentId === 'run' && camMode === 'fixed' && time >= moveInfo('run').length) {
    time = 0
    resetSim('run')
  }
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
addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault()
    playBtn.click()
  } else if (e.code === 'ArrowLeft') prevBtn.click()
  else if (e.code === 'ArrowRight') nextBtn.click()
})
addEventListener('resize', () => {
  frameStage()
  renderer.setSize(innerWidth, innerHeight)
})

// ── Init & Loop ──
buildMoveList()
selectMove(['#run', '#sample'].includes(location.hash) ? 'run' : 'r')

let lastNow = performance.now()
function loop(now) {
  requestAnimationFrame(loop)
  const dt = min(0.05, (now - lastNow) / 1000)
  lastNow = now
  let follow = 1
  if (playing) {
    const m = moveInfo(currentId)
    const repeat = currentId === 'run' && camMode !== 'fixed'
    const elapsed = dt * speed * (currentId === 'run' ? (cycle * runSpeed) / corsairStride.distance : 1)
    time += elapsed
    // Recenter on a loop cut without a pan back across the previous stride.
    if (time >= m.length && currentId === 'run' && !repeat) {
      time = m.length
      playing = false
      playBtn.textContent = '▶ Play'
    } else if (time > m.length) time %= m.length
    else follow = 1 - Math.exp(-23 * dt)
    advanceSim(currentId, repeat ? g.time + elapsed : time)
    updateUI()
  }
  updateCamTrack(follow)
  controls.update()
  // Leave the ground marker visible when the post would cover the pose.
  nodes.Hips.getWorldPosition(hipWorld)
  trackDelta.subVectors(hipWorld, camera.position)
  const { x, z } = camera.position
  const u = -(x * trackDelta.x + z * trackDelta.z) / max(0.001, trackDelta.x ** 2 + trackDelta.z ** 2)
  const clear = Math.hypot(x + u * trackDelta.x, z + u * trackDelta.z)
  post.visible =
    currentId !== 'dash' && currentId !== 'run' && (camMode === 'fixed' || u < 0 || u > 1 || clear > 0.78)
  renderer.render(scene, camera)
}
requestAnimationFrame(loop)
window.__UNDERTOW_VIEWER__ = {
  selectMove,
  setCamera,
  seek: (t) => {
    playing = false
    time = t
    advanceSim(currentId, t)
    playBtn.textContent = '▶ Play'
    updateCamTrack()
    updateUI()
  },
  getMoves: () => MOVE_LIST.map((m) => m.id),
}
