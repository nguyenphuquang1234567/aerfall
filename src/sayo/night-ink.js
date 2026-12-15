import { rim } from '../rift/duel'
import { TAU } from '../mesh'

// The panels are parameter grids. The vertex pass lays them on the arena
// and animates their folds. Roof fragments use a curved ceramic cross-section.
function tile(u, v) {
  const a = v * TAU
  const x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.32)
  return [
    x * (0.83 + 0.17 * u),
    0.17 * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.38) - 0.46 * x * x,
    u - 0.5 + 0.13 * x + 0.09 * Math.sin(x * 9),
  ]
}
export function nightForms(batch, mobile) {
  const plane = (u, v) => [u, v, 0]
  return {
    print: batch(18, 'Nightfall print', plane, mobile ? 50 : 90, 10, 4),
    braid: batch(19, 'Sutra', plane, mobile ? 104 : 180, 6, 14),
    breaker: batch(20, 'Eave fracture', plane, mobile ? 256 : 384, 12, 3),
    tile: batch(21, 'Glazed tiles', tile, 5, 16, 90),
    vane: batch(22, 'Raven mantle', plane, mobile ? 15 : 24, 6, 180),
    wake: batch(24, 'Brush wake', plane, 82, 9, 9),
    talon: batch(23, 'Falling talon', plane, 47, 8, 14),
  }
}
export const nightVertex = `
 #if KIND==18
   float a=uv.x,b=uv.y;
   float crest=sin(3.14159*b)*(.54+.31*sin(a*57.+time*13.)+.15*sin(92.*a+5.*b-time*11.));
   p=vec3(b*2.-1.,crest,a*2.-1.);
 #elif KIND==19
   // The two edges interlace. The bows pull into a hairline before release.
   float a=uv.x, h=uv.y*2.-1.;
   float phase=paint.x,draw=paint.y;
   float k=a*31.415926+phase+time*1.81;
   float fold=sin(k);
   float width=(.066+.144*abs(fold))*(1.-.72*draw);
   float twist=k*.5+sin(2.*k)*.58;
   float lift=.48+.37*cos(k)+.13*sin(2.*k+phase);
   p=vec3((.71-.57*draw)*fold+h*width*cos(twist),lift+width*h*sin(twist),a*2.-1.);
 #elif KIND==20
   // A radial surface with a moving undercut. Inner and outer radii stay
   // invariant as individual ridges heave up behind the advancing lip.
   float a=uv.x*6.283185,b=uv.y;
   float r=mix(paint.x,paint.y,b);
   float face=.5+.5*cos(17.*a+4.*b-time*5.+sin(a*9.+time*4.));
   float peak=.5+.5*sin(a*37.-3.*b+sin(21.*a+time*4.));
   float fin=pow(max(0.,sin(3.14159265*b)),.63);
   p=vec3(sin(a)*r,fin*(.17+.41*face+.46*peak*peak)*(.3+.7*b),cos(a)*r);
 #elif KIND==21
   // Broken ceramic with a turned lip along the finished edge.
   p.y+=.13*smoothstep(.8,.91,uv.x);
 #elif KIND==22
   // The rachis bends under load. Every primary has a convex leading
   // vane, indented barbs and a swept, split point.
   float a=uv.x,h=2.*uv.y-1.;
   float wave=sin(3.14159265*a);
   float split=pow(max(0.,sin(a*46.+paint.x*3.)),7.)*pow(abs(h),4.);
   float side=h*(.81+.19*h)*pow(max(.0,wave),.58)*(1.-.31*split);
   p=vec3(side+paint.x*a*a*(.56+.72*a),wave*(.31-.29*h*h)+.16*side+.14*a*a*sin(time*6.+paint.x*7.),a);
 #elif KIND==23
   float a=uv.x,b=uv.y,h=sin(3.14159265*a);
   float r=.048+pow(max(.0,a),.74)*(.57+.41*b)+.18*h;
   float turn=paint.x*(a-.5)+.19*h*(1.-b);
   p=vec3(r*sin(turn),a+.14*h*(b-.5),r*cos(turn));
 #elif KIND==24
   float a=uv.x,b=uv.y;
   float curve=sin(a*3.14159);
   float flex=sin(a*6.28+paint.x);
   float arc=curve*(.72+.31*flex);
   p=vec3(a,curve*(.35+(.26+.34*flex)*b+.17*sin(7.*a+paint.x)),arc*(.14+b*.86)+.1*curve*flex+.034*curve*sin(26.*a+paint.x*5.));
 #endif
 #if KIND>=18
   radial=(instanceMatrix*vec4(p,1.)).xyz;
 #endif
`
export const nightPigment = `
 #elif KIND>=18
   vec3 ruby=vec3(1.51,.014,.041),gold=vec3(2.16,.69,.167),chalk=vec3(2.71,2.2,1.83);
   vec3 dusk=vec3(.028,.019,.099),blue=vec3(.051,.36,1.21);
   // Only the airborne silhouette attached to Sayo can overhang the roof.
   #if KIND==22
   if(pigment.z>=0.)
   #endif
   alpha*=smoothstep(0.,.086,${rim}-length(radial.xz+stageOffset));
   #if KIND==19 || KIND==22
    if(prison.w>0.){
      float lateral=abs(dot(radial.xz+stageOffset,prison.xy)-prison.z);
      float margin=prison.w<1.5?.68-min(lateral,abs(lateral-4.2)):2.95-lateral;
      alpha*=smoothstep(0.,.077,margin);
    }
   #endif
   #if KIND==18
    float kind=pigment.x,age=pigment.y;
    float flash=1.-smoothstep(.0,.176,abs(age));
    vec2 dye=flow(vec2(2.64*u-time*.42,v*.44),time*.55);
    float hem=abs(2.*v-1.);
    float split=abs(fract(u*13.-.43*hem+.16*dye.x+time*.42)-.5);
    float thread=fine(split-.22,.018);
    float barbs=sin(43.*v+12.*dye.y+19.*u-8.*time);
    float field=smoothstep(.21,.87,dye.x+.13*barbs);
    float slit=fine(hem-1.+smoothstep(.0,.22,age)+.12*(dye.x-.5),.038);
    c=mix(ink,ruby,(.11+field*.58)*(.62+.38*flash));
    c+=gold*thread*(.11+.32*field)+chalk*(.54*fine(hem-.966,.018)+.64*slit+.13*flash*field);
    if(kind>1.5){
      float shaft=abs(v-.5+.26*sin(7.*u+time*4.));
      c=mix(ink,ruby,field*.38)+gold*(.22*thread+fine(shaft,.023)*.41);
      c+=chalk*fine(v-.952,.024)*.81+ruby*(.82*fine(v-.87,.06)+.44*field);
      if(kind>2.5)c+=gold*.16*flash*field+chalk*slit*.31;
    }
   #elif KIND==19
    float h=abs(2.*v-1.);
    float stripe=abs(fract(55.*u-1.7*time)-.5);
    float knot=fine(.75*h+stripe-.54,.046);
    float glint=pow(max(0.,cos(31.416*u-7.*time+pigment.x)),16.);
    c=mix(ink,ruby,(.06+.35*shade+.094*sin(14.*v+23.*u))*(.54+.43*h));
    c+=gold*(.26*knot+.43*fine(h-.77,.038))*(.29+.69*shade);
    c+=chalk*(.16*fine(h-.96,.04)+.29*glint+.067*pigment.z)+ruby*.28*pigment.z;
   #elif KIND==20
    vec2 dye=flow(vec2(6.*u,.46*v-time*.9),time*.59);
    float d=v+.24*(dye.x-.44);
    float chisel=fract(27.*u-.47*v+.15*dye.x);
    float face=smoothstep(.14,.83,d);
    float crack=fine(chisel-.54,.024)*face;
    float edge=fine(d-.78,.031);
    c=mix(dusk,blue,face*(.31+.61*dye.y)*shade);
    c+=ice*(edge+.58*crack+.34*pow(face,5.)+.24*fine(v-.959,.028));
    c+=chalk*fine(d-.89,.018)+vec3(.49,.72,1.)*pigment.z*face;
    if(pigment.x==0.){
     c=mix(ink,c,.17*smoothstep(.16,.87,v)+.063);
     alpha*=.62+.3*face;
    }else c*=.59;
   #elif KIND==21
    c=mix(ink,vec3(.056,.111,.24),shade*shade);
    c+=ice*(.28*fresnel+.19*fine(u-.922,.022))+.13*gold*fine(u-.86,.014);
    c+=pigment.rgb*(.08+fine(u-.038,.03))*.84;
   #elif KIND==22
    float h=abs(v-.5)*2.;
    float notch=sin(117.*u-19.*h+5.*sin(u*5.)+pigment.x);
    float groove=.5+.5*notch;
    float tip=smoothstep(.43,.97,u+.12*h);
    float band=abs(u-.72+.14*h-.04*sin(v*6.28));
    float vein=fine(v-.48,.014)*(1.-smoothstep(.56,.94,u));
    float trim=fine(h-.955,.034)*smoothstep(.14,.84,u);
    float slash=fine(band-.035,.014);
    float fold=.19+.52*shade+.22*groove;
    float sheen=abs(pigment.z);
    vec3 tint=mix(ruby,blue,pigment.y);
    vec3 foil=mix(gold,ice,pigment.y);
    c=mix(ink,dusk,fold)+tint*fold*(.016+.34*tip*tip+.029*groove);
    c+=foil*(.19*vein+.31*slash*tip+.21*trim)+chalk*(.12*trim+.18*fine(band,.011)*tip)*sheen;
    c+=tint*sheen*(.21*tip+.17*pow(max(0.,sin(8.*u-time*15.)),8.));
    alpha*=1.-.81*smoothstep(.48,.95,h)*smoothstep(.49,.99,notch);
   #elif KIND==23
    vec2 dye=flow(vec2(u*.91-time*.51,v*.42),time*.41);
    float blade=v+.34*(dye.x-.5)*(1.-v);
    float glint=pow(max(0.,cos(9.*u-12.*time)),6.);
    c=mix(ink,blue,smoothstep(.29,.93,blade)*(.46+.53*dye.y));
    c+=ice*(.42*fine(blade-.72,.019)+.72*fine(blade-.94,.034)+.12*fresnel);
    c+=chalk*(glint+.45)*fine(v-.991,.014);
    alpha*=smoothstep(.0,.23,sin(3.14159*u))*smoothstep(.02,.41,blade);
   #elif KIND==24
    vec2 dye=flow(vec2(1.41*u-time*.71,.36*v),time*.64);
    float edge=v+.38*(dye.x-.5)*(1.-v);
    float veins=.5+.5*sin(48.*v+8.*dye.y+21.*u-time*9.);
    c=mix(ink,ruby,smoothstep(.29,.89,edge)*(.34+.24*veins+.31*dye.y));
    c+=gold*fine(edge-.73,.02)*dye.y+chalk*fine(edge-.965,.033)*(.3+.65*dye.y);
    float split=.7+.25*sin(84.*v+10.*dye.y);
    alpha*=smoothstep(.18,.83,edge)*smoothstep(.0,.14,sin(3.14159*u))*mix(split,1.,smoothstep(.84,.98,v));
    c*=.66;
   #endif
`
