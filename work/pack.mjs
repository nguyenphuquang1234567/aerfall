import { fitNemi } from './nemi-rig.mjs'
import { fitMirelle } from './mirelle-manga.mjs'
import { fitT3 } from './t3-rig.mjs'
import { smoothHead } from './refine-face.mjs'
import { rigCreature } from './creature-rig.mjs'
import { graftHands } from './finger-rig.mjs'
import { NodeIO, getBounds } from '@gltf-transform/core'
import { prune, dedup, join, textureCompress, resample } from '@gltf-transform/functions'
import sharp from 'sharp'
const io = new NodeIO()
for (const name of process.argv.slice(2)) {
  const quadSource = ['sayo', 'mirelle', 'nemi'].includes(name)
  const folder = name === 'mirelle' ? 'mirelle-manga/' : quadSource ? 't3/' : ''
  const src = await io.read('work/meshy/' + folder + name + '.glb'),
    root = src.getRoot()
  console.log(
    name,
    root.listMeshes().length,
    getBounds(root.listScenes()[0]),
    root.listMaterials().length,
    root.listTextures().map((t) => t.getSize()),
  )
  console.log(
    'tris',
    root
      .listMeshes()
      .flatMap((m) => m.listPrimitives())
      .reduce((a, p) => a + (p.getIndices()?.getCount() || p.getAttribute('POSITION').getCount()) / 3, 0),
  )
  console.log(
    'animations',
    root.listAnimations().map((a) => [a.getName(), a.listChannels().length]),
  )
  if (name === 'hero' || name === 'running') continue
  if (name === 'rig') {
    for (const n of root.listNodes().filter((n) => !n.getName().match(/Hand[A-Z]/)))
      console.log(
        n.getName(),
        n
          .getWorldTranslation()
          .map((v) => v.toFixed(3))
          .join(','),
        n
          .getRotation()
          .map((v) => v.toFixed(2))
          .join(','),
      )
    graftHands(src, await io.read('work/meshy/fingers.glb'))
    const run = await io.read('work/meshy/running.glb')
    const anim = run.getRoot().listAnimations()[0],
      clip = src.createAnimation('Run')
    for (const c of anim.listChannels()) {
      let bone = c.getTargetNode().getName(),
        target = root.listNodes().find((n) => n.getName() === bone)
      let s = c.getSampler()
      if (!target) continue
      const copy = (a) =>
        src
          .createAccessor()
          .setType(a.getType())
          .setArray(a.getArray().slice())
          .setBuffer(root.listBuffers()[0])
      let sampler = src
        .createAnimationSampler()
        .setInput(copy(s.getInput()))
        .setOutput(copy(s.getOutput()))
        .setInterpolation(s.getInterpolation())
      clip
        .addSampler(sampler)
        .addChannel(
          src
            .createAnimationChannel()
            .setSampler(sampler)
            .setTargetNode(target)
            .setTargetPath(c.getTargetPath()),
        )
    }
  }
  const size = quadSource
    ? 4096
    : [
          'ilyra',
          'rig',
          'yozora',
          'cindermaw',
          'kasane',
          'fulmen',
          'vela',
          'vela-cetus',
          'nightbloom',
          'tideglass',
          'vesper',
          'viridia',
          'tempest',
        ].includes(name)
      ? 2048
      : ['dummy', 'hydra', 'warden', 'spire', 'windmill', 'arcade'].includes(name)
        ? 1536
        : 1024
  await src.transform(
    dedup(),
    join(),
    prune(),
    // These T3 rigs already carry the original Meshy 4K JPEG.
    ...(quadSource
      ? []
      : [
          textureCompress({
            encoder: sharp,
            targetFormat: 'jpeg',
            quality: ['ilyra', 'rig', 'yozora', 'cindermaw'].includes(name) ? 96 : 90,
            resize: [size, size],
          }),
        ]),
  )
  if (name === 'fulmen') {
    // Source grip y = -.30 .. .10. Centre the lower winding in the palm,
    // narrowing only the leather. Preserve the profile of both striking faces.
    for (const mesh of root.listMeshes()) {
      mesh.setName('Fulmen')
      for (const primitive of mesh.listPrimitives()) {
        const pos = primitive.getAttribute('POSITION')
        for (let i = 0; i < pos.getCount(); i++) {
          const [x, y, z] = pos.getElement(i, [])
          const end = Math.max(0, Math.min(1, (Math.abs(y + 0.1) - 0.163) / 0.063))
          const w = 0.93 + 0.55 * end
          pos.setElement(i, [x * w, (y + 0.219) * 1.34, (z - 0.0003) * w])
        }
      }
    }
  }
  if (name === 'vela') {
    // Centre the cord winding. Source X points back along the arrow.
    // Trim the oval grip to the glove. Bring both nocks to the brace height.
    for (const mesh of root.listMeshes()) {
      mesh.setName('Vela')
      for (const primitive of mesh.listPrimitives()) {
        const pos = primitive.getAttribute('POSITION')
        const normal = primitive.getAttribute('NORMAL')
        for (let i = 0; i < pos.getCount(); i++) {
          const [x, y, z] = pos.getElement(i, [])
          const collar = Math.min(1, Math.max(0, (Math.abs(y) - 0.042) / 0.029))
          const sx = 1.13 + 0.29 * collar,
            sz = 1.08 + 0.93 * collar
          pos.setElement(i, [z * sz, y * 1.72, -(x + 0.106) * sx + 0.112 * (y / 0.475) ** 2])
          const [a, b, c] = normal.getElement(i, [])
          const u = c / sz,
            v = b / 1.72,
            w = -a / sx,
            len = Math.hypot(u, v, w) || 1
          normal.setElement(i, [u / len, v / len, w / len])
        }
      }
    }
  }
  if (name === 'kasane') {
    // The T2.5 model is Y up. Put the median of the cord winding at the
    // palm pivot, taper the handle to the glove and retain the full guard.
    for (const mesh of root.listMeshes()) {
      mesh.setName('Kasane')
      for (const primitive of mesh.listPrimitives()) {
        const pos = primitive.getAttribute('POSITION')
        for (let i = 0; i < pos.getCount(); i++) {
          const [x, y, z] = pos.getElement(i, [])
          const width = 0.85 + 0.34 * Math.max(0, Math.min(1, (y + 0.286) / 0.037))
          pos.setElement(i, [(x + 0.00255) * width, (y + 0.361) * 1.27, (z + 0.0017) * width])
        }
      }
    }
  }
  rigCreature(src, name)
  if (name === 'sayo') fitT3(src, name)
  if (name === 'nemi') fitNemi(src)
  if (name === 'mirelle') fitMirelle(src)
  if (quadSource) smoothHead(src, name)
  await io.write('public/assets/' + name + '.glb', src)
}
