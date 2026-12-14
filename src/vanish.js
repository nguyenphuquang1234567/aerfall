import * as T from 'three'

// A sweep in bind space keeps the broken edge attached while a limb is still
// moving. Clip the same fragments in the shadow map so no silhouette lingers.
export function vanish(model, color, sweep = null) {
  const amount = { value: 0 },
    edge = { value: new T.Color(color) }
  model.traverse((m) => {
    if (!m.isMesh || !m.material.isMeshLambertMaterial) return
    const geo = m.geometry
    if (!geo.boundingBox) geo.computeBoundingBox()
    const box = geo.boundingBox,
      span = Math.max(0.001, box.max.y - box.min.y)
    const domain = { value: new T.Vector2(box.min.y, 1 / span) }
    function inject(mat, shadow) {
      const old = mat.onBeforeCompile,
        signature = mat.customProgramCacheKey()
      mat.customProgramCacheKey = () => signature + 'ash' + shadow + (sweep ? 'down' : '')
      mat.onBeforeCompile = (s, r) => {
        old.call(mat, s, r)
        Object.assign(s.uniforms, { amount, edgeTint: edge, domain })
        s.vertexShader =
          'varying vec3 ashPoint;uniform vec2 domain;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n ashPoint=(position-vec3(0.,domain.x,0.))*domain.y;',
          )
        if (sweep) {
          // Read the skinned height after the legs fold. Keep the underside
          // and its shadow intact while the top breaks up.
          s.uniforms.ashPlane = { value: sweep }
          s.vertexShader =
            'varying float ashDepth; uniform vec4 ashPlane;\n' +
            s.vertexShader.replace(
              '#include <skinning_vertex>',
              '#include <skinning_vertex>\n ashDepth=dot(ashPlane,vec4(transformed,1.));',
            )
        }
        s.fragmentShader =
          (sweep ? 'varying float ashDepth;\n' : '') +
          `varying vec3 ashPoint;uniform float amount;uniform vec3 edgeTint;
        float ashHash(vec3 p){
          p=fract(p*.1031);
          p+=dot(p,p.yzx+33.33);
          return fract((p.x+p.y)*p.z);
        }
        float ashNoise(vec3 p){
          vec3 f=fract(p); f=f*f*(3.-2.*f);
          vec3 i=floor(p);
          vec3 x=vec3(1.,0.,0.),y=x.yxz,z=x.yzx;
          return mix(mix(mix(ashHash(i),ashHash(i+x),f.x),mix(ashHash(i+y),ashHash(i+x+y),f.x),f.y),
                     mix(mix(ashHash(i+z),ashHash(i+x+z),f.x),mix(ashHash(i+y+z),ashHash(i+x+y+z),f.x),f.y),f.z);
        }
        ` +
          s.fragmentShader.replace(
            'void main() {',
            `void main() {
          float burn=1.;
          if(amount>0.){
            float ash=ashNoise(ashPoint*9.)*.67+ashNoise(ashPoint*31.)*.33;
            burn=${sweep ? '.81*clamp(ashDepth,0.,1.)+.19*ash' : '.61*ashPoint.y+.39*ash'}-1.13*amount+.056;
            if(burn<0.)discard;
          }
        `,
          )
        if (!shadow)
          s.fragmentShader = s.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
           outgoingLight=mix(outgoingLight,edgeTint*2.6+vec3(.26,.15,.12),1.-smoothstep(.007,.086,burn));
           #include <opaque_fragment>`,
          )
      }
    }
    inject(m.material, false)
    m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
    inject(m.customDepthMaterial, true)
  })
  return amount
}
