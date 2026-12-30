// Feed Blender the same Meshy key times, rig-space rotations and sole
// clearance as the other kits. No glTF textures are needed for the bake.
import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { sampleRun } from '../../src/gait.js'

export async function runSource() {
  const file = readFileSync('public/assets/rig.glb')
  const loader = new GLTFLoader()
  loader.register(({ json }) => ({
    name: 'RigOnly',
    beforeRoot() {
      for (const node of json.nodes) delete node.mesh
    },
  }))
  const { scene, animations } = await loader.parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
    '',
  )
  const nodes = {}
  scene.traverse((n) => {
    if (n.isBone) nodes[n.name] = n
  })
  const clip = animations.find((a) => a.name === 'Run')
  return { nodes, sample: sampleRun(clip, nodes) }
}

export async function sampleCycle(end) {
  const { nodes, sample } = await runSource()
  return Array.from({ length: end + 1 }, (_, f) => {
    sample(f / end, 1)
    const rotation = {}
    for (const [name, n] of Object.entries(nodes)) {
      const { w, x, y, z } = n.quaternion
      rotation[name] = [w, x, y, z]
    }
    return { hip: nodes.Hips.position.toArray(), rotation }
  })
}
