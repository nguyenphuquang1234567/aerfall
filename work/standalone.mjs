import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { extname, basename } from 'node:path'
import { kits } from '../src/combat.js'
import { portSounds } from '../src/vesperport/sound.js'
import { citizenModels } from '../src/vesperport/roster.js'
const port = process.argv.includes('--sandbox')
const crowdFiles = new Set(citizenModels.map(([file]) => file))
const output = port ? 'Vesperport.html' : 'Aerfall.html'
const mime = {
  '.glb': 'model/gltf-binary',
  '.wav': 'audio/wav',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}
const load = (p) => readFileSync('dist/' + p, 'utf8')
let html = load('index.html'),
  files = {}
const app = load(html.match(/<script type="module" crossorigin src="([^"]+)"/)[1])
const sheet = load(html.match(/<link rel="stylesheet" crossorigin href="([^"]+)"/)[1])
const inline = sheet.replace(/url\(([^)]+)\)/g, (match, path) => {
  const name = basename(path.replace(/["']/g, ''))
  return (
    'url(data:' + mime[extname(name)] + ';base64,' + readFileSync('dist/assets/' + name, 'base64') + ')'
  )
})
for (const dir of ['assets', 'sfx'])
  for (const name of readdirSync('dist/' + dir)) {
    if (port && name !== 'veyra.glb' && !portSounds.includes(name) && !crowdFiles.has(name)) continue
    if (!kits.includes('yozora') && (name === 'yozora.glb' || /^y_.*\.wav$/.test(name))) continue
    if (/^kn_(choir|grave|scuttle|fang|bite|silkcast|windweb|drawtight)\.wav$/.test(name)) continue
    // The original study remains available in its separate viewer only.
    if (name === 'nemi.glb') continue
    if (name === 'akame.glb' || name === 'akame-mixamo.glb') continue
    if (/^kn_(vow|apse|embrace|requiem|riven|parting|edict|vespers)\.wav$/.test(name)) continue
    const type = mime[extname(name)]
    if (!['model/gltf-binary', 'audio/wav', 'image/jpeg'].includes(type)) continue
    const path = './' + dir + '/' + name
    files[path] = { type, base64: readFileSync('dist/' + path, 'base64') }
  }
html = html
  .replace(/<script type="module" crossorigin src="[^"]+"><\/script>/, '')
  .replace(/<link rel="stylesheet" crossorigin href="[^"]+">/, () => '<style>' + inline + '</style>')
  .replace(
    '</body>',
    () =>
      '<script>window.VESPERPORT_ONLY=' +
      port +
      ';window.AERFALL_ASSETS=' +
      JSON.stringify(files) +
      '</script><script type="module">' +
      app.replaceAll('</script', '<\\/script') +
      '</script></body>',
  )
const license = load('LICENSES.txt').replaceAll('--', '–')
writeFileSync(output, html + '\n<!--\n' + license + '\n-->\n')
console.log('Wrote', output, 'with', Object.keys(files).length, 'embedded resources')
