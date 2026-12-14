import { resource } from './files'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { makeWorld } from './world'
import { makeHero } from './actor'
import { fit, paint, V } from './mesh'
import { pipeline } from './renderer'
import { Combat, kits } from './combat'
import { runSpeed } from './gait.js'
import { director } from './camera'
import { makeFX } from './effects'
import { Sound } from './sound'
import { makeHUD } from './hud'
import { bindInput } from './input'
import { icon } from './icons'
const load = document.querySelector('#load')
load.innerHTML = '<div>' + icon('place') + 'Cloudspire Terrace</div>'
const canvas = document.querySelector('#game')
const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene(),
  effects = new T.Scene(),
  camera = new T.PerspectiveCamera(43, innerWidth / innerHeight, 0.06, 180)
const pipe = pipeline(renderer, scene, effects, camera),
  cam = director(camera)
const loader = new GLTFLoader(),
  texture = new T.TextureLoader(),
  sfx = new Sound()
const glbs = ['rig', 'dummy', 'island', 'gate', 'nightbloom', 'tideglass', 'vesper', 'viridia']
const assets = {}
await Promise.all(
  [...glbs, 'sky', 'stone'].map(async (name) => {
    const model = glbs.includes(name)
    assets[name] = await (model ? loader : texture).loadAsync(
      resource('./assets/' + name + (model ? '.glb' : '.jpg')),
    )
  }),
)
const world = makeWorld(scene, assets)
const hero = makeHero(
  assets.rig,
  scene,
  assets.nightbloom,
  assets.tideglass,
  assets.vesper,
  assets.viridia,
)
const dummy = new T.Group(),
  doll = fit(assets.dummy.scene, 2.12),
  dye = paint(doll, 1.14)
dummy.add(doll)
scene.add(dummy)
const fx = makeFX(effects, scene, hero, pipe)
const hud = makeHUD()
let kick = 0,
  angle = 0,
  elapsed = 0,
  hitAt = 0
function dispatch(event, data) {
  if (
    (event === 'start' || event === 'end') &&
    (data.sword || data.tide || data.vesper || data.viridia) &&
    data.id === 'r'
  )
    sfx.focus(event === 'start')
  if (event === 'swap')
    sfx.play(
      data === 'viridia'
        ? 'sigil'
        : data === 'vesper'
          ? 'lyre'
          : data === 'tideglass'
            ? 'pearl'
            : data === 'nightbloom'
              ? 'draw'
              : 'chime',
      0.47,
      data === 'nightbloom' ? 1.17 : 1.61,
    )
  if (event === 'miss') hud.miss(g)
  if (event === 'cue') sfx.play(...data)
  if (event === 'step') {
    const left = data === 'left'
    const level = 0.09 + Math.min(1, g.gait.speed / runSpeed) * 0.11
    sfx.play(left ? 'step' : 'stepR', level, 1 + 0.036 * Math.sin(elapsed * 7), left ? -0.095 : 0.095)
  }
  if (event === 'poison') {
    hud.poison(data, g)
    sfx.venomPulse(data.enhanced, g.venom.stacks)
  }
  if (event === 'hit') {
    fx.hit(data)
    hud.hit(data, g)
    const { a, big, rapid } = data
    kick = big ? 1.23 : rapid ? 0.26 : a.id === 'a' || a.id === 'b' ? 0.36 : 0.65
    angle = a.dir
    hitAt = g.time
    dye.flash.value = 1
    cam.impact(kick)
    pipe.impact(kick)
    if (!rapid) sfx.thud(big ? 0.85 : 0.52)
    if (a.viridia) return sfx.viridiaHit(data)
    if (a.vesper) return sfx.vesperHit(data)
    if (a.tide) return sfx.tideHit(data)
    if (a.sword) return sfx.swordHit(data, g.hits)
    sfx.play(
      'strike',
      rapid ? 0.42 : 0.87,
      big ? 0.55 : rapid ? 1.15 : 0.92 + 0.13 * Math.cos(g.hits * 2),
      0.12,
    )
  }
}
const style = new URLSearchParams(location.search).get('style')
let g = new Combat(dispatch, kits.includes(style) ? style : 'viridia')
const state = {
  paused: false,
  lock: false,
  get g() {
    return g
  },
  reset() {
    g = new Combat(dispatch, g.kit)
    fx.reset()
    cam.reset()
    hud.reset()
    sfx.reset()
    kick = 0
    dye.flash.value = 0
    pipe.impact(0)
    cam.impact(0)
    state.lock = false
  },
}
const input = bindInput(canvas, state, cam, sfx, pipe, hud)
const frame = (dt, draw = true) => {
  if (state.paused) return
  elapsed += dt
  const sim = g.tick(dt, ...input.read())
  // An impact can hold the same pose over multiple display frames. Keep
  // camera recoil and exposure running, reuse the skinned pose, FX buffers
  // and shadow map until the simulation actually advances.
  const held = dt > 0 && sim === 0
  if (!held) hero.update(g, sim)
  kick *= Math.exp(-sim * 6.5)
  dye.flash.value *= Math.exp(-dt * 23)
  const recoil = kick * Math.cos((g.time - hitAt) * 21.5)
  dummy.rotation.set(
    Math.cos(angle) * recoil * 0.238,
    Math.atan2(g.x, g.z),
    -Math.sin(angle) * recoil * 0.23,
    'XZY',
  )
  dummy.scale.y = g.restore ? 0.83 : 1 - 0.068 * kick
  scene.userData.contact.value.set(g.x, Math.max(0, hero.nodes.Hips.matrixWorld.elements[13] - 1.08), g.z)
  if (!held) world(g.time)
  cam.update(g, dt, input.lock)
  dummy.visible = !cam.reverseAngle
  if (!held) fx.update(g, sim)
  pipe.advance(dt)
  if (draw) {
    renderer.shadowMap.autoUpdate = !held
    pipe.draw(dt, g)
    hud.update(g, camera, state.lock)
  }
}
let last = performance.now()
let manual = false
function loop(now) {
  let dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
  last = now
  if (!manual) frame(dt)
  requestAnimationFrame(loop)
}
window.onresize = () => {
  camera.aspect = innerWidth / innerHeight
  pipe.resize()
}
if (import.meta.env.DEV)
  window.qa = {
    frame,
    get g() {
      return g
    },
    cam,
    hero,
    pipe,
    scene,
    camera,
    sfx,
    sample(id, t) {
      manual = true
      state.reset()
      frame(0.016, false)
      if (id) g.press(id)
      for (let i = 0; i < 360 && g.time < t; i++) frame(1 / 60, false)
      frame(0, true)
      return [g.action?.t, pipe.stats]
    },
    play() {
      manual = false
    },
  }
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  input.pause(true)
})
canvas.addEventListener('webglcontextrestored', () => {
  pipe.resize()
  state.reset()
  input.pause(false)
})
await Promise.all([sfx.ready, fx.warmup(camera, renderer), renderer.compileAsync(scene, camera)])
frame(0)
load.style.opacity = '0'
load.style.pointerEvents = 'none'
load.addEventListener('transitionend', () => load.remove())
last = performance.now()
requestAnimationFrame(loop)
