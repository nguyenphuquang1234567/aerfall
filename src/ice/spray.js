import * as T from 'three'
// Projected billboards are reserved for the soft spray, mist and highlights.
// The sculpted summons write depth and sample the opaque scene separately.
export function spray(root, pipe, u) {
  const max = pipe.touch ? 630 : 1840
  const geom = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2))
  const data = new Float32Array(max * 4),
    props = new Float32Array(max * 4)
  const centers = new T.InstancedBufferAttribute(data, 4),
    details = new T.InstancedBufferAttribute(props, 4)
  geom.setAttribute('centerSize', centers)
  geom.setAttribute('details', details)
  centers.setUsage(T.DynamicDrawUsage)
  details.setUsage(T.DynamicDrawUsage)
  const m = new T.Mesh(
    geom,
    new T.ShaderMaterial({
      uniforms: { ...u, depthMap: pipe.depth, size: pipe.size },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.AdditiveBlending,
      vertexShader: `
   attribute vec4 centerSize,details;
   varying vec4 attr;
   varying vec2 v;
   varying float z;
   void main(){
    attr=details;
    vec4 p=modelViewMatrix*vec4(centerSize.xyz,1.);
    float c=cos(attr.w),s=sin(attr.w);
    vec2 d=mat2(c,s,-s,c)*position.xy;
    v=position.xy;
    p.xy+=d*centerSize.w;
    z=-p.z;
    gl_Position=projectionMatrix*p;
   }`,
      fragmentShader: `
   uniform sampler2D depthMap,frost;uniform vec2 size;uniform float hour; uniform vec3 player;uniform mat4 projectionMatrix;
   varying vec2 v;varying vec4 attr; varying float z;
   void main(){
     float r=dot(v,v);
     if(r>1.)discard;
     float d=10.8/max(.001,180.-texture2D(depthMap,gl_FragCoord.xy/size).r*179.94);
     float fade=smoothstep(-.12,attr.x<.5?.65:.12,d-z)*smoothstep(.34,1.9,z);
     // Preserve the player silhouette when a burst surrounds their feet.
     vec4 pos=viewMatrix*vec4(player,1.);
     if(pos.z<-.1){
       vec2 p=(2.*gl_FragCoord.xy/size-1.)*(-pos.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
       float nearHero=length((p-pos.xy)*vec2(1.,.51));
       fade*=.12+.88*smoothstep(.27,.99,nearHero);
     }
     vec3 tint=mix(vec3(.23,.74,1.13),vec3(1.64,.48,.083),attr.y);
     float a;
     if(attr.x<.5){
       vec4 tex=texture2D(frost,v*.12+vec2(z*.023,attr.w-.025*hour));
       a=(.44+.47*tex.b+.24*tex.a)*exp(-3.*r)*(1.-r);
     }else if(attr.x<1.5){
       vec2 f=abs(v);
       a=pow(max(0.,1.-sqrt(r)),3.)+exp(-92.*f.x-4.*f.y)+exp(-92.*f.y-4.*f.x);
       tint+=.34;
     }else if(attr.x>2.5){
       vec2 p=abs(v);
       float slit=exp(-p.y*361.-p.x*3.5);
       float glint=exp(-p.x*217.-p.y*17.);
       a=(1.-r)*(1.27*slit+.77*glint+exp(-r*512.)+.22*exp(-r*56.));
       tint=vec3(.67,1.22,1.72);
     }else{
       a=pow(1.-r,3.)+.21*exp(-39.*r);
       tint+=.17;
     }
     gl_FragColor=vec4(tint,fade*attr.z*a);
   }`,
    }),
  )
  m.frustumCulled = false
  m.name = 'Mirror Sea · suspended frost'
  root.add(m)
  let count = 0
  function put(x, y, z, r, type, gold, power, rot = 0) {
    if (count >= max || r < 0.0005 || power < 0.001) return
    const k = count++ * 4
    data[k] = x
    data[k + 1] = y
    data[k + 2] = z
    data[k + 3] = r
    props[k] = type
    props[k + 1] = gold
    props[k + 2] = power
    props[k + 3] = rot
  }
  return {
    put,
    end() {
      geom.instanceCount = count
      centers.needsUpdate = details.needsUpdate = true
      count = 0
    },
  }
}
