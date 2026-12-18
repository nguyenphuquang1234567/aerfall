// Three ink plates in one linear texture. Red is briarwork growing from
// the hinge, green is the drowned choir, blue the puppet master's stamp.
// Rotation, cropping and the boundary of danger live in stage coordinates.
import * as T from 'three'
export const portraits = [
  [56, 79, 0.97, -0.68],
  [180, 52, 1.09, -0.08],
  [314, 95, 1.12, 0.92],
  [295, 306, 0.87, 2.45],
  [149, 334, 1.04, 3.56],
  [36, 239, 0.71, -1.9],
]
export function impressions() {
  const n = matchMedia('(pointer: coarse)').matches ? 256 : 384
  const c = document.createElement('canvas')
  c.width = c.height = n
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.scale(n / 384, n / 384)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const bytes = new Uint8Array(n * n * 4).fill(255)
  function store(channel) {
    const data = ctx.getImageData(0, 0, n, n).data
    for (let i = 0; i < data.length; i += 4) bytes[i + channel] = data[i]
  }
  function pen(path, fill, stroke, width = 1.6) {
    const d = new Path2D(path)
    if (fill !== null) {
      ctx.fillStyle = fill
      ctx.fill(d)
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke(d)
    }
  }
  function clear() {
    ctx.fillStyle = '#090909'
    ctx.fillRect(0, 0, 384, 384)
  }
  function stamp(x, y, size, angle, draw) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(size, size)
    draw()
    ctx.restore()
  }
  // Tangled wild roses, inked with a wide dark cut and a fine burnished lip.
  function rose() {
    for (let j = 0; j < 3; j++) {
      const count = 7 - j * 2
      for (let k = 0; k < count; k++)
        stamp(0, 0, 1 - 0.267 * j, (6.283185 * k) / count + j * 0.83, () => {
          pen(
            'M -5 2 Q -39 -18 -19 -43 Q -12 -49 -2 -47 Q 15 -55 24 -34 Q 31 -18 -5 2Z',
            '#212121',
            '#a4a4a4',
            1.7,
          )
          pen('M -5 2 Q 5 -27 -17 -39 Q -5 -35 8 -39 Q 18 -40 22 -29 Q 25 -18 -5 2', '#545454', '#080808')
          pen('M -19 -43 Q -3 -38 5 -40 Q 21 -46 23 -31 Q 14 -38 9 -35 Q -10 -33 -19 -43', '#d4d4d4')
        })
    }
  }
  function leaf() {
    pen('M0 0Q3 -22 14 -29L11 -24Q24 -31 31 -48Q37 -27 31 -20L36 -26Q36 -3 0 0', '#353535', '#adadad')
    pen('M1 -1Q18 -7 28 -35Q16 -15 6 -13L12 -14Z', '#828282')
  }
  clear()
  for (const arc of [
    'M-9 387 Q 92 364 76 290 C50 157 266 209 227 78 C218 31 133 74 171 105',
    'M10 393 C155 329 -97 151 87 97 Q154 78 125 20 Q102 -19 51 1',
    'M8 366 Q15 280 168 286 C301 289 166 154 319 122 Q394 112 362 17',
    'M-9 332 C136 398 163 278 239 321 C303 354 365 300 318 273',
    'M79 324 C120 276 67 184 187 163 Q258 147 289 198 Q301 245 269 243',
  ]) {
    pen(arc, null, '#171717', 11)
    pen(arc, null, '#bdbdbd', 7)
    pen(arc, null, '#343434', 4)
  }
  for (const [x, y, s, a] of [
    [22, 350, 0.9, -1],
    [63, 319, 1.37, 0.04],
    [27, 194, 1.1, 0.95],
    [53, 257, 0.82, 0.42],
    [107, 228, 0.86, -1.61],
    [87, 103, 1.25, -0.8],
    [209, 137, 0.9, 0.67],
    [155, 288, 1.14, -0.39],
    [220, 265, 1.1, 0.74],
    [242, 185, 0.77, -1.07],
    [219, 311, 1.2, 1.49],
    [343, 110, 1.2, -2.06],
    [121, 56, 0.7, 0.1],
  ])
    stamp(x, y, s, a, leaf)
  for (const [x, y, s, a] of [
    [69, 309, 0.56, 0.17],
    [61, 169, 1.01, -0.4],
    [186, 174, 0.51, 0.82],
    [252, 287, 0.83, 0.63],
    [292, 124, 0.9, 0.48],
    [154, 40, 0.62, 0.01],
  ])
    stamp(x, y, s, a, rose)
  store(0)
  // Portraits of the dead. Distortion in the shader pulls the lower
  // part into smoke while the recessed eye sockets stay recognisable.
  function ghost() {
    pen(
      'M-5 126Q-38 103 -44 56Q-54 7 -38 -17Q-13 -51 16 -32Q47 -15 43 46Q39 73 56 114Q32 105 21 77L7 137Z',
      '#1c1c1c',
      '#414141',
      3,
    )
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      pen('M0 -28Q33 -23 31 18 L26 39L35 90Q14 69 13 50L7 77L0 66Z', '#575757')
      pen('M1 51Q16 25 24 16Q34 -20 0 -21Q-6 6 1 51', '#9a9a9a')
      pen('M 4 9 Q 18 0 25 4 Q 21 19 9 22 Q 3 22 4 9', '#060606')
      pen('M 2 4 Q 8 -3 25 -2 Q 8 -8 4 -4Z', '#e7e7e7')
      pen('M 17 11 L 19 10 L 16 17Z', '#ffffff')
      pen('M9 17 Q16 28 22 49L19 21L24 14L20 33Z', '#111111')
      pen('M22 -16Q32 2 27 37Q44 3 22 -16', '#777777')
      pen('M37 32 Q39 111 14 134 Q25 103 24 73 Z', '#363636')
      ctx.restore()
    }
    pen('M-7 42Q-6 23 2 26Q10 29 5 64L1 74Z', '#0e0e0e')
    pen('M-2 19L-6 25L0 24L5 25L1 18Z', '#272727')
  }
  clear()
  for (const [x, y, scale, angle] of portraits) stamp(x, y, scale, angle, ghost)
  store(1)
  clear()
  // A jointed porcelain hand with a black spindle where the palm would be.
  for (let i = -2; i <= 2; i++)
    stamp(192 + 28 * i, 184, 1 - 0.048 * i * i, 0.355 * i, () => {
      pen(
        'M-12 2Q-18 -9 -8 -15L-12 -56L-9 -61L-8 -94L-11 -103L0 -147L10 -105L7 -97L11 -59L7 -53L9 -16Q20 -6 11 4Z',
        '#6b6b6b',
        '#f4f4f4',
        2.4,
      )
      pen(
        'M-7 -12L1 -44L1 -10L8 -21L1 -6L-7 -12 M-9 -53Q0 -62 10 -54L8 -66L0 -62L-9 -66Z M-5 -93L0 -114L7 -95Z',
        '#131313',
      )
    })
  pen(
    'M124 178 Q189 194 259 177L257 254Q238 276 239 302L256 373Q192 329 124 374L146 287Q111 239 124 178Z',
    '#545454',
    '#cdcdcd',
    4,
  )
  pen('M144 252Q135 204 191 181Q269 218 218 263L193 306Z', '#111111', '#bcbcbc', 3)
  pen('M159 235L191 190L221 236L192 278Z', '#c5c5c5')
  pen('M171 233L191 208L210 234L192 254Z', '#353535')
  store(2)
  const tex = new T.DataTexture(bytes, n, n)
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.needsUpdate = true
  return tex
}

export const tracing = `
uniform sampler2D impressions, grain;
vec2 warp(vec2 point){
 vec2 t = vec2(.033,-.064)*time*(.36+.64*motion);
 return texture2D(grain,point*.041+t).xy*.62+texture2D(grain,point*.121-t*.64).yz*.38-.5;
}
float bladed(float v, float w){return 1.-smoothstep(w*.23,w,abs(v));}
float taper(float r){return smoothstep(.007,.092,r)*(1.-smoothstep(.83,.994,r));}
vec4 shroud(vec2 p,vec2 delta,float edge,float danger,bool refuge){
 float x=abs(p.x),z=p.y;
 float gap=abs(edge);
 float dip=smoothstep(-.147,-.089,age)*(1.-smoothstep(-.05,-.003,age));
 float strike=smoothstep(-.017,.009,age)*(1.-smoothstep(.044,.219,age));
 float cooled=smoothstep(.0,.37,age);
 float punch=mix(.35,1.,motion)*(strike+.42*smoothstep(-.01,.08,age)*(1.-cooled));
 float lock=smoothstep(.2,.91,progress);
 vec2 smoke=warp(deck);
 float haze=smoothstep(-.23,.36,smoke.x+.48*smoke.y);
 float fog=exp(-gap*1.09);
 float line=ink(edge,.056);
 vec3 candle=vec3(2.37,.92,.39),red=vec3(1.46,.038,.086);
 vec3 shade=vec3(.016,.002,.021);
 float opacity=.0;
 // Silver filigree on the closed side. Farther out the briars root
 // directly in the stage and leave the wood grain visible between shoots.
 if(mode<=2){
   float along=(z+15.9)/27.;
   float across=(mode==1?gap*.138:gap*.073);
   vec2 uv=vec2(across+.003*smoke.x,along+.001*smoke.y);
   uv.x+=(1.-lock)*.094*across;
   float branch=texture2D(impressions,clamp(uv,.003,.997)).r;
   branch*=1.-smoothstep(.83,1.,max(across,along));
   float sap=smoothstep(.15,.35,branch);
   float foil=smoothstep(.35,.74,branch);
   float cut=bladed(x-.059,.161)*step(.0,z);
   float sewn=bladed(x-.26,.24)*bladed(fract((z-p.x*.73)*1.22)-.5,.34);
   float whisker=sin(9.*gap+smoke.x*6.);
   float warp=smoothstep(.38,.85,whisker)*exp(-gap*.83);
   shade+=vec3(.128,.004,.029)*haze;
   shade+=vec3(.51,.012,.071)*sap*(.25+branch)+vec3(1.25,.54,.237)*foil*(.51+.41*lock);
   shade+=(red*.31+candle*.054)*(warp+.82*fog);
   if(mode==1)shade+=cut*(.28+.49*lock)*red+sewn*candle*.61;
   shade+=punch*(candle*(foil+.24*warp)+red*(.57*sap+.91*fog));
   opacity=.32+.24*haze+.35*sap+.31*fog;
 }else if(mode<=4){
   // Only the ink swims, never the locked path of the recalled body.
   // The portraits lean in from the boundary as the nails come free.
   vec2 uv=deck*(.036+.006*lock)+.5;
   uv+=smoke*(.006+.019*cooled);
   float ghost=texture2D(impressions,clamp(uv,.002,.998)).g*taper(uv.x)*taper(uv.y);
   vec2 q=delta+smoke*.37;
   float veil=smoothstep(.17,.39,ghost);
   float scream=smoothstep(.57,.86,ghost);
   float wisp=smoothstep(.15,.79,haze)*(.25+.75*smoothstep(.13,.53,ghost));
   vec3 spirit=vec3(.46,.53,.98);
   shade=vec3(.008,.003,.029)+vec3(.064,.012,.111)*haze;
   if(mode==3){
      float tear=bladed(q.x,.28)*bladed(q.y,1.93);
      float shadow=bladed(q.x+sin(q.y*3.)*.15,.69)*bladed(q.y,2.23);
      shade+=red*(.44*tear+.16*shadow)+spirit*.067*haze;
   }else{
      shade+=spirit*(.55*veil*ghost+.12*wisp)+vec3(.93,.25,.14)*scream;
      shade+=punch*(spirit*(ghost*.34+.09*wisp)+red*fog);
   }
   shade+=vec3(.7,.057,.119)*fog*(.35+.44*haze+.3*lock)+vec3(.157,.016,.061)*wisp;
   opacity=.38+.22*haze+.38*veil+.24*fog;
 }else if(mode==9){
   vec2 v=vec2(p.x,-p.y)/9.54+.5;
   float palm=texture2D(impressions,clamp(v,.002,.998)).b*taper(v.x)*taper(v.y);
   float enamel=smoothstep(.23,.59,palm);
   shade+=red*(.067+.14*haze+.22*fog)+vec3(1.32,.59,.271)*enamel*(.41+.34*lock);
   shade+=punch*(candle*(.18+enamel)+red*(.32+haze));
   opacity=.72+.25*enamel;
 }else if(mode==10){
   // Five separate needle eyes. Slit closes as the corresponding
   // puppet finger jerks back. The target never moves with it.
   float l=length(delta);
   float e=abs(delta.y)-(.92-.21*delta.x*delta.x)*(1.-cooled);
   float outline=ink(e,.077)*smoothstep(.0,.37,2.24-abs(delta.x));
   float iris=1.-smoothstep(.38,.68,l);
   float lid=(1.-smoothstep(-.27,.0,e))*(1.-iris);
   shade+=red*(.063+.081*haze+.27*fog+.48*lid)+candle*(.65*outline+.33*iris);
   shade+=punch*(red*(.34+lid)+candle*(.087+outline));
   opacity=.62+.21*fog+.15*lid;
 }else{
   // Paired razors taper out into the dark on each side of the
   // hanging swords. There is no generic lane print under the blades.
   float w=abs(delta.x);
   float grain=smoothstep(.12,.35,smoke.y);
   float steel=bladed(w,.089+.137*haze);
   float indent=abs(fract((z+.54*smoke.x)/6.48+.5)-.5);
   float rib=bladed(w-.24-1.11*indent,.094)*smoothstep(.1,.56,haze);
   float barb=bladed(.29*indent+w-.4,.092)*(1.-smoothstep(.0,.21,indent));
   shade+=red*(.023+.063*haze+.17*fog+.66*steel)+vec3(.87,.32,.27)*rib;
   shade+=candle*barb+vec3(1.93,.53,.29)*punch*(.036+.69*steel+.22*grain+rib);
   opacity=.41+.28*haze+.21*steel+.19*fog;
 }
 shade*=1.-dip*(.29+.4*motion);
 shade+=red*fog*(.081+.17*lock);
 if(refuge){
    vec3 pool=vec3(.007,.106,.154)+vec3(.019,.32,.37)*(.31+.37*haze+.67*fog);
    if(mode==4)pool+=vec3(.16,.44,.52)*bladed(delta.x,.27)*bladed(delta.y,1.7);
    shade=pool+vec3(.138,.46,.34)*punch;
    opacity=.54+.23*fog;
 }
 vec3 edgeColor=mix(candle,vec3(.48,1.98,1.64),float(refuge));
 float lace=ink(gap-.217,.023)*smoothstep(.14,.87,haze);
 shade+=edgeColor*(.78*line+.34*lace+.25*punch*fog);
 float weight=refuge?1.:danger;
 float alpha=max(weight*min(.954,opacity),line);
 return vec4(min(shade,vec3(4.)),alpha*smoothstep(.0,.086,progress)*(1.-smoothstep(.037,life,age)));
}
`
