import fs from 'node:fs'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const source = await build({
  entryPoints: ['src/view.js'],
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  target: 'es2020',
})
const b64 = (path) => fs.readFileSync(path).toString('base64')
const html = fs
  .readFileSync('src/view.html', 'utf8')
  .replace('%%JS%%', () => source.outputFiles[0].text.replaceAll('</script>', '<\\/script>'))
  .replace('%%MODEL%%', () => b64('output/Veyra-Violet-2K.glb'))
  .replace('%%GAME%%', () => b64('../../public/assets/veyra.glb'))
  .replace('%%OLD%%', () => b64('bake/old.jpg'))
  .replace('%%REF%%', () => b64('../art/veyra-reference.png'))
fs.writeFileSync('output/Veyra.html', html)
