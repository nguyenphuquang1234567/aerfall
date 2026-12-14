// Stage individual attacks on the live expedition terrain for motion checks and recording.
export const lineup = [
  ['briarhog', 0, 0, 107, 6, -124, [0.69, 1.02, 1.18]],
  ['iceclaw', 0, -105, 13, 3.62, 61, [0.48, 0.81, 1.37]],
  ['iceclaw', 1, -105, 13, 3.78, 69, [0.87, 1.28]],
  ['puffcap', 2, 0, 107, 5.3, 51, [0.69, 1, 1.45]],
  ['cinderfin', 0, 108, 22, 6.6, 28, [0.62, 0.97, 1.46]],
  ['warden', 0, -73, -90, 6.23, 40, [1.52, 2.34, 2.5]],
  ['hydra', 2, -105, 13, 6.85, 28, [0.69, 1.15, 1.62, 2.55]],
  ['tempest', 0, 48, -88, 10, 14, [1.29, 1.58, 1.74]],
  ['tempest', 1, 48, -88, 10, 14, [1.22, 1.55, 2.84]],
]
export function stage([type, n, x, z, d, pan, , approach = 0]) {
  const { g, cam } = qa,
    f = g.field
  g.action = g.next = null
  f.enemies = []
  f.hazards = []
  f.events = []
  f.sparks = []
  f.nextEvent = f.nextBoss = Infinity
  f.boss = null
  f.life = 18640
  f.lastWound = -50
  f.down = 0
  f.travel(g, { x, z })
  cam.orbit(pan, type === 'warden' ? 4 : type === 'tempest' ? 8 : 34)
  const e = f.spawn(type, x, z - d - approach)
  e.yaw = 0
  e.attack = n
  e.aggro = true
  e.ready = 1e7
  if (e.boss) {
    f.boss = e
    e.expires = Infinity
  }
  if (!approach) f.attack(e)
  window.pert = e
  qa.frame(0)
}

// All footage comes from the normal, unpaused render loop. Isolate each move
// by staging one creature, then let the field simulate the entire attack.
export async function recordCreatures(page) {
  await page.mouse.move(582, 338)
  await page.keyboard.down('w')
  await page.waitForTimeout(220)
  await page.mouse.move(722, 363, { steps: 46 })
  await page.mouse.move(564, 351, { steps: 47 })
  await page.keyboard.up('w')
  await page.waitForTimeout(330)
  for (const [i, row] of lineup.entries()) {
    const approach = [3.31, 2.58, 0.01, 1.02, 1.02, 1.04, 0.01, 0.01, 0.01][i]
    await page.evaluate(stage, [...row, approach])
    await page.waitForTimeout([1060, 830, 280, 780, 890, 710, 530, 920, 330][i])
    const take = await page.evaluate(() => {
      const f = qa.g.field
      f.attack(pert)
      return {
        at: Date.now() / 1000 - begin,
        attack: pert.type,
        distance: qa.g.distance,
        impacts: f.hazards.map((h) => +(h.end - h.start).toFixed(2)),
      }
    })
    console.log(take)
    await page.waitForFunction(() => {
      const f = qa.g.field
      return f.clock - pert.start > 0.5 && f.hazards.every((h) => f.clock > h.end + 1.02)
    })
  }
}
