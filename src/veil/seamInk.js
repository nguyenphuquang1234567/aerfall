// Painted onto the existing transparent warning layer. q is measured from
// the aim point in court units. Only the colour of the paving changes.
export const seamInk = `
vec4 paintSeam(vec2 q, float w, float trim, float hold, float hurry, float hit){
 float z=q.y, x=q.x/w, r=abs(x);
 float speed=age*(1.-.66*quiet);
 float echo=step(1.5,cutIndex);
 float parry=echo*mirrorLine;
 float moving=1.-.67*quiet;
 float endFade=1.-parry*smoothstep(2.68,4.35,abs(z));
 vec3 night=vec3(.003,.0007,.013);
 vec3 garnet=vec3(.8,.004,.067);
 vec3 violet=vec3(.27,.019,.89);
 vec3 silk=mix(garnet,violet,echo);
 vec3 gilt=vec3(1.61,.51,.27);
 // Satin threads pull tight over moving ink. The outline follows the
 // exact signed damage edge, independent of the flow field.
 vec2 fiber=ink(vec2(z*.064-.19*speed,x*.17+.042*sin(z*.92)),.74*speed);
 float tide=.31+.094*sin(z*1.28-speed*2.)+.22*(fiber.r-.5)+.19*(fiber.g-.5);
 float body=tide+.073*hurry-.13*hold;
 float stain=1.-smoothstep(body-.08,body,r);
 float thread=fract(.37*z)-.5;
 float stitch=border(thread-.38*x,.007)+.64*border(thread+.38*x,.006);
 float clasp=abs(abs(thread)-.247)+abs(r-.64)*.56;
 float tension=smoothstep(.04,.65,progress)*(1.-smoothstep(-.131,-.041,age));
 float lace=stitch*(1.-smoothstep(.61,.68,r))+border(clasp-.062,.009);
 float lip=exp(-4.*abs(1.-r));
 vec3 warn=mix(garnet*(.26+.34*lip+.29*fiber.r),night,stain);
 warn+=silk*(.26*exp(-6.*abs(r-body))+.71*border(r-body,.006));
 warn+=gilt*tension*lace;
 warn*=1.-.83*hold;
 warn+=trim*vec3(2.79,.29,.15)+gilt*border(q.x,.013+.022*hit)*(.52+hurry+hit);
 float mask=max(trim,(1.-smoothstep(.991,1.,r))*(.69+.19*stain));

 // Do not sample the second flow field during the warning.
 if(age<=0. && mirrorLine<.5)
   return vec4(clamp(warn,vec3(.0),vec3(5.8)),clamp(mask*opacity,.0,1.));

 // A mirrored fan of quill strokes opens on the two sides of the cut.
 // Its tips lag behind the spine. The echo combs back toward the knot.
 float path=mix(z, -abs(z),echo);
 float t=age-.002*clamp(path,-14.,14.);
 float fan=smoothstep(-.026,.152,t);
 float fade=smoothstep(.221,.635,t);
 float breath=fan*(1.-.54*fade)*moving;
 float roll=r+.028*sin(z*1.32+speed*2.)*(.38+.62*breath);
 // Each vane is bowed in the direction of travel. Continuous distance at
 // the repeat boundary lets the tips taper without popping on a fast pan.
 float bow=roll*(1.57-.41*roll)-.075*sin(roll*5.6)+.16*fade*roll*moving;
 float curl=path*.348+bow+.12*sin(path*.89)+breath*(.52-.48*roll);
 float barb=fract(curl+.11*(fiber.r-.5)+.04*sin(3.4*roll+z));
 float quill=abs(barb-.5)*2.;
 float satin=sin(3.14159*barb);
 float lengthwise=.66+.113*sin(1.71*path+.52)+.094*cos(.66*path);
 float edgeDistance=.27+lengthwise*(1.-quill)+.11*(fiber.r-.5);
 float field=(.24+1.045*fan-.41*fade)*edgeDistance-r;
 float featherTip=smoothstep(.14,.96,r);
 vec2 stream=ink(vec2(.058*path-.54*speed,.45*roll-.09*satin),speed*.92);
 float pigment=clamp(.56*stream.x+.79*stream.y-.15,.0,1.);
 float rib=abs(barb-.51-.04*sin(3.62*r));
 float glimmer=exp(-17.*rib);
 float wisp=abs(field+.084-.13*stream.y);
 float splitFeather=abs(rib-.118-.06*stream.x);
 float serration=field+(.094+fade*.38)*(pigment-.52)-.158*exp(-32.*splitFeather)*featherTip;
 float black=1.-smoothstep(.0,.072+fade*.22,-serration);
 float edge=border(serration,.008);
 float spindle=abs(r-.19-.074*sin(1.32*path+breath*2.));
 float bloom=exp(-17.*abs(t-.046))*moving;
 float nib=.18+.82*smoothstep(.36,.68,pigment);
 vec3 wash=night+violet*(.026+.12*glimmer+.18*max(0.,pigment-.42));
 wash+=silk*(.16*exp(-14.*spindle)+.36*border(spindle,.006));
 wash+=mix(violet,silk,.29)*(.31*exp(-17.*wisp)+.28*border(rib,.006)*featherTip);
 wash+=mix(vec3(.89,.19,1.28),gilt,.32)*(.77*edge+.29*border(field-.086,.005))*nib;
 wash+=violet*(.17*exp(-32.*splitFeather)+.11*satin*stream.y)*featherTip;
 // Flecks of gold from the binding race along the inner ribs.
 float foil=exp(-8.*abs(roll-.14-2.8*breath*t));
 wash+=gilt*foil*(.13*glimmer+.75*border(rib,.008)+.42*edge)*moving;
 // A four-point gold binding mirrors the one caught in the high blade.
 float tip=abs(z)*.34;
 float lozenge=tip+r+.87*tip*r;
 float knot=border(lozenge-.62,.014)+.54*border(lozenge-.78,.007);
 float vein=exp(-11.*r);
 wash+=gilt*knot*(.26+.62*fan)+silk*vein*(.38+.53*bloom);
 wash+=vec3(2.96,1.22,.92)*(.22+bloom)*border(q.x,.013+.034*bloom);
 float threadlet=abs(r-.082-.026*sin(z*3.+breath*1.5));
 wash+=gilt*border(threadlet,.005)*smoothstep(.51,.66,fiber.y);
 float dissolve=1.-smoothstep(.28,.97,fade+.18*r+.28*(1.-pigment));
 float trace=border(field+.074,.007)*smoothstep(.34,.77,pigment);
 wash+=violet*.59*trace;
 float outAlpha=(black*(.89+.098*glimmer)+.58*trace)*dissolve;
 float open=smoothstep(.0,.037,age);
 vec3 color=mix(warn,wash,open);
 float alpha=mix(mask,outAlpha,open);
 if(mirrorLine>.5){
   // Preserve the crossing while the first stain evaporates. A successful
   // counter confines the silver imprint to Veyra's position.
   float glint=exp(-7.*abs(q.x));
   float core=border(q.x,.046+.027*hit);
   float silver=1.-smoothstep(.065,.5,abs(q.x));
   vec3 ice=vec3(.095,.88,1.26);
   vec3 guide=night+ice*(glint+.29*hit)+vec3(2.24,3.12,3.)*core;
   color=mix(wash,guide,silver);
   color=mix(color,night+ice*(.11*glimmer+.37*knot+edge*.36)+guide*glint,parry);
   alpha=max(silver,mix(.94, .74,parry)*outAlpha);
 }
 return vec4(clamp(color,vec3(.0),vec3(5.8)),clamp(alpha*opacity*endFade,.0,1.));
}
`
