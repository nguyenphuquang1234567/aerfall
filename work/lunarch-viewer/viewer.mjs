import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { moonRig } from '../../src/lunarch/rig.js'
import { moonPose, boardRoll, moonChannels } from '../../src/lunarch/pose.js'
import { lunarMoves, ground, aerial, rushChain } from '../../src/lunarch/moves.js'
import { moonBody } from '../../src/lunarch/limbs.js'
import { handSocket } from '../../src/kasane/rig.js'
import { makeFingers } from '../../src/swordHand.js'
import { paint } from '../../src/mesh.js'
import { Combat } from '../../src/combat.js'

const { PI, max, min } = Math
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
  { group: 'Nộ (R)', id: 'wake', label: 'R • Blood Moon Rush' },
  { group: 'Nộ (R)', id: 'fang', label: 'J1 • Fang' },
  { group: 'Nộ (R)', id: 'rake', label: 'J2 • Rake' },
  { group: 'Nộ (R)', id: 'reel', label: 'J3 • Reel' },
  { group: 'Nộ (R)', id: 'sunder', label: 'J4 • Sunder' },
  { group: 'Nộ (R)', id: 'bloodstep', label: 'Space • Bloodstep' },
  { group: 'Nộ (R)', id: 'riposte', label: 'Space + J • Riposte' },
  { group: 'Nộ (R)', id: 'moonfall', label: 'R2 • Moonfall' },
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
// Centre the actor in the usable viewport between the list and controls.
function frameViewer() {
  camera.setViewOffset(innerWidth, innerHeight, -124, 36, innerWidth, innerHeight)
}
frameViewer()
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

// Floor + Grid + target marker at origin's front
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

// Target marker at (0,0,0) — combat actions start at z=+3.2 facing -Z toward 0,0,0
const dummy = new T.Group()
const halo = new T.Mesh(
  new T.TorusGeometry(0.42, 0.018, 8, 32),
  new T.MeshBasicMaterial({ color: 0xff5a6e, transparent: true, opacity: 0.45 }),
)
halo.rotation.x = PI / 2
halo.position.y = 0.03
dummy.add(halo)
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
const p = new Float32Array(moonChannels)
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

const hands = [handSocket(nodes, -1), handSocket(nodes, 1)]
const moon = moonRig(scene, hands, ctrl)
const body = moonBody(nodes, model.getObjectByProperty('isSkinnedMesh', true))
const fingers = makeFingers(nodes)
const origin = new V(),
  follow = new V(),
  lightOffset = key.position.clone()
scene.add(key.target)
let currentId = 'e'
let playing = true
let speed = 1
let time = 0
let camMode = '34'
const DT = 1 / 60
const sampleRate = 120
let sim, activeId, sample

// Advance combat on its authored timeline. Replaying from a neutral state
// when scrubbing backwards reproduces the same joints and the same catch.
function pose(g, dt) {
  obj.position.set(0, 0, 0)
  obj.rotation.set(0, 0, 0)
  ctrl.rotation.set(0, 0, 0)
  for (const n of bones) {
    n.position.copy(n.basePos)
    n.quaternion.copy(n.base)
  }
  moonPose(g, p, 0)
  body(g, p, dt)
  fingers(g, 0, 0)
  obj.position.set(g.x, g.loft, g.z)
  obj.rotation.y = g.yaw
  ctrl.rotation.set(0, p[18] * rad, g.moon.flight ? boardRoll(g) : 0, 'YXZ')
  obj.updateMatrixWorld(true)
  moon.place(g)
}
function advance(dt) {
  // A paused contact in game consumes no action time in the scrubber.
  sim.stop = 0
  sim.tick(dt, 0, 0, false)
  pose(sim, dt)
}
function resetGame(id) {
  body.reset()
  activeId = id
  sample = 0
  sim = new Combat(() => {}, 'lunarch')
  sim.immortal = true
  sim.x = 0
  sim.z = 3.12
  sim.yaw = PI
  sim.time = 0.42
  if (aerial.includes(id)) sim.loft = 1.6
  pose(sim, DT)
  if (id === 'shot' || id === 'dive' || id === 'pursuit') {
    sim.press(id === 'pursuit' ? 'q' : 'f')
    while (sim.action) advance(1 / sampleRate)
  }
  if (ground.includes(id) || aerial.includes(id)) {
    sim.chainUntil = sim.time + 1
    sim.airChain = aerial.includes(id)
    sim.chain = (sim.airChain ? aerial : ground).indexOf(id)
    sim.press('attack')
  } else if (id === 'wake' || id === 'moonfall' || id === 'bloodstep' || lunarMoves[id].rush) {
    // Play the real transitions up to the selected action, then scrub its local time.
    const begin = (key) => {
      while (sim.action && sim.action.t < lunarMoves[sim.action.id].cancel) advance(1 / sampleRate)
      sim.press(key)
    }
    begin('r')
    if (id !== 'wake') {
      begin('attack')
      for (let i = 0; i < rushChain.indexOf(id); i++) begin('attack')
      if (id === 'bloodstep' || id === 'riposte') begin('dash')
      if (id === 'riposte') begin('attack')
      if (id === 'moonfall') begin('r')
    }
  } else sim.press({ shot: 'attack', dive: 'f', pursuit: 'q' }[id] || id)
  if (sim.action?.id !== id) throw Error('Missing move ' + id)
  pose(sim, 0)
}
function seek(id, t) {
  const target = Math.round(t * sampleRate)
  if (id !== activeId || target < sample) resetGame(id)
  while (sample < target) {
    const remaining = sim.action ? lunarMoves[id].length - sim.action.t : 0
    // Hold the last authored frame. The next game tick would enter idle.
    if (remaining > 1e-6) advance(min(1 / sampleRate, remaining - 1e-7) / sim.action.haste)
    sample++
  }
  follow.subVectors(obj.position, origin)
  camera.position.add(follow)
  controls.target.add(follow)
  origin.copy(obj.position)
  key.target.position.copy(origin)
  key.position.copy(lightOffset).add(origin)
  rim.position.set(-5, 4, -6).add(origin)
  rim.target = key.target
  crimson.position.set(0, 2.2, -3).add(origin)
  dummy.visible = sim.loft < 1.1 && sim.distance > 1
  updateUI()
}

function setCamera(mode) {
  camMode = mode
  camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === mode))
  const target = controls.target.copy(origin)
  target.y += 0.92
  if (mode === 'front') camera.position.set(0, 0.15, -3.72)
  else if (mode === 'side') camera.position.set(3.96, 0.18, 0)
  else if (mode === '34') camera.position.set(2.24, 0.69, -3.37)
  else if (mode === 'top') camera.position.set(-0.01, 4.93, -0.5)
  else if (mode === 'close') camera.position.set(1.06, 0.28, -2.27)
  camera.position.add(target)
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
  seek(id, 0)
}

function updateUI() {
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
  seek(currentId, time)
}
nextBtn.onclick = () => {
  playing = false
  playBtn.textContent = '▶ Play'
  const m = lunarMoves[currentId]
  time = min(m.length, time + DT)
  seek(currentId, time)
}
scrub.oninput = () => {
  playing = false
  playBtn.textContent = '▶ Play'
  time = parseFloat(scrub.value)
  seek(currentId, time)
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
  frameViewer()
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
    if (time > m.length) time %= m.length
    seek(currentId, time)
  }
  controls.update()
  renderer.render(scene, camera)
}
requestAnimationFrame(loop)
window.__LUNARCH_VIEWER__ = { selectMove, setCamera, getMoves: () => MOVE_LIST.map((m) => m.id) }
