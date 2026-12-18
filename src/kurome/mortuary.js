// A folded engraving on the lacquer stage, in pigment / gilding / enamel
// channels. Only the right half is engraved. Symmetry follows the sword,
// never the spectator. No projected camera artwork or scrolling rings.
import * as T from 'three'
export function engraving() {
  const size = matchMedia('(pointer: coarse)').matches ? 256 : 384
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.scale(size / 280, size / 560)
  ctx.lineJoin = 'round'
  const coal = '#140001',
    lead = '#020000',
    wine = '#770016',
    red = '#de002d',
    gold = '#b1ac20',
    bone = '#ffe658',
    rose = '#ac1355'
  function draw(d, fill, stroke = gold, width = 1.35) {
    const path = new Path2D(d)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(path)
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke(path)
    }
  }
  ctx.fillStyle = '#090009'
  ctx.fillRect(0, 0, 280, 560)
  // Lancets behind the death's head
  for (let i = 0; i <= 8; i++) {
    ctx.save()
    ctx.translate(0, 280)
    ctx.rotate((i * Math.PI) / 8)
    draw('M0 -273 Q-66 -179 0 -86 Q66 -179 0 -273Z', coal, '#654012', 2)
    draw('M0 -268 Q-12 -208 -36 -165 Q-9 -175 0 -140 Q9 -175 36 -165 Q12 -208 0 -268Z', wine, lead, 3)
    draw('M0 -263 L8 -215 L0 -187 L-8 -215Z', lead, gold)
    draw('M0 -237 L4 -214 L0 -204 L-4 -214Z', gold, null)
    draw('M-36 -165Q-2 -201 36 -165M0 -144V-192', null, rose)
    ctx.restore()
  }
  // High, jointed raven pinions. Each barb has a distinct cutout.
  draw(
    'M27 257 Q106 249 120 174 Q167 188 191 103 Q188 170 260 200 Q167 229 84 391 L38 355Z',
    coal,
    lead,
    7,
  )
  for (let i = 0; i < 7; i++) {
    ctx.save()
    ctx.translate(58, 240 + i * 14)
    ctx.rotate(-0.91 + 0.219 * i)
    const k = 1 - 0.047 * i
    ctx.scale(k, k)
    draw('M-26 -7 Q51 -52 113 -36 Q170 -22 208 -47 Q182 -12 125 -4 L146 -1 Q74 25 -15 15Z', wine, lead, 7)
    draw(
      'M-26 -7 Q51 -52 113 -36 Q170 -22 208 -47 Q182 -12 125 -4 L146 -1 Q74 25 -15 15Z',
      null,
      gold,
      1.7,
    )
    draw('M0 6 Q55 -23 132 -20 L120 -12 Q79 5 0 6Z', red, null)
    draw('M27 4 Q89 -26 181 -30 M85 -14 L110 -28 M96 -16 L121 -28', null, rose, 2)
    draw('M6 -3 Q46 -49 92 -34 Q63 -33 52 -13 L57 -23 Q35 -5 6 -3Z', coal, gold)
    ctx.restore()
  }
  // Crossguard motif echoed by the pendant
  draw('M0 19 L13 81 L9 144 L42 106 L22 173 L81 146 L49 219 L0 241Z', coal, gold, 3)
  draw('M0 47 L7 87 L0 166 M16 173 L55 157 L12 201', wine, gold)
  draw('M0 68 L4 91 L0 120', bone, null)
  draw('M0 532 L15 472 L11 402 L78 418 Q53 395 53 343 L0 331', coal, gold, 3)
  draw('M0 506 L9 467 L0 393 M0 467 L37 371', wine, gold, 2)
  draw('M0 485 L4 467 L0 444', bone, null)
  // Sculpted cheek, hollow socket, teeth and crown jewel
  draw('M-1 167 C62 166 91 209 77 255 L68 274 L76 294 L54 306 L39 304 L33 357 L0 378', lead, lead, 10)
  draw('M-1 167 C62 166 91 209 77 255 L68 274 L76 294 L54 306 L39 304 L33 357 L0 378', rose, gold, 2.4)
  draw('M-1 174 Q66 173 75 230 L68 218 L62 242 L27 249 L5 257 L0 248', red, null)
  draw('M8 266 Q29 254 62 246 Q59 286 32 292 Q7 298 8 266Z', lead, lead, 4)
  draw('M11 268 Q32 255 65 244 Q62 284 37 293 Q9 302 11 268Z', null, bone, 1.7)
  draw('M47 292 L65 282 L71 293 L53 300 L35 297 L31 320 L11 313 L10 299Z', wine, null)
  draw('M9 257 L26 235 L22 247 L61 239Z', bone, null)
  draw('M-1 280 L13 314 L3 309 L0 303 L-1 298', lead, null)
  draw('M4 177 L21 208 L0 243 L-3 177', coal, gold, 2)
  draw('M0 182 L12 209 L0 229', bone, null)
  draw('M0 317 L36 328 L29 353 L0 364', lead, null)
  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.translate(i * 8.7, 323 + i * 2)
    draw('M0 0L6 1L3 25Z', gold, null)
    ctx.restore()
  }
  draw('M35 266 L41 272 L34 284 L31 272Z', bone, null)
  const tex = new T.CanvasTexture(canvas)
  tex.flipY = false
  tex.anisotropy = 2
  return tex
}
export const embroidery = `
 uniform sampler2D engraving;
 uniform float motion;
 vec3 requiem(vec2 p,float strike,float after){
   vec2 uv=vec2(abs(p.x)/14.,.5+p.y/28.);
   float cleave=smoothstep(.0,.48,age);
   uv.y-=sign(p.y)*(.021+.014*motion)*cleave;
   vec3 paint=texture2D(engraving,clamp(uv,vec2(.001),vec2(.999))).rgb;
   float aa=max(.02,fwidth(p.y));
   float incision=1.-smoothstep(.01,.11+aa,abs(p.y)-.36*cleave);
   float voidGap=smoothstep(.02,.71,cleave)*(1.-smoothstep(.0,.54,abs(p.y)));
   vec3 col=vec3(.019,.0018,.018)+paint.r*vec3(.37,.008,.037)+paint.g*vec3(.84,.386,.155);
   col+=vec3(.83,.021,.047)*paint.b*progress;
   col+=vec3(1.72,.31,.142)*(paint.r*.29+paint.g*1.09)*strike;
   col+=vec3(2.4,.78,.42)*incision*max(strike,after);
   return col*(1.-voidGap);
 }
`
