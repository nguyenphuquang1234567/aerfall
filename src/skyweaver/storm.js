// Pigment in the existing opaque colour pass. Reconstruct the view ray
// from camera space so the cloud bank stays in the world as the player looks.
export const stormSky = /* glsl */ `
uniform vec4 swWeather;
uniform vec3 swTarget;
vec3 stormLight(vec3 col,float z){
  if(swWeather.x<=.001)return col;
  float t=swWeather.y;
  float fire=swWeather.z;
  vec3 ray=(utWorld*vec4(2.*v-1.,180.06/179.94,1.)).xyz;
  vec3 world=zkEye+ray*z;
  float caster=1.-smoothstep(.0,2.,abs(z-swWeather.w));
  float remote=smoothstep(4.,17.,z);
  vec3 shadow=mix(vec3(.34,.31,.68),vec3(.055,.052,.21),remote);
  vec3 sky=col*mix(shadow,vec3(.78,.78,1.),caster*.69);
  float air=smoothstep(-.11,.25,ray.y)*smoothstep(8.,27.,z);
  if(air>.001){
    vec2 p=ray.xz/(.68+max(0.,ray.y));
    vec2 q=p*.34+vec2(.014,-.053)*t;
    vec4 bank=texture2D(apAtlas,q);
    vec2 fold=texture2D(apAtlas,2.9*q+.067*(bank.ba-.5)-.037*t).rg;
    float dust=smoothstep(.32,.78,.6*bank.r+.29*fold.r+.11*fold.g);
    vec3 cloud=mix(vec3(.017,.018,.09),vec3(.23,.19,.52),dust);
    cloud+=vec3(.141,.19,.44)*fire*(.29+.87*dust);
    sky=mix(sky,sky*.13+cloud,air);
  }
  vec3 d=world-swTarget;
  float blue=1./(1.+.52*dot(d.xz,d.xz)+.23*d.y*d.y);
  sky+=blue*(vec3(.021,.025,.147)+vec3(.108,.18,.45)*fire);
  return mix(col,sky,swWeather.x);
}
`
