import { portraitGLSL } from '../rift/meshy-face'
import { smooth } from '../combat'

// Bind-space measurements of the T3 manga face in mm. Open eyes, brows
// and the smile come straight from the 4K map, including in the close-up.
export function eyes(model, ink) {
  const mat = model.getObjectByProperty('isSkinnedMesh', true).material,
    base = mat.onBeforeCompile
  const expressionAmount = { value: [0, 0] },
    lift = { value: 0 }
  mat.customProgramCacheKey = () => 'Mirelle.Manga'
  mat.onBeforeCompile = (shader) => {
    base(shader)
    Object.assign(shader.uniforms, { lift, expressionAmount })
    shader.vertexShader =
      'uniform float lift;uniform vec2 expressionAmount;varying vec3 portraitPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    portraitPoint=position*1000.;
    float hem=smoothstep(.17,.285,length(position.xz))*(1.-smoothstep(1.03,1.20,position.y))*smoothstep(.82,.92,position.y);
    transformed.y+=hem*lift*(.062+.018*sin(9.*atan(position.z,position.x+.00001)));
    // Bridge the recessed iris while the lid sweeps down. Exclude bangs.
    float ax=abs(portraitPoint.x),ny=portraitPoint.y,nz=portraitPoint.z;
    float wink=smoothstep(14.,29.,ax)*(1.-smoothstep(81.,95.,ax))*
      smoothstep(1686.,1699.,ny)*(1.-smoothstep(1737.,1750.,ny))*
      smoothstep(23.,45.,nz)*(1.-smoothstep(107.,122.,nz));
    float depth=101.-.24*ax-.00135*ax*ax+.08*(ny-1718.);
    transformed.z=mix(transformed.z,.001*depth,wink*smoothstep(.18,.88,expressionAmount.x));
    `,
      )
    shader.fragmentShader =
      portraitGLSL +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 p=portraitPoint;
    float x=abs(p.x), y=p.y;
    float face=smoothstep(14.,39.,p.z)*(1.-smoothstep(109.,128.,x))*
      smoothstep(1597.,1620.,y)*(1.-smoothstep(1760.,1795.,y));
    vec3 ink=diffuseColor.rgb;
    if(expressionAmount.x>0. || expressionAmount.y>0.){
      vec2 eye=vec2(x-62.,y-1719.);
      vec3 skin=vec3(.952,.842,.797);
      skin-=vec3(.006,.18,.117)*spot(eye-vec2(7.,-40.),vec2(33.,15.));
      skin-=vec3(.04,.118,.103)*spot(eye-vec2(0.,12.),vec2(31.,13.));
      // Taper along the lower lash and leave the pink curls in front of the lid.
      float outer=smoothstep(72.,106.,x);
      float mask=smoothstep(14.,23.,x)*(1.-smoothstep(111.,118.,x))*
        smoothstep(1683.,1691.,y-16.*outer)*(1.-smoothstep(1749.,1756.,y))*
        (1.-smoothstep(106.,119.,p.z));
      // The painted wing extends beyond the temple onto the hair.
      float temple=smoothstep(88.,94.,x+.13*eye.y);
      vec3 curl=mix(vec3(.39,.048,.115),vec3(.91,.19,.37),smoothstep(91.,104.,x));
      skin=mix(skin,curl,temple);
      float pink=smoothstep(.04,.14,ink.b-ink.g)*smoothstep(.055,.2,ink.r-ink.g);
      mask*=1.-pink*smoothstep(93.,106.,x);
      ink=eyelid(ink,skin,eye,32.,23.,expressionAmount.x,mask);
      float lipY=y-1649.;
      float wipe=(1.-smoothstep(28.,36.,x))*(1.-smoothstep(6.,12.,abs(lipY)));
      float lip=softEdge(lipY+.011*x*x,.93)*(1.-smoothstep(10.,16.,x));
      vec3 mouth=vec3(.96,.84,.8)-vec3(.01,.068,.052)*spot(vec2(x,lipY+1.),vec2(16.,4.));
      ink=mix(ink,mix(mouth,vec3(.19,.042,.048),lip),expressionAmount.y*wipe);
    }
    vec3 finished=mix(ink,vec3(1.8,1.,.36),flash*.78)*(1.-shade);
    outgoingLight=mix(outgoingLight,finished,face);
    #include <opaque_fragment>
    `,
      )
  }
  return (f, v) => {
    const t = (f.clock + 1.57) % 3.78
    const lost = f.state === 'won'
    expressionAmount.value[0] = lost
      ? smooth(0.22, 0.72, f.result)
      : smooth(0.0, 0.076, t) * (1 - smooth(0.098, 0.186, t))
    expressionAmount.value[1] = lost ? smooth(0, 0.18, f.result) : 0
    ink.rim.value = 0.13 + v * 0.36
    lift.value = v
  }
}
