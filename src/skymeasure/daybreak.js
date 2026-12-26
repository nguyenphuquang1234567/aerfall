// Painted theatre behind the actual opaque combatants. tx.x is the action
// frame. The sun contracts onto the *projected* point after the aerial catch.
export const daybreak = /* glsl */ `
uniform vec4 tx;
uniform vec3 txPoint;
float txEdge(float t,float x){return smoothstep(t-.0016,t+.0016,x);}
float txLine(float d,float width){return 1.-txEdge(width,abs(d));}
vec3 txPagoda(vec3 c,vec2 p,float w,vec3 dark,vec3 gold){
  // The curved ridges, tile rows, finials, colonnades and suspended chimes
  // repeat on each storey. Each storey is narrower than the one below it.
  vec2 q=p/w;
  float a=abs(q.x);
  if(a>1.31||q.y>3.61||q.y< -3.7)return c;
  float tier=clamp(floor((q.y+.12)/.48),0.,4.);
  float x=a/(1.-tier*.095);
  float y=q.y-.48*tier;
  float top=step(3.99,tier);
  float ridge=.109+.15*exp(-5.5*x)+.207*x*x*x*x;
  float eave=1.-txEdge(1.037,x);
  float slats=txLine(fract(x*15.)-.5,.155);
  float trim=txLine(y+.048,.014)+txLine(y+.098,.01);
  vec3 wall=mix(dark, gold, .64*slats*txEdge(-.027,y)+.38*trim);
  // Below the lowest eave, thin piers disappear into the cloud bank.
  float mist=1.-smoothstep(.11,1.08,-y);
  float pillars=mix(.38+.46*slats,1.,smoothstep(-.43,-.07,y));
  c=mix(c,wall,(1.-txEdge(.57,x))*mist*pillars*(1.-txEdge(.25,y)));
  float rib=txLine(fract(23.*(x-.23*y))-.5,.056);
  float roof=txEdge(ridge-.083,y)*(1.-txEdge(.352-.27*x+.089*top+.258*x*x*x*x,y));
  c=mix(c,dark+gold*(rib*.16+.05),eave*roof);
  float lip=txLine(y-ridge+.056,.015)+.72*txLine(y-ridge+.09,.007);
  c=mix(c,gold,min(1.,lip)*eave);
  float chime=txLine(x-.955,.007)*txEdge(-.08,y)*(1.-txEdge(.223,y));
  chime=max(chime,txLine(x-.955,.034)*(1.-txEdge(.067,abs(y-.041))));
  c=mix(c,gold,chime);
  float spire=txLine(x,.014)*txEdge(.21,y)*(1.-txEdge(1.19,y));
  float finial=txLine(x,.056+.049*sin(44.*y))*txEdge(.39,y)*(1.-txEdge(.79,y));
  return mix(c,gold,top*max(spire,finial));
}
vec3 txHeaven(vec3 col,float z){
  if(tx.x<.5)return col;
  float f=tx.x;
  float rise=smoothstep(44.,88.,f);
  float closeSun=smoothstep(193.,228.,f);
  float crash=smoothstep(244.,261.,f);
  float fade=rise*(1.-smoothstep(270.,311.,f));
  float aspect=size.x/max(1.,size.y);
  vec2 p=(v-.5)*vec2(aspect,1.);
  vec2 sc=mix(vec2(.044,.084+.085*smoothstep(78.,116.,f)),(txPoint.xy-.5)*vec2(aspect,1.),closeSun);
  vec2 sun=p-sc;
  float r=length(sun);
  float a=atan(sun.y,sun.x+.00001);
  float rad=mix(.371,.041,closeSun)+.011*sin(f*.069);
  vec3 dark=vec3(.005,.021,.039),haze=vec3(.97,.388,.109),foil=vec3(1.53,.822,.267);
  float gran=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  vec2 n=texture2D(apAtlas,p*.83+vec2(f*.00021,-.02)).rg;
  float rays=texture2D(apAtlas,vec2(r*.057-f*.00032,a*1.91)).g;
  float y=p.y+.055*(n.x-.51);
  vec3 sky=mix(vec3(.61,.055,.014),vec3(.043,.009,.032),smoothstep(-.22,.52,y+.23*closeSun));
  sky=mix(sky,vec3(.009,.049,.074),closeSun*.94);
  sky+=vec3(.39,.145,.033)*(.63*rays+.28*gran+.39)*exp(-3.8*r);
  float teeth=step(.92,cos(a*88.))*.009;
  float rim=txLine(r-rad-.018,.0016)+txLine(r-rad-.031,.0007+teeth);
  float sunEdge=r-rad+.003*(gran-.5);
  vec3 disc=mix(vec3(1.62,.89,.32),vec3(1.17,.18,.032),smoothstep(-.23,.35,-sun.y));
  disc+=vec3(.29,.26,.13)*(n.x+.29*gran);
  sky=mix(sky,disc,(1.-txEdge(0.,sunEdge)));
  sky+=foil*min(1.,rim)*.72+vec3(1.62,.57,.11)*exp(-abs(sunEdge)*93.);
  // Layered mineral mountains. Thin highlighted ledges dissolve into mist.
  vec2 q=p+vec2(.042*tx.w+.012*sin(.026*f),.025+.18*rise-.279*crash);
  for(int i=0;i<3;i++){
    float k=float(i);
    float h=texture2D(apAtlas,vec2(q.x*(.34+.08*k),.31*k+.047)).r;
    float ridge=.064+.137*k+.128*sin(q.x*4.1+1.6*k)+.24*h-.43*abs(q.x)+.016*n.y;
    float gap=q.y+ridge;
    vec3 pigment=mix(dark,vec3(.56,.18,.061),.63-.245*k);
    pigment=mix(pigment,dark,.55*closeSun);
    pigment+=haze*(.038*gran+.086*n.y+.08*txLine(fract(gap*31.+.2*n.x)-.5,.071));
    sky=mix(sky,pigment,(1.-txEdge(.0,gap))*.87);
    sky+=foil*txLine(gap,.0016)*.38;
  }
  vec3 obsidian=mix(vec3(.084,.011,.017),dark,.31+.67*closeSun);
  sky=txPagoda(sky,q-vec2(-.592,-.195),.179,obsidian,foil*.77);
  sky=txPagoda(sky,q-vec2(.623,-.083),.147,obsidian,foil*.78);
  sky=txPagoda(sky,q-vec2(.377,-.207),.099,obsidian*.8,foil*.53);
  // Horizontal scudding ribbons of cloud and gilded edges in front of the roofs.
  vec2 fogUV=q*vec2(.296,1.49)+vec2(-f*.00054,.118);
  vec4 swirl=texture2D(apAtlas,fogUV);
  float stratus=texture2D(apAtlas,fogUV+.034*(swirl.ba-.5)).g;
  float mist=(stratus-.56)*.56-q.y*.76+.036;
  sky=mix(sky,mix(vec3(.126,.031,.053),haze,.27+.26*swirl.r),.77*smoothstep(.0,.052,mist));
  sky+=foil*txLine(mist,.0034)*.32;
  float cloudFloor=1.-smoothstep(-.36,-.035,q.y+.124*n.x+.034*n.y);
  sky=mix(sky,mix(vec3(.109,.017,.019),vec3(.38,.112,.048),n.g)*(1.-.73*closeSun),cloudFloor);
  sky*=.924+.088*gran;
  float farInk=smoothstep(tx.y+1.7,tx.y+5.4,z);
  float l=dot(col,vec3(.22,.65,.13));
  vec3 foreground=col*mix(vec3(.99,.76,.69),vec3(.49,.63,.78),closeSun)+.024*haze;
  foreground=mix(foreground,mix(dark,haze,.61*l),.55*crash);
  col=mix(col,mix(foreground,sky,farInk),fade);
  // The stolen light leaves the sky, carried by the point until impact.
  if(f>191.&&f<261.&&txPoint.z>.0){
    float point=smoothstep(191.,224.,f)*(1.-smoothstep(254.,261.,f));
    vec2 rel=p-(txPoint.xy-.5)*vec2(aspect,1.);
    float u=length(rel);
    col+=point*vec3(3.27,.86,.16)*(exp(-u*23.)+.56*exp(-abs(rel.y)*204.-abs(rel.x)*6.));
  }
  if(tx.z>.0){
    vec3 wood=mix(vec3(.042,.003,.011),vec3(1.54,.96,.43),smoothstep(.27,.33,l+.064*gran))*(1.-.93*farInk);
    col=mix(col,wood,tx.z);
  }
  return col;
}`
