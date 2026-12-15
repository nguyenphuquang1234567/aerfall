// Used inside the warning shaders. Reuse the same signed distance (negative
// in the damage area) so even a rotated, off-centre or inverted page fits.
export const impression = `
uniform float hitAge;
vec4 impression(float d,vec2 p){
  float body=1.-smoothstep(-.008,.008,d);
  if(body<.001)discard;
  float wave=sin(p.x*2.4+p.y*1.3+sin(p.y*5.)+hitAge*14.);
  float glint=smoothstep(.68,.98,wave);
  float edge=1.-smoothstep(.023,.12,abs(d+.09));
  float filigree=1.-smoothstep(.009,.054,abs(d+.29));
  float crest=1.-smoothstep(.08,.72,abs(d+hitAge*12.));
  vec3 ink=mix(vec3(.056,.013,.21),vec3(.41,.136,.77),.48+.3*wave+.22*crest);
  ink+=vec3(1.29,.74,.26)*(edge+filigree*.79+crest*(.25+.52*glint));
  return vec4(ink,body*(.89+.1*glint)*(1.-smoothstep(.036,.29,hitAge)));
}`

export function secondPrint(scene, warning) {
  const print = warning.clone()
  print.name = 'Folio · impact'
  print.material = warning.material.clone()
  print.visible = false
  print.renderOrder = warning.renderOrder - 1
  scene.add(print)
  return print
}
