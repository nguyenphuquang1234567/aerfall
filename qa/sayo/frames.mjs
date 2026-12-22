// Keep the frame sheets tied to the actual take, including the unedited end of the duel.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const ink = process.argv.includes('--ink')
const dir = 'work/record/sayo/'
const marks = JSON.parse(readFileSync(dir + (ink ? 'ink/' : '') + 'metrics.json', 'utf8'))
const offset = Number(readFileSync(dir + (ink ? 'ink/' : 'video/') + 'offset.txt', 'utf8'))
const picks = ink
  ? { alibi: [0.59, 1.1, 2.21, 4.42, 6.87, 7.73, 8.46, 9.58, 10.87, 11.17, 11.56, 12.42] }
  : {
      ready: [0.8],
      intro: [1.4, 2.95, 4.18, 5.79, 7.94],
      sever: [0.7, 1.21],
      rake: [0.94, 1.89],
      wire: [1.4, 2.87],
      dive: [0.93, 1.59, 2.43],
      murder: [1.4, 2.66, 4.84, 8.2],
      alibi: [0.65, 4.47, 8.32, 11.4],
      won: [1.58],
    }
const filter = Object.entries(picks)
  .flatMap(([k, ts]) => ts.map((t) => 'eq(n,' + Math.round(60 * (marks[k].first - offset + t)) + ')'))
  .join('+')
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-y',
  '-i',
  ink ? 'Aerfall-Sayo-Ink.mp4' : 'Aerfall-Sayo.mp4',
  '-vf',
  "select='" + filter + "',scale=480:270,tile=" + (ink ? '3x4' : '4x6') + ':padding=3:color=0x201125',
  '-frames:v',
  '1',
  '-q:v',
  '2',
  ink ? 'qa/sayo/ink.jpg' : 'qa/sayo/reel.jpg',
])
