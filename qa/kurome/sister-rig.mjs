// Verify the shipped artifact independently of the authoring script.
import assert from 'node:assert/strict'
import { NodeIO } from '@gltf-transform/core'
import { KHRMaterialsUnlit } from '@gltf-transform/extensions'
const glb = await new NodeIO().registerExtensions([KHRMaterialsUnlit]).read('public/assets/akame.glb')
const root = glb.getRoot(),
  skin = root.listSkins()[0]
const bones = skin.listJoints().map((node) => node.getName())
const counts = new Map()
let vertices = 0,
  faces = 0
for (const m of root.listMeshes())
  for (const p of m.listPrimitives()) {
    const pos = p.getAttribute('POSITION'),
      j = p.getAttribute('JOINTS_0'),
      w = p.getAttribute('WEIGHTS_0'),
      n = p.getAttribute('NORMAL')
    faces += p.getIndices().getCount() / 3
    for (let i = 0; i < pos.getCount(); i++) {
      vertices++
      const xyz = pos.getElement(i, []),
        js = j.getElement(i, []),
        weights = w.getElement(i, [])
      assert.ok(xyz.every(Number.isFinite))
      assert.ok(Math.abs(Math.hypot(...n.getElement(i, [])) - 1) < 0.002)
      assert.ok(Math.abs(weights.reduce((acc, v) => acc + v, 0) - 1) < 1e-5)
      for (let k = 0; k < 4; k++) {
        if (!weights[k]) continue
        const name = bones[js[k]]
        assert.ok(name)
        counts.set(name, (counts.get(name) || 0) + 1)
        if (name.endsWith('Hand') || name.endsWith('Digits') || name.endsWith('Fore')) {
          assert.ok(xyz[0] * (name[0] === 'L' ? 1 : -1) > 0.28)
        }
        if (xyz[1] > 1.47) assert.match(name, /^(Head|Lids|Eyes|LSmile|RSmile|Fall)$/)
        if (name === 'Lids' || name === 'Eyes') assert.equal(weights[k], 1)
      }
    }
  }
for (const name of bones) assert.ok(counts.has(name), name)
console.log({
  vertices,
  faces,
  bones: bones.length,
  eyelids: counts.get('Lids'),
  eyes: counts.get('Eyes'),
})
