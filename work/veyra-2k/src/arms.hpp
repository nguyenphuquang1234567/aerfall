#pragma once
// Rest-space material for the tops of both sleeves and the hands. Use the
// 2048 px camera units so the pattern continues across unrelated UV islands.
namespace arms {
inline V hand(V p,V n){
    // Mean sRGB from the 48 views, in luminance bands 80-85%, 35-40%,
    // 15-20% and 0-5% of warm hand samples beyond |x|=578.
    const V light{253,239,231},peach{251,230,220},shade{239,203,193},line{204,171,165};
    float x=abs(p.x);
    float up=n.y-.12f*n.z;
    float fingers=max(ramp(646,677,x),ramp(84,106,p.z));
    // Let the actual sides of individual fingers carry the separating
    // shadows. Source silhouettes from an end-on view cross the knuckles.
    // The end caps of the four fingers are nearly flat. Fade out their
    // faceted normals towards the tips, keeping shadows in the web spaces.
    float tips=ramp(662,702,x)*ramp(86,72,p.z);
    float middle=589.f-.085f*(p.z-32)-.038f*(x-703);
    up+=tips*(clamp((middle-p.y)/6.f,-1.f,1.f)-up)*.74f;
    float edge=ramp(.64f,.06f,abs(up))*(1-.84f*tips);
    float gap=min({abs(p.z-21.5f),abs(p.z-37.f),abs(p.z-55.f)});
    edge=max(edge,tips*ramp(4.5f,1.f,gap));
    float under=ramp(.32f,-.46f,up);
    float wrist=ramp(584,550,x);
    float palm=ramp(577,618,x)*ramp(682,641,x)*ramp(41,8,abs(p.z-40));
    float thumb=ramp(53,80,p.z)*ramp(104,82,p.z)*ramp(675,630,x);
    V c=mix(light,peach,.47f*ramp(.96f,.38f,up)+.25f*fingers+.12f*palm);
    float shadow=max((.61f-.28f*palm-.14f*tips)*under,edge*(.55f+.20f*fingers));
    c=mix(c,shade,max(wrist*.8f,shadow*(1-.56f*thumb)));
    return mix(c,line,edge*(.06f+.46f*fingers));
}
inline V piping(V fabric,V trim,float dist,float halfWidth){
    float d=abs(dist)-halfWidth;
    V c=mix(fabric,V{49,39,58},ramp(2.2f,.75f,d));
    return mix(c,trim,ramp(.5f,-.5f,d));
}
inline V clothTop(int part,V p,V old,float& weight){
    float x=abs(p.x),z=p.z;
    if(part==4){
        // The cape curves inwards on both sides of the shoulder. Match
        // the intact edges of its band on the front and back panels.
        weight=ramp(173,211,x)*ramp(578,551,p.y)*ramp(-20,2,z)*ramp(56,32,z);
        if(weight<=0)return old;
        float center=249.7f-.0043f*(z-16)*(z-16);
        float fold=ramp(207,234,x)*ramp(282,256,x);
        V c=mix(V{60,50,68},V{80,70,88},fold);
        return piping(c,V{210,185,168},x-center,5.3f);
    }
    weight=ramp(258,298,x)*ramp(587,562,p.y)*ramp(-14,10,z)*ramp(61,37,z);
    if(weight<=0)return old;
    // Preserve the shaded gather at the shoulder. Continue the two
    // slanted creases from either side as a single curved fold.
    float bend=(z-21)*(z-21);
    float ridge=322.f-.012f*bend;
    float crease=338.f-.010f*bend;
    float sheen=ramp(352,474,x)*ramp(51,6,abs(z-20));
    V c=mix(V{85,75,93},V{95,84,102},sheen);
    c=mix(c,V{66,55,74},ramp(330,282,x)*.86f);
    c=mix(c,V{94,83,101},ramp(19,4,abs(x-ridge))*.74f);
    c=mix(c,V{57,47,66},ramp(8,4,abs(x-crease))*.87f);
    c=mix(c,V{47,37,55},ramp(560,568,x));
    V trim=mix(V{228,204,184},V{235,216,193},ramp(43,13,abs(z-21)));
    return piping(c,trim,x-(520.9f-.00055f*bend),6.3f);
}
inline vector<byte1> finish(Image& tex,int ss,const vector<int>& coverage){
    vector<byte1> mask(S*S);
    vector<V> colors(S*S);
    vector<int> count(S*S);
    auto uv=[&](Vertex v){return V{v.u*S*ss,v.v*S*ss,0};};
    for(const auto& f:faces){
        int part=f.id();
        bool skin=part==0||part==25;
        if(!skin && part!=1 && part!=4)continue;
        if(!skin && max({abs(f.a.p.x),abs(f.b.p.x),abs(f.c.p.x)})*pxScale<173)continue;
        raster(uv(f.a),uv(f.b),uv(f.c),S*ss,[&](int x,int y,V bc){
            int j=x/ss+S*(y/ss);
            V p=locks::toPixels(f.pos(bc)),c;
            float w=1;
            if(skin)c=hand(p,(f.a.n*bc.x+f.b.n*bc.y+f.c.n*bc.z).unit());
            else c=clothTop(part,p,tex.d[j],w);
            if(w>0)mask[j]=skin?1:part==4?2:3;
            colors[j]=colors[j]+mix(tex.d[j],c,w);
            ++count[j];
        });
    }
    for(int j=0;j<S*S;j++)if(mask[j]){
        if(!coverage[j])throw runtime_error("Arm mask outside UV coverage");
        tex.d[j]=colors[j]*(1.f/count[j]);
    }
    return mask;
}
}
