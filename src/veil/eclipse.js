import { surface, TAU, sin, cos } from '../mesh'

// The dark pupil is a lens. Beyond its edge the surface folds backwards
// into the ejecta. The folds grow wider on the two sides of the eye.
export function umbra(small) {
  return surface(small ? 32 : 56, small ? 108 : 192, (u, v) => {
    const a = TAU * v,
      r = 4 * u
    const z =
      r < 1 ? 0.52 * Math.sqrt(1 - r * r) : (r - 1) * (0.29 * sin(a * 5) + 0.18 * cos(9 * a) - 0.46)
    return [r * cos(a), r * sin(a), z]
  })
}

// Each front is a continuous loft across one of the three exposed sectors.
// The ridge overtakes its foot and curls back at the lip as it runs out.
export function facet(small) {
  return surface(small ? 24 : 36, small ? 54 : 104, (u, v) => {
    const x = v * 2 - 1,
      h = Math.abs(x)
    const a = 0.724 * x
    const billow = 0.63 + 0.21 * cos(10 * x + 0.57) + 0.12 * sin(18 * x) + 0.055 * sin(34 * x + 0.61)
    const crest = (1 - h * h) * (0.38 + billow)
    const lip = Math.max(0, (u - 0.53) / 0.47)
    const turn = 2.41 * lip
    const r = 0.11 + 11.22 * (1 - (1 - u) ** 1.64) + sin(turn) * crest * 1.82 + u * u * (billow - 0.5)
    const y = crest * (u * u * 2.22 + (1 - cos(turn)) * 1.74) + 0.38 * u
    return [r * sin(a), y, r * cos(a)]
  })
}

// The wave starts at the impact point, keeping the mirror shadows clear.
// Shell positions are evaluated from the cast clock even on a dropped frame.
export const displacement = `
#ifdef FACET
 float t = signal.z;
 float u=uv.x, v=uv.y*2.-1.;
 float lift=smoothstep(.055,.32,t);
 float breakUp=smoothstep(.29,1.02,t);
 float crest=sin(v*12.+u*2.7-t*6.)+.38*sin(v*25.-2.*u+t*7.);
 p.y*=1.+.11*crest*lift;
 p.y+=breakUp*max(.0,1.-v*v)*u*(1.6+.89*crest);
 p.x+=u*(.68*sin(3.*u-t*3.)+.32*crest);
 p.z+=u*(.31*crest-.86*lift*smoothstep(.73,1.,u));
#endif
#ifdef UMBRA
 float t=signal.z;
 float r=4.*uv.x;
 float flare=smoothstep(.79,2.87,r);
 float peel=smoothstep(.055,.52,t);
 float a=flare*(-.64+peel*1.03)+.13*peel;
 p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
 p.x*=1.+.64*flare;
 p.y*=1.-.36*flare;
 p.z+=.55*flare*sin(uv.y*18.84956-t*6.);
#endif
`

export const totality = `
#if defined(UMBRA) || defined(FACET)
 float age=s.z;
 float kick=(1.-smoothstep(.021,.073,age))*(1.-quiet);
 vec3 coal=vec3(.009,.001,.018);
 vec3 ruby=vec3(.42,.004,.032);
 vec3 solar=vec3(1.54,.196,.022);
 vec3 ivory=vec3(3.5,2.05,.64);
#endif
#ifdef UMBRA
 vec2 p=local.xy;
 float r=length(p);
 float phi=atan(p.y,p.x+.00001);
 float close=smoothstep(.19,.87,age);
 float split=smoothstep(.039,.39,age);
 float trail=smoothstep(.15,.89,age);
 float burst=smoothstep(.2,.59,age);
 float shell= .96+.078*split-.32*close;
 float h=r-shell;
 // Hot, broad folds roll off the pupil. The angular coordinates tile
 // across the seam and curl progressively with distance from the lens.
 float a=phi+.18*r-.62*age;
 float ang=phi*.318309886+.078*r-.19*age;
 vec2 flow=ink(vec2(.34*r-age*1.41,ang),.76*age);
 float jet=.5+.5*cos(8.*a+1.26*sin(3.*a+.49)+.54*cos(11.*a)-age);
 float jet2=.5+.5*sin(15.*a+1.7*sin(a*5.)+.63*r);
 float outflow=.7+.49*cos(2.*a-.5)+.31*jet2;
 float plume=1.19*jet*jet*jet+.24*jet2+.18*cos(a*4.+.6)+.17*sin(a*23.);
 float front=.26+outflow*.83+plume+.35*(flow.r-.5)+.13*(flow.g-.5);
 float path=h/max(.23,front);
 float field=1.-path+(.13*flow.g+.32*flow.r-.225)-.13*sin(r*5.3+a*4.);
 float curl=sin(10.*a+1.6*sin(4.*a+.63)+2.3*r-age*3.17);
 float streak=abs(sin(4.*a+1.7*r-.77*age+.23*curl));
 float wake=smoothstep(.25,.82,h)*(.29*streak+.08*curl);
 field-=wake;
 float peel=trail*(1.64+.28*cos(6.*a+.55*r))*(1.-.28*path);
 float body=field-peel;
 float burn=smoothstep(.09,.87,field);
 float sheen=body-.22*streak-.095*curl-.065*(1.-jet);
 vec3 flame=mix(coal,ruby,smoothstep(.08,.31,sheen));
 flame=mix(flame,solar,smoothstep(.33,.71,sheen));
 flame=mix(flame,ivory,smoothstep(.70,1.11,sheen));
 flame+=vec3(1.56,.36,.035)*filament(body-.125,.009);
 flame+=vec3(.76,.084,.027)*filament(sheen-.47,.009);
 flame+=vec3(2.05,.81,.18)*exp(-max(.0,h)*14.)*burn;
 flame+=vec3(1.08,.61,.09)*smoothstep(.68,.86,flow.g)*burn;
 float rimLight=exp(-abs(h)*23.);
 float eclipse=1.-smoothstep(.046,.36,age);
 float band=.51+.29*jet+.19*flow.g;
 // The slit burns through the glass. Two irregular plates of night
 // separate along an oblique fault before the remaining edges evaporate.
 float fault=abs(p.x-.061*p.y+.042*sin(4.*p.y)*burst);
 float iris=fault+.18*p.y*p.y-.092+.06*burst;
 float joint=abs(p.y+.267*p.x-.143*abs(p.x)+.09*abs(p.x+.31));
 float cut=joint+.075*p.x*p.x+.18-.24*burst;
 float tear=smoothstep(.25,.52,age);
 float shellGap=min(fault,joint)-.91*tear+.16*abs(p.y-.28*p.x);

 float fissure=min(iris,cut);
 float core=smoothstep(-.019,.006,fissure);
 vec3 dark=coal+vec3(.091,.002,.016)*r*r*(.4+.6*flow.r);
 dark+=vec3(.92,.078,.006)*exp(-abs(fissure)*13.);
 dark+=solar*rimLight*.41;
 vec3 heart=ivory+vec3(1.1,1.52,1.61)*exp(-fault*7.);
 vec3 center=mix(heart,dark,core);
 center+=ivory*(filament(h,.014)+.31*rimLight)*band;
 center=mix(center,ivory,kick);
 float corona=smoothstep(-.009,.019,h);
 c=mix(center,flame+ivory*rimLight,corona);
 c+=vec3(1.62,.63,.169)*exp(-abs(p.y-.15*p.x)*38.)*eclipse;
 float ash=1.-smoothstep(.32,.8,age);
 ash*=mix(1.,smoothstep(-.031,.012,shellGap),smoothstep(.26,.42,age));
 c+=ivory*filament(shellGap,.018)*smoothstep(.21,.37,age)*(1.-corona);
 float gas=smoothstep(-.021,.12,body)*(1.-smoothstep(3.45,3.97,r));
 alpha*=mix(ash,gas,corona);
#endif
#ifdef FACET
 float u=st.x, v=st.y*2.-1., x=abs(v);
 float fall=smoothstep(.12,.96,age);
 float drift=u-1.44*age;
 float stack=sin(10.*v+3.8*drift)+.43*sin(24.*v+5.8*drift);
 vec2 fire=ink(vec2(drift*.59,.22*v+.016*stack),age*.67);
 float ridges=sin(16.*v+1.32*stack+5.*u-age*4.4);
 float tongue= .2*stack+.41*(fire.r-.5)+.2*(fire.g-.5)+.068*ridges;
 float contour=.89-u-.26*x*x+(.26+.69*u)*tongue;
 float back=u-.31-.095*abs(v)+.39*tongue-1.11*fall;
 float face=min(contour,back);
 float curl=sin(8.5*v+.92*stack-5.73*drift+age*.88);
 float roll=sin(7.3*u+.81*stack-4.1*age+.44*curl);
 float peak=clamp(.34+.29*u+.35*(fire.r-.5)+.194*stack+.13*roll,0.,1.);
 float flame=clamp(.57*peak+.34*fire.g-.34*fall+.16*curl+.08*ridges,0.,1.);
 float lip=exp(-abs(face)*20.);
 float crest=exp(-abs(contour-.12)*13.);
 c=mix(coal,ruby,smoothstep(.043,.36,flame));
 c=mix(c,solar,smoothstep(.34,.73,flame));
 c=mix(c,ivory,smoothstep(.77,1.05,flame+kick*.33));
 c+=vec3(1.69,.591,.061)*lip+ivory*filament(face-.022,.009)*.41;
 c+=vec3(1.59,.44,.071)*crest*(.53+.47*roll);
 c+=vec3(.97,.28,.016)*filament(flame-.57,.009);
 c+=vec3(1.28,.42,.08)*(1.-smoothstep(.0,.17,gap));
 alpha*=clearFloor(world)*smoothstep(-.036,.026,face)*(1.-smoothstep(.81,1.,x))*(1.-smoothstep(.94,1.,u));
#endif
`

// The horizon folds towards the slit. The wafer-thin inner edge advances
// before the violet wake. Its two lips peel apart as the pupil opens.
export function horizon(small) {
  return surface(small ? 94 : 172, small ? 12 : 22, (u, v) => {
    const x = u * 2 - 1,
      side = v * 2 - 1
    const width = Math.max(0, 1 - x * x) ** 0.7
    const flare = 0.72 + 0.27 * sin(9 * x + side) + 0.14 * sin(22 * x - 3 * side)
    return [
      x,
      side * width * flare,
      width * (0.61 * (1 - side * side) - 0.41 * side * side + 0.27 * cos(8 * x) * side),
    ]
  })
}
export const shear = `
#ifdef HORIZON
 float x=abs(p.x);
 float age=signal.z;
 float tip=age-.058*x;
 float rip=smoothstep(-.038,.045,tip);
 float shear=smoothstep(.042,.44,tip);
 p.y*=.14+rip*(1.-.61*shear);
 p.y+=position.x*.36*shear+.14*sin(13.*p.x-4.*age)*p.y;
 p.z+=.3*rip+.89*shear*sin(position.x*7.)*abs(p.y);
#endif
`
export const sundering = `
#ifdef HORIZON
 float t=s.z;
 float x=abs(local.x), y=st.y*2.-1.;
 float age=t-.058*x;
 float rise=smoothstep(-.036,.048,age);
 float fade=smoothstep(.119,.51,age);
 float heat=(1.-smoothstep(.043,.195,age))*(1.-.59*quiet);
 vec2 fire=ink(vec2(1.13*x-t*1.83+.23*sign(y),.21*y+.065*sin(17.*x)),.8*t);
 float f=fire.r+.31*(fire.g-.5);
 float jag=.14*sin(31.*x+5.*y+4.*t)+.07*sin(57.*x-12.*y);
 float core=abs(y-.31*fade*(f-.5)-.042*sin(16.*local.x)*rise);
 float channel=core+.74*fade;
 float lip=.74+.49*(f-.5)+jag;
 float tear=lip-channel;
 float scab=filament(tear-.044,.017);
 float hot=exp(-core*10.);
 float flare=exp(-x*11.)*exp(-core*3.)+exp(-abs(age-.034)*36.);
 vec2 warp=vec2(.012*(f-.5),.042*sign(y)*hot);
 vec3 scene=texture2D(sceneColor,clamp(gl_FragCoord.xy/size+warp*(1.-quiet),.001,.999)).rgb;
 vec3 shade=vec3(.006,.001,.013)+scene*.077;
 shade+=vec3(.67,.046,.98)*(.54*scab+.41*exp(-17.*abs(tear))+.17*f);
 vec3 goldFire=mix(vec3(.76,.011,.085),vec3(3.11,.83,.068),smoothstep(.026,.3,hot));
 float seam=filament(core,.027+.022*heat+.034*flare);
 c=shade+goldFire*hot*(.76+1.33*heat+.41*flare);
 c+=vec3(3.67,2.91,1.78)*seam*(.8+heat);
 c+=vec3(1.7,.33,.064)*filament(channel-.22-.28*(f-.5),.012)*rise;
 c+=vec3(1.7,.54,.13)*scab*hot;
 // Preserve the silhouette and original vertical pupil after the snap.
 float gapAtEye=.211*smoothstep(.025,.18,t);
 alpha*=mix(1.,smoothstep(gapAtEye-.032,gapAtEye+.03,x),smoothstep(.017,.1,t));
 alpha*=smoothstep(-.08,.02,tear)*(1.-smoothstep(.89,1.,x));
#endif
`
