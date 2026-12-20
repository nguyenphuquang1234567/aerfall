#pragma once
#include "locks.hpp"
#include "fringe.hpp"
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
    Face f;
    ifstream caps("bake/cuffs.bin",ios::binary);
    while(caps.read((char*)&f,sizeof(f))){
        kept.push_back(f);
        ids.push_back(f.a.p.x<0 ? 300:301);
    }
    if(kept.size()!=31900)throw runtime_error("Fitted geometry or sleeve linings missing");
    faces.swap(kept);chart.swap(ids);
}
inline int group(int i){
    if(i<0)return 0;
    int id=faces[i].id();
    if(locks::longHair(id)||id==7)return 1;
    if(id==26)return 2;
    if(id==0||id==25)return 3;
    return 0;
}
struct Hit {int source=-1; float score=0,kernel=0;};
struct Mark {
    int pixel,source;
};

