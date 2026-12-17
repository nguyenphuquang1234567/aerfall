// Veyra, Meshy 4096² base colour. The atlas holds three
// separate fringe charts. Retain the source brushwork on either side of
// each stray eyebrow by following the ink on the lock across the stroke.
export const fringe = `
float band(float d,float radius){
 return 1.-smoothstep(radius*.58,radius,abs(d));
}
vec3 comb(vec3 base,vec2 uv,float delta,float radius,vec2 slope){
 float a=clamp(.5+.5*delta/radius,0.,1.);
 vec2 middle=uv-delta*slope;
 vec3 above=textureLod(map,(middle+radius*slope)/4096.,0.).rgb;
 vec3 below=textureLod(map,(middle-radius*slope)/4096.,0.).rgb;
 return mix(base,mix(below,above,a),band(delta,radius));
}
vec3 fringeColour(vec3 base,vec2 tex,vec3 point){
 vec2 q=tex*4096.;
 float x=point.x*1000.,r=abs(x),y=point.y*1000.;
 if(y<1602.||y>1703.||point.z<.052||r>96.)return base;
 // Skin-side duplicates coincide with the two narrow falling locks.
 // Dimensions are in bind-pose millimetres and source atlas pixels.
 bool skin=(q.x>3680.&&q.y>2490.&&q.y<2710.)||(q.x>2700.&&q.x<2880.&&q.y<265.);
 if(skin&&r>46.&&abs(y-1668.)<7.){
   // Short wisps painted on the two temple charts under the fringe.
   // Continue their existing strokes across the outer brow tips.
   float offset=x<0.?q.y-2617.2:q.x-2817.;
   float shift=x<0.?mix(.34,.51,smoothstep(3775.,3790.,q.x)):mix(.29,.41,smoothstep(226.,241.,q.y));
   vec2 slope=x<0.?vec2(-shift,1.):vec2(1.,-shift);
   vec3 clean=comb(base,q,offset,4.4,slope);
   return mix(base,clean,smoothstep(47.,50.5,r));
 }
 if(skin&&r<51.){
   float clean=band(y-1668.,10.)*band(r-33.,17.);
   float line=band(y-1668.+.006*(r-48.)*(r-48.),1.64)*smoothstep(30.,43.,r);
   vec3 skinColour=vec3(.993,.912,.851);
   vec3 tone=mix(skinColour,vec3(.257,.185,.23),line*.87);
   // This second print of the bang is on the skin below the real lock.
   float shadow=smoothstep(1631.,1636.,y)*(1.-smoothstep(1691.,1701.,y))
       *smoothstep(11.,15.,r)*(1.-smoothstep(34.,39.,r));
   shadow*=smoothstep(1629.,1635.,y-.83*max(0.,r-20.));
   shadow*=max(smoothstep(.095,.46,base.r),smoothstep(1644.,1650.,y));
   shadow=max(shadow,band(r-28.,10.)*band(y-1658.,16.));
   shadow*=1.-smoothstep(1648.,1654.,y)*smoothstep(34.,39.,r);
   float residue=band(r-21.,9.)*band(y-1680.,13.);
   float crease=band(r-21.,7.)*band(y-1634.,9.)*smoothstep(.15,.37,base.r);
   vec3 face=mix(base,tone,max(max(clean,shadow),max(residue,crease)));
   // The last 14mm of the centre lock are baked onto the forehead.
   // Put that contour at the depth of its root in the camera ray, so
   // the lower edge meets the same strand through the whole dolly.
   if(y<1665.){
     float tip=(1.-smoothstep(17.,21.,r))*smoothstep(1617.,1620.,y);
     face=mix(face,tone,tip);
     vec3 ray=normalize(sight);
     vec2 projected=vec2(x,y)+ray.xy*((130.-point.z*1000.)/max(.42,ray.z));
     float h=projected.y-1621.;
     float z=projected.x-1.;
     float width=h*(z<0.?1.15-.015*h:1.26-.015*h);
     float edge=abs(z)-width;
     float ink=(1.-smoothstep(.26,1.45,abs(edge)))*smoothstep(-1.,4.,h);
     vec3 fill=textureLod(map,vec2(3672.,84.)/4096.,0.).rgb;
     vec3 end=mix(fill,vec3(.235,.172,.246),ink*.84);
     float coat=(1.-smoothstep(.4,1.4,edge))*smoothstep(.49,.8,ray.z);
     return mix(face,end,coat*(1.-smoothstep(15.,18.,h)));
   }
   return face;
 }
 if(q.x>3800.&&q.x<3843.&&q.y<163.){
   float d=q.y-(132.+.554*(q.x-3810.));
   return comb(base,q,d,4.92,vec2(-.53,1.));
 }
 if(q.x>3291.&&q.x<3336.&&q.y>3767.&&q.y<3811.){
   float d=q.y-(3777.3+.478*(q.x-3295.));
   return comb(base,q,d,4.61,vec2(.16,1.));
 }
 if(q.x>3593.&&q.x<3747.&&q.y<144.){
   // The two slim tresses were also painted with strips of forehead
   // and eyelid. Restrict decontamination to their corner UVs.
   vec3 hair=textureLod(map,vec2(3672.,84.)/4096.,0.).rgb;
   // Only the exported flesh underneath the ink is duplicated. A
   // masked texel shows the existing face with its eye and lashes.
   if(q.x>3725.&&r>26.){
     float u=clamp((y-1635.)/50.,0.,1.);
     float edge=q.x-3727.;
     float body=.7+17.1*u;
     if(edge>body&&y<1658.)discard;
     vec3 lock=mix(hair,vec3(.193,.14,.219),.74*band(edge-.58,1.51));
     return mix(lock,base,smoothstep(1679.,1696.,y));
   }
   if(q.x<3631.&&x>21.&&y<1673.){
     float u=clamp((y-1636.)/36.,0.,1.);
     float axis=3613.3+19.84*u-5.61*u*u;
     float d=axis-q.x;
     if(d>.38+14.7*u&&y<1664.)discard;
     vec3 lock=mix(hair,vec3(.192,.139,.22),.79*band(d,1.78));
     return mix(lock,base,smoothstep(1662.,1672.,y));
   }
   if(y<1655.&&r<30.){
     // Connect the original two contour strokes where the exported
     // skin print interrupted them on the large centre strand.
     float h=y-1635.;
     float side=x<0.?12.22+.61*h-.0097*h*h:15.68+.53*h-.0087*h*h;
     float u=r-side;
     float strength=(1.-smoothstep(1644.,1655.,y))*smoothstep(-6.,-2.,u);
     if(u>1.8&&x>0.&&y<1643.)discard;
     vec3 soft=mix(hair,vec3(.237,.174,.242),.72*band(u,1.41));
     soft=mix(soft,vec3(.993,.912,.851),smoothstep(.42,1.82,u));
     return mix(base,soft,strength);
   }
   if(q.x>3695.&&q.x<3725.){
     float d=q.y-93.3-.14*(q.x-3710.);
     return comb(base,q,d,4.86,vec2(-.06,1.));
   }
   if(q.x<3656.){
     float d=q.y-68.6+.16*(q.x-3630.);
     vec3 clean=comb(base,q,d,4.64,vec2(-.24,1.));
     clean=mix(clean,hair,band(d,4.25)*smoothstep(3639.,3643.,q.x));
     return clean;
   }
 }
 return base;
}`
