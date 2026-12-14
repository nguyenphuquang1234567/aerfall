// The same release and contact markers drive the actor, projectile and attack audio.
function cast(name, length, cancel, cool, power, launch, hit, mult, cues, extra = {}) {
  return { name, length, cancel, cool, power, launch, hit, mult, cues, reach: 12, ...extra }
}
export const viridiaMoves = {
  a: cast('', 0.572, 0.395, 0, 312, [0.146], [0.324], [1], [[0.103, 'thorn', 0.37, 1.51, -0.39]]),
  b: cast(
    '',
    0.633,
    0.441,
    0,
    396,
    [0.185],
    [0.36],
    [1],
    [
      [0.108, 'molt', 0.41, 1.66, 0.52],
      [0.18, 'thorn', 0.31, 1.27, 0.38],
    ],
  ),
  c: cast(
    '',
    1.058,
    0.794,
    0,
    743,
    [0.268],
    [0.566],
    [1],
    [
      [0.063, 'coil', 0.19, 2.2],
      [0.169, 'molt', 0.52, 1.23, -0.58],
      [0.248, 'thorn', 0.53, 0.85, -0.22],
    ],
  ),
  q: cast(
    'Adderkiss',
    1.22,
    0.878,
    3,
    962,
    [0.193, 0.381],
    [0.429, 0.654],
    [0.94, 1.25],
    [
      [0, 'coil', 0.23, 1.88],
      [0.145, 'thorn', 0.68, 1.09, -0.74],
      [0.31, 'thorn', 0.63, 0.86, 0.74],
      [0.368, 'molt', 0.51, 1.27, 0.63],
    ],
    { rapidUntil: 1 },
  ),
  e: cast(
    'Briarwell',
    1.862,
    1.48,
    5.8,
    1080,
    [],
    [0.515, 0.874, 1.28],
    [0.75, 0.84, 1.31],
    [
      [0.03, 'sigil', 0.29, 1.59],
      [0.287, 'briar', 0.75, 1.45],
      [0.399, 'fume', 0.5, 1.02],
      [0.748, 'briar', 0.54, 1.65, -0.52],
      [1.166, 'molt', 0.52, 0.89, 0.68],
    ],
    { rapidUntil: 2 },
  ),
  f: cast(
    'Molting Veil',
    2.12,
    1.854,
    7,
    1130,
    [0.294, 0.49, 0.688, 1.149],
    [0.566, 0.786, 0.989, 1.449],
    [0.68, 0.71, 0.73, 1.89],
    [
      [0.02, 'coil', 0.34, 1.38],
      [0.166, 'molt', 0.68, 1.14, -0.79],
      [0.393, 'molt', 0.62, 1.27, 0.76],
      [0.628, 'thorn', 0.57, 1.38, -0.35],
      [0.912, 'eclipseRise', 0.39, 1.92],
      [1.074, 'molt', 0.73, 0.84, 0.77],
      [1.42, 'briar', 0.59, 1.53],
    ],
    { rapidUntil: 3, move: [0.18, 1.16, 4.6], retreat: 4.6 },
  ),
  r: cast(
    'Reign of the Basilisk',
    5.32,
    5.32,
    15,
    2450,
    [],
    [1.395, 2.153, 3.474],
    [0.58, 0.79, 2.85],
    [
      [0, 'sigil', 0.63, 0.98],
      [0.12, 'coil', 0.63, 0.86, -0.57],
      [0.513, 'dew', 0.4, 0.73],
      [0.833, 'gale', 0.53, 1.16, 0.58],
      [1.002, 'briar', 0.71, 0.94],
      [1.169, 'fume', 0.35, 0.87],
      [1.348, 'wyrm', 0.8, 1.19],
      [2.053, 'molt', 0.61, 0.73, -0.63],
      [2.485, 'eclipseRise', 0.79, 1.03],
      [3.125, 'gale', 0.57, 1.49, 0.65],
      [3.364, 'thorn', 0.67, 0.69],
      [3.657, 'fume', 0.51, 0.88],
      [4.038, 'sigil', 0.31, 1.63],
    ],
    { move: [1.03, 1.43, 10], reach: 18 },
  ),
}

export const maxVenom = 6
export const venomBonus = 985
export const venomLife = 4.8
const pulse = 0.8
// Venom lives on the dummy, so swapping styles never transfers or removes it.
export class Venom {
  constructor() {
    this.clear()
  }
  clear() {
    this.stacks = 0
    this.until = this.next = this.wellUntil = 0
    this.lastPulse = -10
  }
  apply(a, i, at) {
    const id = a.id
    if (id === 'r') {
      if (i !== viridiaMoves.r.hit.length - 1) return 0
      const spent = this.stacks
      this.clear()
      return spent
    }
    if ((id === 'f' && i !== 3) || (id === 'e' && i !== 0)) return 0
    if (!this.stacks) this.next = at + pulse
    if (id === 'e') this.wellUntil = at + 4
    this.stacks = Math.min(maxVenom, id === 'f' ? Math.max(2, this.stacks * 2) : this.stacks + 1)
    this.until = at + venomLife
    return 0
  }
  advance(time, g) {
    while (this.stacks && this.next <= time + 1e-7 && this.next <= this.until + 1e-7) {
      const enhanced = this.next <= this.wellUntil + 1e-7
      this.lastPulse = this.next
      this.next += pulse
      const power = 64 * this.stacks * (enhanced ? 2 : 1)
      g.damage(power)
      g.emit('poison', { power, enhanced })
    }
    if (time >= this.until) this.stacks = 0
  }
}
