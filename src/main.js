import { contacts as glassContacts } from './zephyr/moves.js'
import { IceQueen } from './ice/duel'
import { iceLake } from './ice/stage'
import { Athanasia } from './athy/duel'
import { winterCourt } from './athy/stage'
import { Kurome } from './kurome/duel'
import { lastFerry } from './kurome/stage'
import { Veil } from './veil/duel'
import { mirrorCourt } from './veil/stage'
import { Folio } from './folio/duel'
import { makeLibrary } from './folio/stage'
import { Eaves } from './sayo/duel'
import { silentRoof } from './sayo/stage'
import { Clockrose } from './clockrose/garden'
import { makeGarden } from './clockrose/stage'
import { BossRift } from './rift/duel'
import { makeTheatre } from './rift/stage'
import { riftUI, riftEntry } from './rift/ui'
import { resource } from './files'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { makeWorld } from './world'
import { trainingSightline } from './skymeasure/camera.js'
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
import { Expedition, species } from './expedition/field'
import { makeLandscape } from './expedition/landscape'
import { expeditionHUD } from './expedition/map'
import { altar, regions, waterAt } from './expedition/atlas'
import { icon } from './icons'
import { vesperport } from './vesperport/game.js'
const params = new URLSearchParams(location.search)
if (window.VESPERPORT_ONLY || ['sandbox', 'vesperport'].includes(params.get('mode'))) {
  await vesperport(params)
} else {
  await aerfall()
}
async function aerfall() {
const expedition = params.get('mode') === 'expeditions' || (!params.has('mode') && !params.has('style'))
const garden = params.get('mode') === 'clockrose'
const rooftop = params.get('mode') === 'sayo'
const folio = params.get('mode') === 'nemi'
const veil = params.get('mode') === 'veyra'
const ferry = params.get('mode') === 'kurome'
const ice = params.get('mode') === 'icequeen'
const athy = params.get('mode') === 'athanasia'
const rift =
  ice || athy || ferry || veil || folio || rooftop || garden || ['rift', 'boss-rift'].includes(params.get('mode'))
const modeTitle = rift ? 'Boss Rift' : expedition ? 'Expeditions' : 'Cloudspire Terrace'
document.title = 'Aerfall • ' + modeTitle
const load = document.querySelector('#load')
load.innerHTML = '<div>' + icon('place') + modeTitle + '</div>'
const canvas = document.querySelector('#game')
const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene(),
  effects = new T.Scene(),
  camera = new T.PerspectiveCamera(43, innerWidth / innerHeight, 0.06, 180)
const pipe = pipeline(renderer, scene, effects, camera, ice ? 4 : veil || ['zephyr','undertow','skyweaver'].includes(params.get('style')) ? 2 : 0),
  cam = director(camera)
const loader = new GLTFLoader(),
  texture = new T.TextureLoader(),
  sfx = new Sound(expedition, rift, garden, rooftop, folio, veil, ferry, athy, ice)
const glbs = ['rig', 'zephyr', 'zephyr.wake', 'undertow', 'skymeasure', 'fulmen', 'vela', 'vela-cetus', 'kasane', 'nightbloom', 'tideglass', 'vesper', 'viridia', 'cindermaw']
if (kits.includes('yozora')) glbs.push('yozora')
if (rift)
  glbs.push(
    ice ? 'icequeen' : athy ? 'athanasia' : ferry ? 'kurome' : veil ? 'veyra' : folio ? 'nemi' : rooftop ? 'sayo' : garden ? 'mirelle' : 'ilyra',
  )
else glbs.push('island', 'gate')
if (ice) glbs.push('ice-polar')
if (ferry) glbs.push('akame-ritual')
if (expedition) glbs.push(...Object.keys(species), 'windmill', 'spire', 'arcade')
else if (!rift) glbs.push('dummy')
const assets = {}
await Promise.all(
  [
    ...glbs,
    'skymeasure.bin',
    'undertow.bin',
    'zephyr.bin',
    ...(ice || athy || ferry || veil
      ? []
      : [folio ? 'folio' : rooftop ? 'eaves' : garden ? 'clockrose' : rift ? 'nocturne' : 'sky']),
    'kasane-dawn',
    'vela-sea',
    'fulmen-sky',
    'undertow.sea',
    'undertow.ink',
    'stone',
  ].map(async (name) => {
    if (name.endsWith('.bin')) {
      const response = await fetch(resource('./assets/' + name))
      assets[name === 'skymeasure.bin' ? 'spearClips' : name === 'zephyr.bin' ? 'glassClips' : 'tideClips'] = await response.arrayBuffer()
      return
    }
    const model = glbs.includes(name)
    const filename = ['nemi', 'veyra'].includes(name) ? name + '-4k' : name
    assets[name] = await (model ? loader : texture).loadAsync(
      resource('./assets/' + filename + (model ? '.glb' : '.jpg')),
    )
  }),
)
// Mode switches reload the page. Release only the unrequested mode's embedded source bytes.
if (window.AERFALL_ASSETS) {
  // Sound requests synchronously take their embedded bytes before fetch.
  // At this point every asset for this mode has its own blob URL.
  for (const path of Object.keys(window.AERFALL_ASSETS)) delete window.AERFALL_ASSETS[path]
}
if (athy) {
  const model = assets.athanasia
  const { farIndex } = model.parser.json.meshes[0].extras
  model.farIndex = await model.parser.getDependency('accessor', farIndex)
}
const world = ice ? iceLake(scene, assets, effects, pipe) : athy ? winterCourt(scene, assets, effects, pipe) : ferry
  ? lastFerry(scene, assets, effects, pipe)
  : veil
    ? mirrorCourt(scene, assets, effects, pipe)
    : folio
      ? makeLibrary(scene, assets, effects, pipe)
      : rooftop
        ? silentRoof(scene, assets, effects, pipe)
        : garden
          ? makeGarden(scene, assets, effects, pipe)
          : rift
            ? makeTheatre(scene, assets, effects, pipe)
            : expedition
              ? makeLandscape(scene, assets, effects, pipe)
              : makeWorld(scene, assets)
const castLayer = ice || athy || world.oneLastBow || rooftop || veil ? new T.Group() : scene
if (castLayer !== scene) scene.add(castLayer)
const hero = makeHero(
  assets.rig,
  castLayer,
  assets.nightbloom,
  assets.tideglass,
  assets.vesper,
  assets.viridia,
  assets.cindermaw,
  assets.yozora,
  assets.kasane,
  assets.vela,
  assets['vela-cetus'],
  assets.fulmen,
  assets.skymeasure,
  assets.spearClips,
  assets.undertow,
  assets.tideClips,
  assets.zephyr,
  assets.glassClips,
)
hero.glass.library = assets['zephyr.wake'].scene
cam.glass = pipe.glass = hero.glass
// Isolate the hero in the rising sea without losing depth on her clothing.
hero.obj.traverse(o => o.layers.enable(3))
scene.traverse(o => { if (o.isLight || o.name.startsWith('ScarfTail')) o.layers.enable(3) })
pipe.utBrush.value = assets['undertow.ink']
pipe.utBrush.value.anisotropy = 4
pipe.utSea.value = assets['undertow.sea']
pipe.utSea.value.colorSpace = T.SRGBColorSpace
pipe.fuSky.value = assets['fulmen-sky']
pipe.fuSky.value.colorSpace = T.SRGBColorSpace
pipe.vlSky.value = assets['vela-sea']
pipe.vlSky.value.colorSpace = T.SRGBColorSpace
hero.twin.dawn = assets['kasane-dawn']
hero.twin.dawn.colorSpace = T.SRGBColorSpace
const dummy = new T.Group()
if (!expedition && !rift) {
  dummy.add(fit(assets.dummy.scene, 2.12))
  scene.add(dummy)
}
const dye = paint(dummy, 1.14)
const sightline = trainingSightline(dummy)
const playerEffects = ice || athy || world.oneLastBow || rooftop || veil ? new T.Group() : effects
if (playerEffects !== effects) effects.add(playerEffects)
const fx = makeFX(playerEffects, scene, hero, pipe, rift && matchMedia('(pointer: coarse)').matches)
const hud = makeHUD()
let launchedAt = -1,
  kick = 0,
  angle = 0,
  elapsed = 0,
  hitAt = 0
let explorer, lunarWind
const swapCue = {
  undertow: 'ut_lock',
  zephyr: 'zk_mirror',
  skymeasure: 'tx_clash',
  fulmen: 'fu_bell',
  vela: 'vl_taut',
  lunarch: 'ln_latch',
  kasane: 'ks_pluck',
  aporia: 'ap_key',
  yozora: 'y_suzu',
  cindermaw: 'c_clasp',
  viridia: 'sigil',
  vesper: 'lyre',
  tideglass: 'pearl',
  nightbloom: 'draw',
  skyweaver: 'chime',
}
function dispatch(event, data) {
  if (rift) {
    if (event === 'hush') sfx.focus(data)
    if (event === 'begin') {
      input.release()
      cam.reset()
    }
    if (event === 'finish') {
      input.release()
      fx.reset()
      sfx.focus(false)
    }
    if ((ice || athy) && event === 'wound') {
      sfx.thud(0.57)
      return
    }
    if (event === 'wound' && g.field.cast?.id !== 'heir' && !g.field.cast?.funeral && !g.field.cast?.moth) {
      if (g.field.cast?.id === 'lastBow' || g.field.cast?.id === 'alibi') return // the stroke supplies its own transients
      cam.impact(0.73)
      const spell = (folio || garden) && g.field.cast?.id
      pipe.impact(
        0.57,
        true,
        !ferry &&
          !veil &&
          spell !== 'keep' &&
          spell !== 'quill' &&
          spell !== 'pendulum' &&
          spell !== 'final',
      )
      if (veil && ['trace', 'vesperal'].includes(g.field.cast?.id)) return
      sfx.thud(0.69)
      sfx.play(
        ferry
          ? 'kn_glass'
          : veil
            ? 'v_bite'
            : folio
              ? 'n_stamp'
              : rooftop
                ? 's_cut'
                : garden
                  ? 'm_pin'
                  : 'battuta',
        0.47,
        0.74,
      )
    }
    if (event === 'broken') {
      cam.impact(0.61)
      pipe.impact(0.47)
    }
    if (event === 'accent' || event === 'clash') {
      if ((data.a.id === 'heir' || data.a.funeral || data.a.moth) && !data.a.marks[data.i].landed) return
      const force = data.a.forces?.[data.i] ?? (data.a.ultimate ? 1.02 : 0.32)
      cam.impact(force)
      if (ice || athy) {
        pipe.impact(force, false, false)
        return
      }
      if (data.a.id === 'lastBow' || data.a.id === 'alibi') return // these attacks supply their own transients
      pipe.impact(force, false, !ferry && !veil && data.a.id !== 'final')
      if (!data.a.moth && data.a.id !== 'orrery' && !(veil && ['trace', 'vesperal'].includes(data.a.id))) sfx.thud(force * 0.65)
    }
  }
  if (expedition) {
    if (event === 'wind') {
      cam.fly(data)
      sfx.play('plume', 0.76)
      sfx.play('gale', 0.75, 0.72)
    }
    if (event === 'wound') {
      cam.impact(0.72)
      pipe.impact(0.56, true)
      sfx.play('bruise', 0.86)
      sfx.thud(0.55)
    }
    if (event === 'travel') {
      cam.reset()
      fx.reset()
      sfx.play('rift', 0.48)
    }
    if (event === 'step' && waterAt(g.field.x, g.field.z)) return sfx.play('rill', 0.18, 1.58)
    explorer?.event(event, data)
  }
  if (
    (event === 'start' || event === 'end') &&
    (data.glass || data.corsair || data.spear || data.hammer || data.bow || data.twin || data.staff || data.sword || data.tide || data.vesper || data.viridia || data.cinder || data.yozora) &&
    data.id === 'r'
  )
    sfx.focus(event === 'start')
  if (event === 'rupture') {
    cam.impact(1.04)
    pipe.impact(.87,false,false)
  }
  if (event === 'swap') {
    // Clear queued casts and trails when the swap actually takes effect.
    fx.reset()
    sfx.fadeThunder()
    sfx.play(swapCue[data], 0.47, data === 'nightbloom' ? 1.17 : 1.61)
  }
  if (event === 'end' && data.id === 'g' && data.t < g.moves.g.hit[0]) sfx.fadeThunder()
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
    fx.hit(data,g)
    hud.hit(data, g)
    const { a, big, rapid } = data
    kick = big ? 1.23 : rapid ? 0.26 : a.id === 'a' || a.id === 'b' ? 0.36 : 0.65
    if (a.yozora && a.id === 'r' && rapid && data.power > 0) kick = [0.52, 0.66, 0.88][data.i]
    if (a.yozora && a.id === 'e' && data.i === 1 && data.power > 0) kick = 0.92
    angle = a.dir
    hitAt = g.time
    dye.flash.value = a.hammer ? (big ? 0.67 : 0.32) : a.twin ? (big ? 0.62 : 0.32) : 1
    if (a.id === 'g') {
      const final = data.i === 3
      kick = final ? 0.82 : 0.41
      dye.flash.value = g.bare ? 0 : final ? 0.54 : 0.29
      if (data.power > 0 && !g.bare) {
        cam.impact(final ? 0.31 : 0.09)
        if (final) pipe.impact(0.37, false, false)
      }
      return
    }
    if (a.glass) {
      const heavy = big || (a.id === 'r' && data.i === 1) || (!rapid && (a.id === 'e' || a.id === 'f'))
      dye.flash.value = g.bare ? 0 : heavy ? .6 : .31
      if (!g.bare && data.power > 0) {
        if (!g.field && !cam.reduced && (a.id === 'f' || a.id === 'e') && !rapid) launchedAt = g.time
        cam.impact(heavy ? .61 : rapid ? .1 : .24, a, data.i)
        pipe.impact(heavy ? .87 : rapid ? .15 : .37, false, false)
      }
      if (data.power > 0) sfx.play(...glassContacts[a.id][data.i])
      return
    }
    if (a.corsair) {
      const kind = a.move.kinds[data.i]
      const slam = big || kind === 'anchor' || kind === 'plunge' || kind === 'cross'
      dye.flash.value = g.bare ? 0 : slam ? .48 : .28
      if (!g.bare) {
        cam.impact(slam ? .5 : rapid ? .085 : .23)
        pipe.impact(slam ? .81 : rapid ? .11 : .32, false, false)
      }
      if (data.power > 0) {
        sfx.play('ut_hit', slam ? .49 : kind === 'shot' ? .24 : .46, slam ? .73 : 1.01 + .073 * ((data.i+g.chain)%4))
        if (kind === 'cut' || kind === 'hook') sfx.play('ut_iron', kind === 'hook' ? .51 : .34, 1.23 + .12 * (data.i%3))
      }
      return
    }
    if (a.spear) {
      dye.flash.value = g.bare ? 0 : big ? .47 : .32
      if (!g.bare) {
        cam.impact(big ? .42 : rapid ? .10 : .26)
        pipe.impact(big ? .83 : rapid ? .15 : .34, false, false)
      }
      if (data.power > 0) {
        sfx.play('tx_strike', big ? .84 : rapid ? .53 : .69, big ? .74 : rapid ? 1.18 : .98)
        if (!rapid) sfx.play('tx_clash', big ? .37 : .27, a.id === 'f' ? .76 : 1.14)
      }
      return
    }
    if (a.lunar) {
      if (a.id === 'e') dye.flash.value = rapid ? 0.26 : 0.54
      if (!big) {
        cam.impact(rapid ? .085 : .22)
        pipe.impact(rapid ? .064 : .21, false, false)
        sfx.play('ln_carve', rapid ? .36 : .61, .86 + .11 * ((a.serial+data.i)%5), Math.sin(a.dir)*.37)
      }
      return
    }
    if (a.hammer) {
      const force = big ? 0.91 : rapid ? 0.16 : a.id === 'c' || a.id === 'e' ? 0.55 : 0.29
      if (a.id !== 'q' && !a.remote) {
        cam.impact(a.id === 'r' && big ? 0.32 : force)
        pipe.impact(force, false, false)
      }
      if (data.power > 0) {
        sfx.play(
          'fu_iron',
          big ? 0.78 : rapid ? 0.43 : 0.72,
          big ? 0.59 : 1.13 - 0.086 * data.i - 0.057 * g.chain,
          Math.sin(a.dir) * 0.25,
        )
        if (!rapid) sfx.thud(force * 0.84)
      }
      return
    }
    if (a.bow) {
      const force = big ? 0.76 : a.id === 'f' ? 0.43 : rapid ? 0.09 : a.id === 'q' ? 0.23 : 0.115
      cam.impact(force)
      pipe.impact(force, false, false)
      if (data.power > 0) {
        if (!big) sfx.play('vl_barb', rapid ? 0.46 : 0.7, a.id === 'f' ? 0.72 : 1.02)
        if (big || a.id === 'f') sfx.thud(force)
      }
      return
    }
    if (a.twin) {
      const close = a.closed === data.i
      cam.impact(big ? 0.34 : close ? 0.17 : rapid ? 0.024 : 0.073)
      pipe.impact(big ? 0.58 : close ? 0.27 : rapid ? 0.04 : 0.11, false, false)
      if (data.power > 0) {
        const hand = g.moves[a.id].hands[data.i]
        const volume = big ? 0.88 : a.id === 'e' ? 0.26 : rapid ? 0.39 : 0.58
        sfx.play('ks_bite', volume, big ? 0.62 : close ? 0.76 : 1 + hand * 0.127, hand * 0.16)
      }
      return
    }
    cam.impact(kick)
    pipe.impact(kick, false, !a.yozora)
    if (!rapid) sfx.thud(big ? 0.85 : 0.52)
    if (a.staff) return sfx.staffHit(data)
    if (a.yozora) return sfx.yozoraHit(data)
    if (a.cinder) return sfx.cinderHit(data)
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
function start(kit) {
  const game = ice ? new IceQueen(dispatch, kit) : athy ? new Athanasia(dispatch, kit) : ferry
    ? new Kurome(dispatch, kit)
    : veil
      ? new Veil(dispatch, kit)
      : folio
        ? new Folio(dispatch, kit)
        : rooftop
          ? new Eaves(dispatch, kit)
          : garden
            ? new Clockrose(dispatch, kit)
            : rift
              ? new BossRift(dispatch, kit)
              : expedition
                ? new Expedition(dispatch, kit)
                : Object.assign(new Combat(dispatch, kit), { immortal: true })
  if (ice && params.get('opening') === 'solstice') game.field.startWithSolstice = true
  if (veil && params.get('opening') === 'tempest') game.field.startWithTempest = true
  if (veil && params.get('opening') === 'witchfire') game.field.startWithVolley = true
  if (veil && params.get('opening') === 'orrery') game.field.startWithOrrery = true
  if (veil && params.get('opening') === 'dark-flame') game.field.startWithFlame = true
  if (athy && params.get('opening') === 'swan') game.field.startWithSwan = true
  if (world.oneLastBow && params.get('opening') === 'one-last-bow') game.field.startWithBow = true
  if (rooftop && params.get('opening') === 'ink') game.field.startWithAlibi = true
  if (ferry) {
    const opening = params.get('opening')
    if (opening === 'ivory-centipede' || opening === 'stay-with-me') game.field.opener = 'tailor'
    if (opening === 'deaths-head-silk') game.field.opener = 'moth'
    if (opening === 'room-for-one') game.field.opener = 'trace'
  }
  if (rift) {
    game.lockWeapon = true
    game.setHard(new URLSearchParams(location.search).get('difficulty') === 'hard')
  }
  game.bare = params.has('noFX')
  if (game.field) game.field.rebase = cam.rebase
  return game
}
let g = start(kits.includes(style) ? style : 'viridia')
const state = {
  paused: false,
  lock: false,
  get g() {
    return g
  },
  reset() {
    g = start(g.kit)
    fx.reset()
    cam.reset()
    hud.reset()
    sfx.reset()
    launchedAt = -1
    kick = 0
    dye.flash.value = 0
    pipe.impact(0)
    cam.impact(0)
    state.lock = false
  },
}
const input = bindInput(canvas, state, cam, sfx, pipe, hud)
explorer = rift ? riftUI(state, input, cam) : expeditionHUD(state, cam, camera, input, expedition)
if (!rift) riftEntry(state)
const frame = (dt, draw = true) => {
  if (state.paused) return
  elapsed += dt
  if (g.field) g.field.view = cam.yaw
  const sim = g.tick(dt, ...input.read())
  if (rift && (sfx.story || athy || g.field.cast?.moth || sfx.quiet)) sfx.syncStory(g.field.cast)
  if (g.lunar && g.moon.flight && !state.paused) {
    if (!lunarWind) lunarWind = sfx.play('ln_gust',.08,1,0,true)
    if (lunarWind) {
      lunarWind.level.setTargetAtTime(.104+.29*g.moon.thrust, sfx.ctx.currentTime, .09)
      lunarWind.playbackRate.setTargetAtTime(.91+.36*g.moon.thrust, sfx.ctx.currentTime, .089)
    }
  } else if (lunarWind) {
    lunarWind.level.setTargetAtTime(0,sfx.ctx.currentTime,.05)
    lunarWind.stop(sfx.ctx.currentTime+.24)
    lunarWind=null
  }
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
  // The training stand can recoil without changing an enemy's collision
  // or navigation state. Finish the fall even on a buffered follow-up.
  if (launchedAt >= 0) {
    const u = Math.max(0, (g.time - launchedAt) * 60 / 23)
    const lift = Math.max(0, 4 * u * (1 - u))
    dummy.position.y = 1.13 * lift
    dummy.rotation.z += lift * .32
    dummy.rotation.y += lift * (.43 - 1.26 * u)
    if (u >= 1) launchedAt = -1
  } else dummy.position.y = 0
  if (!expedition && !rift)
    scene.userData.contact.value.set(
      g.x,
      Math.max(0, hero.nodes.Hips.matrixWorld.elements[13] - 1.08),
      g.z,
    )
  if (!held && !expedition && !rift) {
    const t = g.bow && g.action?.id === 'r' ? g.action.t : 0
    const toll =
      g.hammer && g.action?.id === 'r' &&
      g.action.t >= (cam.reduced ? 0.26 : 0.58) && g.action.t < (cam.reduced ? 5.06 : 4.71)
    world(g.time, (g.corsair && !g.bare && g.action?.id === 'r' && g.action.t >= .16 && g.action.t < 2.39) || (g.spear && g.action?.id === 'r' && g.action.t > .31 && g.action.t < 4.91) || toll || (t >= (cam.reduced ? 0.64 : 1.19) && t < 4.625))
  }
  if (g.field) state.lock = !!g.field.locked
  cam.update(g, dt, input.lock, input.walking)
  if (!held && !g.field) pipe.resetPulse()
  if (rift) world(g, camera, cam, sim)
  if (expedition) {
    world(g, camera, cam.reverseAngle, dt)
    sfx.biome(regions[g.field.zone].sound)
  }
  if (castLayer !== scene) {
    const cutaway = g.field.cueing || (ice && g.field.curtainCall)
    const showPlayer = veil
      ? cam.reduced ||
        (g.field.cast?.id === 'orrery' || g.field.cast?.id === 'vesperal'
          ? !(cutaway || g.field.curtainCall)
          : g.field.cast?.id !== 'trace' || !cutaway)
      : ice || athy
        ? g.field.state === 'lost' || (g.field.state === 'duel' && (!cutaway || cam.reduced))
        : cam.reduced || !(g.field.cueing || g.field.curtainCall)
    castLayer.visible = playerEffects.visible = showPlayer
  }
  dummy.visible = !cam.reverseAngle
  if (!g.field) sightline(g.spear || g.corsair || g.glass, hero.nodes.Hips, camera)
  if (!held) fx.update(g, sim)
  else fx.hold(g)
  pipe.advance(dt)
  if (draw) {
    renderer.shadowMap.autoUpdate = !held
    pipe.draw(dt, g)
    hud.update(g, camera, state.lock)
    explorer?.update(g)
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
    effects,
    camera,
    sfx,
    state,
    input,
    freeze() {
      manual = true
    },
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
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  manual = true
  world.dispose?.()
  fx.dispose()
  hero.undertow.dispose()
  hero.glass.dispose()
  hero.spear.dispose()
  hero.hammer.dispose()
  pipe.utSea.value.dispose()
  pipe.utBrush.value.dispose()
  pipe.fuSky.value.dispose()
  hero.bow.dispose()
  pipe.vlSky.value.dispose()
  hero.moon.dispose()
  hero.twin.dispose()
  hero.twin.dawn.dispose()
  hero.staff.dispose()
  pipe.dispose()
  renderer.dispose()
})
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  input.pause(true)
})
canvas.addEventListener('webglcontextrestored', () => {
  pipe.resize()
  state.reset()
  input.pause(false)
})
// Warm first-use GL resources behind the loading screen. The staging field has a
// separate seed, clock and event sink and never advances the player's expedition.
async function prepareField() {
  for (const key of glbs)
    assets[key].scene.traverse((o) => {
      if (o.material?.map) renderer.initTexture(o.material.map)
    })
  const sample = new Expedition(() => {}, g.kit, 1)
  const f = sample.field
  f.travel(sample, { x: altar.x, z: altar.z + 12 })
  f.awaken()
  f.event('Sky breach', { x: altar.x + 5, z: altar.z + 2 })
  f.attack(f.boss)
  f.clock = 1.52
  const eye = new T.PerspectiveCamera(68, 1, 0.06, 180)
  eye.position.set(0, 4, 16)
  eye.lookAt(0, 2, 0)
  eye.updateMatrixWorld()
  world(sample, eye, false, 0)
  await renderer.compileAsync(scene, eye)
  // Resolve the combat shaders before the first encounter.
  const batches = []
  effects.traverse((o) => {
    if (o.name.startsWith('WildFX.') && o.isInstancedMesh) {
      batches.push([o, o.visible, o.count])
      o.visible = true
      o.count = 1
    }
  })
  try {
    pipe.primeEffects()
  } finally {
    for (const [o, visible, count] of batches) {
      o.visible = visible
      o.count = count
    }
  }
  const tiny = new T.WebGLRenderTarget(4, 4, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  })
  const previous = renderer.getRenderTarget()
  try {
    renderer.setRenderTarget(tiny)
    renderer.render(scene, eye)
  } finally {
    renderer.setRenderTarget(previous)
    tiny.dispose()
  }
}
if (ice || athy) pipe.primeEffects()
if (rift) {
  // Precompile the instanced materials behind the loading veil.
  effects.traverse((o) => {
    if (o.name.startsWith('RiftFX.')) {
      o.visible = true
      o.count = 1
    }
  })
}
await Promise.all([
  sfx.ready,
  fx.warmup(camera, renderer),
  expedition ? prepareField() : renderer.compileAsync(scene, camera),
])
frame(0)
load.style.opacity = '0'
load.style.pointerEvents = 'none'
load.addEventListener('transitionend', () => load.remove())
last = performance.now()
requestAnimationFrame(loop)
}
