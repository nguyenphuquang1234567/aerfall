import { NodeIO } from '@gltf-transform/core'
import { KHRMaterialsUnlit } from '@gltf-transform/extensions'
import sharp from 'sharp'
const io = new NodeIO().registerExtensions([KHRMaterialsUnlit])
const doc = await io.read('work/IceQueen/physics/IceQueen-Gentle.glb')
for (const map of doc.getRoot().listTextures()) {
  const input = sharp(map.getImage())
  const { width, height, hasAlpha } = await input.metadata()
  console.log(map.getName(), width, height, hasAlpha)
  const { isOpaque } = await input.stats()
  if (!isOpaque) throw Error('Check transparent texture')
  map
    .setImage(
      await input
        .resize({ width: Math.min(2560, width) })
        .jpeg({ quality: 94, chromaSubsampling: '4:4:4' })
        .toBuffer(),
    )
    .setMimeType('image/jpeg')
}
await io.write('public/assets/icequeen.glb', doc)
