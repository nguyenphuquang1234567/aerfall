import { V } from '../mesh.js'
const { sin, cos, PI } = Math

// Horizontal sections from keel to shoulders, and from chin to crown.
// [half width, height, depth centre, half depth]. The beak turns down
// along its own axis, so its final column is the angle of each section.
const breast = [
  [0, -1.32, -0.57, 0],
  [0.61, -1.08, -0.45, 0.9],
  [0.92, -0.68, -0.33, 1.24],
  [1.08, -0.13, -0.25, 1.41],
  [1.03, 0.4, -0.16, 1.36],
  [0.79, 0.78, 0.04, 1.08],
  [0, 1.07, 0.19, 0],
]
const head = [
  [0, -0.035, 0.79, 0],
  [0.48, 0.13, 0.9, 0.55],
  [0.685, 0.4, 0.96, 0.72],
  [0.743, 0.682, 0.94, 0.807],
  [0.757, 0.84, 0.927, 0.852],
  [0.711, 0.99, 0.874, 0.775],
  [0.606, 1.161, 0.79, 0.684],
  [0.344, 1.337, 0.69, 0.439],
  [0, 1.46, 0.61, 0],
]
const hook = [
  [0.29, 0.551, 1.49, 0.194, 0],
  [0.238, 0.562, 1.73, 0.221, 0.08],
  [0.173, 0.519, 1.951, 0.195, 0.41],
  [0.132, 0.421, 2.081, 0.147, 0.91],
  [0.106, 0.304, 2.14, 0.103, 1.35],
  [0.066, 0.181, 2.139, 0.06, 1.72],
  [0, 0.044, 2.064, 0, 2.1],
]

// Reuse the Pinions batch. Above u=4, tint carries a smooth world normal
// and u is longitude in one of three bands (8, 16, 24). Build once, then
// transform each distinct vertex just once per frame, including the seam.
export function mantle(armor, place, touch) {
  const vertices = [],
    triangles = []
  function loft(profile, sides, band) {
    const beak = profile === hook
    const rows = profile.map(([rx, y, z, r, pitch], i) => {
      const row = []
      for (let j = 0; j <= sides; j++) {
        const angle = PI * ((2 * j) / sides - 1)
        const h = r * cos(angle)
        const pos = beak
          ? new V(rx * sin(angle), y + h * cos(pitch), z + h * sin(pitch))
          : new V(rx * sin(angle), y, z + h)
        const vertex = {
          pos,
          normal: new V(),
          world: new V(),
          tint: [0, 0, 0],
          u: band + angle,
          v: beak ? i / (profile.length - 1) : y,
        }
        row.push(vertex)
        vertices.push(vertex)
      }
      return row
    })
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i],
        prev = rows[i - 1],
        next = rows[i + 1]
      for (let j = 0; j <= sides; j++) {
        const v = row[j]
        if (!profile[i][0]) v.normal.set(0, i ? 1 : -1, 0)
        else {
          const along = new V().subVectors((next || row)[j].pos, (prev || row)[j].pos)
          const across = new V().subVectors(row[(j + 1) % sides].pos, row[(j + sides - 1) % sides].pos)
          v.normal.crossVectors(across, along).normalize()
        }
        if (beak) v.normal.negate()
        if (!prev || !j) continue
        if (profile[i - 1][0]) triangles.push(prev[j - 1], prev[j], row[j - 1])
        if (profile[i][0]) triangles.push(row[j - 1], prev[j], v)
      }
    }
  }
  loft(breast, touch ? 12 : 16, 8)
  loft(head, touch ? 16 : 20, 16)
  loft(hook, touch ? 8 : 10, 24)
  const origin = new V(),
    direction = new V()
  return (alpha) => {
    place(origin, 0, 0, 0)
    for (let i = 0; i < vertices.length; i++) {
      const { pos, normal, world, tint } = vertices[i]
      place(world, pos.x, pos.y, pos.z)
      place(direction, normal.x, normal.y, normal.z).sub(origin).toArray(tint)
    }
    for (let i = 0; i < triangles.length; i++) {
      const v = triangles[i]
      armor.vertex(v.world, v.tint, alpha, v.u, v.v)
    }
  }
}

// Surface markings wrap with the head through the bank and dive. Reserve
// the hottest values for the eye, the keel stone and the rim of the bill.
export const mantleShader = `
float fillMark(float field) {
  float aa=clamp(.5*fwidth(field),.0001,.16);
  return 1.-smoothstep(-aa,aa,field);
}
vec3 falconSurface(vec3 normal, vec3 eye){
  vec3 n=normalize(mat3(viewMatrix)*normal+vec3(.00001));
  float light=clamp(.27+dot(n,vec3(-.46,.76,.42)),0.,1.);
  float rim=1.-clamp(dot(n,eye),0.,1.);
  float gloss=smoothstep(.79,.98,dot(reflect(-eye,n),vec3(.45,.74,.49)));
  float dawn=smoothstep(3.956,4.18,clock);
  vec3 midnight=vec3(.003,.008,.039);
  vec3 lapis=mix(vec3(.009,.062,.29),vec3(.118,.024,.068),dawn);
  vec3 frost=mix(vec3(.073,.93,1.76),vec3(1.91,.84,.126),dawn);
  vec3 gold=mix(vec3(.32,.061,.008),vec3(1.64,.76,.142),light)+vec3(.61,.49,.21)*gloss;
  float y=st.y;
  vec3 col;
  if(st.x>20.){
    // The dark mandible meets the upper hook behind its polished tip.
    float x=abs(st.x-24.);
    float split=x-1.85-y*y*2.6;
    col=gold*(.53+.43*light+.26*gloss);
    col=mix(col,vec3(.19,.039,.012),fillMark(-split));
    col=mix(col,midnight,fine(split,.065));
    col+=vec3(.62,.51,.26)*fine(x-.41,.062)*(1.-y);
    float nostril=length(vec2((x-1.06)*.53,y-.253));
    col=mix(col,vec3(.12,.022,.004),fillMark(nostril-.052));
    col+=vec3(.28,.19,.08)*rim;
  }else if(st.x>12.){
    float x=abs(st.x-16.);
    // Ivory cheek streamers, sweeping back below a dark falcon mask.
    float cheek=y-.226-.19*x+.054*sin(4.6*x);
    float barb=.5+.5*sin(cheek*64.+5.4*x);
    float stripe=fillMark(abs(cheek)-.075-.054*x-.015*barb)*smoothstep(.21,.57,x);
    col=mix(midnight,lapis,.14+.5*light);
    vec3 white=mix(vec3(.037,.119,.28),vec3(.79,1.17,1.29),.21+.6*light);
    col=mix(col,white*(.52+.34*barb+.43*smoothstep(-.14,.08,cheek)),stripe);
    col+=frost*(.23*fine(cheek+.14,.011)+.28*fine(cheek+.205,.009))*smoothstep(.37,.96,x);
    // The hooked brow casts a dark socket above a luminous iris.
    float u=(x-.678)/.452;
    float lid=y-.701-.116*u-.023*u*u;
    float eyeShape=abs(lid)-.073*(1.-u*u);
    float brow=y-.835-.337*(x-.68)-.039*(x-.68)*(x-.68);
    float mask=fillMark(eyeShape-.107);
    col=mix(col,midnight*.24,mask);
    col=mix(col,gold*(.38+.7*smoothstep(-.075,.035,brow)),fillMark(abs(brow)-.065+.047*abs(x-.63)));
    col+=vec3(.32,.232,.084)*fine(brow-.043,.007)*fillMark(x-1.38);
    float iris=length(vec2((x-.601)*.726,y-.696));
    vec3 gaze=mix(frost*1.52,white,.49*smoothstep(.078,.167,iris));
    gaze=mix(gaze,lapis,fillMark(iris-.099));
    gaze+=frost*(.8*fine(iris-.083,.009)+.62*fillMark(iris-.08));
    gaze=mix(gaze,midnight*.21,fillMark(iris-.049));
    gaze+=vec3(2.41,2.55,2.83)*fillMark(length(vec2(x-.555,y-.709))-.022);
    col=mix(col,gaze,fillMark(eyeShape));
    col+=frost*.42*fine(eyeShape-.026,.008)*fillMark(-u+.63);
    // A tapered central diadem echoes the diamond on the hammer.
    float crest=x-.093-.52*(y-.81);
    float jewel=x+.8*abs(y-1.073);
    col=mix(col,gold*(.47+.53*smoothstep(-.19,-.03,crest)),fillMark(crest)*smoothstep(.74,.84,y));
    col=mix(col,midnight,fillMark(jewel-.155));
    col=mix(col,frost*(.49+.54*light+.33*step(.0,st.x-16.)),fillMark(jewel-.106));
    col+=frost*(.34*fine(crest-.078,.012)+.19*fine(crest-.21,.008))*smoothstep(.84,1.01,y);
    col+=frost*(.18*gloss+.22*rim*rim);
  }else{
    float x=abs(st.x-8.);
    // Overlapping breast feathers wrap over the shoulder. Gold piping
    // follows a deep V and converges at the blue stone in the keel.
    float tier=y-.59*x+.075*cos(13.*x-2.3*y);
    float vane=fract(tier*3.32);
    float barbs=.5+.5*sin(y*111.-x*46.)*(1.-smoothstep(.014,.059,fwidth(y)));
    col=mix(midnight,lapis,.15+.41*light+.29*vane);
    col+=frost*(.14*fine(vane-.84,.022)+.14*vane*vane+.19*rim*rim+.034*barbs);
    float collar=y+.748-.83*x+.115*x*x;
    float ridge=abs(collar);
    col=mix(col,midnight,fillMark(ridge-.151));
    col=mix(col,gold*(.58+.56*smoothstep(-.042,.008,collar)),fillMark(ridge-.05));
    col+=gold*.65*fine(collar+.088,.009);
    col+=frost*(.51*fine(collar+.151,.013)+.28*fine(collar-.115,.012));
    float gem=x+abs(y+.601)*.476;
    float facet=step(0.,y+.601)*.27+step(0.,st.x-8.)*.19;
    col=mix(col,gold*(.53+facet+.38*fine(gem-.244,.012)),fillMark(gem-.253));
    col=mix(col,midnight,fillMark(gem-.186));
    col=mix(col,frost*(.53+facet+.22*gloss),fillMark(gem-.147));
    col+=frost*.62*fine(gem-.122,.006);
    col+=vec3(.19,.39,.45)*fillMark(gem-.075);
  }
  return col;
}
`
