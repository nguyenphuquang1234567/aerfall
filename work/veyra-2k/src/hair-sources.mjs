// Load the archived prompt-only 48-view set without changing the working tree.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const dir = 'bake/hair48'
const { rev, views } = JSON.parse(fs.readFileSync('reference/hair48.json', 'utf8'))
assert.match(rev, /^[a-f0-9]{40}$/)
assert.equal(views.length, 48)
assert.equal(new Set(views.map((v) => v.sha256)).size, 48)
const hash = (data) => createHash('sha256').update(data).digest('hex')
fs.mkdirSync(dir, { recursive: true })
const load = (file) =>
  execFileSync('git', ['show', rev + ':work/veyra-clay-2k/nano/' + file], { maxBuffer: 8e6 })
for (const [i, record] of views.entries()) {
  const id = String(i).padStart(2, '0')
  const file = 'view-' + id + '.jpg'
  assert.equal(record.id, id)
  assert.equal(record.file, file)
  assert.equal(record.modelVersion, 'gemini-nano-banana-3')
  const path = dir + '/' + file
  if (!fs.existsSync(path) || hash(fs.readFileSync(path)) !== record.sha256) {
    const jpg = load(file)
    assert.equal(hash(jpg), record.sha256)
    fs.writeFileSync(path, jpg)
  }
}
assert.equal(hash(fs.readFileSync('reference/Nano-Front-2K.jpg')), views[0].sha256)
console.log('Verified 48 distinct Nano hair inputs')
// The existing calibration for these exact clay cameras is measured on an
// 8-pixel grid. Store the head region at quarter-pixel precision.
const grid = gunzipSync(fs.readFileSync('reference/hair-camera-offsets.bin.gz'))
assert.equal(grid.length, 48 * 161 * 129 * 2)
fs.writeFileSync(dir + '/offsets.bin', grid)
