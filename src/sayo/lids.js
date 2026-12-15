// Coordinates in millimetres on Sayo's T3 head. The fold in the eye socket
// carries stray skin and sclera texels even before rigging. Sample the actual
// iris inside the lids, rejecting those texels, and keep the fringe in front.
export const sayoLids = `
 vec3 p=portraitPoint;
 float x=abs(p.x),y=p.y-1741.;
 float face=max(smoothstep(.005,.39,portraitRegion),smoothstep(-110.,-84.,y)*.895);
 if(x>560.) {
   float glove=smoothstep(570.,685.,x);
   vec3 dye=vec3(.023,.018,.037);
   outgoingLight=mix(outgoingLight,dye*(.44+min(.96,diffuseColor.r*1.75)+.31*max(normal.y,0.))*(1.-shade)+flash*vec3(1.41,.74,.24),glove*.72);
 }
 vec3 ink=diffuseColor.rgb;
 if(x<80. && y> -22. && y<50. && p.z>24.){
   float front=84.+y*.27-.0052*x*x;
   float fringe=smoothstep(front+2.5,front+3.8,p.z)*smoothstep(-16.,-11.,y)*(1.-smoothstep(9.,19.,p.x));
   float fringeTip=fringe*max(smoothstep(-70.,-55.,p.x),smoothstep(72.,84.,p.z))*(1.-smoothstep(31.,49.,y))*
     smoothstep(-8.,-4.,y+max(0.,-p.x-2.)*.76);
   vec3 hair=mix(vec3(.012,.014,.024),vec3(.026,.03,.051),smoothstep(.005,.055,ink.g));
   // Clean both sides of the lock. The temple behind it also contains
   // a fragment of the baked brow on the face itself.
   float temple=smoothstep(4.,15.,-p.x)*(1.-smoothstep(48.,59.,x))*
     smoothstep(-12.,-7.,y)*(1.-smoothstep(27.,37.,y));
   vec3 original=mix(ink,vec3(.908,.726,.678),temple);
   original=mix(original,hair,fringe*temple);

   float close=expressionAmount.x;
   float u=(x-20.)/42.;
   float t=clamp(u,0.,1.);
   float arch=4.*t*(1.-t);
   float rest=-3.1-2.35*arch+8.*t*t*t;
   float upper=mix(-4.6+15.5*t+3.85*arch,rest,close);
   float lower=mix(-4.6-4.75*arch+15.5*t*t*t*t*t,rest,close);
   float edge=y-upper;
   float area=smoothstep(10.,18.,x)*(1.-smoothstep(70.,76.,x))*
     smoothstep(-17.,-11.,y)*(1.-smoothstep(10.,14.,y-.25*(x-25.)));
   // Extend just the outer canthus so none of the old lashes show
   // through the skin when the upper lid drops.
   area=max(area,smoothstep(46.,60.,x)*(1.-smoothstep(71.,75.,x))*
     smoothstep(-5.,4.,y)*(1.-smoothstep(18.,22.,y)));
   // Exclude the loose lock running down the side of the left cheek.
   area*=smoothstep(-69.,-65.,p.x+.24*y)*(1.-fringe);
   float aa=clamp(.55*fwidth(y),.18,1.8);
   float span=smoothstep(-.02,.09,u)*(1.-smoothstep(.96,1.04,u));
   vec3 skin=vec3(.951,.79,.736)-vec3(.004,.087,.073)*smoothstep(38.,68.,x);
   skin-=vec3(.042,.143,.126)*spot(vec2(x-45.,edge-2.),vec2(25.,5.));
   skin-=vec3(.134,.223,.191)*softEdge(edge-4.4-.7*arch,.36)*arch;
   float gap=min(-edge,y-lower);
   float open=smoothstep(-aa,aa,gap)*(1.-smoothstep(.9,1.,close))*step(0.,u)*step(u,1.);
   vec3 white=mix(vec3(.984,.943,.94),vec3(.56,.425,.45),.72*smoothstep(-5.,0.,edge));
   // Keep the Meshy red, flecks and reflections. Blend across the broken
   // horizontal strip with the gradient between the two intact rims.
   vec2 q=vec2(x-38.5-y*.18,y-1.);
   float iris=length(q/vec2(9.75,12.8));
   vec3 ruby=mix(vec3(.038,.002,.006),vec3(.55,.08,.049),(1.-smoothstep(-9.,5.,q.y)));
   ruby*=1.-.68*smoothstep(.72,1.,iris);
   float clean=smoothstep(.01,.095,ink.r-ink.g)*(1.-smoothstep(.09,.29,ink.g));
   ruby=mix(ruby,ink,.44*clean);
   ruby*=1.-.46*spot(q,vec2(3.6,5.));
   ruby+=vec3(.31,.104,.063)*spot(q-vec2(-2.,-6.3),vec2(4.1,1.4));
   ruby=mix(ruby,vec3(1.,.93,.89),1.-smoothstep(1.22-aa,1.84+aa,length(q-vec2(2.1,1.85))));
   vec3 eye=mix(white,ruby,1.-smoothstep(.96-aa*.1,1.+aa*.1,iris));
   ink=mix(skin,eye,open);
   float lowerInk=softEdge(y-lower,.39+1.17*t*t)*span*(.22+.75*smoothstep(.48,.87,t))*(1.-close);
   ink=mix(ink,vec3(.066,.025,.025),lowerInk);
   float lash=softEdge(edge-.44, .58+1.12*t)*span;
   float wing=edge-.55-max(0.,u-1.)*24.;
   lash=max(lash,softEdge(wing,1.85*(1.-smoothstep(.93,1.14,u)))*smoothstep(.85,.98,u)*(1.-smoothstep(1.08,1.14,u)));
   lash=max(lash,lashTip(edge,u,.76,.97,4.7));
   lash=max(lash,lashTip(edge,u,.87,1.06,4.25));
   ink=mix(ink,vec3(.037,.009,.016),lash);
   ink=mix(original,ink,area);
   ink=mix(ink,hair,fringeTip);
   face=max(face,max(temple,max(area,fringeTip)));
 }
`
