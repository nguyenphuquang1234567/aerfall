import { stormSky } from './skyweaver/storm.js'
import { expose, glassSky, glassPrint, prism } from './zephyr/sky.js'
import { squall, engraving, zoomBlur, exposure, reflectedLight } from './undertow/dusk.js'
import { rushLevel, moonfallTime } from './lunarch/rush.js'
import { daybreak } from './skymeasure/daybreak.js'
import { lunarSky } from './lunarch/sky.js'
import { rushLimit } from './lunarch/moves.js'
import { execution } from './sayo/alibi'
import { cut } from './athy/lastPage'
import { skybellGLSL } from './fulmen/sky.js'
import { seaGLSL } from './vela/sea.js'
import { makeSky, skyGLSL } from './aporia/sky.js'
import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { V } from './mesh'
import { smooth } from './combat'

const vert = 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
function screen(src, uniforms) {
  return new FullScreenQuad(
    new T.ShaderMaterial({
      vertexShader: vert,
      fragmentShader:
        `varying vec2 v;uniform sampler2D base;
      // Avoid spreading a non-finite HDR sample over the bloom kernel.
      vec3 safeColor(vec3 c){
        return clamp(mix(c,vec3(0.),isnan(c)),vec3(0.),vec3(18.));
      }\n` + src,
      depthTest: false,
      depthWrite: false,
      uniforms,
    }),
  )
}
export function pipeline(renderer, scene, effects, camera, effectSamples = 0) {
  const half = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
  const target = (opt = {}) => new T.WebGLRenderTarget(2, 2, { type: half, depthBuffer: false, ...opt })
  const touch = matchMedia('(pointer: coarse)').matches
  const opaque = target({
    depthBuffer: true,
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
    samples: touch ? 0 : 2,
  })
  // A private depth buffer lets translucent summons self-occlude without writing into scene depth.
  const combined = target({ depthBuffer: true, samples: touch ? 0 : effectSamples }),
    a = target(),
    b = target(),
    c = target()
  const depth = { value: opaque.depthTexture },
    heroView = { value: new V() },
    pulse = { value: new T.Vector4() },
    thermal = { value: 0 },
    size = { value: new T.Vector2() },
    center = { value: new T.Vector2() },
    aria = { value: 0 },
    icePaint = { value: false },
    winterLight = { value: 0 },
    verdict = { value: 0 },
    royal = { value: new V() },
    woodcut = { value: new T.Vector4() },
    bowPrint = { value: new V() },
    overdrive = { value: new V() },
    passage = { value: new T.Vector4() },
    deck = { value: new T.Vector4() },
    split = { value: new T.Vector4() },
    night = { value: 0 },
    dawnEye = { value: 0 },
    dawn = { value: 0 },
    eclipse = { value: 0 },
    furnace = { value: 0 },
    festival = { value: 0 },
    jungle = { value: 0 },
    dusk = { value: 0 },
    ocean = { value: 0 },
    time = { value: 0 },
    flash = { value: 0 },
    wave = { value: 0 },
    bloom = { value: 1 }
  const fuSky = { value: null },
    fuStorm = { value: new T.Vector4() },
    fuWorld = { value: new T.Matrix4() },
    fuStrike = { value: new T.Vector4() }
  const vlSky = { value: null },
    vlTide = { value: new V() },
    vlUp = { value: new T.Vector4() },
    vlEye = { value: new T.Vector2() },
    vlOrigin = { value: new V() },
    vlLens = { value: new T.Vector2() }
  const sky = makeSky(touch)
  const utStorm = { value: new T.Vector4() }, utLens = { value: new T.Vector4() }
  const utWorld = { value: new T.Matrix4() }, utFoot = { value: new T.Vector4(0, 0, 0, 0) }
  const utSea = { value: null }, utBrush = { value: null }
  const tx = { value: new T.Vector4() }, txPoint = { value: new V() }
  const lunation = { value: new T.Vector3() }
  const moonPhase = { value: new T.Vector2() }
  const zkStage = {value: new T.Vector4(0,0,0,0)}, zkLens = {value: new T.Vector4(0,0,0,0)}
  const swWeather = { value: new T.Vector4(0, 0, 0, 0) }, swTarget = { value: new V() }
  const zkOrigin = {value:new V()}, zkEye = {value:camera.position}
  const copy = screen(
    `uniform bool icePaint; uniform vec4 deck,split,passage; uniform float verdict; uniform vec3 overdrive; uniform float dawnEye,dawn,aria,night,eclipse,ocean,dusk,jungle,furnace,festival,time;uniform sampler2D depthMap; uniform vec2 size;
 ${skyGLSL}
 ${daybreak}
 ${squall}
 ${glassSky}
 ${lunarSky}
 ${seaGLSL}
 ${skybellGLSL}
 ${stormSky}
 float zAt(vec2 uv){return 10.8/max(.001,180.-texture2D(depthMap,uv).r*179.94);}
 void main(){
  vec4 baseColor=texture2D(base,v);
  // Ice Queen's painted unlit materials are tagged in the opaque pass.
  // Preserve the original colour here, then composite spell effects normally.
  if(icePaint && baseColor.a<.999){
    gl_FragColor=vec4(baseColor.rgb,1.);
    return;
  }
  vec3 col=safeColor(baseColor.rgb);
  float dark=night*smoothstep(.0,.57,distance(v,vec2(.5,.45)));
  vec2 px=1.06/size;
  float z=zAt(v);
  float adjacent=min(min(zAt(v+vec2(px.x,0.)),zAt(v-vec2(px.x,0.))),min(zAt(v+vec2(0.,px.y)),zAt(v-vec2(0.,px.y))));
  float ink=smoothstep(.038,.17,(z-adjacent)/max(.1,adjacent))*(1.-smoothstep(6.,13.,adjacent));
  col=mix(col,vec3(.037,.024,.063),ink*.57);
  col*=mix(vec3(1.),vec3(.29,.31,.57),aria*smoothstep(2.,9.,z));
  col*=mix(vec3(1.),vec3(.068,.125,.29),night*.83+dark*.17);
  if(dawn>0.){
    float dist=smoothstep(3.1,10.8,z);
    float actorDepth=1.-smoothstep(1.45,3.3,abs(z-dawnEye));
    float l=dot(col,vec3(.23,.67,.10));
    vec3 inkprint=mix(vec3(.023,.016,.046),vec3(.68,.39,.15),l*.52);
    col=mix(col,inkprint*(1.-.83*dist),(.18+.79*dist)*dawn*(1.-.8*actorDepth));
    col*=1.-.45*dawn*smoothstep(.28,.77,length(v-.5));
  }
  if(passage.x>0.){
    // Darken the distant lanterns behind the cut-in, keeping the face,
    // fingers and biscuit at full exposure. A short warm backlight on the bite.
    float outer=smoothstep(.12,.64,length((v-.5)*vec2(1.6,1.)));
    float back=smoothstep(1.66,3.02,z);
    vec3 tint=mix(vec3(.49,.22,.12),vec3(.071,.018,.057),passage.y);
    col=mix(col,col*tint*(1.-.71*outer)+vec3(.116,.005,.008)*passage.z,back*passage.x);
    col+=passage.z*vec3(.32,.075,.019)*ink;
  }
  if(passage.w>0.){
    // Death’s-Head Silk keeps the lanterns and the deck in daylight. Lift
    // wood and cloth, leaving already bright skin and steel alone.
    float l=dot(col,vec3(.23,.66,.11));
    float lift=passage.w*(1.-smoothstep(.16,.61,l));
    col=mix(col,vec3(l),.17*lift)+lift*(.14*col+vec3(.008,.007,.008));
    if(split.w>.0){
      // A short tear along the cut, confined to the point of contact.
      vec2 q=(v-split.xy)*vec2(size.x/size.y,1.);
      float u=dot(q,vec2(.75,-.66*split.z));
      float h=dot(q,vec2(.66*split.z,.75));
      float fiber=fract(sin(floor(h*680.+u*2.))*1997.17);
      float d=abs(h)+.14*abs(u)+.023*fiber;
      float stamp=smoothstep(.42,.86,split.w);
      col+=vec3(1.54,.16,.19)*stamp*(1.-smoothstep(.0,.089,d));
      col+=vec3(2.2,1.97,1.82)*stamp*(1.-smoothstep(.0,.027,d));
    }
  }
  if(overdrive.x>0.){
    float rear=smoothstep(3.9,7.7,z);
    float side=smoothstep(.145,.65,length((v-.5)*vec2(1.32,1.)));
    // Reconstruct elevation from the opaque depth and the camera's
    // world-space up row. Keep the fighters legible against the dim deck.
    float height=deck.w+z*dot(deck.xyz,vec3(v*2.-1.,1.));
    float figure=overdrive.z*smoothstep(.012,.14,height)*(1.-smoothstep(11.,15.,z));
    float amount=clamp(overdrive.x*(.33+.7*rear+.33*side),0.,1.);
    float l=dot(col,vec3(.23,.66,.11));
    vec3 dim=mix(col*vec3(.26,.076,.21),l*vec3(.116,.047,.19),.58);
    col=mix(col,dim,amount*(1.-figure*.89));
    col*=1.-overdrive.y*(.19+.53*rear+.19*side)*(1.-figure);
    col+=figure*overdrive.y*vec3(.32,.023,.019)*ink;
    if(verdict<0.){
      // A two-tone woodcut, under the actual sword and particles. Keep
      // the actors black and carve just the lit folds out in cinnabar.
      vec2 q=(v-split.xy)*vec2(size.x/size.y,1.);
      float u=dot(q,vec2(.75,-.66*split.z));
      float h=dot(q,vec2(.66*split.z,.75));
      float dry=fract(sin(floor(h*460.+u*3.))*1997.17);
      float rag=abs(h)+abs(u)*.22+dry*.12;
      float fiber=1.-smoothstep(.067,.46,rag);
      vec3 paper=mix(vec3(.008,.002,.012),vec3(1.35,.023,.034),fiber);
      paper=mix(paper,vec3(1.7,1.52,1.29),smoothstep(.79,.97,fiber));
      vec3 printInk=mix(vec3(.003,.001,.007),vec3(.77,.007,.014),smoothstep(.29,.36,l));
      col=mix(col,mix(paper,printInk,max(figure,.89*ink)),-verdict);
    }
  }
  float portrait=smoothstep(1.42,2.6,z);
  col*=mix(vec3(2.55,2.04,1.45),vec3(.62,.44,.86),portrait)*eclipse+(1.-eclipse);
  if(festival>.001){
    vec2 p=v*vec2(size.x/size.y,1.);
    float h=v.y+.053*sin(p.x*6.+time*.64)+.021*cos(p.x*14.-time);
    vec3 sky=mix(vec3(.003,.011,.092),vec3(.024,.171,.209),exp(-abs(h-.53)*8.));
    float ridge=sin(67.*p.x+9.*v.y+2.*sin(16.*p.x+time*.7));
    sky+=vec3(.037,.34,.29)*(.75+.25*ridge)*exp(-abs(h-.71)*14.);
    vec2 spark=p*61.+vec2(time*.49,-time*1.56);
    float star=fract(37017.2*sin(dot(floor(spark),vec2(18.1,1.18))));
    sky+=step(.933,star)*vec3(1.66,1.06,.49)*exp(-130.*dot(fract(spark)-.5,fract(spark)-.5));
    col=mix(col,.17*col+sky,festival*smoothstep(8.,26.,z));
    col*=mix(vec3(1.),mix(vec3(3.3,2.53,1.62),vec3(.88,1.17,1.06),portrait),festival);
  }
  if(furnace>.001){
    float curtain=sin(5.*v.x+1.1*v.y-time*.6)+.4*sin(11.*v.x+2.*v.y+time*.38);
    float haze=exp(-abs(7.5*(v.y-.42)-.52*curtain));
    vec3 sky=mix(vec3(.036,.003,.033),vec3(.69,.109,.024),haze);
    col*=mix(vec3(1.),mix(vec3(4.1,2.58,1.32),vec3(1.48,.95,.82),smoothstep(2.4,6.,z)),furnace);
    col=mix(col,.48*col+sky,furnace*smoothstep(7.,32.,z));
  }
  if(jungle>.001){
    vec2 p=v*vec2(size.x/size.y,1.);
    float curtain=sin(4.*p.x+1.56*v.y+time*.51)+.23*cos(11.*p.x-time);
    float aurora=exp(-3.5*abs((v.y-.62)*1.74+curtain*.42));
    float streams=pow(.5+.5*cos(52.*p.x+6.*curtain-time*1.31),4.);
    vec3 sky=mix(vec3(.115,.018,.127),vec3(.002,.037,.062),v.y);
    sky+=vec3(.097,.326,.097)*aurora*(.57+.38*streams);
    vec2 grid=p*57.+vec2(.68*curtain,time*.53);
    float stars=fract(739.65*sin(dot(floor(grid),vec2(21.13,47.46))));
    sky+=vec3(1.45,1.91,.39)*step(.915,stars)*exp(-117.*dot(fract(grid)-.5,fract(grid)-.5));
    col=mix(col,col*vec3(.24,.44,.51)+sky,jungle*smoothstep(7.4,26.,z));
    col*=mix(vec3(1.),mix(vec3(3.07,2.86,2.39),vec3(1.03,1.43,.96),portrait),jungle);
  }
  if(dusk>.001){
    float deep=smoothstep(7.,27.,z);
    vec2 f=v*vec2(size.x/size.y,1.);
    float veil=sin(f.x*5.+time*.37+1.6*v.y)+.52*sin(11.*f.x-time);
    float haze=exp(-abs((v.y-.47)*4.6+.53*veil));
    float stripe=pow(.5+.5*sin(67.*f.x+3.*veil-2.4*v.y),3.);
    vec3 sky=mix(vec3(.18,.024,.119),vec3(.015,.006,.117),v.y);
    sky+=vec3(.278,.067,.153)*haze*(.65+.24*stripe);
    vec2 cell=floor(f*75.);
    vec2 uv=fract(f*75.)-.5;
    float noise=fract(sin(dot(cell,vec2(27.173,16.319)))*374.147);
    float star=step(.968,noise)*(.6+.36*sin(4.*time+noise*327.));
    sky+=vec3(1.72,.96,.6)*star*exp(-dot(uv,uv)*82.);
    col=mix(col,col*vec3(.45,.16,.42)+sky,dusk*deep);
    col*=mix(vec3(1.),mix(vec3(3.25,2.47,1.42),vec3(1.04,.82,1.09),portrait),dusk);
  }
  if(ocean>.001){
    float farAway=smoothstep(8.,30.,z);
    vec2 f=vec2(1.81*v.x+.42*v.y,v.y);
    float shafts=.5+.5*sin(f.x*23.+time+.8*sin(46.*f.x-time*.8));
    float gleam=pow(max(.001,.5+.5*sin(f.x*54.-time*.8+1.4*sin(21.*f.x))),5.);
    vec3 abyss=mix(vec3(.002,.016,.084),vec3(.009,.28,.41),v.y*v.y);
    abyss+=vec3(.04,.32,.28)*(gleam*.29+.43*shafts)*v.y;
    col=mix(col,col*vec3(.11,.48,.63)+abyss*.83,ocean*farAway);
    col*=mix(vec3(1.),mix(vec3(2.91,2.02,1.38),vec3(.68,1.,1.),portrait),ocean);
  }
  col=stormLight(col,z);
  col=underGlass(utSky(col,z,ink),z,ink);
  col=txHeaven(lunarGrade(col,z),z);
  gl_FragColor=vec4(skybell(invertSea(witnessSky(col,z,ink),z,ink),z,ink),1.);}`,
    {
      ...sky.uniforms, swWeather, swTarget, zkStage, zkOrigin, zkEye,
      tx, txPoint, utStorm, utLens, utSea, utWorld, utFoot,
      moonPhase,
      lunation,
      vlSky,
      fuSky,
      fuStorm,
      fuWorld,
      fuStrike,
      vlTide,
      vlUp,
      vlEye,
      vlOrigin,
      vlLens,
      base: { value: opaque.texture },
      aria,
      icePaint,
      overdrive,
      passage,
      deck,
      split,
      verdict,
      night,
      dawnEye,
      dawn,
      eclipse,
      ocean,
      dusk,
      jungle,
      furnace,
      festival,
      time,
      depthMap: depth,
      size,
    },
  )
  const down = screen(
    `void main(){vec3 s=safeColor(texture2D(base,v).rgb);float lum=max(max(s.g,s.b),s.r);gl_FragColor=vec4(s*smoothstep(1.05,1.55,lum),1.);}`,
    { base: { value: combined.texture } },
  )
  const blur = (tex, x, y) =>
    screen(
      `uniform vec2 size;void main(){
   vec2 d=vec2(${x.toFixed(2)},${y.toFixed(2)})/size;
   vec3 col=texture2D(base,v).rgb*.227;
   col+=(texture2D(base,v+1.3846*d).rgb+texture2D(base,v-1.3846*d).rgb)*.3162;
   col+=(texture2D(base,v+3.2307*d).rgb+texture2D(base,v-3.2307*d).rgb)*.07027;
   gl_FragColor=vec4(col,1.);
 }`,
      { base: { value: tex }, size },
    )
  const bx = blur(a.texture, 6, 0),
    by = blur(b.texture, 0, 6)
  const grade = screen(
    `uniform bool icePaint; uniform vec4 zkStage,zkLens,utStorm,utLens; uniform sampler2D utNoiseMap; uniform float winterLight; uniform sampler2D paintMask; uniform vec3 lunation;uniform sampler2D soft;uniform vec3 royal,bowPrint; uniform vec4 woodcut;uniform float flash,wave,bloom,thermal,verdict;uniform vec4 pulse,split;uniform vec2 center,size;
 void main(){
  vec2 diff=v-center;
  float d=length(diff*vec2(size.x/size.y,1.));
  float w=max(0.,1.-abs(d-wave*.99)*8.)*(1.-wave)*step(.002,wave);
  vec2 p=v-diff*w*.068;
  float exposure=1.;
  if(pulse.w>.001){
    vec2 offset=v-pulse.xy;
    float r=length(offset*vec2(size.x/size.y,1.));
    float age=pulse.z;
    float local=pulse.w*(1.-smoothstep(.04,.36,r));
    float dip=smoothstep(-.095,-.058,age)*(1.-smoothstep(-.046,0.,age));
    float kick=smoothstep(-.01,.006,age)*(1.-smoothstep(.011,.049,age));
    float shock=1.-smoothstep(.0,.052,abs(r-.034-1.86*age));
    p-=offset*local*shock*smoothstep(-.02,.0,age)*.143;
    exposure+=local*(kick*.38-dip*.39);
    if(thermal>.5){
      float haze=smoothstep(.0,.076,age)*(1.-smoothstep(.17,.54,age))*local;
      p.x+=.006*haze*sin(v.y*134.-29.*age+3.*sin(v.x*63.+age*17.));
    }
  }
  if(split.w>0.){
    vec2 axis=vec2(.75,-.66*split.z);
    vec2 q=(v-split.xy)*vec2(size.x/size.y,1.);
    float d=dot(q,vec2(-axis.y,axis.x));
    float slip=(2.*smoothstep(-.028,.028,d)-1.)*(1.-smoothstep(.031,.132,abs(d)));
    slip*=1.-smoothstep(.078,.27,abs(dot(q,axis)));
    p=clamp(p+axis*vec2(size.y/size.x,1.)*slip*.013*split.w,.001,.999);
  }
  // A diagonal paper slip. Displace the scene and its highlights together.
  float seam=v.y-.48-(v.x-.5)*.27;
  if(woodcut.x>.0){
    p=clamp(p+sign(seam)*vec2(.026,.003)*woodcut.x,.001,.999);
  }
  vec3 source=texture2D(base,p).rgb;
  vec3 col=source;
  ${zoomBlur}
  ${prism}
  if(w>.001){col.r=texture2D(base,p-diff*w*.027).r;col.b=texture2D(base,p+diff*w*.023).b;}
  col=safeColor(col)+safeColor(texture2D(soft,p).rgb)*.34*bloom;
  col*=exposure*(1.035-.43*dot(v-.5,v-.5));
  col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,1.10);
  col+=flash*vec3(.62,.48,.32)*(1.+min(0.,verdict))+w*vec3(.14,.08,.03);
  if(woodcut.w>0.){
    // Quiet the cool scenery under the gilded screen. Protect skin values
    // and the silver print used to communicate the collision boundary.
    float blue=smoothstep(.022,.25,col.b-col.r);
    float outer=smoothstep(.29,.73,length((v-.5)*vec2(1.31,1.)));
    vec3 indigo=vec3(.011,.007,.028)+vec3(.26,.31,.52)*dot(col,vec3(.18,.55,.27));
    float silver=smoothstep(.36,.7,col.g);
    col=mix(col,indigo,woodcut.w*blue*(1.-.87*silver)*.72);
    col*=1.-outer*woodcut.w*.46;
  }
  if(woodcut.y>0.){
    float l=dot(col,vec3(.2126,.7152,.0722));
    float g=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 foil=vec3(1.09,.76,.41)*(.87+.13*g);
    vec3 block=mix(vec3(.006,.002,.012),foil,smoothstep(.065,.145,l+.021*g));
    float red=smoothstep(.23,.59,col.r-2.2*col.g);
    block=mix(block,vec3(.94,.004,.006),red);
    block=mix(block,vec3(1.5,1.21,.77),1.-smoothstep(.001,.007,abs(seam)+g*.004));
    col=mix(col,block,woodcut.y);
  }
  col*=1.-woodcut.z*.66;
  if(royal.y>.0)col*=1.-royal.y*(.33+.36*smoothstep(.21,.62,length(v-.5)));
  if(royal.x>.0){
   float luma=dot(col,vec3(.21,.63,.16));
   vec3 foil=mix(vec3(.61,1.18,1.6),vec3(1.62,.88,.31),royal.z);
   vec3 shadow=mix(vec3(.004,.011,.043),vec3(.059,.001,.015),royal.z);
   vec3 negative=mix(foil,shadow,smoothstep(.151,.48,luma));
   col=mix(col,negative,royal.x);
  }
  if(bowPrint.x>.0){
    float aperture=smoothstep(.16,.74,length((v-.5)*vec2(1.31,1.)));
    col*=1.-aperture*bowPrint.x*.34;
    // As the bows stop, hold only the vermilion cue and the glint on
    // their hair. Print the attack in vermilion and ivory on dark lacquer.
    float cinnabar=smoothstep(.02,.29,col.r-col.g*.86);
    col*=1.-bowPrint.y*(1.-.84*cinnabar);
    if(bowPrint.z>.0){
      float y=dot(col,vec3(.23,.68,.09));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      vec3 leaf=vec3(1.25,.99,.62)*(.89+.11*grain);
      vec3 ink=mix(vec3(.003,.006,.027),leaf,smoothstep(.036,.103,y+grain*.026));
      ink=mix(ink,mix(vec3(.43,.003,.019),leaf,smoothstep(.52,1.5,y)),cinnabar);
      col=mix(col,ink,bowPrint.z);
    }
  }
  if(verdict>0.){
    float l=dot(col,vec3(.28,.61,.11));
    float dye=smoothstep(.068,.38,col.r-col.g*1.6);
    vec3 ink=mix(vec3(.009,.004,.013),vec3(1.4,1.25,1.14),smoothstep(.05,.29,l));
    col=mix(col,mix(ink,vec3(1.15,.008,.018),dye),verdict);
  }
  if(lunation.z>.001){
    float light=dot(col,vec3(.24,.68,.08));
    float red=smoothstep(.055,.37,col.r-col.g*1.43);
    vec3 ink=mix(vec3(.009,.003,.017),vec3(.31,.34,.46),smoothstep(.087,.41,light));
    ink=mix(ink,vec3(.76,.002,.021),red);
    vec3 edge=mix(ink,vec3(1.26,1.08,1.04),smoothstep(.46,.85,light));
    col=mix(col,edge,lunation.z);
  }
  if(winterLight>0.){
    // Deep blue shadows with headroom for the sword edge and the dragon's
    // blue flame. The painted character mask is applied after this curve.
    vec3 lit=max(vec3(.0),col-vec3(.034,.029,.017));
    float l=dot(lit,vec3(.23,.64,.13));
    float mid=smoothstep(.01,.34,l);
    vec3 ice=lit*mix(vec3(.38,.69,.86),vec3(.97,1.03,1.06),mid);
    ice+=vec3(.001,.004,.015)*(1.-mid);
    ice*=1.-.37*smoothstep(.27,.73,length((v-.5)*vec2(1.12,1.)));
    col=mix(col,ice,winterLight);
  }
  ${engraving}
  ${glassPrint}
  col=max(vec3(0.),col);
  vec3 over=max(vec3(0.),col-.77);
  col=min(col,vec3(.77))+.23*(1.-exp(-over*4.34));
  if(icePaint) col=mix(col,source,clamp(1.-texture2D(paintMask,p).a,0.,1.));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`,
    {
      base: { value: combined.texture },
      soft: { value: c.texture },
      icePaint,
      zkStage,zkLens, winterLight, utStorm, utLens, utNoiseMap: sky.atlas,
      paintMask: { value: opaque.texture },
      lunation,
      size,
      flash,
      bowPrint,
      royal,
      woodcut,
      verdict,
      split,
      wave,
      center,
      bloom,
      pulse,
      thermal,
    },
  )
  renderer.autoClear = false
  renderer.info.autoReset = false
  let age = 1,
    strength = 0,
    incoming = false,
    ripple = true,
    reduced = false,
    stats = { calls: 0, tris: 0 }
  let view = new V()
  const focus = new V()
  let impulse = 0
  const pipe = {
    resetPulse() {
      impulse = 0
    },
    // One local impact per frame. Keep the largest nearby release and clear
    // the weight on every new field frame, including cinematic cutaways.
    focusImpact(x, y, z, elapsed, power, fire) {
      if (power <= impulse || reduced) return
      focus.set(x, y, z).project(camera)
      if (focus.z > 1 || focus.z < -1 || Math.abs(focus.x) > 1.16 || Math.abs(focus.y) > 1.16) return
      pulse.value.set(focus.x * 0.5 + 0.5, focus.y * 0.5 + 0.5, elapsed, power)
      thermal.value = fire && !touch ? 1 : 0
      impulse = power
    },
    swWeather: swWeather.value,
    swTarget: swTarget.value,
    vlSky,
    fuSky,
    utSea,
    utBrush,
    touch,
    spearCamera: camera,
    spearPoint: new V(),
    staffAtlas: sky.atlas.value,
    staffAxes: camera.matrixWorld,
    sceneColor: { value: opaque.texture },
    heroView,
    depth,
    size,
    stats,
    bloom,
    dispose() {
      sky.dispose()
      for (const pass of [copy, down, bx, by, grade]) {
        pass.material.dispose()
        pass.dispose()
      }
      for (const rt of [opaque, combined, a, b, c]) rt.dispose()
    },
    get reduced() {
      return reduced
    },
    reduce(val) {
      reduced = val
    },
    impact(force, wound = false, showRipple = true) {
      ripple = showRipple
      incoming = wound
      age = 0
      strength = force
    },
    resize() {
      let w = innerWidth,
        h = innerHeight,
        ratio = Math.min(devicePixelRatio, 1.65, Math.sqrt((touch ? 1200000 : 2600000) / (w * h)))
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h)
      const W = renderer.domElement.width,
        H = renderer.domElement.height
      size.value.set(W, H)
      opaque.setSize(W, H)
      combined.setSize(W, H)
      for (const rt of [a, b, c]) rt.setSize(Math.max(1, W >> 2), Math.max(1, H >> 2))
    },
    // Compilation alone leaves VAO uploads and the first blend pipeline
    // creation for combat. Draw one instance per effect into a tiny viewport
    // with the real depth and HDR attachments while the loading screen is up.
    primeEffects(group = effects) {
      const prior = renderer.getRenderTarget()
      const view = combined.viewport.clone()
      try {
        renderer.setRenderTarget(opaque)
        renderer.clear()
        combined.viewport.set(0, 0, 2, 2)
        renderer.setRenderTarget(combined)
        renderer.render(group, camera)
      } finally {
        combined.viewport.copy(view)
        renderer.setRenderTarget(prior)
      }
    },
    advance(dt) {
      age += dt
    },
    draw(dt, g) {
      pulse.value.w = reduced ? 0 : impulse
      sky.update(g, camera, reduced)
      renderer.info.reset()
      const t = g.action?.id === 'r' ? g.action.t : 0
      night.value = smooth(0.12, 0.85, t) * (1 - smooth(g.sword ? 2.97 : 2.45, g.sword ? 4.33 : 3.68, t))
      if (g.staff || g.twin || g.bow || g.hammer || g.lunar || g.glass || g.spear || g.corsair) night.value = 0
      const corsair = g.corsair && !g.bare && g.action
      exposure(corsair, utLens.value, utStorm.value, reduced, touch, age, incoming, camera, view, g, pipe.undertowHeight)
      reflectedLight(corsair, utFoot.value, reduced)
      expose(g,camera,pipe.glass,zkStage.value,zkLens.value,view,reduced,age,incoming)
      if (zkStage.value.x > 0) zkOrigin.value.set(Math.sin(g.action.dir),0,Math.cos(g.action.dir))
      if (swWeather.value.x > 0) swWeather.value.w = -view.set(g.x, 1 + (g.field?.elevation || 0), g.z).applyMatrix4(camera.matrixWorldInverse).z
      if (swWeather.value.x > 0 || zkStage.value.y || utFoot.value.x > 0 || utStorm.value.x > 0)
        utWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
      const spearFrame = g.spear && !g.bare ? t*60 : 0
      tx.value.x = spearFrame
      if (spearFrame) {
        const action = g.action
        const depth = -view.set(g.x, 0, g.z).applyMatrix4(camera.matrixWorldInverse).z
        tx.value.y = Math.max(1.5,depth)
        tx.value.z = !reduced && spearFrame >= 260 && spearFrame < 264 ? .82*(1-smooth(.009,.052,age)) : 0
        tx.value.w = Math.sin(action.dir)
        view.copy(pipe.spearPoint).project(camera)
        txPoint.value.set(.5+.5*view.x,.5+.5*view.y,view.z<1 ? 1 : 0)
      }
      const release = g.lunar && g.moon.release
      const delta = release ? moonfallTime(release, g.time) : -1
      const hunt = g.lunar && g.moon.rush
      let forged = release?.cuts || 0
      if (hunt) {
        for (let i = 0; i < hunt.cuts; i++) forged += smooth(0, 0.145, g.time - hunt.forged[i])
      }
      moonPhase.value.set(forged / rushLimit, release ? smooth(-0.45, -0.326, delta) : 0)
      lunation.value.set(
        g.lunar ? rushLevel(g) : 0,
        reduced ? 0 : .74 * smooth(-.144,-.094,delta) * (1-smooth(-.022,.012,delta)),
        !reduced && release?.confirmed && delta >= -.00001 && delta < .093 ? 1 - smooth(.032,.075,age) : 0,
      )
      const fulmenHit = g.hammer && t > 0 && t >= g.action.move.hit.at(-1)
      fuStorm.value.x = 0
      if (g.hammer && t) {
        const d = -view.set(0, 1, 0).applyMatrix4(camera.matrixWorldInverse).z
        if (t > 3.25) {
          const az = g.action.bearing + 0.22
          const proj = camera.projectionMatrix.elements
          fuWorld.value.copy(camera.matrixWorld).scale(view.set(1 / proj[0], 1 / proj[5], 1))
          // Unlike the pose, the short exposure impulse finishes during hitstop.
          fuStrike.value.set(
            Math.cos(az),
            Math.sin(az),
            reduced || !fulmenHit || incoming ? 0 : 1 - smooth(0.014, 0.046, age),
            g.action.caught ? 1 : 0.73,
          )
        }
        fuStorm.value.set(
          smooth(0.081, 0.651, t) * (1 - smooth(4.49, 5.29, t)),
          t,
          Math.max(1.25, d),
          reduced ? 0.16 : 1,
        )
      }
      if (g.hammer && g.action && !t && g.action.id !== 'dash') {
        const a = g.action
        const power = a.id === 'e' || a.id === 'f' ? 0.74 : a.remote || a.id === 'q' ? 0.45 : 0.21
        const w = power * smooth(0, 0.134, a.t) * (1 - smooth(a.move.cancel - 0.09, a.move.length, a.t))
        fuStorm.value.set(w, -1, 0, reduced ? 0.35 : 1)
      }
      vlTide.value.x = 0
      if (g.bow && t) {
        const m = camera.matrixWorld.elements,
          l = camera.projectionMatrix.elements
        vlOrigin.value.setFromMatrixPosition(camera.matrixWorldInverse)
        vlLens.value.set(2 / l[0], 2 / l[5])
        vlUp.value.set(m[1] / l[0], m[5] / l[5], -m[9], m[13])
        vlEye.value.set(
          -view.set(g.x, 1.32 + (g.field?.elevation || 0), g.z).applyMatrix4(camera.matrixWorldInverse).z,
          -view.set(0, 1.1, 0).applyMatrix4(camera.matrixWorldInverse).z,
        )
        vlTide.value.set(smooth(0.09, 1.18, t) * (1 - smooth(4.4, 5.145, t)), t, smooth(0.64, 3.12, t))
      }
      if (g.twin && t) dawnEye.value = -view.set(0, 1, 0).applyMatrix4(camera.matrixWorldInverse).z
      dawn.value = g.twin ? smooth(0.02, 0.61, t) * (1 - smooth(3.48, 4.21, t)) : 0
      if (g.tide) night.value = smooth(0.1, 0.83, t) * (1 - smooth(3.34, 4.78, t))
      if (g.vesper) night.value = smooth(0.117, 0.69, t) * (1 - smooth(3.692, 5.07, t))
      if (g.viridia) night.value = smooth(0.109, 0.584, t) * (1 - smooth(3.91, 5.22, t))
      if (g.yozora) night.value = smooth(0.16, 1.04, t) * (1 - smooth(3.68, 5.08, t))
      if (g.cinder) night.value = 0.89 * smooth(0.13, 0.88, t) * (1 - smooth(3.31, 4.53, t))
      festival.value = g.yozora ? night.value : 0
      furnace.value = g.cinder ? night.value : 0
      jungle.value = g.viridia ? night.value : 0
      dusk.value = g.vesper ? night.value : 0
      ocean.value = g.tide ? night.value : 0
      time.value = g.time
      eclipse.value = g.sword ? night.value : 0
      const cast = g.field?.rift && g.field.cast
      const print = cast || g.field?.lastStroke
      royal.value.setScalar(0)
      if (!reduced && g.field?.athy && print) {
        const delta = print.t - print.beats.at(-1)
        const dt = delta < 0 ? delta : Math.max(delta, age - 0.009)
        royal.value.set(
          smooth(-0.003, 0.006, dt) * (1 - smooth(0.027, 0.052, dt)) * (print.ultimate ? 0.91 : 0.36),
          smooth(-0.132, -0.086, dt) * (1 - smooth(-0.025, 0.0, dt)),
          print.id === 'palace' || print.id === 'moth' || print.deflected ? 0 : 1,
        )
      }
      woodcut.value.setScalar(0)
      if (print?.id === 'alibi') {
        const dt = print.t - execution
        woodcut.value.set(
          reduced ? 0 : smooth(-0.004, 0.027, dt) * (1 - smooth(0.039, 0.23, dt)),
          reduced ? 0 : smooth(-0.012, 0, dt) * (1 - smooth(0.026, 0.056, dt)),
          reduced ? 0 : smooth(-0.112, -0.065, dt) * (1 - smooth(-0.033, 0, dt)),
          smooth(0, 0.37, print.t) * (1 - smooth(12.28, 13, print.t)),
        )
      }
      bowPrint.value.set(0, 0, 0)
      if (cast?.id === 'lastBow') {
        const d = cast.t - cast.beats[2]
        bowPrint.value.set(
          smooth(0, 0.43, cast.t) - smooth(8.83, 9.92, cast.t),
          reduced ? 0 : 0.71 * (smooth(-0.145, -0.094, d) - smooth(0, 0.035, d)),
          reduced || d < 0 ? 0 : 1 - smooth(0.021, 0.054, d),
        )
      }
      verdict.value =
        !reduced && cast?.id === 'kingdom' && cast.fired === cast.beats.length
          ? 0.86 * (1 - smooth(0.028, 0.116, cast.t - cast.beats.at(-1)))
          : 0
      if (!reduced && g.field?.athy && g.field.state === 'won') {
        const elapsed = g.field.result - cut
        royal.value.y = 0.78 * (smooth(-0.18, -0.075, elapsed) - smooth(-0.03, 0, elapsed))
        if (elapsed >= 0) verdict.value = 0.86 * (1 - smooth(0.022, 0.058, elapsed))
      }
      overdrive.value.set(0, 0, 0)
      split.value.w = 0
      passage.value.set(0, 0, 0, 0)
      if (cast?.id === 'heir' || cast?.moth) {
        const time = cast.t,
          last = cast.marks?.[6]
        const m = camera.matrixWorld.elements,
          lens = camera.projectionMatrix.elements
        deck.value.set(m[1] / lens[0], m[5] / lens[5], -m[9], m[13])
        if (cast.moth) {
          passage.value.w = (smooth(0.11, 0.58, time) - smooth(5.83, 6.62, time)) * (1 - night.value)
          // Parry, dodge and reduced motion never get the cut-through.
          const mark = cast.marks[4]
          if (!reduced && mark?.landed && !mark.parried && time - mark.time < 0.11) {
            const t = time - mark.time
            view.set(mark.hitX - g.field.ox, 1, mark.hitZ - g.field.oz).project(camera)
            if (Math.abs(view.z) <= 1 && Math.abs(view.x) <= 1 && Math.abs(view.y) <= 1)
              split.value.set(
                0.5 + 0.5 * view.x,
                0.5 + 0.5 * view.y,
                mark.c * m[0] - mark.s * m[2] >= 0 ? 1 : -1,
                0.88 * (1 - smooth(0, 0.11, t)),
              )
          }
        } else {
          if (camera.fov < 40 && time < 1.876)
            passage.value.set(
              smooth(0.25, 0.86, time),
              smooth(1.012, 1.32, time),
              reduced ? 0 : smooth(1.123, 1.16, time) - smooth(1.178, 1.43, time),
              0,
            )
          const tense = smooth(1.56, 1.85, time) - smooth(5.8, 6.69, time)
          const breath = smooth(4.99, 5.37, time) - smooth(5.498, 5.59, time)
          const dip = smooth(2.024, 2.186, time) - smooth(2.217, 2.44, time)
          overdrive.value.set(
            (reduced ? 0.43 : 0.92) * tense * (1 - night.value),
            reduced ? 0 : breath + 0.66 * dip,
            smooth(1.84, 1.944, time),
          )
          if (!reduced && last?.landed && time - last.contactAt < 0.16) {
            // The simulation is frozen at contact. Advance the print on
            // the renderer clock just for that hold, once per landed cut.
            const elapsed = time - last.contactAt
            view.set(last.hitX - g.field.ox, 0.94, last.hitZ - g.field.oz).project(camera)
            split.value.set(
              view.x * 0.5 + 0.5,
              view.y * 0.5 + 0.5,
              last.c * m[0] - last.s * m[2] >= 0 ? 1 : -1,
              1 - smooth(0, 0.15, elapsed),
            )
            if (elapsed === 0) verdict.value = -(1 - smooth(0.028, 0.064, age))
          }
        }
      }
      icePaint.value = !!g.field?.ice
      winterLight.value =
        icePaint.value && cast?.hardOnly
          ? smooth(0.12, 1.85, cast.t) * (1 - smooth(cast.length - 1.13, cast.length - 0.06, cast.t))
          : 0
      aria.value =
        cast && !cast.funeral && !cast.moth
          ? (cast.hardOnly ? 0.14 : cast.id === 'lastBow' ? 0.07 : cast.ultimate ? 0.79 : 0.39) *
            smooth(0, 0.43, cast.t) *
            (1 - smooth(cast.length - 0.61, cast.length, cast.t)) *
            (1 - night.value)
          : 0
      flash.value =
        strength *
        (fulmenHit && !incoming ? 0 : 1 - smooth(0, 0.085, age)) *
        (reduced || cast?.funeral || cast?.moth
          ? 0.026
          : (g.staff || g.hammer || (g.bow && t) || g.lunar || g.glass || g.spear || g.corsair) && !incoming
            ? 0.055
            : cast
              ? 0.1
              : 0.2)
      wave.value = ripple && age < 0.52 && strength > 0.4 && !reduced ? Math.sqrt(age / 0.52) : 0
      heroView.value
        .set(g.x, g.glass && pipe.glass ? pipe.glass.face.y-.66 : corsair && pipe.undertowHeight != null ? pipe.undertowHeight : 0.94 + g.loft + (g.field?.elevation || 0), g.z)
        .applyMatrix4(camera.matrixWorldInverse)
      if (incoming) view.set(g.x, 1 + (g.field?.elevation || 0), g.z).project(camera)
      else view.set(0, 1, 0).project(camera)
      if (view.z > 1 || view.z < -1) wave.value = 0
      center.value.set(0.5 + 0.5 * view.x, 0.5 + 0.5 * view.y)
      pipe.beforeOpaque?.(renderer, camera)
      renderer.setRenderTarget(opaque)
      renderer.clear()
      const layerMask = camera.layers.mask
      if (zkStage.value.w > 0) camera.layers.set(3)
      renderer.render(scene, camera)
      camera.layers.mask = layerMask
      renderer.setRenderTarget(combined)
      copy.render(renderer)
      renderer.clearDepth()
      const before = renderer.info.render.calls
      renderer.render(effects, camera)
      stats.fx = renderer.info.render.calls - before
      stats.depth = !!opaque.depthTexture
      if (bloom.value) {
        renderer.setRenderTarget(a)
        down.render(renderer)
        renderer.setRenderTarget(b)
        bx.render(renderer)
        renderer.setRenderTarget(c)
        by.render(renderer)
      }
      renderer.setRenderTarget(null)
      grade.render(renderer)
      stats.calls = renderer.info.render.calls
      stats.tris = renderer.info.render.triangles
      stats.geo = renderer.info.memory.geometries
      stats.textures = renderer.info.memory.textures
      stats.hdr = half === T.HalfFloatType
    },
  }
  pipe.resize()
  return pipe
}
