import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { moonRig, fingerWeight } from '../../src/lunarch/rig.js'
import { moonPose, boardRoll } from '../../src/lunarch/pose.js'
import { lunarMoves, ground, aerial, breaks, hunt, impact } from '../../src/lunarch/moves.js'
import { moonState, lunarPress, lunarTick } from '../../src/lunarch/state.js'
import { paint } from '../../src/mesh.js'
import { clamp, smooth } from '../../src/combat.js'

const { sin, cos, PI, max, min } = Math
const rad = PI / 180
const V = T.Vector3
const Q = T.Quaternion

const MOVE_LIST = [
  { group: 'Mặt đất', id: 'a', label: 'A • Slash 1' },
  { group: 'Mặt đất', id: 'b', label: 'B • Slash 2' },
  { group: 'Mặt đất', id: 'c', label: 'C • Throw' },
  { group: 'Mặt đất', id: 'd', label: 'D • Spin' },
  { group: 'Mặt đất', id: 'rise', label: 'Rise • Launch' },
  { group: 'Trên không', id: 'talon', label: 'Talon' },
  { group: 'Trên không', id: 'helix', label: 'Helix' },
  { group: 'Trên không', id: 'relay', label: 'Relay • Throw' },
  { group: 'Trên không', id: 'shear', label: 'Shear' },
  { group: 'Kỹ năng', id: 'dash', label: 'Dash' },
  { group: 'Kỹ năng', id: 'q', label: 'Q • Crescent Pursuit' },
  { group: 'Kỹ năng', id: 'pursuit', label: 'Q2 • Pursuit Chase' },
  { group: 'Kỹ năng', id: 'e', label: 'E • Orbit Breaker' },
  { group: 'Kỹ năng', id: 'f', label: 'F • Gravity Waltz' },
  { group: 'Kỹ năng', id: 'shot', label: 'F+J • Flight Shot' },
  { group: 'Kỹ năng', id: 'dive', label: 'F2 • Flight Dive' },
  { group: 'Nộ (R)', id: 'r', label: 'R • The Sky Has Fallen' },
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
scene.fog = new T.Fog(0x0c1018, 18, 55)

const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 160)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.maxPolarAngle = PI * 0.495
controls.minDistance = 1.1
controls.maxDistance = 30

// Lights
scene.add(new T.HemisphereLight(0xb8d4ff, 0x262238, 1.15))
const key = new T.DirectionalLight(0xfff4ea, 2.1)
key.position.set(5, 9, 6)
key.castShadow = true
key.shadow.mapSize.set(1024, 1024)
key.shadow.camera.near = 1
key.shadow.camera.far = 30
key.shadow.camera.left = -8
key.shadow.camera.right = 8
key.shadow.camera.top = 8
key.shadow.camera.bottom = -8
scene.add(key)

const rim = new T.DirectionalLight(0x6da8ff, 1.25)
rim.position.set(-5, 4, -6)
scene.add(rim)

const crimson = new T.PointLight(0xff4a60, 0.9, 14)
crimson.position.set(0, 2.2, -3)
scene.add(crimson)

// Floor + Grid + subtle target post at origin's front
const floor = new T.Mesh(
  new T.CircleGeometry(36, 64),
  new T.MeshStandardMaterial({ color: 0x121824, roughness: 0.88, metalness: 0.12 }),
)
floor.rotation.x = -PI / 2
floor.receiveShadow = true
scene.add(floor)
const grid = new T.GridHelper(32, 32, 0x2b3a55, 0x1a2234)
grid.position.y = 0.004
scene.add(grid)

// Target pillar at (0,0,0) — combat actions start at z=+3.2 facing -Z toward 0,0,0
const dummy = new T.Group()
const post = new T.Mesh(
  new T.CylinderGeometry(0.18, 0.24, 1.65, 16),
  new T.MeshStandardMaterial({ color: 0x273247, roughness: 0.65, metalness: 0.35 }),
)
post.position.y = 0.825
post.castShadow = true
const halo = new T.Mesh(
  new T.TorusGeometry(0.42, 0.018, 8, 32),
  new T.MeshBasicMaterial({ color: 0xff5a6e, transparent: true, opacity: 0.45 }),
)
halo.rotation.x = PI / 2
halo.position.y = 0.03
dummy.add(post, halo)
scene.add(dummy)

// ── Decode embedded rig.glb ──
function b64ToBuf(b64) {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}

const loader = new GLTFLoader()
const gltf = await new Promise((resolve, reject) => {
  loader.parse(b64ToBuf(window.__RIG_B64__), '', resolve, reject)
})

const obj = new T.Group()
const ctrl = new T.Group()
const model = gltf.scene
const nodes = {}
const p = new Float32Array(29)
paint(model, 1.25)
model.updateMatrixWorld(true)

const axis = new V(0, 1, 0)
model.traverse((n) => {
  if (n.isMesh) {
    n.frustumCulled = false
    n.castShadow = true
  }
  if (!n.isBone) return
  nodes[n.name] = n
  n.rest = n.getWorldQuaternion(new Q())
  n.axis = axis.clone().applyQuaternion(n.rest)
  n.base = n.quaternion.clone()
  n.basePos = n.position.clone()
})
ctrl.add(model)
obj.add(ctrl)
scene.add(obj)
const bones = Object.values(nodes)

// Exact hand sockets matching src/kasane/rig.js
function makeSocket(s) {
  const name = s < 0 ? 'Right' : 'Left'
  const hand = nodes[name + 'Hand']
  const socket = new T.Group()
  socket.name = 'Lunarch' + name
  const bind = hand.rest.clone().invert()
  socket.position
    .set(s < 0 ? -0.64554 : 0.6507, 1.35836, -0.016)
    .sub(hand.getWorldPosition(new V()))
    .multiplyScalar(100)
    .applyQuaternion(bind)
  const roll = 16.43 * rad
  const axes = new T.Matrix4().makeBasis(
    new V(s * cos(roll), 0, -sin(roll)),
    new V(s * sin(roll), 0, cos(roll)),
    new V(0, -s, 0),
  )
  const basis = new Q().setFromRotationMatrix(axes)
  socket.quaternion.copy(bind).multiply(basis)
  if (s > 0) socket.translateX(0.3)
  socket.scale.setScalar(100)
  hand.add(socket)
  return socket
}

const rightSocket = makeSocket(-1)
const leftSocket = makeSocket(1)
const moon = moonRig(scene, [rightSocket, leftSocket])

// Crisp weapon ribbon trails for both blade halves
function makeTrail(colorHex) {
  const N = 26
  const geo = new T.BufferGeometry()
  const pos = new Float32Array(N * 2 * 3)
  const col = new Float32Array(N * 2 * 3)
  const idx = []
  for (let i = 0; i < N - 1; i++) {
    const a = i * 2
    idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
  }
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.BufferAttribute(col, 3))
  geo.setIndex(idx)
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  scene.add(mesh)
  const c = new T.Color(colorHex)
  const ring = Array.from({ length: N }, () => [new V(), new V()])
  function clear(a, b) {
    for (let i = 0; i < N; i++) {
      ring[i][0].copy(a)
      ring[i][1].copy(b)
    }
  }
  function push(a, b) {
    for (let i = N - 1; i > 0; i--) {
      ring[i][0].copy(ring[i - 1][0])
      ring[i][1].copy(ring[i - 1][1])
    }
    ring[0][0].copy(a)
    ring[0][1].copy(b)
    const pa = geo.attributes.position
    const ca = geo.attributes.color
    for (let i = 0; i < N; i++) {
      const f = (1 - i / (N - 1)) ** 1.5
      pa.setXYZ(i * 2, ring[i][0].x, ring[i][0].y, ring[i][0].z)
      pa.setXYZ(i * 2 + 1, ring[i][1].x, ring[i][1].y, ring[i][1].z)
      ca.setXYZ(i * 2, c.r * f, c.g * f, c.b * f)
      ca.setXYZ(i * 2 + 1, c.r * f * 0.2, c.g * f * 0.2, c.b * f * 0.2)
    }
    pa.needsUpdate = true
    ca.needsUpdate = true
  }
  return { mesh, push, clear }
}

const trails = [
  { push() {}, clear() {} },
  { push() {}, clear() {} },
]

// ── Pose helpers matching src/actor.js ──
const vec = new V()
const q = new Q()
const euler = new T.Euler()
const localQ = new Q()
const hip = new V()
const ankle = new V()
const knee = new V()
const bend = new V()
const bodyQ = new Q()

function setWorld(n, rotation) {
  n.quaternion.copy(n.parent.getWorldQuaternion(localQ).invert().multiply(rotation))
  n.updateWorldMatrix(false, false)
}
function point(n, dir) {
  q.setFromUnitVectors(n.axis, dir.normalize()).multiply(n.rest)
  setWorld(n, q)
}
function arm(left) {
  const side = left ? 'Left' : 'Right'
  const sign = left ? -1 : 1
  let i = left ? 12 : 6
  for (const suffix of ['Arm', 'ForeArm']) {
    const n = nodes[side + suffix]
    point(n, vec.set(p[i] * sign, p[i + 1], p[i + 2]).applyQuaternion(bodyQ))
    i += 3
  }
}
function leg(left) {
  const sign = left ? 1 : -1
  const limb = left ? 'Left' : 'Right'
  const upper = nodes[limb + 'UpLeg']
  const lower = nodes[limb + 'Leg']
  const foot = nodes[limb + 'Foot']
  const floating = p[19] || 0
  const lift = left ? floating : 0.12 * floating
  upper.getWorldPosition(hip)
  const d = p[0]
  ankle.set(
    sign * p[5],
    (left ? 0.162 : 0.152) + max(0, d) + lift * 0.35,
    sign * p[4] - (left ? 0.04 : 0.065) - floating * (left ? 0.03 : 0.43),
  )
  vec.subVectors(ankle, hip)
  const a = lower.position.y * 0.01
  const b = foot.position.y * 0.01
  const l = clamp(vec.length(), 0.16, a + b - 0.0001)
  vec.normalize()
  const h = (a * a - b * b + l * l) / (2 * l)
  bend
    .set(sign * 0.29, 0, 1)
    .addScaledVector(vec, -(vec.z + sign * 0.29 * vec.x))
    .normalize()
  knee
    .copy(hip)
    .addScaledVector(vec, h)
    .addScaledVector(bend, Math.sqrt(max(0, a * a - h * h)))
  point(upper, vec.subVectors(knee, hip))
  point(lower, vec.subVectors(ankle, knee))
  setWorld(
    foot,
    q.setFromEuler(euler.set(floating * 0.59, sign * 0.21, 0)).multiply(foot.rest),
  )
}

function poseHand(side, az, el, roll, gripW) {
  const hand = nodes[side + 'Hand']
  if (!hand) return
  const s = side === 'Right' ? -1 : 1
  const azR = az * rad
  const elR = el * rad
  const rR = roll * rad
  const dir = vec.set(s * cos(elR) * sin(azR), sin(elR), cos(elR) * cos(azR))
  q.setFromUnitVectors(hand.axis, dir.normalize()).multiply(hand.rest)
  if (gripW > 0.001) {
    localQ.setFromAxisAngle(new V(0, 0, 1), rR * s * 0.35)
    q.multiply(localQ)
  }
  setWorld(hand, q)
}

// ── State simulation for exact deterministic scrubbing ──
let currentId = 'e'
let playing = true
let speed = 1
let time = 0
let camMode = '34'
const DT = 1 / 60

// Keep a stable action object reference per move so rig.js doesn't trigger a
// crossfade lock (rig.js compares `last !== a`).
let activeG = null
let activeAction = null

function resetGame(id) {
  const g = {
    lunar: true,
    sword: false,
    staff: false,
    twin: false,
    bow: false,
    hammer: false,
    tide: false,
    viridia: false,
    vesper: false,
    yozora: false,
    cinder: false,
    moon: moonState(100),
    time: 0,
    x: 0,
    z: 3.1,
    yaw: PI,
    lookYaw: PI,
    loft: 0,
    distance: 3.1,
    moveDir: null,
    steer: 0,
    aimPitch: 0,
    climb: 0,
    chain: 0,
    chainUntil: 0,
    airChain: false,
    action: null,
    next: null,
    cd: { q: 0, e: 0, f: 0, r: 0, dash: 0 },
    kits: [{ dash: 0 }],
    gait: { speed: 0, phase: 0 },
    field: { ox: 0, oy: 0, oz: 0, elevation: 0, lift: 0, down: 0, aim() {}, groundAt: () => 0 },
    damage() {},
    hitstop: 0,
    shake: 0,
  }
  const m = lunarMoves[id]
  const isAir = aerial.includes(id)
  const isRide = id === 'shot' || id === 'dive'
  if (isAir) g.loft = 1.6
  if (isRide) {
    g.loft = 1.9
    g.moon.flight = 4.5
    g.moon.speed = 6.5
  }
  if (id === 'pursuit') {
    g.moon.disc = { x: 0, y: 1.35, z: -2.5, at: -0.6, back: 0, a: { dir: PI } }
  }
  const a = (g.action = {
    id,
    lunar: true,
    t: 0,
    dir: PI,
    from: PI,
    x: g.x,
    z: g.z,
    wx: g.x,
    wz: g.z,
    h: g.loft,
    haste: 1,
    ride: isRide,
    air: isAir,
    swapFrom: 0,
    vertical: false,
    pitch: 0,
    stage: PI,
    side: 1,
    confirmed: 0,
    serial: 1,
    reach: min(m.chase || 0, 2.2),
    vault: isAir || id === 'r',
  })
  if (id === 'pursuit') a.disc = g.moon.disc
  activeG = g
  activeAction = a
  return g
}

function setGameTime(id, tTarget) {
  if (!activeG || !activeAction || activeAction.id !== id || tTarget < activeAction.t - 1e-4) {
    resetGame(id)
  }
  const g = activeG
  const a = activeAction
  const m = lunarMoves[id]
  const clampedT = clamp(tTarget, 0, m.length)
  // Advance g.time monotonically (prevents rig.js reset) and keep action ref stable
  g.time = clampedT + 1.0
  a.t = clampedT
  const u = a.t / m.length
  const isAir = aerial.includes(id)
  const isRide = id === 'shot' || id === 'dive'
  g.z = 3.1
  g.loft = isAir ? 1.6 : isRide ? 1.9 : 0
  if (id === 'dash') g.z = 3.1 - smooth(0, 0.75, u) * 2.5
  else if (id === 'pursuit') g.z = 3.1 - smooth(0.1, 0.65, u) * 4.4
  else if (id === 'dive') {
    g.loft = max(0, 1.9 * (1 - smooth(0.25, 0.62, u)))
    g.z = 3.1 - smooth(0.2, 0.62, u) * 2.6
  } else if (id === 'rise') {
    g.loft = sin(clamp(u, 0, 1) * PI) * 1.65
  } else if (id === 'f') {
    g.loft = smooth(0.1, 0.65, u) * 1.85
    g.moon.flight = u > 0.2 ? 4.8 : 0
  } else if (id === 'e') {
    g.z = 3.1 - smooth(0, 0.75, u) * 2.1
  } else if (id === 'r') {
    g.loft = u > 0.05 && u < 0.85 ? 1.5 + sin(u * PI * 3) * 0.45 : 0
    g.moon.flight = 0
  }
  return g
}

const buildGame = setGameTime

function applyPose(g) {
  moonPose(g, p, 0)
  obj.position.set(0, 0, 0)
  obj.rotation.set(0, 0, 0)
  ctrl.rotation.set(0, 0, 0)
  for (const n of bones) {
    n.quaternion.copy(n.base)
    n.position.copy(n.basePos)
  }
  nodes.Hips.position.y += p[0] * 100
  nodes.Hips.position.x += p[20] * 100
  nodes.Hips.quaternion.setFromEuler(euler.set(0, p[2] * rad * 0.36, 0))
  for (const k of ['Spine02', 'Spine01', 'Spine']) {
    nodes[k].quaternion.setFromEuler(
      euler.set((p[1] * rad) / 3, (p[2] * rad * 0.64) / 3, (p[3] * rad) / 3),
    )
  }
  nodes.neck.quaternion.setFromEuler(
    euler.set(-p[1] * rad * 0.45, -p[2] * rad * 0.58, -p[3] * rad * 0.31),
  )
  model.updateWorldMatrix(true, true)
  nodes.Spine.getWorldQuaternion(bodyQ)
  arm(true)
  arm(false)
  leg(true)
  leg(false)
  poseHand('Right', p[21], p[22], p[25], fingerWeight(g, 0))
  poseHand('Left', p[23], p[24], p[26], fingerWeight(g, 1))

  obj.position.set(g.x, g.loft, g.z)
  obj.rotation.y = g.yaw
  ctrl.rotation.y = p[18] * rad
  ctrl.position.set(0, 0, 0)
  if (g.moon.flight) {
    ctrl.rotation.z = boardRoll(g)
  }
  obj.updateMatrixWorld(true)
  moon.place(g)
}

function setCamera(mode) {
  camMode = mode
  camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === mode))
  const t = new V(0, 1.15, 2.2)
  if (mode === 'front') camera.position.set(0, 1.35, 6.2)
  else if (mode === 'side') camera.position.set(4.8, 1.35, 2.2)
  else if (mode === '34') camera.position.set(3.2, 2.05, 5.6)
  else if (mode === 'top') camera.position.set(0.2, 7.2, 3.8)
  else if (mode === 'close') camera.position.set(1.5, 1.55, 4.4)
  controls.target.copy(t)
  controls.update()
}

function buildMoveList() {
  let lastGroup = ''
  for (const item of MOVE_LIST) {
    if (item.group !== lastGroup) {
      lastGroup = item.group
      const h = document.createElement('div')
      h.className = 'grp'
      h.textContent = lastGroup
      listEl.appendChild(h)
    }
    const b = document.createElement('button')
    b.className = 'move'
    b.dataset.id = item.id
    const m = lunarMoves[item.id]
    b.innerHTML = `<span>${item.label}</span><em>${m.length.toFixed(2)}s</em>`
    b.onclick = () => selectMove(item.id)
    listEl.appendChild(b)
  }
}

function selectMove(id) {
  currentId = id
  time = 0
  document.querySelectorAll('.move').forEach((b) => b.classList.toggle('active', b.dataset.id === id))
  const m = lunarMoves[id]
  titleEl.textContent = m.name ? `${id.toUpperCase()} — ${m.name}` : id.toUpperCase()
  const hits = m.hit?.length ? m.hit.map((v) => v.toFixed(2) + 's').join(', ') : 'none'
  metaEl.textContent = `Len ${m.length.toFixed(2)}s • Cancel ${m.cancel.toFixed(2)}s • Hits: ${hits}`
  markersEl.innerHTML = ''
  for (const ht of m.hit || []) {
    const dot = document.createElement('div')
    dot.className = 'marker'
    dot.style.left = `${(ht / m.length) * 100}%`
    markersEl.appendChild(dot)
  }
  scrub.max = m.length
  scrub.step = 0.005
  // Keep camera framed when switching between ground, aerial, and R ult moves
  if (id === 'r') {
    camera.position.set(5.5, 4.2, 9.8)
    controls.target.set(0, 2.3, 2.6)
    controls.update()
  } else if (aerial.includes(id) || id === 'shot' || id === 'dive' || id === 'f') {
    camera.position.set(4.1, 3.0, 6.9)
    controls.target.set(0, 2.0, 2.4)
    controls.update()
  } else {
    setCamera(camMode)
  }
  // Clear trails cleanly
  const g = buildGame(currentId, 0)
  applyPose(g)
  moon.halves.forEach((h, i) => trails[i].clear(h.tip, h.edge))
  updateUI(g)
}

function updateUI(g) {
  const m = lunarMoves[currentId]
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
  const g = buildGame(currentId, time)
  applyPose(g)
  updateUI(g)
}
nextBtn.onclick = () => {
  playing = false
  playBtn.textContent = '▶ Play'
  const m = lunarMoves[currentId]
  time = min(m.length, time + DT)
  const g = buildGame(currentId, time)
  applyPose(g)
  moon.halves.forEach((h, i) => trails[i].push(h.tip, h.edge))
  updateUI(g)
}
scrub.oninput = () => {
  playing = false
  playBtn.textContent = '▶ Play'
  time = parseFloat(scrub.value)
  const g = buildGame(currentId, time)
  applyPose(g)
  moon.halves.forEach((h, i) => trails[i].clear(h.tip, h.edge))
  updateUI(g)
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
setCamera('34')
selectMove('e')

let last = performance.now()
function loop(now) {
  requestAnimationFrame(loop)
  const dt = min(0.05, (now - last) / 1000)
  last = now
  if (playing) {
    const m = lunarMoves[currentId]
    time += dt * speed
    if (time > m.length) {
      time = 0
      const g0 = buildGame(currentId, 0)
      applyPose(g0)
      moon.halves.forEach((h, i) => trails[i].clear(h.tip, h.edge))
    }
    const g = buildGame(currentId, time)
    applyPose(g)
    moon.halves.forEach((h, i) => trails[i].push(h.tip, h.edge))
    updateUI(g)
  }
  controls.update()
  renderer.render(scene, camera)
}
requestAnimationFrame(loop)
window.__LUNARCH_VIEWER__ = { selectMove, setCamera, getMoves: () => MOVE_LIST.map((m) => m.id) }
