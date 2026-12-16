// Silk, porcelain, foxfire and gold leaf. UV.x follows each growing strand.
export const yokaiWarp = `
 #ifdef FOX_SPINE
   float w=smoothstep(-.86,.69,p.z);
   p=mix(p,chestPose*p,w);
   norm=normalize(mix(norm,mat3(chestPose)*norm,w));
 #endif
 #if MODE == 93
   float i=float(gl_InstanceID)-tailCenter;
   float drift=phase*3.6-uv.x*5.+abs(i)*1.3;
   float side=sign(i);
   localP.x=tailCenter>2.? (i< -1.?0.:i>1.?1.:2.) : -1.;
   if(side<0.) {p.x=-p.x;norm.x=-norm.x;}
   if(side==0.)p.x+=.25*uv.x*uv.x;
   if(tailCenter>2.){
     // Two sections flex at different delays. Approximate the shortfall
     // along the plume as it bends, keeping the apparent length stable.
     float u=uv.x;
     vec2 sweep=mix(tailBend.xy,tailBend.zw,u);
     vec2 bend=u*u*sweep;
     vec2 slope=(2.*u*sweep+u*u*(tailBend.zw-tailBend.xy))/4.41;
     p.y-=dot(slope,p.xz)+.14*dot(bend,bend);
     p.xz+=bend;
     norm.y-=dot(slope,norm.xz);
     norm=normalize(norm);
   }else{
     p.x+=uv.x*uv.x*(.15*sin(drift)+side*.13*cos(phase*4.+i));
     p.z+=uv.x*uv.x*(.29*cos(drift)+.36*sin(i*2.5));
   }
 #elif MODE == 85
   p.x+=uv.x*uv.x*(.086*sin(uv.x*9.-phase*8.+seed*13.));
 #elif MODE == 88
   p.z+=uv.x*uv.x*(.34*sin(uv.x*9.+phase*12.+seed*17.));
 #endif
`
export const yokaiInk = `
 #elif MODE == 91 || MODE == 92
   float rim=pow(max(.001,1.-abs(normal.z)),3.);
   float key=dot(normal,vec3(.36,.78,.5));
   float line=smoothstep(-.22,-.12,key);
   vec3 light=mix(vec3(.43,.49,.72),vec3(1.,.981,.91),.39*line+.61*smoothstep(-.44,.75,key));
   #if MODE == 91
     col=coatTint*light;
     float metal=step(coatTint.b*.95,coatTint.g)*smoothstep(.21,.52,coatTint.g)*smoothstep(.31,.85,coatTint.r)*(1.-smoothstep(.2,.56,coatTint.b));
     col+=metal*vec3(2.,1.2,.32)*pow(max(.001,key),12.);
     col+=rim*vec3(.23,.49,.53)*(.41+.48*heat);
   #else
     // Painted on the actual muzzle. Coordinates wrap across both cheeks.
     float x=abs(localP.x),h=localP.y,z=localP.z;
     float front=smoothstep(.05,.21,z);
     float temple=x-.44*min(0.,z-.27);
     float q=temple-.275;
     float lid=h-.37*q-.53*q*q;
     float brow=lid-.127+1.8*q*q;
     float k=clamp((temple-.143)/.281,0.,1.);
     float width=sin(k*3.14159);
     float lineEye=abs(lid+.011)-.044*width;
     float eye=(1.-smoothstep(.0,.009,lineEye))*smoothstep(.0,.12,width);
     float liner=(1.-smoothstep(.006,.018,abs(lid)-.053*width)) *smoothstep(.118,.149,temple)*(1.-smoothstep(.36,.447,temple));
     float pupil=1.-smoothstep(.013,.025,abs(q+.018)+.217*abs(lid));
     float tear=abs(lid+.149+.42*q)-.029+.66*(q-.068)*(q-.068);
     float paint=1.-smoothstep(.0,.012,min(tear,abs(lid+.234+.42*q)-.019+1.15*(q-.085)*(q-.085)));
     paint=max(paint,1.-smoothstep(.0,.014,abs(brow)-.021+1.35*q*q));
     float mark=abs(h-.215)+2.27*x;
     paint=max(paint,1.-smoothstep(.162,.17,mark));
     paint=max(paint,1.-smoothstep(.013,.021,abs(h-.212-1.39*(x-.121))+3.1*(x-.127)*(x-.127)));
     col=mix(vec3(.88,.623,.54),vec3(1.,.931,.826),smoothstep(-.4,.04,h))*light;
     col=mix(col,vec3(.79,.008,.036),paint*front);
     col=mix(col,vec3(.031,.008,.043),liner*front);
     col=mix(col,mix(vec3(3.27,1.28,.036),vec3(1.5,.123,.012),smoothstep(-.038,.023,lid))*(1.+.55*heat),eye*front);
     col=mix(col,vec3(.062,.013,.033),pupil*eye*front);
     col+=vec3(2.3,2.,1.5)*eye*(1.-smoothstep(.011,.018,length(vec2(q+.036,lid-.008))));
     col+=vec3(2.8,1.49,.331)*(1.-smoothstep(.068,.086,mark))*front;
     float jaw=abs(h+.249-.085*max(.0,.754-z));
     col=mix(col,vec3(.064,.013,.052),smoothstep(.512,.62,z)*(1.-smoothstep(.004,.014,jaw)));
     col+=rim*vec3(.12,.22,.24);
   #endif
 #elif MODE == 93
   float angle=6.283185*y;
   float flow=phase*2.1+seed*6.28;
   float strand=angle*11.+3.*sin(9.*u+angle*2.-flow);
   float fibers=noise(vec2(u*8.-flow,19.*sin(angle+1.3*u)));
   float brush=u+.049*sin(5.*angle-9.*u)+.026*sin(strand)+.063*fibers;
   float rim=pow(max(.001,1.-abs(normal.z)),2.9);
   float top=.49+.38*normal.y+.1*cos(strand);
   vec3 midnight=mix(vec3(.015,.012,.088),vec3(.026,.241,.308),top);
   col=mix(midnight,mix(vec3(.195,.537,.631),vec3(1.07,.964,.758),top),smoothstep(.28,.61,brush));
   col=mix(col,mix(vec3(.015,.48,.57),vec3(.16,1.54,1.23),top),smoothstep(.76,.836,brush));
   col+=vec3(.6,1.66,1.37)*smoothstep(.859,1.,brush);
   col+=vec3(.95,.416,.062)*(1.-smoothstep(.004,.016,abs(brush-.706)));
   col+=vec3(.17,.62,.52)*rim+vec3(.41,.28,.12)*pow(max(.001,cos(strand)),11.)*fibers;
   col+=vec3(.43,.73,.58)*heat*smoothstep(.59,.97,u);
   if(localP.x>=0.){
     float pulse=abs((phase-1.921-localP.x*.30)*5.84-u);
     vec3 flash=mix(vec3(.14,1.51,1.22),vec3(1.96,.61,.037),1.-step(.5,abs(localP.x-1.)));
     col+=flash*(1.-smoothstep(.018,.326,pulse))*(.44+fibers);
   }
   a=.975;

 #elif MODE == 83
   float w=.42+.25*normal.y+.16*normal.z+.12*sin(12.*y+u*7.);
   col=mix(shade,body,clamp(w,.0,1.));
   col+=edge*(.52*pow(max(.001,1.-abs(normal.z)),3.)+.14*w);
 #elif MODE == 85
   float zig=sin(6.283185*y*3.-9.*u+phase*4.+seed*12.);
   float f=noise(vec2(4.3*u-4.*phase+seed,zig+cos(y*6.283185)));
   float burn=.38*zig+.62*f+.65*abs(normal.z)-.68*u;
   col=mix(shade,body,smoothstep(-.46,.58,burn));
   col=mix(col,edge*1.52,smoothstep(.48,.86,burn));
   col+=edge*(.18+heat*.21)*pow(max(.001,1.-abs(normal.z)),2.);
   a=smoothstep(-.48,.03,burn)*(1.-smoothstep(.83,1.,u));
 #elif MODE == 86
   float d=.41*abs(sin(y*6.28+u*7.));
   float fire=noise(vec2(u*12.-clock*5.,y*4.+seed*7.));
   float band=sin(7.*u+9.*y+fire*3.);
   col=mix(shade,body,.3+.58*fire+.27*band);
   col+=edge*(.67*pow(max(.001,1.-d),4.)+.81*smoothstep(.83,.97,fire)+.4*(1.-smoothstep(.02,.05,abs(d-.79))));
   a=smoothstep(.0,.23,u)*(1.-smoothstep(.91,1.,u))*(1.-smoothstep(.59,1.12,d+.12*band))*.93;
 #elif MODE == 87
   float f=noise(vec2(4.*u-15.*phase,13.*y+seed));
   float seam=abs(y-.5+.14*(f-.5));
   col=mix(body,edge*2.7,1.-smoothstep(.0,.26,seam))+.33*edge;
   a=(1.-smoothstep(.35,.5,seam))*(.48+.46*f);
 #elif MODE == 88
   float trim=1.-smoothstep(.01,.025,abs(abs(y-.5)-.42));
   float rune=abs(abs(y-.5)+.32*abs(fract(u*4.)-.5)-.21);
   float script=(1.-smoothstep(.012,.023,rune))*step(.27,u);
   col=mix(body,edge,.35*normal.z+.2*noise(v*6.));
   col+=edge*(trim+.83*script+.68*step(.94,u));
 #elif MODE == 89
   float raw=noise(vec2(u*8.-phase*4.,y*5.+seed*7.));
   float brush=sin(y*34.+u*9.+5.*raw);
   float shaft=abs(y-.5);

   float eat=raw*.43+brush*.09+u;
   float split=noise(vec2(4.*u-2.*phase,27.*y+seed*42.))*.63+.37*raw;
   col=mix(shade,body,.16+.64*raw+.16*brush)+edge*pow(max(.001,split),3.);
   col+=edge*.46*(1.-smoothstep(.009,.042,abs(shaft-.21+.041*brush)));
   a=smoothstep(phase-.11,phase+.09,eat)*smoothstep(.17,.59,split+.24-.38*u)*(1.-smoothstep(.17,.49,shaft))*(1.-smoothstep(.54,1.,u))*.83;
`
