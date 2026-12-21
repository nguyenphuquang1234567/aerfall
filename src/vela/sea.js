// The painted sea is projected into the distant, opaque layer. The deck
// coordinates stay fixed on the ground even while the camera is craning.
export const seaGLSL = `
uniform vec4 vlTide,vlUp;
uniform sampler2D vlSky;
uniform vec2 vlEye,vlLens;
uniform vec3 vlOrigin;
vec3 invertSea(vec3 col,float depth,float ink){
  float alpha=vlTide.x;
  if(alpha<.001)return col;
  float t=vlTide.y;
  float rise=vlTide.z;
  vec2 uv=v-.5;
  float ratio=size.x/size.y;
  float elevation=dot(vlUp.xyz,vec3(uv*2.,1.));
  float y=vlUp.w+depth*elevation;
  vec2 p=vec2(.48+uv.x*min(.81,ratio*.64)+.09*sin(.81*t),.52+uv.y*.75+elevation*.225-.12*rise);
  p.y+=.062*sin(p.x*6.+t*1.8)-.04*cos(p.x*13.-t*1.27);
  vec2 n=texture2D(apAtlas,p*.88+vec2(.05*t,-.018*t)).ba-.5;
  vec3 sky=texture2D(vlSky,clamp(p+n*.023,.001,.999)).rgb;
  vec2 caustic=uv*vec2(1.47,.64)*min(1.3,depth*.124);
  float slice=texture2D(apAtlas,caustic*.44+n*.084+t*.033).r;
  float shimmer=exp(-abs(.49-slice)*46.);
  float rays=texture2D(apAtlas,vec2(p.y*.35,p.x-.31*p.y+t*.016)).g;
  sky=sky*1.38+vec3(.006,.083,.14)*(rays*rays+shimmer*.37);
  float radius=length(vec3(uv*vlLens,-1.)*depth-vlOrigin);
  float nearFloor=(1.-smoothstep(.016,.19,y))*(1.-smoothstep(6.7,10.1,radius));
  float figure=smoothstep(.018,.33,y)*(1.-smoothstep(9.,11.6,radius));
  float dim=smoothstep(2.,6.,depth);
  vec3 floorInk=mix(vec3(.012,.054,.109),vec3(.005,.191,.245),slice);
  vec3 deck=col*vec3(.085,.19,.31)+floorInk*.34+vec3(.005,.24,.31)*shimmer;
  vec3 under=mix(col*vec3(.11,.22,.45),sky,smoothstep(2.6,6.1,depth));
  under=mix(under,deck,nearFloor*(1.-smoothstep(vlEye.y-2.,vlEye.y+7.,depth)));
  float player=1.-smoothstep(1.15,3.36,abs(depth-vlEye.x));
  float victim=1.-smoothstep(1.35,2.43,abs(depth-vlEye.y));
  float actor=figure*max(max(victim,player),1.-dim);
  actor*=1.-smoothstep(.31,.47,abs(uv.x))*smoothstep(3.1,4.8,y);
  actor*=1.-smoothstep(4.08,4.75,y)*smoothstep(4.,7.,depth);
  actor*=1.-smoothstep(.31,.43,abs(uv.x))*smoothstep(7.,10.,depth);
  under=mix(under,col*vec3(1.18,1.11,1.05)+vec3(.14,.29,.285)*ink,actor);
  float cut=vlTide.w;
  if(cut>.0){
    float bright=dot(col,vec3(.23,.64,.13));
    vec3 frost=mix(vec3(.004,.017,.042),vec3(1.03,1.34,1.34),smoothstep(.37,.5,bright));
    vec3 breakwater=mix(vec3(.008,.016,.056),vec3(.96,.51,.17),smoothstep(.51,.522,slice));
    under=mix(under,mix(breakwater,frost,actor),cut);
  }
  return mix(col,under,alpha);
}`
