// Mirrors signedPage() in ending.js. coverage.mjs compares each GPU print
// with damage on the CPU, including the complement of the last river.
export const scriptInk = `
uniform float turnSide;
vec4 chapter(vec2 p,float k,float width,float shift,float progress){
 float u=p.x, v=p.y;
 bool stars=k==6.;
 float water=u-(k==5.?3.16*turnSide*sin(.33*(v-shift)):2.18*sin(.28*v));
 vec2 cell=abs(mod(p-shift+3.5,7.)-3.5);
 float d=stars?max(cell.x,cell.y)+1.46*min(cell.x,cell.y)-width
              :(abs(water)-width)*(k==7.?-1.:1.);
 float ink=1.-smoothstep(-.013,.013,d);
 float hair=edge(d+.205,.015);
 float stripe=sin(3.55*(stars?cell.y-cell.x:v)-clock*3.);
 float pulse=smoothstep(.74,.994,progress);
 float letters=stars?edge(min(cell.x,cell.y),.029):edge(1.-abs(stripe),.021);
 float guide=edge(d+.052,.052)+hair*(.32+.68*step(0.,stripe));
 float rib=stars?exp(-1.26*length(cell)):exp(-abs(water)*2.);
 vec3 gilt=vec3(1.76,.96,.39);
 if(hitAge>=0.){
   if(d>0.)discard;
   float t=hitAge;
   float flame=.5+.5*sin(1.87*u+.37*sin(4.2*v)+v*2.2-10.*t);
   vec3 body=mix(vec3(.094,.026,.35),vec3(.03,.55,.83),flame);
   vec3 hot=mix(vec3(1.95,.52,.19),vec3(2.36,1.56,.59),flame);
   vec3 c=mix(body,hot,1.-smoothstep(.02,.21,t)) + gilt*(guide+rib+.35*letters);
   return vec4(c,.94*(1.-smoothstep(.13,.55,t)));
 }
 float thread=.5+.5*sin(5.6*d+1.7*sin(1.7*v)+.42*u+clock*3.);
 vec3 danger=mix(vec3(.67,.026,.092),vec3(1.17,.12,.107),.21*thread+.5*progress+.29*pulse);
 danger+=gilt*(guide+.19*letters*hair+.21*rib+.1*letters*pulse);
 float wash=.56+.16*progress+.12*pulse+.38*guide;
 if(k==7.&&d>0.){
   float trim=edge(d-.1,.05);
   return vec4(vec3(.029,.46,.66)+vec3(.32,1.41,1.36)*(trim+.17*rib),
               (.47+.44*trim)*smoothstep(0.,.09,progress));
 }
 return vec4(danger,min(1.,wash)*ink*smoothstep(0.,.09,progress));
}`
