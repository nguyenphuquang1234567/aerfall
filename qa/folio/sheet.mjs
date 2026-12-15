import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
const sample = [0.79, 3.43, 4.97, 6.93, 11.64, 16.6, 21.39, 25.56, 53.05, 55.69, 81.61, 86.19]
const frames = await Promise.all(
  sample.map(async (t, i) => {
    const png = execFileSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-ss',
        String(t),
        '-i',
        'Aerfall-Nemi.mp4',
        '-frames:v',
        '1',
        '-vf',
        'scale=640:360',
        '-f',
        'image2pipe',
        '-vcodec',
        'png',
        '-',
      ],
      { maxBuffer: 4e6 },
    )
    return { input: png, left: (i % 3) * 642, top: Math.floor(i / 3) * 362 }
  }),
)
await sharp({ create: { width: 1924, height: 1446, background: '#121528', channels: 3 } })
  .composite(frames)
  .jpeg({ quality: 94 })
  .toFile('qa/folio/reel.jpg')
await sharp('qa/folio/reel.jpg').resize(990).toFile('work/record/nemi/reel.jpg')
