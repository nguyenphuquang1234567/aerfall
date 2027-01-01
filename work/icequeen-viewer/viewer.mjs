import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { queen, gate } from '../../src/ice/actor.js'
import { iceMoves, IceCourt } from '../../src/ice/duel.js'
import { lake } from '../../src/ice/lake.js'
import { spectacle } from '../../src/ice/spectacle.js'
import { pipeline } from '../../src/renderer.js'
import { sever, headDrop, firstKnee, lastKnee, chestDrop } from '../../src/ice/ending.js'
import { hardIce } from '../../src/ice/polar.js'
import { Facing } from '../../src/ice/facing.js'
import { smooth } from '../../src/combat.js'

function b64ToBuf(b64) {
  const bin = atob(b64)
  const buf = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
  return buf.buffer
}

const MOVES = [
  { group: 'Trạng thái / Idle', items: [
    { id: 'idle', label: 'Gentle Idle (Baked 8s)', meta: 'Wind/hair/skirt loop', length: 8, beats: [], state: 'ready' },
    { id: 'tracking', label: 'Quay theo người chơi', meta: 'Đổi hướng và dừng bước · 8s', length: 8, beats: [], state: 'duel' },
    { id: 'intro', label: 'Intro Pose', meta: 'Opening sequence', length: 7.4, beats: [], state: 'intro' },
    { id: 'broken', label: 'Guard Broken', meta: 'Stagger pose', length: 2.2, beats: [], state: 'ready', open: true },
    { id: 'fallen', label: 'Defeated / Fall', meta: 'Last hit · 5s', length: 5, beats: [sever, headDrop, firstKnee, lastKnee, chestDrop], state: 'won' },
  ]},
  { group: '4 Chiêu thường', items: ['needles', 'maw', 'bloom', 'calve'].map((id) => ({
    id,
    label: iceMoves[id].name,
    meta: `${id} · ${iceMoves[id].length.toFixed(2)}s · ${iceMoves[id].beats.length} hits`,
    length: iceMoves[id].length,
    beats: iceMoves[id].beats,
    castDef: iceMoves[id],
  }))},
  { group: '2 Ultimate (Normal)', items: Object.keys(iceMoves).filter((id) => iceMoves[id].ultimate).map((id) => ({
    id,
    label: iceMoves[id].name,
    meta: `${id} · ${iceMoves[id].length.toFixed(2)}s · ${iceMoves[id].beats.length} hits`,
    length: iceMoves[id].length,
    beats: iceMoves[id].beats,
    castDef: iceMoves[id],
  }))},
  { group: 'Chế độ Hard (+1 Đòn, +1 Ult)', items: Object.keys(hardIce).map((id) => ({
    id,
    label: hardIce[id].name,
    meta: id === 'palace' ? '4 lượt lao · 1 vụ nổ · 15 s' : `${id}${hardIce[id].ultimate ? ' (Ult)' : ''} · ${hardIce[id].length.toFixed(2)}s · ${hardIce[id].beats.length} hits`,
    length: hardIce[id].length,
    beats: hardIce[id].beats,
    castDef: hardIce[id],
  }))},
]

const FLAT = MOVES.flatMap((g) => g.items)
const canvas = document.getElementById('c')
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
renderer.setSize(innerWidth, innerHeight)
renderer.outputColorSpace = T.SRGBColorSpace
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08

const scene = new T.Scene()
scene.background = new T.Color('#0c121b')
scene.fog = new T.Fog('#0c121b', 16, 62)

const effects = new T.Scene()

const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.06, 180)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.target.set(0, 1.18, 0)

const pipe = pipeline(renderer, scene, effects, camera, 2)
pipe.bloom.value = 1

scene.add(new T.HemisphereLight('#cfe8ff', '#1a2538', 1.35))
const key = new T.DirectionalLight('#f2f8ff', 2.0)
key.position.set(3.2, 5.2, 3.8)
scene.add(key)
const rim = new T.DirectionalLight('#7cc8ff', 1.35)
rim.position.set(-3.5, 2.8, -3.2)
scene.add(rim)
const fill = new T.DirectionalLight('#b9d4ff', 0.6)
fill.position.set(0, 1.5, -2.5)
scene.add(fill)

const grid = new T.GridHelper(20, 40, '#2f4566', '#182438')
scene.add(grid)

const loader = new GLTFLoader()
let actor = null
let active = FLAT[0]
let t = 0
let clock = 0
let playing = true
let speed = 1
let hitAt = -10
let showBones = false
let showVfx = true
let showLake = true
let skeletonHelper = null
let stage = null
let fx = null
let court = null
let lastSimT = -1
let lastSimId = ''
const castObj = { id: '', t: 0, length: 1, beats: [], ultimate: false }

function makeFakeGame(field = null) {
  return {
    hard: true,
    x: 0,
    z: 6.2,
    vx: 0,
    vz: 0,
    hp: 10000,
    maxHP: 10000,
    gateHP: 0,
    distance: 6.2,
    time: clock,
    loft: 0,
    bare: false,
    hitStop: 0,
    action: null,
    field,
    emit() {},
    wound() {},
    catchWound() {},
  }
}

function buildCourtAt(m, targetT) {
  const c = new IceCourt()
  c.wound = () => {}
  const fg = makeFakeGame(c)
  c.state = 'duel'
  c.ox = 0
  c.oz = 0
  c.x = 0
  c.z = 5.4
  c.yaw = 0
  c.conduct(fg, m.id)
  const stepDt = 1 / 60
  const steps = Math.min(2400, Math.floor(targetT / stepDt))
  for (let i = 0; i < steps; i++) {
    fg.time = (i + 1) * stepDt
    c.step(fg, stepDt)
    if (!c.cast) break
  }
  const rem = targetT - steps * stepDt
  if (rem > 1e-4 && c.cast) {
    fg.time = targetT
    c.step(fg, rem)
  }
  if (c.cast) c.cast.t = targetT
  c.clock = targetT
  c.state = 'duel'
  return c
}

const CAM_PRESETS = {
  wide: { pos: [11.8, 11.1, 15.1], tgt: [0, 3.55, 0] },
  front: { pos: [0, 1.38, 4.7], tgt: [0, 1.0, 0] },
  back: { pos: [0, 1.38, -4.7], tgt: [0, 1.0, 0] },
  side: { pos: [4.7, 1.32, 0], tgt: [0, 1.0, 0] },
  '34': { pos: [3.1, 1.65, 3.6], tgt: [0, 1.0, 0] },
  top: { pos: [0, 5.2, 1.4], tgt: [0, 1.0, 0] },
  close: { pos: [0.55, 1.88, 1.65], tgt: [0, 1.72, 0] },
}
const focus = new T.Vector3()
const travel = new T.Vector3()
const torsoOffset = new T.Vector3()
let chest
function setCam(preset) {
  const p = CAM_PRESETS[preset]
  if (!p) return
  camera.position.fromArray(p.pos).add(focus)
  controls.target.fromArray(p.tgt).add(focus)
  controls.update()
  document.querySelectorAll('#top button[data-cam]').forEach((b) =>
    b.classList.toggle('active', b.dataset.cam === preset),
  )
}
setCam('34')

const movesEl = document.getElementById('moves')
const titleEl = document.getElementById('move-title')
const metaEl = document.getElementById('move-meta')
const hitPill = document.getElementById('hit-pill')
const scrub = document.getElementById('scrub')
const markers = document.getElementById('markers')
const timeRead = document.getElementById('time-read')
const playBtn = document.getElementById('play')

for (const g of MOVES) {
  const h = document.createElement('div')
  h.className = 'grp'
  h.textContent = g.group
  movesEl.appendChild(h)
  for (const m of g.items) {
    const b = document.createElement('button')
    b.className = 'move'
    b.dataset.id = m.id
    b.innerHTML = `<span>${m.label}</span><em>${m.length.toFixed(1)}s</em>`
    b.onclick = () => selectMove(m)
    movesEl.appendChild(b)
  }
}

function selectMove(m) {
  // Start this loop from rest even if the previous preview was airborne.
  // Combat uses its current hit pose instead.
  if (m.id === 'fallen' && actor) {
    actor.pose({ clock: 0, state: 'ready', yaw: 0, hitAt: -10 }, {}, 0, 0, 0)
  }
  active = m
  t = 0
  hitAt = -10
  court = null
  lastSimT = -1
  lastSimId = ''
  scrub.max = String(m.length)
  scrub.value = '0'
  titleEl.textContent = m.label
  metaEl.textContent = m.meta
  markers.innerHTML = ''
  for (const bt of m.beats) {
    const mk = document.createElement('div')
    mk.className = 'marker'
    mk.style.left = `${(bt / m.length) * 100}%`
    markers.appendChild(mk)
  }
  document.querySelectorAll('.move').forEach((el) =>
    el.classList.toggle('active', el.dataset.id === m.id),
  )
}

// Reuse the in-game turn for an eight-second strafe. Keep one small
// timeline so seeking backward and playing at 0.25x show identical steps.
const tracking = []
function trackPlayer(f, time) {
  const n = Math.round(time * 120)
  for (let i = tracking.length; i <= n; i++) {
    const u = i / 120
    const a = 1.07 * smooth(0.35, 1.22, u) - 2.36 * smooth(1.55, 3.18, u)
      + 2.04 * smooth(3.37, 4.52, u) - 1.8 * smooth(4.55, 5.35, u)
      + 1.05 * smooth(5.4, 6.25, u)
    const prev = tracking[i - 1]
    const facing = new Facing()
    if (prev) Object.assign(facing, prev.facing, { feet: prev.facing.feet.slice() })
    const yaw = facing.advance(prev?.yaw || 0, a, 1 / 120)
    tracking.push({ facing, yaw, x: 5 * Math.sin(a), z: 5 * Math.cos(a) })
  }
  Object.assign(f, tracking[n], { clock: time })
}

function stepFrame(dt) {
  if (!actor) return
  if (playing) {
    t += dt * speed
    clock += dt * speed
    if (t >= active.length) t %= active.length
  }
  const f = {
    clock,
    state: active.state || 'duel',
    intro: active.id === 'intro' ? t : 0,
    open: active.open ? t : 0,
    result: active.id === 'fallen' ? t : 0,
    x: 0,
    z: 6.2,
    ox: 0,
    oz: 0,
    yaw: 0,
    hitAt: active.id === 'fallen' ? clock - t : hitAt,
    cast: null,
    flightPlan: null,
    // This solo view has no player to cut out of the ice or the fog.
    cueing: true,
    curtainCall: false,
  }
  if (active.id === 'tracking') trackPlayer(f, t)
  if (active.castDef) {
    if (showVfx || active.id === 'palace') {
      // Seeking past the incremental step budget must still build all earlier
      // marks. Tornado uses the locked heading even with effects off.
      // Scrubbing to the final tick should still display the end pose.
      // The live court clears its cast on reaching that exact timestamp.
      const sampleTime = Math.min(t, active.length - 1e-6)
      if (!court || lastSimId !== active.id || sampleTime < lastSimT || sampleTime - lastSimT > 1) {
        court = buildCourtAt(active, sampleTime)
        lastSimId = active.id
        lastSimT = sampleTime
      } else if (sampleTime > lastSimT) {
        const fg = makeFakeGame(court)
        const stepDt = 1 / 60
        let rem = sampleTime - lastSimT
        let guard = 0
        while (rem > 1e-4 && guard++ < 60 && court.cast) {
          const d = Math.min(stepDt, rem)
          court.step(fg, d)
          rem -= d
        }
        if (court.cast) court.cast.t = sampleTime
        lastSimT = sampleTime
      }
      if (court?.cast) {
        f.cast = court.cast
        f.ox = court.ox
        f.oz = court.oz
        f.yaw = court.yaw
      }
    }
    if (!f.cast) {
      castObj.id = active.id
      castObj.t = t
      castObj.length = active.castDef.length
      castObj.beats = active.castDef.beats
      castObj.ultimate = !!active.castDef.ultimate
      castObj.hardOnly = !!active.castDef.hardOnly
      f.cast = castObj
    }
  }
  const a = f.cast
  const night =
    a?.ultimate || a?.hardOnly
      ? gate(t, 0.16, 1.89, a.length - 1.12, a.length - 0.08)
      : a?.id === 'calve'
        ? 0.84 * gate(t, 0.0, 0.81, 2.94, 3.47)
        : a?.id === 'maw' || a?.id === 'bloom'
          ? 0.74 * gate(t, 0, 0.63, a.length - 0.92, a.length)
          : 0
  let flash = 0
  if (a?.forces) {
    for (let j = 0; j < a.beats.length; j++) {
      const d = t - a.beats[j]
      if (d >= 0) flash = Math.max(flash, a.forces[j] * Math.exp(-d * 6.4))
    }
  }
  actor.pose(f, { reverseAngle: false }, Math.max(dt, 1 / 120), showVfx ? flash : (active.castDef?.ultimate ? 0.35 : 0), showVfx ? night : (active.castDef?.ultimate ? 0.45 : 0))
  if (stage) {
    stage.root.visible = showLake
    grid.visible = !showLake
    stage.update(f, camera, active.id === 'fallen' ? 0.86 * smooth(0, 0.59, t) : (showVfx ? night : 0), showVfx ? flash : 0, !showVfx)
    // The debris pools and their reflections live on the lake, outside fx.root.
    if (!showVfx) for (const item of stage.root.children) if (item.isInstancedMesh) item.visible = false
  }
  if (fx) {
    fx.root.visible = showVfx
    pipe.resetPulse()
    if (showVfx) fx.update(f, false, false)
  }
  // The game moves the lake relative to the boss. In the viewer the
  // grid is stationary, so restore that travel on the character instead.
  const move = hardIce[active.id]
  const pos = actor.root.position
  if (move) {
    pos.x += move.side(t)
    pos.z += move.front(t)
    actor.root.updateMatrixWorld(true)
  }
  // Keep a little horizontal travel in a wide shot and preserve user pan.
  const room = smooth(2.3, 4.5, controls.getDistance())
  const follow = active.id === 'solstice' ? 1 - .34 * room : 1 - .066 * room
  const fall = active.id === 'fallen' ? smooth(.35, 1.56, t) * room : 0
  const down = fall * smooth(2.32, 2.94, t)
  travel.set(pos.x * follow + fall*.68, pos.y - fall*.13 - down*.23, pos.z * follow + fall*.94 + down*.23).sub(focus)
  if (active.id === 'palace') {
    // Hold the chest in frame through the spin and landing on close shots.
    chest.getWorldPosition(torsoOffset).sub(pos)
    torsoOffset.y -= 1.70 // rest height of Spine2 in the viewer
    travel.addScaledVector(torsoOffset, 1 - .16 * room)
    // Far enough out to see the whole column, keep the lake in frame.
    const wide = smooth(8, 15, controls.getDistance())
    travel.y -= wide * (travel.y + focus.y)
  }
  camera.position.add(travel)
  controls.target.add(travel)
  focus.add(travel)
  const hitting = active.beats.some((bt) => Math.abs(t - bt) < 0.09)
  hitPill.textContent = hitting ? 'BEAT / HIT' : active.beats.length ? `${active.beats.length} hits` : 'POSE / LOOP'
  hitPill.classList.toggle('on', hitting)
  scrub.value = String(t)
  timeRead.textContent = `${t.toFixed(2)} / ${active.length.toFixed(2)}s`
}

document.querySelectorAll('#top button[data-cam]').forEach((b) => (b.onclick = () => setCam(b.dataset.cam)))
document.getElementById('bones').onclick = (e) => {
  showBones = !showBones
  e.target.classList.toggle('active', showBones)
  if (skeletonHelper) skeletonHelper.visible = showBones
}
document.getElementById('vfx').onclick = (e) => {
  showVfx = !showVfx
  e.target.classList.toggle('active', showVfx)
  if (fx) fx.root.visible = showVfx
  court = null
  lastSimT = -1
}
document.getElementById('lake').onclick = (e) => {
  showLake = !showLake
  e.target.classList.toggle('active', showLake)
  if (stage) stage.root.visible = showLake
  grid.visible = !showLake
}
document.querySelectorAll('#bar button[data-speed]').forEach((b) => {
  b.onclick = () => {
    speed = Number(b.dataset.speed)
    document.querySelectorAll('#bar button[data-speed]').forEach((x) => x.classList.toggle('active', x === b))
  }
})
playBtn.onclick = () => {
  playing = !playing
  playBtn.textContent = playing ? '⏸ Pause' : '▶ Play'
}
document.getElementById('prev').onclick = () => {
  const i = FLAT.indexOf(active)
  selectMove(FLAT[(i - 1 + FLAT.length) % FLAT.length])
}
document.getElementById('next').onclick = () => {
  const i = FLAT.indexOf(active)
  selectMove(FLAT[(i + 1) % FLAT.length])
}
scrub.oninput = () => {
  playing = false
  playBtn.textContent = '▶ Play'
  t = Number(scrub.value)
  clock = t
  stepFrame(0.016)
}
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); playBtn.click() }
  if (e.code === 'ArrowRight') { playing = false; playBtn.textContent = '▶ Play'; t = Math.min(active.length, t + 1 / 30); clock = t; stepFrame(1 / 30) }
  if (e.code === 'ArrowLeft') { playing = false; playBtn.textContent = '▶ Play'; t = Math.max(0, t - 1 / 30); clock = t; stepFrame(1 / 30) }
})
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  pipe.resize?.()
})

function startViewer(gltf, polarAnims) {
    actor = queen(scene, gltf, false, polarAnims, false)
    stage = lake(scene, false, actor)
    fx = spectacle(stage, effects, pipe, actor)
    grid.visible = !showLake
    chest = actor.root.getObjectByName('mixamorigSpine2')
    document.getElementById('joint-count').textContent = actor.root.getObjectByName('Body').skeleton.bones.length
    skeletonHelper = new T.SkeletonHelper(actor.root)
    skeletonHelper.visible = showBones
    scene.add(skeletonHelper)
    const tornado = location.hash === '#tornado'
    selectMove(tornado ? FLAT.find(m => m.id === 'palace') : FLAT[0])
    if (tornado) setCam('wide')
    stepFrame(0.016)
    window.__viewer = {
      select: (id) => { const m = FLAT.find((x) => x.id === id); if (m) selectMove(m) },
      seek: (s) => { playing = false; t = s; clock = s; stepFrame(0.016) },
      setCam,
      setVfx: (on) => { showVfx = !!on; document.getElementById('vfx').classList.toggle('active', showVfx); court = null; lastSimT = -1 },
      setLake: (on) => { showLake = !!on; document.getElementById('lake').classList.toggle('active', showLake); if (stage) stage.root.visible = showLake; grid.visible = !showLake },
      moves: FLAT.map((m) => m.id),
      bones: () => { let c = 0; actor.root.traverse((o) => { if (o.isBone) c++ }); return c },
      ready: true,
    }
    let prev = performance.now()
    function loop(now) {
      requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      stepFrame(dt)
      controls.update()
      if (showVfx) {
        const fg = makeFakeGame(court || { state: active.state || 'duel', cast: null, ox: 0, oz: 0, x: 0, z: 5.4, ice: true })
        pipe.draw(dt, fg)
      } else {
        renderer.setRenderTarget(null)
        renderer.clear()
        renderer.render(scene, camera)
      }
    }
    requestAnimationFrame(loop)
}

loader.parse(
  b64ToBuf(window.__IQ_B64__),
  '',
  (gltf) => {
    if (window.__POLAR_B64__) {
      loader.parse(
        b64ToBuf(window.__POLAR_B64__),
        '',
        (polarGltf) => startViewer(gltf, polarGltf.animations || []),
        (err) => { console.error(err); startViewer(gltf, []) },
      )
    } else {
      startViewer(gltf, [])
    }
  },
  (err) => {
    titleEl.textContent = 'Load error'
    metaEl.textContent = String(err)
    console.error(err)
  },
)
