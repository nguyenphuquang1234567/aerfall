import { MeshoptSimplifier as opt } from 'meshoptimizer'
import fs from 'node:fs'
const dir = 'work/record/athy/'
const read = (name, Type = Float32Array) => new Type(Uint8Array.from(fs.readFileSync(dir + name)).buffer)
const pos = read('xyz'),
  idx = read('tri', Uint32Array),
  normals = read('nrm'),
  uv = read('uv')
const lock = new Uint8Array(pos.length / 3),
  attrib = new Float32Array(lock.length * 5)
for (let i = 0; i < lock.length; i++) {
  const y = pos[i * 3 + 1]
  const x = Math.abs(pos[i * 3])
  const z = pos[i * 3 + 2]
  // Keep the thigh, hinge and calf rings on both levels so distant triangles
  // cannot span the entire transition between two differently weighted bones.
  const stocking = y < -0.075 && y > -0.755 && x < 0.15 && z > 0 && z < 0.174
  lock[i] = +(stocking || y > 0.54 || (y > 0.24 && x > 0.58))
  attrib.set(normals.subarray(i * 3, i * 3 + 3), 5 * i)
  attrib.set(uv.subarray(i * 2, i * 2 + 2), 5 * i + 3)
}
await opt.ready
const [lod, err] = opt.simplifyWithAttributes(
  idx,
  pos,
  3,
  attrib,
  5,
  [0.003, 0.003, 0.003, 0.09, 0.09],
  lock,
  420000,
  0.0028,
  [],
)
console.log('far indices', lod.length, 'object-space bound incl. attributes', err * opt.getScale(pos, 3))
fs.writeFileSync(dir + 'lod', lod)
