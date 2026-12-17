import { skyGroups, skyVertex, skyFragment } from './celestial'
import { surface } from '../mesh'
import { swallow, pendant, atlas, island, luna, daystar } from './swallow'

// All transforms below are in the bound illustration's frame. In particular
// the flight feathers flex progressively from the shoulder to the wrist.
export const folioVertex = `
 #if INK==40
   float x=abs(p.x),r=max(0.,x-.39);
   float tail=1.-smoothstep(-3.41,-1.59,p.z);
   float phase=paint.x-.46*r+.36*min(0.,p.z);
   float angle=(paint.y+.44*sin(phase)-.15*cos(.92*r))*(1.-tail)*smoothstep(.36,1.,x);
   float y=p.y-.21;
   p.x=sign(p.x)*(.39+r*cos(angle)-y*sin(angle))*step(.39,x)+p.x*(1.-step(.39,x));
   p.y=.21+r*sin(angle)+y*cos(angle);
   p.z+=.16*r*sin(phase+.58)*(1.-tail);
   p.x+=tail*(.38*sin(p.z*1.48+paint.x*.69)+.39*sign(p.x)*cos(phase));
   p.y+=tail*(.63*sin(phase+p.z*.56)+.32*sin(2.*p.z+paint.x*.7));
   // Fold the lower bones just above the page during the dive.
   float mantle=max(paint.z-1.,0.);
   p.y=mix(p.y,max(-.83,p.y),mantle);
   float feather=smoothstep(.56,1.95,x);
   vec3 night=mix(vec3(.016,.017,.136),vec3(.114,.71,1.38),.21+.73*color.g);
   float shaft=1.-smoothstep(.02,.19,abs(uv.y-.5));
   dye.rgb=mix(color,night+vec3(.26,.68,1.)*shaft,mantle*feather);
   dye.rgb+=mantle*smoothstep(.61,.98,color.r)*vec3(.5,.52,.33);
   // Fold the swallow into Polaris from the tips toward the breast.
   float gold=smoothstep(.02,.43,1.-paint.z-.53*(1.-smoothstep(0.,4.,x)));
   dye.rgb=mix(dye.rgb,vec3(1.88,.61,.12)+color*vec3(.4,.68,.43),gold);
 #elif INK==41
   float w=uv.x, h=uv.y-.5;
   float tilt=paint.x + paint.y*(w-.55)*(.86+.22*sin(h*3.));
   float bend=(sin(3.14159*w)*(.107+.24*paint.y)+.031*w*w*cos(6.*h+time*.64))*clamp(3.*cos(tilt),-1.,1.);
   p=vec3(w*cos(tilt)-bend*sin(tilt),w*sin(tilt)+bend*cos(tilt),h+.02*sin(4.*w+3.*h)*paint.y);
 #elif INK==42 || INK==43
   float v=(uv.x-.5)*27., h=uv.y,age=paint.x, s=sign(paint.z);
   float k=abs(paint.z);
   float lineX=(k<.75?-3.16:3.16)*sin(.33*(v-paint.y));
   float amp=smoothstep(-.043,.103,age)*(1.-smoothstep(.11,.87,age));
   float plume=v*1.4+s*2.+.66*sin(v*2.2)-age*5.;
   float notch=sin(4.*v+2.*s-1.72*h);
   float rise=1.26+.52*cos(plume)+.34*notch+.19*sin(7.9*v+.43*h);
   float z=v-.93*h*h*s*amp;
   float goal=2.36;
   float width=goal*(1.-h*.82);
   float u=lineX+s*(width+.33*h*sin(plume+1.64*h));
   float y=.068+h*(.08+amp*1.16*rise);
   #if INK==43
     u=lineX+s*goal+h*.073;
     y=.07+.04*sin(3.*v)+.54*h*(1.-smoothstep(-.25,0.,age));
   #endif
   p=vec3(u,y,z);
 #elif INK==44
   float h=uv.x,a=6.283185*uv.y;
   float r=(.33+.32*h+.085*sin(6.*a+time*7.))*(1.-h*.69);
   p=vec3(r*cos(a)+.86*h*h,h,r*sin(a));
 #elif INK==45
   float h=uv.x,side=2.*uv.y-1.;
   float r=h*(.29+.13*sin(6.*h+paint.x));
   float x=h*(1.+.062*sin(7.*h+paint.x));
   p=vec3(x,side*r+.19*sin(h*4.7+paint.x)*h,h*h*(.52+.19*sin(9.*h+paint.y)));
 #elif INK==49
   // Gold leaf fans out from the closed page like the ribs of a wing.
   float s=uv.x,v=uv.y*6.283185,curve=sin(3.14159265*s);
   float w=.82*pow(max(.00001,curve),.65);
   p=vec3(s, w*cos(v)+.53*curve-1.89*s*s*(.83+.24*paint.y),.93*curve+.22*w*sin(v));
 ${skyVertex}
 #endif
`

export const folioFragment = `
 #elif INK==40
   float rim=pow(max(.0001,fresnel),1.38);
   float glint=smoothstep(.972,1.,sin(local.x*1.46+local.z*.44-time*3.24));
   c*=.49+.62*shading;
   c+=vec3(.27,.66,.79)*rim+vec3(.86,.51,.23)*glint*rim;
   c+=vec3(.12,.16,.22)*smoothstep(.5,4.,abs(local.x));
 #elif INK==41
   float sheet=dye.z;
   float margin=min(min(u,1.-u),min(v,1.-v));
   vec2 corner=vec2(u,v)-.5;
   vec2 uv=abs(corner);
   float kite=max(uv.x,uv.y)+2.1*min(uv.x,uv.y);
   float star=line(kite-.224,.006)+.52*line(kite-.251,.0028);
   float trim=line(margin-.027,.004)+.62*line(margin-.046,.0018);
   float filigree=line(length(uv-.411)-.097,.003)*step(.046,margin);
   float ruling=step(.066,margin)*step(.31,kite)*line(fract(v*23.)-.5,.064);
   float dyeInk=flow(st*.46,time*.041).x;
   float letters=ruling*smoothstep(.16,.57,dyeInk+.16*sin(126.*u));
   vec3 cream=mix(vec3(.038,.083,.26),vec3(.28,.14,.43),.15+.67*dyeInk);
   vec3 lapis=mix(vec3(.024,.018,.124),vec3(.067,.22,.39),dyeInk);
   c=sheet<0.?lapis:mix(cream,vec3(.86,.49,.28),.33*letters+.69*step(kite,.214));
   c*=.63+.31*shading;
   float motif=sin(14.*atan(corner.y,corner.x+.00001)+length(corner)*7.);
   float leaf=line(length(corner)-.26-.035*motif,.0024);
   float curl=line(length(uv-.411)-.119,.0026)*step(.046,margin);
   if(sheet<.5)c=sheet<0.?lapis:mix(c,vec3(.28,.072,.106),.33);
   float frame=trim+filigree+star+.58*leaf+curl+line(margin,.004);
   c+=vec3(1.34,.76,.29)*(sheet>0.?frame:.54*line(margin,.004));
   c*=.58+.42*smoothstep(.0,.14,u);
 #elif INK==42 || INK==43
   if(length(local.xz)>13.53)discard;
   float phase=dye.x;
   vec2 field=flow(vec2(u*2.73-.84*phase,v*.54-phase*.72),time*.33);
   float silk=sin(u*87.+.83*sin(16.*u)+v*2.43+field.x*4.-phase*4.);
   float cut=v+.24*(field.x-.5)+.08*silk;
   float core=1.-smoothstep(.06,.24,v);
   float vein=line(silk-.97,.023)*smoothstep(.21,.51,v);
   float rim=line(cut-.86,.017)+.26*line(cut-.77,.008);
   c=mix(vec3(.027,.073,.32),vec3(.027,.31,.56),.7*field.x+.24*silk+.14);
   c=mix(c,vec3(.726,.176,.278),smoothstep(.24,.88,v+.19*field.y));
   c+=vec3(1.66,.943,.38)*(.44*core+.66*rim+.24*vein)+vec3(.042,.29,.45)*fresnel;
   c+=vec3(.51,.38,.19)*(1.-smoothstep(0.,.16,phase));
   alpha*=(1.-smoothstep(.863,.935,cut))*(.67+.24*field.y);
   #if INK==43
     c=vec3(1.94,.41,.139)+vec3(.72,.89,.29)*core;
     alpha*=.6*(1.-smoothstep(.03,.84,cut))*(.52+.47*sin(142.*u-phase*11.));
   #endif
 #elif INK==44
   float f=flow(vec2(v*.42,u*.36-.47*time),time*.34).x;
   c=mix(vec3(.018,.12,.79),vec3(1.1,.31,.22),f);
   c+=vec3(1.65,1.26,.61)*(1.-u)*(.51+fresnel*.6);
   alpha*=(1.-smoothstep(.17,1.,u+.17*f))*(.48+.51*f);
 #elif INK==45
   float a=abs(2.*v-1.);
   vec2 ink=flow(vec2(u*.58-time*.33,v*.25),time*.31);
   c=mix(vec3(.27,.072,.52),vec3(.11,.9,1.09),ink.x);
   c+=vec3(2.26,1.16,.38)*(line(a-.84,.024)+.36*line(a-.17,.035)+1.-smoothstep(0.,.4,a));
   alpha*=(1.-smoothstep(.75,1.,u+.16*ink.y))*smoothstep(.0,.085,u)*(1.-smoothstep(.83,1.,a));
 #elif INK==46
   c=c*(.73+.41*shading)+vec3(.52,.23,.064)*fresnel;
 #elif INK==47
   c=c*(.54+.41*shading)+vec3(.106,.062,.19)*fresnel;
   c=mix(c,vec3(.323,.257,.524),.14+.32*smoothstep(25.,54.,eye.z));
 #elif INK==49
   float r=abs(cos(v*6.283185));
   float vein=line(r-.12,.016)+.39*line(r-.31,.011);
   float gilt=line(r-.96,.028)+.33*line(r-.8,.017);
   float print=sin(u*69.-r*3.2);
   float sheen=exp(-17.*abs(u-1.42*dye.x+.63));
   vec3 silk=mix(vec3(.27,.052,.19),vec3(.96,.21,.083),u+.13*print);
   silk=mix(silk,vec3(1.,.67,.34),.41*r+.47*sheen);
   c=silk*(.59+.29*shading)+vec3(1.72,.99,.34)*(gilt+.7*vein+.41*sheen);
   alpha*=.89;
 #elif INK==50
   c*=1.16+.48*shading;
   c+=vec3(.84,.41,.1)*fresnel;
 ${skyFragment}
 #elif INK==48
   c=c*(.62+.61*shading)+vec3(.82,.51,.18)*fresnel;
`
export function folioGroups(group, low) {
  const strip = (rows, cols) => surface(rows, cols, (u, v) => [u, v, 0])
  const jewel = pendant()
  return {
    ...skyGroups(group, low),
    songbird: group('Star swallow', swallow(low), 40, 2, true),
    flock: group('Dawn flock', swallow(true, true), 40, 7, true),
    atlas: group('Skybound pages', atlas(low), 41, 16, true),
    plumage: group('Wing strokes', strip(low ? 84 : 172, low ? 9 : 19), 42, 4, false, 3),
    nib: group('Wet edge', strip(low ? 63 : 108, 4), 43, 4, false, 1),
    fall: group('Star silk', strip(18, 9), 44, 34, false, 2),
    ray: group('Aurora plumes', strip(low ? 22 : 40, 6), 45, 32, false, 3),
    setting: group('Golden types', jewel, 46, 44, true),
    castles: group('Paper kingdoms', island(low), 47, 13, true),
    sun: group('First light', daystar(low), 50, 1, true),
    fan: group('Gilded remiges', strip(low ? 17 : 34, low ? 8 : 16), 49, 28, false, 2),
    moon: group('Lullaby moon', luna(), 48, 1, true),
  }
}
