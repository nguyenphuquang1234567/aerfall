import { sayoLids } from '../sayo/lids'
import { smooth } from '../combat'

// Face coordinates are measured in the original Meshy bind pose. They travel
// with the skinned mesh, including the lashes in profile and during head turns.

export const portraitGLSL = `
varying vec3 portraitPoint;
uniform vec2 expressionAmount;
float softEdge(float d,float w){
  float aa=clamp(fwidth(d)*.62,.24,1.43);
  return 1.-smoothstep(max(0.,w-aa),w+aa,abs(d));
}
float spot(vec2 delta,vec2 width){
  vec2 u=delta/width;
  return exp(-dot(u,u));
}
// A tapered flick that follows the moving upper lid through the blink.
float lashTip(float edge,float u,float start,float end,float rise){
  float t=clamp((u-start)/(end-start),0.,1.);
  return softEdge(edge-.42-rise*t*t,1.32*(1.-t))*smoothstep(0.,.19,t)*(1.-smoothstep(.83,1.,t));
}
// The upper lid settles first, then the lower lid meets it. The moving
// boundary conceals the baked iris before the resting lash line appears.
vec3 eyelid(vec3 base,vec3 skin,vec2 eye,float halfWidth,float halfHeight,float amount,float area){
  float u=eye.x/halfWidth;
  float end=smoothstep(-1.,-.46,u)*(1.-smoothstep(.82,1.06,u));
  float arc=halfHeight*(.28*u*u+.073*u-.29);
  float upper=arc+halfHeight*1.73*(1.-amount);
  float down=arc-halfHeight*1.24*(1.-amount);
  float margin=min(upper-eye.y,eye.y-down);
  float aa=min(1.8,max(.34,fwidth(margin)*.6));
  // Close the corners first to hide the painted wing before the iris.
  float aperture=1.-smoothstep(.68, .96,amount+.31*smoothstep(.6,1.2,abs(u)));
  float covered=1.-smoothstep(-aa,aa,margin)*aperture;
  float blend=area*smoothstep(.0,.26,amount);
  vec3 result=mix(base,skin,blend*covered);
  float fold=softEdge(eye.y-upper-halfHeight*.32,.56)*end;
  result*=1.-vec3(.12,.23,.2)*fold*blend;
  float lash=softEdge(eye.y-upper,halfWidth*.06*(.19+.82*end+.22*u))*end;
  float tip=softEdge(eye.y-upper-halfHeight*(u-.68)*.59,.83)
     *smoothstep(.66,.76,u)*(1.-smoothstep(.89,1.09,u));
  lash=max(lash,lashTip(eye.y-upper,u,.38,.73,6.2));
  lash=max(lash,lashTip(eye.y-upper,u,.61,.94,7.1));
  lash=max(lash,lashTip(eye.y-upper,u,.79,1.09,6.2));
  return mix(result,vec3(.041,.018,.031),max(lash,tip)*blend);
}
`

const nemi = `
 vec3 p=portraitPoint;
 float x=abs(p.x),y=p.y;
 float face=smoothstep(18.,42.,p.z)*(1.-smoothstep(104.,123.,x))*
     smoothstep(1489.,1512.,y)*(1.-smoothstep(1669.,1712.,y));
 vec3 ink=diffuseColor.rgb;
 if(expressionAmount.x>0. || expressionAmount.y>0.){
   vec2 eye=vec2(x-55.,y-1621.);
   vec3 skin=vec3(.99,.849,.786);
   skin-=vec3(.019,.184,.121)*spot(eye-vec2(3.,-32.),vec2(22.,14.));
   skin-=vec3(.066,.14,.127)*spot(eye-vec2(0.,12.),vec2(29.,11.));
   float mask=smoothstep(10.,19.,x)*(1.-smoothstep(112.,119.,x))*
     smoothstep(1589.,1597.,y)*(1.-smoothstep(1643.,1650.,y-.29*max(x-49.,0.)));
   // Preserve the pale hair falling over the outer eye.
   mask*=1.-smoothstep(111.,122.,p.z)*smoothstep(1633.,1652.,y);
   float corner=smoothstep(88.,100.,x);
   mask*=1.-corner*smoothstep(.43,.63,ink.g)*smoothstep(.49,.68,ink.r);
   skin=mix(skin,vec3(.882,.876,.768),corner);
   face=max(face,mask*expressionAmount.x*smoothstep(34.,50.,p.z));
   ink=eyelid(ink,skin,eye,33.,22.,expressionAmount.x,mask);
   float lipY=y-1555.;
   float wipe=(1.-smoothstep(26.,35.,x))*(1.-smoothstep(7.,13.,abs(lipY)));
   float lip=softEdge(lipY+.014*x*x,1.)*(1.-smoothstep(10.,16.,x));
   vec3 mouth=vec3(.976,.838,.778)-vec3(.017,.08,.072)*spot(vec2(x,lipY+1.),vec2(16.,3.7));
   ink=mix(ink,mix(mouth,vec3(.16,.049,.054),lip),expressionAmount.y*wipe);
 }
`
export function portrait(model, sayo = false) {
  const mat = model.getObjectByProperty('isSkinnedMesh', true).material
  const paint = mat.onBeforeCompile,
    expressionAmount = { value: [0, 0] }
  mat.customProgramCacheKey = () => (sayo ? 'Sayo.Meshy' : 'Nemi.Meshy')
  mat.onBeforeCompile = (shader) => {
    paint(shader)
    shader.uniforms.expressionAmount = expressionAmount
    shader.vertexShader =
      'uniform vec2 expressionAmount;varying vec3 portraitPoint;\n' +
      (sayo ? 'attribute float _cheek;varying float portraitRegion;\n' : '') +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    portraitPoint=position*1000.;
    ${
      sayo
        ? 'portraitRegion=_cheek;'
        : `
    // On this rig the lashes and iris sit on separate depth layers.
    // Roll the lid across that recess to avoid a split lash in profile.
    float nx=abs(portraitPoint.x),ny=portraitPoint.y;
    float wink=smoothstep(8.,18.,nx)*(1.-smoothstep(86.,96.,nx))*
      smoothstep(1587.,1602.,ny)*(1.-smoothstep(1633.,1649.,ny))*smoothstep(16.,44.,portraitPoint.z);
    float lidDepth=123.-.55*nx-.0015*nx*nx;
    transformed.z=mix(transformed.z,.001*lidDepth,wink*smoothstep(.28,.92,expressionAmount.x));
    `
    }
   `,
      )
    shader.fragmentShader =
      portraitGLSL +
      (sayo ? 'varying float portraitRegion;\n' : '') +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     ${sayo ? sayoLids : nemi}
     // Keep the painted gradients. Never threshold the triangle normals
     // across a cheek, even at the arena's extreme side-light angles.
     vec3 finished=mix(ink,vec3(1.8,1.,.36),flash*.78)*(1.-shade);
     outgoingLight=mix(outgoingLight,finished,face);
     #include <opaque_fragment>
    `,
      )
  }
  return (f) => {
    const lost = f.state === 'won'
    const blink = (f.clock + 0.79) % 4.16
    const lid = lost
      ? smooth(0.18, 0.53, f.result)
      : sayo
        ? smooth(0, 0.078, blink) * (1 - smooth(0.101, 0.206, blink))
        : 0
    const t = f.cast?.t
    expressionAmount.value[0] =
      sayo && f.cast?.id === 'alibi'
        ? smooth(0.02, 0.21, t) * (1 - smooth(0.87, 1.04, t)) +
          smooth(7.46, 7.72, t) * (1 - smooth(10.54, 10.67, t))
        : lid
    expressionAmount.value[1] = lost ? smooth(0, 0.14, f.result) : 0
  }
}
