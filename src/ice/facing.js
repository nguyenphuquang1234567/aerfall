import { smooth, turn } from '../combat.js'
const { PI, abs, exp, max, min, sign, sin, tanh } = Math
const limit = (x, bound) => min(bound, max(-bound, x))

// The encounter owns the motion. Sampling a second camera, hit stop and
// scrubbing a paused frame must never add another step or another turn.
export class Facing {
  speed = 0
  look = 0
  headSpeed = 0
  chest = 0
  swing = 0
  trail = 0
  feet = [0, 0]
  moving = -1
  lift = 0
  shift = 0
  planted = false

  advance(yaw, target, dt, airborne = false, stopped = false) {
    if (dt <= 0) return yaw
    if (!this.planted) {
      this.feet.fill(yaw)
      this.planted = true
    }
    const n = Math.ceil(dt * 120)
    const h = dt / n
    for (let j = 0; j < n; j++) {
      let d = stopped ? 0 : turn(yaw, target, 1) - yaw
      // Commit to the turn if a crossing behind her flickers across ±π.
      if (abs(d) > PI - 0.18 && d * this.speed < 0) d += 2 * PI * sign(this.speed)
      const accel = limit(121 * d - 22 * this.speed, 34)
      this.speed = stopped ? 0 : limit(this.speed + accel * h, 3.8)
      const delta = this.speed * h
      yaw += delta
      const focus = 0.85 * tanh(d / 0.85)
      const pursuit = limit(26 * (focus - this.look) + this.speed * 0.44, 5.6)
      this.headSpeed += (pursuit - this.headSpeed) * (1 - exp(-38 * h))
      this.look += this.headSpeed * h - delta
      this.chest += limit(0.39 * tanh(d / 0.86) - this.chest, 0.24) * (1 - exp(-16 * h))
      this.swing += (tanh(this.speed * 0.5) - this.swing) * (1 - exp(-10 * h))
      this.trail += (this.swing - this.trail) * (1 - exp(-6.4 * h))
      if (airborne) {
        this.feet.fill(yaw)
        this.moving = -1
        this.lift = this.shift = 0
      } else this.step(yaw, d - delta, h)
    }
    return yaw
  }

  step(yaw, error, dt) {
    const feet = this.feet
    if (this.moving === -1) {
      const a = yaw - feet[0],
        b = yaw - feet[1]
      // Small course corrections happen over flat heels. Pick up the
      // outside foot first, then bring in the trailing leg.
      const largest = max(abs(a), abs(b))
      if (largest < 0.36 && (largest < 0.21 || abs(a - b) < 0.28)) return
      this.moving = abs(a - b) < 0.07 ? +(a < 0) : +(abs(b) > abs(a))
      this.start = feet[this.moving]
      this.duration = 0.36 - 0.18 * smooth(0.5, 3.7, max(abs(this.speed), abs(error) * 4))
      this.phase = 0
      const aim = yaw + limit(error, 0.16 + abs(this.speed) * this.duration)
      // Leave room between the toes as the second foot comes around.
      const other = feet[1 - this.moving]
      const dir = this.moving ? -1 : 1
      this.end = other + dir * max(-0.28, min(1.29, (aim - other) * dir))
      this.amount = smooth(0, 0.87, abs(this.end - this.start))
    }
    // Shorten a step that started just before a sudden reversal.
    const gap = abs(yaw - feet[1 - this.moving])
    this.phase = min(1, this.phase + dt / min(this.duration, 0.36 - 0.18 * smooth(0.36, 0.96, gap)))
    const u = this.phase
    feet[this.moving] = this.start + (this.end - this.start) * smooth(0, 1, u)
    this.lift = this.amount * sin(PI * u) ** 2
    this.shift = (this.moving ? 1 : -1) * this.amount * (smooth(0, 0.36, u) - smooth(0.5, 1, u))
    if (u === 1) {
      this.moving = -1
      this.lift = this.shift = 0
    }
  }
}
