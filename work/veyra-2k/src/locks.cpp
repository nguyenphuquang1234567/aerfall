// Resolve the forward splats in stable camera patches. Keep the source
// RGB even for shadows and highlights. Never average a stroke around
// the full turntable. Occluded texels are filled inside their own island.
#include "locks.hpp"
using namespace locks;
struct Patch {
    int owner=-1, count=0;
    float score=0;
    V color{};
    int neighbors[4];
};
float priority(const Point& t,int k){
    V p=toPixels(t.p);
    float x=abs(p.x),y=p.y,z=p.z;
    int az=k%16;
    int side=p.x>0?4:12;
    float back=ramp(90,145,x);
    float isBack=ramp(-60,-100,z)*(1-back*ramp(-262,-112,z));
    if(t.part==7)isBack=strand(t.island)?ramp(-111,-147,z):0;
    if(t.part==14)isBack=1;
    if(t.island==3)isBack=max(isBack,ramp(153,99,x));
    float isFront=ramp(-14,72,z);
    if(t.part==7&&!strand(t.island))isFront=1;
    if(t.island==21||t.island==22)isFront=ramp(28,129,z);
    if(t.part==3)isFront=max(isFront,ramp(162,65,x)*ramp(-180,-59,z));
    // Use the underside camera throughout the crown. It sees the
    // complete brim shadow whereas the rear camera cuts off its top.
    if(t.island==3&&y<555){
        if(az==8)return k==40?200*ramp(147,98,x):.003f;
        if(az==side)return k<16?100*ramp(73,131,x):.26f;
        return k>=32?1.1f:.02f;
    }
    if(t.part==3 && y<570 && z<0 && az==8)return k==40?15:.01;
    if(t.part==7 && !strand(t.island) && k==0)return 1000.f;
    float fav=az==8?isBack:az==0?isFront:az==side?(1-isFront)*(1-isBack):0;
    return (k<16?1.f:.40f)*(1.f+75*fav*fav);
}
// Measure the ink profile in bands of distance to an open mesh edge
// using only the most face-on splat. Match against actual RGB samples.
float profile[16];
void measure(const vector<Point>& points) {
    vector<float> bands[16];
    for(auto& t:points)if(t.edge<4&&t.part!=7){
        auto ob=*max_element(begin(t.observed),end(t.observed),[](Look a,Look b){return a.quality<b.quality;});
        if(ob.quality>36)bands[int(t.edge*4)].push_back(V(ob.color).luma());
    }
    for(int n=0;n<16;n++){
        auto& b=bands[n];sort(b.begin(),b.end());
        profile[n]=b.at(b.size()*.36);
    }
}
float rim(const Point& t){return profile[clamp(int(t.edge*4),0,15)];}
// A folded return inside the same lock can have an open triangle
// edge even though the drawing has no outline there. Use only fill
// samples for these buried sections; keep the visible outside edge.
float buried(const Point& t){
    V p=toPixels(t.p);float x=abs(p.x),y=p.y,z=p.z;
    if(t.island==26||t.island==37)
        return ramp(-150,-127,z)*ramp(-67,-89,z)*ramp(633,681,y)*ramp(843,799,y);
    if(t.island==89||t.island==76||t.island==3)
        return ramp(585,630,y)*ramp(738,686,y)*ramp(234,193,x)*ramp(-141,-106,z)*ramp(-38,-64,z);
    return 0;
}
float score(const Point& t,int k){
    auto o=t.observed[k];if(!o.quality)return 0;
    float l=V(o.color).luma();
    float good=(.10f+.9f*o.quality/255.f)*priority(t,k);
    float edge=t.edge;
    if(edge<3.5f) {
        float error=abs(l-rim(t));
        good=powf(good,.19f)/(1.f+error*error*.012f*ramp(3.55f,1.9f,edge));
        if(edge<2 && l-rim(t)>55)good*=.1f;
    }else if(l<(t.part==7&&!strand(t.island)&&k==0?89:173)) return 0;
    if(edge>3.4f && t.part==7&&!strand(t.island)&&k!=0&&l<182)return 0;
    if(edge>3.4f && (t.island==3||t.part==3)&&toPixels(t.p).y<545 && k/16==0 && k>=5 && k<=11&&l<214)return 0;
    if(o.quality<20&&l<160)good*=.25f;
    return good;
}
int main(){
    ifstream input("bake/hair48/points.bin",ios::binary|ios::ate);
    if(!input||input.tellg()<=0||input.tellg()%sizeof(Point))throw runtime_error("missing hair projections");
    vector<Point> points(input.tellg()/sizeof(Point));input.seekg(0);
    input.read((char*)points.data(),points.size()*sizeof(Point));
    measure(points);vector<Patch> patches(points.size());
    vector<int> index(S*S,-1);
    for(int i=0;i<points.size();i++)index[points[i].pixel]=i;
    vector<float> weight(points.size()),tmp(weight.size());
    for(int i=0;i<points.size();i++){
        auto& t=points[i];auto &p=patches[i];
        for(int j:{t.pixel-S,t.pixel+S,t.pixel-1,t.pixel+1}){
            if(j<0||j>=S*S||index[j]<0||points[index[j]].island!=t.island)continue;
            p.neighbors[p.count++]=index[j];
        }
    }
    for(int k=0;k<views;k++){
        for(int i=0;i<points.size();i++)weight[i]=score(points[i],k);
        // Prefer a contiguous footprint with the same source camera.
        for(int pass=0;pass<6;pass++){
            for(int i=0;i<points.size();i++){
                auto& p=patches[i];float s=2*weight[i];
                for(int j=0;j<p.count;j++)s+=weight[p.neighbors[j]];
                tmp[i]=s/(2+p.count);
            }
            weight.swap(tmp);
        }
        for(int i=0;i<points.size();i++){
            auto& t=points[i];auto& p=patches[i];
            float raw=score(t,k);if(raw<=0)continue;
            float q=sqrtf(raw)*(.78f*sqrtf(weight[i])+.22f*sqrtf(raw));
            if(q>p.score){p.score=q;p.owner=k;p.color=t.observed[k].color;}
        }
    }
    // Reject isolated ink samples that do not agree with the boundary
    // observed by the other cameras. Use an actual contour donor.
    array<V,16> donors{};array<float,16> error;error.fill(1e6f);
    for(int i=0;i<points.size();i++)if(points[i].edge<3.5f && patches[i].owner>=0){
        auto &p=patches[i];auto& t=points[i];float err=abs(p.color.luma()-rim(t));
        int bin=int(t.edge*4);
        if(err<error[bin]){error[bin]=err;donors[bin]=p.color;}
    }
    for(int i=0;i<points.size();i++){
        auto &p=patches[i];auto& t=points[i];
        if(t.edge>=3.25f)continue;
        float err=abs(p.color.luma()-rim(t));
        if(err>9+20*ramp(1.3,3.25,t.edge)){
            int bin=int(t.edge*4);
            if(error[bin]>=1e6f)throw runtime_error("missing contour sample");
            p.color=donors[bin];
            p.owner=-3;
        }
    }
    // At grazing angles part of a projected lock can fall inside a
    // different lock. Pick a real sample close to the robust local mode,
    // with lower tolerance for inter-layer disagreement on thin pieces.
    vector<float> trust(points.size());
    for(int i=0;i<points.size();i++){
        auto &t=points[i];auto& p=patches[i];V v=toPixels(t.p);
        if(t.edge<3.25f||p.owner<0)continue;
        bool fringe=t.part==7&&!strand(t.island);
        bool fly=t.part==7||t.part==8||t.part==14||t.part==22;
        bool inner=t.part==3||t.part==6||t.part==9||t.part==23;
        bool side=t.island==21||t.island==22;
        float l=p.color.luma();
        if(fringe&&p.owner==0){trust[i]=1;continue;}
        float lead=0;
        if(t.island==3 && p.owner==8)lead=ramp(525,573,v.y)*ramp(246,189,abs(v.x));
        if(t.island==3 && p.owner==40)lead=.97f*ramp(141,101,abs(v.x));
        if(t.island==3 && (p.owner==4||p.owner==12))lead=.99f;
        if(side&&p.owner==0)lead=.96f;
        if(side&&(p.owner==4||p.owner==12))lead=.57f;
        if(fly&&!fringe)lead=.38f;
        if(inner&&p.owner%4==0)lead=.16f;
        if(t.island==3&&p.owner==8&&v.y>554)lead=.995f;
        if(t.island==3&&v.y>512&&v.y<602&&abs(v.x)<130){
            auto low=t.observed[40],rear=t.observed[8];
            if(low.quality&&rear.quality&&V(rear.color).luma()>=181){
                float s=ramp(527,593,v.y);
                p.color=mix(low.color,rear.color,s);p.owner=s<.5f?40:8;lead=.98f;
            }
        }
        if(side&&p.owner%4==0)lead=max(lead,.76f);
        if((t.island==26||t.island==37||t.island==7)&&v.y>550)lead=.04f;
        trust[i]=lead;
        // Prefer supported observations over isolated shadows cast by
        // an occluder in a single view. The median is a guide, not paint.
        float lum[views];int n=0;
        for(auto o:t.observed)if(o.quality>21&&V(o.color).luma()>=172)lum[n++]=V(o.color).luma();
        if(n>=3&&lead<.90f){
            sort(lum,lum+n);
            float target=lum[min(n-1,int(n*(fly?.68f:.54f)))];
            if((inner||side||fly)&&!fringe){
                float value=fly?.96f:(inner?.88f:.66f);
                if(side&&v.z>45)value*=.6f;
                float quiet=inner&&v.y>585?(t.island==7?lum[n/5]:lum[n/3]):lum[n*4/5];
                target=target*(1-value)+quiet*value;
            }
            float best=1.e8f;
            for(int k=0;k<views;k++){
                auto o=t.observed[k];if(o.quality<16)continue;
                float a=V(o.color).luma();if(a<173)continue;
                float d=abs(a-target)+.12f*abs(a-l)-.028f*o.quality;
                if(k==p.owner)d-=2+lead*47;
                if(d<best){p.color=o.color;p.owner=k;best=d;}
            }
        }
    }
    // Collect the nearest clean interior sample on either side of an
    // overlapped UV chart instead of extending the border into the underlay.
    for(int i=0;i<points.size();i++){
        auto& t=points[i];auto &p=patches[i];
        float contact=buried(t);if(contact==0 || t.edge>3.8f)continue;
        V fill{};float sum=0;
        for(int dy=-7;dy<=7;dy++)for(int dx=-7;dx<=7;dx++){
            int k=t.pixel+S*dy+dx;
            if(k<0||k>=S*S||index[k]<0)continue;
            int h=index[k];
            if(points[h].island!=t.island||points[h].edge<4||patches[h].owner<0)continue;
            V c=patches[h].color;
            float w=1.f/(1+dx*dx+dy*dy);
            fill=fill+c*w;sum+=w;
        }
        if(sum>0){p.color=mix(p.color,fill*(1.f/sum),contact);p.owner=-3;}
    }
    int assigned[views]={},unfiltered[views]={};
    vector<int> order;
    for(int i=0;i<points.size();i++)if(patches[i].owner>=0){
        auto &p=patches[i];
        if(p.color.luma()>156)order.push_back(i);
    }
    // Extend clean source pixels into hidden folds without spreading ink.
    for(int j=0;j<order.size();j++){
        auto& p=patches[order[j]];
        for(int h=0;h<p.count;h++){
            int k=p.neighbors[h];
            auto& adj=patches[k];if(adj.owner!=-1)continue;
            adj.color=p.color;adj.owner=-2;order.push_back(k);
        }
    }
    V seed{};float total=0;
    for(auto& p:patches)if(p.owner>=0&&p.color.luma()>188&&p.color.luma()<229){seed=seed+p.color;total++;}
    if(total==0)throw runtime_error("empty hair");
    for(auto& p:patches)if(p.owner==-1)p.color=seed*(1/total);
    for(int iter=0;iter<24;iter++)for(auto& p:patches)if(p.owner==-1||p.owner==-2){
        V acc=p.color;float n=1;
        for(int j=0;j<p.count;j++){V c=patches[p.neighbors[j]].color;if(c.luma()>156){n++;acc=acc+c;}}
        p.color=acc*(1.f/n);
    }
    // A single extremely foreshortened, off-tone projection should
    // not leave a dark spot in the middle of a light lock.
    for(int pass=0;pass<2;pass++)for(int i=0;i<points.size();i++){
        auto &p=patches[i];auto& t=points[i];if(t.edge<3.4||p.count<2)continue;
        float l=p.color.luma();float lo=255,hi=0;V other{};int n=0;
        for(int j=0;j<p.count;j++){
            int h=p.neighbors[j]; if(points[h].edge<3.3)continue;
            V c=patches[h].color;lo=min(lo,c.luma());hi=max(hi,c.luma());other=other+c;n++;
        }
        if(n>=2&&(l<lo-10||l>hi+10))p.color=other*(1.f/n);
    }
    // Filter only low-confidence seams. Work on each UV island in
    // isolation. Clean, front-facing areas keep the original splat.
    vector<V> smooth(points.size());
    for(int pass=0;pass<3;pass++){
        for(int i=0;i<points.size();i++){
            auto &p=patches[i];auto& t=points[i];
            smooth[i]=p.color;
            if(t.edge<3.15f||trust[i]==1)continue;
            float w=0;V acc{};int same=0;int count=0;
            int r=pass==0?3:2;
            for(int y=-r;y<=r;y++)for(int x=-r;x<=r;x++){
                int j=t.pixel+x+S*y;
                if(j<0||j>=S*S)continue;
                int h=index[j];if(h<0||points[h].island!=t.island||points[h].edge<3.2f)continue;
                float k=1.f/(1.f+.32f*(x*x+y*y));
                if(patches[h].owner==p.owner)same++;count++;
                acc=acc+patches[h].color*k;w+=k;
            }
            if(w<1)continue;
            float coherence=ramp(.40f,.95f,same/float(count));
            float confidence=trust[i]*coherence;
            float strength=1.f-confidence;
            if(confidence>.80f&&pass>0)strength=0;
            if(confidence>.96f)strength=0;
            smooth[i]=mix(p.color,acc*(1/w),strength);
        }
        for(int i=0;i<points.size();i++)patches[i].color=smooth[i];
    }
    // A frontal shadow terminates exactly at the projected hat. A low
    // camera sees further up the fringe. Continue the shadow from the
    // same source column through this hidden strip, without copying the
    // dark brim itself onto the hair.
    mesh();
    Camera front(0,false);
    front.color.open("bake/hair48/view-00.jpg");
    constexpr int half=97;
    array<int,half*2+1> limit{};
    array<V,half*2+1> shadow{};
    for(int dx=-half;dx<=half;dx++){
        int x=S/2+dx;
        int &y=limit[dx+half];
        for(int row=225;row<365;row++){
            int j=x+row*S,tri=front.ids[j];
            if(tri>=0&&faces[tri].id()==2&&front.depths[j]>90)y=row+1;
        }
        if(!y)throw runtime_error("missing brim projection at "+to_string(dx));
        V sum{};int count=0;
        for(int row=y+4;row<y+15;row++)for(int col=x-2;col<=x+2;col++){
            V c=front.color.get(col,row);
            if(c.luma()<164||c.luma()>206||c.z-c.y<6||c.x>c.z+4)continue;
            sum=sum+c;count++;
        }
        if(count)shadow[dx+half]=sum*(1.f/count);
    }
    for(int i=0;i<points.size();i++){
        auto &t=points[i];auto &p=patches[i];V v=toPixels(t.p);
        if(v.z<20 || abs(v.x)>140 || v.y>387)continue;
        int col=clamp(int(round(v.x))+half,0,half*2);
        float top=limit[col];
        float mask=ramp(top+11,top+4,v.y)*ramp(140,98,abs(v.x))*ramp(20,53,v.z);
        if(mask<=0)continue;
        V sum{};float total=0;
        for(int d=0;d<40&&total<11;d++)for(int j:{col-d,col+d}){
            if(j<0||j>2*half||shadow[j].x==0)continue;
            sum=sum+shadow[j];total++;
        }
        if(total>0){p.color=mix(p.color,sum*(1.f/total),mask);p.owner=-4;}
    }
    ofstream stream("bake/hair48/colors.bin",ios::binary);
    ofstream map("bake/hair48/winner.bin",ios::binary);
    vector<byte1> winners(S*S,0);
    int count=0,measured=0,matched=0,outline=0;
    for(int i=0;i<points.size();i++){
        auto& t=points[i];auto& p=patches[i];
        Color c{t.pixel,Pix(p.color),255};
        stream.write((char*)&c,sizeof c);count++;
        winners[t.pixel]=p.owner<0?255:p.owner+1;
        if(p.owner>=0){
            measured++;
            auto sample=t.observed[p.owner];
            if(!sample.quality)throw runtime_error("missing selected camera");
            assigned[p.owner]++;
            if(!memcmp(&sample.color,&c.color,sizeof(Pix))){unfiltered[p.owner]++;matched++;}
        }else if(p.owner==-3||p.owner==-4)outline++;
    }
    map.write((char*)winners.data(),winners.size());
    ofstream log("bake/hair48/usage.csv");log<<"view,source_texels,unfiltered_texels\n";
    for(int k=0;k<views;k++)log<<num(k)<<","<<assigned[k]<<","<<unfiltered[k]<<"\n";
    cout<<count<<" hair texels, "<<measured<<" with a source camera ("<<matched<<" matching its splat RGB), "<<outline<<" contour or shadow transfers, "<<(count-measured-outline)<<" filled\n";
}
