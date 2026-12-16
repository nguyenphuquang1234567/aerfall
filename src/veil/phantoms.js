import {
  crownHeart,
  mourningWing,
  blackSpire,
  fracture,
  nightGlass,
  mantle,
  billow,
  cinders,
} from './verdict'
import { crescent, hook, silver, sweep } from './seam'
import { barb, lancet, enamels } from './regalia'
import * as T from 'three'
import { surface, TAU, sin, cos } from '../mesh'
import { umbra, facet, totality, displacement, horizon, shear, sundering } from './eclipse'
import { pavementShards, vaultAttributes, vaultInk, splitFloor, reflectedFire } from './vault'
import { splinter } from './glass'
import { ashTime } from './duel'
import { strokes, brush, contact, etching, shelterCapacity } from './filigree'
// Tailor the silhouette before adding the fine veins and refractive glints.
function sail() {
  return surface(48, 13, (u, v) => {
    const peak = Math.sin(Math.PI * u),
      talon = Math.abs(sin(u * 4 * Math.PI))
    const edge = 0.08 + 0.64 * peak - 0.31 * u + 0.075 * sin(6.283 * u)
    const chord = (0.36 + 0.34 * peak + 0.14 * u) * (1 - u ** 5) * (0.96 - 0.31 * talon)
    return [
      u,
      edge - v * chord,
      0.24 * peak - 0.05 * talon * v - 0.105 * Math.sin(v * Math.PI) + 0.19 * v * u,
    ]
  })
}
function tooth() {
  return surface(24, 9, (u, v) => {
    const r = (1 - u) ** 0.78 * (0.21 + 0.029 * sin(6 * v * TAU))
    return [r * cos(v * TAU), u - 0.213 * u ** 4, r * sin(v * TAU) - 0.48 * u ** 3 + 0.12 * sin(u * 4)]
  })
}
function lid() {
  return surface(56, 20, (u, v) => {
    const y = (v - 0.5) * 2,
      h = sin(Math.PI * u)
    return [u * 2 - 1, y * h, 0.73 * h * Math.sin(v * Math.PI)]
  })
}
const vertex = `
${vaultAttributes}
attribute vec3 pigment;
attribute vec3 signal;
varying vec3 world,col,local,n,s;
varying vec2 st;
uniform float time;
void main(){
 st=uv;s=signal;local=position;col=pigment;
 vec3 p=position;
 ${displacement}
 ${shear}
 ${sweep}
 ${fracture}
 ${billow}
 ${splitFloor}
 #ifdef WING
 p.y+=signal.z*p.x*p.x;
 p.z+=.045*uv.x*sin(uv.x*9.+time*13.);
 #endif
 #ifdef GAZE
 p.y*=max(.015,signal.z);
 #endif
 #ifdef PLUME
 // A fluted, folded tongue of flame. Coordinates bend as the face rises.
 float u=uv.x,v=uv.y*2.-1.;
 p.x=v*(1.-.54*u)+u*(.18*sin(signal.z+time*7.+4.*u)+.16*sin(9.*u+signal.z));
 p.y=u*(1.-.25*v*v);
 p.z=.58*u*u+.26*cos(4.*v+signal.z+u*3.)+.18*sin(u*5.+time*6.)*u;
 #endif
 vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
 world=w.xyz;
 mat3 basis=mat3(modelMatrix*instanceMatrix);
 n=basis*(normal/max(vec3(.00001),vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment = `
${vaultInk}
varying vec3 world,col,local,n,s;
varying vec2 st;
${brush}
${contact}
uniform sampler2D sceneColor;
uniform float hit;
void main(){
 float gap=separation();
 if(gap<-.012)discard;
 vec3 N=normalize(n+vec3(1e-5));
 float edge=1.-clamp(abs(dot(N,normalize(cameraPosition-world+vec3(.00001)))),.0,1.);
 float glint=pow(max(.0001,.5+.5*sin(local.y*9.+local.x*8.-time*6.)),8.);
 float alpha=s.x*smoothstep(-.008,.064,gap)*sightline(world)*smoothstep(.55,2.,1./gl_FragCoord.w);
 vec3 c=col;
 vec3 gold=vec3(2.4,1.13,.36);
 ${totality}
 ${sundering}
 ${reflectedFire}
 ${enamels}
 ${silver}
 ${nightGlass}
 ${cinders}
 #ifdef PLUME
   alpha*=clearFloor(world);
   float u=st.x,v=st.y*2.-1.;
   vec2 uv=vec2(u*.73-time*.86+s.z,.19*v+s.z+.053*sin(8.*u+time*5.+s.z));
   vec2 gas=ink(uv,time*.77+s.z);
   float heat=.72*gas.r+.54*gas.g+.48*(1.-u)-.49*abs(v)-u*.45;
   float dist=heat-.32;
   float rim=1.-smoothstep(.026,.18,gap);
   c=mix(vec3(.013,.002,.021),col*.45,smoothstep(.0,.38,dist));
   c+=col*(filament(dist-.087,.014)*.47+smoothstep(.34,.76,dist));
   c+=mix(col,vec3(1.4,1.05,.69),.82)*(smoothstep(.53,.97,dist)*s.y+rim*.4);
   alpha*=smoothstep(.0,.13,dist)*(1.-smoothstep(.65,1.,u))*(1.-smoothstep(.62,1.,abs(v)));
 #endif
 #ifdef SCALE
 float face=dot(N,normalize(vec3(-.52,.87,.22)+vec3(1e-5)));
 float ridge=filament(abs(local.x)*3.+abs(local.y)*.76-.92,.034);
 float goldSide=smoothstep(.38,.74,face);
 c=mix(vec3(.007,.001,.016),vec3(.51,.054,.013),goldSide);
 c+=vec3(2.21,.89,.14)*(ridge+.63*edge*edge+.14*glint)*(1.-s.z);
 #endif
 #ifdef SHARD
 float f=.5+.49*sin(9.*N.x+4.*N.y+2.6*time);
 vec2 delta=(mat3(viewMatrix)*N).xy;
 vec3 reflection=texture2D(sceneColor,gl_FragCoord.xy/size+.027*delta*(1.-quiet)).rgb;
 float rim=filament(abs(local.x)*2.85+abs(local.y)*.92-.94,.028);
 c=col*(.13+.74*f+.47*glint)+vec3(.42,.23,.58)*edge*edge;
 c+=reflection*(.16+.46*f)+vec3(1.6,1.18,1.61)*s.y*(.56*rim+.42*glint);
 #endif
 #ifdef WING
 float v=st.y,u=st.x;
 float rib=abs(sin(u*12.56637));
 vec2 web=ink(vec2(v*.41-time*.35,u*1.6+.14*rib),time*.52);
 float thin=smoothstep(.42,.83,web.g)*.46;
 c=mix(vec3(.005,.002,.019),col,.07+v*v*(.33+thin));
 c+=col*(.77*filament(rib,.061)+.45*filament(v-.923,.012));
 c+=vec3(.91,1.84,1.87)*(.74*filament(v,.029)+.58*filament(v-1.,.03)+.27*filament(rib,.022)*v)*s.y;
 #endif
 #ifdef TOOTH
 float u=st.x,v=st.y;
 float stripe=.54+.32*cos(18.85*v+u*.71)+.12*cos(37.7*v);
 float root=smoothstep(.14,.73,u+.092*sin(v*18.85));
 vec3 enamel=mix(col*.42,vec3(2.31,1.63,1.18),root*root);
 c=mix(vec3(.009,.002,.021),enamel,stripe*(.04+.94*root));
 c+=col*(.31*edge+.077*glint)+gold*(filament(u-.84,.014)+filament(u-.72,.008)*.31)*s.y;
 #endif
 #ifdef GAZE
 // A concave limbus with a split iris and a hot reflective lacrimal edge.
 vec2 q=local.xy;
 vec2 p=vec2(q.x*2.09,q.y*1.12);
 float r=length(p),a=atan(p.y,p.x+.00001);
 float fibre=texture2D(grain,vec2(r*.33-time*.23,a*.63661977+.028*sin(r*6.+time))).g;
 fibre=.64*fibre+.21+.14*cos(79.*a+2.*sin(11.*a)+6.*r-1.7*time);
 float glow=1.-smoothstep(.16,.99,r);
 float limbus=abs(r-.87+.036*sin(16.*a+time));
 float iris=1.-smoothstep(.82,.91,r+.084*fibre);
 float lid=abs(q.y)/max(.004,sin(st.x*3.14159));
 float pupil=abs(p.x)*(.63+hit*.13)+.217*p.y*p.y;
 float corona=exp(-limbus*17.);
 c=mix(vec3(.006,.001,.021),vec3(.41,.014,.029),smoothstep(.34,.94,lid)*.88);
 c+=vec3(.68,.11,.04)*corona;
 vec3 sun=mix(vec3(.28,.008,.026),vec3(2.6,.32,.021),(glow+.43*fibre)*.71);
 sun+=vec3(2.76,1.63,.32)*(smoothstep(.5,.86,fibre)*(.54+glow)+.48*corona);
 c=mix(c,sun*(.23+.7*fibre),iris);
 c=mix(vec3(.002,.001,.011),c,smoothstep(.122,.137,pupil+smoothstep(.68,.93,r)));
 c+=vec3(2.7,1.06,.26)*filament(pupil-.136,.006)*(1.-smoothstep(.68,.82,r));
 c+=vec3(3.,2.4,1.68)*(1.-smoothstep(.047,.091,length(p-vec2(-.268,.393))));
 c+=gold*(.46*filament(lid-.882,.012)+filament(lid-.98,.027));
 #endif
 #ifdef MIRROR
 float r=abs(local.x)+abs(local.y);
 c=vec3(.006,.041,.087)+col*.16*glint+vec3(.14,.095,.24)*edge;
 c+=col*(.54*filament(r-.88,.022)+filament(r-.51,.018));
 c+=gold*(filament(r-.973,.031)+filament(r-.57,.013)+filament(r-.19,.046));
 #endif
 #ifdef GROUND
 alpha*=1.-smoothstep(13.56,13.91,length(world.xz+origin));
 #endif
 if(alpha<.012)discard;
 #if !defined(VAULT) && !defined(MANTLE) && !defined(CRESCENT) && !defined(SPUR)
 c+=col*(.034*hit+.82*(1.-smoothstep(.0,.17,gap)));
 #endif
 gl_FragColor=vec4(clamp(c,vec3(0.),vec3(5.8)),min(1.,alpha));
}`
export function phantoms(effects, pipe, small) {
  const group = new T.Group()
  effects.add(group)
  const time = { value: 0 },
    origin = { value: new T.Vector2() }
  const uniforms = {
    time,
    origin,
    activeShelters: { value: 0 },
    shelters: { value: Array.from({ length: shelterCapacity }, () => new T.Vector4()) },
    bounds: { value: Array.from({ length: shelterCapacity }, () => new T.Vector4()) },
    depthMap: pipe.depth,
    sceneColor: pipe.sceneColor,
    size: pipe.size,
    grain: { value: etching(small) },
    hit: { value: 0 },
    quiet: { value: 0 },
    player: { value: new T.Vector3() },
  }
  const brushStroke = strokes(group, uniforms, small)
  const batches = [],
    o = new T.Object3D(),
    color = new T.Color()
  function pool(g, type, max, clip = false, order = 3, solid = true) {
    const v = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(T.DynamicDrawUsage)
    const w = v.clone()
    g.setAttribute('signal', v)
    g.setAttribute('pigment', w)
    const m = new T.ShaderMaterial({
      defines: clip ? { [type]: 1, GROUND: 1 } : { [type]: 1 },
      uniforms,
      transparent: true,
      depthWrite: solid,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: vertex,
      fragmentShader: fragment,
    })
    const items = new T.InstancedMesh(g, m, max)
    items.instanceMatrix.setUsage(T.DynamicDrawUsage)
    items.name = 'RiftFX.Veyra.' + type
    items.frustumCulled = false
    items.renderOrder = order
    group.add(items)
    batches.push(items)
    return (x, y, z, rx, ry, rz, sx, sy, sz, hex, opacity = 1, intensity = 1, phase = 0) => {
      if (opacity <= 0.002 || items.count >= max || Math.abs(sy) < 0.0001) return
      const i = items.count++
      o.position.set(x, y, z)
      o.rotation.set(rx, ry, rz, 'YXZ')
      o.scale.set(sx, sy, sz)
      o.updateMatrix()
      items.setMatrixAt(i, o.matrix)
      color.setHex(hex)
      w.setXYZ(
        i,
        color.r * (0.8 + intensity * 0.6),
        color.g * (0.8 + intensity * 0.6),
        color.b * (0.8 + intensity * 0.6),
      )
      v.setXYZ(i, opacity, intensity, phase)
    }
  }
  const spur = pool(hook(small), 'SPUR', 12, true, 5)
  const cut = pool(crescent(small), 'CRESCENT', 4, true, 4)
  const thorn = pool(barb(), 'BARB', 140, true, 4)
  const glass = pool(lancet(), 'LANCET', 4, false, 4)
  const shard = pool(splinter(), 'SHARD', 340, false, 6, false)
  const wing = pool(sail(), 'WING', 112, true, 5)
  const plume = pool(
    surface(small ? 9 : 18, small ? 5 : 10, (u, v) => [v, u, 0]),
    'PLUME',
    90,
    true,
    2,
    false,
  )
  const fang = pool(tooth(), 'TOOTH', 100, true, 3)
  const vault = pool(pavementShards(), 'VAULT', 4, true, 1, true)
  const scale = pool(splinter(), 'SCALE', 24, false, 9, false)
  const sun = pool(umbra(small), 'UMBRA', 2, false, 8, false)
  const eruption = pool(facet(small), 'FACET', 4, true, 2, false)
  const train = pool(mantle(small), 'MANTLE', 10, true, 2, false)
  const heart = pool(crownHeart(), 'HEART', 2, false, 7)
  const mourning = pool(mourningWing(small), 'MOURNING', 3, false, 3)
  const regent = pool(blackSpire(small), 'REGENT', 8, true, 3)
  const splitSky = pool(horizon(small), 'HORIZON', 2, false, 9, false)
  const eye = pool(lid(), 'GAZE', 2, false, 7)
  const mirror = pool(splinter().scale(3.1, 1, 5), 'MIRROR', 16, false, 5)
  return {
    crescent: cut,
    spur,
    thorn,
    glass,
    vault,
    scale,
    sun,
    mantle: train,
    heart,
    mourning,
    regent,
    splitSky,
    eruption,
    shard,
    wing,
    fang,
    plume,
    stroke: brushStroke,
    uniforms,
    eye,
    mirror,
    dispose() {
      effects.remove(group)
      for (const b of group.children) {
        b.geometry.dispose()
        b.material.dispose()
        b.dispose()
      }
      uniforms.grain.value.dispose()
    },
    begin(f, reduced, hit) {
      brushStroke.start()
      uniforms.activeShelters.value = 0
      const a = f.cast
      if (a?.ultimate) {
        let i = 0
        if (a.id === 'dirge') i = +(a.t >= ashTime)
        else while (i < a.beats.length - 1 && a.t > a.beats[i] + 0.79) i++
        const list = a.marks[i]
        uniforms.activeShelters.value = list.length
        for (let j = 0; j < list.length; j++) {
          const p = list[j]
          uniforms.shelters.value[j].set(p.x, p.z, p.c, p.s)
          uniforms.bounds.value[j].set(p.w, p.d, p.kind, p.cut)
        }
      }
      uniforms.player.value.set(f.x - f.ox, 0.92, f.z - f.oz)
      uniforms.quiet.value = +!!reduced
      uniforms.hit.value = hit * (reduced ? 0.35 : 1)
      for (const b of batches) b.count = 0
      time.value = f.clock
      origin.value.set(f.ox, f.oz)
      group.position.set(-f.ox, 0, -f.oz)
    },
    end() {
      brushStroke.end()
      for (const b of batches) {
        b.visible = !!b.count
        if (!b.visible) continue
        b.instanceMatrix.needsUpdate = true
        b.geometry.attributes.signal.needsUpdate = true
        b.geometry.attributes.pigment.needsUpdate = true
      }
    },
  }
}
