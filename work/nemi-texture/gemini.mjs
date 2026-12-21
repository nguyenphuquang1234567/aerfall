// Explicit, metered generation only. Do not put the key in a URL, argv, output or logs.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

const file = process.argv[2]
const job = JSON.parse(fs.readFileSync(file))
const dir = path.dirname(file)
const target = (mime) => path.join(dir, job.name + (mime === 'image/jpeg' ? '.jpg' : '.png'))
const receipt = path.join(dir, job.name + '.receipt.json')
const model = 'gemini-nano-banana-3'
if (!/^[\w-]+$/.test(job.name) || !['1K', '2K', '4K'].includes(job.size)) throw Error('Unexpected job')
const sha = (data) => createHash('sha256').update(data).digest('hex')
const inputs = job.refs.map((name) => fs.readFileSync(path.join(dir, name)))
const hashes = inputs.map(sha)
const identity = sha(JSON.stringify([model, job, hashes]))
if (fs.existsSync(receipt)) {
  const saved = JSON.parse(fs.readFileSync(receipt))
  const output = fs.existsSync(target(saved.mime)) ? target(saved.mime) : target('image/png')
  if (saved.identity !== identity || saved.sha256 !== sha(fs.readFileSync(output)))
    throw Error('Different input or output detected. Use a new run directory or job ID.')
  console.log('Reusing', job.name)
  process.exit(0)
}
if (process.argv.includes('--verify')) throw Error('No receipt for ' + job.name)
if (fs.existsSync(target('image/png')) || fs.existsSync(target('image/jpeg')))
  throw Error('Unverified cache. Choose a new run.')
if (!process.env.GEMINI_API_KEY || process.env.ALLOW_NB3 !== 'yes')
  throw Error('Generation requires GEMINI_API_KEY and ALLOW_NB3=yes. No network request sent.')
const parts = inputs.map((b) => ({
  inlineData: { mimeType: b[0] === 137 ? 'image/png' : 'image/jpeg', data: b.toString('base64') },
}))
parts.push({ text: job.prompt })
const body = JSON.stringify({
  contents: [{ role: 'user', parts }],
  generationConfig: {
    responseModalities: ['IMAGE'],
    imageConfig: { imageSize: job.size, aspectRatio: job.ratio },
  },
})
if (Buffer.byteLength(body) > 19_900_000) throw Error('Reduce reference sheet file size')
console.log('Submitting', job.name, model, job.size, job.ratio, hashes.length, 'references')
const r = await fetch(
  'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
  {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(360000),
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body,
  },
)
if (!(r.headers.get('content-type') || '').includes('json')) throw Error('Gemini HTTP ' + r.status)
const o = await r.json()
if (!r.ok)
  throw Error(
    'Gemini HTTP ' +
      r.status +
      ' ' +
      String(o.error?.message).replaceAll(process.env.GEMINI_API_KEY, '[redacted]').slice(0, 400),
  )
const c = o.candidates?.[0]
const data = c?.content?.parts?.findLast((p) => p.inlineData?.data && !p.thought)?.inlineData
if (!data)
  throw Error('No image returned: ' + (c?.finishReason || o.promptFeedback?.blockReason || 'unknown'))
const bytes = Buffer.from(data.data, 'base64')
const meta = {
  model,
  modelVersion: o.modelVersion,
  responseId: o.responseId,
  usage: o.usageMetadata,
  finish: c.finishReason,
  mime: data.mimeType,
  identity,
  hashes,
  sha256: sha(bytes),
}
if (!['image/png', 'image/jpeg'].includes(data.mimeType)) throw Error('Unexpected MIME type')
fs.writeFileSync(target(data.mimeType), bytes, { flag: 'wx' })
fs.writeFileSync(receipt, JSON.stringify(meta, null, 2) + '\n', { flag: 'wx' })
console.log(job.name, data.mimeType, bytes.length, meta.usage)
