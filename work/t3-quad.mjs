// Optional editable FBX. Use the fitted skin before local subdivision or JPEG conversion.
import { NodeIO } from '@gltf-transform/core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fitT3 } from './t3-rig.mjs'

const io = new NodeIO()
const dir = mkdtempSync(join(tmpdir(), 'aerfall-t3-'))
try {
  mkdirSync('work/meshy/t3/editable', { recursive: true })
  for (const name of ['sayo', 'mirelle']) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue
    const doc = await io.read('work/meshy/t3/' + name + '.glb')
    fitT3(doc, name)
    await io.write(join(dir, name + '.glb'), doc)
  }
  execFileSync(
    process.env.BLENDER || 'blender',
    [
      '--background',
      '--factory-startup',
      '--python-exit-code',
      '1',
      '--python',
      'work/t3-quad.py',
      '--',
      dir,
    ],
    { stdio: 'inherit' },
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
