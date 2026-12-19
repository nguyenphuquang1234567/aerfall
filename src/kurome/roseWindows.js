// A lancet for each grave. The leading and the panes share coordinates
// while intact. Each triangular piece has its own hinge and flight vector.
import * as T from 'three'
import { V, rng } from '../mesh'
import { smooth } from '../combat'
import { cluster } from './filigree'
import { riseAt } from './retainers'
const { sin, cos } = Math
function tessellate(touch) {
  const rand = rng(26027),
    p = [],
    centres = [],
    nx = touch ? 9 : 14,
    ny = touch ? 13 : 22
  const grid = []
  function shard(a, b, c) {
    const x = (a[0] + b[0] + c[0]) / 3,
      y = (a[1] + b[1] + c[1]) / 3
    const h = rand()
    for (const v of [a, b, c]) {
      p.push(v[0], v[1], 0)
      centres.push(x, y, h)
    }
  }
  for (let i = 0; i <= ny; i++) {
    for (let j = 0; j <= nx; j++) {
      const u = (j + (j === 0 || j === nx ? 0 : rand() * 0.76 - 0.38)) / nx
      const v = (i + (i === 0 || i === ny ? 0 : rand() * 0.76 - 0.38)) / ny
      const m = grid.length
      grid.push([3.26 * (u - 0.5), v * 4.42])
      if (i && j) {
        const a = grid[m - nx - 2],
          b = grid[m - nx - 1],
          c = grid[m - 1],
          d = grid[m]
        if (rand() < 0.5) {
          shard(a, b, d)
          shard(a, d, c)
        } else {
          shard(a, b, c)
          shard(b, d, c)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('hinge', new T.Float32BufferAttribute(centres, 3))
  return g
}
const swing = `
 attribute vec3 hinge;
 uniform vec3 release;
 varying vec2 plate;
 varying vec3 wear;
 vec3 deform(vec3 p){
   float lag=release[int(phase.y)]-.09*hinge.z-.045*hinge.y;
   float u=smoothstep(.0,.64,lag),r=hinge.z;
   plate=p.xy;
   wear=vec3(u,r,lag);
   vec3 v=p-vec3(hinge.xy,0.);
   float a=(r-.5)*16.*u;
   v.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xz;
   a=(1.+4.*r)*u;
   v.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.yz;
   vec3 centre=vec3(hinge.xy,0.);
   centre+=u*vec3(hinge.x*(1.24+r),1.+r*2.67-6.14*u,5.1*r-1.42)*(1.-quiet*.72);
   vec3 q=centre+v*(1.-u*u);
   q.z+=.23*q.x*q.x;
   q.y*=.26+.74*smoothstep(-.087,.26,phase.x);
   return q;
 }`
const cathedral = `
 varying vec2 plate;
 varying vec3 wear;
 float line(float d,float width){
    float px=clamp(fwidth(d)*.56,.002,.035);
    return 1.-smoothstep(max(.0,width-px),width+px,abs(d));
 }
 float arch(vec2 p,float width){
    return length(vec2(abs(p.x)+width,max(.0,p.y)))-2.*width;
 }
 void main(){
   float z=gap();
   if(z<.0||P.y<.012||view.z>-.12)discard;
   float x=abs(plate.x),y=plate.y,i=phase.y;
   float build=4.96*smoothstep(-.087,.36,phase.x)-y;
   // Buttressed side pinnacles and the central ogive have separate outlines.
   float d=arch(vec2(x,y-2.04),1.21);
   float spire=abs(x-1.367)-.123+.39*max(0.,y-2.4);
   float finial=abs(x-1.367)+abs(y-2.88)*.31-.067;
   float crown=x+.28*abs(y-4.11)-.083;
   float mask=min(min(d,spire),min(finial,crown));
   if(mask>.09||build<-.18)discard;
   vec3 glass=enamel(i+1.),foil=metal(i+1.);
   float n=noise(plate*.71);
   float edge=line(mask,.023);
   float rail=line(d+.112,.016)+line(d+.17,.008);
   float pinnacle=line(spire+.061,.013)+step(min(finial,crown),.0);
   float inside=1.-smoothstep(-.18,-.16,d);
   // The high medallion is stone tracery with a different foil weapon
   // in the centre of each rosette. Lead cames split the lower diamonds.
   vec2 q=plate-vec2(0.,2.69);
   float r=length(q);
   float a=atan(q.x,q.y+.00001);
   float f=abs(fract(a*1.90986+.5)-.5);
   float leaf=length(vec2(f*.31,r-.53+.061*cos(6.*a)));
   float ribs=line(r-.724,.027)+line(r-.777,.009)+line(r-.356,.01);
   float lace=line(leaf-.117,.011)+line(leaf-.155,.012);
   float gem=(1.-smoothstep(.076,.115,leaf))*(.4+.6*n);
   float symbol;
   if(i<.5){
     symbol=min(abs(q.x)-.017,max(abs(q.x)+.37*abs(q.y-.136)-.069,-q.y));
     symbol=min(symbol,max(abs(q.y+.067)-.016,abs(q.x)-.148));
   }else if(i<1.5){
     symbol=max(length(q)-.231,.206-length(q-vec2(.085,.064)));
     symbol=min(symbol,abs(q.x-.11)+abs(q.y-.12)*.5-.056);
   }else{
     symbol=min(abs(q.x)-.018,max(abs(q.y-.077)-.057-.42*abs(q.x),length(q-vec2(0.,.077))-.228));
   }
   float crest=step(symbol,.0)*step(r,.28);
   vec2 cell=abs(fract(vec2(plate.x*1.63+y*1.07,plate.x*1.63-y*1.07))-.5);
   float pane=min(cell.x,cell.y);
   float lead=line(pane,.028),stud=line(max(cell.x,cell.y),.083);
   float frame=arch(vec2(x-.496,y-1.53),.489);
   float seam=line(frame,.022)+line(frame+.06,.009)+line(x-.064,.012);
   float under=1.-smoothstep(.692,.74,r);
   vec3 col=glass*(.027+.19*(.32*n+.68*wear.y))*(1.-.85*lead);
   col+=glass*(.18*stud+.24*seam);
   col=mix(col,glass*(.027+.56*gem+.19*lace)+foil*(.62*crest+.084*lace),under);
   col+=foil*(.086*ribs+.043*seam*(1.-under));
   col*=inside;
   col+=vec3(.016,.007,.031)+glass*(.23*rail+.28*pinnacle+.31*edge);
   col+=foil*(.31*edge+.067*rail+.112*pinnacle+.46*line(r-.747,.009)*inside);
   float drawn=1.-smoothstep(.0,.45,abs(build-.08));
   float flare=smoothstep(-.089,.014,wear.z)*(1.-smoothstep(.014,.235,wear.z));
   col+=glass*(.18+.54*n)*(drawn+flare);
   col+=foil*wear.x*smoothstep(.74,.99,wear.y);
   float alpha=(.86+.11*edge)*smoothstep(-.13,.11,build)*phase.z*(1.-smoothstep(.2,.93,wear.x));
   alpha*=smoothstep(.0,.08,z)*smoothstep(.0,.11,P.y)*(.08+.92*clearSight());
   col+=glass*(1.-smoothstep(.0,.28,z))*.49;
   gl_FragColor=vec4(min(vec3(5.),col),alpha*(1.-smoothstep(.01,.09,mask)));
 }`

export function windows(root, u, touch, panes) {
  const release = { value: new V() }
  const glass = cluster(
    root,
    'Three Before Me · triptych',
    tessellate(touch),
    { ...u, release },
    swing,
    cathedral,
    3,
    1,
  )
  const origin = new V()
  return (a) => {
    glass.begin()
    if (a?.id === 'retainers') {
      for (let i = 0; i < 3; i++) {
        const g = a.graves[i],
          age = a.t - riseAt[i],
          d = a.t - a.beats[i]
        const side = (i === 0 ? -1 : i === 1 ? 1 : 0) * a.sign
        const x = i === 2 ? -0.83 * a.sign : 1.087 * side,
          z = i === 2 ? -1.14 : -1.33
        origin.set(
          g.x + x * cos(a.view) + z * sin(a.view),
          0.013,
          g.z - x * sin(a.view) + z * cos(a.view),
        )
        release.value.setComponent(i, d + 0.18)
        const fade = smooth(-0.094, 0.093, age) * (1 - smooth(0.29, 0.65, d))
        const yaw = a.view - side * 0.32
        panes.value[i].set(origin.x, origin.z, yaw, fade * (1 - smooth(-0.021, 0.37, d)))
        glass.place(origin, i === 2 ? 1.027 : 0.961, -0.095, yaw, 0, age, i, fade)
      }
    }
    glass.finish()
  }
}
