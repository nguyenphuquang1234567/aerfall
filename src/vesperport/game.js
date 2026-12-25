import { portMoon, portKeys } from '../lunarch/port.js'
import { flightHeight } from '../lunarch/state.js'
import { bloodEffects } from './blood.js'
import { nightWatch } from './hunt.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { resource } from '../files.js'
import { sorceress } from '../veil/actor.js'
import { City, tick, startPhysics } from './physics.js'
import { harbour } from './harbour.js'
import { avatarCrowd, loadCitizenModels } from './avatars.js'
import { lens } from './lens.js'
import { sound } from './sound.js'
import { interfaceFor } from './ui.js'
import { Grimoire } from './magic.js'
import { illusions } from './illusions.js'
import { turn, smooth } from '../combat.js'
const { sin, cos, exp, PI, hypot, min, max, abs } = Math,
  V = T.Vector3
export async function vesperport(params) {
  document.title = 'Veyra · Vesperport'
  const load = document.querySelector('#load')
  load.textContent = 'Vesperport   ✦   Remembering the city'
  const small = matchMedia('(pointer: coarse)').matches
  const scene = new T.Scene(),
    fx = new T.Scene(),
    camera = new T.PerspectiveCamera(55, innerWidth / innerHeight, 0.06, 180)
  const pipe = lens(document.querySelector('#game'), camera, scene, fx, small)
  const audio = sound()
  const [model, citizens] = await Promise.all([
    new GLTFLoader().loadAsync(resource('./assets/veyra-4k.glb')),
    loadCitizenModels(),
    startPhysics(),
    audio.ready,
  ])
  if (window.AERFALL_ASSETS) window.AERFALL_ASSETS = {}
  const hero = sorceress(scene, model.scene)
  model.scene.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  function signal(type, pos, info) {
    audio.signal(type, pos, info, city)
    if (type === 'wave') ui.say('Night Watch   ·   Wave ' + info.wave, 2.1)
    if (type === 'wound') ui.say('Mirror cracked')
    if (type === 'down') {
      effects.eruption(pos, true, city.time)
      ui.say('Warden fallen   ·   −2.4 s')
    }
    if (type === 'retreat')
      ui.say(info.ended ? 'Mirror shattered   ·   ' + info.kills + ' wardens' : 'Watch dismissed', 3.4)
    if (type === 'boom' || type === 'glass' || type === 'collapse') {
      effects.eruption(pos, type === 'boom', city.time)
      if (type !== 'glass' && city.feet.distanceToSquared(pos) < 30 ** 2)
        city.rumble = type === 'boom' ? 0.77 : 0.57
    }
    if (type === 'crack' || type === 'collapse') people.scare(pos, type === 'collapse' ? 21 : 10, 'wall')
    if (type === 'stasis') ui.say('Still glass   ·   ' + info + ' suspended')
    if (type === 'rain') ui.say('Glass rain')
    if (type === 'loss') blood.loss(info, g.reduced)
    if (type === 'revive') {
      blood.revive(info)
      effects.dust(pos, false)
    }
    if (type === 'break' || type === 'boom') {
      effects.dust(pos, type === 'boom')
      people.scare(pos, type === 'boom' ? 19 : 8)
    }
    if (type === 'strike') effects.dust(pos, false)
    if (type === 'cast') {
      ui.say(info.name)
      if (info.i !== 2) people.scare(pos, info.i >= 4 ? 24 : 12, info.i === 4 ? 'wall' : 'run')
    }
    if (type === 'relic')
      ui.say(
        city.found === 5
          ? 'The sun remembers Vesperport'
          : 'A bell falls silent   ·   ' + city.found + ' / 5',
        3,
      )
  }
  const city = new City(Number(params.get('seed') || 84), signal)
  const art = harbour(scene, city, small),
    people = avatarCrowd(scene, city, citizens, camera, small),
    blood = bloodEffects(scene, city, small)
  const travel = { at: city.feet, air: 0, stride: 0, speed: 0, phase: 0, land: 0, wind: 0, bank: 0 }
  const actor = { yaw: PI, travel, clock: 0, hitAt: -100, state: 'play' }
  const magic = new Grimoire(city, actor, signal),
    effects = illusions(scene, fx, pipe, hero, small)
  const keys = new Set(),
    stick = new T.Vector2(),
    vel = new V(),
    step = new V(),
    look = new V(),
    at = new V(),
    back = new V(),
    target = new V(),
    aim = new V()
  const g = {
    keys,
    stick,
    city,
    art,
    magic,
    hero,
    actor,
    audio,
    pipe,
    camera,
    scene,
    effects,
    people,
    blood,
    paused: false,
    flying: false,
    zoom: 4.8,
    yaw: 0,
    pitch: 0.12,
    cast,
    flight,
    jump,
    ride,
    suspend() {
      if (g.paused || city.ride) return
      if (magic.active?.i === 4 || magic.active?.i === 5) {
        ui.say('Wait for the last toll')
        return
      }
      if (!city.suspend(target, aim)) ui.say('Bring down a wall first', 1.2)
    },
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  city.watch = nightWatch(scene, city, magic, signal)
  const ui = interfaceFor(g, small)
  const luna = (g.luna = portMoon(g, scene, fx, ui, small))
  if (params.get('style') === 'lunarch') luna.toggle()
  function cast(i) {
    if (g.lunar) return luna.press(portKeys[i])
    if (g.paused) return
    magic.trigger(i, target, aim)
  }
  function ride() {
    if (magic.active || city.held.length) return
    if (!city.ride && !city.nearby()) {
      ui.say('Approach a carriage', 1)
      return
    }
    g.flying = false
    if (city.board()) {
      audio.play('axle', 0.52)
      ui.say('Carriage bound')
      g.yaw = PI - city.ride.heading
    } else {
      vel.y = 7.65
      audio.play('v_flutter', 0.48)
      ui.say('Released')
    }
  }
  function flight() {
    if (city.ride) ride()
    g.flying = !g.flying
    if (g.flying) {
      vel.y = 7.25
      audio.play('v_flutter', 0.58)
      ui.say('Night flight')
    } else ui.say('Descent', 0.7)
  }
  function jump() {
    if (city.ride) {
      ride()
      return
    }
    if (city.grounded && !g.flying) {
      vel.y = 8.1
      audio.play('v_flutter', 0.31, 1.3)
    }
  }
  let dawn = 0,
    freeze = false,
    last = 0,
    acc = 0,
    counter = 0,
    hitstop = 0
  const down = (k) => Number(keys.has(k))
  function simulate() {
    const a = magic.active
    city.rumble = (city.rumble || 0) * 0.906
    city.listener = g.yaw
    g.yaw += (down('ArrowRight') - down('ArrowLeft')) * tick * 2.16
    g.pitch = T.MathUtils.clamp(g.pitch + (down('ArrowDown') - down('ArrowUp')) * tick * 1.3, -1.15, 1.29)
    const x = down('KeyD') - down('KeyA') + stick.x,
      z = down('KeyW') - down('KeyS') - stick.y
    const fast = keys.has('ShiftLeft') || keys.has('ShiftRight') || stick.length() > 0.84
    const speed = (g.flying ? (fast ? 20 : 10) : fast ? 6.34 : 3.18) / max(1, hypot(x, z))
    const f = sin(g.yaw),
      r = cos(g.yaw),
      blend = 1 - exp(-tick * (g.flying ? 5.7 : city.grounded ? 14 : 6))
    vel.x += ((x * r + z * f) * speed - vel.x) * blend
    vel.z += ((x * f - z * r) * speed - vel.z) * blend
    if (g.flying) vel.y += ((down('Space') - down('KeyC')) * 10 - vel.y) * 0.107
    else vel.y = max(-31, vel.y - 21 * tick)
    if (g.lunar) luna.tick(tick, x, z, vel)
    else if (city.ride) {
      const car = city.ride
      city.steer(z, x, fast)
      g.yaw = turn(g.yaw, PI - car.heading, 0.09)
      actor.yaw = car.heading
      vel.set(0, 0, 0)
      if (counter % 9 === 0) people.scare(car.pos, 5)
      if (counter % 191 === 0) audio.play('axle', 0.38, 1.07)
    } else if (a?.i !== 3 || a.t < 0.37 || a.t > 0.86)
      city.move(step.copy(vel).multiplyScalar(tick), g.flying)
    if (city.grounded && vel.y < 0) {
      if (vel.y < -4.6) {
        travel.land = min(1, -vel.y / 12)
        audio.play('step', 0.77, 0.7)
      }
      vel.y = 0
    }
    const prior = magic.hitTime
    magic.update(tick, g.yaw)
    if (magic.hitTime < prior && !g.reduced) hitstop = magic.power * 0.053
    city.step()
    if (city.found === 5) dawn = min(1, dawn + 0.005)
    const v = hypot(vel.x, vel.z)
    if (v > 0.18 && !a && !g.lunar) actor.yaw = turn(actor.yaw, Math.atan2(vel.x, vel.z), 0.27)
    actor.clock = city.time
    travel.land *= 0.85
    travel.speed = min(1, v / 6)
    travel.air += ((city.grounded || city.ride ? 0 : 1) - travel.air) * 0.19
    travel.stride += (min(1, v / 3.12) - travel.stride) * 0.189
    travel.wind = min(1, 0.36 * travel.speed + 0.52 * travel.air + magic.power * exp(-4 * magic.hitTime))
    travel.bank += (-0.137 * x * travel.air - travel.bank) * 0.12
    const phase = travel.phase
    travel.phase += (v * tick * PI) / (0.75 + 0.58 * travel.speed)
    if (city.grounded && Math.floor(phase / PI) !== Math.floor(travel.phase / PI))
      audio.play(cos(phase) > 0 ? 'step' : 'stepR', 0.31)
    if (++counter % 12 === 0)
      for (const p of city.traffic)
        if (p.fixed && p.pos.distanceToSquared(city.feet) < 50) signal('car', p.pos, p)
  }
  function draw(dt) {
    const a = magic.active,
      t = city.time
    const power = g.reduced
      ? 0
      : max(city.rumble || 0, magic.power * exp(-9 * magic.hitTime)) * (g.lunar ? 0.22 : 1)
    const ult = a && (a.i === 4 || a.i === 5)
    const wide =
      ult && !g.reduced ? smooth(0, 1.1, a.t) * (1 - smooth(a.length - 1.36, a.length, a.t)) : 0
    const pitch = g.pitch + wide * 0.065
    const distance =
      g.zoom + (city.ride ? 2.5 : 0) + wide * 7.4 + (g.flying ? 1.55 : 0) + (camera.aspect < 1 ? 1.68 : 0)
    const r = cos(g.yaw),
      f = sin(g.yaw)
    back.set(-f * cos(pitch), sin(pitch), r * cos(pitch))
    const shoulder = camera.aspect < 1 ? 0.49 : 0.79
    at.copy(city.feet)
    at.y += 1.47 + wide * 3.1
    if (g.lunar && luna.g.moon.flight) at.y = flightHeight(luna.g) + 1.47
    at.x += r * shoulder
    at.z += f * shoulder
    // The crescent rig fades foreground scenery along its sightline. Pulling
    // in to each passing wall would also snap the zoom during the roll.
    const obstruction = !g.lunar && city.ray(at, back, distance + 0.23, null, true)
    const d = obstruction ? max(0.29, obstruction.dist - 0.24) : distance
    camera.position.copy(at).addScaledVector(back, d)
    camera.position.y = max(0.24, camera.position.y)
    camera.position.x += power * 0.056 * sin(t * 99)
    camera.position.y += power * 0.085 * sin(t * 80)
    look.copy(at).addScaledVector(back, -11)
    if (ult) {
      // Keep the caster and the crown in the same shot from street level or a roof.
      step.copy(a.p)
      step.y += a.i === 4 ? 9 : 9.6
      look.lerp(step, wide * 0.72)
      const dist = hypot(camera.position.x - look.x, camera.position.z - look.z)
      const above = camera.position.y - city.feet.y - 0.88
      const tilt = Math.atan2(
        above,
        max(0.1, hypot(camera.position.x - city.feet.x, camera.position.z - city.feet.z)),
      )
      const limit = camera.position.y - dist * Math.tan(tilt - 0.38)
      if (look.y > limit && wide > 0.1) look.y += (limit - look.y) * smooth(0.1, 0.45, wide)
    }
    camera.lookAt(look)
    camera.fov = 53 + (g.lunar ? 0 : travel.speed * 3) + power * 3 + wide * 20
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    camera.getWorldDirection(aim)
    const hit = city.ray(camera.position, aim, 68, null, false, true)
    target.copy(camera.position).addScaledVector(aim, hit ? hit.dist : 33)
    const focus = city.residents.aim(camera.position, aim, hit ? hit.dist : 57)
    g.focus = focus
    if (focus) target.copy(focus.pos).setY(focus.chest + focus.floorY)
    target.y = max(0.08, target.y)
    const phasing = a?.i === 3 && a.t > 0.4 && a.t < 0.788
    if (g.lunar) luna.pose()
    hero.animate(actor, phasing || (!g.lunar && d < 0.65))
    if (g.lunar) luna.draw(look)
    people.update(dt)
    blood.update(city.time)
    city.watch.draw()
    art.draw(camera, magic.night, dawn)
    effects.update(city, magic, camera, g.reduced)
    pipe.draw(city, magic, g.reduced)
    ui.update()
  }
  function frame(dt) {
    acc += dt
    while (acc >= tick) {
      acc -= tick
      if (hitstop > 0) hitstop -= tick
      else simulate()
    }
    draw(dt)
  }
  function loop(now) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
    last = now
    // A heavy collapse can outrun the renderer. Bound catch-up work per
    // animation frame so late frames do not cascade into input stalls.
    if (!freeze && !g.paused) frame(Math.min(dt, tick * 2))
    requestAnimationFrame(loop)
  }
  window.addEventListener('resize', () => {
    pipe.resize()
    draw(0)
  })
  window.addEventListener('pagehide', (e) => {
    if (e.persisted) return
    freeze = true
    luna.dispose()
    audio.dispose()
    city.dispose()
    effects.dispose()
    people.dispose()
    blood.dispose()
    pipe.dispose()
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
      if (o.isInstancedMesh) o.dispose()
    })
  })
  if (params.has('qa')) {
    window.port = Object.assign(g, { frame, draw, ui, freeze: (b) => (freeze = b), target, vel, aim })
    window.__THREE_GAME_TEST_HOOKS__ = {
      setPausedForScreenshot(on) {
        freeze = on
      },
      setReducedMotion(on) {
        g.reduced = on
      },
      hideDebugUi(on = true) {
        document.getElementById('hud').hidden = on
      },
      async setState(name) {
        if (name === 'active-play') {
          draw(0)
          return { state: name }
        }
        if (magic.active) throw Error('Load a fresh city for a new pose')
        const beat = { 'vfx-anticipation': 0.72, 'vfx-climax': 2.56, 'vfx-aftermath': 6.5 }[name]
        if (!beat) throw Error('Unknown pose ' + name)
        cast(5)
        const start = city.time
        while (city.time - start < beat) simulate()
        draw(0)
        return { state: name }
      },
    }
  }
  draw(0)
  load.remove()
  last = performance.now()
  requestAnimationFrame(loop)
}
