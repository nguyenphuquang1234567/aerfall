import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const html = readFileSync('qa/kurome/akame.html', 'utf8')
const tag = /<script type="module">([\s\S]*?)<\/script>/
const { outputFiles } = await build({
  stdin: { contents: html.match(tag)[1], resolveDir: resolve('qa/kurome') },
  platform: 'browser',
  target: 'es2022',
  format: 'esm',
  minify: true,
  write: false,
  bundle: true,
})
const model = readFileSync('public/assets/akame.glb', 'base64')
const script = outputFiles[0].text.replace('/assets/akame.glb', 'data:model/gltf-binary;base64,' + model)
writeFileSync(
  'Akame-Viewer.html',
  html.replace(
    tag,
    () => '<script type="module">' + script.replaceAll('</script', '<\\/script') + '</script>',
  ),
)
