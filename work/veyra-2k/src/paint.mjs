/* Pass explicit view numbers to authorize each API request. No implicit retries. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const key = process.env.GEMINI_API_KEY
if (!key) throw new Error('Set GEMINI_API_KEY')
const model = 'gemini-nano-banana-3'
const info = {
  '00': 'FRONT. Draw both violet eyes, brows, faint smile and the neck jewel exactly as in the color design. Preserve the fine geometric trim on the mantle and the gold borders of the pleats. The single thigh strap is only on the viewer’s right. Do not hide the face. Keep both hands horizontal.',
  '08': 'REAR. This shows her back. No face, no eyes, no bangs and no front details. Long layered wavy white-lilac hair covers the back down to the waist. Deep plum-charcoal top of the hat brim, immaculate unbroken champagne piping. The cloak at back is a continuous bell of dark plum with just a thin champagne-gold hem and two small gold crescents near the outside lower corners. No new decorations. Backs of the boots have plain panels.',
  '04': 'SIDE profile, preserve exact foreshortening of the nearer bell sleeve. Do not rotate the character. Continue the embroidery along the cuff, pale hair down the back, clean gold hat piping and dark cloak with a single gold crescent near each tail. No new details.',
  12: 'Opposite SIDE profile, preserve exact foreshortening of the nearer bell sleeve. Do not rotate the character. Continue the embroidery along the cuff, pale hair down the back, clean gold hat piping and dark cloak with a single gold crescent near each tail. No new details.',
  16: 'High angle from the FRONT. The broad upper surface of her hat brim is uninterrupted dark charcoal plum with a delicate continuous champagne-gold edge, a plum band, an eight pointed gold star and purple bow. Maintain exactly this foreshortening. No extra details on the hat.',
  32: 'Low angle from the FRONT, the underside of her hat is a continuous clean muted plum-violet, with a fine champagne-gold rim. The inside lining of the long coat is the same muted violet. Maintain this exact view and the design.',
}
for (const id of process.argv.slice(2)) {
  if (!info[id]) throw Error('Unsupported view')
  const dest = 'nano/view-' + id
  if (existsSync(dest + '.png') || existsSync(dest + '.jpg')) {
    console.log('cached', id)
    continue
  }
  const files = []
  function img(file, ref) {
    let data = readFileSync(file)
    files.push({ file, sha256: createHash('sha256').update(data).digest('hex') })
    return {
      inlineData: {
        data: data.toString('base64'),
        mimeType: file.endsWith('.jpg') ? 'image/jpeg' : 'image/png',
      },
      ...(ref ? { imageMetadata: { referenceType: ref } } : {}),
    }
  }
  let masked = process.env.NO_MASK !== '1'
  let prompt = `Paint the FIRST image in place as a perfectly registered game texture projection. One single 2048 x 2048 full-length orthographic render on pure white. The gray clay sculpture defines the precise camera, pose, silhouette, margins, position of every feature, every fold and overlap. Keep every part, even tiny slivers, aligned to those exact pixels. ONLY change the surface colors. No repositioning, cropping, outlining the silhouette, added parts, changed contours, ambient occlusion, shadows on white, text or layout. Fill the whole figure with smooth, clean unlit anime base color, fine ink details and the delicate cel value changes of the COLOR illustration. The full color design is the ground truth for the character and palette. The gray contact sheet shows 48 other angles for spatial context only. Do not output a grid.\nView: ${info[id]}\nCharacter design: Veyra, moon witch. Stay very close to the provided illustration. Soft ivory skin, pearly white hair with delicate light lavender shadows and flowing strand accents. Charcoal aubergine #463d50 outfit, dark purple-black shadows #32293c, quiet warm pale champagne #d6bba8 bands with sharp straight edges. Muted plum #77527e lining and bow, pale gold moon charm and star. Single amethyst brooch. Two wide bell sleeves with the angular gold embroidery and dark rim. Crossed dark belts over the pleated short skirt, long split coat with violet lining and two gold crescent and diamond ornaments, black-plum thigh-high stockings, dark boots with champagne criss-cross laces at front. No noise, gradients of dirt, speckling, grunge, extra runes, highlights or redesign. All surfaces clean and legible. Return only the colored version of image one, perfectly registered, filling the entire figure and its exact bounds.`
  let parts = [img('bake/base-' + id + '.png', masked ? 'BASE_IMAGE' : null)]
  if (masked) parts.push(img('bake/mask-' + id + '.png', 'MASK'))
  parts.push(img('../art/veyra-reference.png'), img('bake/survey.png'))
  if (id !== '00')
    parts.push(img(existsSync('nano/view-00.png') ? 'nano/view-00.png' : 'nano/view-00.jpg'))
  parts.push({ text: prompt })
  let generationConfig = {
    responseModalities: ['IMAGE'],
    imageConfig: { imageSize: '2K', aspectRatio: '1:1' },
    thinkingConfig: { thinkingLevel: 'MEDIUM' },
  }
  const body = JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig })
  let record = { model, id, files, masked, prompt, generationConfig }
  console.log('Request', id, model, body.length)
  let r = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
    {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(300000),
    },
  )
  let response = await r.text()
  if (!r.ok) {
    console.error(r.status, response.replaceAll(key, '<redacted>').slice(0, 680))
    process.exit(1)
  }
  let j = JSON.parse(response)
  let out = j.candidates?.[0],
    result = out?.content?.parts?.find((p) => p.inlineData?.data && !p.thought)?.inlineData
  if (!result) {
    console.error('No image', out?.finishReason, j.promptFeedback?.blockReason)
    process.exit(1)
  }
  let bytes = Buffer.from(result.data, 'base64')
  let path = dest + (result.mimeType === 'image/png' ? '.png' : '.jpg')
  Object.assign(record, {
    modelVersion: j.modelVersion,
    output: path,
    usage: j.usageMetadata,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  })
  writeFileSync(path, bytes)
  writeFileSync(dest + '.json', JSON.stringify(record, null, 2))
  console.log('Saved', path, bytes.length, j.modelVersion, out.finishReason, j.usageMetadata)
}
