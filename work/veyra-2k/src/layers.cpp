// Native pixel crops at the original 2048 px camera scale. Alpha stores
// projected depth. Zero means no visible point of the selected material.
#include "visible.hpp"
#include "tone.hpp"
using namespace locks;
struct RGBA {Pix rgb;byte1 depth;};
int main(){
    finalMesh();
    ToneTable tone;
    tone.load();
    vector<Pix> hatConsensus(S*S);
    vector<byte1> hatHas(S*S,0);
    {
        ifstream hf("bake/hair48/hat.bin",ios::binary);
        Color hc;
        while(hf.read((char*)&hc,sizeof hc)){
            if(hc.pixel>=0&&hc.pixel<S*S){hatConsensus[hc.pixel]=hc.color;hatHas[hc.pixel]=1;}
        }
    }
    int total=0,scrubbed=0;
    for(int k=0;k<views;k++){
        Camera c(k,false);c.color.open("bake/hair48/view-"+num(k)+".jpg");
        vector<RGBA> buf(896*1152);
        for(int y=0;y<1152;y++)for(int x=576;x<1472;x++){
            int j=x+S*y,i=c.ids[j]; if(i<0)continue;
            int g=group(i),part=faces[i].id();
            bool side=k==4||k==12;
            bool hat=part==2||part==15||part==19||part==21||part==24;
            int ch=chart[i];
            bool sleeve=ch==5||ch==15||ch==19||ch==42||ch==52||ch==72||
                         (ch==14&&c.depths[j]>199);
            bool cloth=side&&part==1&&sleeve;
            if(g!=1&&!hat&&!cloth&&!(side&&(g==2||g==3)))continue;
            Pix px=c.color.d[j];
            if(g==1){
                px=Pix(tone.hairColor(k,V(px)));
            }else if(hat){
                V adj=tone.hatColor(k,V(px));
                // Project pixel to UV to cross-check against 48-view hat consensus
                const auto& f=faces[i];
                V a=c.proj(f.a.p),b=c.proj(f.b.p),cp=c.proj(f.c.p);
                V d1=b-a,d2=cp-a;
                double det=(double)d1.x*d2.y-(double)d2.x*d1.y;
                if(fabs(det)>1e-8){
                    double xx=x+.5-a.x,yy=y+.5-a.y;
                    double u=(xx*d2.y-yy*d2.x)/det,v=(yy*d1.x-xx*d1.y)/det,w0=1.0-u-v;
                    float fu=sat((float)(f.a.u*w0+f.b.u*u+f.c.u*v));
                    float fv=sat((float)(f.a.v*w0+f.b.v*u+f.c.v*v));
                    int ux=clamp(int(fu*S),0,S-1),uy=clamp(int(fv*S),0,S-1);
                    int uv=ux+uy*S;
                    if(hatHas[uv]){
                        V cons=hatConsensus[uv];
                        float dist=(adj-cons).length();
                        // Keep crisp native detail where view agrees, gently anchor tone,
                        // and fully scrub view-specific lighting spikes / AI smudges (e.g. v06 brim).
                        float blend=max(.22f,ramp(16.f,36.f,dist));
                        if(dist>24.f)scrubbed++;
                        adj=mix(adj,cons,blend);
                    }
                }
                px=Pix(adj);
            }
            byte1 z=pack(1+clamp((c.depths[j]+473.f)*.2f,0.f,254.f));
            buf[(x-576)+896*y]={px,z};total++;
        }
        ofstream("bake/hair48/layer-"+num(k)+".raw",ios::binary).write((char*)buf.data(),buf.size()*4);
    }
    cout<<total<<" harmonized RGB samples and visibility depths ("<<scrubbed<<" hat outliers scrubbed)\n";
}

