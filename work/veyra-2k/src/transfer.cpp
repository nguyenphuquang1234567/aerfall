// A source is (camera ID * 2048^2 + source pixel). Transport indices
// first, then look up RGB. The crown gets one continuous brim shadow.
#include "edge.hpp"
#include "tone.hpp"
using namespace locks;
constexpr int N=S*S;
string folder="bake/hair48/";
// Coordinates are in the 2K front camera, Y down. The warped brim hangs
// lower on the right and at the back. Fit its tilt in rest space so every
// camera and UV island sees the same soft edge, including under the hat.
V crown(V p,V guide,float edge){
    float line=382.f+.26f*p.x-.41f*p.z;
    float shade=ramp(line+30,line-27,p.y);
    float l=guide.luma();
    // Remove the baked exposure steps between views. Keep dark ink, fine
    // strand edges and the bright reflections below the fringe.
    float ink=max(ramp(183,137,l),ramp(4,1,edge)*ramp(229,158,l));
    float shine=ramp(224,246,l)*(1-shade);
    V base=mix(V{235,227,240},V{196,183,208},shade);
    base=base+V{15,16,12}*shine;
    // The frontal view already has a single, uninterrupted painted shadow.
    float bangs=ramp(65,130,p.z)*ramp(117,74,abs(p.x));
    V result=mix(base,guide,max(ink,bangs));
    // Recover the thin vertical strokes below the rear shadow. Match the
    // brighter silver of the game texture at the bottom of this patch.
    float exposed=ramp(418,458,p.y)*ramp(10,-70,p.z);
    V silver=guide+V{15,16,15}*ramp(138,212,l);
    return mix(result,silver,max(exposed*.85f,ramp(460,530,p.y)));
}
// Front-facing lining of the long hair, behind the cape. The cape and
// belt occlude different parts in each source, so continue the visible
// strokes of view 00 across the hidden region in rest space.
V insideLocks(V p,float edge,int island,V guide){
    float x=abs(p.x),y=p.y;
    if(island!=7){
        // Follow the curl from the shoulder to the hip. Keep the bright
        // silver crest on the side locks without tracing the cape above.
        float dy=y-820;
        float ridge=212.f-.0026f*dy*dy+.000005f*dy*dy*dy;
        float width=13*ramp(674,819,y)*ramp(955,840,y);
        float reflection=ramp(width+2,width-2,abs(x-ridge))*ramp(0,5,width);
        V silver=mix(V{201,187,213},V{240,231,244},reflection);
        float outline=ramp(4,1,edge)*ramp(196,140,guide.luma());
        return mix(silver,guide,outline);
    }
    float tip=ramp(736,922,y);
    float side=ramp(95,177,x);
    V c=mix(V{185,170,197},V{205,190,214},.63f*tip+.28f*side);
    // Narrow, tapered partings measured beside the belt in the frontal
    // source. A little asymmetry follows the different curls on each side.
    float dy=y-780;
    float offset=p.x>0 ? -3.f:0.f;
    auto stroke=[&](float center,float start,float end,float width,float opacity){
        float u=sat((y-start)/(end-start));
        float taper=4*u*(1-u);
        float d=abs(x-center);
        float w=width*taper;
        c=mix(c,V{111,91,126},opacity*ramp(w+1.1f,w-.45f,d)*ramp(0,.30f,taper));
    };
    stroke(137+offset-.0019f*dy*dy,665,831,.88f,.78f);
    stroke(130+offset-.0026f*(dy-24)*(dy-24),725,822,.72f,.68f);
    stroke(162+offset+.105f*dy-.0026f*dy*dy,625,868,.95f,.79f);
    // Only outline physical mesh edges. A UV seam or a projected
    // silhouette of the costume is not a boundary of a lock.
    c=mix(c,V{158,139,176},.44f*ramp(11,1,edge));
    return mix(c,V{93,76,108},ramp(2.4f,.36f,edge));
}
bool hairInk(V c){
    return c.luma()>=64&&c.luma()<158&&c.z-c.y>=4&&c.z>=c.x&&c.z-c.y<46;
}
bool hairBase(V c){
    return c.luma()>=158&&c.luma()<=248&&c.z>=c.x-3&&c.z>c.y;
}
float preference(V p,int part,int island,int k){
    int side=p.x<0?12:4;
    float x=abs(p.x),z=p.z;
    // Hold continuous regions to one view. A profile sees across the
    // outer locks; the rear sees the centre and the front sees the bangs.
    if(part==7&&!strand(island))return k==0?1.e5f:1.f;
    if(p.y<558 && z<-38 && (part==5 || part==3)){
        if(k==side)return x>76?25000:400;
        if(k==40)return 1600;
        if(k==8)return x<82?2400.f:.05f;
    }
    if(k==side){
        if(island==21||island==22)return 4900;
        if(p.y<570&&p.y>300)return 180+5800*ramp(43,89,x);
        return 22.f+3900*ramp(47,137,x);
    }
    if(k==8)return 14+3400*ramp(-46,-156,z)*ramp(274,139,x);
    if(k==0)return 14+800*ramp(-14,106,z);
    return k<16?1.5f:1.f;
}
int main(){
    finalMesh();
    vector<int> id(N,-1),isle(N,-1),order;
    vector<byte1> occupied(N),category(N);
    vector<Hit> picks;
    vector<Pix> guide(N);
    ifstream base(folder+"guide.bin",ios::binary);
    Color g0;
    while(base.read((char*)&g0,sizeof(g0)))guide[g0.pixel]=g0.color;
    if(!base.eof())throw runtime_error("Missing guide");
    Ends edges;
    vector<V> positions;
    vector<int> part,ns;
    vector<array<Hit,4>> major;
    for(int i=0;i<faces.size();i++){
        auto &f=faces[i];int g=group(i);
        int size=f.id()==7?6:3;
        auto uv=[&](Vertex a){return V{a.u*S*size,a.v*S*size,0};};
        raster(uv(f.a),uv(f.b),uv(f.c),size*S,[&](int x,int y,V bc){
            int j=x/size+y/size*S;
            if(occupied[j]&&category[j]!=g)throw runtime_error("Overlapping UV groups");
            occupied[j]=1;
            if(g&&id[j]<0){
                category[j]=g;isle[j]=chart[i];
                id[j]=picks.size();order.push_back(j);picks.emplace_back();
                positions.emplace_back();part.push_back(f.id());ns.push_back(0);
            }
            if(g){positions[id[j]]=positions[id[j]]+toPixels(f.pos(bc));ns[id[j]]++;}
        });
    }
    ofstream log(folder+"visibility.csv");
    log<<"camera,visible,accepted,splats\n";
    vector<vector<Pix>> sources(views);
    major.resize(picks.size());
    vector<float> edge(picks.size(),999);
    for(int i=0;i<picks.size();i++){
        positions[i]=positions[i]*(1.f/ns[i]);
        if(category[order[i]]==1)edge[i]=edges.distance(positions[i],part[i]);
    }
    for(int k=0;k<views;k++){
        Camera cam(k,false);cam.color.open(folder+"view-"+num(k)+".jpg");
        if(cam.color.w!=S||cam.color.h!=S)throw runtime_error("Wrong dimensions");
        vector<byte1> seen(picks.size()),valid(picks.size());
        int total=0;
        for(int i=0;i<faces.size();i++){
            int g=group(i);
            if(!g)continue;
            auto &f=faces[i];
            float facing=abs(cam.eye.dot(f.norm()));
            auto a=cam.proj(f.a.p),b=cam.proj(f.b.p),c=cam.proj(f.c.p);
            raster(a,b,c,S,[&](int x,int y,V bc){
                int j=x+y*S;
                if(cam.ids[j]!=i)return;
                V p=toPixels(f.pos(bc));
                int side=p.x<0?12:4;
                V rgb=cam.color.d[j];
                float l=rgb.luma();
                int src=k*N+j;
                float confidence=.35f+.65f*facing;
                if(g==1){
                    confidence*=preference(p,f.id(),chart[i],k);
                    // Protect adjacent materials at the projected silhouettes.
                    // An ink pixel stays an ink pixel, including fine interior lines.
                    bool fill=hairBase(rgb),ink=hairInk(rgb);
                    if(!fill&&!ink)confidence=0;
                    if(ink){
                        int near=0;
                        for(int d:{-3,3,-3*S,3*S})near+=hairBase(cam.color.d[j+d]);
                        if(!near)confidence=0;
                    }
                }else if(g==2){
                    if(k!=side || l>226 || (rgb.x>rgb.z+12&&p.z>0&&p.z<91&&y<605))confidence=0;
                }else{
                    // Preserve actual details of the hand; the sleeve, hair
                    // and background have different colour order.
                    if(!(rgb.x>rgb.z+4 && rgb.x>rgb.y+6 && l>115))confidence=0;
                    confidence*=k==side?2400:k==0||k==8?160:k<16?2:1;
                }
                if(confidence>0&&g==1)total++;
                float u=S*(f.a.u*bc.x+f.b.u*bc.y+f.c.u*bc.z)-.5f;
                float v=S*(f.a.v*bc.x+f.b.v*bc.y+f.c.v*bc.z)-.5f;
                int col=floor(u),row=floor(v);
                for(int yy=row;yy<=row+1;yy++)for(int xx=col;xx<=col+1;xx++){
                    if(xx<0||xx>=S||yy<0||yy>=S)continue;
                    int m=xx+S*yy,index=id[m];
                    if(index<0||isle[m]!=chart[i])continue;
                    if(g==1)seen[index]=1;
                    if(confidence<=0)continue;
                    float kernel=(1-abs(u-xx))*(1-abs(v-yy));
                    if(kernel<=.001f)continue;
                    if(g==1)valid[index]=1;
                    float score=confidence*(.66f+.34f*kernel);
                    if(g==1&&k%4!=0&&l<167)score*=.02f;
                    auto &hit=picks[index];
                    if(score>hit.score || (hit.source>=0&&hit.source/N==k&&kernel>hit.kernel))
                        hit={src,score,kernel};
                    if(k<=12&&k%4==0&&kernel>major[index][k/4].kernel)
                        major[index][k/4]={src,score,kernel};
                }
            });
        }
        log<<k<<","<<count(seen.begin(),seen.end(),1)<<","<<count(valid.begin(),valid.end(),1)<<","<<total<<"\n";
        sources[k].swap(cam.color.d);
    }
    auto color=[&](int src){return sources.at(src/N).at(src%N);};
    for(int i=0;i<picks.size();i++){
        V p=positions[i];int j=order[i];
        if(category[j]==1){
            // Evaluate the camera on the texel centre, never an individual
            // triangle fragment whose score varies across a folded surface.
            float best=6;
            for(auto hit:major[i])if(hit.source>=0){
                int k=hit.source/N;
                float q=preference(p,part[i],isle[j],k);
                if(q>best){picks[i]=hit;best=q;}
            }
        }
        // Follow both gold strips on the original view and adapt them to
        // the slightly narrower 3D opening, preserving the original RGB.
        if(category[j]!=2)continue;
        int k=p.x<0?12:4,sign=k==12?1:-1;
        int y=clamp(int(p.y),544,934);
        auto pixel=[&](int col){return k*N+y*S+1024+sign*col;};
        // In both profiles a dark circle behind the wrist belongs to the
        // drawn arm. Continue the unoccluded lining underneath the 3D hand.
        if(y<645 && (y<604 || (p.z>-10 && p.z<58))){
            int col=round(clamp(p.z,-10.f,59.f));
            if(y<604){
                float width=sqrtf(1-powf((604-y)/61.f,2));
                col=round(clamp((p.z-25)/width,-42.f,42.f)+25);
            }
            y=645+(645-y)/5;
            picks[i]={pixel(col),100,1};
            continue;
        }
        auto gold=[&](int col){V c=color(pixel(col));return c.x>103&&c.x>c.z+12&&c.x<228;};
        float z=p.z;
        float lo=1e9,hi=-1e9;
        for(int col=-26;col<=84;col++){
            if(!gold(col))continue;
            if(col<16)lo=min(lo,float(col));
            if(col>34&&col<74)hi=max(hi,float(col));
        }
        if(lo<20&&p.z<20)z-=2.f;
        if(hi>30&&p.z>31)z+=.85f;
        int col=int(round(z));
        int src=pixel(col);
        if(y>=926&&p.z>3&&p.z<44){
            int u=clamp(int(p.z),20,29);
            src=k*N+932*S+1024+sign*u;
        }
        if(V(color(src)).luma()<220)picks[i]={src,100,1};
    }
    // Find the closest original sample to the projected contour without
    // copying even one channel of the guide into the atlas.
    vector<int> raw(picks.size(),-1);
    for(int a=0;a<picks.size();a++)raw[a]=picks[a].source;
    for(int a=0;a<picks.size();a++){
        int m=order[a],src=raw[a],g=category[m];
        auto& hit=picks[a];if(src<0)continue;
        int k=src/N;
        V p=positions[a];float x=abs(p.x);
        if(g==2)continue;
        float l=V(color(src)).luma();
        int n=0,same=0,dark=0;
        for(int dv=-3;dv<=3;dv++)for(int du=-3;du<=3;du++){
            int j=m+dv*S+du;
            if(j<0||j>=N||isle[j]!=isle[m]||raw[id[j]]<0)continue;
            n++;
            int v=raw[id[j]];
            if(v/N==k)same++;
            if(V(color(v)).luma()<164)dark++;
        }
        bool fringe=part[a]==7&&!strand(isle[m]);
        float gl=V(guide[m]).luma(),goal=gl;
        int radius=6;
        float cost=1.85f;
        if(g==1){
            bool seam=same<n*.80f||k%4||k>=16;
            if(fringe||edge[a]<2.8f){
                radius=10;cost=.5f;
            }else if(seam||(l<170&&dark*7<n)||l<110||
                    (k==8&&x>108&&p.y<615)||(p.y<550&&p.z<0&&k!=4&&k!=12)||
                    (gl>205&&l<200&&abs(p.z)>100&&x>116)){
                cost=1.f;radius=10;
            }else continue;
        }else{
            if(l>=212||(dark*2>n&&k==0))continue;
            goal=230;cost=1.8f;radius=6;
        }
        float best=abs(goal-l);
        if(best<8)continue;
        for(int dy=-radius;dy<=radius;dy++)for(int dx=-radius;dx<=radius;dx++){
            int j=src+dx+S*dy;
            V rgb=color(j);float v=rgb.luma();
            if(g==1&&!(hairBase(rgb)||hairInk(rgb)))continue;
            if(g==3&&!(rgb.x>rgb.z+4&&rgb.x>rgb.y+6&&v>110))continue;
            float err=abs(v-goal)+cost*sqrtf(dx*dx+dy*dy);
            if(err<best){best=err;hit.source=j;}
        }
    }
    vector<int> queue;
    int counts[4]={},direct[4]={},usage[views]={};
    vector<byte1> winners(N);
    for(int m:order){
        int g=category[m],src=picks[id[m]].source;
        counts[g]++;
        if(g==1)winners[m]=src<0?255:src/N+1;
        if(src<0)continue;
        if(g==1)usage[src/N]++;
        direct[g]++;
        if(g!=1||V(color(src)).luma()>=158)queue.push_back(m);
    }
    // Hidden texels only. Propagate a real sample within the same UV island.
    for(int a=0;a<queue.size();a++){
        int j=queue[a];
        for(int b:{j-1,j+1,j-S,j+S}){
            if(b<0||b>=N||abs(b%S-j%S)>1||isle[j]!=isle[b])continue;
            auto &hit=picks[id[b]];if(hit.source>=0)continue;
            hit.source=picks[id[j]].source;queue.push_back(b);
        }
    }
    ToneTable tone;
    tone.load();
    ofstream stream(folder+"colors.bin",ios::binary),extras(folder+"extras.bin",ios::binary);
    ofstream proof(folder+"correspondence.bin",ios::binary);
    ofstream map(folder+"winner.bin",ios::binary);map.write((char*)winners.data(),winners.size());
    ofstream usageFile(folder+"usage.csv");usageFile<<"view,source_texels,unfiltered_texels\n";
    for(int k=0;k<views;k++)usageFile<<num(k)<<","<<usage[k]<<","<<usage[k]<<"\n";
    int isolated=0;
    vector<byte1> hairMask(N);
    for(int m:order){
        auto& hit=picks[id[m]];
        if(hit.source<0){
            // A sub-pixel disconnected sliver: find its nearest observed
            // neighbour in the same material.
            for(int r=1;r<S&&hit.source<0;r++){
                for(int y=max(0,m/S-r);y<=min(S-1,m/S+r)&&hit.source<0;y++)
                for(int x=max(0,m%S-r);x<=min(S-1,m%S+r);x++){
                    int j=y*S+x;
                    if(category[j]==category[m]&&picks[id[j]].source>=0){hit.source=picks[id[j]].source;break;}
                }
            }
            isolated++;
        }
        int src=hit.source;
        Pix out=category[m]==1?Pix(tone.hairColor(src/N,V(color(src)))):color(src);
        if(category[m]==1){
            int i=id[m];
            V p=positions[i];
            // The guide blends the hair observations before garment edges
            // are transferred. Use it on the two-sided outer curtain.
            if(part[i]==5)out=guide[m];
            float w=ramp(670,540,p.y);
            if(w>0){
                out=mix(out,crown(p,guide[m],edge[i]),w);
                hairMask[m]=pack(ramp(540,460,p.y)*255);
            }
            if(part[i]==3||part[i]==6||part[i]==9||part[i]==23){
                out=mix(guide[m],insideLocks(p,edge[i],isle[m],guide[m]),ramp(415,540,p.y));
                hairMask[m]=255;
            }
        }
        // The very top of the lining grazes the sleeve. Match its outer
        // edge to the fabric so a thin dark triangle cannot show through.
        if(category[m]==2)out=mix(out,V{94,83,101},ramp(554,548,positions[id[m]].y));
        Color c{m,out,255};
        (category[m]==1?stream:extras).write((char*)&c,sizeof c);
        Mark mark{m,src};proof.write((char*)&mark,sizeof mark);
    }
    ofstream(folder+"hair-shade.mask",ios::binary).write((char*)hairMask.data(),N);
    for(int g:{1,2,3})cout<<"group "<<g<<" direct "<<direct[g]<<" of "<<counts[g]<<endl;
    cout<<"isolated "<<isolated<<"\n";
}

