import { fitT3 } from './t3-rig.mjs'
// Optional editable FBX. Use the fitted skin before local subdivision or JPEG conversion.
import { NodeIO } from '@gltf-transform/core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fitMirelle } from './mirelle-manga.mjs'

const io = new NodeIO()
const dir = mkdtempSync(join(tmpdir(), 'aerfall-t3-'))
try {
  for (const name of ['sayo', 'mirelle', 'veyra']) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue
    if (name === 'veyra') {
      if (!process.argv.slice(2).includes('veyra')) continue
      mkdirSync('work/meshy/veyra/editable', { recursive: true })
      const source = await io.read('work/meshy/veyra/editable/Veyra-Fitted.glb')
      await io.write(join(dir, 'veyra.glb'), source)
      continue
    }
    const folder = name === 'mirelle' ? 'mirelle-manga' : 't3'
    mkdirSync('work/meshy/' + folder + '/editable', { recursive: true })
    const doc = await io.read('work/meshy/' + folder + '/' + name + '.glb')
    if (name === 'mirelle') fitMirelle(doc)
    else fitT3(doc, name)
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
