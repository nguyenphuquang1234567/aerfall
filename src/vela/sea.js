// The painted ceiling and the horizon belong to the distant world. Keep
// the floor, target and Liora at their actual opaque depth throughout.
export const seaGLSL = `
uniform vec4 vlTide,vlUp;
uniform sampler2D vlSky;
uniform vec2 vlEye,vlLens;
uniform vec3 vlOrigin;

// The taut string slices the ocean open. Project its foot at the target,
// then split both halves from there, even during a banked landing.
vec3 daybreak(vec3 water,vec3 sky,float floorMask,float t,float cut,float ratio){
  vec2 heel=vlOrigin.xy/(max(.06,-vlOrigin.z)*vlLens);
  vec2 xy=(v-.5-heel)*vec2(ratio,1.);
  xy.y+=xy.x*vlUp.x;
  float y=xy.y-.075;
  float x=xy.x;
  float tower=smoothstep(.51,1.25,ratio);
  float wind=abs(x);
  float age=t-3.66;
  float split=smoothstep(-.013,.31,age);
  float hold=smoothstep(-.19,-.073,age)*(1.-smoothstep(-.01,.031,age));
  vec3 dark=vec3(.002,.008,.036);
  water=mix(water,dark,hold*.82);
  vec2 edge=texture2D(apAtlas,vec2(.05*y,t*.017+y*.47)).rg-.5;
  float vein=abs(x+.043*edge.x+.014*edge.y+.003*sin(y*68.));
  float arc=(.41+abs(y-.04)*.79+edge.x*.18)*split*(.39+.61*tower);
  float seam=vein-arc;
  float trace=smoothstep(.0,.23,t-3.21)*smoothstep(-.14,.1,y+smoothstep(3.28,3.59,t)-.74);
  float flare=(1.-smoothstep(.001,.005,abs(seam)))+.28*exp(-abs(seam)*68.);
  vec3 gold=vec3(3.25,1.74,.36);
  water+=gold*trace*flare*(1.-smoothstep(.15,.44,age));
  if(age<-.015) return water;

  // Long, wind-sheared clouds against a rising disk. Break its reflection
  // into thin horizontal strokes on the water below the target.
  float lake=max(floorMask,1.-smoothstep(-.004,.001,y));
  float ripple=1.+max(.0,-y)*4.;
  vec2 drift=texture2D(apAtlas,xy*vec2(.63,6.3)+vec2(.01,-.14)*age).rg;
  vec2 rippleUV=xy*vec2(1.51,19.)+vec2(drift.x*.16,-.69*age);
  float facet=texture2D(apAtlas,rippleUV).g;
  float swell=(.24*(drift.r-.5)+.12*(facet-.5))*ripple;
  vec2 q=vec2(x+lake*swell,mix(y,abs(y)*.84+.032*facet,lake));
  float sunY=(.072+.124*smoothstep(.0,.47,age)-.125*smoothstep(.7,1.32,age))*(.48+.52*tower);
  float sunR=mix(.126,.212,smoothstep(.0,.31,age))*(.55+.45*tower);
  float sun=length(q-vec2(0.,sunY));
  float above=smoothstep(.01,.65,q.y);
  float n=texture2D(apAtlas,q*vec2(.67,3.)+drift*.027+vec2(age*.047,.0)).r;
  float d=texture2D(apAtlas,q*vec2(.38,10.)+vec2(n*.39,q.x*.31)+.037*age).g;
  float strand=n*.43+d*.51+.073*sin(26.*q.y+.33*age+q.x*1.7);
  float clouds=smoothstep(.432,.457,strand);
  vec3 fire=mix(vec3(1.65,.61,.107),vec3(.89,.086,.034),smoothstep(.0,.35,q.y));
  fire=mix(fire,vec3(.032,.016,.091),smoothstep(.18,.66,q.y+.12*wind));
  fire+=sky*vec3(.76,.13,.042)*.42;
  fire+=vec3(.38,.14,.026)*exp(-abs(sun-sunR)*13.);
  vec3 amber=mix(vec3(2.68,.52,.049),vec3(3.3,2.12,1.03),smoothstep(.0,.53,q.y));
  float disc=1.-smoothstep(-.001,.001,sun-sunR);
  fire=mix(fire,amber,disc);
  float shadow=clouds*(.25+.67*above)*(.51+.49*smoothstep(.04,.39,abs(q.x)));
  fire=mix(fire,vec3(.083,.018,.069)+vec3(.22,.014,.006)*(1.-above),shadow);
  fire+=vec3(1.16,.52,.067)*(1.-smoothstep(.0,.012,abs(strand-.444)))*(.42+.58*above);
  fire+=gold*(1.-smoothstep(.0,.0028,abs(sun-sunR)))*.46;
  // Cut paper silhouettes along the vanishing point.
  float hill=.014+abs(q.x)*(.13+.087*sin(21.*q.x))+.068*texture2D(apAtlas,vec2(.3,2.4*q.x)).g;
  fire=mix(fire,vec3(.32,.054,.063),.76*(1.-smoothstep(.0,.003,q.y-hill)));
  fire=mix(fire,vec3(.024,.019,.073),.94*(1.-smoothstep(.0,.002,q.y-hill*.53-.01*sin(q.x*31.))));
  vec3 reflection=mix(water*.35,dark,.61)+vec3(.021,.04,.076)*facet;
  float glitter=smoothstep(.34,.71,facet)*exp(-abs(q.x)*7.);
  reflection+=vec3(1.62,.43,.052)*glitter;
  reflection+=fire*(.095+.72*glitter)*smoothstep(.26,.52,drift.r);
  fire=mix(fire,reflection,lake);
  float gate=1.-smoothstep(-.005,.001,seam);
  gate=max(gate,smoothstep(.23,.46,age));
  vec3 painted=mix(water,fire,gate);
  painted+=gold*flare*trace*(1.-smoothstep(.13,.44,age));
  if(cut>.001){
    // An ink impression of the two bending limbs. The negative-space
    // channels converge on the same point as the falling leviathan.
    vec2 printUV=vec2(x,y-.024);
    float rake=abs(x)*(.18+.73*abs(x));
    float pulp=texture2D(apAtlas,printUV*vec2(2.4,5.6)).r;
    float brush=printUV.y-rake+.12*(pulp-.5)*(.19+wind);
    float stripe=abs(brush+.014*sin(46.*x));
    float carving=1.-smoothstep(.002,.013,stripe);
    float crack=1.-smoothstep(.001,.009,vein);
    float lash=smoothstep(.0,.02,brush)*(1.-smoothstep(.04,.38,brush));
    vec3 proof=mix(vec3(.0,.001,.012),vec3(1.59,.084,.009),lash*smoothstep(.06,.19,wind));
    proof+=vec3(3.05,1.56,.28)*(crack+carving);
    proof+=vec3(1.57,1.06,.48)*exp(-abs(y+.032)*231.);
    painted=mix(painted,proof,cut);
  }
  // The last glint slips under the horizon before the arena returns.
  return mix(clamp(painted,0.,5.),water,smoothstep(.86,1.233,age+.094*abs(x)+.12*y));
}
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
  if(t>3.21)under=daybreak(under,sky,nearFloor,t,vlTide.w,ratio);
  vec3 hero=col*vec3(1.18,1.11,1.05)+vec3(.14,.29,.285)*ink;
  float dawn=smoothstep(3.65,3.89,t)*(1.-smoothstep(4.38,4.91,t));
  hero=hero*mix(vec3(1.),vec3(.84,.68,.69),dawn)+vec3(2.,.67,.095)*ink*dawn;
  hero=mix(hero,vec3(.005,.009,.029)+ink*vec3(2.52,1.67,.5),vlTide.w);
  under=mix(under,hero,actor);
  return mix(col,under,alpha);
}`
