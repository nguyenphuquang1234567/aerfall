import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { handSocket } from '../../src/kasane/rig.js'
import { makeGlass } from '../../src/zephyr/rig.js'
import { zephyr, begin, flight } from '../../src/zephyr/moves.js'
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
scene.background = new T.Color(0x09131c)
scene.fog = new T.Fog(0x09131c, 24, 72)

const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 180)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.maxPolarAngle = PI * 0.495
controls.minDistance = 1.1
controls.maxDistance = 40

// Studio lighting tuned for Thiên Kính's ocean-glass/cyan/gold sword
scene.add(new T.HemisphereLight(0xbbe8ff, 0x162638, 1.35))
const key = new T.DirectionalLight(0xf6fcff, 2.3)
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

const rim = new T.DirectionalLight(0x52c8ff, 1.35)
rim.position.set(-5, 5, -6)
scene.add(rim)

const gold = new T.PointLight(0xffcf7a, 0.85, 18)
gold.position.set(0, 2.4, -1.5)
scene.add(gold)

// Ground + grid + target post at origin
const floor = new T.Mesh(
  new T.CircleGeometry(42, 64),
  new T.MeshStandardMaterial({ color: 0x0e1924, roughness: 0.86, metalness: 0.16 }),
)
floor.rotation.x = -PI / 2
floor.receiveShadow = true
scene.add(floor)
const grid = new T.GridHelper(36, 36, 0x26445e, 0x142434)
grid.position.y = 0.004
scene.add(grid)

const dummy = new T.Group()
const post = new T.Mesh(
  new T.CylinderGeometry(0.18, 0.24, 1.65, 16),
  new T.MeshStandardMaterial({ color: 0x20354a, roughness: 0.65, metalness: 0.35 }),
)
post.position.y = 0.825
post.castShadow = true
const halo = new T.Mesh(
  new T.TorusGeometry(0.45, 0.018, 8, 32),
  new T.MeshBasicMaterial({ color: 0x4dd6ff, transparent: true, opacity: 0.55 }),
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

const [rigGltf, glassGltf] = await Promise.all([
  parseGLB(window.__RIG_B64__),
  parseGLB(window.__GLASS_B64__),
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

// makeSpear creates RightGuard/LeftGuard bones on nodes before bakedPose runs.
for (const key of ['RightGuard', 'LeftGuard']) {
  const arm = nodes[key.replace('Guard', 'Arm')]
  const bone = new T.Bone()
  bone.name = key
  bone.position.copy(arm.basePos)
  bone.quaternion.copy(arm.base)
  bone.basePos = arm.basePos.clone()
  bone.base = arm.base.clone()
  bone.rest = arm.rest.clone()
  bone.axis = arm.axis.clone()
  arm.parent.add(bone)
  nodes[key] = bone
}

const twin = {
  right: { socket: handSocket(nodes, -1) },
  left: { socket: handSocket(nodes, 1) },
}

ctrl.add(model)
obj.add(ctrl)
scene.add(obj)

const glass = makeGlass(glassGltf, glassBuf, nodes, twin, skin)
const bones = Object.values(nodes)

// ── Playback & Deterministic Scrubbing ──
const DT = 1 / 60
let currentId = 'r'
let playing = true
let speed = 1
let time = 0
let camMode = '34'

function moveInfo(id) {
  if (id === 'idle') return { name: 'Idle', length: 2.6, cancel: 2.6, hit: [] }
  return zephyr[id]
}

let g = null
let a = null

function resetSim(id) {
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
    action: null,
    gait: { speed: 0, phase: 0, idle: 1 },
    cd: { q: 0, e: 0, f: 0, r: 0, dash: 0 },
    moves: zephyr,
    field: { ox: 0, oy: 0, oz: 0, down: 0, lift: 0 },
    emit() {},
  }
  if (id !== 'idle') {
    a = { id, t: 0, dir: 0, from: 0, glass: true }
    g.action = a
    begin(g, a)
  } else {
    a = null
  }
  for (const b of bones) {
    b.quaternion.copy(b.base)
    b.position.copy(b.basePos)
  }
  showPose(0.11)
}

const noRun = () => {}
function showPose(dt) {
  obj.position.set(0, 0, 0)
  obj.rotation.set(0, 0, 0)
  obj.updateMatrixWorld(true)
  glass.pose(g, dt, noRun)
  obj.position.set(g.x, 0, g.z)
  obj.rotation.set(0, g.yaw, 0)
  obj.updateMatrixWorld(true)
  glass.update()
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
      } else flight(g, a)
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
  if (currentId === 'r') return currentFocus.set(hipWorld.x * 0.5, max(1.3, hipWorld.y * 0.7 + 0.6), hipWorld.z * 0.5)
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
    camera.position.set(mid.x + (mode === 'right' ? -0.75 : 0.75), mid.y + 0.2, mid.z + 1.05)
  else if (mode === 'front') camera.position.set(mid.x, mid.y + 0.25, mid.z + (currentId === 'r' ? 10.5 : 5.8))
  else if (mode === 'side') camera.position.set(mid.x + (currentId === 'r' ? 11.0 : 5.8), mid.y + 0.35, mid.z)
  else if (mode === '34') {
    if (currentId === 'r') camera.position.set(mid.x + 5.8, mid.y + 1.6, mid.z + 6.8)
    else camera.position.set(mid.x + 3.8, mid.y + 1.15, mid.z + 4.4)
  } else if (mode === 'top') camera.position.set(mid.x + 0.1, currentId === 'r' ? 14.0 : 7.5, mid.z + 3.2)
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
selectMove('r')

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
window.__ZEPHYR_VIEWER__ = {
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
