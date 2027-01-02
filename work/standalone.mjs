import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { extname, basename } from 'node:path'
import { polarClips } from '../src/ice/polar.js'
import { kits } from '../src/combat.js'
import { portSounds } from '../src/vesperport/sound.js'
import { citizenModels } from '../src/vesperport/roster.js'
const port = process.argv.includes('--sandbox')
const crowdFiles = new Set(citizenModels.map(([file]) => file))
const output = port ? 'Vesperport.html' : 'Aerfall.html'
const mime = {
  '.bin': 'application/octet-stream',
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
    if (port && name !== 'veyra-4k.glb' && !portSounds.includes(name) && !crowdFiles.has(name)) continue
    if (!kits.includes('yozora') && (name === 'yozora.glb' || /^y_.*\.wav$/.test(name))) continue
    if (/^kn_(choir|grave|scuttle|fang|bite|silkcast|windweb|drawtight)\.wav$/.test(name)) continue
    // The original study remains available in its separate viewer only.
    if (name === 'nemi.glb' || name === 'veyra.glb') continue
    if (name === 'akame.glb' || name === 'akame-mixamo.glb') continue
    if (/^kn_(vow|apse|embrace|requiem|riven|parting|edict|vespers)\.wav$/.test(name)) continue
    const type = mime[extname(name)]
    if (!['model/gltf-binary', 'audio/wav', 'image/jpeg', 'application/octet-stream'].includes(type)) continue
    const path = './' + dir + '/' + name
    files[path] = { type, base64: readFileSync('dist/' + path, 'base64') }
  }
const maxChunkBytes = 45 * 1024 * 1024
const stem = basename(output, '.html')
const chunks = []
let current = [],
  size = 0
// Append the newest styles in release order so the original chunks
// stay byte-identical when the last style is rebuilt.
const twinFile = (path) => /^\.\/(assets\/kasane[.-]|sfx\/ks_)/.test(path)
const packOrder = (path) =>
  path.startsWith('./sfx/sw_') ? 19 :
  /^\.\/(assets\/zephyr\.|sfx\/zk_)/.test(path) ? 18 :
  /^\.\/(assets\/undertow\.|sfx\/ut_)/.test(path) ? 17 :
  /^\.\/sfx\/ln_(close|crown|draw|feather|hook|inhale|rake|slip|tear|thunder)\.wav$/.test(path) ? 16 :
  path.startsWith('./sfx/v_vt_') ? 15 :
  path.startsWith('./sfx/v_wf_') ? 14 :
  path.startsWith('./sfx/v_orb_') ? 13 :
  (path === './assets/ice-polar.glb' || polarClips.some((k) => path === './sfx/iq_' + k + '.wav')) ? 12 :
  /^\.\/sfx\/v_(updraft|sparks|firmament|awaken|split|streak|meteor|quarry|collapse|rubble|embers|landslide|breakair|sear)\./.test(path) ? 11 :
  /^\.\/(assets\/icequeen\.|sfx\/iq_)/.test(path) ? 10 :
  /^\.\/(assets\/skymeasure\.|sfx\/tx_)/.test(path) ? 9 :
  /^\.\/sfx\/ln_/.test(path) ? 8 :
  /^\.\/sfx\/kn_mh_/.test(path) ? 7 :
  /^\.\/sfx\/kn_fw_/.test(path) ? 6 :
  /^\.\/(assets\/athanasia\.|sfx\/at_)/.test(path) ? 5 : /^\.\/sfx\/s_(brush|draw|drop|flight|lock|panel|paper|peel|rend|stamp)\.wav$/.test(path)
    ? 4
    : /^\.\/(assets\/fulmen[.-]|sfx\/fu_)/.test(path)
      ? 3
      : /^\.\/(assets\/vela[.-]|sfx\/vl_)/.test(path)
        ? 2
        : Number(twinFile(path))
const entries = Object.entries(files).sort(([a], [b]) => packOrder(a) - packOrder(b))
for (const [k, v] of entries) {
  const entry = JSON.stringify(k) + ':' + JSON.stringify(v)
  if (current.length && size + entry.length > maxChunkBytes) {
    chunks.push(current)
    current = []
    size = 0
  }
  current.push(entry)
  size += entry.length + 1
}
if (current.length) chunks.push(current)
const scripts = []
chunks.forEach((entries, i) => {
  const file = `${stem}.assets-${i + 1}.js`
  const body = `window.AERFALL_ASSETS=Object.assign(window.AERFALL_ASSETS||{},{${entries.join(',')}});`
  writeFileSync(file, body)
  scripts.push(`<script src="./${file}"></script>`)
  console.log('Wrote', file, (Buffer.byteLength(body) / 1024 / 1024).toFixed(1) + ' MB')
})
const assetTags = scripts.join('') + `<script>window.VESPERPORT_ONLY=${port};</script>`
html = html
  .replace(/<script type="module" crossorigin src="[^"]+"><\/script>/, '')
  .replace(/<link rel="stylesheet" crossorigin href="[^"]+">/, () => '<style>' + inline + '</style>')
  .replace(
    '</body>',
    () =>
      assetTags +
      '<script type="module">' +
      app.replaceAll('</script', '<\\/script') +
      '</script></body>',
  )
const license = load('LICENSES.txt').replaceAll('--', '–')
writeFileSync(output, html + '\n<!--\n' + license + '\n-->\n')
console.log('Wrote', output, 'with', Object.keys(files).length, 'embedded resources')
