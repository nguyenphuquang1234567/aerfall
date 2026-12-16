// The same brass inlay runs through the intact floor and each piece
// at rest. The fragments carry its original court coordinates with them.
export const marquetry = `
float stroke(float x,float w){float aa=max(fwidth(x),.002);return 1.-smoothstep(w-aa*.4,w+aa,abs(x));}
float courtLines(vec2 x,out float inlay){
 float r=length(x),a=atan(x.y,x.x+.00001),k=.39269908;
 float angle=mod(a+.5*k,k)-.5*k;
 vec2 q=r*vec2(cos(angle),abs(sin(angle)));
 float diamond=abs(q.x-10.)+.65*q.y-1.41;
 float star=r*(.21+.79*abs(sin(4.*a)))-1.21;
 float sun=max(abs(r-8.05)-.245,abs(q.y)-.24);
 float petal=abs(q.y-.85*sin(.37*(q.x-3.82)))-.17;
 float rose=max(petal,max(3.82-q.x,q.x-12.33));
 inlay=min(min(rose,diamond),min(star,sun));
 float edge=stroke(r-13.47,.077)+stroke(r-12.62,.035)+stroke(r-12.44,.012)+stroke(r-3.37,.021)+stroke(r-3.15,.012);
 float tick=stroke(sin(64.*a),.091)*step(12.71,r)*step(r,13.19);
 float gold=stroke(inlay,.023)+stroke(inlay+.115,.009)+edge+tick;
 return clamp(gold,0.,1.);
}
float courtLines(vec2 x){float inlay;return courtLines(x,inlay);}
`
