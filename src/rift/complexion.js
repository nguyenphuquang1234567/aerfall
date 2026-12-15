// _cheek is baked on the connected facial surface at pack time. It excludes
// the strands crossing the eyes and the earrings alongside the chin.
export function complexion(shader, rose, open, closed, blink) {
  Object.assign(shader.uniforms, {
    portraitOpen: { value: open },
    portraitClosed: { value: closed },
    lidMix: blink,
  })
  shader.vertexShader =
    'attribute float _cheek;varying float complexionWeight;varying vec3 facePoint,headKey;\n' +
    shader.vertexShader.replace(
      '#include <skinnormal_vertex>',
      `
 #include <skinnormal_vertex>
 facePoint=position*1000.;
 complexionWeight=_cheek;
 headKey=normalize(vec3(-.55,.65,.53)*mat3(modelMatrix)*mat3(skinMatrix));
 `,
    )
  shader.fragmentShader =
    `
 varying float complexionWeight;
 varying vec3 facePoint,headKey;
 uniform sampler2D portraitOpen,portraitClosed;
 uniform float lidMix;
 float dab(vec2 delta,vec2 width){
  vec2 p=delta/width;
  return exp(-dot(p,p));
 }
 ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 p=facePoint;
 const float rose=${rose ? '1.' : '0.'};
 float eyeHeight=1741.-4.*rose;
 float x=abs(p.x), y=p.y-eyeHeight;
 float coverage=smoothstep(.009,.41,complexionWeight);
 // T3 connects the swept fringe to the forehead on Sayo. Separate it
 // using the local depth of the eye sockets, including oblique views.
 if (rose<.5){
   float front=84.+y*.27-.0052*x*x;
   float strands=smoothstep(front+4.5,front+6.,p.z)*smoothstep(-5.,3.,y);
   float temple=(1.-smoothstep(39.,57.,x))*smoothstep(14.,27.,y)*smoothstep(58.,66.,p.z);
   coverage=max(coverage,temple);
   strands*=1.-smoothstep(.14,.48,diffuseColor.g)*smoothstep(-.5,12.,p.x);
   // The strands have pieces of the baked face on their tips. Restore
   // the ink value in front of the socket, leaving the eye below intact.
   float tip=(1.-smoothstep(25.,41.,x))*(1.-smoothstep(15.,35.,y))*smoothstep(-13.,-5.,y);
   float trim=smoothstep(87.,92.,p.z)*tip*(1.-smoothstep(2.,11.,p.x));
   strands=max(strands,trim);
   vec3 fringeColor=vec3(.018,.016,.034)*(.7+min(.48,diffuseColor.g*1.35))*(1.-shade)+flash*vec3(1.41,.74,.24);
   outgoingLight=mix(outgoingLight,fringeColor,trim);
   coverage*=1.-strands;
 } else {
   float forehead=(1.-smoothstep(44.,56.,x))*smoothstep(15.,28.,y)*(1.-smoothstep(98.,105.,p.z));
   coverage=max(coverage,forehead*smoothstep(44.,62.,p.z));
 }
 coverage*=1.-smoothstep(39.,72.,y);
 // Keep the satin colour through the seam at the fingertips.
 float glove=smoothstep(.755, .813, x*.001)*rose+(1.-rose)*smoothstep(.57,.685,x*.001);
 vec3 dye=mix(vec3(.023,.018,.037),vec3(.072,.008,.036),rose);
 outgoingLight=mix(outgoingLight,dye*(.44+min(.96,diffuseColor.r*1.75)+.31*max(normal.y,0.))*(1.-shade)+flash*vec3(1.41,.74,.24),glove*.72);
 if(coverage>.001){
   vec2 cheek=vec2(x,y);
   vec2 uv=vec2(.5+p.x/(176.+4.*rose),.5+y/(86.+13.*rose));
   vec4 art=mix(texture2D(portraitOpen,uv),texture2D(portraitClosed,uv),lidMix);
   art.a*=(1.-smoothstep(30.,39.,abs(y)))*(1.-smoothstep(62.,74.,x));
   vec3 headN=normalize(vec3(p.x*.011,y*.006,.71));
   float side=smoothstep(-.27,.68,dot(headN,headKey));
   float jaw=smoothstep(-91.,-53.,y);
   float temple=1.-smoothstep(47.,83.,x);
   float fringe=smoothstep(1.,47.,y+.31*x);
   vec3 skin=mix(vec3(1.,.723,.626),vec3(1.08,.694,.593),rose);
   skin*=mix(vec3(.77,.69,.819),vec3(1.035,1.,.986),side);
   skin*=mix(vec3(.77,.67,.76),vec3(1.),jaw*temple);
   skin*=mix(vec3(1.),vec3(.94,.74,.8),.69*fringe);
   skin=mix(skin,vec3(1.04,.282,.271),(.14+.165*rose)*dab(cheek-vec2(37.,-18.),vec2(20.,10.)));
   vec2 nose=vec2(p.x,p.y-(1710.-2.*rose));
   skin=mix(skin,vec3(.72,.276,.222),.37*dab(nose-vec2(2.,-.7),vec2(4.1,3.2)));
   skin=mix(skin,vec3(.69,.416,.362),.17*dab(nose-vec2(4.1,4.7),vec2(3.8,8.7)));
   skin=mix(skin,vec3(.46,.174,.163),.63*dab(nose-vec2(1.78,-1.15),vec2(1.4,1.46)));
   skin+=vec3(.17,.17,.16)*dab(nose-vec2(-1.97,3.1),vec2(1.3,2.02));
   float lipY=p.y-(1681.-2.*rose);
   float span=15.+4.4*rose;
   float curve=lipY-rose*2.36*pow(min(1.6,x/span),2.)+.11*cos(p.x*.46);
   float lipEnd=1.-smoothstep(.63,1.07,x/span);
   skin=mix(skin,vec3(.9,.248,.258),(.34+.19*rose)*dab(vec2(p.x,lipY+1.),vec2(span*.8,3.08)));
   skin=mix(skin,vec3(.226,.041,.069),lipEnd*(1.-smoothstep(.34,.86+min(1.,fwidth(curve))*.46,abs(curve))));
   skin+=vec3(.15,.12,.095)*dab(vec2(p.x+1.,lipY+2.3),vec2(3.91,.65));
   vec3 finish=mix(skin,art.rgb,art.a);
   finish=mix(finish,vec3(1.8,1.,.36),flash*.78)*(1.-shade);
   outgoingLight=mix(outgoingLight,finish,coverage);
 }
 #include <opaque_fragment>`,
    )
}
