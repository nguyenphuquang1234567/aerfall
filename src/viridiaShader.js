export const viridiaShader = `
 #elif MODE==19
  // Viscous sap. Two moving layers below a clear curved meniscus.
  float rim=pow(1.-min(1.,abs(normal.z)),2.);
  float w=noise(vec2(u*4.+clock*2.,7.*y+seed*5.));
  float slick=smoothstep(.039,.39,normal.y)*smoothstep(.35,.69,normal.x);
  float whirl=pow(.5+.5*sin(21.*u-20.*y-9.*clock+w*5.),3.);
  col=mix(shade,body,.28+.58*w+.31*whirl);
  col+=edge*(.12+1.3*rim+.48*smoothstep(.55,.89,u)+.39*whirl)*heat;
  col+=vec3(2.6,2.9,1.56)*slick;
  a=.74+.25*rim;
 #elif MODE==20
  // A liquid filament with counter-rotating currents along the spine.
  float z=6.283*y;
  float curl=sin(z*2.+11.*u-clock*7.+phase);
  float flow=noise(vec2(9.*u-clock*6.,12.*y+1.6*curl));
  float jet=pow(.5+.5*cos(3.*z+16.*u+2.*flow-clock*10.),6.);
  float veins=smoothstep(.71,.93,flow+.22*curl);
  float edgeGlow=pow(1.-abs(normal.z),2.);
  col=mix(shade,body,.31+.33*flow+.39*curl);
  col+=edge*(.23+jet*1.66+veins*.94+edgeGlow*.9)*heat;
  col+=vec3(1.2,.88,.49)*pow(jet,4.);
  a=(.5+.26*jet+.19*flow+.08*curl)*smoothstep(.0,.239,u);
 #elif MODE==21
  // Polar UV on a pleated surface. Drifting islets and concentric capillaries.
  float az=6.283185*u;
  vec2 pt=vec2(cos(az),sin(az))*y;
  float base=noise(5.*pt+vec2(.81*clock,-.47*clock));
  float thin=noise(15.*pt+vec2(base*2.,clock));
  float veins=smoothstep(.44,.51,base+.24*thin)-smoothstep(.55,.66,base+.24*thin);
  float branch=.681+.119*cos(7.*az+1.8*y-clock*.64)+.042*cos(14.*az-2.*clock);
  float crest=abs(y-branch);
  float vein=abs(fract(7.*u+.13*sin(6.*y-clock*2.)+.057*base)-.5);
  float border=abs(y-.913+.034*thin);
  float pulse=abs(y-phase);
  col=mix(shade,body,.16+base*.63+.13*veins);
  col+=body*(.33+.67*thin)*veins;
  col+=edge*(.41*veins+1.72*(1.-smoothstep(.0,.012,crest))+1.06*(1.-smoothstep(.0,.023,border)));
  col+=vec3(1.56,.61,.23)*(1.-smoothstep(.0,.026,vein))*smoothstep(.68,.88,y);
  col+=edge*1.61*(1.-smoothstep(.0,.051,pulse))*heat;
  a=(.67+.26*veins+.11*base)*(1.-smoothstep(.89,1.,y));
 #elif MODE==22
  float ribs=.5+.5*cos(37.69*y+9.*u+seed*3.);
  float cut=abs(fract(4.*y+1.67*u+seed)-.5);
  float pulse=pow(.5+.5*sin(29.*u+seed*8.-clock*9.),5.);
  float rim=pow(1.-abs(normal.z),2.);
  col=mix(shade,body,.13+.27*ribs+.37*u+.11*normal.y);
  col=mix(col,edge,.74*smoothstep(.71,1.,u));
  col+=edge*(.41+pulse+.56*rim)*(1.-smoothstep(.009,.071,cut));
  col+=vec3(2.,.72,.25)*smoothstep(.959,.991,ribs)*(.29+.41*pulse);
  col+=edge*(.52*rim+1.88*smoothstep(.91,1.,u));
  a=.954;
 #elif MODE==23
  float q=abs(y*2.-1.);
  float vein=abs(fract(9.*u-2.44*q+.26*q*q)-.5);
  float freckles=noise(vec2(u*27.,y*18.+seed*23.));
  float flare=smoothstep(.69,.99,u+.16*q);
  float fold=1.-smoothstep(.018,.092,q);
  float rim=smoothstep(.88,.974,q);
  col=mix(shade,body,.29+.347*fold+.29*sin(4.51*u)+.15*normal.z);
  col*=1.-.86*smoothstep(.62,.81,freckles)*(1.-flare);
  col+=body*.45*(1.-smoothstep(.021,.095,vein));
  col=mix(col,edge*1.35,flare);
  col+=vec3(1.55,.683,.124)*(rim+.58*fold+.19*pow(.5+.5*cos(23.*u-clock*9.),5.));
  a=.94;
 #elif MODE==24
  float f=noise(vec2(4.2*u-clock*1.57,5.*y+phase));
  float w=noise(vec2(8.*u-clock*2.12,9.*y-2.*f));
  float filament=pow(.5+.5*cos(21.*y+7.*f+11.*u),5.);
  float band=smoothstep(.0,.18,y)*(1.-smoothstep(.61,1.,y));
  col=mix(shade,body,.28+.46*f+.46*w);
  col+=edge*(filament*.64+.41*w)*heat;
  a=.56*band*smoothstep(.0,.2,u)*(1.-smoothstep(.62,.994,u))*smoothstep(.27,.77,f+.31*w);
 #elif MODE==25
  float a0=6.283*u;
  vec2 uvp=vec2(18.*cos(a0)+2.*y,18.*sin(a0)-clock*3.);
  float foam=noise(uvp)+.42*noise(uvp*2.6+y*7.);
  float rim=1.-smoothstep(.014,.078,abs(y-.883+.088*foam));
  col=mix(shade,body,.36+.48*foam);
  col+=edge*(rim*1.52+.694*smoothstep(.67,1.09,foam)+.35*y);
  col+=vec3(.95,.397,.041)*pow(max(.0,cos(19.*a0-3.*y)),16.);
  a=(.51+.22*foam)*smoothstep(.0,.16,y)*(1.-smoothstep(.73,.99,y-.17*foam));
`
