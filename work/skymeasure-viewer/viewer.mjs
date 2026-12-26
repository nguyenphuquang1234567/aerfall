import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { makeSpear } from '../../src/skymeasure/rig.js'
import { spearMoves, beginSpear, moveSpear } from '../../src/skymeasure/moves.js'
import { paint } from '../../src/mesh.js'

const { min, max, PI } = Math
const V = T.Vector3
const Q = T.Quaternion

const MOVE_LIST = [
  { group: 'Cơ bản', id: 'idle', label: 'Idle', len: 2.6, hits: [] },
  { group: 'Cơ bản', id: 'a', label: 'A • Thrust 1' },
  { group: 'Cơ bản', id: 'b', label: 'B • Sweep 2' },
  { group: 'Cơ bản', id: 'c', label: 'C • Double Cut' },
  { group: 'Kỹ năng', id: 'dash', label: 'Dash' },
  { group: 'Kỹ năng', id: 'q', label: 'Q • Cloud Vault' },
  { group: 'Kỹ năng', id: 'e', label: 'E • Three Roads' },
  { group: 'Kỹ năng', id: 'f', label: 'F • Wayward Needle' },
  { group: 'Nộ (R)', id: 'r', label: 'R • Burglary of Heaven' },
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
scene.background = new T.Color(0x0c1018)
scene.fog = new T.Fog(0x0c1018, 22, 68)

const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 180)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.maxPolarAngle = PI * 0.495
controls.minDistance = 1.2
controls.maxDistance = 36

// Clean studio lighting
scene.add(new T.HemisphereLight(0xc2dcff, 0x262238, 1.2))
const key = new T.DirectionalLight(0xfff5ea, 2.2)
key.position.set(5, 10, 6)
key.castShadow = true
key.shadow.mapSize.set(1024, 1024)
key.shadow.camera.near = 1
key.shadow.camera.far = 36
key.shadow.camera.left = -10
key.shadow.camera.right = 10
key.shadow.camera.top = 12
key.shadow.camera.bottom = -8
scene.add(key)

const rim = new T.DirectionalLight(0x78b0ff, 1.25)
rim.position.set(-5, 5, -6)
scene.add(rim)

const warm = new T.PointLight(0xffb44a, 0.75, 16)
warm.position.set(0, 2.2, 0)
scene.add(warm)

// Ground + grid + target pillar at origin
const floor = new T.Mesh(
  new T.CircleGeometry(42, 64),
  new T.MeshStandardMaterial({ color: 0x131926, roughness: 0.88, metalness: 0.12 }),
)
floor.rotation.x = -PI / 2
floor.receiveShadow = true
scene.add(floor)
const grid = new T.GridHelper(36, 36, 0x2b3a55, 0x1a2234)
grid.position.y = 0.004
scene.add(grid)

const dummy = new T.Group()
const post = new T.Mesh(
  new T.CylinderGeometry(0.18, 0.24, 1.65, 16),
  new T.MeshStandardMaterial({ color: 0x273247, roughness: 0.65, metalness: 0.35 }),
)
post.position.y = 0.825
post.castShadow = true
const halo = new T.Mesh(
  new T.TorusGeometry(0.45, 0.018, 8, 32),
  new T.MeshBasicMaterial({ color: 0xffb231, transparent: true, opacity: 0.5 }),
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

const [rigGltf, spearGltf] = await Promise.all([
  parseGLB(window.__RIG_B64__),
  parseGLB(window.__SPEAR_B64__),
])
const spearBuf = b64ToBuf(window.__SPEAR_BIN_B64__)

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

// Right-hand palm socket (matches src/actor.js -> makeSpear)
const palm = new T.Group()
const hand = nodes.RightHand
const bind = hand.rest.clone().invert()
palm.position
  .set(-0.64554, 1.35836, -0.016)
  .sub(hand.getWorldPosition(new V()))
  .multiplyScalar(100)
  .applyQuaternion(bind)
hand.add(palm)

ctrl.add(model)
obj.add(ctrl)
scene.add(obj)

const spear = makeSpear(spearGltf, spearBuf, ctrl, nodes, palm, skin)
const bones = Object.values(nodes)

// ── Playback & Deterministic Scrubbing ──
const DT = 1 / 60
let currentId = 'q'
let playing = true
let speed = 1
let time = 0
let camMode = '34'


function moveInfo(id) {
  if (id === 'idle') return { name: 'Idle', length: 2.6, cancel: 2.6, hit: [] }
  return spearMoves[id]
}

// Keep one stable action ref per move while stepping forward cleanly
let g = null
let a = null

function resetSim(id) {
  g = {
    spear: true,
    time: 0,
    x: 0,
    z: -3.4,
    yaw: 0,
    distance: 3.4,
    moveDir: null,
    loft: 0,
    action: null,
    cd: { q: 0, e: 0, f: 0, r: 0, dash: 0 },
    moves: spearMoves,
    field: { ox: 0, oy: 0, oz: 0, down: 0, lift: 0 },
    emit() {},
  }
  if (id !== 'idle') {
    a = { id, t: 0, dir: 0, from: 0, spear: true }
    g.action = a
    beginSpear(g, a)
  } else {
    a = null
  }
  // Reset bones cleanly before first frame of new move
  for (const b of bones) {
    b.quaternion.copy(b.base)
    b.position.copy(b.basePos)
  }
  showPose(0.11)
}

const noRun = () => {}
function showPose(dt) {
  // Match actor.js. The palm drives a prop parented to the same root.
  // Solve both at the origin, then apply travel and heading exactly once.
  obj.position.set(0, 0, 0)
  obj.rotation.set(0, 0, 0)
  obj.updateMatrixWorld(true)
  spear.pose(g, dt, noRun, 0)
  obj.position.set(g.x, 0, g.z)
  obj.rotation.set(0, g.yaw, 0)
  obj.updateMatrixWorld(true)
  spear.update(g, dt)
}

function advanceSim(id, targetT) {
  const m = moveInfo(id)
  const clamped = max(0, min(m.length, targetT))
  if (!g || (id === 'idle' ? a !== null : !a || a.id !== id) || clamped < (a ? a.t : g.time) - 1e-4) {
    resetSim(id)
  }
  const startT = a ? a.t : g.time
  const diff = clamped - startT
  const steps = max(1, Math.ceil(diff / DT))
  const stepDt = diff / steps
  for (let i = 0; i < steps; i++) {
    g.time += stepDt
    if (a) {
      a.t = min(m.length, a.t + stepDt)
      if (id === 'dash') {
        const [start, end, travel] = m.move
        const u = max(0, min(1, (a.t - start) / (end - start)))
        g.z = -g.distance + travel * u * u * (3 - 2 * u)
      } else moveSpear(g, a)
    }
    showPose(stepDt || DT)
  }
}

const hipWorld = new V(), currentFocus = new V(), trackDelta = new V()
function focus() {
  nodes.Hips.getWorldPosition(hipWorld)
  if (camMode === 'right' || camMode === 'left') {
    const arm = camMode === 'right' ? 'Right' : 'Left'
    nodes[arm + 'Hand'].getWorldPosition(currentFocus)
    nodes[arm + 'Arm'].getWorldPosition(hipWorld)
    return currentFocus.lerp(hipWorld, 0.42)
  }
  if (currentId === 'r') return currentFocus.set(hipWorld.x * 0.5, max(1.3, hipWorld.y * 0.65 + 0.8), hipWorld.z * 0.5)
  return currentFocus.set(hipWorld.x, max(1.0, hipWorld.y + 0.1), hipWorld.z)
}

function updateCamTrack() {
  trackDelta.subVectors(focus(), controls.target).multiplyScalar(playing ? 0.32 : 1)
  camera.position.add(trackDelta)
  controls.target.add(trackDelta)
}

function setCamera(mode) {
  camMode = mode
  camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === mode))
  const mid = focus()
  if (mode === 'right' || mode === 'left')
    camera.position.set(mid.x + (mode === 'right' ? -0.73 : 0.73), mid.y + 0.2, mid.z + 1.03)
  else if (mode === 'front') camera.position.set(mid.x, mid.y + 0.25, mid.z + (currentId === 'r' ? 12.5 : 5.8))
  else if (mode === 'side') camera.position.set(mid.x + (currentId === 'r' ? 13.0 : 5.8), mid.y + 0.35, mid.z)
  else if (mode === '34') {
    if (currentId === 'r') camera.position.set(mid.x + 6.2, mid.y + 1.3, mid.z + 7.1)
    else camera.position.set(mid.x + 3.8, mid.y + 1.15, mid.z + 4.4)
  } else if (mode === 'top') camera.position.set(mid.x + 0.1, currentId === 'r' ? 15.5 : 7.5, mid.z + 3.2)
  else if (mode === 'close') camera.position.set(mid.x + 1.9, mid.y + 0.35, mid.z + 2.4)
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
  renderer.setSize(innerWidth, innerHeight)
})

// ── Init & Loop ──
buildMoveList()
selectMove('q')

let lastNow = performance.now()
function loop(now) {
  requestAnimationFrame(loop)
  const dt = min(0.05, (now - lastNow) / 1000)
  lastNow = now
  if (playing) {
    const m = moveInfo(currentId)
    time += dt * speed
    if (time > m.length) time = 0
    advanceSim(currentId, time)
    updateUI()
  }
  updateCamTrack()
  controls.update()
  renderer.render(scene, camera)
}
requestAnimationFrame(loop)
window.__SKY_VIEWER__ = {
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
  ...(location.search.includes('qa') ? { renderer, scene, camera, controls, nodes, skin, spear, palm, obj } : {}),
}
