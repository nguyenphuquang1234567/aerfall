// Reuse Aerfall's tileable ink atlas and resolved scene depth. Keep silver
// specular highlights and silhouette values across the eclipse.
export const lunarSky = `
uniform vec3 lunation;
vec3 lunarGrade(vec3 col, float z){
 float t=lunation.x;
 if(t<=0.)return col;
 float night=smoothstep(.41,1.94,t)*(1.-smoothstep(10.82,12.65,t));
 float shadow=smoothstep(4.54,6.92,t)*(1.-smoothstep(10.45,12.56,t));
 float far=smoothstep(12.,59.,z);
 float haze=smoothstep(37.,102.,z);
 float l=dot(col,vec3(.23,.65,.12));
 float metal=smoothstep(.58,1.15,l);
 vec3 slate=col*vec3(.17,.22,.33)+vec3(.016,.019,.047)+l*vec3(.035,.037,.049);
 vec3 painted=mix(col,slate,night*(.48+shadow*.5)*(1.-metal*.52));
 if(haze>0.){
   vec2 uv=vec2((v.x-.5)*size.x/size.y,v.y);
   float fall=smoothstep(8.,10.46,t);
   float streak=uv.y+.23*uv.x-.37*fall;
   streak+=.085*sin(uv.x*4.+uv.y*5.-t*.54)+.09*sin(uv.y*9.+uv.x*7.+fall*3.);
   vec2 p=vec2(uv.x*.38-t*.016,streak*.79);
   float cloud=texture2D(apAtlas,p).r*.54+texture2D(apAtlas,p*2.6).r*.3+texture2D(apAtlas,p*7.).r*.16;
   float ridge=abs(streak-.59-.18*cloud);
   float gleam=exp(-ridge*14.)*(.69+.31*sin(7.*uv.x));
   vec3 sky=mix(vec3(.006,.008,.026),vec3(.085,.122,.233),cloud);
   sky+=vec3(.93,.057,.054)*gleam*(.23+cloud);
   sky+=vec3(.66,.208,.111)*exp(-ridge*83.)*cloud;
   sky+=vec3(.31,.037,.063)*smoothstep(.55,.83,cloud);
   vec2 star=floor(vec2(uv.x,streak)*417.);
   float dust=fract(sin(dot(star,vec2(27.173,16.319)))*27109.9);
   sky+=vec3(.92,.89,1.)*step(.9981,dust)*(.5+.5*sin(5.*t+star.x));
   painted=mix(painted,sky+col*.032,haze*shadow);
 }
 float dip=lunation.y;
 return painted*(1.-dip*.74)+shadow*vec3(.043,.003,.006)*far;
}`
