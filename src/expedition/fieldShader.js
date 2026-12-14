import * as T from 'three'

// Reuse the resolved world depth after the opaque scene. The effects target has
// no depth attachment of its own, so always reject fragments behind heroes or terrain.
export const fieldDepth = `
 uniform sampler2D depthMap;
 uniform vec2 size;
 float distanceZ(float z){return 10.8/max(.0001,180.-179.94*z);}
 float clearance(){
   float depth=texture2D(depthMap,gl_FragCoord.xy/max(vec2(1.),size)).r;
   return distanceZ(depth)-distanceZ(gl_FragCoord.z);
 }`
export function depthUniforms(pipe) {
  return { depthMap: pipe.depth, size: pipe.size }
}

// Tileable curl field in RG, cloud density in B and narrow ridges in A.
// All attack families share this single startup bake, including mobile.
export function turbulence() {
  const n = 192,
    data = new Uint8Array(n * n * 4)
  const { sin, cos, PI, round, abs } = Math
  let i = 0
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = (2 * PI * x) / n,
        b = (2 * PI * y) / n
      const s = sin(3 * a + 1.3 * cos(2 * b)),
        c = cos(2 * b - 1.2 * sin(3 * a))
      const v =
        0.52 * sin(5 * b + 2 * s + cos(2 * a)) +
        0.28 * cos(7 * a + 2.7 * c + sin(8 * b)) +
        0.14 * sin(14 * b + 3 * s + 2 * c) +
        0.06 * cos(32 * a + 5 * s)
      data[i++] = round(127.5 + 127.5 * c)
      data[i++] = round(127.5 - 127.5 * s)
      data[i++] = round(127.5 + 127.5 * v)
      data[i++] = round(255 * (1 - abs(v)) ** 5)
    }
  const tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export const drift = `
 uniform sampler2D turbulence;
 vec2 flow(vec2 coord,float elapsed){
   vec2 curl=(texture2D(turbulence,coord).rg-.5)*.39;
   float a=fract(elapsed),b=fract(elapsed+.5);
   return mix(texture2D(turbulence,coord+a*curl).ba,
     texture2D(turbulence,coord+b*curl).ba,abs(2.*a-1.));
 }`
