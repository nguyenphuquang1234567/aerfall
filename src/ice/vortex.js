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

// A flared, travelling column. The crown trails the contact patch, and
// the folds turn both inside and outside the mean radius. A second skin
// breaks into windblown streamers beyond the edge of the dense cloud.
const column = `
  uniform sampler2D cloud;
  uniform float turn, outer;
  uniform vec4 shape;
  uniform vec2 lag;
  varying vec4 flow;
  varying float side;
  const float tau=6.2831853;
  void main(){
    float h=uv.y, a=tau*uv.x;
    float rise=shape.x, burst=shape.w;
    float phase=turn*(1.-.19*h);
    vec2 v=vec2(uv.x-phase, h*3.41-uv.x+.21*turn);
    vec3 gust=texture2D(cloud,v*vec2(2.,1.)).rgb-.5;
    float ridge=sin(tau*(v.y+.19*gust.x));
    float wide=sin(3.*a-16.*h-4.1*turn);
    float flare=exp(-12.*h);
    float radius=1.44+1.36*h+3.12*h*h*h*h+.87*flare;
    radius*=1.+.1*ridge+.065*wide+.18*gust.z;
    radius*=1.+outer*(.16+.066*wide+.27*gust.y);
    radius*=shape.y*(.28+.72*rise)+burst*(.76+.45*gust.y);
    float y=h*(10.78+.53*wide+1.14*gust.y+outer*gust.z);
    y+=.37*h*ridge;
    y*=.16+.84*rise;
    y+=burst*(1.9+gust.x*2.7);
    vec2 axis=lag*h*(.52+.48*h)+(.12+.36*h)*vec2(sin(7.*h+3.6*turn),cos(9.*h-4.*turn));
    vec2 p=axis+radius*vec2(sin(a),cos(a));
    vec4 view=modelViewMatrix*vec4(p.x,y,p.y,1.);
    vec3 normal=mat3(modelViewMatrix)*vec3(sin(a),-.17-.73*h*h,cos(a));
    side=abs(dot(normalize(view.xyz+vec3(1.e-5)),normal));
    flow=vec4(uv, -view.z,y);
    gl_Position=projectionMatrix*view;
  }
`

// Both materials render in the effects pass. Soften them against the
// opaque depth and open a window in the foreground wall for both actors.
const veil = `
  uniform sampler2D cloud,depthMap;
  uniform vec2 size;
  uniform vec3 face,player;
  uniform mat4 projectionMatrix;
  uniform float turn;
  float clearActor(vec3 centre,vec2 radius,vec2 uv,float z){
    vec3 p=(viewMatrix*vec4(centre,1.)).xyz;
    if(p.z>-.05 || z > -p.z+.7)return 1.;
    vec2 ray=(2.*uv-1.)*(-p.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    return smoothstep(.22,1.,length((ray-p.xy)/radius));
  }
  float coverage(vec2 uv,float z){
    float gap=10.8/max(.001,180.-texture2D(depthMap,uv).r*179.94)-z;
    float soft=smoothstep(-.015,.46,gap)*smoothstep(.26,1.72,z);
    float hero=clearActor(player,vec2(1.18,2.05),uv,z);
    float queen=clearActor(face-vec3(0.,.48,0.),vec2(1.48,1.99),uv,z);
    return soft*(.04+.96*hero)*(.11+.89*queen);
  }
`
const wind =
  veil +
  `
  uniform float outer;
  uniform vec4 shape;
  varying vec4 flow;
  varying float side;
  const float tau=6.2831853;
  void main(){
    vec2 screen=gl_FragCoord.xy/size;
    float fade=coverage(screen,flow.z);
    // Feather the real silhouette of folded sections as well as the
    // nominal cone. A fold can face sideways even when the cone faces us.
    float slope=length(vec2(dFdx(flow.z),dFdy(flow.z)))*size.y/max(1.,flow.z);
    fade*=1.-smoothstep(2.4,11.,slope);
    if(fade<.003)discard;
    float x=flow.x,h=flow.y;
    float time=turn*(1.-.19*h);
    float helix=h*3.41-x+.21*turn;
    vec2 uv=vec2(2.*(x-time),helix);
    vec4 field=texture2D(cloud,uv+outer*.57);
    float fold=helix+.24*(field.r-.5)+.051*sin(12.56637*x-8.*h-1.31*turn);
    vec2 dir=(field.gb-.5)*vec2(.27,.14);
    vec2 q=vec2(x-time*.83,fold*2.-time*.21+outer);
    float cycle=fract(.84*turn);
    vec4 frostWind=mix(texture2D(cloud,q+dir*cycle),texture2D(cloud,q+dir*fract(cycle+.5)),abs(2.*cycle-1.));
    vec4 fine=texture2D(cloud,vec2(3.*x-4.3*time,fold*4.+field.b*.39)+dir);
    float high=1.-smoothstep(.69,.98,h+.16*(field.b-.5)+.09*(fine.g-.5));
    float wisps=frostWind.r*.54+field.g*.36+fine.b*.23-.065;
    float wave=.5+.5*cos(tau*(fold+.12*(frostWind.b-.5)+.027*(fine.r-.5)));
    float crest=smoothstep(.37,1.14,wave+.36*(wisps-.48));
    float plume=smoothstep(.29,.77,.56*wisps+.31*field.b+.17*fine.g+.11*crest);
    float line=exp(-16.*abs(fract(fold+.038*fine.g-.071*field.a+.55)-.5));
    float streak=smoothstep(.37,.84,frostWind.a*.57+fine.g*.43+.13*wave);
    float body=.13+.48*plume+.34*crest;
    float peel=smoothstep(.39,.79,.47*field.r+.33*frostWind.g+.18*fine.r+.21*wave);
    float alpha=mix(.41+body*.61,peel*(.09+.58*crest+.18*streak),outer);
    alpha*=smoothstep(.02,.52,side+.29*(field.r-.5)+.31*(fine.g-.5));
    alpha*=mix(1.,.63,outer);
    alpha*=smoothstep(.1,.39,shape.x+wisps*.37-h*.14);
    alpha*=high*smoothstep(.0,.085,h)*shape.z;
    float fracture=smoothstep(.14,.85,shape.w+.53*(fine.b-.45)+.41*(field.g-.5));
    alpha*=1.-fracture;
    vec3 shadow=vec3(.003,.023,.128);
    vec3 blue=vec3(.014,.226,.701);
    vec3 ice=vec3(.102,.493,1.12);
    vec3 pearl=vec3(.78,1.15,1.48);
    vec3 col=mix(shadow,blue,.38*body+.61*plume+.16*field.a);
    col=mix(col,ice,clamp(crest*(.21+.69*plume)+.14*streak+.22*outer,0.,1.));
    col=mix(col,pearl,.75*line*plume+.24*streak*crest+.19*outer);
    float swash=pow(max(.0001,crest),3.)*smoothstep(.45,.86,wisps+.21*fine.r);
    col+=pearl*swash*(.23+.34*streak)+ice*(.38*shape.w+.05*high*field.b);
    float arc=exp(-abs(fract(fold*2.+field.a*.16+.11*fine.r)-.5)*21.);
    col+=ice*arc*(.17+.31*streak);
    col*=.68+.24*plume;
    gl_FragColor=vec4(col,clamp(alpha*fade,0.,.94));
  }
`

// Tapered billows thrown off the main wall, from the wrist spirals
// through to the last unraveling stream of snow. One dynamic batch.
const streamer =
  veil +
  `
  varying vec4 thread;
  varying float depth;
  void main(){
    vec2 uv=gl_FragCoord.xy/size;
    float alpha=coverage(uv,depth);
    vec2 st=vec2(thread.x*.63-.48*turn,thread.y*.34)+thread.w;
    vec4 a=texture2D(cloud,st);
    vec4 b=texture2D(cloud,st*vec2(2.1,1.8)+a.rg*.27-.14*turn);
    float v=abs(thread.y+.31*(a.r-.5)+.2*(b.g-.5));
    float edge=1.-smoothstep(.0,.93,v+.31*(a.b-.5));
    float streak=exp(-v*9.)+.43*exp(-abs(v-.37-.15*b.b)*23.);
    float lit=.24*a.b+.33*b.r+.54*edge+.41*streak;
    vec3 c=mix(vec3(.053,.25,.55),vec3(.74,1.09,1.44),smoothstep(.32,1.21,lit));
    gl_FragColor=vec4(c,clamp((edge*(.23+.47*b.r)+streak*.28)*thread.z*alpha,0.,.94));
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
  function fabric(vertexShader, fragmentShader, outer = 0) {
    const mat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...uniforms, outer: { value: outer } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
    mat.forceSinglePass = vertexShader !== column || outer === 1
    return mat
  }
  const skin = new T.PlaneGeometry(1, 1, small ? 48 : 92, small ? 56 : 108)
  const wall = exhibit(ctx, 'Tornado · snow wall', skin, fabric(column, wind))
  const spray = exhibit(ctx, 'Tornado · spindrift', skin, fabric(column, wind, 1))
  wall.renderOrder = -4
  spray.renderOrder = -3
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
    attribute vec4 strand;
    varying vec4 thread;
    varying float depth;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      depth=-v.z;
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
      wall.visible = spray.visible = ribbons.visible = false
    },
    draw(x, z, turn, dx, dz, rise, radius, alpha, burst) {
      uniforms.turn.value = turn
      uniforms.lag.value.set(dx, dz)
      uniforms.shape.value.set(rise, radius, alpha, burst)
      wall.visible = alpha > 0.002
      spray.visible = wall.visible && !small
      wall.position.set(x, 0, z)
      spray.position.copy(wall.position)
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
