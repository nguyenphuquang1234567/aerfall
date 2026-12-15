import { separateBoots } from './mirelle-boots.mjs'
import { fitT3 } from './t3-rig.mjs'
import { refineFace, smoothHead } from './refine-face.mjs'
import { rigCreature } from './creature-rig.mjs'
import { graftHands } from './finger-rig.mjs'
import { NodeIO, getBounds } from '@gltf-transform/core'
import { weld, prune, dedup, join, textureCompress, resample } from '@gltf-transform/functions'
import sharp from 'sharp'
const io = new NodeIO()
for (const name of process.argv.slice(2)) {
  const t3 = name === 'sayo' || name === 'mirelle'
  const quadSource = t3 || name === 'nemi'
  const src = await io.read('work/meshy/' + (quadSource ? 't3/' : '') + name + '.glb'),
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
    : ['ilyra', 'rig', 'cindermaw', 'nightbloom', 'tideglass', 'vesper', 'viridia', 'tempest'].includes(
          name,
        )
      ? 2048
      : ['dummy', 'hydra', 'warden', 'spire', 'windmill', 'arcade'].includes(name)
        ? 1536
        : 1024
  await src.transform(
    dedup(),
    join(),
    prune(),
    // These T3 rigs already carry the original Meshy 4K JPEG.
    ...(name === 'nemi' || name === 'sayo' ? [] : [textureCompress({
      encoder: sharp,
      targetFormat: 'jpeg',
      quality: ['mirelle', 'ilyra', 'rig', 'cindermaw'].includes(name) ? 96 : 90,
      resize: [size, size],
    })]),
  )
  rigCreature(src, name)
  if (t3) fitT3(src, name)
  if (name === 'nemi' || name === 'sayo') smoothHead(src,name)
  if (name === 'mirelle') {
    separateBoots(root.listMeshes()[0].listPrimitives()[0])
    refineFace(src, name)
    await src.transform(weld(), prune())
  }
  await io.write('public/assets/' + name + '.glb', src)
}
