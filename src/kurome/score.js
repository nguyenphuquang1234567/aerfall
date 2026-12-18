// A single carved stave, repeated on eight brass instruments in the stage.
// Red = stained wood, green = engraved fillet, blue = cut ruby recesses.
import * as T from 'three'
export function scorePlate() {
  const n = matchMedia('(pointer: coarse)').matches ? 256 : 384
  const c = document.createElement('canvas')
  c.width = n
  c.height = n
  const ctx = c.getContext('2d')
  ctx.scale(n / 204, n / 516)
  ctx.lineJoin = 'round'
  ctx.fillStyle = '#120000'
  ctx.fillRect(0, 0, 204, 516)
  function pen(d, fill, w = 1.6, stroke = '#14cc00') {
    const path = new Path2D(d)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(path)
    }
    if (w) {
      ctx.lineWidth = w
      ctx.strokeStyle = stroke
      ctx.stroke(path)
    }
  }
  for (const s of [1, -1]) {
    ctx.save()
    ctx.translate(102, 0)
    ctx.scale(s, 1)
    // One repeating panel of the music box, with a lyre at its wide end.
    pen('M0 28 L27 94 Q80 347 101 426L92 477 Q69 450 0 467Z', '#2a0503', 2.2)
    pen('M0 65 C18 92 12 137 27 163 Q46 210 0 337Z', '#72021f')
    pen('M0 121 Q53 249 0 299Z', '#160003', 1.8)
    pen('M0 190 L16 236 L0 272Z', '#9704a8', 1.3)
    pen('M0 342 Q53 244 36 209 Q76 251 43 288 C22 314 64 338 67 299 Q109 411 0 418Z', '#6e0803', 2.7)
    pen('M0 355 Q25 285 49 332 C71 341 66 362 55 379 Q18 416 0 390Z', '#140004', 2.3)
    pen('M46 396 C74 380 84 340 63 334 C54 328 47 341 54 346 Q65 353 61 342', null, 2.4)
    pen('M51 263 Q55 214 37 225 Q28 267 51 263', '#350001', 1.3)
    for (let j = 0; j < 5; j++) {
      const x = 6 + j * 9
      pen('M' + x + ' ' + (349 - 7 * j) + ' L' + x + ' ' + (390 - j * j * 0.77), null, 1.45, '#14850a')
    }
    pen('M0 301 L16 364 L0 391 Z', '#a70084', 2)
    pen('M0 442 Q36 389 83 402 Q84 437 65 431 Q40 420 0 453Z', '#220004')
    pen('M13 435 Q49 374 64 403 C69 422 41 415 57 411', null, 2.6)
    pen('M0 417 L18 446 L0 455Z', '#8f0074', 2)
    ctx.restore()
  }
  const tex = new T.CanvasTexture(c)
  tex.anisotropy = 4
  return tex
}
export const music = `
 uniform sampler2D stave;
 uniform float turn,beat;
 // A keyhole with a brass lip. Also used for the silver grave.
 float ward(vec2 v){
   float top=length(v-vec2(.0,-.29))-.507;
   float stem=max(abs(v.x)-.188-.171*v.y,abs(v.y-.532)-.54);
   return min(top,stem);
 }
 vec3 barrel(vec2 deck,float press,float lift){
   float r=length(deck);
   float a=atan(deck.x,deck.y+.00001)-turn;
   float u=fract(a*1.27323954+.5)-.5;
   vec2 xy=vec2(u+.5,r/14.16);
   vec3 ornament=texture2D(stave,xy).rgb;
   float light=pow(max(.001,cos(a*8.)),6.);
   vec3 wood=vec3(.027,.001,.015)+vec3(.41,.006,.026)*ornament.r;
   vec3 gold=vec3(1.,.503,.18)*ornament.g;
   vec3 wine=vec3(.89,.013,.061)*ornament.b;
   float tyre=ink(r-12.86,.071)+ink(r-13.77,.068);
   float end=abs(fract(u*7.+.5)-.5);
   float teeth=1.-smoothstep(.14,.22,end);
   float metal=ink(r-13.29,.143+.19*teeth);
   float joint=abs(r-3.07-.16*smoothstep(.16,.29,abs(fract(24.*a/6.283185)-.5)));
   float hub=ink(joint,.098)+.7*ink(r-2.48,.048);
   float mark=ward(deck*.7);
   float lock=ink(mark,.08);
   wood*=.52+.48*smoothstep(.08,.46,abs(u));
   wood+=wine*(.76+press*1.7);
   wood+=gold*(.48+.28*light+press*1.95+lift*.33);
   wood+=vec3(.58,.236,.064)*(tyre+metal+hub*.81+lock*1.5);
   wood+=vec3(.41,.021,.042)*(1.-smoothstep(-.13,.0,mark));
   wood+=vec3(.94,.052,.019)*light*press*(.18+smoothstep(8.,14.,r)*.48);
   return wood;
 }
 vec3 crypt(vec2 v,float edge,float press){
    float pane=abs(fract(v.x*1.2+.5)-.5);
    float peak=abs(v.y)+pane*1.6;
    float carve=ink(abs(v.x)-.344,.032)+ink(peak-2.4,.062)*smoothstep(.44,1.12,abs(v.x));
    float ribs=ink(pane-.4,.04)*smoothstep(.37,1.53,abs(v.x));
    float stud=abs(fract(v.y*.64)-.5)+abs(abs(v.x)-.77);
    vec3 velvet=vec3(.093,.003,.028)+vec3(.29,.008,.022)*(.39+.34*cos(v.x*7.53));
    vec3 accent=vec3(.73,.286,.081)*(carve+.61*ribs+ink(stud-.24,.048));
    return velvet+accent*(.46+press*1.73)+vec3(1.,.108,.009)*exp(-abs(edge)*1.51)*(.57+press);
 }
`
