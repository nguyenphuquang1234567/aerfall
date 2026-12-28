import * as T from 'three'
import { sin, cos, TAU, buffer } from '../mesh'
import { art, gate } from './orbitArt'
import { smooth } from '../combat'

// Inclined elliptical tracks with a graduated scale and fixed brass knots.
// Each strip is a ribbon folded in world space, with its broad side canted
// toward the viewer. Long, fine arcs join the satellites across the sky.
function armillary(small) {
  const p = [],
    uv = [],
    idx = [],
    n = small ? 116 : 208
  function orbit(x, y, z, a, b, slope, turn, start, sweep, w, type) {
    for (let j = 0; j <= n; j++) {
      const v = j / n,
        t = start + sweep * v
      const d = (0.14 + 0.86 * Math.sqrt(Math.max(0, sin(Math.PI * v)))) * w * (type === 0 ? 1.77 : 1)
      for (const s of [-1, 1]) {
        const X = x + (a + d * s) * cos(t)
        const Y = y + (b + d * s) * sin(t)
        p.push(X * cos(slope) - Y * sin(slope), X * sin(slope) + Y * cos(slope), z + turn * sin(t))
        uv.push(v, type + 0.25 * s)
      }
      const k = p.length / 3 - 2
      if (j) idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  for (const side of [-1, 1]) {
    const a = side * 0.38
    orbit(0, 4, 0, 14.84, 3.44, a, 7.97, 0.44, TAU, 0.019, 0)
    orbit(0, 4, 0, 15.34, 3.56, a, 8.12, 0.44, TAU, 0.011, 0)
    orbit(0, 4, 0, 15.12, 3.5, a, 8, 0.44, TAU, 0.124, 1)
    orbit(0, 0, 0, 19, 18.8, side * 0.14, 2.2, 0, Math.PI, 0.021, 0)
    orbit(0, 0, 0, 21.2, 20, side * 0.27, -5.8, 0, Math.PI, 0.014, 0)
    orbit(0, -0.7, 0, 23, 9.63, side * 0.17, 3.71, -1.42, 6.18, 0.012, 0)
    orbit(side * 9.43, 0.89, 2.8, 4.62, 1.31, -side * 0.18, -2.91, 0, TAU, 0.027, 0)
  }
  return buffer(p, idx, uv)
}
const pen = `
varying vec3 world;
varying vec2 chapter;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 chapter=uv;
}`
const gilding = `
varying vec2 chapter;
uniform float gilt;
void main(){
 float gap=separation(); if(gap<=.0)discard;
 float phase=chapter.x;
 float shine=.5+.5*cos(54.*phase+2.9*age);
 float a=chapter.y>.5?filament(fract(192.*phase)-.5,.062):1.;
 a*=smoothstep(.0,.043,phase)*(1.-smoothstep(.957,1.,phase));
 float glint=pow(max(.0001,shine),14.);
 vec3 gold=mix(vec3(.71,.26,.097),vec3(2.72,1.63,.68),.24+.66*glint+.094*hit);
 gl_FragColor=vec4(gold,(chapter.y>.5?1.:.77)*a*gilt*smoothstep(.0,.12,gap)*sightline(world));
}`
export function skyMap(group, u, small) {
  const gilt = { value: 0 }
  const gears = art(group, 'Ecliptic', armillary(small), { ...u, gilt }, pen, gilding, -2, 0, false, true)
  return (a, f, c, quiet) => {
    const t = a.t
    const streak = gate(t, 3.74, 4.29, 4.87, 5.49)
    const rise = gate(t, 7.98, 8.2, 15.49, 16.82)
    const map = gate(t, 6.15, 6.28, 6.57, 7.11)
    const k = rise + streak + map
    gears.visible = k > 0.01
    if (!gears.visible) return
    const shrink = smooth(15.58, 16.76, t)
    gears.scale.setScalar(streak > 0 ? 0.36 : map > 0 ? 0.32 : 1.18 - 0.82 * shrink)
    gears.position.set(
      0,
      streak + map > 0
        ? u.altitude.value + 1
        : 4.94 - 2.7 * shrink - 5.41 * gate(t, 7.98, 8.079, 8.48, 9.46),
      streak + map > 0 ? -3.9 : -16.32 + 12 * shrink,
    )
    gears.rotation.set(-0.083 + 0.25 * shrink, 0, 0.08 * sin(t * 1.41) * (quiet ? 0.2 : 1))
    gilt.value =
      (0.37 * streak + 0.94 * map + rise * (0.49 + 0.45 * (1 - smooth(8.47, 8.85, t)))) *
      (quiet ? 0.64 : 1)
  }
}
