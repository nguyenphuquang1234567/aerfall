// Painted fire. The bands wrap the lofted surface instead of facing the camera.
export const cinderShader = `
 #elif MODE == 70
  float theta=6.283185*y;
  float w=sin(3.*theta+u*13.-clock*10.+seed*9.)*.12;
  float flow=noise(vec2(7.*u-clock*6.+seed*11.,sin(theta)*3.+cos(theta)*2.+w));
  float fine=noise(vec2(13.*u-clock*8.,9.*cos(theta+w)+flow*3.));
  float split=.52*flow+.28*fine+w+.18*u;
  float jet=smoothstep(.13,.52,split-.13*phase);
  float foil=pow(max(.0,.5+.5*sin(5.*theta+u*17.+flow*4.-clock*6.)),12.);
  float rim=pow(1.-min(1.,abs(normal.z)),2.);
  col=mix(shade,body*1.19,smoothstep(.19,.56,split));
  col=mix(col,edge*vec3(2.41,1.59,1.12),smoothstep(.59,.78,split+.17*rim));
  col+=heat*(.51*foil+rim*.43)*edge;
  a=(.36+.61*jet)*smoothstep(.02,.25,u+.04*fine)*(1.-smoothstep(.97,1.,u));
  a*=smoothstep(.08,.24,split-.23*phase);
 #elif MODE == 71
  // Preserve the enamels, carved brow, teeth and whiskers of the Meshy mask.
  if(!gl_FrontFacing)discard;
  vec3 enamel=texture2D(swordMap,v).rgb;
  float rim=pow(1.-min(1.,abs(normal.z)),2.);
  float fleck=noise(localP.xy*12.+vec2(clock*1.8,-clock*3.));
  float dissolve=localP.z+.52+.27*fleck-.21*noise(localP.zy*27.)-phase*1.34;
  float gilded=smoothstep(.37,.73,enamel.r+.34*enamel.g);
  col=enamel*vec3(1.55,1.21,1.04)+vec3(.09,.007,.013);
  col+=heat*(rim*.79+.23*gilded+1.-smoothstep(.04,.121,dissolve))*mix(body,edge,.63);
  a=smoothstep(.0,.052,dissolve);
 #elif MODE == 72
  // Broken volcanic ceramic, with glowing seams at the split edges.
  float facet=dot(normal,vec3(.32,.77,.5))*.43+.48;
  float seam=abs(fract(3.*y+u*.59+.084*noise(vec2(u*9.,seed)))-.5);
  float split=smoothstep(.413,.495,seam);
  float strata=noise(vec2(4.*u+seed*23.,9.*y+u*3.));
  float molten=smoothstep(.78,.99,u+.21*strata-.37*phase);
  col=mix(shade*.36,shade*2.5,facet)+body*(.143*facet+.19*strata);
  col+=mix(body,edge,split)*(split+molten)*1.54*heat;
  a=1.-smoothstep(.79,1.,phase);
 #elif MODE == 73
  // Hot foil threads, flying brocade scraps and fan-shaped fractures.
  float pulse=.5+.5*sin(13.*u+clock*9.+seed*8.);
  float streak=smoothstep(.38,.52,y)*(1.-smoothstep(.53,.64,y));
  col=mix(body,edge*1.93,.26+.45*pulse+streak*.35)*heat;
  a=smoothstep(.0,.16,u)*(1.-smoothstep(.78,1.,u));
 #elif MODE == 74
  float wave=noise(vec2(cos(u*6.283)*8.+y*1.5-clock,sin(u*6.283)*8.-y*1.5));
  float border=abs(y-.59+.23*(wave-.5));
  col=mix(shade,body*1.35,smoothstep(.0,.61,y));
  col+=edge*heat*(1.-smoothstep(.016,.096,border))*1.75;
  a=smoothstep(.06,.42,y+wave*.19)*(1.-smoothstep(.68,.94,y))*(.33+.62*wave);
 `
