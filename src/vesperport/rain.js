// Ray march the existing colour/depth resolve. Water collects in low channels
// between the pavers. It reflects the actual moving façades, people and traffic.
export const resolve = `
varying vec2 st;
uniform sampler2D depth,back;
uniform mat4 toWorld,toClip;
uniform vec3 eye;
uniform vec2 resolution;
uniform float time;
float hash(vec2 p){
 vec3 f=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 f+=dot(f,f.yzx+33.33);
 return fract((f.x+f.y)*f.z);
}
float wet(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float linearZ(float z){return 10.8/max(.002,180.-179.94*z);}
void main(){
 float z=texture2D(depth,st).r;
 gl_FragDepth=z;
 vec4 surface=texture2D(back,st);
 vec3 color=surface.rgb;
 vec4 w=toWorld*vec4(st*2.-1.,z*2.-1.,1.);
 vec3 world=w.xyz/max(.000001,w.w);
 float dist=linearZ(z);
 float fade=1.-smoothstep(20.,55.,dist);
 // Veyra's hair already contains painted shadows. Don't stamp the
 // eight depth taps onto it again as the camera moves.
 if(dist<55. && surface.a>0.){
   float occ=0.;
   vec2 radius=vec2(.125,.217)/max(1.,dist);
   vec2 rot=vec2(.64,.765);
   for(int i=0;i<8;i++){
     float u=(float(i)+1.)*.125;
     float d=dist-linearZ(texture2D(depth,st+rot*radius*u).r);
     occ+=smoothstep(.036,.11+u*.15,d)*(1.-smoothstep(.38,1.47,d));
     rot=mat2(-.737,-.675,.675,-.737)*rot;
   }
   color*=1.-min(surface.a,1.)*min(.49,occ*.105*fade);
 }
 if(world.y<.142&&world.y>-.025&&dist<39.){
   vec2 ground=world.xz;
   float pool=wet(.52*ground)+.23*wet(2.76*ground)+.09*wet(8.*ground);
   vec3 view=normalize(world-eye+vec3(1.e-5));
   float fresnel=1.-abs(view.y);
   float power=(.15+.51*smoothstep(.34,.87,pool))*fresnel;
   vec3 rr=reflect(view,vec3(0.,1.,0.));
   vec3 env=vec3(.23,.18,.27);
   float ripple=wet(ground*vec2(3.,38.)+.7*time)*.008-.004;
   float stride=.24;
   float lengthTraveled=.35;
   for(int j=0;j<STEPS;j++){
     lengthTraveled+=stride;
     vec4 projected=toClip*vec4(world+rr*lengthTraveled,1.);
     vec2 uv=projected.xy/max(.001,projected.w)*.5+.5+vec2(ripple*.46,ripple);
     if(uv.y>=1.||uv.x<0.||uv.x>1.)break;
     float delta=projected.w-linearZ(texture2D(depth,uv).r);
     if(delta>-.02 && delta<stride*2.8){
       vec2 off=vec2(.0017,.0036);
       vec3 reflected=.5*texture2D(back,uv).rgb+.25*(texture2D(back,uv+off).rgb+texture2D(back,uv-off).rgb);
       env=mix(env,reflected,1.-smoothstep(13.,27.,lengthTraveled));
       break;
     }
     stride*=GROWTH;
   }
   color=mix(color*.69,env*vec3(.93,.87,.96),power*fade);
 }
 vec2 q=st*(1.-st);
 float vignette=smoothstep(.0,.06,q.x*q.y);
 color*=mix(vec3(.75,.74,.83),vec3(1.04,1.,1.),vignette);
 gl_FragColor=vec4(max(vec3(.0),color),1.);
}
`
