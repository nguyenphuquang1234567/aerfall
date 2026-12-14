// UVs follow the damage test, including the safe hole of a storm. The mark is
// drawn once on the slope, then becomes a cooling scar in that same footprint.
export const tracery = `
 varying vec2 st;
 uniform float progress,opacity,lane,count,hole,age,ratio;
 uniform vec3 tint,edge;
 float stroke(float d,float w){return 1.-smoothstep(w,w+max(fwidth(d),.0025),abs(d));}
 float grain(vec2 p){
    vec3 a=fract(p.xyx*vec3(.103,.113,.137));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
 }
 float field(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),mix(grain(i+vec2(0.,1.)),grain(i+1.),f.x),f.y);
 }
 void main(){
    float along=st.x;
    float rim=1.-along;
    float crossway=abs(st.y*2.-1.);
    bool road=lane>.5;
    if(road)rim=min(1.-crossway,min(along,1.-along)*ratio);
    else if(hole>.5)rim=min(rim,along);
    float angle=st.y*6.283185;
    vec2 p=road?vec2(along*ratio,st.y*2.-1.):mix(ratio,1.,along)*vec2(cos(angle),sin(angle));
    float coast=fract((road?along:st.y)*count);
    float arc=abs(coast*2.-1.);
    float scallop=1.-arc*arc;
    float scroll=road?arc*.072:.149*scallop;
    float ridge=stroke(rim-.079-scroll,.005);
    float inside=stroke(rim-.079-(road?1.-arc:arc)*.118,.004);
    float knot=stroke(abs(rim-.164)+arc*.14-.047,.008);
    float filigree=ridge+inside*.58+knot;
    float outline=stroke(rim-.016,.013)+.54*stroke(rim-.057,.004);
    float glyph=road?stroke(abs(fract(along*count-progress*1.39+.16*crossway)-.5)-.09,.016)*(1.-smoothstep(.26,.51,crossway)):
       stroke(along-.5-.17*cos(5.*angle+progress*1.52),.007)+.7*stroke(along-.51-.081*cos(10.*angle+progress*3.04),.005);
    float fill=1.-smoothstep(progress-.034,progress+.022,along);
    float front=stroke(along-progress,.012);
    float pause=smoothstep(-.107,-.06,age)*(1.-smoothstep(-.048,-.003,age));
    float edgeMask=1.-smoothstep(.03,.27,rim);
    float danger=1.-.65*pause;
    vec3 ground=tint*(.4+.28*fill+.28*progress)*danger;
    ground=mix(ground,vec3(.066,.009,.031),edgeMask*.91);
    vec3 ornament=(edge*.91+vec3(.38,.17,.12))*filigree+glyph*vec3(.71,.27,.07);
    vec3 color=ground+danger*(ornament+vec3(1.,.37,.1)*front)+outline*(tint+vec3(1.2,.61,.24));
    float alpha=min(.97,.21+.12*fill+.33*edgeMask+.42*outline+danger*(.36*front+.25*glyph+.26*filigree));
    if(age>=0.){
       float n=field(4.58*p)+field(p*13.8)*.34+field(43.*p)*.17;
       float reach=road?crossway:along;
       float e=clamp((age-.064*along)*1.21,0.,1.);
       float drift=abs(n-.75);
       float veins=stroke(drift,.023)+.37*stroke(drift-.11,.009);
       float flare=(1.-smoothstep(.003,.051,age));
       float cracks=veins*(1.-smoothstep(.29,.98,e));
       float warm=exp(-drift*12.)*.42+cracks*1.95;
       float burn=1.-smoothstep(.52,1.26,reach+.76*e-n*.34);
       float contour=1.-smoothstep(.03,.27,rim);
       vec3 ember=vec3(.033,.013,.032)+edge*warm+flare*(edge+.48)*(.4+veins);
       float mixIn=smoothstep(.0,.051,age);
       color=mix(color,ember,mixIn);
       alpha=mix(alpha,(.46+warm*.36+flare*.3)*burn*(1.-contour*.96),mixIn);
    }
    gl_FragColor=vec4(color,opacity*clamp(alpha,0.,.99));
 }`
