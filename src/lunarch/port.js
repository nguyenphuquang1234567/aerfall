// Vesperport owns its rigid bodies, clock and map coordinates. The combat rig
// and director work in a moving target frame, just like an Expedition.
import * as T from 'three'
import { Combat, smooth } from '../combat.js'
import { moonRig, fingerWeight } from './rig.js'
import { lunarFX } from './fx.js'
import { lunarShot } from './camera.js'
import { boardRoll, moonPose } from './pose.js'
const { cos, sin, PI, min, max, hypot } = Math
const V = T.Vector3
export const portKeys = ['attack', 'q', 'e', 'f', 'dash', 'r']
export function portMoon(game, scene, fxScene, ui, small) {
  const { city: c, hero, actor, audio, pipe, camera, keys } = game
  const root = new T.Group(),
    effects = new T.Group(),
    origin = new V(),
    step = new V(),
    ray = new V(),
    path = new V(),
    focus = new V(),
    look = new V()
  scene.add(root)
  fxScene.add(effects)
  const hands = ['Right', 'Left'].map((id, j) => {
    const hand = hero.bones[id + 'Hand']
    const middle = hero.bones[id + 'HandMiddle1']
    const proxy = new T.Object3D(),
      knuckle = new V()
    const s = j ? 1 : -1
    const q = hand.bind
      .clone()
      .invert()
      .multiply(
        new T.Quaternion().setFromRotationMatrix(
          new T.Matrix4().makeBasis(
            new V(s * 0.959, 0, -0.283),
            new V(s * 0.283, 0, 0.959),
            new V(0, -s, 0),
          ),
        ),
      )
    return {
      proxy,
      read() {
        hand.getWorldPosition(proxy.position)
        middle.getWorldPosition(knuckle)
        proxy.position.lerp(knuckle, 0.8).sub(origin)
        hand.getWorldQuaternion(proxy.quaternion)
        proxy.quaternion.multiply(q).normalize()
      },
    }
  })
  const rig = moonRig(
    root,
    hands.map((h) => h.proxy),
  )
  const fx = lunarFX(effects, { touch: small, depth: pipe.depth, resolution: pipe.resolution }, rig)
  let enabled = false,
    quiet = false,
    wind = null
  function stopWind() {
    if (!wind) return
    wind.level.setTargetAtTime(0, audio.ctx.currentTime, 0.04)
    wind.stop(audio.ctx.currentTime + 0.2)
    wind = null
  }
  root.visible = effects.visible = false
  const sim = new Combat((ev, data) => {
    if (ev === 'cue') audio.play(...data)
    if (ev === 'hit') {
      fx.hit(data, sim)
      if (!data.big) audio.play('ln_carve', 0.51, 1.04 + data.i * 0.055)
      c.rumble = data.big ? 1.12 : 0.23
    }
    if (ev === 'rupture') {
      // Apply a directional impulse across the actual seam, once per object.
      // Reserve the powder explosions and their sound for the city's own barrels.
      const u = cos(data.stage),
        v = sin(data.stage)
      for (const p of c.pieces) {
        if (p.children || p.pos.distanceToSquared(origin) > 22 ** 2) continue
        const d = max(-13, min(13, (p.pos.x - origin.x) * u - (p.pos.z - origin.z) * v))
        step.set(origin.x + u * d, 0.21, origin.z - v * d)
        const strength = 1 - c.distance(p, step) / 3.2
        if (strength > 0)
          c.weaken(p, strength * 2.3, ray.set(u * 14, 16, -v * 14).multiplyScalar(strength))
      }
      game.magic.hitTime = 0
      game.magic.power = 1.24
      game.magic.impact.copy(origin)
      c.rumble = 1.18
    }
  }, 'lunarch')
  const guards = c.watch.guards.map((p) => ({ p, size: 2.65, hover: 0, boss: true }))
  const field = (sim.field = {
    speed: 6.34,
    ox: 0,
    oy: 0,
    oz: 0,
    enemies: guards,
    clock: 0,
    elevation: 0,
    aim(g, id, m) {
      if (id === 'dash') return
      const near = guards.filter(
        (e) => e.hp && hypot(e.x - c.feet.x, e.z - c.feet.z) < min(29, m.reach + (m.chase || 0) + 4),
      )
      let best = null,
        score = Infinity
      for (const e of near) {
        const x = e.x - c.feet.x,
          z = e.z - c.feet.z,
          d = hypot(x, z)
        const value = d - 0.59 * (x * sin(game.yaw) - z * cos(game.yaw))
        if (value < score) {
          score = value
          best = e
        }
      }
      if (this.locked && near.includes(this.locked)) best = this.locked
      this.target = best
      origin.set(best?.x ?? c.feet.x + sin(game.yaw) * 5, 0, best?.z ?? c.feet.z - cos(game.yaw) * 5)
      this.ox = origin.x
      this.oz = origin.z
      g.x = c.feet.x - origin.x
      g.z = c.feet.z - origin.z
    },
    resolve(g) {
      const h = c.feet.y
      step.set(g.x + origin.x - c.feet.x, g.loft - h, g.z + origin.z - c.feet.z)
      c.move(step, !!g.moon.flight || g.loft > 0.12)
      g.x = c.feet.x - origin.x
      g.z = c.feet.z - origin.z
      g.loft = c.feet.y < 0.088 ? 0 : c.feet.y
    },
    sweep(p, x, z, y) {
      path.set(p.x, y, p.z)
      ray.set(x - p.x, p.y - y, z - p.z)
      const length = ray.length()
      const hit = length > 0.001 && c.ray(path, ray.normalize(), length, null, true)
      p.x = hit ? p.x + ray.x * hit.dist : x
      p.z = hit ? p.z + ray.z * hit.dist : z
      if (hit) p.y = y + ray.y * hit.dist
      return !!hit
    },
    clearStrike(e) {
      path.copy(c.feet)
      path.y += 1.2
      ray.subVectors(e.p.pos, path)
      const length = ray.length()
      return !c.ray(path, ray.normalize(), length, e.p, true)
    },
    injure(g, e, power) {
      const dealt = min(power, Math.ceil(e.p.hp * 3350))
      c.weaken(e.p, power / 3350, step.set(7 * sin(g.yaw), 6, 7 * cos(g.yaw)))
      e.hp = max(0, e.p.hp)
      g.total += dealt
      g.hits++
      g.lastHit = g.time
      return dealt
    },
  })
  const pose = new Float32Array(27)
  c.watch.parry = () => enabled && sim.catchWound(1)
  function updateInput() {
    sim.lookYaw = PI - game.yaw
    sim.aimPitch = -game.pitch
    sim.climb = Number(keys.has('KeyX')) - Number(keys.has('KeyZ'))
  }
  function press(key) {
    if (!enabled || game.paused) return
    updateInput()
    sim.press(key)
  }
  function toggle() {
    if (game.paused || game.magic.active || c.ride || c.held.length || c.stasis.size || sim.action) {
      if (!game.paused) ui.say('Finish the current action to switch weapons')
      return
    }
    enabled = !enabled
    root.visible = effects.visible = enabled
    hero.glass.group.visible = !enabled
    game.flying = false
    stopWind()
    c.sightline = null
    field.locked = null
    c.watch.protected = c.watch.eclipse = false
    game.lunar = enabled
    actor.lunar = enabled ? pose : null
    actor.roll = 0
    sim.next = null
    sim.stowMoon()
    sim.loft = c.feet.y
    sim.yaw = actor.yaw
    field.aim(sim, 'f', sim.moves.f)
    fx.reset()
    ui.say(enabled ? 'Xích Nguyệt   ·   J   Q   E   F   Space   R' : 'Black Mirror')
    ui.equip(enabled)
    audio.play(enabled ? 'ln_latch' : 'v_flutter', 0.61)
  }
  return {
    g: sim,
    rig,
    toggle,
    press,
    cycle() {
      const targets = guards.filter((e) => e.hp && hypot(e.x - c.feet.x, e.z - c.feet.z) < 28)
      field.locked = targets[targets.indexOf(field.locked ?? field.target) + 1] ?? targets[0] ?? null
      if (field.locked)
        ui.say('Warden  ' + (targets.indexOf(field.locked) + 1) + ' / ' + targets.length, 0.82)
    },
    tick(dt, x, z, vel) {
      field.clock += dt
      for (const e of guards) {
        const p = e.p
        e.x = p.pos.x
        e.z = p.pos.z
        e.airY = p.pos.y - 1.3
        e.hp = p.fixed && p.body.isEnabled() ? p.hp : 0
      }
      if (
        field.locked &&
        (!field.locked.hp || hypot(field.locked.x - c.feet.x, field.locked.z - c.feet.z) > 28)
      )
        field.locked = null
      sim.steer = x
      sim.drive = z
      field.speed =
        keys.has('ShiftLeft') || keys.has('ShiftRight') || game.stick.length() > 0.84 ? 6.34 : 3.18
      updateInput()
      const d = max(1, hypot(x, z)),
        s = sin(game.yaw),
        r = cos(game.yaw)
      const prevX = c.feet.x,
        prevZ = c.feet.z
      sim.tick(dt, (x * r + z * s) / d, (x * s - z * r) / d, keys.has('KeyJ'))
      vel.set((c.feet.x - prevX) / dt, 0, (c.feet.z - prevZ) / dt)
      actor.yaw = sim.yaw
      const t = sim.action?.id === 'r' ? sim.action.t : 0
      c.watch.eclipse = t > 0
      c.watch.protected = t > 0 || (sim.action?.id === 'dash' && sim.action.t < 0.37)
      game.magic.night = smooth(4.3, 6.4, t) * (1 - smooth(10.5, 12.2, t))
      const mute = t > 6.61 && t < 10.6
      if (quiet !== mute) {
        quiet = mute
        audio.eclipse(mute)
      }
      if (!sim.moon.flight) stopWind()
      else {
        wind ??= audio.play('ln_gust', 0.09, 1)
        wind?.level.setTargetAtTime(0.105 + 0.29 * sim.moon.thrust, audio.ctx.currentTime, 0.09)
        wind?.playbackRate.setTargetAtTime(0.91 + 0.36 * sim.moon.thrust, audio.ctx.currentTime, 0.085)
      }
    },
    pose() {
      moonPose(sim, pose, actor.travel.stride)
      actor.roll = sim.moon.flight ? boardRoll(sim) : 0
      actor.yaw = sim.yaw + (pose[18] * PI) / 180
      actor.gripR = fingerWeight(sim, 0)
      actor.gripL = fingerWeight(sim, 1)
      if (sim.action || sim.moon.flight) actor.travel.stride = 0
      if (sim.moon.flight) actor.travel.air = 0
    },
    draw(target) {
      root.position.copy(origin)
      effects.position.copy(origin)
      for (const h of hands) h.read()
      rig.place(sim)
      fx.update(sim)
      const a = sim.action
      // Keep the sightline clear while crossing a facade or a moving pile of rubble.
      c.sightline = focus.copy(c.feet)
      focus.y += 1.21
      if (a?.id === 'r') {
        camera.position.sub(origin)
        target.sub(origin)
        camera.fov = lunarShot(
          sim,
          camera.aspect,
          path,
          look,
          camera.position,
          target,
          camera.fov,
          game.reduced,
        )
        camera.position.add(origin)
        target.add(origin)
        if (a.t > 0.08 && a.t < 12.61) c.sightline = target
        camera.lookAt(target)
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
      }
    },
    dispose() {
      stopWind()
      rig.dispose()
      fx.dispose()
    },
  }
}
