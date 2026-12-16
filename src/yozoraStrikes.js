// The same three contact markers drive the tail recoil, cut, embers and audio.
// All sweep control points use target-relative coordinates.
import * as T from 'three'
import { V, TAU, sin, cos, surface } from './mesh'
import { smooth, clamp } from './combat'

export function nineCuts(layer, place, mobile) {
  const cuts = layer(
    'Tail sweeps',
    surface(mobile ? 44 : 80, 14, (u, v) => [u, cos(TAU * v), sin(TAU * v)]),
    94,
    [0x171454, 0x05cdca, 0xc2fff8],
    9,
    8,
  )
  cuts.material.side = T.FrontSide
  const origin = new T.InstancedBufferAttribute(new Float32Array(36), 4).setUsage(T.DynamicDrawUsage)
  const strike = new T.InstancedBufferAttribute(new Float32Array(36), 4).setUsage(T.DynamicDrawUsage)
  cuts.geometry.setAttribute('originAge', origin)
  cuts.geometry.setAttribute('strikeData', strike)
  const delta = new V()
  return (t, m, tips, x, y, z, s, c) => {
    for (let i = 0; i < 9; i++) {
      const beat = i < 3 ? 0 : i > 5 ? 1 : 2
      const j = (i % 3) - 1
      const age = t - m.hit[beat]
      if (age < -0.163 || age > 0.229) continue
      const point = tips[i]
      const dx = point.x - x,
        dz = point.z - z
      delta.set(c * dx - s * dz, point.y - y, s * dx + c * dz)
      origin.setXYZW(cuts.count, delta.x, delta.y, delta.z, age)
      strike.setXYZW(cuts.count, beat, j, beat === 2 ? j : beat === 0 ? 1 : -1, j === 0 ? 1 : 0.57)
      place(cuts, 0, 0, 0, 1, 1, 1)
    }
    if (cuts.count) {
      origin.needsUpdate = strike.needsUpdate = true
      cuts.on(1, t, 1)
    }
  }
}

// Feathered three-dimensional streaks. The first span travels from one tail
// to the contact point. The second span follows through into the paving.
export const cutVertex = `
 #if MODE == 94
   float age=originAge.w, beat=strikeData.x, j=strikeData.y, side=strikeData.z;
   float crown=step(1.5,beat);
   float duration=.158-.014*abs(j)-.014*crown;
   float arrive=clamp(1.+age/duration,0.,1.);
   float front=arrive*arrive*(1.16-.16*arrive)+.465*smoothstep(0.,.059,age);
   float back=1.45*smoothstep(-.041,.239,age);
   float k=mix(back,max(back,front),uv.x);
   float r=min(1.,k);
   vec3 start=originAge.xyz;
   vec3 hit=vec3(j*.34,1.16+.22*j*(1.-crown),j*.21);
   vec3 flank=vec3(side*(6.14+1.25*j),3.53+j*1.22,-1.29+j*.43);
   vec3 arch=vec3(side*3.95+4.37,8.47-1.06*j,-2.37+j*1.33);
   vec3 control=mix(flank,arch,crown);
   vec3 bend=mix(start,control,r);
   vec3 aim=mix(control,hit,r);
   vec3 core=mix(bend,aim,r);
   vec3 tangent=normalize(aim-bend+vec3(.00001));
   float follow=max(0.,k-1.)/.465;
   vec3 end=mix(vec3(-side*(4.3+.67*j),.08,-2.-.26*j),vec3(-1.68-j*1.61,.07,-3.21+.91*j),crown);
   if(k>1.){
     vec3 mid=hit+tangent*(1.48-.48*crown);
     core=mix(mix(hit,mid,follow),mix(mid,end,follow),follow);
     tangent=normalize(mix(mid-hit,end-mid,follow)+vec3(.00001));
   }
   vec3 w=normalize(cross(tangent,vec3(.025,.05,1.))+vec3(.00001));
   vec3 depth=cross(tangent,w);
   float span=pow(max(.00001,sin(uv.x*3.14159)),.68);
   float width=(.69+.117*crown)*strikeData.w*span*smoothstep(.0,.28,arrive);
   width*=1.-.85*smoothstep(.022,.161,age);
   float yaw=.49*cos(4.5*k+j*.21);
   vec3 wing=w*cos(yaw)+depth*sin(yaw);
   p.xyz=core+width*(wing*position.y+depth*(position.z*.33+.32*position.y*position.y));
   norm=w*position.y+depth*position.z;
   localP=vec3(age,beat,j);
   v.y=position.y;
 #endif`

export const cutInk = `
 #elif MODE == 94
   float age=localP.x, beat=localP.y, j=localP.z;
   float heatLine=noise(vec2(u*12.-age*18.,y*5.+j*5.));
   float tongue=noise(vec2(u*4.6-age*9.,y*8.+1.86*heatLine));
   float streak=sin(y*19.+heatLine*4.+u*9.);
   float ink=abs(y+.26-.28*heatLine-.07*streak);
   float white=(1.-smoothstep(.035,.175,ink))*(1.45+.46*streak);
   float coat=smoothstep(-.32,.53,y+.19*heatLine+.23*streak);
   float gold=beat>1.5?step(.5,abs(j)):beat;
   vec3 dark=mix(vec3(.01,.025,.17),vec3(.27,.009,.06),gold);
   vec3 silk=mix(vec3(.018,1.07,.99),vec3(1.67,.36,.018),gold);
   vec3 pearl=mix(edge,vec3(1.,.88,.41),gold);
   col=mix(silk,dark,coat)*(.33+.57*heatLine+.24*streak);
   col+=pearl*(white+.51*(1.-smoothstep(.03,.069,abs(y-.54+.13*heatLine))));
   col+=silk*smoothstep(.47,.78,tongue)*.87;
   float cut=abs(y)+.46*(tongue-.5)+.15*streak;
   float burn=smoothstep(.03,.215,age);
   a=(1.-smoothstep(.61,.96,cut+.59*burn))*(1.-burn);
   a*=smoothstep(-.158,-.084,age)*smoothstep(.0,.096,u)*(.66+.34*smoothstep(.11,.77,tongue));
 #elif MODE == 98
   float torn=noise(vec2(u*27.,seed*11.));
   float moss=noise(vec2(u*7.,y*4.+seed*6.));
   float w=abs(2.*y-1.-.24*(torn-.5));
   float wound=1.-smoothstep(.016,.102,w);
   float gold=heat;
   vec3 core=mix(vec3(.081,1.41,1.34),vec3(2.18,.49,.049),gold);
   col=mix(vec3(.014,.004,.023),core,.39*(1.-smoothstep(.16,.38,w))+.6*wound);
   col+=vec3(1.8,1.37,.53)*wound*pow(max(.0001,moss),2.);
   a=(1.-smoothstep(.41,.81,w+.6*torn-.34*moss))*smoothstep(.0,.12,u)*(1.-smoothstep(.67,1.,u));
 #elif MODE == 95
   float lick=noise(vec2(u*6.-phase*6.,y*7.+17.*seed));
   float tip=sin(6.283*y);
   float ridge=1.-smoothstep(.06,.33,abs(tip+.23*lick));
   col=mix(body,edge,clamp(.42+ridge*.71+.33*lick-u*.36,.0,1.));
   col+=edge*(.57*ridge+1.16*pow(max(.0001,1.-u),3.));
   a=smoothstep(.0,.26,lick+.27-.56*u)*smoothstep(.0,.12,u)*(1.-smoothstep(.68,1.,u));
`

export function splinter(u, v) {
  const a = v * TAU,
    w = Math.pow(Math.max(0, sin(Math.PI * u)), 0.57) * (1 - 0.82 * u)
  return [w * cos(a) + 0.56 * u * u, u, w * 0.32 * sin(a) + 0.41 * sin(4 * u)]
}
