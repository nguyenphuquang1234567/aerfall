const validator = require('../bake/validator/node_modules/gltf-validator')
const fs = require('fs')
const path = require('path')
process.chdir(path.resolve(__dirname, '..'))
async function run() {
  const files = [
    '../meshy/veyra/veyra-base.glb',
    '../meshy/veyra/editable/Veyra-Fitted.glb',
    '../meshy/veyra/editable/Veyra-Animated.glb',
    ...fs
      .readdirSync('output')
      .filter((f) => f.endsWith('.glb'))
      .map((f) => 'output/' + f),
  ]
  const res = {}
  for (const file of files) {
    const v = await validator.validateBytes(new Uint8Array(fs.readFileSync(file)), {
      uri: file,
      maxIssues: 4000,
    })
    const { numErrors, numWarnings, numInfos, numHints, messages } = v.issues
    const counts = {}
    for (const m of messages) counts[m.code] = 1 + (counts[m.code] || 0)
    res[file] = {
      numErrors,
      numWarnings,
      numInfos,
      numHints,
      counts,
      triangles: v.info.totalTriangleCount,
      materials: v.info.materialCount,
      animations: v.info.animationCount,
      issues: messages.slice(0, 6),
    }
    console.log(file, numErrors, numWarnings, counts)
  }
  fs.writeFileSync('qa/glTF.json', JSON.stringify(res, null, 2))
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
