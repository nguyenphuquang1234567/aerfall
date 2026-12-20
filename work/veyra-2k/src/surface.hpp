#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <cstdlib>
#include <iostream>
#include <fstream>
#include <cstdint>
#include <vector>
#include <string>
#include <map>
#include <queue>
#include <png.h>
#include <turbojpeg.h>
using namespace std;
using byte1=unsigned char;
constexpr int S=2048;
constexpr float pxScale=S/1.075f;
struct Vec {
    float x=0,y=0,z=0;
    Vec operator+(Vec b) const {return {x+b.x,y+b.y,z+b.z};}
    Vec operator-(Vec b) const {return {x-b.x,y-b.y,z-b.z};}
    Vec operator*(float t) const {return {x*t,y*t,z*t};}
    float dot(Vec b)const{return x*b.x+y*b.y+z*b.z;}
    float length() const {return sqrtf(dot(*this));}
    Vec unit()const{return (*this)*(1.f/max(length(),1.e-12f));}
    Vec cross(Vec b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    float luma()const{return x*.26f+y*.62f+z*.12f;}
};
inline float sat(float a){return max(0.f,min(1.f,a));}
inline float ramp(float l,float h,float a){float b=sat((a-l)/(h-l));return b*b*(3.f-2.f*b);}
inline Vec mix(Vec a,Vec b,float s){return a+(b-a)*s;}
inline byte1 pack(float v){return (byte1)clamp((int)(v+0.5f),0,255);}
struct Pix{
    byte1 r=0,g=0,b=0;
    Pix()=default;
    Pix(Vec c):r(pack(c.x)),g(pack(c.y)),b(pack(c.z)){}
    operator Vec() const {return {(float)r,(float)g,(float)b};}
};
struct Image {
    int w=0,h=0; vector<Pix> d;
    Image(int w=0,int h=0):w(w),h(h),d(w*h){}
    Pix& operator()(int x,int y){return d[y*w+x];}
    Vec get(int x,int y) const{return d[y*w+x];}
    Vec sample(float x,float y)const{
        x=clamp(x-.5f,0.f,w-1.001f); y=clamp(y-.5f,0.f,h-1.001f);
        int a=x,b=y;float u=x-a,v=y-b;
        return mix(mix(get(a,b),get(a+1,b),u),mix(get(a,b+1),get(a+1,b+1),u),v);
    }
    void save(string file)const{
        png_image png{};png.version=PNG_IMAGE_VERSION;png.width=w;png.height=h;png.format=PNG_FORMAT_RGB;
        if(!png_image_write_to_file(&png,file.c_str(),0,d.data(),0,NULL))throw runtime_error(file);
    }
    void open(string file){
        if(file.substr(file.size()-3)=="png"){
            png_image png{};png.version=PNG_IMAGE_VERSION;
            if(!png_image_begin_read_from_file(&png,file.c_str()))throw runtime_error(file);
            w=png.width;h=png.height;png.format=PNG_FORMAT_RGB;
            d.resize(w*h);
            if(!png_image_finish_read(&png,NULL,d.data(),0,NULL))throw runtime_error(file);
        } else {
            ifstream f(file,ios::binary|ios::ate);if(!f)throw runtime_error(file);
            vector<byte1> bytes(f.tellg()); f.seekg(0);f.read((char*)bytes.data(),bytes.size());
            auto dec=tjInitDecompress();int sub,space;
            if(tjDecompressHeader3(dec,bytes.data(),bytes.size(),&w,&h,&sub,&space))throw runtime_error(file);
            d.resize(w*h);
            if(tjDecompress2(dec,bytes.data(),bytes.size(),(byte1*)d.data(),w,0,h,TJPF_RGB,TJFLAG_ACCURATEDCT)) throw runtime_error(file);
            tjDestroy(dec);
        }
    }
};
struct Vertex{Vec p;float u,v;Vec n;float label;};
struct Face{
    Vertex a,b,c;
    Vec norm()const{return (b.p-a.p).cross(c.p-a.p).unit();}
    Vec pos(Vec bcs)const{return a.p*bcs.x+b.p*bcs.y+c.p*bcs.z;}
    int id()const{return int(a.label);}
};
vector<Face> faces;
vector<int> chart;
void mesh(){
    ifstream f("bake/geo.bin",ios::binary|ios::ate);
    if(!f)throw runtime_error("missing geo.bin");
    faces.resize(int(f.tellg())/sizeof(Face));f.seekg(0);f.read((char*)faces.data(),faces.size()*sizeof(Face));
    chart.resize(faces.size());ifstream g("bake/charts.bin",ios::binary);
    if(!g.read((char*)chart.data(),sizeof(int)*chart.size())||faces.size()!=28578)throw runtime_error("mesh");
}
template<class F> void raster(Vec a,Vec b,Vec c,int res,F visit){
    int x0=max(0,int(floor(min({a.x,b.x,c.x})))),x1=min(res-1,int(ceil(max({a.x,b.x,c.x}))));
    int y0=max(0,int(floor(min({a.y,b.y,c.y})))),y1=min(res-1,int(ceil(max({a.y,b.y,c.y}))));
    Vec d=b-a,e=c-a;
    double det=(double)d.x*e.y-(double)e.x*d.y;
    if(abs(det)<1.e-8)return;
    double inv=1/det;
    for(int y=y0;y<=y1;y++){
        double yy=y+.5-a.y;
        for(int x=x0;x<=x1;x++){
            double xx=x+.5-a.x;
            double u=(xx*e.y-yy*e.x)*inv,v=(yy*d.x-xx*d.y)*inv;
            if(u>=0&&v>=0&&u+v<=1)visit(x,y,Vec{float(1-u-v),float(u),float(v)});
        }
    }
}
string num(int n){char b[12];snprintf(b,sizeof b,"%02d",n);return b;}
struct Camera{
    Vec right, up, eye;
    int index;
    Image color;
    vector<int> ids;
    vector<float> depths;
    Camera(int i,bool paint=true):index(i),ids(S*S,-1),depths(S*S,-1.e8f){
        float az=M_PI*(i%16)/8., el=(i>=32?-24:(i>=16?28:0))*M_PI/180;
        eye={sinf(az)*cosf(el),sinf(el),cosf(az)*cosf(el)};
        right={cosf(az),0,-sinf(az)}; up=eye.cross(right);
        if(paint){string file="nano/view-"+num(i);color.open(file+(ifstream(file+".jpg")?".jpg":".png"));if(color.w!=S||color.h!=S)throw runtime_error("not 2K");}
        for(int j=0;j<faces.size();j++){
            auto& t=faces[j]; Vec a=proj(t.a.p),b=proj(t.b.p),c=proj(t.c.p);
            raster(a,b,c,S,[&](int x,int y,Vec bc){
                float z=a.z*bc.x+b.z*bc.y+c.z*bc.z;int k=y*S+x;
                if(z>depths[k]){depths[k]=z;ids[k]=j;}
            });
        }
    }
    Vec proj(Vec p)const{return {1024+pxScale*right.dot(p),1024-pxScale*up.dot(p),pxScale*eye.dot(p)};}
    float vis(Vec r,int tri,float facing)const{
        int x=int(r.x),y=int(r.y),k=y*S+x;
        if(ids[k]==tri)return 1;
        if(ids[k]>=0&&faces[ids[k]].id()==faces[tri].id()&&abs(depths[k]-r.z)<1.3f/max(.14f,abs(facing)))return 1;
        return 0;
    }
};
template<class Fn> void atlas(int R,Fn visit){
 auto uv=[&](Vertex v){return Vec{v.u*R,v.v*R,0};};
 for(int j=0;j<faces.size();j++){
   Face &f=faces[j];
   raster(uv(f.a),uv(f.b),uv(f.c),R,[&](int x,int y,Vec bc){visit(j,x,y,bc);});
 }
}
