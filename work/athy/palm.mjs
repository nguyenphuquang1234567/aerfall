import { MeshoptSimplifier as opt } from 'meshoptimizer'
import fs from 'node:fs'

// hands.py sends positions, normals/RGB/skin influences, then triangle indices.
// Preserve the original surface attributes at the surviving vertices.
const count = Number(process.argv[2])
const input = fs.readFileSync(0)
const weights = [0.036, 0.036, 0.036, 0.055, 0.055, 0.055, ...Array(17).fill(0.062)]
const pos = new Float32Array(input.buffer, input.byteOffset, 3 * count)
const attrs = new Float32Array(input.buffer, input.byteOffset + pos.byteLength, weights.length * count)
const start = pos.byteLength + attrs.byteLength
const faces = new Uint32Array(input.buffer, input.byteOffset + start, (input.byteLength - start) / 4)
await opt.ready
function reduce(source, budget) {
  return opt.simplifyWithAttributes(
    source,
    pos,
    3,
    attrs,
    weights.length,
    weights,
    null,
    3 * budget,
    0.1,
    ['Regularize'],
  )[0]
}
const near = reduce(faces, 2600)
const far = reduce(near, 664)
const result = new Uint32Array(1 + near.length + far.length)
result[0] = near.length / 3
result.set(near, 1)
result.set(far, 1 + near.length)
process.stdout.write(Buffer.from(result.buffer))
