import * as T from 'three'
import { atelier, enamel, exhibit } from './enamel'

const { sin, PI } = Math

// The whole cross section of the tooth curves towards the opposite jaw.
function facet(small) {
  const { grid, finish } = atelier(small)
  const edge = (u) => 0.34 * u * u
  const profile = (u) => (1 - u) ** 0.74 * (0.92 + 0.23 * sin(u * PI))
  // Two concave planes meet at the spine. Keep the two narrow cutting
  // edges separate from it so a glint cannot wipe out the central colour.
  for (const side of [-1, 1])
    grid(18, 10, 0xffffff, 5, (u, a, c, b) => {
      const w = profile(u)
      return [side * w * (0.49 + 0.51 * c), u, edge(u) + w * b * 0.118 * (0.97 - 0.42 * c)]
    })
  grid(19, 6, 0xffffff, 6, (u, a, c, b) => {
    const w = profile(u)
    return [0.195 * w * c, u, edge(u) + w * b * 0.16]
  })
  // Thin gold inlay on both faces about the hinge.
  for (const sign of [-1, 1]) {
    for (const side of [-1, 1]) {
      const base = 0.065
      grid(9, 4, 0xffbe4f, 7, (v, a, c, b) => {
        const u = base + v * 0.24
        const w = profile(u)
        return [
          w * (side * (0.07 + 0.83 * v) + c * 0.052),
          u,
          edge(u) + w * (sign * 0.14 * (1 - 0.61 * v * v) + 0.007 * b),
        ]
      })
    }
  }
  // Hollow blue jawbone supporting each fang.
  grid(7, 10, 0xffffff, 8, (u, a, c, b) => {
    const w = sin(PI * u) ** 0.48
    return [1.34 * c * w, 0.37 * u - 0.17, 0.19 * b * w]
  })
  return finish()
}

const optics = `
  vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1.e-8));
  if(dot(v,N)<0.)N=-N;
  vec3 ref=reflect(-v,N);
  float slope=.5+.5*dot(N,vec3(-.66,.55,.51));
  float height=band.z;
  float facet=cos(6.2831853*band.w);
  float margin=smoothstep(.47,.94,facet);
  float stripe=pow(max(.0001,1.-abs(ref.x*.71+ref.y*.74+.21)),8.);
  float glint=pow(max(.0001,1.-abs(height+.14*model.x-.5-.48*sin(play*6.+albedo.y))),13.);
  float silver=smoothstep(.69,.98,height);
  float blue=1.-smoothstep(.24,.86,albedo.x);
  vec3 base=mix(vec3(.008,.002,.048),vec3(.002,.01,.097),blue);
  vec3 body=mix(vec3(.112,.014,.58),vec3(.006,.093,.65),blue);
  vec3 tint=mix(vec3(.39,.17,1.49),vec3(.012,.89,1.46),blue);
  vec3 backing=texture2D(sceneMap,clamp(uv+ref.xy*.027,.001,.999)).rgb;
  vec4 texel=texture2D(frost,model.xy*vec2(.067,.27)+albedo.y);
  float fissure=pow(max(.0001,1.-texel.r),8.);
  float deep=.39*height+.27*slope+.31*facet+.18*texel.b;
  c=mix(base,body,smoothstep(.07,.64,deep))*(.42+.48*slope+.14*glint);
  c+=min(backing,vec3(1.))*tint*.15;
  c+=tint*(.05*texel.g+.17*fissure+.14*stripe+.17*fres+.24*silver+.32*glint*flare);
  c+=tint*margin*(.14+.36*slope+.39*glint);
  c+=vec3(.83,1.,1.39)*(spec*.53+.19*stripe*glint+silver*margin*.81);
  if(band.x<5.5) {
    // Keep ink on the deep faces even when the floor is flashing.
    float bevel=smoothstep(.28,.96,facet);
    vec3 bodyLight=mix(base,body,.36+.53*slope);
    c=mix(bodyLight*(.34+.46*height+.33*stripe),c,.17+.63*bevel);
    c+=tint*(.13*stripe+.13*fissure+.24*silver);
  }
  if(band.x>7.5)c=mix(base,body,(.16+.37*slope)*texel.b)+tint*(.17*stripe+.067*fissure+.18*fres);
  else if(band.x>6.5)c=mix(vec3(.18,.032,.022),vec3(.96,.49,.117),.17+.52*slope+.28*stripe)
     +vec3(1.55,1.06,.36)*(spec+glint*.48);
  else if(band.x>5.5)c=mix(body,tint,.31+.42*stripe)+vec3(.75,1.15,1.53)*(.17+.43*glint+.46*silver);
  // Mother-of-pearl flash at the tip, streaks in the core of the ice.
  if (band.x<6.5) {
    float polish=pow(max(.0001,1.-abs(dot(ref,vec3(.63,.35,.61))-.16)),6.);
    float flute=smoothstep(.67,.96,sin(43.*model.x+11.*height+texel.b*5.));
    c+=vec3(.33,.73,1.15)*(.53*polish+.18*flute)*(.32+.73*height)*.34;
    c+=vec3(.79,.96,1.12)*(.21+.39*glint)*silver;
  }
`

export function fangs(ctx, capacity) {
  const small = ctx.pipe.touch
  const geo = facet(small)
  const mat = enamel(ctx, {}, '', 'albedo=instanceColor;', optics)
  const mesh = exhibit(ctx, 'Polar night · fang', geo, mat, capacity)
  const pose = new T.Object3D(),
    tint = new T.Color()
  mesh.setColorAt(0, tint)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  return {
    put(x, y, z, w, h, d, rx, ry, rz, hue = 0, seed = 0) {
      if (h < 0.001 || w < 0.001 || mesh.count >= capacity) return
      pose.position.set(x, y, z)
      pose.rotation.set(rx, ry, rz, 'YXZ')
      pose.scale.set(w, h, d)
      pose.updateMatrix()
      mesh.setColorAt(mesh.count, tint.setRGB(hue, seed, 1))
      mesh.setMatrixAt(mesh.count++, pose.matrix)
    },
    reset() {
      mesh.count = 0
    },
    flush() {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}
