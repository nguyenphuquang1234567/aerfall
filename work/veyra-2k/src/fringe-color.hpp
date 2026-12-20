#pragma once
#include "edge.hpp"

// Work on the two UV charts of the forehead and cheek curls only. Keep
// the ink continuous across cuts and off the seam between the charts.
namespace fringe_color {
bool front(int i) {return faces[i].id()==7 && (chart[i]==39 || chart[i]==57);}

// A tapered quadratic stroke in the calibrated front camera. Parameterise
// by height to follow a curved lock even on a stretched part of the UV.
float stroke(V p,float y0,float y1,float a,float b,float c,float width){
    float t=sat((p.y-y0)/(y1-y0)),s=1-t;
    float center=a*s*s+2*b*s*t+c*t*t;
    float taper=4*t*s;
    float dx=abs(p.x-center);
    return ramp(width*taper+1.15f,width*taper-.75f,dx)*ramp(0,.36f,taper);
}

V color(V p,float edge){
    float x=p.x,y=p.y,h=abs(x);
    // Palette, sweep and reflection positions measured on view 00.
    // The light rolls through the separated strands below the hat.
    float turn=ramp(81,104,h);
    float sweep=334+.389f*x+.0019f*x*x+3.5f*sinf((x-8.f)*.039f);
    float shadow=ramp(sweep+13,sweep-10,y);
    float notch=ramp(59,90,h)*ramp(416,378,y);
    float depth=.32f*turn+.10f*notch+.16f*ramp(370,424,y);
    V body=mix(V{237,229,240},V{208,194,220},depth);
    V shade=mix(V{201,188,214},V{185,171,201},turn);
    V col=mix(body,shade,shadow*.67f);
    float band=y-sweep;
    float wave=sin(.13f*x)+.67f*sin(.31f*x+.31f);
    float shine=ramp(-1.f,5.f,band)*ramp(16.f+3*wave,8.f+3*wave,band);
    shine*=ramp(90,69,h)*(.78f+.22f*sinf(.16f*x+.58f));
    col=mix(col,V{255,248,254},shine*.83f);
    // A short pointed reflection is broken at each parting, with a
    // narrow second glint next to the central sweep.
    float sparkle=ramp(2,5,band)*ramp(13+wave*3,10+wave*2,band);
    sparkle*=ramp(77,50,h)*(.55f+.45f*cosf(.25f*x));
    col=mix(col,V{255,251,255},sparkle*.8f);
    V q{h,p.y,p.z};
    float side=stroke(q,315,419,91,115,69,2.75f);
    col=mix(col,V{249,243,252},side*ramp(302,383,y)*.72f);
    // Narrow occlusion at the cheek turn, separated from the actual outline.
    col=mix(col,V{183,167,204},ramp(400,424,y)*ramp(92,59,h)*.47f);
    float fold=max(stroke(p,307,384,-13,-12,12,2.35f),
                   stroke(p,323,382,-31,-24,-12,2.35f));
    fold=max(fold,stroke(p,305,380,52,69,79,2.35f));
    fold=max(fold,stroke(p,277,379,-61,-95,-84,3.2f));
    float curl=stroke(q,331,423,86,105,62,4.4f);
    col=mix(col,V{174,156,194},.26f*max(fold,curl));
    col=mix(col,V{255,250,255},stroke(p,309,376,-22,-24,-4,2.8f)*.44f);
    float accent=max(stroke(p,286,380,-66,-98,-83,1.05f),
                     stroke(p,308,382,81,92,83,.96f));
    accent=max(accent,stroke(p,301,366,-10,-8,13,.89f));
    float fine=max(stroke(p,310,359,0,1,14,.54f),stroke(p,339,380,-24,-22,-9,.61f));
    fine=max(fine,stroke(p,327,378,57,73,80,.73f));
    fine=max(fine,stroke(p,306,364,-54,-68,-80,.68f));
    // Restrict the partings to the front, never trace eyebrows or eyelashes.
    float support=ramp(1,3,edge)*ramp(78,97,p.z);
    col=mix(col,V{117,95,141},max(.69f*accent,.46f*fine)*support);
    float bevel=ramp(7,1,edge);
    col=mix(col,V{169,151,190},.26f*bevel);
    float line=ramp(2.25f,.16f,edge);
    float root=ramp(345,326,y)*ramp(54,39,h);
    float temple=ramp(15,3,abs(h-83))*ramp(12,3,abs(y-378));
    line*=1-.42f*max(root,temple);
    return mix(col,V{103,83,121},line*.82f);
}

void finish(Image& tex){
    Ends ends;
    vector<int> queue;
    vector<byte1> owner(S*S),mask(S*S);
    vector<int> count(S*S);
    vector<V> sums(S*S);
    for(int i=0;i<faces.size();i++){
        auto &f=faces[i];
        bool selected=front(i);
        int ss=f.id()==7?6:3;
        auto uv=[&](Vertex a){return V{a.u*S*ss,a.v*S*ss,0};};
        raster(uv(f.a),uv(f.b),uv(f.c),S*ss,[&](int x,int y,V bc){
            int j=x/ss+y/ss*S;
            if(owner[j]&&owner[j]!=(selected?1:2))throw runtime_error("Shared fringe UV");
            owner[j]=selected?1:2;
            if(!selected)return;
            V p=toPixels(f.pos(bc));
            float edge=ends.distance(p,7);
            sums[j]=sums[j]+color(p,edge);
            count[j]++;
        });
    }
    for(int j=0;j<S*S;j++){
        if(!owner[j])continue;
        queue.push_back(j);
        if(owner[j]!=1)continue;
        tex.d[j]=sums[j]*(1.f/count[j]);
        mask[j]=1;
    }
    int start=0;
    for(int pass=0;pass<16;pass++){
        int stop=queue.size();
        while(start<stop){
            int k=queue[start++];
            for(int j:{k-1,k+1,k-S,k+S}){
                if(j<0||j>=S*S||abs(j%S-k%S)>1||owner[j])continue;
                owner[j]=owner[k];queue.push_back(j);
                if(owner[k]==1){tex.d[j]=tex.d[k];mask[j]=2;}
            }
        }
    }
    cout<<std::count(mask.begin(),mask.end(),1)<<" front hair texels, "
        <<std::count(mask.begin(),mask.end(),2)<<" padding\n";
    if(!ofstream("bake/fringe.mask",ios::binary).write((char*)mask.data(),mask.size()))
        throw runtime_error("Cannot write fringe mask");
}
}
