import * as T from 'three'
import { rng } from '../mesh'
import { exhibit } from './enamel'

// One periodic tile. Octaves keep their own phase on the windings, so
// the large billows can shear past the finer snow without a seam.
function billows(size) {
  const roll = rng(4928),
    pixels = new Uint8Array(size * size * 4)
  for (let c = 0; c < 4; c++) {
    const sum = new Float32Array(size * size)
    for (let n = c === 3 ? 12 : 4, amp = 0.62; n <= size; n *= 2, amp *= 0.53) {
      const grid = Float32Array.from({ length: n * n }, () => roll() - 0.5)
      for (let j = 0; j < size; j++) {
        const v = (j * n) / size,
          y = Math.floor(v),
          r = v - y,
          b = r * r * (3 - 2 * r)
        const row = y * n,
          next = ((y + 1) % n) * n
        for (let i = 0; i < size; i++) {
          const u = (i * n) / size,
            x = Math.floor(u),
            d = u - x,
            a = d * d * (3 - 2 * d)
          const k = (x + 1) % n
          sum[j * size + i] +=
            amp *
            ((1 - b) * ((1 - a) * grid[row + x] + a * grid[row + k]) +
              b * ((1 - a) * grid[next + x] + a * grid[next + k]))
        }
      }
    }
    for (let i = 0; i < sum.length; i++)
      pixels[4 * i + c] = Math.min(255, Math.max(0, 128 + 313 * sum[i]))
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Trace the snow inside a leaning, flared volume. The bounds sway with
// the eye, but the plume inside them bends and lags more at its crown.
const column = `
  uniform vec4 shape;
  uniform vec2 lag;
  varying vec3 eye,point;
  varying vec4 span;
  void main(){
    float h=position.y+.5;
    float rise=.19+.81*shape.x;
    float scale=shape.y+shape.w*1.15;
    span=vec4(3.96*scale, 9.03*scale, 13.2*rise, 1.6*shape.w);
    vec2 p=position.xz*(2.*mix(span.x,span.y,h))+lag*h;
    point=vec3(p.x,h*span.z+span.w,p.y);
    eye=cameraPosition-modelMatrix[3].xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
  }
`

// Keep the dense back wall visible through the centre of the storm.
// Only thin snow between the camera and an actor can veil a silhouette.
const veil = `
  uniform sampler2D cloud,depthMap;
  uniform vec2 size;
  uniform vec3 face,player;
  uniform mat4 projectionMatrix;
  uniform float turn,play;
  float clearActor(vec3 centre,vec2 radius,vec2 uv,float z){
    vec3 p=(viewMatrix*vec4(centre,1.)).xyz;
    if(p.z>-.05)return 1.;
    vec2 ray=(2.*uv-1.)*(-p.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    return mix(smoothstep(.18,1.,length((ray-p.xy)/radius)),1.,smoothstep(-.2,.87,z+p.z));
  }
  float maskActors(vec2 uv,float z){
    float hero=clearActor(player,vec2(1.14,1.96),uv,z);
    float queen=clearActor(face-vec3(0.,.69,0.),vec2(1.07,1.88),uv,z);
    return (.04+.96*hero)*(.08+.92*queen);
  }
  float depthAt(vec2 uv){
    return 10.8/max(.001,180.-texture2D(depthMap,uv).r*179.94);
  }
  float coverage(vec2 uv,float z){
    return smoothstep(-.015,.42,depthAt(uv)-z)*smoothstep(.26,1.72,z)*maskActors(uv,z);
  }
`

const wind =
  veil +
  `
  uniform vec2 lag;
  uniform vec4 shape;
  varying vec3 eye,point;
  varying vec4 span;
  const float tau=6.2831853;
  void main(){
    vec2 uv=gl_FragCoord.xy/size;
    vec3 ray=normalize(point-eye+vec3(.000001));
    float ratio=length(point-eye)*gl_FragCoord.w;
    float limit=depthAt(uv)*ratio;
    // Clip to the lids and the lake, then to the flaring circular section.
    float idy=(ray.y<0.?-1.:1.)/max(.000001,abs(ray.y));
    vec2 caps=(vec2(span.w-eye.y)+vec2(0.,span.z))*idy;
    float low=max(.18,min(caps.x,caps.y)), high=min(limit,max(caps.x,caps.y));
    float bottom=(eye.y-span.w)/span.z, slope=ray.y/span.z;
    vec2 o=eye.xz-lag*bottom, d=ray.xz-lag*slope;
    float r0=mix(span.x,span.y,bottom),dr=(span.y-span.x)*slope;
    float A=dot(d,d)-dr*dr;
    float B=dot(o,d)-r0*dr;
    float C=dot(o,o)-r0*r0;
    // Rays steeper than the wall itself can run through the entire
    // height of the column. Their lid interval is already bounded.
    if(A>.00001){
      float delta=B*B-A*C;
      if(delta<=0.)discard;
      float chord=sqrt(delta);
      low=max(low,(-B-chord)/A);
      high=min(high,(-B+chord)/A);
    }
    if(high<=low)discard;
    float scale=shape.y+shape.w*1.15;
    float stepSize=(high-low)/float(STEPS);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float t=low+stepSize*(.21+.58*jitter);
    float transmit=1., moment=0.;
    vec3 scatter=vec3(0.);
    float cycle=fract(turn*.59);
    float breakup=shape.w;
    float hero=clearActor(player,vec2(1.17,2.05),uv,0.);
    float queen=clearActor(face-vec3(0.,.69,0.),vec2(1.07,1.88),uv,0.);
    float queenZ=-(viewMatrix*vec4(face,1.)).z*ratio;
    float heroZ=-(viewMatrix*vec4(player,1.)).z*ratio;
    for(int i=0;i<STEPS;i++,t+=stepSize){
      vec3 p=eye+ray*t;
      float h=clamp((p.y-span.w)/span.z,0.,1.);
      vec2 wobble=vec2(sin(h*6.1-turn*3.7),cos(h*8.3-turn*4.3));
      vec2 q=(p.xz-lag*h*(.54+.46*h))/scale-(.08+.48*h)*wobble;
      float r=length(q);
      float base=exp(-h*14.);
      float radius=1.99+.66*base+1.19*h+2.83*h*h*h;
      float radial=r/radius;
      if(radial>1.47)continue;
      // Four interleaved snow fronts climb the funnel. Use integer
      // windings in azimuth so every octave crosses the back seam.
      float x=atan(q.x+.00001,q.y+.00001)/tau;
      // Filter fast changes of phase at the grazing edge of the wall.
      float across=abs(dot(q.yx*vec2(1.,-1.),d))/(scale*max(.21,r*r));
      float blur=smoothstep(.052,.23,stepSize*across);
      float sweep=turn*(.84-.13*h);
      float pitch=h*(7.26-1.57*h)+.063*sin(6.*x*tau+4.4*h-4.8*turn);
      float a=pitch-4.*x+1.18*turn+.09*sin(12.*h-3.*turn);
      vec2 flow=vec2(2.*(x-sweep)+.076*r,a*.5+.079*r);
      vec4 mass=textureLod(cloud,flow+vec2(.021*turn,.035*h),.8+1.5*blur);
      float fold=a+.225*(mass.r-.5)+.15*(mass.g-.5)+.039*r;
      vec2 drift=(mass.gb-.5)*vec2(.33,.15);
      vec2 st=vec2(2.*(x-sweep)+.17*h,fold+.092*r);
      vec4 curl=mix(textureLod(cloud,st+cycle*drift,1.+blur),
                    textureLod(cloud,st+fract(cycle+.5)*drift,1.+blur),abs(2.*cycle-1.));
      vec4 fine=textureLod(cloud,vec2(4.*(x-sweep),fold*1.75+.09*r)+curl.rg*.37+drift,.5+1.7*blur);
      float fleck=.54*curl.g+.31*mass.a+.15*fine.r;
      float ridge=.5+.5*cos(tau*(fold+.15*curl.b+.057*fine.b));
      float bank=smoothstep(.12,1.04,ridge+.56*(fleck-.5));
      float lace=1.-smoothstep(.017,.15+.12*blur,abs(fract(fold+.24*mass.a+.28*curl.g+.98)-.5));
      float lip=(1.-.53*blur)*(1.-smoothstep(.017,.195+.108*blur,
        abs(fract(fold+.083*curl.g+.047*fine.b+.52)-.5)));
      float frost=smoothstep(.32,.87,.45*mass.b+.38*curl.r+.21*fine.a+.12*bank);
      float edge=radial+.34*(.5-mass.g)+.26*(.5-curl.r)+.17*(.5-fine.g)-.114*bank-.05*lip;
      float tail=h+.21*(.5-mass.b)+.074*(.5-curl.r)+.06*(1.-bank);
      float cap=(1.-smoothstep(.66,.97,tail))*smoothstep(0.,.026,h);
      float body=1.-smoothstep(.64,1.07,edge);
      float shredded=1.-smoothstep(.86,1.24,edge);
      float core=smoothstep(.18,.85,radial);
      float wisps=frost*shredded*smoothstep(.35,.76,fleck+.11*ridge);
      float density=body*(.82+1.19*bank+.61*frost)+wisps*.71+shredded*lip*.76;
      density*=cap*(.57+.43*core)*smoothstep(.35,1.9,t)*smoothstep(0.,.49,limit-t);
      density*=1.-smoothstep(.07,.82,breakup+.53*(.5-curl.g)+.37*(.5-mass.b));
      density*=1.-smoothstep(1.12,1.47,radial);
      density*=1.-smoothstep(.86,1.,h);
      // Shape two soft sight lines, leaving the far side fully lit.
      density*=mix(.017+.983*queen,1.,smoothstep(-.18,1.21,t-queenZ));
      density*=mix(.003+.997*hero,1.,smoothstep(-.07,.65,t-heroZ));
      if(density<.003)continue;
      // Light travels up the transparent blue waist. Powder on the
      // outward fold catches a separate, colder, grazing highlight.
      float sky=clamp(.54+.21*wobble.x-.21*q.x/max(.25,r)+.34*(mass.r-.42),.05,1.);
      float sun=clamp(.10+.55*frost+.26*bank+.18*sky+.23*(curl.g-.55),0.,1.);
      vec3 c=mix(vec3(.008,.019,.069),vec3(.013,.122,.49),sun);
      c+=vec3(.009,.174,.27)*(1.-.85*h)*(.45+.51*core);
      float foam=smoothstep(.39,1.09,bank*.44+frost*.18+lip*.46+.52*(fleck-.47));
      c+=vec3(.26,.31,.34)*foam*(.21+.56*sky);
      c+=vec3(.12,.18,.24)*wisps*core;
      c+=vec3(.49,.56,.59)*lip*lip*(.33+.75*frost)*(.53+.41*sky);
      c+=vec3(.097,.24,.31)*lace*(.28+.72*sky)*frost;
      c+=vec3(.007,.13,.19)*core*bank*(1.-h);
      c*=.70+.52*fine.g+.09*curl.r;
      c+=vec3(.21,.31,.48)*smoothstep(.45,.92,mass.b*curl.g+.36*fine.a);
      c+=vec3(.062,.12,.16)*base+breakup*vec3(.26,.36,.73);
      float alpha=1.-exp(-density*stepSize*1.23);
      scatter+=c*(transmit*alpha);
      moment+=t*transmit*alpha;
      transmit*=1.-alpha;
      if(transmit<.018)break;
    }
    float alpha=1.-transmit;
    if(alpha<.005)discard;
    float z=moment/(alpha*ratio);
    // Use the weighted depth of the powder to composite with ice blades.
    // Once the surface freezes, the remaining powder is behind
    // the outer facets. Keep the cloud from cutting across the bevels.
    z+=2.64*(smoothstep(10.08,10.72,play)-smoothstep(11.54,11.93,play));
    gl_FragDepth=clamp((180.-10.8/max(.06,z))/179.94,0.,1.);
    vec3 color=scatter/alpha;
    gl_FragColor=vec4(color,alpha*shape.z);
  }
`

// Tapered billows thrown off the main wall, from the wrist spirals
// through to the last unraveling stream of snow. One dynamic batch.
const streamer =
  veil +
  `
  varying vec4 thread;
  varying float depth,front;
  void main(){
    vec2 uv=gl_FragCoord.xy/size;
    float alpha=coverage(uv,depth);
    float pickup=1.-step(0.,thread.w);
    float u=thread.x;
    vec2 st=vec2(u*(1.08+.19*pickup)-.76*turn,thread.y*.41+.23*u)+abs(thread.w);
    vec4 a=texture2D(cloud,st);
    vec4 b=texture2D(cloud,st*vec2(2.3,1.7)+a.gb*.31-vec2(.29,.09)*turn);
    float s=thread.y+.36*(a.r-.5)+.173*(b.b-.5);
    vec4 g=texture2D(cloud,vec2(u*2.4-turn*2.31,s*1.3+b.r*.28)+thread.w);
    float lane=abs(s+.15*(g.r-.5));
    float crest=exp(-lane*7.);
    float edge=1.-smoothstep(.05,.89,lane+.36*(a.b-.5)+.27*(b.a-.5));
    float filigree=exp(-abs(s+.37+.27*(b.g-.5))*34.)+.5*exp(-abs(s-.32-.18*g.b)*27.);
    float ice=smoothstep(.28,.94,.42*a.b+.34*b.r+.23*g.a+.23*edge);
    float erosion=smoothstep(.28,.82,.33*a.r+.41*b.g+.24*g.r+.24*edge);
    float wisp=(.64*edge+.32*filigree+.24*crest)*erosion;
    float glitter=pow(max(.0001,g.a),5.)*a.g;
    vec3 c=mix(vec3(.026,.19,.48),vec3(.53,.75,1.08),ice);
    c+=vec3(.36,.59,.67)*(filigree*.41+crest*.77+glitter);
    if(pickup>.5){
      c=mix(vec3(.019,.43,.85),vec3(.41,1.,1.36),ice*.57+crest*.46);
      c+=vec3(.76,.91,1.23)*(crest+.28*filigree+glitter);
      wisp=(wisp+.37*crest+.09*edge)*(.19+.92*smoothstep(.24,.82,.6*b.g+.4*g.r));
    }else{
      // Fade the back-facing side before each strip rolls edge-on.
      float slope=length(vec2(dFdx(depth),dFdy(depth)))*size.y/max(1.,depth);
      wisp*=(1.-smoothstep(1.2,5.,slope))*smoothstep(-.15,.58,front);
      wisp*=.79+.41*smoothstep(.14,.77,a.a+b.g-.57);
    }
    // Dissolve all the way to zero before the four sides of the strip.
    float fade=(1.-smoothstep(.59,1.,abs(thread.y)))*smoothstep(0.,.09,u);
    gl_FragColor=vec4(c,clamp(wisp*thread.z*alpha*fade,0.,.91));
  }
`
export function vortex(ctx) {
  const { pipe, boss } = ctx
  const small = pipe.touch,
    cloud = billows(small ? 128 : 256)
  const uniforms = {
    ...ctx.u,
    cloud: { value: cloud },
    size: pipe.size,
    depthMap: pipe.depth,
    face: { value: boss.face },
    turn: { value: 0 },
    lag: { value: new T.Vector2() },
    shape: { value: new T.Vector4() },
  }
  function fabric(vertexShader, fragmentShader) {
    const mat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      defines: { STEPS: small ? 17 : 38 },
      transparent: true,
      depthWrite: false,
      side: vertexShader === column ? T.BackSide : T.DoubleSide,
    })
    mat.forceSinglePass = true
    return mat
  }
  const wall = exhibit(ctx, 'Tornado · snow wall', new T.BoxGeometry(), fabric(column, wind))
  wall.renderOrder = -4
  const segments = small ? 46 : 90
  const count = 22
  const geometry = new T.BufferGeometry()
  const n = 2 * (segments + 1) * count
  const position = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)
  const thread = new T.BufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage)
  const index = []
  for (let j = 0; j < count; j++)
    for (let i = 0; i < segments; i++) {
      const k = (j * (segments + 1) + i) * 2
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  geometry.setAttribute('position', position)
  geometry.setAttribute('strand', thread)
  geometry.setIndex(index)
  const ribbons = exhibit(
    ctx,
    'Tornado · wind trails',
    geometry,
    fabric(
      `
    uniform vec2 lag;
    attribute vec4 strand;
    varying vec4 thread;
    varying float depth,front;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      depth=-v.z;
      vec3 pos=(modelMatrix*vec4(position,1.)).xyz;
      vec2 radial=pos.xz-lag*clamp(pos.y/13.2,0.,1.);
      front=dot(normalize(radial+vec2(.00001)),normalize(cameraPosition.xz+vec2(.00001)));
      thread=strand;
      gl_Position=projectionMatrix*v;
    }
  `,
      streamer,
    ),
  )
  ribbons.renderOrder = -2
  let strips = 0
  return {
    cloud,
    segments,
    reset() {
      strips = 0
      wall.visible = ribbons.visible = false
    },
    draw(x, z, turn, dx, dz, rise, radius, alpha, burst) {
      uniforms.turn.value = turn
      uniforms.lag.value.set(dx, dz)
      uniforms.shape.value.set(rise, radius, alpha, burst)
      wall.visible = alpha > 0.002
      wall.position.set(x, 0, z)
    },
    point(i, u, x, y, z, dx, dy, dz, life, seed) {
      const k = 2 * (strips * (segments + 1) + i)
      position.setXYZ(k, x - dx, y - dy, z - dz)
      position.setXYZ(k + 1, x + dx, y + dy, z + dz)
      thread.setXYZW(k, u, -1, life, seed)
      thread.setXYZW(k + 1, u, 1, life, seed)
      if (i === segments) strips++
    },
    flush() {
      if (!strips) return
      ribbons.visible = true
      geometry.setDrawRange(0, 6 * segments * strips)
      position.needsUpdate = thread.needsUpdate = true
    },
    dispose() {
      cloud.dispose()
    },
  }
}
