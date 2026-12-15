import { sin, cos, TAU, surface, rng } from '../mesh'
import { smooth, clamp } from '../combat'
import { rim } from '../rift/duel'

// The local origin is the point on the strike axis nearest the stage centre.
// Slice the disc across the stroke. Every column gets its own pair of endpoints,
// even if part of a page or one side of the wave is outside the arena.
export const tideVertex = `
  #elif INK==9 || INK==10
    const float R=${rim};
    float offset=paint.x, width=abs(paint.y), t=paint.z;
    float side=sign(paint.y);
    // Cosine spacing keeps the curved ends dense near tangency.
    float slice=.5-.5*cos(3.14159265*uv.x);
    float crossLane=mix(max(-R-offset,-width),min(R-offset,width),slice);
    #if INK==10
      // A breaking lip rolls back on itself, then collapses into the wash.
      float h=uv.x;
      float roll=smoothstep(.04,.47,t);
      float curl=sin(4.62*h);
      float reach=.23+.52*h+.12*roll+.22*curl;
      crossLane=side*width*reach;
    #endif
    float x=crossLane+offset;
    float span=sqrt(max(.0,R*R-x*x));
    float z=span*(uv.y*2.-1.);
    float w=abs(crossLane)/width;
    float phase=z*1.5+crossLane*.91-t*9.;
    float rough=.44*sin(phase)+.35*cos(z*3.79+crossLane*2.1+t*7.)+.21*sin(8.52*z-17.*t+crossLane*6.);
    float rise=1.-smoothstep(.18,.78,t);
    float y=.13+rise*(.18+.11*rough+.055*sin(z*2.4-11.*t+crossLane*5.)+.31*w*w);
    #if INK==9
      y=mix(y,.035,smoothstep(.83,1.,max(w,abs(uv.y*2.-1.))));
    #else
      float swell=.56+.24*sin(.84*z+side*1.7-5.*t)+.11*cos(1.46*z-7.*t)+.085*rough;
      float overturn=smoothstep(.43,1.,h);
      z+=overturn*(1.23+.37*sin(phase+side))*rise*min(1.,span*.15);
      crossLane+=side*(.31*sin(z*.92+side)+.09*rough)*h;
      float arc=sin(h*(1.92+roll*1.10));
      float lift=(.24+.76*smoothstep(0.,.175,t))*rise;
      y=.09+lift*arc*(.57+3.64*swell)*smoothstep(.0,.18,span)*(1.-smoothstep(.89,1.,abs(uv.y*2.-1.)));
      y+=h*.095*rough*rise;
    #endif
    p=vec3(crossLane,y,z);
  #elif INK==12
    // Hinged leaves. Keep the spine stationary throughout the turn.
    const float R=${rim};
    float x=mix(clamp(paint.x,-R,R),clamp(paint.y,-R,R),.5-.5*cos(3.14159265*uv.x));
    float z=(uv.y*2.-1.)*sqrt(max(0.,R*R-x*x));
    p=vec3(x-paint.x,(abs(paint.z)-1.)*uv.x*(.38*sin(uv.x*4.+time*5.+z*.4)+.17*sin(z*1.6)),z);
  #endif`

export const tideFragment = `
 #elif INK==9 || INK==10
   #if INK==10
     if(length(local.xz+vec2(dye.x,0.))>${rim})discard;
   #endif
   float age=dye.z;
   float across=abs(local.x)/abs(dye.y);
   vec2 current=vec2(local.z*.078-age*.57,across*.63-age*.94);
   #if INK==10
     current=vec2(local.z*.071-age*.53+.15*u*u,u*.29-age*.84);
   #endif
   vec2 eddy=flow(current,age*1.57);
   vec2 lace=flow(current*vec2(2.97,2.4)+.077*eddy,age*1.96);
   float noise=eddy.x*.52+lace.x*.31+lace.y*.17;
   float caustic=1.-smoothstep(.005,.053,abs(noise-.56));
   float depthTint=.43*eddy.x+.19*lace.y+.21*fresnel;
   float foam;
   #if INK==9
     float wash=abs(across-.06-1.68*age+.23*(eddy.x-.5));
     float shore=max(across,abs(v*2.-1.));
     float froth=max(smoothstep(.73,1.,shore),1.-smoothstep(.0,.32,wash));
     foam=smoothstep(.74,.95,noise+.44*froth)+.26*smoothstep(.91,1.,shore);
     foam+=.47*(1.-smoothstep(.11,.3,depth-eye.z));
     alpha*=.91+.085*eddy.x;
   #else
     float lip=u+.52*(noise-.5);
     foam=smoothstep(.5,.81,lip)+.41*smoothstep(.68,.86,noise);
     depthTint+=.18*u-.14*(1.-u);
     alpha*=smoothstep(.0,.19,u)*(1.-smoothstep(.87,1.04,lip));
     alpha*=.64+.31*noise;
     alpha*=1.-smoothstep(.59,.79,u)*smoothstep(.64,.83,lace.x);
     alpha*=1.-smoothstep(.93,.995,abs(v*2.-1.));
   #endif
   c=mix(vec3(.004,.046,.231),vec3(.034,.59,.78),smoothstep(.14,.89,depthTint));
   c+=vec3(.04,.36,.41)*(.56*caustic+.37*eddy.y+.23*fresnel);
   c=mix(c,vec3(.77,1.21,1.32),clamp(foam,0.,1.));
   c+=vec3(.64,.73,.61)*smoothstep(.77,.91,noise)*lace.y;
 #elif INK==11
   c*=.55+.68*fresnel+.31*shading;
   c+=vec3(.62,.81,.85)*smoothstep(.65,.93,v);
`

export function tideGroups(group, mobile) {
  const columns = mobile ? 84 : 160
  const grid = (u, v) => [u, 0, v]
  const drop = surface(6, 5, (u, v) => {
    const r = sin(Math.PI * v) * (0.69 + 0.52 * v)
    return [r * sin(TAU * u), v * 2 - 1, r * cos(TAU * u)]
  })
  return {
    wash: group('Undertow', surface(mobile ? 24 : 48, columns, grid), 9, 1, false, 0),
    breaker: group('Whitecaps', surface(mobile ? 12 : 22, columns, grid), 10, 2, false, 1),
    spray: group('Spindrift', drop, 11, mobile ? 128 : 280, false, 3),
    leaf: group('Gatefold', surface(mobile ? 28 : 64, 16, grid), 12, 4, false, 1),
  }
}

const { PI, sqrt, atan2 } = Math
const pearl = [0.89, 1.28, 1.54],
  turquoise = [0.13, 0.88, 1.29]
const sides = [-1, 1]
export function seaSpell(pool, pipe, mobile, white) {
  const random = rng(65432),
    seeds = Float32Array.from({ length: 1024 }, random)
  const dye = new Float32Array(3)
  return (m, i, a, f) => {
    const t = a.t - m.at,
      s = sin(m.yaw),
      c = cos(m.yaw)
    const axis = m.x * c - m.z * s,
      along = m.x * s + m.z * c
    const x = axis * c - f.ox,
      z = -axis * s - f.oz
    const span = sqrt(Math.max(0, rim * rim - axis * axis))
    // The low point of the chin is four units ahead and five below the pivot
    // at contact. Start on the far rim and land the chin on the locked mark.
    const run = Math.max(6, span + along - 3)
    function pose(age) {
      const u = clamp((age + 1.49) / 1.92)
      travel = along - 4 + (run * (u * 1.92 - 1.49)) / 1.49
      height = -1.78 + 7.68 * sin(PI * u) + 1.83 * smooth(-0.62, 0, age) * (1 - smooth(0, 0.26, age))
      pitch = -0.848 * cos(PI * u)
      roll = 0.174 * sin(5 * u)
      scale = smooth(-1.66, -1.18, age) * (1 - smooth(0.087, 0.52, age))
    }
    let travel, height, pitch, roll, scale
    pose(t)
    pool.whale(
      x + s * travel,
      height,
      z + c * travel,
      m.yaw,
      pitch,
      roll,
      1.36 * scale,
      1.3 * scale,
      1.39 * scale,
      white,
    )

    // Sample the moving flipper tips at emission time, including the skin
    // offsets from INK 1. Released drops retain momentum and fall freely.
    const count = mobile ? 18 : 36
    if (t > -1.56 && t < 0.47)
      for (let j = 0; j < count; j++) {
        const life = (j / count + t * 2.4 + 5) % 1
        const dt = life / 2.4
        pose(t - dt)
        if (scale < 0.2) continue
        const wave = (f.clock - dt) * 5.2 - 0.94 * 0.57
        const tail = 1 - smooth(-6, 0.61, -0.94)
        const radii = (0.018 + 0.052 * seeds[j]) * (1 - life * life) * scale
        for (const side of sides) {
          const X = (side * 4.325 + tail * 0.61 * cos(wave)) * scale * 1.36
          const Y = (-0.629 + tail * 1.23 * sin(wave) + 0.69 * cos(wave)) * scale * 1.3
          const Z = -0.94 * scale * 1.39
          const y = X * sin(roll) + Y * cos(roll)
          const U = X * cos(roll) - Y * sin(roll) + side * life * (0.14 + 0.48 * seeds[64 + j])
          const V = travel + Z * cos(pitch) + y * sin(pitch) + dt * 1.43
          const H = height + y * cos(pitch) - Z * sin(pitch) - dt * (2 + 2 * seeds[j] + 10 * dt)
          if (H > 0.09)
            pool.spray(
              x + c * U + s * V,
              H,
              z - s * U + c * V,
              m.yaw,
              0.56 - life,
              0,
              radii,
              2.3 * radii,
              radii,
              pearl,
              1 - life,
            )
        }
      }
    if (t >= -0.1 && t <= 0.75) pipe.focusImpact(m.x - f.ox, 0.67, m.z - f.oz, t, 0.92, false)
    if (t < 0) return
    dye[0] = axis
    dye[1] = m.w
    dye[2] = t
    pool.wash(x, 0, z, m.yaw, 0, 0, 1, 1, 1, dye, 1 - smooth(0.29, 0.859, t))
    for (const side of sides) {
      dye[1] = side * m.w
      pool.breaker(x, 0, z, m.yaw, 0, 0, 1, 1, 1, dye, 1 - smooth(0.28, 0.68, t))
    }
    for (let j = 0; j < (mobile ? 86 : 204); j++) {
      const b = seeds[205 + j],
        k = seeds[410 + j],
        side = j % 2 ? 1 : -1
      const age = t - 0.13 * seeds[j]
      if (age <= 0) continue
      const speed = 7 + 12 * k,
        vy = speed - 43 * age
      const h = 0.33 + age * (speed - 21.5 * age)
      if (h < 0.09) continue
      const vx = side * (1 + 4 * b)
      const U = side * (0.46 + 0.23 * seeds[615 + j]) * m.w + age * vx
      const V =
        (2 * seeds[820 + j] - 1) * sqrt(Math.max(0, rim * rim - (axis + U - age * vx) ** 2)) + 2.2 * age
      if (Math.abs(axis + U) >= rim) continue
      const r = (0.016 + 0.046 * b) * (1 - smooth(0.43, 0.8, t))
      pool.spray(
        x + c * U + s * V,
        h,
        z - s * U + c * V,
        m.yaw,
        0,
        -atan2(vx, vy),
        r,
        r * (1 + 0.19 * Math.abs(vy)),
        r,
        j % 3 ? pearl : turquoise,
        0.91,
      )
    }
  }
}
