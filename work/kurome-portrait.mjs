// Bake the Kurome costume mesh's local material correction in UV space.
// No GLTF re-export: preserve all vertex streams, indices, bones and bind poses byte for byte.
import fs from 'node:fs'
import { dirname, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { separateLayers, tagPortrait } from './kurome-charts.mjs'
import { BufferGeometry, BufferAttribute } from 'three'
import { NodeIO } from '@gltf-transform/core'

const from = 'work/backup/kurome-face-93e1430/kurome.glb'
const dest = process.argv[2] || 'work/record/kface/kurome.glb'
assert.notEqual(resolve(dest), resolve(from))
const glb = fs.readFileSync(from)
assert.equal(
  createHash('sha256').update(glb).digest('hex'),
  '52b4411f064aa0d1e3e854678d47624dc2dc7b7153dbb0920ca77d4c1be2429c',
)
const end = 20 + glb.readUInt32LE(12),
  bin = end + 8
const json = JSON.parse(glb.toString('utf8', 20, end))
const image = json.bufferViews[json.images[0].bufferView]
const atlas = glb.subarray(bin + image.byteOffset, bin + image.byteOffset + image.byteLength)
const source = sharp(atlas)
const { width, height, xmpAsString } = await source.metadata()
assert.equal(width, 2048)
assert.equal(height, 2048)
const io = new NodeIO()
const data = await io.readBinary(glb)
const mesh = data.getRoot().listMeshes()[0].listPrimitives()[0]
const geometry = new BufferGeometry()
geometry.setIndex(new BufferAttribute(mesh.getIndices().getArray(), 1))
geometry.setAttribute('position', new BufferAttribute(mesh.getAttribute('POSITION').getArray(), 3))
tagPortrait(geometry)
const region = geometry.attributes.portraitZone.array
assert.equal(region[6292], 6)
assert.equal(region[10615], 6)
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
let samples
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('http://127.0.0.1/**', (route) => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (name === '') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
    if (!['three.core.min.js', 'three.module.min.js'].includes(name)) return route.abort()
    return route.fulfill({ contentType: 'text/javascript', path: 'node_modules/three/build/' + name })
  })
  await page.goto('http://127.0.0.1/')
  const result = await page.evaluate(
    async ({ code, position, index, uv, region, png, width, height }) => {
      const T = await import('/three.module.min.js')
      const device = new T.WebGLRenderer({ antialias: false, alpha: true })
      const world = new T.Scene(),
        camera = new T.Camera()
      const mesh = new T.BufferGeometry()
      mesh.setIndex(index)
      mesh.setAttribute('position', new T.Float32BufferAttribute(position, 3))
      mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      mesh.setAttribute('portraitZone', new T.Float32BufferAttribute(region, 1))
      const albedo = await new T.TextureLoader().loadAsync('data:image/png;base64,' + png)
      albedo.flipY = false
      albedo.generateMipmaps = false
      albedo.minFilter = T.LinearFilter
      albedo.colorSpace = T.SRGBColorSpace
      // Render each chart in its own UV footprint. Preserve unassigned faces
      // in the coverage channel so that seam dilation cannot enter them.
      const material = new T.ShaderMaterial({
        uniforms: { map: { value: albedo }, tileBase: { value: 0 } },
        side: T.DoubleSide,
        depthTest: false,
        depthWrite: false,
        vertexShader: `
     varying vec3 restPoint;
     attribute float portraitZone;
     varying float portraitMask;
     void main(){
      restPoint=position; portraitMask=portraitZone;
      gl_Position=vec4(uv*2.-1.,0.,1.);
     }`,
        fragmentShader: `
     varying vec3 restPoint;
     varying float portraitMask;
     uniform sampler2D map;uniform int tileBase;
     void main(){
       if(portraitMask<.5 || (portraitMask>5.5 && portraitMask<6.5)){gl_FragColor=vec4(0.,0.,0.,1.);return;}
       ivec2 texel=ivec2(gl_FragCoord.xy/3.)+ivec2(0,tileBase);
       vec4 diffuseColor=texelFetch(map,texel,0);
       ${code}
       // Codes 160..250 encode fractional strand coverage, 255 protects
       // adjacent charts. Other zones retain their original discrete IDs.
       float coverage=portraitMask>7.5?0.58:portraitMask>6.5?(160.+90.*diffuseColor.a)/255.:portraitMask/10.;
       gl_FragColor=vec4(sRGBTransferOETF(diffuseColor).rgb,coverage);
     }`,
      })
      const object = new T.Mesh(mesh, material)
      object.frustumCulled = false
      world.add(object)
      // Tile the 3x supersampled pass to bound GPU memory.
      const tile = 256
      const target = new T.WebGLRenderTarget(3 * width, 3 * tile, { depthBuffer: false })
      const buf = new Uint8Array(3 * width * 3 * tile * 4)
      device.setRenderTarget(target)
      const out = new Uint8Array(width * height * 4)
      for (let line = 0; line < height; line += tile) {
        material.uniforms.tileBase.value = line
        device.setViewport(0, -3 * line, 3 * width, 3 * height)
        device.render(world, camera)
        device.readRenderTargetPixels(target, 0, 0, 3 * width, 3 * tile, buf)
        for (let i = 0; i < tile * width; i++) {
          const j = (i + line * width) * 4
          const v = 4 * (3 * (i % width) + 9 * width * Math.floor(i / width))
          let n = 0,
            r = 0,
            g = 0,
            b = 0,
            zone = 0,
            coverage = 0
          for (let y = 0; y < 3; y++)
            for (let x = 0; x < 3; x++) {
              const at = v + 4 * (x + y * width * 3)
              const z = buf[at + 3]
              if (!z) continue
              zone = Math.max(zone, z)
              coverage += z
              r += buf[at]
              g += buf[at + 1]
              b += buf[at + 2]
              n++
            }
          if (!n) continue
          out[j] = Math.round(r / n)
          out[j + 1] = Math.round(g / n)
          out[j + 2] = Math.round(b / n)
          out[j + 3] = zone >= 160 && zone < 255 ? Math.round(coverage / n) : zone
        }
      }
      target.dispose()
      device.dispose()
      // Sparse chart data, including a sentinel for protected neighbouring geometry.
      const parts = []
      for (let i = 0; i < width * height; i++) if (out[4 * i + 3] && out[4 * i + 3] !== 255) parts.push(i)
      const extracted = new Uint8Array(parts.length * 8)
      const view = new DataView(extracted.buffer)
      for (let k = 0; k < parts.length; k++) {
        const i = parts[k]
        view.setUint32(8 * k, i, true)
        extracted.set(out.subarray(i * 4, i * 4 + 4), 8 * k + 4)
      }
      const protectedMask = new Uint8Array((width * height) / 8)
      for (let i = 0; i < width * height; i++)
        if (out[4 * i + 3] === 255) protectedMask[i >> 3] |= 1 << (i & 7)
      function pack(arr) {
        let text = ''
        for (let i = 0; i < arr.length; i += 16384)
          text += String.fromCharCode(...arr.subarray(i, i + 16384))
        return btoa(text)
      }
      return [pack(extracted), pack(protectedMask)]
    },
    {
      code: separateLayers,
      position: Array.from(geometry.attributes.position.array),
      index: Array.from(geometry.index.array),
      uv: Array.from(mesh.getAttribute('TEXCOORD_0').getArray()),
      region: Array.from(region),
      png: atlas.toString('base64'),
      width,
      height,
    },
  )
  samples = result.map((s) => Buffer.from(s, 'base64'))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
const [baked, guard] = samples
const original = await source.raw().toBuffer()
const material = Buffer.from(original)
const zones = new Uint8Array(width * height)
const alpha = Buffer.alloc(width * height, 255)
const touched = []
for (let j = 0; j < baked.length; j += 8) {
  const i = baked.readUInt32LE(j)
  const code = baked[j + 7]
  zones[i] = code >= 160 ? 1 : code === 148 ? 8 : Math.round(code / 25.5)
  if (code >= 160) alpha[i] = Math.round(((code - 160) * 255) / 90)
  const delta = Math.max(...[0, 1, 2].map((k) => Math.abs(original[3 * i + k] - baked[j + 4 + k])))
  if (delta < 3 && alpha[i] === 255) continue
  baked.copy(material, 3 * i, j + 4, j + 7)
  touched.push(i)
}
function protectedAt(i) {
  return guard[i >> 3] & (1 << (i & 7))
}
// Give each repaired seam a gutter only in unoccupied atlas space.
let pad = 0
for (const step of [1, 2, 4, 5]) {
  for (const i of touched) {
    for (let y = -2; y <= 2; y++)
      for (let x = -2; x <= 2; x++) {
        if (x * x + y * y !== step || (i % width) + x < 0 || (i % width) + x >= width) continue
        const j = i + y * width + x
        if (j < 0 || j >= zones.length || zones[j] || protectedAt(j)) continue
        zones[j] = 7
        alpha[j] = alpha[i]
        material.copy(material, 3 * j, 3 * i, 3 * i + 3)
        pad++
      }
  }
}
// Measured first texel OUTSIDE the inked iris on rows 1739–1750.
// The flat grey projection continues over the edge into the padding.
// Carry clean sclera colour up to it. Never resample the iris or glints.
const scleraEdge = [1029, 1029, 1029, 1029, 1028, 1027, 1026, 1025, 1024, 1023, 1022, 1023]
// The two grey specks in the inner corners each cover two texels plus the
// gutter to their left. Lock the entire rest of both eye rectangles.
for (const [x0, y0, x1, y1, sx, sy] of [
  [0, 1368, 34, 1408, 1, 1397],
  [993, 1719, 1033, 1753, 995, 1745],
]) {
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = 3 * (x + width * y)
      if (x <= sx && y >= sy && y <= sy + 1) {
        const next = 3 * (sx + 1 + width * y)
        assert(original[i] < 150 && original[next] > 240)
        original.copy(material, i, next, next + 3)
      } else if (y >= 1739 && y <= 1750 && x >= scleraEdge[y - 1739] && x <= (y === 1750 ? 1026 : 1031)) {
        const donor = 3 * (996 + width * 1745)
        const distance = x - scleraEdge[y - 1739]
        const amount = Math.min(1, 0.64 + distance * 0.33)
        for (let k = 0; k < 3; k++)
          material[i + k] = Math.round(original[i + k] * (1 - amount) + original[donor + k] * amount)
      } else {
        assert(material.subarray(i, i + 3).equals(original.subarray(i, i + 3)))
      }
    }
}
assert(touched.length > 100 && touched.length < width * height * 0.05)
console.log({
  surface: touched.length,
  pad,
  coverage: touched.reduce((a, i) => {
    a[zones[i]] = (a[zones[i]] || 0) + 1
    return a
  }, {}),
})
const png = await sharp(material, { raw: { width, height, channels: 3 } })
  .joinChannel(alpha, { raw: { width, height, channels: 1 } })
  .withXmp(xmpAsString)
  .png()
  .toBuffer()
assert.equal(image.byteOffset + Math.ceil(image.byteLength / 4) * 4, json.buffers[0].byteLength)
image.byteLength = png.length
json.materials[0].alphaMode = 'MASK'
const binSize = image.byteOffset + Math.ceil(png.length / 4) * 4
json.buffers[0].byteLength = binSize
const meta = Buffer.from(JSON.stringify(json))
const jsonSize = Math.ceil(meta.length / 4) * 4
const out = Buffer.alloc(28 + jsonSize + binSize)
glb.copy(out, 0, 0, 20)
out.writeUInt32LE(out.length, 8)
out.writeUInt32LE(jsonSize, 12)
out.fill(32, 20, 20 + jsonSize)
meta.copy(out, 20)
out.writeUInt32LE(binSize, 20 + jsonSize)
out.writeUInt32LE(0x004e4942, 24 + jsonSize)
glb.copy(out, 28 + jsonSize, bin, bin + image.byteOffset)
png.copy(out, 28 + jsonSize + image.byteOffset)
assert.deepEqual(
  out.subarray(28 + jsonSize, 28 + jsonSize + image.byteOffset),
  glb.subarray(bin, bin + image.byteOffset),
)
fs.mkdirSync(dirname(dest), { recursive: true })
fs.writeFileSync(dest, out)
