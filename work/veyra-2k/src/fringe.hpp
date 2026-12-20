#pragma once
// The fitted hairline changes triangle positions but retains the original
// UV island and parent face for each subdivided triangle.
struct Fringe {
    vector<Face> fitted;
    Fringe(){
        ifstream f("bake/fringe.bin",ios::binary|ios::ate);
        if(!f || f.tellg()!=4079*sizeof(Face))throw runtime_error("Run src/fringe.py before painting");
        fitted.resize(4079);
        f.seekg(0);
        if(!f.read((char*)fitted.data(),fitted.size()*sizeof(Face)))throw runtime_error("fringe.bin");
    }
    template<class Fn> void bake(int ss,Fn visit) const {
        const int size=S*ss;
        auto uv=[&](Vertex v){ return Vec{size*v.u,size*v.v,0}; };
        for(const auto& f:fitted){
            int i=f.id();
            if(i<0 || i>=faces.size() || faces[i].id()!=7)throw runtime_error("fringe parent");
            raster(uv(f.a),uv(f.b),uv(f.c),size,[&](int x,int y,V bc){
                visit(i,x,y,f.pos(bc));
            });
        }
    }
};
