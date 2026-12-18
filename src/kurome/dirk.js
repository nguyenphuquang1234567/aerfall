// The ninth string. The fuller follows the exact curve sampled by cut.js.
// Face coordinates are signed across the bevel, longitudinal along the steel.
// Both sword sizes use one draw each, including the openwork guard and tsuka.
import * as T from 'three'
import { surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier, porcelain } from './porcelain'
const { sin, cos, pow, PI } = Math
const gilt = 0xfdbf6d,
  bronze = 0x965131,
  ebony = 0x200d1c,
  oxblood = 0x81142d
const bright = new T.Color(2.16, 1.36, 0.79),
  garnet = new T.Color(1.34, 0.023, 0.062)
export function executionBlade(full) {
  const b = atelier()
  const n = full ? 96 : 33
  // Forged to a chisel point. Separate strips preserve crisp changes of plane.
  const section = [
    [-1, 0],
    [-0.8, 0.71],
    [-0.38, 1.02],
    [0.1, 0.79],
    [0.49, 1.04],
    [0.75, 0.94],
    [1, 0.25],
  ]
  let edgeVertices = 0
  for (const side of [-1, 1]) {
    for (let i = 1; i < section.length; i++) {
      const strip = surface(n, 1, (u, v) => {
        const [x, z] = section[i - 1 + v]
        const tip = pow(u, 13)
        const w = 0.154 - 0.041 * u + 0.052 * (1 - smooth(0.038, 0.212, u))
        const lateral = w * (x * (1 - tip) + 0.73 * tip)
        const thickness = side * 0.049 * z * (1 - tip)
        // A slight cant exposes the polished edge to the theatre camera.
        const roll = full ? 0.72 : 0
        return [
          0.166 * u * u + lateral * cos(roll) - thickness * sin(roll),
          u * 3.29,
          lateral * sin(roll) + thickness * cos(roll),
        ]
      })
      const uv = strip.attributes.uv
      for (let j = 0; j < uv.count; j++) uv.setY(j, section[i - 1 + (j % 2)][0])
      edgeVertices += uv.count
      b.shape(strip, 0xa4a2b3)
    }
  }
  // Braided lacquer over an ivory ray-skin grip. All bands stay inside the
  // original radius of the pommel-side index rings.
  b.post(0, -0.391, 0, 0.066, 0.772, ebony, 1, full ? 32 : 12)
  for (const s of [-1, 1]) {
    if (full) {
      const braid = surface(192, 4, (u, v) => {
        const a = s * u * TAU * 4.5
        const r = 0.0679 + 0.0018 * sin(PI * v) + 0.001 * cos(2 * a) * s
        return [sin(a) * r, -0.043 - 0.681 * u - 0.038 * v, cos(a) * r]
      })
      b.shape(braid, s > 0 ? oxblood : 0xb23441)
    }
    // Pierced, turned-back briars framing a lancet of ruby.
    const curve = new T.Shape()
    curve.moveTo(0.037, 0.007)
    curve.bezierCurveTo(0.24, 0.062, 0.25, 0.3, 0.349, 0.474)
    curve.bezierCurveTo(0.424, 0.309, 0.498, 0.197, 0.697, 0.246)
    curve.bezierCurveTo(0.54, 0.036, 0.32, 0.046, 0.178, 0.003)
    curve.lineTo(0.037, 0.007)
    const hole = new T.Path()
    hole.moveTo(0.297, 0.131)
    hole.quadraticCurveTo(0.332, 0.19, 0.353, 0.308)
    hole.quadraticCurveTo(0.393, 0.202, 0.509, 0.163)
    hole.quadraticCurveTo(0.394, 0.125, 0.297, 0.131)
    curve.holes.push(hole)
    const plate = new T.ExtrudeGeometry(curve, {
      depth: 0.061,
      bevelSize: 0.012,
      bevelThickness: 0.013,
      bevelSegments: full ? 3 : 1,
      curveSegments: full ? 13 : 5,
    })
    plate.scale(s, 1, 1)
    b.shape(plate, bronze, 0, 0, -0.03)
    b.stem(
      [
        [0.086 * s, 0.02, 0],
        [0.23 * s, 0.072, 0],
        [0.35 * s, 0.457, 0],
        [0.426 * s, 0.63, 0],
      ],
      0.04,
      gilt,
      0.04,
      full ? 24 : 9,
      8,
    )
    b.stem(
      [
        [0.185 * s, 0.025, 0],
        [0.492 * s, 0.111, 0],
        [0.68 * s, 0.231, 0],
        [0.76 * s, 0.363, 0],
      ],
      0.036,
      bright,
      0.06,
      full ? 24 : 9,
      7,
    )
    b.stem(
      [
        [0.21 * s, 0.049, 0],
        [0.39 * s, 0.03, 0],
        [0.572 * s, -0.075, 0],
        [0.68 * s, -0.044, 0],
      ],
      0.036,
      gilt,
      0.03,
      full ? 20 : 7,
    )
    for (const face of [-1, 1]) b.gem(0.545 * s, 0.155, 0.038 * face, 0.091, 0.047, garnet)
    if (full) {
      for (const face of [-1, 1]) {
        b.stem(
          [
            [s * 0.063, 0.061, 0.046 * face],
            [s * 0.259, 0.128, 0.052 * face],
            [s * 0.35, 0.413, 0.049 * face],
          ],
          0.018,
          gilt,
          0.22,
          18,
        )
        b.stem(
          [
            [s * 0.127, 0.015, 0.04 * face],
            [s * 0.361, 0.098, 0.052 * face],
            [s * 0.634, 0.203, 0.044 * face],
          ],
          0.019,
          garnet,
          0.27,
          18,
        )
        b.egg(s * 0.229, 0.098, 0.061 * face, 0.03, 0.03, 0.019, bright)
      }
    }
  }
  b.post(0, -0.75, 0, 0.08, 0.055, bronze, 1, 16)
  b.post(0, -0.02, 0, 0.086, 0.052, gilt, 1, 16)
  b.post(0, -0.795, 0, 0.096, 0.062, gilt, 0.81, 16)
  b.gem(0, -0.89, 0, 0.084, 0.149, garnet)
  for (const side of [-1, 1]) {
    b.stem(
      [
        [0, -0.785, 0],
        [0.085 * side, -0.865, 0],
        [0, -1.026, 0],
      ],
      0.017,
      gilt,
      0.27,
      10,
    )
    b.gem(0, 0.183, 0.079 * side, 0.135, 0.22, ebony)
    b.gem(0, 0.177, 0.159 * side, 0.095, 0.167, garnet)
    b.gem(0, 0.191, 0.24 * side, 0.02, 0.081, bright)
    for (const j of [-1, 1]) {
      b.stem(
        [
          [0, -0.038, 0.08 * side],
          [j * 0.129, 0.174, 0.1 * side],
          [j * 0.059, 0.337, 0.127 * side],
          [0, 0.571, 0.115 * side],
        ],
        0.024,
        gilt,
        0.07,
        full ? 22 : 8,
      )
    }
  }
  const geo = b.finish()
  const uv = geo.attributes.uv
  // Non-steel parts get their own response to the ruby's light.
  for (let i = edgeVertices; i < uv.count; i++) uv.setY(i, 3)
  return geo
}
export function temper(pipe, glint) {
  const mat = porcelain(pipe),
    base = mat.onBeforeCompile
  mat.customProgramCacheKey = () => 'kurome-sovereign'
  mat.onBeforeCompile = (s) => {
    base(s)
    s.uniforms.drawSteel = { value: glint }
    s.vertexShader =
      'varying vec2 bevel;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nbevel=uv;')
    s.fragmentShader =
      'uniform vec2 drawSteel;varying vec2 bevel;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 ray=reflect(-normalize(vViewPosition+1.e-5),normal);
    float window=pow(clamp(1.-abs(ray.x-.46*ray.y+.18)*1.5,0.,1.),12.);
    if(bevel.y<2.){
      float t=bevel.x,b=bevel.y;
      float steelAA=clamp(fwidth(b)*.56,.012,.29);
      float edge=1.-smoothstep(-.806-steelAA,-.806+steelAA,b);
      float spine=smoothstep(.70-steelAA,.72+steelAA,b);
      float polish=pow(max(.001,abs(dot(reflect(-normalize(vViewPosition+1.e-5),normal),normalize(vec3(.56,.57,.63))))),9.);
      float inlay=abs(b-.16);
      float gilt=1.-smoothstep(.012,.03+steelAA,abs(inlay-.248));
      float slot=1.-smoothstep(.002,.05+steelAA,abs(b-.48));
      float u=t*10.5;
      float lozenge=abs(fract(u+.27)-.5)*2.71+inlay*3.12;
      float ruby=(1.-smoothstep(.43,.55+steelAA,lozenge))*(1.-smoothstep(.74,.87,t));
      float flash=drawSteel.y;
      float band=abs(t-.091*b-drawSteel.x);
      float reflection=1.-smoothstep(.004,.083,band);
      vec3 enamel=mix(vec3(.033,.001,.019),vec3(.38,.008,.043),smoothstep(.28,.67,abs(b)));
      enamel=mix(enamel,vec3(.44,.247,.283)+polish*.72,smoothstep(.37,.66,-b));
      enamel+=vec3(.94,.45,.16)*(gilt+slot*.53);
      float lineAA=max(.006, fwidth(lozenge));
      float border=(1.-smoothstep(.026,.053+lineAA,abs(lozenge-.701)))*(1.-smoothstep(.08,.45,lineAA));
      float socket=smoothstep(.68,.71,b)*.51+smoothstep(.39,.65,-b);
      float stria=sin(t*82.+b*19.+sin(5.1*b+19.*t));
      float fold=smoothstep(.025,.96,stria)*.081*(1.-smoothstep(.3,1.9,fwidth(b*19.)));
      enamel+=vec3(.97,.57,.26)*border*(1.-smoothstep(.68,.82,t)) + vec3(.28,.43,.72)*socket*(.129+fold+window);
      enamel+=vec3(1.78,.02,.07)*ruby*(.64+1.02*smoothstep(.14,.19,b));
      enamel=mix(enamel,vec3(.88,.77,.78)+polish,spine*.79);
      enamel=mix(enamel,vec3(2.38,1.68,1.31),edge);
      outgoingLight=enamel+vec3(1.13,.83,.61)*(reflection*1.69+flash*(.25+edge+gilt));
    }else{
      float metal=smoothstep(.045,.222,tint.g);
      float red=smoothstep(.32,.84,tint.r)*(1.-metal);
      float spec=pow(max(.0001,dot(ray,normalize(vec3(.59,.42,.682)))),18.);
      outgoingLight=outgoingLight*(.69+.64*smoothstep(-.65,.85,ray.y));
      outgoingLight+=vec3(1.67,.96,.51)*(window+.91*spec)*(.59*metal+.41*red);
      outgoingLight+=vec3(.33,.048,.024)*red*(.13+drawSteel.y);
    }
    #include <opaque_fragment>
  `,
      )
  }
  return mat
}
