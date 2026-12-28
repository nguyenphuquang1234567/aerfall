import { buffer, rng, sin, cos, TAU } from '../mesh'

// An uneven tablet with a polished top, two narrow broken bevels, a broad
// cleavage face and a torn underside. UV.x marks the exposed fresh stone.
export function basalt() {
  const rand = rng(51471),
    p = [],
    uv = [],
    n = 11
  const edge = []
  for (let i = 0; i < n; i++) {
    const a = ((i + rand() * 0.42) * TAU) / n
    const x = (0.74 + 0.33 * rand()) * sin(a),
      z = (0.76 + 0.32 * rand()) * cos(a)
    const h = 0.14 * rand() + 0.09 * x
    edge.push([
      [x * 0.81, h, z * 0.79],
      [x * 0.97, h - 0.062, z * 0.97],
      [x, h - 0.18 - 0.09 * rand(), z],
      [x * 0.87 + 0.06, h - 0.68 - 0.18 * rand(), z * 0.92],
      [x * (0.39 + 0.38 * rand()) + 0.15, h - 1.12 - 0.4 * rand(), z * 0.61],
    ])
  }
  function face(a, b, c, bevel) {
    const tone = rand()
    p.push(...a, ...b, ...c)
    uv.push(bevel, tone, bevel, tone, bevel, tone)
  }
  for (let i = 0; i < n; i++) {
    const a = edge[i],
      b = edge[(i + 1) % n]
    face([0, 0.095, 0], a[0], b[0], 0)
    for (let j = 0; j < 4; j++) {
      const k = [1, 0.21, 0.04, 0.12][j]
      face(a[j], a[j + 1], b[j], k)
      face(b[j], a[j + 1], b[j + 1], k)
    }
    face([0.16, -1.55, 0.05], b[4], a[4], 0.05)
  }
  return buffer(p, null, uv)
}

export const slate = `
varying vec3 point;
varying vec2 st;
void main(){
  float dz=separation();
  if(dz<=.0)discard;
  vec3 N=normalize(cross(dFdx(world),dFdy(world))+vec3(1e-7));
  vec3 eye=normalize(cameraPosition-world+vec3(.00001));
  float rim=1.-abs(dot(N,eye));
  vec2 q=vec2(point.x-.31*point.y+.72*point.z,point.y+.37*point.z);
  vec2 rock=texture2D(grain,.61*q).rg;
  float stria=texture2D(grain,vec2(.15*q.x,.66*q.y+.12*rock.x)).g;
  float fracture=filament(q.x+.3*q.y-.15+.19*rock.x,.006)*smoothstep(.39,.64,stria);
  float key=clamp(dot(N,vec3(.33,.76,-.48))*.54+.42,0.,1.);
  float fleck=clamp(.12+.44*rock.x+.37*stria+.27*st.y,.0,1.);
  float polished=st.x*(.19+.81*key)*smoothstep(.27,.71,rock.y);
  vec3 c=vec3(.002,.001,.009)+vec3(.05,.034,.11)*key*key*fleck;
  float incident=.18+.59*hit;
  float alpha=sightline(world)*smoothstep(0.,.042,dz)*actorMask(dz);
  #ifdef BREAK
    vec2 offset=world.xz+origin-faultAxis.xy;
    float side=dot(offset,vec2(-faultAxis.w,faultAxis.z));
    side-=sign(side)*span.z;
    float inward=max(.0,-sign(side)*dot(N.xz,vec2(-faultAxis.w,faultAxis.z))-.43*N.y);
    incident+=faultLight.x*(.29+1.33*inward*inward);
    c+=vec3(.32,.1,.84)*incident*fleck*(.08+.42*inward+.57*exp(-4.9*abs(world.y)));
    alpha*=clearance();
  #endif
  c+=vec3(.61,.41,1.17)*(.12*rim*rim*fleck+.26*fracture+.38*polished)*(.68+incident);
  c+=vec3(1.76,1.32,2.48)*incident*(.41*polished+.36*fracture);
  if(alpha<.015)discard;
  gl_FragColor=vec4(min(c,vec3(5.4)),alpha);
}`
