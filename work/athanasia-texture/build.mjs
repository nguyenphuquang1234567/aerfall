import { build } from 'esbuild'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))

const prevHtml = fs.existsSync('result/Athanasia-3D.html')
  ? fs.readFileSync('result/Athanasia-3D.html', 'utf8')
  : ''

function extractScript(id) {
  const m = prevHtml.match(
    new RegExp(`<script type="application/octet-stream" id="${id}">([\\s\\S]*?)</script>`),
  )
  return m ? m[1] : null
}

const inlineBin = {
  name: 'inline-bin',
  setup(b) {
    b.onResolve({ filter: /\.bin\?url&inline$/ }, (args) => ({
      path: path.resolve(args.resolveDir, args.path.replace(/\?.*$/, '')),
      namespace: 'inline-bin',
    }))
    b.onLoad({ filter: /.*/, namespace: 'inline-bin' }, (args) => ({
      contents: `export default "data:application/octet-stream;base64,${fs.readFileSync(args.path).toString('base64')}"`,
      loader: 'js',
    }))
  },
}

const js = (
  await build({
    absWorkingDir: process.cwd(),
    entryPoints: ['viewer.mjs'],
    bundle: true,
    minify: true,
    write: false,
    plugins: [inlineBin],
  })
).outputFiles[0].text

const data = {
  model: fs.readFileSync('result/Athanasia-4K-PBR.glb').toString('base64'),
  'model-game': fs.readFileSync(path.resolve('../../public/assets/athanasia.glb')).toString('base64'),
  'ref-body': extractScript('ref-body'),
  'ref-face': extractScript('ref-face'),
  'ref-back': extractScript('ref-back'),
  'ref-bust': extractScript('ref-bust'),
}

const payload = Object.entries(data)
  .filter(([, b]) => b)
  .map(([k, b]) => `<script type="application/octet-stream" id="${k}">${b}</script>`)
  .join('')

fs.writeFileSync(
  'result/Athanasia-3D.html',
  fs
    .readFileSync('viewer.html', 'utf8')
    .replace(
      '<!--payload-->',
      () => payload + '<script>' + js.replaceAll('</script', '<\\/script') + '</script>',
    ),
)
console.log('Rebuilt result/Athanasia-3D.html')
