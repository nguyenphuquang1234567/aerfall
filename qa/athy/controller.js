// The browser runner converts this world-space request to real key presses.
// Keep the steering deterministic and independent of the combat implementation.
export function evade(g) {
  const { sin, cos, hypot, abs } = Math,
    f = g.field,
    a = f.cast,
    i = a.fired
  let x = 0,
    z = 0,
    clash = false,
    stop = 0.34
  if (f.cueing || i >= a.beats.length) return { x, z, stop }
  const local = (u, v) => {
    x = a.x - g.field.x + u * a.c + v * a.s
    z = a.z - g.field.z - u * a.s + v * a.c
  }
  const side = a.side * (i % 2 ? -1 : 1)
  if (a.id === 'waltz') {
    const yaw = a.yaw + (i < 2 ? 0 : (a.side * Math.PI) / 2)
    const u = g.x * cos(yaw) - g.z * sin(yaw)
    const shift = i % 2 ? 0 : 2.8
    const target = shift + 5.6 * Math.round((u - shift) / 5.6)
    x = cos(yaw) * (target - u)
    z = -sin(yaw) * (target - u)
  } else if (a.id === 'swan') {
    if (i < 3) {
      const j = a.spots[i] ? i + 1 : i
      local(a.side * [-3.3, 0.9, 3.78, -0.6][j], [4.6, 6.1, 2.3, 2.5][j])
    } else {
      const p = a.spots[5 - i]
      x = p.x - f.x
      z = p.z - f.z
    }
  } else if (a.id === 'palace') {
    if (i < 3) {
      const j = a.spots[i] ? i + 1 : i
      if (j < 3) local(a.side * [-3.3, 0, 3.3][j], 3.6)
      else local(-1.42 * a.side, 5.81)
    } else {
      const b = a.spots[i - 3]
      x = b.x + 2.64 * b.s - f.x
      z = b.z + 2.64 * b.c - f.z
    }
  } else if (a.id === 'verdict') {
    if (i < 3) {
      const j = a.spots[i] ? i + 1 : i
      const p = a.seals[j]
      if (p) {
        x = p.x - f.x
        z = p.z - f.z
      } else local(-4.6, -6)
    } else if (i === 3) {
      x = g.x
      z = g.z
      if (g.distance > 7.6) x = z = 0
    } else clash = a.t >= 16.65 && !a.attempted
  } else if (a.id === 'well') {
    if (i === 1 ? g.distance > 2.31 : g.distance < 6.52) {
      x = g.x * (i === 1 ? -1 : 1)
      z = g.z * (i === 1 ? -1 : 1)
    }
  } else if (a.id === 'foil') {
    const p = a.spots[i]
    if (i === 2) {
      x = g.x
      z = g.z
      if (g.distance > 6.53) x = z = 0
    } else if (p) {
      const u = (f.x - p.x) * p.c - (f.z - p.z) * p.s
      const flip = abs(u) > 0.18 ? Math.sign(u) : p.x * p.c - p.z * p.s > 0 ? -1 : 1
      if (abs(u) < 2.87) {
        x = p.c * flip
        z = -p.s * flip
      }
    }
  } else if (a.id === 'moth') {
    const angle = side * [0.78, 0.85, 0.69][i]
    local(3.21 * sin(angle), 3.21 * cos(angle))
  } else if (a.id === 'rose') {
    // Orbit tangentially, breaking toward the centre when the second mark predicts forward.
    const r = hypot(f.x, f.z) || 1
    x = f.z / r
    z = -f.x / r
    if (i === 1 && a.spots[1]) {
      x = -f.x / r
      z = -f.z / r
    }
    if (i === 3) {
      let best = -1
      for (let j = 0; j < 32; j++) {
        const dx = sin((j * Math.PI) / 16),
          dz = cos((j * Math.PI) / 16),
          px = f.x + dx * 4,
          pz = f.z + dz * 4
        if (hypot(px, pz) > 13) continue
        const d = Math.min(...a.spots.map((p) => hypot(p.x - px, p.z - pz)))
        if (d > best) {
          best = d
          x = dx
          z = dz
        }
      }
    }
  }
  return { x, z, stop, clash }
}
