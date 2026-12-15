// Run capture.mjs at 60 Hz first. Compare the same actor-relative skeletal
// landmarks rather than pixels displaced by camera motion and the moving arena.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
const dir = 'work/record/rift-motion'
function inspect(file) {
  const sequences = JSON.parse(readFileSync(file))
  let sum = 0,
    count = 0,
    hipPeak = 0,
    recovery = 0
  for (const [id, rows] of Object.entries(sequences)) {
    assert(rows.every((r) => r.length === 24 && r.every(Number.isFinite)))
    assert.equal(sequences.sequence.length, 240)
    for (let i = 2; i < rows.length; i++) {
      const a = rows[i - 2],
        b = rows[i - 1],
        c = rows[i]
      for (let j = 0; j < 24; j += 3) {
        const d = (k) => c[k] - 2 * b[k] + a[k]
        const change = 1000 * Math.hypot(d(j), d(j + 1), d(j + 2))
        sum += change ** 2
        count++
        if (id === 'sequence' && i < 60 && !j) hipPeak = Math.max(hipPeak, change)
      }
      if (id === 'rake' && i >= 156)
        recovery = Math.max(recovery, 1000 * Math.hypot(c[9] - b[9], c[10] - b[10], c[11] - b[11]))
    }
  }
  return { rms: Math.sqrt(sum / count), hipPeak, recovery }
}
for (const [name, budget] of [
  ['Ilyra', 4.3],
  ['Mirelle', 5],
  ['Sayo', 7],
]) {
  const before = dir + '/before/' + name + '/joints.json'
  const after = inspect(dir + '/after/' + name + '/joints.json')
  console.log(name, existsSync(before) ? inspect(before) : '', after)
  assert(after.rms < budget, name + ' joint motion')
  assert(after.hipPeak < 30, name + ' contact')
  if (name === 'Sayo') assert(after.recovery > 0 && after.recovery < 85, 'Half-Light turnaround')
}
