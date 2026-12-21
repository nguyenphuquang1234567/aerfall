import path from 'node:path'
import { fileURLToPath } from 'node:url'
const home = fileURLToPath(new URL('.', import.meta.url))
const standard = path.resolve(home, '../record/veyra/nb3')
export const run = path.resolve(process.env.TEXTURE_RUN || standard)
const target = run === standard ? home : run
export const output = path.join(target, 'result')
export const viewer = path.join(target, 'Veyra-3D.html')
