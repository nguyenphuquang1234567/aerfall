import * as T from 'three'
import { rng } from '../mesh'
import { smooth as s } from '../combat'
import { atelier, enamel, exhibit } from './enamel'
const { sin, cos, abs, PI, exp, max, min } = Math

// Matched fracture faces run the entire length of a shelf. Every sample
// at a panel boundary uses the same rest-space cut on the opposite side.
function shelf(small) {
  const { grid, finish } = atelier(small)
  const random = rng(87616)
  for (const side of [-1, 1]) {
    let start = -10.4
    for (let j = 0; j < 10; j++) {
      const end = j === 9 ? 10.4 : -10.4 + 2.08 * (j + 1) + 0.99 * (random() - 0.5)
      const phase = random() * 6,
        crest = 1.26 + random() * 1.68,
        tilt = (random() - 0.5) * 0.53
      grid(21, 44, 0x47ddeb, 5, (u, a, c, b, v) => {
        // A rounded superellipse cross section, leaning outwards at the cornice.
        const e = Math.sign(c) * abs(c) ** 0.34,
          level = 0.5 + 0.5 * Math.sign(b) * abs(b) ** 0.43
        const z0 = start + (end - start) * u
        const cut = 0.135 * sin(5.2 * level + z0 * 2.33) + 0.098 * sin(level * 1.3 + 2.4 * e + z0)
        const z = z0 + cut + level * tilt
        const ripple = sin(2.11 * z0 + 0.37 * sin(z0 * 4.1) + 0.5 * level)
        const top =
          crest +
          0.35 * cos(z0 * 1.93) +
          0.2 * ripple +
          0.087 * sin(z0 * 5.7 + e * 0.63) +
          0.08 * cos(13 * z0 + phase)
        const x =
          0.76 +
          0.59 * e +
          0.2 * level +
          0.236 * level ** 4 +
          0.112 * ripple +
          0.049 * sin(z0 * 8.6 + level * 0.87) +
          0.051 * sin(e * 2 + level * 11.8 + phase)
        return [side * x, level * (top + 0.24 * e) - 0.41, z, undefined, level, phase]
      })
      // Slender frozen runnels below the top lip.
      for (let k = 0; k < 9; k++) {
        const offset = start + (end - start) * random(),
          l = 0.17 + 0.62 * random()
        const x = side * (1.67 + 0.1 * sin(offset * 2.11))
        grid(7, 7, 0xddffff, 1, (u, a, c, b) => {
          const r = 0.068 * (1 - u) ** 0.72
          return [
            x + r * c - side * u * 0.08,
            crest - 0.16 - l * u + 0.25 * cos(offset * 1.93),
            offset + r * b,
            undefined,
            0.94 - 0.29 * u,
            phase,
          ]
        })
      }
      start = end
    }
  }
  return finish()
}
export function tectonics(ctx) {
  const { pipe, spark, noise } = ctx
  const geo = shelf(pipe.touch)
  const walls = Array.from({ length: 3 }, (_, i) => {
    const age = { value: 0 }
    const material = enamel(
      ctx,
      { age },
      'uniform float age;',
      `
     float lag=.043*abs(sin(carve.y))+.007*abs(position.z);
     float t=age-lag;
     float rise=1.-pow(max(.0001,1.-smoothstep(-.083,.17,t)),2.);
     float melt=smoothstep(.17,.58+lag,t);
     float load=smoothstep(-.91,-.14,age);
     float f=rise*(1.-melt);
     float side=sign(p.x);
     float lean=side*(.19*sin(carve.y+.6)+.24)*f;
     float slide=side*(.42*melt+.13*sin(carve.y));
     p.x+=f*slide+lean*p.y*.51;
     p.y=-.21+.128*load+(.018*load+f)*p.y-.63*melt;
     p.z+=f*slide*.53;
     n=vec3(n.x-lean*n.y*.51,n.y/max(.15,f),n.z);
   `,
      `
     if(length(wp.xz+offset)>13.5)discard;
     vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1.e-8));
     if(dot(N,v)<0.)N=-N;
     vec3 face=normalize(mix(n,N,.37)+vec3(.00001));
     vec2 p=vec2(model.z+.4*model.x,model.y);
     float snow=smoothstep(.916,.997,band.x+.036*noise(p*6.)+.023*sin(p.x*5.));
     float marble=cloud(p*.88+band.y*.013);
     float fold=p.y+.19*sin(p.x*1.45+band.y*.22)+.115*marble+.14*sin(1.7*p.x+p.y*1.43);
     float strata=sin(fold*21.+sin(fold*9.));
     float fiber=texture2D(frost,vec2(p.x*.9+fold*.031,p.y*.024)).g;
     float fine=texture2D(frost,vec2(p.x*1.24,p.y*.186)+.049*marble).r;
     float seam=texture2D(frost,vec2(p.x*.16,p.y*.066)+.041*marble).r;
     float fracture=pow(max(.0001,1.-seam),7.)+.38*pow(max(.0001,1.-fine),5.);
     float l=.51+.49*dot(face,vec3(-.673,.603,.425));
     float lightPath=band.x*.76+.26*l+.17*marble-.095*fiber+.04*strata;
     c=mix(vec3(.006,.023,.12),vec3(.009,.23,.39),smoothstep(.03,.67,lightPath));
     c=mix(c,vec3(.068,.66,.77),smoothstep(.62,1.14,lightPath));
     c*=.44+.36*l+.32*marble+.17*fiber;
     c+=vec3(.085,.41,.53)*(fracture*(.11+.65*marble)+.29*pow(max(.0001,strata),7.));
     c+=vec3(.11,.33,.48)*(.33*fres+.57*sheen+.9*spec+.4*strand);
     c+=vec3(.19,.34,.51)*smoothstep(.81,.98,band.x)*(.42+.6*fiber);
     c=mix(c,vec3(.58,.77,.83)*(.53+.51*l+.15*fiber+.19*marble),snow);
     c=c*.78+vec3(.14,.51,.75)*exp(-max(0.,wp.y)*3.2)*(.43+.79*flare);
   `,
    )
    return { age, mesh: exhibit(ctx, 'Polar night · thrust fault ' + i, geo, material) }
  })
  return (a, budget) => {
    let j = 0
    for (const wall of walls) wall.mesh.visible = false
    if (a?.id !== 'calve') return
    for (const m of a.spots) {
      const d = a.t - m.time
      if (d > 0.96 || m.i < a.clearedBeats) continue
      const { age, mesh } = walls[j++]
      mesh.position.set(m.x, 0, m.z)
      mesh.rotation.y = m.yaw
      mesh.visible = true
      age.value = d
      const load = s(-1.1, -0.22, d) * (1 - s(0.15, 0.85, d))
      for (let k = 0; k < 128 * budget; k++) {
        const i = 3 * k + 91,
          b = (noise[i] - 0.5) * 20.5,
          side = k % 2 ? 1 : -1,
          v = noise[i + 2]
        const t = d - 0.074 * noise[i + 1] - 0.006 * abs(b)
        const u = side * (0.22 + 0.34 * v + max(0, t) * 3.96)
        const x = m.x + b * m.s + u * m.c,
          z = m.z + b * m.c - u * m.s
        if (x * x + z * z > 178) continue
        const y = 0.13 + max(0, t * (5 + 6 * v) - t * t * 10)
        spark(
          x,
          y,
          z,
          0.36 + 0.39 * v + s(-0.08, 0.19, t) * 0.75,
          0,
          0,
          (0.037 + 0.072 * v) * load,
          5 * v,
        )
        if (t > -0.04 && t < 0.21)
          spark(x, y + 0.14, z, 0.34 + v * 0.59, 1, 0.02, 0.81 * load * (1 - s(0.03, 0.21, t)), 0.48 + v)
      }
    }
  }
}
