// Keep the frame sheet tied to the actual take, including the unedited end of the duel.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const marks = JSON.parse(readFileSync('work/record/sayo/metrics.json', 'utf8'))
const picks = {
  ready: [0.8],
  intro: [1.4, 2.95, 4.18, 5.79, 7.94],
  sever: [0.7, 1.21],
  rake: [0.94, 1.89],
  wire: [1.4, 2.87],
  dive: [0.93, 1.59, 2.43],
  murder: [1.4, 2.66, 4.84, 8.2],
  silence: [1.88, 3.5, 5.93, 7.21],
  won: [1.58],
}
const filter = Object.entries(picks)
  .flatMap(([k, ts]) => ts.map((t) => 'eq(n,' + Math.round(60 * (marks[k].first + t)) + ')'))
  .join('+')
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-y',
  '-i',
  'Aerfall-Sayo.mp4',
  '-vf',
  "select='" + filter + "',scale=480:270,tile=4x6:padding=3:color=0x201125",
  '-frames:v',
  '1',
  '-q:v',
  '2',
  'qa/sayo/reel.jpg',
])
