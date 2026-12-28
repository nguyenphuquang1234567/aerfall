import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { sorceress } from '../../src/veil/actor.js'
import { spells, hardSpells } from '../../src/veil/duel.js'

function b64ToBuf(b64) {
  const bin = atob(b64)
  const buf = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
  return buf.buffer
}

const MOVES = [
  { group: 'Trạng thái / Idle', items: [
    { id: 'idle', label: 'Idle / Ready', meta: 'Mirror stance', length: 6, beats: [], state: 'ready' },
    { id: 'intro', label: 'Intro Pose', meta: 'Opening sequence', length: 7.4, beats: [], state: 'intro' },
    { id: 'broken', label: 'Guard Broken', meta: 'Stagger pose', length: 2.75, beats: [], state: 'duel', open: true },
    { id: 'defeat', label: 'Defeated / Fall', meta: 'Collapse pose', length: 2.8, beats: [], state: 'won' },
  ]},
  { group: '4 Chiêu thường (Normal)', items: Object.keys(spells).filter((id) => !spells[id].ultimate).map((id) => ({
    id,
    label: spells[id].name,
    meta: `${id} · ${spells[id].length.toFixed(2)}s · ${spells[id].beats.length} hits`,
    length: spells[id].length,
    beats: spells[id].beats,
    castDef: spells[id],
  }))},
  { group: '2 Ultimate (Normal)', items: Object.keys(spells).filter((id) => spells[id].ultimate).map((id) => ({
    id,
    label: spells[id].name,
    meta: `${id} · ${spells[id].length.toFixed(2)}s · ${spells[id].beats.length} hits`,
    length: spells[id].length,
    beats: spells[id].beats,
    castDef: spells[id],
  }))},
  { group: 'Chế độ Hard (+1 Skill, +2 Ult)', items: Object.keys(hardSpells).map((id) => ({
    id,
    label: hardSpells[id].name,
    meta: `${id}${hardSpells[id].ultimate ? ' (Ult)' : ''} · ${hardSpells[id].length.toFixed(2)}s · ${hardSpells[id].beats.length} hits`,
    length: hardSpells[id].length,
    beats: hardSpells[id].beats,
    castDef: hardSpells[id],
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
scene.background = new T.Color('#120c16')
scene.fog = new T.Fog('#120c16', 12, 32)

const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 80)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.target.set(0, 1.05, 0)

scene.add(new T.HemisphereLight('#f2dff8', '#221428', 1.35))
const key = new T.DirectionalLight('#fff2f6', 2.0)
key.position.set(3.2, 5.2, 3.8)
scene.add(key)
const rim = new T.DirectionalLight('#ff6a8f', 1.45)
rim.position.set(-3.5, 2.8, -3.2)
scene.add(rim)
const fill = new T.DirectionalLight('#c4b2ff', 0.65)
fill.position.set(0, 1.5, -2.5)
scene.add(fill)

const grid = new T.GridHelper(16, 32, '#4f2c48', '#251526')
scene.add(grid)

const loader = new GLTFLoader()
let actor = null
let active = FLAT[0]
let t = 0
let clock = 0
let playing = true
let speed = 1
let showBones = false
let skeletonHelper = null
const lastRoot = new T.Vector3()
const shift = new T.Vector3()
let preview = {}
const castObj = { id: '', t: 0, length: 1, beats: [], ultimate: false }

const CAM_PRESETS = {
  front: { pos: [0, 1.35, 4.9], tgt: [0, 1.0, 0] },
  back: { pos: [0, 1.35, -4.9], tgt: [0, 1.0, 0] },
  side: { pos: [4.9, 1.3, 0], tgt: [0, 1.0, 0] },
  '34': { pos: [3.2, 1.6, 3.8], tgt: [0, 1.0, 0] },
  top: { pos: [0, 5.4, 1.4], tgt: [0, 1.0, 0] },
  close: { pos: [0.55, 1.85, 1.7], tgt: [0, 1.65, 0] },
}
function setCam(preset) {
  const p = CAM_PRESETS[preset]
  if (!p) return
  if (actor) lastRoot.copy(actor.root.position)
  camera.position.fromArray(p.pos).add(lastRoot)
  controls.target.fromArray(p.tgt).add(lastRoot)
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
  active = m
  preview = {}
  t = 0
  clock = 0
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
  stepFrame(0.016)
}

function stepFrame(dt) {
  if (!actor) return
  if (playing) {
    t += dt * speed
    clock += dt * speed
    if (t >= active.length) {
      t %= active.length
      clock = t
    }
  }
  const f = Object.assign(preview, {
    clock,
    state: active.state || 'duel',
    intro: active.id === 'intro' ? t : 0,
    open: active.open ? Math.max(0.01, 2.75 - t) : 0,
    result: active.id === 'defeat' ? t : 0,
    yaw: 0,
    roll: 0,
    hitAt: -10,
    cast: null,
    flightPlan: null,
  })
  if (active.castDef) {
    castObj.id = active.id
    castObj.t = t
    castObj.length = active.castDef.length
    castObj.beats = active.castDef.beats
    castObj.ultimate = !!active.castDef.ultimate
    f.cast = castObj
  }
  actor.animate(f, false)
  shift.subVectors(actor.root.position, lastRoot)
  camera.position.add(shift)
  controls.target.add(shift)
  lastRoot.copy(actor.root.position)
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
  preview = {}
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
})

loader.parse(
  b64ToBuf(window.__VEYRA_B64__),
  '',
  (gltf) => {
    actor = sorceress(scene, gltf.scene)
    const boneCount = gltf.scene.getObjectByProperty('isSkinnedMesh', true).skeleton.bones.length
    document.getElementById('bone-count').textContent = boneCount + ' Bones'
    skeletonHelper = new T.SkeletonHelper(actor.root)
    skeletonHelper.visible = showBones
    scene.add(skeletonHelper)
    const start = new URLSearchParams(location.search).get('move')
    selectMove(FLAT.find(m => m.id === start) || FLAT[0])
    window.__viewer = {
      select: (id) => { const m = FLAT.find((x) => x.id === id); if (m) selectMove(m) },
      seek: (s) => { preview = {}; playing = false; t = s; clock = s; stepFrame(0.016) },
      setCam,
      moves: FLAT.map((m) => m.id),
      bones: () => boneCount,
      ready: true,
    }
    let prev = performance.now()
    function loop(now) {
      requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      stepFrame(dt)
      controls.update()
      renderer.render(scene, camera)
    }
    requestAnimationFrame(loop)
  },
  (err) => {
    titleEl.textContent = 'Load error'
    metaEl.textContent = String(err)
    console.error(err)
  },
)
