import { BufferAttribute } from 'three'

// Vertex seeds in the shipped Kurome GLB. The face and fringe touch at
// welded seams, but have independent UV charts. Do not weld positions.
const hair = [
  2636, 2670, 2743, 2777, 2913, 3083, 3127, 3130, 3132, 3238, 3363, 3444, 3494, 3585, 3590, 3783, 3888,
  4034, 4246, 4310, 4479, 4485, 4911, 4994, 5217, 5254, 5256, 5473, 5476, 5477, 5562, 7474, 7805, 8441,
  8597, 9165, 9201, 9906, 10216, 10600, 11416, 11417, 11458, 11460, 11660, 11829, 11832, 11833, 11834,
  12073, 12707, 12763, 12768, 13930, 13931, 13932, 14253, 14410, 14411, 14464, 14465, 14680, 14752, 15139,
  15686, 15729,
]
const face = [4636, 5247, 5740, 9798]
const eyelids = [5252, 10184, 7482, 10620, 10903, 5514, 11750]
const outer = [5251, 5515, 12531, 12532, 12538, 12828, 12829, 12885, 12887]
const socket = [5662, 5707, 5755, 7952, 10178, 10179, 10180, 10559]
export function tagPortrait(geometry) {
  const n = geometry.attributes.position.count
  const tags = new Uint8Array(n)
  geometry.setAttribute('portraitZone', new BufferAttribute(tags, 1))
  const idx = geometry.index.array
  if (n !== 19492 || idx.length !== 73167) throw Error('Unexpected Kurome topology')
  const parent = Uint16Array.from({ length: n }, (_, i) => i)
  function find(i) {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  for (let i = 0; i < idx.length; i += 3) {
    for (let j = 1; j <= 2; j++) {
      const a = find(idx[i]),
        b = find(idx[i + j])
      parent[Math.max(a, b)] = Math.min(a, b)
    }
  }
  for (const i of hair) tags[i] = 1
  for (const i of face) tags[i] = 2
  for (const i of eyelids) tags[i] = 3
  for (const i of outer) tags[i] = 4
  for (const i of socket) tags[i] = 5
  // Sclera shares a chart with the iris. Keep both out of the shader pass.
  tags[6292] = tags[10615] = 6
  for (let i = 0; i < n; i++) tags[i] = tags[find(i)]
}

// Sample small intact pieces of this model's own atlas in bind space.
// A narrow patch of brow survives on the left, between two physical locks.
export const separateLayers = `
  vec3 p=1000.*restPoint;
  float x=abs(p.x), y=p.y;
  vec3 base=diffuseColor.rgb;
  if(portraitMask>.5 && portraitMask<1.5 && y<938.){
    float temple=smoothstep(62.,84.,p.z);
    float light=smoothstep(.049,.065,base.r);
    float edge=1.-smoothstep(.005,.016,base.r);
    float tips=(1.-smoothstep(891.,918.,y))*temple;
    // Do not disturb intact diffuse colour or the high painted highlights.
    float projected=tips*(1.-smoothstep(.015,.024,base.r)+smoothstep(.046,.056,base.r));
    float spill=max(max(light,edge),max(projected,.62*tips));
    vec2 lock=vec2(1575.,1342.)+vec2(p.x*.104, (y-871.)*.14);
    vec3 strand=textureLod(map,lock/2048.,0.).rgb;
    strand*=.86+.23*smoothstep(76.,107.,p.z)+.16*smoothstep(108.,119.,p.z);
    diffuseColor.rgb=mix(base,strand,spill*(1.-smoothstep(918.,938.,y)));
  }

  if(portraitMask>1.5 && portraitMask<5.5 && y>830. && p.z>32.){
    vec2 donor=vec2(791.,335.)+vec2((873.-y)*.072,p.x*.09);
    vec3 skin=textureLod(map,donor/2048.,0.).rgb;
    float dx=x-35.;
    float lashTop=886.92-.0189*dx*dx+2.45*smoothstep(39.,46.,x);
    vec3 ink=textureLod(map,vec2(917.5,48.5)/2048.,0.).rgb;
    if(portraitMask<2.5){
      // Cheek and forehead, below the fringe. Keep the nose, lips and chin.
      float sides=smoothstep(22.,28.,x)*smoothstep(832.,846.,y);
      float forehead=smoothstep(870.,875.,y);
      float repair=max(forehead,sides);
      // Leave the skin untouched where it already matches the surrounding cheek.
      float residual=length(base-skin);
      repair*=smoothstep(.013,.09,residual);
      diffuseColor.rgb=mix(base,skin,repair);
      float arch=900.35+.223*(x-26.)-.0095*(x-26.)*(x-26.);
      float along=clamp((x-11.)/28.,0.,1.);
      float taper=smoothstep(11.,14.,x)*(1.-smoothstep(32.,39.,x));
      float h=clamp((y-arch)*(1.28+.51*along),-2.3,2.3);
      vec2 arc=vec2(735.5-h,389.5);
      vec3 line=textureLod(map,arc/2048.,0.).rgb;
      float show=(1.-smoothstep(.4,.88,abs(y-arch)))*taper;
      diffuseColor.rgb=mix(diffuseColor.rgb,line,show);
    }else if(portraitMask<3.5){
      // The top lid is its own strip. Follow its underside and carry
      // the line through the projected gaps at each end.
      float wing = 1.-smoothstep(lashTop-.12,lashTop+.17,y);
      wing*=smoothstep(11.4,13.4,x);
      vec3 pigment=mix(base,ink,smoothstep(.007,.021,base.r));
      float crease=1.-smoothstep(.02,.29,abs(y-lashTop-2.35+.126*(x-20.)));
      crease*=smoothstep(14.,18.,x)*(1.-smoothstep(23.,32.,x));
      diffuseColor.rgb=mix(mix(skin,ink,crease*.29),pigment,wing);
    }else if(portraitMask<4.5){
      float edge=1.-smoothstep(880.,885.6,y);
      diffuseColor.rgb=mix(ink,skin,edge);
    }else {
      // Sidewalls of the socket. The two iris islands have mask 6.
      vec3 white=textureLod(map,vec2(14.5,1959.5)/2048.,0.).rgb;
      float corner=1.-smoothstep(16.,18.,x);
      float shadow=1.-smoothstep(879.,886.,y);
      float below=1.-smoothstep(.82,.91,base.r);
      // A projected tip below the outer lash is on the socket wall, behind the lid.
      float outside=smoothstep(35.,37.,-p.x)*(1.-smoothstep(884.9,886.3,y));
      float spill=max(max(corner,shadow),outside)*below;
      diffuseColor.rgb=mix(base,white,spill);
    }
  }
`
