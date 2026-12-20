import * as T from 'three'
import { surface, TAU, sin, cos } from '../mesh.js'

// The ribs and this glass surface use the same waist, flip and splay.
// Keep the front transparent enough to read an enemy wind-up through it.
export function makeGlass(ink) {
  const body = surface(64, 48, (u, v) => {
    const h = v * 2 - 1,
      s = Math.abs(h)
    const angle = TAU * u
    const r = 0.049 + 0.92 * s * s * (2.36 - 1.36 * s)
    return [r * cos(angle), h, r * sin(angle)]
  })
  const opacity = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { ...ink.uniforms, opacity },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 tex;
      varying vec3 eye,n;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        tex=uv;eye=-p.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 tex;
      varying vec3 eye,n;
      uniform float age,opacity;
      uniform vec2 size;
      uniform sampler2D atlas,depthMap;
      float z(float v){return 10.8/max(.001,180.-179.94*v);}
      void main(){
        float gap=z(texture2D(depthMap,gl_FragCoord.xy/max(size,vec2(1.))).r)-z(gl_FragCoord.z);
        if(gap<=.0)discard;
        float h=abs(tex.y-.5)*2.;
        float facing=abs(dot(normalize(eye+vec3(1e-5)),normalize(n+vec3(1e-5))));
        float rim=1.-smoothstep(.05,.52,facing);
        float fleck=texture2D(atlas,vec2(tex.y-age*.24,tex.x*3.)).g;
        float band=abs(h-.886);
        float tick=abs(fract(tex.x*64.+.5)-.5);
        float braid=abs(h-.807-.045*cos(tex.x*100.531));
        float contact=1.-smoothstep(.012,.21,gap);
        float metal=max(1.-smoothstep(.006,.017,braid),
           max(1.-smoothstep(.008,.019,band),step(.9,h)*(1.-smoothstep(.032,.106,tick))));
        vec3 blue=mix(vec3(.023,.014,.103),vec3(.041,.41,.71),fleck*fleck);
        vec3 c=blue+vec3(.09,.78,.94)*(rim+contact);
        c=mix(c,vec3(2.23,1.17,.28),metal);
        float cover=.14+.45*rim+.25*fleck+.58*metal+.18*contact;
        gl_FragColor=vec4(c,opacity*min(1.,cover)*smoothstep(.0,.06,gap));
      }`,
  })
  const shell = ink.put(new T.Mesh(body, material), 'Hourglass', 19)
  return {
    pose(y, r, h, angle, tilt, amount) {
      shell.visible = true
      shell.position.set(0, y, 0)
      shell.rotation.set(0, angle, tilt, 'YXZ')
      shell.scale.set(r, h, r)
      opacity.value = amount
    },
    point(out, x, y, z) {
      out.set(x, y, z).applyQuaternion(shell.quaternion).add(shell.position)
    },
  }
}
