#pragma once
#include "visible.hpp"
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
