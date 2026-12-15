// Reuse the four controllers by running them with --hard. They still act
// exclusively through player input, including movement to each new refuge.
import { execFileSync } from 'node:child_process'
for (const id of ['rift', 'clockrose', 'sayo', 'folio'])
  execFileSync(process.execPath, ['qa/' + id + '/duels.mjs', '--hard'], { stdio: 'inherit' })
