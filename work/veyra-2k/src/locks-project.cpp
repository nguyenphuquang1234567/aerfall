// Sample the final hair surface with the same depth buffer and UV layout
// as the GLB. Each 2K view is streamed once. Keep separate observations
// so a shadow from the opposite view cannot overwrite a side lock.
#include "locks.hpp"
#include "fringe.hpp"
#include "tone.hpp"
using namespace locks;
struct Registration {
    int8_t offset[161][129][2];
    V correct(V p)const{
        float x=clamp((p.x-.5f)/8-64,0.f,127.999f),y=clamp((p.y-.5f)/8,0.f,159.999f);
        int i=x,j=y;
        auto at=[&](int u,int v){auto d=offset[v][u];return V{.25f*d[0],.25f*d[1],0};};
        return mix(mix(at(i,j),at(i+1,j),x-i),mix(at(i,j+1),at(i+1,j+1),x-i),y-j);
    }
};
// Geometry is welded by position, including across UV seams. Routes the
// fine ink to the actual outside edges rather than to the texture islands.
struct Ends {
    struct Edge{V a,d;float inv;int id;};
    vector<Edge> list;
    vector<int> rows[1024];
    Ends(){
        map<array<float,6>,pair<int,int>> edges;
        for(auto &f:faces){
            int id=f.id();
            if(!longHair(id)&&id!=7)continue;
            array<V,3> a{f.a.p,f.b.p,f.c.p};
            for(int i=0;i<3;i++){
                V u=a[i],v=a[(i+1)%3];
                if(tie(u.x,u.y,u.z)>tie(v.x,v.y,v.z))swap(u,v);
                auto &e=edges[{u.x,u.y,u.z,v.x,v.y,v.z}];e.first++;e.second=id;
            }
        }
        for(auto [e,count]:edges)if(count.first==1){
            auto a=toPixels({e[0],e[1],e[2]}),b=toPixels({e[3],e[4],e[5]});
            V d=b-a;
            if(d.dot(d)<1.e-7f)continue;
            for(int y=max(0,int(min(a.y,b.y))-26);y<=min(1023,int(max(a.y,b.y))+26);y++)
                rows[y].push_back(list.size());
            list.push_back({a,d,1/d.dot(d),count.second});
        }
    }
    float distance(V p,int id){
        float best=625;
        for(int i:rows[clamp(int(p.y),0,1023)]){
            const auto &e=list[i];if(e.id!=id)continue;
            V v=p-e.a;
            V d=v-e.d*sat(v.dot(e.d)*e.inv);
            if(d.dot(d)<best){best=d.dot(d);}
        }
        return sqrtf(best);
    }
};
void finalMesh(){
    mesh();
    Fringe fringe;
    vector<Face> kept;vector<int> ids;
    for(int i=0;i<faces.size();i++)if(faces[i].id()!=7){kept.push_back(faces[i]);ids.push_back(chart[i]);}
    for(auto f:fringe.fitted){
        ids.push_back(chart.at(f.id()));
        f.a.label=f.b.label=f.c.label=7;
        kept.push_back(f);
    }
    faces.swap(kept);chart.swap(ids);
}
vector<Point> surface(){
    Ends outline;
    vector<int> index(S*S,-1),count;
    vector<Point> points;points.reserve(600000);
    for(int i=0;i<faces.size();i++){
        const auto &f=faces[i];int id=f.id();
        if(!longHair(id) && id!=7)continue;
        int ss=id==7?6:3,sz=ss*S;
        auto uv=[&](Vertex a){return V{a.u*sz,a.v*sz,0};};
        raster(uv(f.a),uv(f.b),uv(f.c),sz,[&](int x,int y,V bc){
            int k=x/ss+y/ss*S;
            if(index[k]<0){
                index[k]=points.size();points.emplace_back();count.push_back(0);
                auto &t=points.back();t.pixel=k;t.part=id;t.island=chart[i];
            }
            int j=index[k];auto &p=points[j];
            p.p=p.p+f.pos(bc);
            p.n=p.n+f.a.n*bc.x+f.b.n*bc.y+f.c.n*bc.z;
            count[j]++;
        });
    }
    for(int j=0;j<points.size();j++){
        auto &p=points[j];p.p=p.p*(1.f/count[j]);p.n=p.n.unit();
        p.edge=outline.distance(toPixels(p.p),p.part);
    }
    return points;
}
// Each source sample is pushed into the final UV atlas. The original
// registration tells us where the corresponding Nano pixel lies. For a
// contour we also match the local ink in the direction across the strand.
struct Splat {
    V color{};
    float sum=0, confidence=0;
};
struct Screen {
    const Camera& camera;
    const Registration& grid;
    static constexpr int L=500,R=1548,T=120,B=1300,W=R-L;
    struct Sample {
        V correction{};
        float weight=0;
        int clearance=0;
        bool foreground=false;
    };
    vector<Sample> data;
    Screen(const Camera& c,const Registration& g):camera(c),grid(g),data(W*(B-T)){
        // A change in depth splits overlapping locks of the same material.
        for(int y=T+1;y<B-1;y++)for(int x=L+1;x<R-1;x++){
            int j=x+y*S,t=c.ids[j];
            if(!hair(t))continue;
            auto &s=at(x,y);
            int d=30;
            for(int h:{j-1,j+1,j-S,j+S}){
                if(!similar(j,h)){
                    d=1;
                    if(c.ids[h]<0||c.depths[h]<c.depths[j]+.7f)s.foreground=true;
                }
            }
            s.clearance=min({d,at(x-1,y).clearance+1,at(x,y-1).clearance+1});
        }
        for(int y=B-2;y>T;y--)for(int x=R-2;x>L;x--){
            auto &s=at(x,y);
            if(!s.clearance)continue;
            s.clearance=min({s.clearance,at(x+1,y).clearance+1,at(x,y+1).clearance+1});
            if(s.foreground)match(x,y);
        }
    }
    Sample& at(int x,int y){return data[x-L+W*(y-T)];}
    bool hair(int t)const{return t>=0 && (longHair(faces[t].id())||faces[t].id()==7);}
    bool similar(int j,int h) const {
        auto& c=camera;
        return c.ids[h]>=0 && faces[c.ids[h]].id()==faces[c.ids[j]].id() &&
               abs(c.depths[j]-c.depths[h])<10;
    }
    void match(int x,int y){
        if(x<L+13||x>=R-13||y<T+13||y>=B-13)return;
        int j=x+S*y; V dir{};
        for(int v=-3;v<=3;v++)for(int u=-3;u<=3;u++)
            if(u*u+v*v<=10&&similar(j,j+u+v*S))dir=dir+V{float(u),float(v),0};
        if(dir.length()<5)return;
        dir=dir.unit();
        V p{x+.5f,y+.5f,0};
        V q=p+grid.correct(p);
        auto sample=[&](float f){return camera.color.sample(q.x+dir.x*f,q.y+dir.y*f);};
        float best=0,shift=0;
        for(float d=-6;d<=6;d+=.5f){
            V a=sample(d),b=sample(d+2.5f);
            if(b.luma()<142 || b.x-b.z>7 || b.z-b.y<1 || a.luma()>174)continue;
            float strength=min(118.f,b.luma()-a.luma())-abs(d)*8.f;
            if(strength>best){best=strength;shift=d;}
        }
        if(best<24)return;
        for(int v=-10;v<=10;v++)for(int u=-10;u<=10;u++){
            int d=u*u+v*v; if(d>=104)continue;
            int h=j+u+v*S;
            if(camera.ids[h]<0||faces[camera.ids[h]].id()!=faces[camera.ids[j]].id()||
                abs(camera.depths[h]-camera.depths[j])>21)continue;
            float w=sat(1-d*.0096f)/(6+d);
            auto &a=at(x+u,y+v);
            a.correction=a.correction+dir*(w*shift);a.weight+=w;
        }
    }
    bool read(int x,int y,V& color, float& confidence){
        auto& a=at(x,y);
        V p{x+.5f,y+.5f,0};
        V q=p+grid.correct(p)*ramp(34,7,a.clearance)+a.correction*(1.f/(a.weight+.045f));
        color=camera.color.sample(q.x,q.y);
        float l=color.luma();
        if(l<62||color.x>color.z+6||color.z-color.y>48||
           (l>246&&a.clearance<4)||(color.z-color.y<1&&l<236))return false;
        if(a.clearance<4&&a.weight<.001&&l<137)return false;
        confidence=a.weight>0?.84f+.16f*ramp(0,.4f,a.weight):.12f+.88f*ramp(.5f,5,a.clearance);
        return true;
    }
};

int main(){
    finalMesh();
    auto points=surface();
    vector<int> uvIndex(S*S,-1);
    for(int i=0;i<points.size();i++)uvIndex[points[i].pixel]=i;
    ifstream grid("bake/hair48/offsets.bin",ios::binary);
    ofstream log("bake/hair48/visibility.csv");
    log<<"camera,visible,accepted,splats\n";
    ToneTable tone;
    tone.load();
    for(int k=0;k<views;k++){
        Camera cam(k,false);
        cam.color.open("bake/hair48/view-"+num(k)+".jpg");
        if(cam.color.w!=S||cam.color.h!=S)throw runtime_error("wrong input size");
        tone.applyHairToImage(k,cam.color);
        Registration r;
        if(!grid.read((char*)&r,sizeof r))throw runtime_error("registration");
        Screen screen(cam,r);
        vector<Splat> layer(points.size());
        int visible=0,accepted=0,splats=0;
        for(int i=0;i<faces.size();i++){
            if(!screen.hair(i))continue;
            const auto& f=faces[i];
            V a=cam.proj(f.a.p),b=cam.proj(f.b.p),c=cam.proj(f.c.p);
            raster(a,b,c,S,[&](int x,int y,V bc){
                if(cam.ids[x+y*S]!=i||x<=Screen::L||x>=Screen::R||y<=Screen::T||y>=Screen::B)return;
                float u=S*(f.a.u*bc.x+f.b.u*bc.y+f.c.u*bc.z)-.5f;
                float v=S*(f.a.v*bc.x+f.b.v*bc.y+f.c.v*bc.z)-.5f;
                int col=floor(u),row=floor(v);
                V rgb; float conf=0;
                if(screen.read(x,y,rgb,conf))splats++;
                else conf=0;
                for(int yy=row;yy<=row+1;yy++)for(int xx=col;xx<=col+1;xx++){
                    if(xx<0||xx>=S||yy<0||yy>=S)continue;
                    int t=uvIndex[xx+S*yy];
                    if(t<0||points[t].island!=chart[i])continue;
                    auto& hit=layer[t];
                    if(hit.sum==0) {visible++;hit.sum=-1;}
                    if(conf==0)continue;
                    float kernel=(1-abs(u-xx))*(1-abs(v-yy));
                    if(kernel<=0)continue;
                    float w=kernel*conf;
                    hit.color=hit.color+rgb*w;
                    hit.sum=max(0.f,hit.sum)+w;
                    hit.confidence=max(hit.confidence,conf*sqrtf(max(0.f,kernel)));
                }
            });
        }
        for(int i=0;i<points.size();i++){
            auto& t=points[i];auto& hit=layer[i];if(hit.sum<.016f)continue;
            float d=abs(cam.eye.dot(t.n));
            float quality=(.1f+.9f*d*d)*(.16f+.84f*min(1.f,hit.confidence*1.48f));
            t.observed[k]={Pix(hit.color*(1.f/hit.sum)),pack(1+254*sat(quality))};
            accepted++;
        }
        log<<k<<","<<visible<<","<<accepted<<","<<splats<<"\n";
        if(!accepted)throw runtime_error("empty hair camera "+num(k));
    }
    cout<<points.size()<<" hair samples across "<<views<<" views\n";
    if(!ofstream("bake/hair48/points.bin",ios::binary).write((char*)points.data(),points.size()*sizeof(Point)))throw runtime_error("writing observations");
}
