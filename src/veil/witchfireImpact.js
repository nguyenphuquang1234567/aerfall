import { PlaneGeometry, TetrahedronGeometry } from 'three'
import { clamp, smooth } from '../combat'
import { rng } from '../mesh'

const { sin, cos, PI, exp } = Math
const tau = 2 * PI

// One decal per projectile, sized directly from the collision footprint.
// The narrow bright line stays fixed. Only the inner fuse contracts.
function ground(layer) {
  return layer(
    'blast sites',
    12,
    new PlaneGeometry(2, 2),
    `
    coord*=1.35;
    world.xz+=coord*at.w;
  `,
    `
  void main(){
    float age=state.x,k=state.y,p=state.z;
    float r=length(coord);
    float edge=1.-smoothstep(13.62,13.73,length(world.xz+origin));
    float gap=separation();
    if(edge<=.001||gap<-.003)discard;
    float d=1.-r;
    float a=atan(coord.y,coord.x+.00001);
    float beat=smoothstep(-.26,-.06,age);
    vec2 e=ink(coord*.51+vec2(k,0.),.29*age);
    vec3 col; float cover;
    if(age<0.){
      float line=filament(d,.018);
      float fuse=filament(r-max(.0,1.-p),.011);
      float tooth=abs(fract(a*1.90986+.5)-.5);
      float teeth=filament(d-.094+.23*tooth,.014)*smoothstep(.3,.46,tooth);
      float star=max(.0,.18-r*(.51+abs(sin(2.*a+.37))));
      float corona=exp(-13.*abs(d));
      float urgency=smoothstep(.21,.97,p);
      float glass=1.-smoothstep(.981,1.,r);
      col=vec3(.12,.001,.026)*glass*(.32+e.x+.63*urgency);
      col+=vec3(1.21,.041,.083)*(.096*corona+.52*teeth+.26*fuse+.39*line);
      col+=vec3(1.39,.34,.09)*(line*.72+star*2.8)*(.62+.56*urgency);
      col+=vec3(1.1,.031,.026)*beat*glass*(.13+.17*e.x);
      cover=.49*glass+.89*line+.32*teeth;
    }else{
      float flash=(1.-smoothstep(.014,.085,age))*(1.-.63*quiet);
      float split=exp(-37.*abs(e.x-.474));
      float noise=.64*e.x+.36*e.y;
      float core=1.-smoothstep(.07,.73,r+.64*(.47-noise));
      float soot=1.-smoothstep(.68,1.09,r+.57*(.46-e.x));
      float crest=exp(-12.*abs(r-.19-.78*smoothstep(0.,.17,age)));
      float heat=1.-smoothstep(.06,.86,age);
      col=vec3(.023,.005,.036)*soot;
      col+=purple*(.67*split+.73*core+.53*crest)*heat*soot;
      col+=vec3(.82,.12,1.9)*core*(.54+.75*split)*heat;
      col+=vec3(.13,.008,.56)*exp(-2.4*r)*heat;
      col+=vec3(1.3,.76,3.5)*flash*soot*(.093+.95*core);
      cover=.92*soot;
    }
    gl_FragColor=vec4(col,min(cover,1.))*edge*state.w;
  }`,
  )
}

// The flames burn lavender inside a deep violet edge. Advect the tips
// upward while the loose smoke rolls horizontally across the stone.
function billows(layer, small) {
  return layer(
    'rolling fire',
    12 * (small ? 8 : 13),
    new PlaneGeometry(2, 2),
    `
    vec2 q=coord;
    float s=sin(arc.w),c=cos(arc.w);
    q=mat2(c,s,-s,c)*q;
    world+=at.w*(q.x*right+q.y*up*arc.x);
  `,
    `
  void main(){
    float t=state.x,k=state.y,smoke=state.z;
    vec2 p=coord;
    float tip=smoothstep(-.29,.78,p.y)*(1.-smoke);
    p.x+=tip*(.094*sin(8.*p.y-9.7*t+4.*k)+.078*sin(5.*t+3.*k));
    vec2 f=ink(p*vec2(.51,.38)+vec2(k,-t*.78),t*.85+k);
    float radial=length(p);
    float d=radial+.82*(.53-f.x)+.29*(.5-f.y)+.28*tip*abs(p.x);
    float core=1.-smoothstep(.28,.72,d);
    float outEdge=1.-smoothstep(.57,.82,d);
    float turb=sin(p.x*8.+5.*f.y+3.*t)*.057;
    float curl=.62*f.x+.38*f.y+.16*core-.19*p.y+turb;
    float heat=1.-smoothstep(.24,.84,t);
    float fire=smoothstep(.475,.713,curl-.24*t)*heat;
    float ash=smoothstep(.32,.76,curl);
    vec3 soot=mix(vec3(.011,.005,.029),vec3(.051,.029,.082),ash);
    soot+=vec3(.11,.087,.18)*(.41+.57*ash)*max(p.y,0.);
    soot+=vec3(.13,.014,.39)*(1.-smoothstep(.0,.69,t))*max(-p.y,0.);
    float seam=smoothstep(.32,.51,curl-.12*t);
    vec3 coal=mix(vec3(.029,.001,.124),vec3(.21,.007,.71),seam);
    vec3 flame=mix(vec3(.257,.012,1.21),vec3(.81,.103,2.34),smoothstep(.29,.86,fire));
    vec3 col=soot+mix(coal,flame,fire)*(.23*heat+.79*fire);
    col+=vec3(1.39,.77,1.64)*smoothstep(.714,.93,curl)*fire;
    col=mix(col,soot*(.65+.94*ash),smoke);
        float alpha=outEdge*state.w*(1.-smoothstep(.79,.99,radial));
    float near=1.-smoothstep(.04,.23,separation());
    col+=vec3(.24,.034,.81)*near*heat*(1.-smoke);
    paint(col*.85,.96,alpha*sightline(world)*clearFloor(world)*smoothstep(.0,.5,separation()));
  }`,
  )
}

// Facing strips for the individual tongues of the explosion. Each travels
// in a distinct 3D direction and detaches from the pavement as it cools.
function tongues(layer, small) {
  return layer(
    'cinder jets',
    12 * (small ? 5 : 8),
    new PlaneGeometry(2, 2, 1, 6),
    `
    vec3 axis=arc.xyz;
    vec3 ortho=normalize(cross(axis,cameraPosition-at.xyz)+vec3(.00001));
    float u=uv.y;
    float curl=sin(u*8.+params.y*32.-params.x*6.8);
    float reach=u*(1.-u);
    world+=u*axis+ortho*at.w*(coord.x*(1.-.85*u)+.31*u*curl);
    world.y+=reach*.26*curl;
    coord.y=u;
  `,
    `
  void main(){
    float y=coord.y, x=coord.x, k=state.y;
    vec2 gas=ink(vec2(.19*x+k,y*.66-state.x*1.77),state.x+k);
    float c=1.-abs(x+.68*(gas.y-.5))+.82*(gas.x-.4)-.33*y-.24*state.x;
    float cover=smoothstep(.19,.51,c)*(1.-smoothstep(.7,1.,y));
    float root=1.-smoothstep(.09,.54,y+.34*gas.r);
    float hot=smoothstep(.73,1.15,c+.16*state.z);
    vec3 edge=mix(vec3(.184,.009,.74),vec3(.47,.032,1.51),root);
    vec3 col=mix(edge,vec3(.64,.071,2.39),smoothstep(.51,.91,c));
    col+=mix(vec3(.54,.31,.94),vec3(1.92,1.35,2.72),root)*hot;
        paint(col,.79,cover*state.w*sightline(world)*clearFloor(world));
  }`,
  )
}

function fragments(layer, small) {
  return layer(
    'ejecta',
    12 * (small ? 15 : 29),
    new TetrahedronGeometry(1),
    `
    float theta=arc.w;
    vec3 N=normalize(arc.xyz+vec3(.00001));
    vec3 T=normalize(cross(N,vec3(-.34,.79,.93))+vec3(.00001));
    vec3 B=cross(T,N);
    vec2 s=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*position.xz;
    world+=at.w*(s.x*T+s.y*B+position.y*N*params.z);
    coord=normal.xy;
  `,
    `
  void main(){
    float heat=state.y;
    vec3 col=vec3(.023,.009,.037)+max(.0,coord.y)*vec3(.095,.061,.18);
    col+=mix(vec3(1.38,.53,3.93),vec3(.61,.089,2.14),state.w)*heat;
    paint(col,1.,state.x*clearFloor(world)*sightline(world));
  }`,
  )
}

export function explosions(layer, small) {
  const site = ground(layer)
  const smoke = billows(layer, small)
  const jet = tongues(layer, small)
  const fleck = fragments(layer, small)
  const random = rng(27043)
  const noise = Float32Array.from({ length: 4096 }, random)
  const seed = (k) => noise[k & 4095]
  return (id, p, x, z, d, tell, hit, t, glow) => {
    const k = seed(id) * 7
    const size = p.w
    const burn = (1 - smooth(0.61, 1.08, d)) * (1 - smooth(3.88, 4.23, t))
    if (!burn) return
    const progress = clamp((t - tell) / (hit - tell))
    if (t >= tell) site(x, 0.024, z, size, d, k, progress, burn * smooth(tell, tell + 0.13, t))
    if (d < 0) return
    const hot = 1 - smooth(0.016, 0.107, d)
    const shock = 1 - exp(-30 * d)
    const weight = burn * (1 - smooth(0.02, 0.76, d))
    if (weight)
      glow(
        x,
        0.24,
        z,
        (1.87 + 0.84 * shock) * size,
        0.17 * weight + 0.52 * hot,
        0.71 + hot * 0.25,
        0.29 * hot,
        0,
        0,
        0,
        0,
        k,
      )
    const n = small ? 5 : 8
    if (d < 0.43)
      for (let j = 0; j < n; j++) {
        const q = 79 * id + j
        const phi = k + ((j + seed(q) * 0.47) * tau) / n
        const age = d / (0.24 + 0.18 * seed(q + 154))
        if (age >= 1) continue
        const h = (1.4 + 1.82 * seed(q + 821)) * shock
        const r = (0.8 + seed(q + 909) * 0.94) * shock
        const a = sin(phi) * r,
          b = cos(phi) * r
        const pull = 0.51 * age * age
        const wid = (0.33 + 0.45 * seed(q + 32)) * (1 - 0.79 * age)
        jet(
          x + a * pull,
          0.04 + h * pull,
          z + b * pull,
          wid,
          age,
          q * 0.84,
          hot,
          1 - smooth(0.48, 1, age),
          a * (1 - pull),
          h * (1 - pull),
          b * (1 - pull),
        )
      }
    for (let j = 0; j < (small ? 8 : 13); j++) {
      const q = 51 * id + 13 * j
      const ash = j % 3 === 2 || j % 7 === 3
      const age = (d - 0.081 * seed(q + 15) - (ash ? 0.035 : 0)) / (0.66 + 0.42 * seed(q + 19))
      if (age <= 0 || age >= 1) continue
      const phi = j * 2.4 + k
      const dist = (ash ? 0.82 + age * 0.54 : 0.14 + seed(q) * 0.77) * (1 - exp(-8 * age)) * size
      const y = 0.16 + (ash ? 0.23 + 0.66 * age : (0.57 + 1.47 * seed(q + 8)) * sin(PI * age * 0.83))
      const wid = (0.52 + seed(q + 2) * 0.48) * (0.45 + 0.65 * smooth(0, 0.34, age) + 0.24 * age)
      const alpha = burn * smooth(0, 0.15, age) * (1 - smooth(0.52, 1, age))
      smoke(
        x + sin(phi) * dist,
        y,
        z + cos(phi) * dist,
        wid,
        age,
        k + j * 0.37,
        +ash,
        alpha,
        ash ? 0.79 : 1.39,
        0,
        0,
        age * 0.56 + sin(phi) * 0.33,
      )
    }
    for (let j = 0; j < (small ? 15 : 29); j++) {
      const q = 156 * id + j
      const rock = j % 4 === 0
      const phi = j * 2.399 + k
      const v = 3.1 + seed(q + 142) * 6.56
      const vel = 1.26 + seed(q + 63) * 4.5
      const h = d * (v - 11.7 * d)
      if (h < 0) continue
      const dx = vel * sin(phi),
        dz = vel * cos(phi)
      const w = (rock ? 0.111 : 0.017) * (0.43 + seed(q + 135))
      fleck(
        x + dx * d,
        h + 0.12,
        z + dz * d,
        w,
        burn * (1 - smooth(0.53, 0.84, d)),
        rock ? 0.19 * hot : 0.94,
        rock ? 1.93 : 4.6,
        +(j % 5 < 2),
        dx,
        v - d * 23.4,
        dz,
        q + d * 13,
      )
    }
  }
}
