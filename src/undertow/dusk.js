import { ease as s } from './moves.js'

// The camera follows the blue sea for the vault only. Contact happens in
// the actual arena. All beats use animation frames except the ink exposure,
// which uses real time since contact so it advances inside the hit hold.
export function exposure(action, lens, storm, reduced, touch, age, incoming, camera, point, g, height) {
  lens.set(0.5, 0.5, 0, 0)
  storm.set(0, 0, 0, 0)
  if (!action) return
  const id = action.id,
    f = action.t * 60
  const steady = reduced || camera.aspect < 1.12
  const r = id === 'r',
    e = id === 'e'
  const full = s(0, 7, f) * (1 - s(action.move.length * 60 - 16, action.move.length * 60, f))
  let speed = 0,
    hold = 0
  const h = height ?? 1.1 + (g.field?.elevation || 0)
  const z = -point.set(g.x, h, g.z).applyMatrix4(camera.matrixWorldInverse).z
  let focus = z
  const reach = g.distance
  // Point the lens along the line of attack. Don't frame an offscreen target.
  let follow = 0.56
  for (let i = 0; i < action.move.hit.length; i++) {
    const d = f - 60 * action.move.hit[i]
    const final = i === action.move.hit.length - 1
    const heavy = final && (e || id === 'f' || r)
    const fast = action.move.kinds[i] === 'shot'
    const pressure = s(-6, -2, d) * (1 - s(0, heavy ? 11 : 6, d))
    speed = Math.max(speed, pressure * (heavy ? 0.91 : fast ? 0.44 : 0.63))
    hold = Math.max(hold, s(-7, -2, d) * (1 - s(0, 8, d)) * (heavy ? 1 : 0.48))
  }
  if (id === 'q') speed = Math.max(speed, 0.74 * s(11, 19, f) * (1 - s(25, 34, f)))
  if (e)
    speed = Math.max(
      speed,
      0.66 * s(0, 10, f) * (1 - s(12, 19, f)),
      0.63 * s(90, 100, f) * (1 - s(104, 112, f)),
    )
  if (id === 'dash') speed = 0.52 * s(0, 5, f) * (1 - s(7, 17, f))
  if (r) {
    const portrait = f >= 10 && f < 36 && !steady
    const vault = s(32, 48, f) - s(57, 76, f)
    const descent = s(119, 135, f) - s(143, 154, f)
    const hit = s(149, 162, f) - s(165, 179, f)
    speed = Math.max(0.79 * vault, 0.95 * descent, hit, f >= 36 ? speed : 0)
    follow = portrait ? 1 : 0.6 + 0.4 * (s(38, 79, f) - s(130, 158, f)) - 0.45 * hit
    const y = 1.3 + 5.2 * (s(33, 59, f) - s(134, 159, f))
    const za = -point.set(0, y, 0).applyMatrix4(camera.matrixWorldInverse).z
    focus = portrait ? z : Math.max(za, z)
    const struck = !steady && !incoming && f >= 164 && f < 171 && action.confirmed & 2
    // Stay in black and white through the 65 ms hit hold. Switch the
    // direction of the light once, without an intervening colour flash.
    const ink = struck ? (age < 0.062 ? 1 : -1) * (1 - s(0.077, 0.123, age)) : 0
    storm.set(f, focus, ink, steady ? 0 : 1)
    hold = Math.max(0.2, hit, 0.54 * descent)
  }
  point.set(g.x * follow, 1 + (h - 1) * follow, g.z * follow).project(camera)
  if (point.z < 1 && point.z > -1 && reach < 12) {
    lens.x = 0.5 + Math.max(-0.27, Math.min(0.27, 0.5 * point.x))
    lens.y = 0.5 + Math.max(-0.21, Math.min(0.21, 0.5 * point.y))
  }
  lens.z = steady ? 0 : speed * (touch ? 0.49 : r ? 0.91 : 0.72)
  lens.w = (0.23 + 0.56 * hold) * full
}

// A diffuse pool follows the strongest confirmed contact. No dynamic light
// objects or new render targets, and no phantom flash on a missed shot.
export function reflectedLight(action, out, reduced) {
  out.set(0, 0, 0, 0)
  if (action?.id === 'r') out.w = action.dir
  if (!action?.confirmed) return
  const { move, dir } = action
  for (let i = 0; i < move.hit.length; i++) {
    if (!(action.confirmed & (1 << i))) continue
    const age = (action.t - move.hit[i]) * 60
    if (age < 0 || age >= 38) continue
    const type = move.kinds[i]
    const anchor = type === 'anchor',
      fire = type === 'broadside'
    const heavy = type === 'plunge' || type === 'cross'
    const powder = type === 'shot' || type === 'hook'
    if (action.id === 'r' && !anchor && !fire) continue
    const life = anchor || fire ? 38 : heavy ? 23 : 10
    const strength = anchor ? 0.96 : fire ? 1.19 : heavy ? 0.81 : powder ? 0.24 : 0.29
    const level = strength * (1 - s(0.08, 1, age / life)) * (reduced ? 0.58 : 1)
    if (level <= out.x) continue
    const size = (anchor || fire ? 5.9 : heavy ? 3.54 : 1.84) * (0.63 + 0.53 * s(0, life * 0.45, age))
    out.set(level, size, fire ? 0.94 : powder ? 0.69 : anchor ? 0.24 : 0.08, dir)
  }
}

export const squall = /* glsl */ `
uniform vec4 utStorm,utLens,utFoot;
uniform mat4 utWorld;
uniform sampler2D utSea;
float utNoise(vec2 p){return texture2D(apAtlas,p).r;}
vec3 utSky(vec3 rgb,float depth,float outline){
  if(utStorm.x<.001 && utLens.w<.001) return rgb;
  float f=utStorm.x;
  float h=utLens.w;
  vec2 view=(v-.5)*vec2(size.x/max(1.,size.y),1.);
  float periphery=smoothstep(.26,1.,length(view*vec2(.92,1.27)));
  // Cool the surroundings while the painted strokes carry the warm light.
  float farset=smoothstep(5.1,15.,depth);
  float shade=h*(.34+.29*periphery+.42*farset);
  vec3 scene=rgb*mix(vec3(1.),vec3(.28,.49,.76),shade)*(1.-.21*shade);
  scene+=vec3(.004,.008,.021)*shade;
  float berth=smoothstep(154.,164.,f)-smoothstep(204.,215.,f);
  if((utFoot.x>.001||berth>.001)&&depth<24.){
    // Inverse-project homogeneous clip coordinates using the same near/far
    // pair as zAt. This keeps the light attached through camera motion.
    vec3 world=(utWorld*vec4((2.*v-1.)*depth,(180.06*depth-21.6)/179.94,depth)).xyz;
    vec2 axis=vec2(sin(utFoot.w),cos(utFoot.w));
    vec2 local=vec2(dot(world.xz,axis.yx*vec2(1.,-1.)),dot(world.xz,axis));
    vec2 uv=local/max(.01,utFoot.y);
    // Contact occlusion under the grounded iron, aligned with the flukes.
    vec2 base=local*vec2(1.39,.48);
    float shadow=berth*exp(-dot(base,base)-11.*abs(world.y));
    scene*=1.-shadow*vec3(.72,.74,.6);
    vec2 grain=texture2D(apAtlas,local*vec2(.096,.38)).rg;
    float warm=clamp(utFoot.z+.61*(grain.x-.5)-.29*uv.x,0.,1.);
    vec3 dye=mix(vec3(.67,.21,1.57),vec3(1.74,.316,.137),warm);
    vec2 spread=uv*mix(vec2(.88,1.21),vec2(1.18,.81),utFoot.z);
    float falloff=exp(-2.79*dot(spread,spread)-1.47*abs(world.y));
    float glint=smoothstep(.41,.76,grain.y)*exp(-4.3*abs(world.y));
    float pool=falloff*(.55+.29*grain.r+.57*glint);
    scene*=1.-.12*utFoot.x*(1.-falloff);
    scene+=utFoot.x*dye*pool*(.43+.78*min(rgb,vec3(.84)));
  }
  if(f<.001) return scene;
  float port=utStorm.w*step(10.,f)*(1.-step(36.,f));
  float entry=smoothstep(36.,59.,f);
  float flight=smoothstep(35.,50.,f)*(1.-smoothstep(135.,148.,f));
  float vault=smoothstep(79.,131.,f);
  float ascent=smoothstep(38.,79.,f)-smoothstep(132.,147.,f);
  float velocity=(smoothstep(112.,136.,f)-smoothstep(136.,144.,f))*utStorm.w;
  // Depth composite keeps the metal and the rider at their real scale.
  float skyMask=smoothstep(utStorm.y+1.37,utStorm.y+3.13,depth);
  if(port>.5)skyMask=smoothstep(utStorm.y+.43,utStorm.y+1.03,depth);
  float theatre=max(port,flight);
  vec3 c=scene;
  if(theatre>.001){
    float zoom=1.19-.18*entry+.098*vault+.25*velocity;
    // Keep the low horizon and moving ship on very wide touch screens.
    // Compress only the outer thirds and reserve a border for water motion.
    float extra=max(0.,size.x/(size.y*1.77778)-1.);
    float lateral=(v.x-.5)*min(1.,size.x/(size.y*1.77778));
    lateral*=1.+min(.32,extra)*(.25-lateral*lateral)*2.;
    vec2 uv=vec2(lateral,v.y-.5)/zoom+.5;
    float margin=max(0.,.492-.5/zoom);
    uv+=clamp(vec2(.037*(entry-1.)+.038*vault,.06*(entry-1.)+.023*vault),-margin,margin);
    vec2 sun=(uv-vec2(.429,.833))*vec2(1.778,1.);
    float sea=1.-smoothstep(.132,.163,uv.y);
    vec2 swell=texture2D(apAtlas,uv*vec2(1.04,6.7)+vec2(-.0016*f,.001*f)).ba-.5;
    vec2 spec=texture2D(apAtlas,uv*vec2(2.61,19.)+swell*.028+.001*f).rg;
    vec3 art=texture2D(utSea,uv+sea*(swell*.009+vec2(.004*spec.r,.0)),.66+1.46*port).rgb;
    float gleam=smoothstep(.58,.73,.51*spec.x+.49*spec.y)*sea;
    art+=vec3(2.06,2.26,2.39)*gleam*(.067+exp(-abs(sun.x)*13.));
    art=vec3(art.r*.92,art.g*.90+art.b*.105,art.b*.717);
    art*=mix(vec3(1.),vec3(.12,.36,.48),port)*(1.-.45*periphery);
    float sd=length(sun);
    vec3 sunray=vec3(1.23,1.04,.95)*exp(-sd*12.);
    art+=sunray*(1.-port)*1.29;
    float sunrim=outline*(1.-smoothstep(utStorm.y+3.,utStorm.y+4.8,depth));
    vec3 key=vec3(.69,.83,1.07)+vec3(.24,.14,.15)*port;
    vec3 figure=rgb*key+vec3(.008,.011,.037)+sunrim*vec3(.45,.76,1.24)*(.14+.48*exp(-sd*6.));
    c=mix(c,mix(figure,art,skyMask),theatre);
    // Scattered glass reflections on the skyward cut. Optical ghosts track
    // the painted sun and move across the real silhouette as the lens pushes.
    float ghost=flight*(1.-port)*utStorm.w;
    vec2 flareAxis=vec2(.46,.78);
    vec2 b=sun+flareAxis*.58;
    float glow=exp(-dot(b,b)*244.)+.74*exp(-dot(b+.088*flareAxis,b+.088*flareAxis)*680.);
    vec2 g=sun+flareAxis*.29;
    glow+=.58*(1.-smoothstep(.041,.049,length(g)));
    glow+=.32*(1.-smoothstep(.058,.066,length(b+.21*flareAxis)));
    float radius=length(sun*vec2(.96,1.));
    vec3 arc=1.-smoothstep(vec3(.003),vec3(.073),abs(radius-vec3(.94,.907,.88)+.045*vault));
    c+=ghost*(vec3(.132,.11,.082)*glow+arc*vec3(.137,.159,.204)*smoothstep(.24,.84,-sun.y)+sunray*.23);
    c+=port*vec3(.112,.024,.20)*smoothstep(.85,1.,1.-v.y+.16*utNoise(v*.3-.003*f));
    c+=vec3(.6,.68,.89)*(1.-smoothstep(0.,8.,abs(f-79.)))*.28;
  }
  // Darken daylight behind the accelerating fluke, restore it after recoil.
  float drop=smoothstep(139.,157.,f)-smoothstep(174.,198.,f);
  float recoil=smoothstep(196.,204.,f)-smoothstep(211.,232.,f);
  c*=mix(vec3(1.),vec3(.41,.46,.69),drop+.65*recoil);
  return c;
}`

export const zoomBlur = /* glsl */ `
  if(utLens.z>.015){
    vec2 ray=p-utLens.xy;
    float outside=smoothstep(.09,.77,length(ray*vec2(size.x/max(size.y,1.),1.)));
    float speed=utLens.z*(.08+.92*outside);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec2 stride=ray*(.113*speed);
    vec3 sum=vec3(0.);
    for(int j=0;j<7;j++)sum+=texture2D(base,clamp(p-stride*((float(j)+.28*jitter+.36)/7.-.29),.001,.999)).rgb;
    vec2 ca=ray*.006*speed;
    sum.r+=texture2D(base,p-ca).r;
    sum.g+=source.g;
    sum.b+=texture2D(base,p+ca).b;
    col=mix(col,sum*.125,smoothstep(.0,.63,speed)*.94);
  }
`

// Etching is built from the real composite, the metal coverage in opaque
// alpha and a fan of tapered, broken brush marks centred on the contact.
export const engraving = /* glsl */ `
 if(utStorm.w>.5){
   float f=utStorm.x;
   vec2 aspect=vec2(size.x/max(1.,size.y),1.);
   float fly=smoothstep(115.,134.,f)*(1.-smoothstep(136.,147.,f));
   float fall=smoothstep(145.,157.,f)*(1.-smoothstep(161.,176.,f));
   float shot=smoothstep(196.,203.,f)*(1.-smoothstep(206.,217.,f));
   float impact=abs(utStorm.z);
   vec2 origin=mix(utLens.xy,pulse.xy,step(.01,impact));
   vec2 dir=(v-origin)*aspect;
   float rad=length(dir);
   float theta=atan(dir.y+.00001,dir.x+.00001)/6.2831853;
   if(fly+fall+shot+impact>.001){
     vec2 coord=vec2(theta,.132+.13*rad-.0017*f);
     vec3 brush=texture2D(utNoiseMap,coord*vec2(2.,1.)).rgb;
     vec3 tooth=texture2D(utNoiseMap,coord*vec2(5.,.5)+.003*f).rgb;
     float id=floor(theta*39.);
     float fk=fract(312.724*sin(id*.779+.72));
    float cut=fract(theta*39.);
     float edge=.21+fk*.58;
     float knife=(1.-smoothstep(.002,.012+.103*fk*fk*tooth.r,abs(cut-edge)))*smoothstep(.09,.31,rad);
     float dash=smoothstep(.47,.78,brush.r+.28*tooth.r+.23*rad-.18);
     float lines=smoothstep(.19,.97,rad)*(.17*dash+knife*dash*smoothstep(.44,.69,tooth.r)+.095*brush.b);
     col+=lines*(.57*fly+.94*fall+.58*shot)*vec3(.85,.81,1.31);
     if(impact>.001){
       float l=dot(col,vec3(.257,.527,.216));
       float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
       float grain=tooth.g*.145+brush.r*.23+jitter*.057;
       float silhouette=1.-smoothstep(.6,.92,texture2D(paintMask,v).a);
       vec3 marks=texture2D(utNoiseMap,vec2(theta*9.,.09*rad)).rgb;
       // Short broken cuts inside longer dry strokes, along the direction
       // of the blow. Keep the core solid and leave the flukes black.
       vec3 fibre=texture2D(utNoiseMap,vec2(41.*theta,.29*rad+.536)).rgb;
       float rake=.51*marks.r+.31*fibre.r+.18*fibre.b;
       float shreds=.41*marks.g+.43*fibre.g+.16*fibre.b;
       float blast=smoothstep(.095,.152,.10+.19*brush.r+.46*rake-.98*rad);
       float flare=smoothstep(.62,.81,brush.g+.32*tooth.g+.35*rake+.1*knife-.47*rad);
       float ink=smoothstep(.15,.26,l-.51*rad+grain-.14);
       ink*=1.-smoothstep(.35,.58,rad+grain*.17);
       float gouge=smoothstep(.11,.38,rad)*smoothstep(.48,.65,shreds+.14*tooth.b);
       float fringe=smoothstep(.51,.71,rake+.17*brush.r)*smoothstep(.24,.48,rad);
       float ray=knife*smoothstep(.23,.77,shreds)*(1.-smoothstep(.61,1.1,rad));
       float paper=clamp(max(blast,max(.9*ink,flare))+.48*ray+.83*fringe-.96*gouge,0.,1.);
       paper=mix(paper, .011+.67*smoothstep(.65,1.4,l+grain-.35),silhouette);
       float outline=abs(silhouette-(1.-smoothstep(.6,.92,texture2D(paintMask,v+vec2(-2.,2.)/size).a)));
       paper=max(paper,outline*.93);
       float negative=smoothstep(.0,.34,-utStorm.z);
       paper=mix(paper, .09*paper+.42*flare+.23*fringe+.55*ray*ink+.51*silhouette*ink, negative);
       col=mix(col,mix(vec3(.002,.001,.007),vec3(1.63,1.59,1.67),paper),impact);
     }
   }
   // Snap from the held blade through the moving seam into the low shot.
   float wipe=smoothstep(128.,134.,f)-smoothstep(135.,142.,f);
   float y=abs(v.y-.47-.096*(v.x-.5)-.017*(f-134.));
   col=mix(col,vec3(.128,.057,.321)+vec3(1.95,1.37,2.89)*exp(-y*24.),wipe*(.19+.78*exp(-y*4.)));
 }
`
