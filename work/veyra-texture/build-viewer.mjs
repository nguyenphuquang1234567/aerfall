import { build } from 'esbuild'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { run, output, viewer } from './paths.mjs'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const js = (
  await build({
    absWorkingDir: process.cwd(),
    entryPoints: ['viewer.mjs'],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text
const files = {
  gameGLB: output + '/Veyra.glb',
  oldGLB: '../../public/assets/veyra.glb',
  animationGLB: '../veyra-2k/output/Veyra-Animated-2K.glb',
  groups: run + '/groups.bin',
}
const data = Object.entries(files)
  .map(
    ([id, path]) =>
      '<script type="application/octet-stream" id="' +
      id +
      '">' +
      fs.readFileSync(path).toString('base64') +
      '</script>',
  )
  .join('')
const html = fs.readFileSync('viewer.html', 'utf8')
fs.writeFileSync(
  viewer,
  html.replace(
    '<!--viewer-->',
    () => data + '<script>' + js.replaceAll('</script', '<\\/script') + '</script>',
  ),
)
