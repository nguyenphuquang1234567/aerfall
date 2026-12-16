import { Float32BufferAttribute } from 'three'
import { buffer, rng } from '../mesh'

import { marquetry } from './inlay'
// The seeds sit closer together near the source of the impact. Intersect
// their bisectors once on load to cut a mosaic out of one danger sector.
export function pavementShards() {
  const rand = rng(1642),
    coords = [],
    data = [],
    uv = [],
    sites = [],
    sector = [[0, 0.24]]
  const polar = (angle, r) => [Math.sin(angle) * r, Math.cos(angle) * r]
  for (let i = 0; i <= 18; i++) sector.push(polar(0.74 * (i / 9 - 1), 13.69))
  for (let i = 0; i < 32; i++) {
    const radius = 1.05 + 12.36 * ((i + rand()) / 32) ** 0.61
    sites.push(polar((((i * 0.61803399 + 0.09 * rand()) % 1) - 0.5) * 1.42, radius))
  }
  function trim(polygon, a, b) {
    const x = b[0] - a[0],
      z = b[1] - a[1],
      k = 0.5 * ((a[0] + b[0]) * x + (a[1] + b[1]) * z)
    const result = []
    let u = polygon.at(-1)
    let d = u[0] * x + u[1] * z - k
    for (const v of polygon) {
      const f = v[0] * x + v[1] * z - k
      if (d < 0 !== f < 0) {
        const t = d / (d - f)
        result.push([u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])])
      }
      if (f < 0) result.push(v)
      u = v
      d = f
    }
    return result
  }
  for (const seed of sites) {
    let polygon = sector
    for (const other of sites) if (other !== seed) polygon = trim(polygon, seed, other)
    const center = [0, 0],
      trait = rand()
    for (const p of polygon) {
      center[0] += p[0] / polygon.length
      center[1] += p[1] / polygon.length
    }
    function point(v, i) {
      const inset = i === 0 ? 0.947 : i === 1 ? 0.992 : 0.938
      const x = center[0] + inset * (v[0] - center[0])
      const z = center[1] + inset * (v[1] - center[1])
      const y = i === 0 ? 0.054 : i === 1 ? 0 : -0.39 - 0.26 * trait
      coords.push(x, y, z)
      data.push(center[0], center[1], trait, i)
      uv.push(x, z)
    }
    for (let j = 0; j < polygon.length; j++) {
      const a = polygon[j],
        b = polygon[(j + 1) % polygon.length]
      point(a, 0)
      point(b, 0)
      point(center, 0)
      for (let i = 0; i < 2; i++) {
        point(a, i)
        point(a, i + 1)
        point(b, i)
        point(b, i)
        point(a, i + 1)
        point(b, i + 1)
      }
    }
  }
  const geo = buffer(coords, null, uv)
  geo.setAttribute('hinge', new Float32BufferAttribute(data, 4))
  return geo
}
export const vaultAttributes = `
#ifdef VAULT
attribute vec4 hinge;
varying vec4 stone;
#endif
`

export const splitFloor = `
#ifdef VAULT
 // A hinged lift, a short ballistic fall and a staggered return.
 st=(instanceMatrix*vec4(position,1.)).xz;
 float radius=length(hinge.xy);
 float delay=.0128*radius+.064*hinge.z;
 float t=signal.z-delay;
 float roll=smoothstep(-.017,.139,t)*(1.-smoothstep(.16,.81+.26*hinge.z,t));
 float open=smoothstep(-.025,.097,t)*(1.-smoothstep(.43,1.20,t));
 float tilt=.66*(.28+hinge.z)*roll*signal.y;
 vec2 radial=hinge.xy/max(.001,radius);
 vec2 tangent=vec2(radial.y,-radial.x);
 vec2 arm=position.xz-hinge.xy;
 float flap=dot(arm,radial), ridge=dot(arm,tangent);
 p.y+=tilt*(.79+.29*flap+.33*ridge*(hinge.z-.42));
 p.xz=hinge.xy+radial*(.39*roll+flap*cos(tilt*.71))+tangent*(ridge+.31*(hinge.z-.5)*roll);
 p.xz=mix(p.xz,hinge.xy,open*(.061+.063*hinge.z));
 p.y+=.064*open;
 stone=vec4(hinge.z,hinge.w,roll,open);
#endif
`

export const vaultInk = `
#ifdef VAULT
${marquetry}
varying vec4 stone;
#endif
`
export const reflectedFire = `
#ifdef VAULT
 float age=s.z;
 float radial=length(st);
 float fire=smoothstep(-.02,.045,age-.0128*radial)*(1.-smoothstep(.34,1.38,age));
 vec2 location=world.xz+origin;
 float cover=1.;
 for(int i=0;i<3;i++)cover*=1.-smoothstep(-.21,-.042,distMark(location,shelters[i],bounds[i]));
 alpha*=cover;
 vec3 viewDir=normalize(cameraPosition-world+vec3(.00001));
 vec3 face=normalize(cross(dFdx(world),dFdy(world))+vec3(.00001));
 vec3 R=reflect(-viewDir,face);
 vec3 source=vec3(-origin.x,5.7,-origin.y)-world;
 float align=clamp(dot(R,normalize(source+vec3(.00001))),0.,1.);
 float reflected=pow(max(.0001,align),11.);
 float bevel=smoothstep(.03,.57,stone.y);
 float wall=smoothstep(.94,1.04,stone.y);
 float heat=fire*(.29+.38*stone.x+.34*stone.z);
 vec2 duv=(mat3(viewMatrix)*face).xy;
 vec3 gleam=texture2D(sceneColor,clamp(gl_FragCoord.xy/size+.029*duv*(1.-quiet),.001,.999)).rgb;
 vec2 tint=texture2D(grain,st*.082).rg;
 float pane=.5+.5*cos(6.*R.x+11.*R.y+stone.x*4.);
 vec3 glass=mix(vec3(.008,.003,.026),vec3(.103,.041,.133),.42*pane+.48*stone.x);
 float gilding=courtLines(st);
 c=glass*(.53+.57*tint.r)+min(vec3(.026,.012,.035),.029*gleam);
 c+=vec3(.17,.042,.093)*pane*pane*.49;
 c+=heat*(vec3(.13,.008,.004)+vec3(2.12,.52,.083)*reflected);
 c+=vec3(.55,.055,.013)*fire*exp(-abs(radial-2.5)*.52);
 c+=gilding*vec3(.73,.34,.129)*(.39+.34*heat);
 c=mix(c,vec3(.086,.034,.043)+vec3(1.62,.47,.056)*heat,bevel);
 c=mix(c,vec3(.006,.002,.019)+vec3(.12,.007,.003)*heat+vec3(1.84,.32,.027)*smoothstep(1.53,1.96,stone.y)*fire,wall);
 alpha*=smoothstep(.006,.09,gap);
#endif
`
