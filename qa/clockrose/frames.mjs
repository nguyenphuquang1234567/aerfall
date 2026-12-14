// Keep the frame sheet tied to the actual take, including the unedited end of the duel.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const marks = JSON.parse(readFileSync('work/record/clockrose/metrics.json', 'utf8'))
const picks = {
  ready: [0.8],
  intro: [1.4, 2.95, 4.18, 5.79, 7.94],
  flock: [1.57, 2.92],
  lunge: [1.25],
  briar: [1.37, 2.69],
  echo: [1.58, 2.86, 6.9],
  dial: [1.71, 2.39, 3.84, 6.78],
  cocoon: [1.6, 2.54, 3.44, 5.53, 6.32],
  won: [1.94],
}
const filter = Object.entries(picks)
  .flatMap(([k, ts]) => ts.map((t) => 'eq(n,' + Math.round(60 * (marks[k].first + t)) + ')'))
  .join('+')
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-y',
  '-i',
  'Aerfall-Mirelle.mp4',
  '-vf',
  "select='" + filter + "',scale=480:270,tile=4x6:padding=3:color=0x201125",
  '-frames:v',
  '1',
  '-q:v',
  '2',
  'qa/clockrose/reel.jpg',
])
