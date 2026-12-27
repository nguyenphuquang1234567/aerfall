import * as T from 'three'
import { smooth } from '../combat'
import { brush, contact } from './filigree'

// A page of hand-drawn sigils. Each triplet of strokes is read on a
// five-by-five lattice. No font load, glyph fallback or wrapping seam.
function grimoire() {
  const page = document.createElement('canvas')
  page.width = page.height = 256
  const pen = page.getContext('2d')
  const alphabet = [
    '2AMCO 2H',
    'K2O AME',
    'A2E 2M GIC',
    '4GKO 0IC 2H',
    '0M4 GHI HM',
    'A6IEM 26',
    'KB2DO 7H',
    '2M 6CI 8CG',
    'CAMO 27E',
    '0C4 CK HMO',
    'A2ECM 68',
    '0EGI4 2M',
    'K2EO 7I',
    '02C4C CM GI',
    '0MG4 A8C',
    'MACKO6 2H',
  ]
  pen.strokeStyle = 'white'
  pen.lineJoin = pen.lineCap = 'round'
  pen.lineWidth = 3.9
  for (let j = 0; j < 16; j++) {
    pen.save()
    pen.translate((j % 4) * 64 + 12, Math.floor(j / 4) * 64 + 8)
    for (const path of alphabet[j].split(' ')) {
      pen.beginPath()
      for (const symbol of path) {
        const i = parseInt(symbol, 25)
        pen.lineTo(10 * (i % 5), 12 * Math.floor(i / 5))
      }
      pen.stroke()
    }
    pen.restore()
  }
  const tex = new T.CanvasTexture(page)
  tex.flipY = false
  tex.anisotropy = 4
  return tex
}

const fragment = `
${brush}
${contact}
uniform sampler2D alphabet;
uniform float elapsed,release,closing,flash;
varying vec2 point;
const float pi=3.14159265;
const float tau=6.28318531;
float glyph(vec2 q,float n){
  if(max(abs(q.x),abs(q.y))>.495)return 0.;
  n=mod(n,16.);
  vec2 cell=vec2(mod(n,4.),floor(.25*n));
  return texture2D(alphabet,(cell+.5+q)*.25).a;
}
float strip(vec2 polar,float n,float ring,float size,float turn){
  float x=polar.x*n/tau+turn;
  float j=floor(x);
  return glyph(vec2(fract(x)-.5,(polar.y-ring)/size),j*7.+floor(mod(j,5.)));
}
float polygon(vec2 polar,float n,float rot){
  return polar.y*cos(mod(polar.x-rot+pi/n,tau/n)-pi/n);
}
void main(){
  vec2 p=point;
  float t=elapsed, r=length(p);
  if(r>1.)discard;
  float a=atan(p.y,p.x+.000001);
  vec2 fog=ink(p*2.+vec2(-t*.09,t*.07),.54*t);
  float field=(fog.r-.5)*.013*(1.-quiet*.64);
  vec2 q=vec2(a,r+field);
  float lead=smoothstep(2.28,4.62,t)*1.12;
  float pen=1.-smoothstep(lead-.11,lead,r+.046*cos(8.*a));
  // The outer inscription inks itself in two directions from the keystone.
  float draw=smoothstep(3.22,5.11,t)*1.18;
  float signedArc=abs(atan(sin(a),cos(a)))/pi;
  float arc=1.-smoothstep(draw-.18,draw,signedArc);
  float turn=.17*sin(.82*t);
  float flower=polygon(q,8.,0.);
  float spoke=mod(a+pi/8.,pi/4.)-pi/8.;
  float id=floor((a+pi/8.)*4./pi);
  vec2 node=r*vec2(sin(spoke),cos(spoke))-vec2(0.,.853);
  float d=length(node)+field;
  float inked=smoothstep(3.49,4.16,t-.09*mod(id+8.,4.));
  float frame=min(abs(q.y-.81),abs(q.y-.898));
  float borders=min(frame,abs(q.y-.91));
  float star=min(abs(polygon(q,4.,0.)-.604),abs(polygon(q,4.,pi*.25)-.604));
  float inner=min(abs(q.y-.491),abs(q.y-.417));
  float wheel=min(abs(polygon(q,3.,turn)-.207),abs(polygon(q,3.,turn+pi)-.207));
  float petals=abs(r-(.266+.162*cos(4.*a+turn)));
  float spine=abs(q.y-.53-.083*cos(8.*a));
  float gem=abs(abs(node.x)*.82+abs(node.y)-.128);
  float disc=min(abs(q.y-.106),abs(q.y-.174));
  float outer=min(borders,min(star,abs(flower-.638)));
  float body=min(min(inner,wheel),min(disc,petals));
  float fine=min(min(abs(q.y-.803),abs(q.y-.503)),min(abs(flower-.652),spine));
  float base=filament(body,.0025)+.58*filament(fine,.0009);
  base+=.93*filament(outer,.0023)*arc;
  base+=.96*strip(q,64.,.854,.07,t*.47)*arc;
  base+=strip(q,40.,.454,.062,-t*.67);
  float medallion=filament(d-.092,.004)+.56*filament(d-.082,.0015)+filament(gem,.0016);
  float letter=glyph(node/.137,5.*id+21.);
  float lens=1.-smoothstep(.08,.097,d);
  base=mix(base,0.,inked*lens)+inked*(medallion+1.73*letter);
  float radiance=exp(-72.*body)+arc*exp(-62.*outer)+inked*(exp(-49.*abs(d-.092))+.7*exp(-25.*d));
  float fringe=smoothstep(.6,.87,fog.x*.68+fog.y*.42);
  float engrave=pen*(.86+.27*fog.y+.16*flash);
  float border=clamp(base*engrave,0.,1.);
  float mist=pen*(radiance*.41+(.109+fringe*.19)*(1.-smoothstep(0.,1.,r)));
  vec3 violet=vec3(.51,.048,1.89);
  vec3 c=violet*(.48+.24*radiance+.17*fog.y+.43*flash)+vec3(.2,.09,.4)*fringe;
  c=mix(c,vec3(.039,.002,.113),lens*inked*.92);
  c+=vec3(1.42,.63,2.24)*border*border;
  c+=vec3(.22,.025,.55)*radiance*engrave;
  float alpha=clamp(mist+border+inked*lens*.8,0.,1.);
  // When the game camera rises, leave the foreground open for the floor.
  alpha*=1.-release*(.18+.76*smoothstep(-.33,.19,p.y));
  gl_FragColor=vec4(c,alpha*(1.-closing)*smoothstep(-.003,.026,separation()));
}`

export function firmament(group, u) {
  const sheet = grimoire()
  const mat = new T.ShaderMaterial({
    uniforms: { ...u, alphabet: { value: sheet } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `varying vec2 point;
    void main(){point=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: fragment,
  })
  const disc = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat)
  disc.name = 'Dark Flame · grimoire'
  disc.renderOrder = 2
  group.add(disc)
  mat.addEventListener('dispose', () => sheet.dispose())
  return {
    update(t, yaw, y, quiet) {
      const out = smooth(6.78, 7.58, t)
      const back = (1 - out) * (2.04 + 1.69 * smooth(3.63, 6.52, t))
      const r =
        (1.22 + 2.09 * smooth(2.46, 4.68, t) + 0.42 * smooth(4.86, 6.3, t) + 3.66 * out) *
        (1 - 0.084 * smooth(6.42, 6.79, t) * (1 - out)) *
        (1 - 0.29 * u.closing.value)
      disc.visible = t > 2.28 && t < 17.9
      disc.position.set(-back * Math.sin(yaw), y + 2.88 + 0.32 * out, -back * Math.cos(yaw))
      disc.rotation.set(-0.145 + 0.095 * out, yaw, 0, 'YXZ')
      disc.scale.setScalar(r)
      disc.updateMatrix()
      u.release.value = quiet ? 1 : out
    },
    node(v, i) {
      const a = (i * Math.PI) / 4
      return v.set(0.853 * Math.cos(a), 0, 0.853 * Math.sin(a)).applyMatrix4(disc.matrix)
    },
  }
}
